import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth";

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser(false); // returns null/undefined if not logged in

  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="container row" style={{ justifyContent: "space-between" }}>
            <Link href="/buyers" className="brand">Buyer Leads</Link>

            <nav className="row" style={{ gap: 10 }}>
              <Link className="nav-link" href="/buyers">Leads</Link>
              <Link className="nav-link" href="/buyers/new">Create</Link>
              <Link className="nav-link" href="/buyers/import">Import</Link>

              {user ? (
                <div className="row" style={{ gap: 8 }}>
                  <span className="help">Logged in as <strong>{user.email || "user"}</strong></span>
                  <form action="/api/auth/logout" method="post">
                    <button className="btn danger small" type="submit" aria-label="Log out">Logout</button>
                  </form>
                </div>
              ) : (
                <Link className="btn small" href="/login">Login</Link>
              )}
            </nav>
          </div>
        </header>

        <main className="container main">{children}</main>

        <footer className="site-footer">
          <div className="container row" style={{ justifyContent: "space-between" }}>
            <small className="help">© {new Date().getFullYear()} Buyer Leads</small>
            <small className="help">Dark-first • Keyboard friendly • Accessible</small>
          </div>
        </footer>
      </body>
    </html>
  );
}

