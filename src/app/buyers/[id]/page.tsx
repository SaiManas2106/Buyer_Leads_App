import { db } from "@/db/client";
import { buyers, buyerHistory, users } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { notFound } from "next/navigation";
import EditForm from "@/components/EditBuyerForm";
import { getCurrentUser } from "@/lib/auth";

export default async function BuyerDetailPage({ params }: { params: { id: string } }){
  await getCurrentUser(true);
  const buyer = await db.query.buyers.findFirst({ where: eq(buyers.id, params.id) });
  if(!buyer) notFound();

  const history = await db
    .select({ changedAt: buyerHistory.changedAt, diff: buyerHistory.diff, userId: buyerHistory.changedBy })
    .from(buyerHistory)
    .where(eq(buyerHistory.buyerId, params.id))
    .orderBy(desc(buyerHistory.changedAt))
    .limit(5)
    .all();

  const usersMap = new Map<string, string>();
  const userRows = await db.select().from(users).all();
  userRows.forEach(u => usersMap.set(u.id, u.email));

  return (
    <main className="stack">
      <h1>Lead</h1>
      <EditForm buyer={buyer} />

      <section className="stack">
        <h2>History (last 5)</h2>
        {history.length === 0 ? <p className="help">No changes yet.</p> : (
          <ul className="stack">
            {history.map((h, i) => {
              const diff = JSON.parse(h.diff as string) as Record<string, {old:any,new:any}>;
              return (
                <li key={i} className="stack">
                  <div className="help">{new Date(h.changedAt as unknown as string).toLocaleString()} by {usersMap.get(h.userId) || "unknown"}</div>
                  <ul>
                    {Object.entries(diff).map(([k, v]) => (
                      <li key={k}><code className="inline">{k}</code>: {String((v as any).old)} → <strong>{String((v as any).new)}</strong></li>
                    ))}
                  </ul>
                  <hr/>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
