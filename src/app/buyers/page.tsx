import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db/client";
import { buyers } from "@/db/schema";
import { desc, sql } from "drizzle-orm";
import Link from "next/link";
import Filters from "./filters";
import { parseListParams, buildWhere } from "@/lib/query";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function stableDate(iso: string) {
  return iso.replace("T", " ").slice(0, 19);
}

export default async function BuyersPage({ searchParams }: { searchParams: SearchParams }) {
  await getCurrentUser(true);

  const { page, q, city, propertyType, status, timeline } = parseListParams(searchParams);
  const pageSize = 10;

  const where = buildWhere({ q, city, propertyType, status, timeline });

  const countQuery = db.select({ c: sql<number>`count(*)` }).from(buyers);
  const totalRow = where ? await countQuery.where(where as any).get() : await countQuery.get();
  const total = Number((totalRow as any)?.c ?? 0);

  const rows = await db.query.buyers.findMany({
    where,
    limit: pageSize,
    offset: (page - 1) * pageSize,
    orderBy: [desc(buyers.updatedAt)],
  });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const baseParams = new URLSearchParams();
  if (q) baseParams.set("q", String(q));
  if (city) baseParams.set("city", String(city));
  if (propertyType) baseParams.set("propertyType", String(propertyType));
  if (status) baseParams.set("status", String(status));
  if (timeline) baseParams.set("timeline", String(timeline));
  baseParams.set("page", String(page));

  const currentListQuery = `?${baseParams.toString()}`;
  const currentListPath = `/buyers${currentListQuery}`;
  const pageHref = (p: number) => {
    const params = new URLSearchParams(baseParams.toString());
    params.set("page", String(p));
    return `/buyers?${params.toString()}`;
  };

  return (
    <main className="stack">
      <h1>Leads</h1>

      <Filters />

      <div className="row" style={{ justifyContent: "space-between" }}>
        <div className="help">{total} results</div>
        {/* Only Export here (Create/Import live in the header to avoid duplication) */}
        <form action="/api/buyers/export" method="get" className="row" style={{ gap: 8 }}>
          <input type="hidden" name="q" value={q || ""} />
          <input type="hidden" name="city" value={city || ""} />
          <input type="hidden" name="propertyType" value={propertyType || ""} />
          <input type="hidden" name="status" value={status || ""} />
          <input type="hidden" name="timeline" value={timeline || ""} />
          <button className="btn" type="submit">Export CSV</button>
        </form>
      </div>

      {rows.length === 0 ? (
        <p className="help">
          No leads yet. <Link href="/buyers/new">Create one</Link> or{" "}
          <Link href="/buyers/import">import CSV</Link>.
        </p>
      ) : (
        <table className="table" role="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>City</th>
              <th>PropertyType</th>
              <th>Budget</th>
              <th>Timeline</th>
              <th>Status</th>
              <th>Updated</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.fullName}</td>
                <td>{r.phone}</td>
                <td>{r.city}</td>
                <td>{r.propertyType}</td>
                <td>{(r.budgetMin ?? "-") + " – " + (r.budgetMax ?? "-")}</td>
                <td>{r.timeline}</td>
                <td>
                  {/* Compact, non-overlapping inline form */}
                  <form
                    action={`/api/buyers/${r.id}/status`}
                    method="post"
                    className="row"
                    style={{ gap: 8, flexWrap: 'wrap' }}
                  >
                    <input type="hidden" name="back" value={currentListPath} />
                    <select
                      name="status"
                      defaultValue={r.status}
                      aria-label={`Status for ${r.fullName}`}
                      style={{ minWidth: 140 }}
                    >
                      {["New","Qualified","Contacted","Visited","Negotiation","Converted","Dropped"].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <button className="btn small" type="submit" aria-label={`Update status for ${r.fullName}`}>Save</button>
                  </form>
                </td>
                <td>
                  <time dateTime={r.updatedAt}>{stableDate(r.updatedAt)}</time>
                </td>
                <td>
                  <Link className="btn small" href={`/buyers/${r.id}`}>View / Edit</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <nav className="row" style={{ justifyContent: "space-between" }} aria-label="Pagination">
        <span className="help">Page {page} of {totalPages}</span>
        <div className="row" style={{ gap: 8 }}>
          <Link className="btn" aria-disabled={page <= 1} href={pageHref(Math.max(1, page - 1))}>Prev</Link>
          <Link className="btn" aria-disabled={page >= totalPages} href={pageHref(Math.min(totalPages, page + 1))}>Next</Link>
        </div>
      </nav>
    </main>
  );
}


