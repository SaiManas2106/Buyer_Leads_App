CREATE TABLE IF NOT EXISTS users(
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'user'
);

CREATE TABLE IF NOT EXISTS buyers(
  id TEXT PRIMARY KEY,
  fullName TEXT NOT NULL CHECK(length(fullName) BETWEEN 2 AND 80),
  email TEXT,
  phone TEXT NOT NULL,
  city TEXT NOT NULL CHECK(city IN ('Chandigarh','Mohali','Zirakpur','Panchkula','Other')),
  propertyType TEXT NOT NULL CHECK(propertyType IN ('Apartment','Villa','Plot','Office','Retail')),
  bhk TEXT,
  purpose TEXT NOT NULL CHECK(purpose IN ('Buy','Rent')),
  budgetMin INTEGER,
  budgetMax INTEGER,
  timeline TEXT NOT NULL CHECK(timeline IN ('0-3m','3-6m','>6m','Exploring')),
  source TEXT NOT NULL CHECK(source IN ('Website','Referral','Walk-in','Call','Other')),
  notes TEXT,
  tags TEXT,
  status TEXT NOT NULL DEFAULT 'New' CHECK(status IN ('New','Qualified','Contacted','Visited','Negotiation','Converted','Dropped')),
  ownerId TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS buyer_history(
  id TEXT PRIMARY KEY,
  buyerId TEXT NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
  changedBy TEXT NOT NULL,
  changedAt TEXT NOT NULL,
  diff TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_buyers_updatedAt ON buyers(updatedAt);
CREATE INDEX IF NOT EXISTS idx_buyers_owner ON buyers(ownerId);
CREATE INDEX IF NOT EXISTS idx_buyers_search ON buyers(fullName, email, phone);
