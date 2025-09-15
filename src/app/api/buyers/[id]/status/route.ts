import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { buyers, buyerHistory } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

const ALLOWED = new Set([
  "New","Qualified","Contacted","Visited","Negotiation","Converted","Dropped"
]);

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser(true);
  const isAdmin = (user as any).role === "admin";
  const form = await req.formData();

  const status = String(form.get("status") ?? "");
  let backRaw = String(form.get("back") ?? "/buyers");

  if (!ALLOWED.has(status)) {
    const dest = new URL("/buyers?error=Invalid%20status", req.url);
    return NextResponse.redirect(dest, { status: 303 });
  }

  const existing = await db.query.buyers.findFirst({ where: eq(buyers.id, params.id) });
  if (!existing) {
    const dest = new URL("/buyers?error=Not%20found", req.url);
    return NextResponse.redirect(dest, { status: 303 });
  }
  if (existing.ownerId !== user!.id && !isAdmin) {
    // Go back to where the user came from, but make sure it's a real page path
    const dest = normalizeBack(backRaw, req.url);
    dest.searchParams.set("error", "Forbidden");
    return NextResponse.redirect(dest, { status: 303 });
  }

  const now = new Date().toISOString();
  await db.update(buyers).set({ status, updatedAt: now }).where(eq(buyers.id, params.id)).run();

  await db.insert(buyerHistory).values({
    id: randomUUID(),
    buyerId: params.id,
    changedBy: user!.id,
    changedAt: now,
    diff: JSON.stringify({ status: { old: existing.status, new: status } }),
  }).run();

  const dest = normalizeBack(backRaw, req.url);
  dest.searchParams.set("statusUpdated", "1");
  return NextResponse.redirect(dest, { status: 303 });
}

/** Make sure `back` is a navigable app path (e.g. "/buyers?page=2"), not relative to the API route. */
function normalizeBack(backRaw: string, baseUrl: string): URL {
  let back = (backRaw || "").trim();
  if (!back) back = "/buyers";
  // If only query (e.g. "?page=3"), prefix with /buyers
  if (back.startsWith("?")) back = "/buyers" + back;
  // If it doesn't start with "/", force /buyers
  if (!back.startsWith("/")) back = "/buyers";
  return new URL(back, baseUrl);
}

