import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export default async function Home() {
  const user = await getCurrentUser();
  return (
    <main className="stack">
      <h1>Mini Buyer Lead Intake</h1>
      <p>Capture, list, and manage buyer leads. CSV import/export included. Built with Next.js + Drizzle + Zod.</p>
      {user ? (
        <div className="row" style={{gap:12}}>
          <Link href="/buyers" className="btn primary">Go to Leads</Link>
          <Link href="/buyers/new" className="btn">Create Lead</Link>
        </div>
      ) : (
        <div className="row" style={{gap:12}}>
          <Link href="/login" className="btn primary">Login to begin</Link>
          <span className="help">Demo login — no email sent.</span>
        </div>
      )}
    </main>
  );
}
