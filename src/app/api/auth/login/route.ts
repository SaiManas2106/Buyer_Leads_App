import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";

export async function POST(req: Request) {
  const form = await req.formData();
  const email = String(form.get("email") || "").toLowerCase().trim();
  if(!email) return new NextResponse("Email required", { status: 400 });

  let user = await db.query.users.findFirst({ where: eq(users.email, email) });
  if(!user){
    await db.insert(users).values({ id: randomUUID(), email, role: email === "admin@example.com" ? "admin" : "user" }).run();
    user = await db.query.users.findFirst({ where: eq(users.email, email) });
  }
  const jar = await cookies();
  jar.set("session", JSON.stringify({ userId: user!.id }), { httpOnly: true, sameSite: "lax", path: "/" });
  return NextResponse.redirect(new URL("/", req.url));
}
