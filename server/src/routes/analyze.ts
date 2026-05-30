import { Router } from "express";
import { z } from "zod";
import { db } from "../db/client.js";
import { reports } from "../db/schema.js";
import { runAnalysis } from "../lib/analyzer.js";

const router = Router();

const AnalyzeBody = z.object({
  url: z.string().url(),
});

router.post("/", async (req, res) => {
  const parsed = AnalyzeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid URL" });
    return;
  }

  const { url } = parsed.data;
  const auth = (req as any).auth;
  const userId = auth?.userId || null;

  const [report] = await db
    .insert(reports)
    .values({ url, userId, status: "pending", issues: [], categoryScores: [], screenshots: [] })
    .returning();

  res.json(report);
  runAnalysis(db, report.id, url, reports).catch(console.error);
});

export default router;
