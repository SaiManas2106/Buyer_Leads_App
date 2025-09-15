import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { buyers, buyerHistory, users } from "@/db/schema";
import { buyerInputSchema } from "@/lib/validation";
import { getCurrentUser } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";
import { randomUUID } from "crypto";
import { ensureUserByEmail } from "@/lib/users";
import { eq } from "drizzle-orm";

const EXPECTED_HEADERS_BASE = [
  "fullName","email","phone","city","propertyType","bhk","purpose",
  "budgetMin","budgetMax","timeline","source","notes","tags","status",
] as const;

function validateHeaders(headers: string[]) {
  const baseOK =
    headers.length === EXPECTED_HEADERS_BASE.length &&
    EXPECTED_HEADERS_BASE.every((h, i) => headers[i] === h);
  if (baseOK) return { ok: true, hasOwnerEmail: false, ownerIdx: -1 };

  const withOwner = [...EXPECTED_HEADERS_BASE, "ownerEmail"];
  const withOwnerOK =
    headers.length === withOwner.length &&
    withOwner.every((h, i) => headers[i] === h);
  if (withOwnerOK) return { ok: true, hasOwnerEmail: true, ownerIdx: withOwner.length - 1 };

  return { ok: false, hasOwnerEmail: false, ownerIdx: -1 };
}

const CITY = new Set(["Chandigarh","Mohali","Zirakpur","Panchkula","Other"]);
const PROPERTY = new Set(["Apartment","Villa","Plot","Office","Retail"]);
const BHK = new Set(["Studio","1","2","3","4"]);
const PURPOSE = new Set(["Buy","Rent"]);
const TIMELINE = new Set(["0-3m","3-6m",">6m","Exploring"]);
const SOURCE = new Set(["Website","Referral","Walk-in","Call","Other"]);
const STATUS = new Set(["New","Qualified","Contacted","Visited","Negotiation","Converted","Dropped"]);

function normalizeTags(input: unknown): string[] {
  if (Array.isArray(input)) return input.map(String).map(s => s.trim()).filter(Boolean);
  if (typeof input === "string") {
    const t = input.trim();
    if (!t) return [];
    return t.split(/[,\|]/g).map(s => s.trim()).filter(Boolean);
  }
  return [];
}
function numOrNull(v: unknown): number | null {
  if (v == null) return null;
  const s = typeof v === "string" ? v.trim() : v;
  if (s === "") return null;
  const n = Number(s as any);
  return Number.isFinite(n) ? n : null;
}
function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else { inQuotes = false; }
      } else { cell += ch; }
      continue;
    }
    if (ch === '"') { inQuotes = true; continue; }
    if (ch === ",") { row.push(cell); cell = ""; continue; }
    if (ch === "\r") continue;
    if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; continue; }
    cell += ch;
  }
  if (cell.length > 0 || row.length > 0) { row.push(cell); rows.push(row); }
  return rows;
}
function isJsonRequest(req: Request) {
  const ct = req.headers.get("content-type")?.toLowerCase() || "";
  return ct.includes("application/json");
}

