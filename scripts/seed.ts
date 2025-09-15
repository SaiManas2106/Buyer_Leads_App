// scripts/seed.ts
import { db } from "@/db/client";
import { users, buyers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

/**
 * Create a user if missing; otherwise return the existing row.
 * Uses only the core Drizzle API compatible with better-sqlite3.
 */
function getOrCreateUser(email: string, role: "user" | "admin") {
  const existing = db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .get();

  if (existing) return existing;

  const row = { id: randomUUID(), email, role };
  try {
    db.insert(users).values(row).run(); // sync .run()
  } catch {
    // Ignore unique-constraint collisions on re-seed
  }
  // Return the row we intended to insert (or the existing one above)
  return (
    db.select().from(users).where(eq(users.email, email)).get() ?? row
  );
}

/**
 * Check if a buyer with a given phone already exists.
 * Avoids duplicate seed rows when re-running the script.
 */
function buyerExists(phone: string) {
  const row = db
    .select({ id: buyers.id })
    .from(buyers)
    .where(eq(buyers.phone, phone))
    .get();
  return !!row;
}

function main() {
  const demo = getOrCreateUser("demo@example.com", "user");
  getOrCreateUser("admin@example.com", "admin");

  const now = new Date().toISOString();

  const seedRows = [
    {
      id: randomUUID(),
      fullName: "Asha Verma",
      email: "asha@example.com",
      phone: "9876543210",
      city: "Chandigarh",
      propertyType: "Apartment",
      bhk: "2",
      purpose: "Buy",
      budgetMin: 5_000_000,
      budgetMax: 8_000_000,
      timeline: "0-3m",
      source: "Website",
      notes: "Prefers north-facing",
      tags: JSON.stringify(["hot", "NRI"]),
      status: "Qualified",
      ownerId: demo.id,
      updatedAt: now,
    },
    {
      id: randomUUID(),
      fullName: "Rahul Kumar",
      email: null,
      phone: "9988776655",
      city: "Mohali",
      propertyType: "Plot",
      bhk: null,
      purpose: "Buy",
      budgetMin: 3_000_000,
      budgetMax: 4_000_000,
      timeline: "3-6m",
      source: "Referral",
      notes: null,
      tags: JSON.stringify(["budget-conscious"]),
      status: "New",
      ownerId: demo.id,
      updatedAt: now,
    },
  ] as const;

  for (const row of seedRows) {
    if (!buyerExists(row.phone)) {
      db.insert(buyers).values(row).run();
    }
  }

  console.log("Seeded sample users and buyers.");
}

main();