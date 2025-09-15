import { db } from "@/db/client";
import { buyers } from "@/db/schema";
import { buildWhere } from "@/lib/query";
import { desc } from "drizzle-orm";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const city = searchParams.get("city") || "";
  const propertyType = searchParams.get("propertyType") || "";
  const status = searchParams.get("status") || "";
  const timeline = searchParams.get("timeline") || "";
  const where = buildWhere({ q, city, propertyType, status, timeline });

  const rows = await db.query.buyers.findMany({ where, orderBy: [desc(buyers.updatedAt)] });
  const header = ["fullName","email","phone","city","propertyType","bhk","purpose","budgetMin","budgetMax","timeline","source","notes","tags","status"];
  const lines = [header.join(",")];
  for(const r of rows){
    const row = [
      r.fullName,
      r.email ?? "",
      r.phone,
      r.city,
      r.propertyType,
      r.bhk ?? "",
      r.purpose,
      r.budgetMin?.toString() ?? "",
      r.budgetMax?.toString() ?? "",
      r.timeline,
      r.source,
      (r.notes ?? "").replace(/\n/g, " "),
      r.tags ? JSON.parse(r.tags).join("|") : "",
      r.status
    ].map(v => `"${String(v).replace(/"/g,'""')}"`).join(",");
    lines.push(row);
  }
  const body = lines.join("\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="buyers-export.csv"`
    }
  });
}
