import { boolean, date, doublePrecision, integer, numeric, pgTable, serial, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { LoadStatus, TrailerType } from "./freight";

// Zrcadlí migrations/*.sql – tabulky se zakládají migracemi, ne Drizzlem.

export type Role = "admin" | "shipper" | "carrier";

export const profiles = pgTable("profiles", {
  userId: text("user_id").primaryKey(),
  role: text("role").$type<Role>().notNull(),
  email: text("email").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const cities = pgTable("cities", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  country: text("country").notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
});

export const companies = pgTable("companies", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  type: text("type").$type<"shipper" | "carrier">().notNull(),
  name: text("name").notNull(),
  ico: text("ico").notNull(),
  contactName: text("contact_name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  city: text("city").notNull(),
  fleetCount: integer("fleet_count"),
  fleetTypes: text("fleet_types").notNull(),
  verified: boolean("verified").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const loads = pgTable("loads", {
  id: uuid("id").primaryKey().defaultRandom(),
  shipperId: uuid("shipper_id").notNull(),
  fromCityId: integer("from_city_id").notNull(),
  toCityId: integer("to_city_id").notNull(),
  loadDate: date("load_date").notNull(),
  flexDays: integer("flex_days").notNull(),
  cargo: text("cargo").notNull(),
  weightT: numeric("weight_t", { mode: "number" }).notNull(),
  ldm: numeric("ldm", { mode: "number" }),
  pallets: integer("pallets"),
  trailerType: text("trailer_type").$type<TrailerType>().notNull(),
  adr: boolean("adr").notNull(),
  price: integer("price"),
  note: text("note").notNull(),
  status: text("status").$type<LoadStatus>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const trucks = pgTable("trucks", {
  id: uuid("id").primaryKey().defaultRandom(),
  carrierId: uuid("carrier_id").notNull(),
  fromCityId: integer("from_city_id").notNull(),
  toCityId: integer("to_city_id").notNull(),
  date: date("date").notNull(),
  trailerType: text("trailer_type").$type<TrailerType>().notNull(),
  capacityT: numeric("capacity_t", { mode: "number" }).notNull(),
  ldm: numeric("ldm", { mode: "number" }),
  note: text("note").notNull(),
  status: text("status").$type<"active" | "closed" | "expired">().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const interests = pgTable("interests", {
  id: uuid("id").primaryKey().defaultRandom(),
  loadId: uuid("load_id").notNull(),
  carrierId: uuid("carrier_id").notNull(),
  message: text("message").notNull(),
  priceCounter: integer("price_counter"),
  status: text("status").$type<"pending" | "accepted" | "rejected" | "cancelled">().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  loadId: uuid("load_id").notNull(),
  authorId: uuid("author_id").notNull(),
  targetId: uuid("target_id").notNull(),
  positive: boolean("positive").notNull(),
  comment: text("comment").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const feedback = pgTable("feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: text("kind").$type<"bug" | "idea" | "impression" | "answer" | "route_request">().notNull(),
  message: text("message").notNull(),
  question: text("question"),
  thumbsUp: boolean("thumbs_up"),
  who: text("who"),
  ref: text("ref"),
  pageUrl: text("page_url"),
  appVersion: text("app_version"),
  userId: text("user_id"),
  userEmail: text("user_email"),
  role: text("role"),
  userAgent: text("user_agent"),
  viewport: text("viewport"),
  lastError: text("last_error"),
  githubIssueUrl: text("github_issue_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const routeRequests = pgTable("route_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  companyId: uuid("company_id"),
  role: text("role"),
  fromCity: text("from_city").notNull(),
  fromRadius: integer("from_radius"),
  toCity: text("to_city").notNull(),
  toRadius: integer("to_radius"),
  date: date("date"),
  trailerType: text("trailer_type"),
  note: text("note").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type City = typeof cities.$inferSelect;
export type Company = typeof companies.$inferSelect;
export type Load = typeof loads.$inferSelect;
export type Truck = typeof trucks.$inferSelect;
export type RouteRequest = typeof routeRequests.$inferSelect;