export async function POST(req: Request) {
  const user = await getCurrentUser(true);
  const isAdmin = (user as any).role === "admin";

  if (!isAdmin && !rateLimit(`import:${user!.id}`)) {
    return NextResponse.json({ inserted: 0, errors: [{ row: 0, message: "Rate limit exceeded" }] }, { status: 429 });
  }

  // Read CSV text
  let csvText = "";
  if (!isJsonRequest(req)) {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ inserted: 0, errors: [{ row: 0, message: "No file uploaded (field name 'file')." }] }, { status: 400 });
    }
    csvText = await file.text();
  } else {
    const body: any = await req.json().catch(() => ({}));
    if (typeof body.csv !== "string" || !body.csv.trim()) {
      return NextResponse.json({ inserted: 0, errors: [{ row: 0, message: "Missing 'csv' string in JSON body." }] }, { status: 400 });
    }
    csvText = body.csv;
  }

  const matrix = parseCSV(csvText.trim());
  if (matrix.length === 0) return NextResponse.json({ inserted: 0, errors: [{ row: 0, message: "Empty CSV." }] }, { status: 400 });

  const headers = matrix[0];
  const hdr = validateHeaders(headers);
  if (!hdr.ok) {
    return NextResponse.json(
      { inserted: 0, errors: [{ row: 1, message: `Headers must be exactly: ${[...EXPECTED_HEADERS_BASE, "[optional ownerEmail]"].join(", ")}` }] },
      { status: 400 }
    );
  }
  if (hdr.hasOwnerEmail && !isAdmin) {
    return NextResponse.json({ inserted: 0, errors: [{ row: 1, message: "ownerEmail is admin-only" }] }, { status: 403 });
  }

  const MAX_ROWS = 200;
  const dataRows = matrix.slice(1);
  if (dataRows.length > MAX_ROWS) {
    return NextResponse.json({ inserted: 0, errors: [{ row: 0, message: `Too many rows: ${dataRows.length}. Max ${MAX_ROWS}.` }] }, { status: 400 });
  }

  type ValidRow = {
    fullName: string;
    email?: string;
    phone: string;
    city: string;
    propertyType: string;
    bhk?: string;
    purpose: string;
    budgetMin: number | null;
    budgetMax: number | null;
    timeline: string;
    source: string;
    notes?: string;
    tags: string[];
    status?: string;
    _ownerEmail?: string; // internal helper
  };

  const errors: { row: number; message: string }[] = [];
  const validRows: ValidRow[] = [];

  for (let i = 0; i < dataRows.length; i++) {
    const rowIdx = i + 2;
    const r = dataRows[i];
    const cells = [...r];
    while (cells.length < headers.length) cells.push("");

    const [
      fullName, emailRaw, phone, city, propertyType, bhkRaw, purpose,
      budgetMinRaw, budgetMaxRaw, timeline, source, notes, tagsRaw, statusRaw,
      ownerEmailRaw = ""
    ] = cells;

    // Enum checks
    if (!CITY.has(city)) { errors.push({ row: rowIdx, message: `Unknown city '${city}'` }); continue; }
    if (!PROPERTY.has(propertyType)) { errors.push({ row: rowIdx, message: `Unknown propertyType '${propertyType}'` }); continue; }
    if (!PURPOSE.has(purpose)) { errors.push({ row: rowIdx, message: `Unknown purpose '${purpose}'` }); continue; }
    if (!TIMELINE.has(timeline)) { errors.push({ row: rowIdx, message: `Unknown timeline '${timeline}'` }); continue; }
    if (!SOURCE.has(source)) { errors.push({ row: rowIdx, message: `Unknown source '${source}'` }); continue; }
    if (statusRaw && !STATUS.has(statusRaw)) { errors.push({ row: rowIdx, message: `Unknown status '${statusRaw}'` }); continue; }

    // BHK rule
    const bhk = (bhkRaw || "").trim();
    if (propertyType === "Apartment" || propertyType === "Villa") {
      if (!bhk) { errors.push({ row: rowIdx, message: "bhk is required for Apartment/Villa" }); continue; }
      if (!BHK.has(bhk)) { errors.push({ row: rowIdx, message: `Invalid bhk '${bhk}'` }); continue; }
    } else {
      if (bhk && !BHK.has(bhk)) { errors.push({ row: rowIdx, message: `Invalid bhk '${bhk}' for non-residential` }); continue; }
    }

    const email = (emailRaw || "").trim() || undefined;
    const budgetMin = numOrNull(budgetMinRaw);
    const budgetMax = numOrNull(budgetMaxRaw);
    if (budgetMin != null && budgetMax != null && budgetMax < budgetMin) {
      errors.push({ row: rowIdx, message: "budgetMax must be ≥ budgetMin" }); continue;
    }

    const tags = normalizeTags(tagsRaw || "");
    const candidate: ValidRow = {
      fullName: fullName?.trim() ?? "",
      email,
      phone: (phone || "").trim(),
      city,
      propertyType,
      bhk: bhk || undefined,
      purpose,
      budgetMin,
      budgetMax,
      timeline,
      source,
      notes: (notes || "").toString(),
      tags,
      status: statusRaw || "New",
    };

    const parsed = buyerInputSchema.safeParse(candidate);
    if (!parsed.success) {
      errors.push({ row: rowIdx, message: parsed.error.errors?.[0]?.message ?? parsed.error.message });
      continue;
    }

    const validated = parsed.data as ValidRow;
    if (hdr.hasOwnerEmail && ownerEmailRaw.trim()) {
      validated._ownerEmail = ownerEmailRaw.trim().toLowerCase();
    }
    validRows.push(validated);
  }

  // Prefetch/ensure owners for all unique owner emails (admin-only path)
  const ownerMap = new Map<string, string>(); // email(lower) -> userId
  if (hdr.hasOwnerEmail) {
    const uniq = new Set<string>();
    for (const v of validRows) {
      const e = (v._ownerEmail || "").toLowerCase();
      if (e) uniq.add(e);
    }
    for (const e of uniq) {
      const u = await ensureUserByEmail(e);
      ownerMap.set(e, u.id);
    }
  }

  // Transactional insert
  let inserted = 0;
  if (validRows.length > 0) {
    db.transaction((tx) => {
      const now = new Date().toISOString();
      for (const v of validRows) {
        const id = randomUUID();
        const ownerId = v._ownerEmail ? (ownerMap.get(v._ownerEmail.toLowerCase()) || user!.id) : user!.id;

        tx.insert(buyers).values({
          id,
          fullName: v.fullName,
          email: v.email ?? null,
          phone: v.phone,
          city: v.city,
          propertyType: v.propertyType,
          bhk: v.bhk ?? null,
          purpose: v.purpose,
          budgetMin: v.budgetMin ?? null,
          budgetMax: v.budgetMax ?? null,
          timeline: v.timeline,
          source: v.source,
          notes: v.notes ?? null,
          tags: JSON.stringify(v.tags ?? []),
          status: v.status ?? "New",
          ownerId,
          updatedAt: now,
        }).run();

        tx.insert(buyerHistory).values({
          id: randomUUID(),
          buyerId: id,
          changedBy: user!.id,
          changedAt: now,
          diff: JSON.stringify({ created: { old: null, new: "imported" } }),
        }).run();

        inserted++;
      }
    });
  }

  return NextResponse.json({ inserted, errors });
}
