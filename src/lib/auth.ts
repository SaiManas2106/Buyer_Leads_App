import { cookies } from "next/headers";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export type User = { id: string; email: string; role: "user" | "admin" };

export async function getCurrentUser(required = false): Promise<User | null> {
  const jar = await cookies();
  const val = jar.get("session")?.value;
  if (!val) {
    if (required) throw new Error("Unauthorized");
    return null;
  }
  try {
    const data = JSON.parse(val) as { userId: string };
    const row = await db.query.users.findFirst({ where: eq(users.id, data.userId) });
    if(!row) {
      if (required) throw new Error("Unauthorized");
      return null;
    }
    return { id: row.id, email: row.email, role: (row.role as "user"|"admin") };
  } catch {
    if (required) throw new Error("Unauthorized");
    return null;
  }
}
