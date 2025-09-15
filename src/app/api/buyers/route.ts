import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { buyers, buyerHistory } from "@/db/schema";
import { buyerInputSchema } from "@/lib/validation";
import { getCurrentUser } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";
import { randomUUID } from "crypto";
import { ensureUserByEmail } from "@/lib/users";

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
function isJsonRequest(req: Request) {
  const ct = req.headers.get("content-type")?.toLowerCase() || "";
  return ct.includes("application/json");
}

export async function POST(req: Request) {
  const user = await getCurrentUser(true);
  const isAdmin = (user as any).role === "admin";
  if (!isAdmin && !rateLimit(`create:${user!.id}`)) {
    return NextResponse.json({ error: "Rate limit" }, { status: 429 });
  }

  // Parse body (HTML form or JSON)
  let body: any;
  if (isJsonRequest(req)) {
    body = await req.json();
  } else {
    const form = await req.formData();
    const emailRaw = form.get("email");
    const email =
      typeof emailRaw === "string" && emailRaw.trim() ? emailRaw.trim() : undefined;
    body = {
      fullName: String(form.get("fullName") ?? ""),
      email,
      phone: String(form.get("phone") ?? ""),
      city: String(form.get("city") ?? ""),
      propertyType: String(form.get("propertyType") ?? ""),
      bhk: (form.get("bhk") ?? "") ? String(form.get("bhk")) : undefined,
      purpose: String(form.get("purpose") ?? ""),
      budgetMin: numOrNull(form.get("budgetMin")),
      budgetMax: numOrNull(form.get("budgetMax")),
      timeline: String(form.get("timeline") ?? ""),
      source: String(form.get("source") ?? ""),
      notes: (() => {
        const n = form.get("notes");
        return typeof n === "string" ? n : "";
      })(),
      tags: normalizeTags(form.get("tags")),
      status: (form.get("status") ?? "New") as string,
      // optional (admin-only) owner assignment
      ownerEmail: (() => {
        const oe = form.get("ownerEmail");
        return typeof oe === "string" ? oe : undefined;
      })(),
    };
  }

  // Normalize + defaults
  if ("email" in body) {
    const raw = body.email;
    body.email = typeof raw === "string" && raw.trim() === "" ? undefined : raw?.trim?.() ?? raw;
  }
  body.tags = normalizeTags(body.tags);
  body.budgetMin = numOrNull(body.budgetMin);
  body.budgetMax = numOrNull(body.budgetMax);
  if (!body.status) body.status = "New";

  // Zod (lead fields only)
  const parsed = buyerInputSchema.safeParse(body);
  if (!parsed.success) {
    const msg = parsed.error.errors?.[0]?.message ?? parsed.error.message;
    if (!isJsonRequest(req)) {
      return NextResponse.redirect(new URL(`/buyers/new?error=${encodeURIComponent(msg)}`, req.url), { status: 303 });
    }
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  // Owner: default current user; admin may set ownerEmail
  let ownerId = user!.id;
  if (isAdmin) {
    const oe = typeof body.ownerEmail === "string" ? body.ownerEmail.trim() : "";
    if (oe) ownerId = (await ensureUserByEmail(oe)).id;
  }

  const id = randomUUID();
  const now = new Date().toISOString();

  await db.insert(buyers).values({
    id,
    fullName: parsed.data.fullName,
    email: parsed.data.email ?? null,
    phone: parsed.data.phone,
    city: parsed.data.city,
    propertyType: parsed.data.propertyType,
    bhk: parsed.data.bhk ?? null,
    purpose: parsed.data.purpose,
    budgetMin: parsed.data.budgetMin ?? null,
    budgetMax: parsed.data.budgetMax ?? null,
    timeline: parsed.data.timeline,
    source: parsed.data.source,
    notes: parsed.data.notes ?? null,
    tags: JSON.stringify(parsed.data.tags ?? []),
    status: parsed.data.status ?? "New",
    ownerId,
    updatedAt: now,
  }).run();

  await db.insert(buyerHistory).values({
    id: randomUUID(),
    buyerId: id,
    changedBy: user!.id,
    changedAt: now,
    diff: JSON.stringify({ created: { old: null, new: "created" } }),
  }).run();

  if (!isJsonRequest(req)) {
    return NextResponse.redirect(new URL(`/buyers/${id}?created=1`, req.url), { status: 303 });
  }
  return NextResponse.json({ id });
}
