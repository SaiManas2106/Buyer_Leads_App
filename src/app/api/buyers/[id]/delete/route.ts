import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { buyers, buyerHistory } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { eq } from "drizzle-orm";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser(true);
  const isAdmin = (user as any).role === "admin";

  const existing = await db.query.buyers.findFirst({ where: eq(buyers.id, params.id) });
  if (!existing) {
    return NextResponse.redirect(new URL(`/buyers?error=Not%20found`, req.url), { status: 303 });
  }
  if (existing.ownerId !== user!.id && !isAdmin) {
    return NextResponse.redirect(new URL(`/buyers/${params.id}?error=Forbidden`, req.url), { status: 303 });
  }

  try {
    db.transaction((tx) => {
      tx.delete(buyerHistory).where(eq(buyerHistory.buyerId, params.id)).run();
      tx.delete(buyers).where(eq(buyers.id, params.id)).run();
    });
  } catch (e) {
    // If anything goes wrong, surface a friendly error
    return NextResponse.redirect(new URL(`/buyers/${params.id}?error=Delete%20failed`, req.url), { status: 303 });
  }

  return NextResponse.redirect(new URL(`/buyers?deleted=1`, req.url), { status: 303 });
}
