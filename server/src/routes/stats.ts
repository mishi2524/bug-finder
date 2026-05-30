import { Router } from "express";
import { db } from "../db/client.js";
import { reports } from "../db/schema.js";
import { eq, count, avg, sum } from "drizzle-orm";

const router = Router();

router.get("/dashboard", async (req, res) => {
  const auth = (req as any).auth;
  const userId = auth?.userId;
  const rows = userId
    ? await db.select().from(reports).where(eq(reports.userId, userId))
    : await db.select().from(reports);
  const totalReports = rows.length;
  const completed = rows.filter((r) => r.status === "completed");
  const avgScore = completed.length
    ? Math.round(completed.reduce((s, r) => s + (r.overallScore ?? 0), 0) / completed.length)
    : 0;
  const totalIssues = completed.reduce((s, r) => s + r.criticalCount + r.warningCount, 0);
  res.json({ totalReports, avgScore, totalIssues });
});

export default router;
