import { pgTable, text, serial, timestamp, numeric, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const billsTable = pgTable("bills", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  guestName: text("guest_name").notNull(),
  mobileNumber: text("mobile_number").notNull(),
  address: text("address"),
  idProofType: text("id_proof_type"),
  idNumber: text("id_number"),
  numberOfGuests: numeric("number_of_guests", { precision: 10, scale: 0 }).notNull().default("1"),
  roomNumber: text("room_number").notNull(),
  roomType: text("room_type").notNull(),
  checkInDate: text("check_in_date").notNull(),
  checkInTime: text("check_in_time").notNull(),
  checkOutDate: text("check_out_date").notNull(),
  checkOutTime: text("check_out_time").notNull(),
  numberOfNights: numeric("number_of_nights", { precision: 10, scale: 2 }).notNull().default("1"),
  ratePerNight: numeric("rate_per_night", { precision: 12, scale: 2 }).notNull().default("0"),
  charges: jsonb("charges").notNull().default([]),
  subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull().default("0"),
  discount: numeric("discount", { precision: 12, scale: 2 }).notNull().default("0"),
  cgst: numeric("cgst", { precision: 12, scale: 2 }).notNull().default("0"),
  sgst: numeric("sgst", { precision: 12, scale: 2 }).notNull().default("0"),
  igst: numeric("igst", { precision: 12, scale: 2 }).notNull().default("0"),
  roundOff: numeric("round_off", { precision: 12, scale: 2 }).notNull().default("0"),
  grandTotal: numeric("grand_total", { precision: 12, scale: 2 }).notNull().default("0"),
  paymentMethod: text("payment_method").notNull().default("cash"),
  amountPaid: numeric("amount_paid", { precision: 12, scale: 2 }).notNull().default("0"),
  balance: numeric("balance", { precision: 12, scale: 2 }).notNull().default("0"),
  transactionId: text("transaction_id"),
  status: text("status").notNull().default("draft"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertBillSchema = createInsertSchema(billsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertBill = z.infer<typeof insertBillSchema>;
export type Bill = typeof billsTable.$inferSelect;
