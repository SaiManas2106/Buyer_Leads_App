import { describe, it, expect } from "vitest";
import { buyerInputSchema } from "@/lib/validation";

describe("CSV row validator", () => {
  it("accepts a valid apartment with bhk and budgets", () => {
    const row = {
      fullName: "Rita Kapoor",
      email: "rita@example.com",
      phone: "9999999999",
      city: "Chandigarh",
      propertyType: "Apartment",
      bhk: "2",
      purpose: "Buy",
      budgetMin: 1000000,
      budgetMax: 2000000,
      timeline: "0-3m",
      source: "Website",
      notes: "test",
      tags: ["tag1","tag2"],
      status: "New"
    };
    const parsed = buyerInputSchema.safeParse(row);
    expect(parsed.success).toBe(true);
  });

  it("rejects when budgetMax < budgetMin", () => {
    const row = {
      fullName: "X",
      email: "x@x.com",
      phone: "9999999999",
      city: "Chandigarh",
      propertyType: "Villa",
      bhk: "3",
      purpose: "Buy",
      budgetMin: 200,
      budgetMax: 100,
      timeline: "0-3m",
      source: "Website",
      notes: "test",
      tags: [],
      status: "New"
    };
    const parsed = buyerInputSchema.safeParse(row);
    expect(parsed.success).toBe(false);
  });
});
