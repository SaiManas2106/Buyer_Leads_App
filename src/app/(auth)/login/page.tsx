import Link from "next/link";

export default function LoginPage() {
  return (
    <section className="stack" style={{ maxWidth: 520, margin: '40px auto' }}>
      <h1 style={{ marginBottom: 0 }}>Sign in</h1>
      <p className="help" style={{ marginTop: 0 }}>
        Enter your email to sign in. We use a simple magic-link style demo (no password).
      </p>

      <div className="stack" style={{ background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: '12px', padding: '18px' }}>
        <form className="stack" action="/api/auth/login" method="post">
          <div>
            <label htmlFor="email">Email</label>
            <input id="email" name="email" className="input" placeholder="you@example.com" inputMode="email" required />
          </div>
          <button className="btn" type="submit">Continue</button>
        </form>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <strong>Roles</strong>
          <ul className="help" style={{ margin: '8px 0 0 18px' }}>
            <li><strong>Admin</strong> (<code>admin@example.com</code>): can view, edit, and delete <em>all</em> leads.</li>
            <li><strong>User/Agent</strong> (e.g. <code>agent1@example.com</code>): can view all leads, but can <em>edit/delete only their own</em>.</li>
          </ul>
          <p className="help" style={{ marginTop: 10 }}>
            Tip: open a second window in Incognito to test admin and agent side-by-side.
          </p>
        </div>

        <div className="row" style={{ gap: 8 }}>
          <Link className="btn ghost" href="/buyers">Back to Leads</Link>
        </div>
      </div>
    </section>
  );
}

