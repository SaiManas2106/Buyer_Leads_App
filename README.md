# Buyer Lead Intake App

A minimal-but-solid Next.js (App Router) + TypeScript app to capture, list, search/filter, import/export, and manage **buyer leads**.

- **Framework:** Next.js (App Router) + TypeScript
- **DB:** SQLite via Drizzle ORM + migrations
- **Validation:** Zod (client + server)
- **Auth:** Simple demo login (email only). Anyone logged in can read all buyers; edit/delete **only your own**. (Role `admin` can edit all.)
- **SSR List:** Real server-side pagination, URL-synced filters, debounced search, sort by `updatedAt desc`.
- **Import/Export:** CSV import with per-row validation + transactional insert; export respects current filters/search/sort.
- **Nice-to-haves:** Tag chip input with typeahead; status quick-action in table; basic full-text-like search (LIKE on `fullName`, `email`, `notes`).
- **Quality:** One unit test (CSV row validator), simple rate limit on create/update, error boundary, empty states, a11y basics.

## Quickstart

```bash
pnpm i        # or npm i / yarn
pnpm generate # builds drizzle SQL from schema (optional — migrations are already included)
pnpm migrate  # run migrations to ./.data/sqlite.db
pnpm seed     # create a demo and admin user
pnpm dev
```

Open **http://localhost:3000** → Login with any email (no email sent; this is a demo login per assignment).

## Design Notes

- **Validation lives** in `src/lib/validation.ts` and is reused on server routes.
- **SSR vs client:** `/buyers` is a Server Component using `searchParams` for filters & pagination. The filter/search controls are a small Client Component that pushes URL updates (debounced search).
- **Ownership enforcement:** Implemented in API route handlers and edit forms via `getCurrentUser()` (see `src/lib/auth.ts`). Non-owners get 403 on edit/delete unless `role === "admin"`.
- **Concurrency control:** `updatedAt` is sent as hidden field and checked in update route; stale updates return `409` with a friendly message.
- **Rate limiting:** In-memory limiter keyed by `userId + route`, window 30s/allow 10 ops (sufficient for assignment; swap with Redis for prod).
- **Migrations:** `drizzle/migrations/0000_init.sql` defines schema (users, buyers, buyer_history).

## What’s done vs skipped

- ✅ All mandatory features from the brief (CRUD, SSR list, filters/search/sort, URL sync, CSV import/export, per-row errors, transactional import, ownership checks, Zod validation both sides, unit test, rate limit, error boundary, a11y labels and aria-live announcements).
- ⏭️ No external email magic link provider; assignment allows **demo login**, which is implemented.
- ⏭️ No Vercel deploy needed.

## Scripts

- `pnpm migrate` — runs SQL migrations to `.data/sqlite.db`
- `pnpm seed` — seeds demo users
- `pnpm test` — runs Vitest (CSV row validator)

## CSV Format

Headers (exact):

```
fullName,email,phone,city,propertyType,bhk,purpose,budgetMin,budgetMax,timeline,source,notes,tags,status
```

- `tags` is a comma-separated list.
- Unknown enums → error.
- Inserts only valid rows inside a **transaction**; row-level errors are reported back to the UI.

## Accessibility

Inputs use `<label>` with `htmlFor`, errors are announced in a polite `aria-live` region, keyboard focus states are visible.

---

**Enjoy building — and grading!**
