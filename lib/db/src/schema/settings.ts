import { pgTable, text, serial, numeric, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("settings", {
  id: serial("id").primaryKey(),
  guestHouseName: text("guest_house_name").notNull().default("My Guest House"),
  address: text("address").notNull().default(""),
  phoneNumber: text("phone_number").notNull().default(""),
  gstin: text("gstin"),
  logo: text("logo"),
  cgstRate: numeric("cgst_rate", { precision: 5, scale: 2 }).notNull().default("6"),
  sgstRate: numeric("sgst_rate", { precision: 5, scale: 2 }).notNull().default("6"),
  igstRate: numeric("igst_rate", { precision: 5, scale: 2 }).notNull().default("0"),
  thankYouMessage: text("thank_you_message"),
  authorizedSignatory: text("authorized_signatory"),
  signatureStyle: text("signature_style").default("Dancing Script"),
  signatureSize: text("signature_size").default("medium"),
  signatureColor: text("signature_color").default("#1a3a8a"),
  showSignature: boolean("show_signature").default(true),
  showStamp: boolean("show_stamp").default(true),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({
  id: true,
});

export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
