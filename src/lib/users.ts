import { db } from "@/db/client";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

/** Find by lowercased email; if missing, create role 'user'. */
export async function ensureUserByEmail(emailRaw: string) {
  const email = emailRaw.trim().toLowerCase();
  if (!email) throw new Error("empty email");

  let u = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (!u) {
    const rec = { id: randomUUID(), email, role: "user" as const };
    await db.insert(users).values(rec).run();
    u = rec;
  }
  return u;
}

