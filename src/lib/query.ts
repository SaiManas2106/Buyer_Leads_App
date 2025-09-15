import { and, eq, like, or, sql } from "drizzle-orm";
import { buyers } from "@/db/schema";

export function parseListParams(sp: Record<string, any>) {
  const page = Math.max(1, parseInt((sp.page as string) || "1", 10));
  const q = (sp.q as string) || "";
  const city = (sp.city as string) || "";
  const propertyType = (sp.propertyType as string) || "";
  const status = (sp.status as string) || "";
  const timeline = (sp.timeline as string) || "";
  return { page, q, city, propertyType, status, timeline };
}

export function buildWhere({ q, city, propertyType, status, timeline }: { q?: string, city?: string, propertyType?: string, status?: string, timeline?: string }) {
  const clauses: any[] = [];
  if (q) {
    const pat = `%${q}%`;
    clauses.push(or(like(buyers.fullName, pat), like(buyers.phone, pat), like(buyers.email, pat), like(buyers.notes, pat)));
  }
  if (city) clauses.push(eq(buyers.city, city));
  if (propertyType) clauses.push(eq(buyers.propertyType, propertyType));
  if (status) clauses.push(eq(buyers.status, status));
  if (timeline) clauses.push(eq(buyers.timeline, timeline));
  return clauses.length ? and(...clauses) : undefined;
}
