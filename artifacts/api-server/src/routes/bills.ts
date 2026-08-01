import { Router, type IRouter } from "express";
import { eq, ilike, or, desc, sql } from "drizzle-orm";
import { db, billsTable } from "@workspace/db";
import {
  ListBillsQueryParams,
  CreateBillBody,
  CreateBillResponse,
  GetBillStatsResponse,
  GetNextInvoiceNumberResponse,
  GetBillParams,
  GetBillResponse,
  UpdateBillParams,
  UpdateBillBody,
  UpdateBillResponse,
  DeleteBillParams,
  ListBillsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

// Helper: parse numeric db fields back to numbers
function parseBill(row: typeof billsTable.$inferSelect) {
  return {
    ...row,
    numberOfGuests: Number(row.numberOfGuests),
    numberOfNights: Number(row.numberOfNights),
    ratePerNight: Number(row.ratePerNight),
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    cgst: Number(row.cgst),
    sgst: Number(row.sgst),
    igst: Number(row.igst),
    roundOff: Number(row.roundOff),
    grandTotal: Number(row.grandTotal),
    amountPaid: Number(row.amountPaid),
    balance: Number(row.balance),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

// GET /bills/stats — must come before /bills/:id
router.get("/bills/stats", async (req, res): Promise<void> => {
  const allBills = await db.select().from(billsTable);
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  let totalRevenue = 0;
  let revenueThisMonth = 0;
  let billsThisMonth = 0;
  let savedBills = 0;
  let draftBills = 0;

  for (const bill of allBills) {
    const grand = Number(bill.grandTotal);
    totalRevenue += grand;

    if (new Date(bill.createdAt) >= startOfMonth) {
      billsThisMonth++;
      revenueThisMonth += grand;
    }

    if (bill.status === "saved" || bill.status === "printed") savedBills++;
    if (bill.status === "draft") draftBills++;
  }

  const stats = GetBillStatsResponse.parse({
    totalBills: allBills.length,
    totalRevenue,
    billsThisMonth,
    revenueThisMonth,
    savedBills,
    draftBills,
  });

  res.json(stats);
});

// GET /bills/next-invoice-number — must come before /bills/:id
router.get("/bills/next-invoice-number", async (req, res): Promise<void> => {
  const year = new Date().getFullYear();
  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(billsTable);
  const count = Number(result[0]?.count ?? 0);
  const invoiceNumber = `GH-${year}-${String(count + 1).padStart(4, "0")}`;
  res.json(GetNextInvoiceNumberResponse.parse({ invoiceNumber }));
});

// GET /bills
router.get("/bills", async (req, res): Promise<void> => {
  const parsed = ListBillsQueryParams.safeParse(req.query);
  const search = parsed.success ? parsed.data.search : undefined;
  const statusFilter = parsed.success ? parsed.data.status : undefined;

  let rows = await db.select().from(billsTable).orderBy(desc(billsTable.createdAt));

  if (search) {
    const s = search.toLowerCase();
    rows = rows.filter(
      (r) =>
        r.guestName.toLowerCase().includes(s) ||
        r.mobileNumber.includes(s) ||
        r.roomNumber.toLowerCase().includes(s) ||
        r.invoiceNumber.toLowerCase().includes(s)
    );
  }

  if (statusFilter) {
    rows = rows.filter((r) => r.status === statusFilter);
  }

  res.json(ListBillsResponse.parse(rows.map(parseBill)));
});

// POST /bills
router.post("/bills", async (req, res): Promise<void> => {
  const parsed = CreateBillBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;

  // Auto-generate invoice number if not provided
  let invoiceNumber = (data as Record<string, unknown>)["invoiceNumber"] as string | undefined;
  if (!invoiceNumber) {
    const year = new Date().getFullYear();
    const result = await db.select({ count: sql<number>`count(*)` }).from(billsTable);
    const count = Number(result[0]?.count ?? 0);
    invoiceNumber = `GH-${year}-${String(count + 1).padStart(4, "0")}`;
  }

  const [bill] = await db
    .insert(billsTable)
    .values({
      invoiceNumber,
      guestName: data.guestName,
      mobileNumber: data.mobileNumber,
      address: data.address ?? null,
      idProofType: data.idProofType ?? null,
      idNumber: data.idNumber ?? null,
      numberOfGuests: String(data.numberOfGuests),
      roomNumber: data.roomNumber,
      roomType: data.roomType,
      checkInDate: data.checkInDate,
      checkInTime: data.checkInTime,
      checkOutDate: data.checkOutDate,
      checkOutTime: data.checkOutTime,
      numberOfNights: String(data.numberOfNights),
      ratePerNight: String(data.ratePerNight),
      charges: data.charges ?? [],
      subtotal: String(data.subtotal),
      discount: String(data.discount),
      cgst: String(data.cgst),
      sgst: String(data.sgst),
      igst: String(data.igst),
      roundOff: String(data.roundOff),
      grandTotal: String(data.grandTotal),
      paymentMethod: data.paymentMethod,
      amountPaid: String(data.amountPaid),
      balance: String(data.balance),
      transactionId: data.transactionId ?? null,
      status: data.status ?? "draft",
    })
    .returning();

  res.status(201).json(CreateBillResponse.parse(parseBill(bill)));
});

// GET /bills/:id
router.get("/bills/:id", async (req, res): Promise<void> => {
  const params = GetBillParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [bill] = await db
    .select()
    .from(billsTable)
    .where(eq(billsTable.id, params.data.id));

  if (!bill) {
    res.status(404).json({ error: "Bill not found" });
    return;
  }

  res.json(GetBillResponse.parse(parseBill(bill)));
});

// PATCH /bills/:id
router.patch("/bills/:id", async (req, res): Promise<void> => {
  const params = UpdateBillParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateBillBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [bill] = await db
    .update(billsTable)
    .set(parsed.data as Partial<typeof billsTable.$inferInsert>)
    .where(eq(billsTable.id, params.data.id))
    .returning();

  if (!bill) {
    res.status(404).json({ error: "Bill not found" });
    return;
  }

  res.json(UpdateBillResponse.parse(parseBill(bill)));
});

// DELETE /bills/:id
router.delete("/bills/:id", async (req, res): Promise<void> => {
  const params = DeleteBillParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [bill] = await db
    .delete(billsTable)
    .where(eq(billsTable.id, params.data.id))
    .returning();

  if (!bill) {
    res.status(404).json({ error: "Bill not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
