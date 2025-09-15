import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(req: Request) {
  const jar = await cookies();
  jar.set("session", "", { httpOnly: true, expires: new Date(0), path: "/" });
  return NextResponse.redirect(new URL("/", req.url));
}
