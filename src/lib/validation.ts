import { z } from "zod";

export const cities = ["Chandigarh","Mohali","Zirakpur","Panchkula","Other"] as const;
export const propertyTypes = ["Apartment","Villa","Plot","Office","Retail"] as const;
export const bhkEnum = ["1","2","3","4","Studio"] as const;
export const purposes = ["Buy","Rent"] as const;
export const timelines = ["0-3m","3-6m",">6m","Exploring"] as const;
export const sources = ["Website","Referral","Walk-in","Call","Other"] as const;
export const statuses = ["New","Qualified","Contacted","Visited","Negotiation","Converted","Dropped"] as const;

export const buyerInputSchema = z.object({
  fullName: z.string().min(2).max(80),
  email: z.string().email().optional(),
  phone: z.string().regex(/^\d{10,15}$/),
  city: z.enum(cities),
  propertyType: z.enum(propertyTypes),
  bhk: z.enum(bhkEnum).optional(),
  purpose: z.enum(purposes),
  budgetMin: z.number().int().nonnegative().optional(),
  budgetMax: z.number().int().nonnegative().optional(),
  timeline: z.enum(timelines),
  source: z.enum(sources),
  notes: z.string().max(1000).optional(),
  tags: z.array(z.string()).optional(),
  status: z.enum(statuses).optional()
}).refine((data) => {
  if ((data.propertyType === "Apartment" || data.propertyType === "Villa") && !data.bhk) return false;
  return true;
}, { message: "bhk is required for Apartment/Villa", path: ["bhk"] })
.refine((data) => {
  if (data.budgetMin != null && data.budgetMax != null) return data.budgetMax >= data.budgetMin;
  return true;
}, { message: "budgetMax must be ≥ budgetMin", path: ["budgetMax"] });

export type BuyerInput = z.infer<typeof buyerInputSchema>;

// shape used on client
export type Buyer = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  city: typeof cities[number];
  propertyType: typeof propertyTypes[number];
  bhk: typeof bhkEnum[number] | null;
  purpose: typeof purposes[number];
  budgetMin: number | null;
  budgetMax: number | null;
  timeline: typeof timelines[number];
  source: typeof sources[number];
  notes: string | null;
  tags: string[] | null;
  status: typeof statuses[number];
  ownerId: string;
  updatedAt: string;
}
