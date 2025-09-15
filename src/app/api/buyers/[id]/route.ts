import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { buyers, buyerHistory } from "@/db/schema";
import { eq } from "drizzle-orm";
import { buyerInputSchema } from "@/lib/validation";
import { getCurrentUser } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";
import { randomUUID } from "crypto";

/* --------------------------- helpers & utilities --------------------------- */

function normalizeTags(input: unknown): string[] {
  if (Array.isArray(input)) return input.map(String).map((s) => s.trim()).filter(Boolean);
  if (typeof input === "string") {
    const t = input.trim();
    if (!t) return [];
    return t.split(/[,\|]/g).map((s) => s.trim()).filter(Boolean);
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

function diff(oldObj: Record<string, any>, newObj: Record<string, any>) {
  const d: Record<string, { old: any; new: any }> = {};
  for (const k of Object.keys(newObj)) {
    const o = oldObj[k];
    const n = newObj[k];
    if (JSON.stringify(o) !== JSON.stringify(n)) d[k] = { old: o, new: n };
  }
  return d;
}

function normalizeIso(ts: string | Date): string {
  try {
    return new Date(ts).toISOString();
  } catch {
    return String(ts ?? "");
  }
}

async function parseIncomingBody(req: Request, method: "POST" | "PUT") {
  if (method === "PUT") {
    const body: any = await req.json();
    body.email =
      typeof body.email === "string" && body.email.trim() === ""
        ? undefined
        : body.email?.trim?.() ?? body.email;
    body.tags = normalizeTags(body.tags);
    body.budgetMin = numOrNull(body.budgetMin);
    body.budgetMax = numOrNull(body.budgetMax);
    return body;
  }

  // method === "POST" (form submit from Edit page)
  const form = await req.formData();
  const emailRaw = form.get("email");
  const email = typeof emailRaw === "string" && emailRaw.trim() !== "" ? emailRaw.trim() : undefined;

  return {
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
    updatedAt: String(form.get("updatedAt") ?? ""),
  };
}

async function updateBuyer(req: Request, id: string, method: "POST" | "PUT") {
  const user = await getCurrentUser(true);
  const isAdmin = (user as any).role === "admin";

  if (!isAdmin && !rateLimit(`update:${user!.id}`)) {
    const msg = "Rate limit exceeded";
    if (method === "POST") {
      return NextResponse.redirect(
        new URL(`/buyers/${id}?error=${encodeURIComponent(msg)}`, req.url),
        { status: 303 }
      );
    }
    return new NextResponse(msg, { status: 429 });
  }

  const raw = await parseIncomingBody(req, method);
  const clientUpdatedAtRaw = (raw as any).updatedAt as string | undefined;
  if (!clientUpdatedAtRaw) {
    const msg = "Missing updatedAt";
    if (method === "POST") {
      return NextResponse.redirect(
        new URL(`/buyers/${id}?error=${encodeURIComponent(msg)}`, req.url),
        { status: 303 }
      );
    }
    return new NextResponse(msg, { status: 400 });
  }
  delete (raw as any).updatedAt;

  // Validate with Zod (same schema as create)
  const parsed = buyerInputSchema.safeParse(raw);
  if (!parsed.success) {
    const msg = parsed.error.errors?.[0]?.message ?? parsed.error.message;
    if (method === "POST") {
      return NextResponse.redirect(
        new URL(`/buyers/${id}?error=${encodeURIComponent(msg)}`, req.url),
        { status: 303 }
      );
    }
    return NextResponse.json(parsed.error.format(), { status: 400 });
  }

  // Load existing lead
  const existing = await db.query.buyers.findFirst({ where: eq(buyers.id, id) });
  if (!existing) {
    const msg = "Not found";
    if (method === "POST") {
      return NextResponse.redirect(new URL(`/buyers?error=${encodeURIComponent(msg)}`, req.url), {
        status: 303,
      });
    }
    return new NextResponse(msg, { status: 404 });
  }

  // Ownership
  if (existing.ownerId !== user!.id && !isAdmin) {
    const msg = "Forbidden";
    if (method === "POST") {
      return NextResponse.redirect(
        new URL(`/buyers/${id}?error=${encodeURIComponent(msg)}`, req.url),
        { status: 303 }
      );
    }
    return new NextResponse(msg, { status: 403 });
  }

  // Concurrency check
  const clientIso = normalizeIso(clientUpdatedAtRaw);
  const serverIso = normalizeIso(existing.updatedAt);
  if (clientIso !== serverIso) {
    const msg = "Record changed, please refresh";
    if (method === "POST") {
      return NextResponse.redirect(
        new URL(`/buyers/${id}?error=${encodeURIComponent(msg)}`, req.url),
        { status: 303 }
      );
    }
    return new NextResponse(msg, { status: 409 });
  }

  // Proceed with update
  const now = new Date().toISOString();
  const upd = {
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
    updatedAt: now,
  };

  await db.update(buyers).set(upd).where(eq(buyers.id, id)).run();

  // Compute diff for history (normalize existing.tags to array)
  const existingTags: string[] = (() => {
    if (!existing.tags) return [];
    try {
      const p = JSON.parse((existing.tags as unknown) as string);
      return Array.isArray(p) ? p.map(String) : [];
    } catch {
      return [];
    }
  })();

  const existingNormalized = {
    fullName: existing.fullName,
    email: existing.email ?? undefined,
    phone: existing.phone,
    city: existing.city,
    propertyType: existing.propertyType,
    bhk: existing.bhk ?? undefined,
    purpose: existing.purpose,
    budgetMin: existing.budgetMin ?? undefined,
    budgetMax: existing.budgetMax ?? undefined,
    timeline: existing.timeline,
    source: existing.source,
    notes: existing.notes ?? undefined,
    tags: existingTags,
    status: existing.status,
  };

  const changes = diff(existingNormalized as any, { ...parsed.data });
  if (Object.keys(changes).length > 0) {
    await db
      .insert(buyerHistory)
      .values({
        id: randomUUID(),
        buyerId: id,
        changedBy: user!.id,
        changedAt: now,
        diff: JSON.stringify(changes),
      })
      .run();
  }

  if (method === "POST") {
    return NextResponse.redirect(new URL(`/buyers/${id}?updated=1`, req.url), { status: 303 });
  }
  return NextResponse.json({ ok: true, updatedAt: now });
}

/* --------------------------------- routes --------------------------------- */

export async function POST(req: Request, { params }: { params: { id: string } }) {
  // Form submit from Edit page
  return updateBuyer(req, params.id, "POST");
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  // JSON API update
  return updateBuyer(req, params.id, "PUT");
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  // JSON API delete (used by tools/clients). For HTML form delete, see /api/buyers/[id]/delete POST helper route.
  const user = await getCurrentUser(true);
  const existing = await db.query.buyers.findFirst({ where: eq(buyers.id, params.id) });
  if (!existing) return new NextResponse("Not found", { status: 404 });

  const isAdmin = (user as any).role === "admin";
  if (existing.ownerId !== user!.id && !isAdmin) return new NextResponse("Forbidden", { status: 403 });

  // Manual cascade: delete history first, then buyer (prevents FK error)
  db.transaction((tx) => {
    tx.delete(buyerHistory).where(eq(buyerHistory.buyerId, params.id)).run();
    tx.delete(buyers).where(eq(buyers.id, params.id)).run();
  });

  return NextResponse.json({ ok: true });
}

