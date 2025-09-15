import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  role: text("role").notNull().default("user") // "user" | "admin"
});

export const buyers = sqliteTable("buyers", {
  id: text("id").primaryKey(),
  fullName: text("fullName").notNull(),
  email: text("email"),
  phone: text("phone").notNull(),
  city: text("city").notNull(),
  propertyType: text("propertyType").notNull(),
  bhk: text("bhk"),
  purpose: text("purpose").notNull(),
  budgetMin: integer("budgetMin"),
  budgetMax: integer("budgetMax"),
  timeline: text("timeline").notNull(),
  source: text("source").notNull(),
  notes: text("notes"),
  tags: text("tags"), // JSON string array
  status: text("status").notNull().default("New"),
  ownerId: text("ownerId").notNull(),
  updatedAt: text("updatedAt").notNull()
});

export const buyerHistory = sqliteTable("buyer_history", {
  id: text("id").primaryKey(),
  buyerId: text("buyerId").notNull().references(() => buyers.id),
  changedBy: text("changedBy").notNull(),
  changedAt: text("changedAt").notNull(),
  diff: text("diff").notNull() // JSON of field -> {old, new}
});
