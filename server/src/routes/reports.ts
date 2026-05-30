import { Router } from "express";
import { db } from "../db/client.js";
import { reports } from "../db/schema.js";
import { eq, desc } from "drizzle-orm";
import { randomUUID } from "crypto";

const router = Router();

router.get("/", async (req, res) => {
  const auth = (req as any).auth;
  const userId = auth?.userId;
  let rows;
  if (userId) {
    rows = await db.select().from(reports).where(eq(reports.userId, userId)).orderBy(desc(reports.createdAt)).limit(50);
  } else {
    rows = await db.select().from(reports).orderBy(desc(reports.createdAt)).limit(20);
  }
  res.json({ reports: rows });
});

router.get("/shared/:token", async (req, res) => {
  const [report] = await db.select().from(reports).where(eq(reports.shareToken, req.params.token));
  if (!report) { res.status(404).json({ error: "Not found" }); return; }
  res.json(report);
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [report] = await db.select().from(reports).where(eq(reports.id, id));
  if (!report) { res.status(404).json({ error: "Not found" }); return; }
  res.json(report);
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(reports).where(eq(reports.id, id));
  res.json({ ok: true });
});

router.post("/:id/share", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const token = randomUUID().replace(/-/g, "");
  const [updated] = await db.update(reports).set({ shareToken: token }).where(eq(reports.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  const origin = req.headers.origin || `${req.protocol}://${req.headers.host}`;
  res.json({ url: `${origin}/shared/${token}` });
});

export default router;
