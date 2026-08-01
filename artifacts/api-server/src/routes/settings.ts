import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, settingsTable } from "@workspace/db";
import {
  GetSettingsResponse,
  UpdateSettingsBody,
  UpdateSettingsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

// Helper: parse numeric fields
function parseSettings(row: typeof settingsTable.$inferSelect) {
  return {
    ...row,
    cgstRate: Number(row.cgstRate),
    sgstRate: Number(row.sgstRate),
    igstRate: Number(row.igstRate),
  };
}

// Ensure default settings row exists
async function ensureSettings() {
  const rows = await db.select().from(settingsTable);
  if (rows.length === 0) {
    const [created] = await db
      .insert(settingsTable)
      .values({
        guestHouseName: "My Guest House",
        address: "123 Main Street, City, State 000000",
        phoneNumber: "+91 00000 00000",
        gstin: null,
        logo: null,
        cgstRate: "6",
        sgstRate: "6",
        igstRate: "0",
        thankYouMessage: "Thank you for staying with us. We hope to see you again!",
        authorizedSignatory: "Manager",
      })
      .returning();
    return created;
  }
  return rows[0];
}

// GET /settings
router.get("/settings", async (req, res): Promise<void> => {
  const settings = await ensureSettings();
  res.json(GetSettingsResponse.parse(parseSettings(settings)));
});

// PATCH /settings
router.patch("/settings", async (req, res): Promise<void> => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await ensureSettings();

  const [updated] = await db
    .update(settingsTable)
    .set(parsed.data as Partial<typeof settingsTable.$inferInsert>)
    .where(eq(settingsTable.id, existing.id))
    .returning();

  res.json(UpdateSettingsResponse.parse(parseSettings(updated)));
});

export default router;
