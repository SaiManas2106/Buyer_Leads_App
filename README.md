
# Buyer Leads – Short README

## Setup & Run (Windows-friendly)

**Prereqs:** Node.js **20 LTS** (e.g., 20.17.0), Git.

1) **Install deps**
powershell
npm install
`

2. **Env**

* Copy `.env.local.example` → `.env.local` (defaults work for local SQLite).
* Uses Drizzle + `better-sqlite3` (no external DB required).

3. **Generate & apply migrations**

powershell
npm run generate   # drizzle-kit generate (creates SQL in /drizzle)
npm run migrate    # drizzle-kit migrate (applies SQL to the local SQLite DB)


4. **Seed demo data**

powershell
npm run seed


Creates `admin@example.com`, `agent1@example.com`, `agent2@example.com` and several leads.

5. **Run locally**

powershell
npm run dev


Open **[http://localhost:3000](http://localhost:3000)** → Sign in via `/login` with any of the emails above.

---

## Design Notes (validation, SSR vs client, ownership)

**Validation**

* Central Zod schemas in `src/lib/validation.ts` (buyer input, CSV rows).
* **Client** forms use the same constraints (inline messages).
* **Server** APIs re-validate every request (source of truth), incl. CSV import (per-row errors).

**SSR vs Client**

* `/buyers` (list) is **SSR**: pagination (size 10), filter/search parsing, `updatedAt desc` sorting all run on the server for correctness and performance.
* `src/app/buyers/filters.tsx` is **client**: debounced search (400ms) + URL-synced filters (`city, propertyType, status, timeline`).
* `/buyers/[id]` edit uses a **client** form component for UX; server enforces concurrency via hidden `updatedAt` (returns 409 if stale).
* Quick status updates submit to a POST route and **redirect back** (no nested forms; no hydration traps).

**Ownership & Auth**

* Demo email login sets a session cookie; `getCurrentUser()` resolves the user on the server.
* **Read:** any logged-in user can see all leads.
* **Write:** update/delete require `ownerId === currentUser.id`; **admin** can edit/delete all.
* History (`buyer_history`) captures field diffs with `changedBy`, `changedAt`.
* Simple **rate limit** guards create/update endpoints.
* Delete cascades: history rows deleted first → then the buyer (avoids FK errors).

---

## What’s Done vs Skipped (and why)

**Done**

* Full CRUD for buyers with Zod on client/server, concurrency check, change history.
* SSR list with real pagination, URL-synced filters, debounced search by fullName/phone/email.
* CSV **import** (≤200 rows, per-row validation, single **transaction** for valid rows) and **export** (respects current filters/search/sort).
* Ownership enforcement + simple email auth (admin vs user).
* Rate limiting, accessible labels/focus, error/empty states, and one unit test (validator).

**Skipped / Deferred**

* **Tag typeahead** (chips/autocomplete) → kept tags as a simple comma list to prioritize core flows.
* **Optimistic edits with rollback** → server-verified updates with clear feedback favored for predictability.
* **File uploads / attachmentUrl** → out of scope for the mini-CRM; easy to add later.
* **Full-text search across notes** → current search covers name/phone/email; FT index left out for simplicity.


```
