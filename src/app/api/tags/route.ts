import { db } from "@/db/client";
import { buyers } from "@/db/schema";

export async function GET() {
  const rows = await db.select({ tags: buyers.tags }).from(buyers).all();
  const set = new Set<string>();
  for (const r of rows) {
    if (!r.tags) continue;
    try {
      const arr: string[] = JSON.parse(r.tags);
      arr.forEach(t => set.add(t));
    } catch {}
  }
  return Response.json(Array.from(set).slice(0, 50));
}
