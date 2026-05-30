import { pgTable, serial, text, integer, jsonb, timestamp } from "drizzle-orm/pg-core";

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  userId: text("user_id"),
  status: text("status").notNull().default("pending"),
  overallScore: integer("overall_score"),
  criticalCount: integer("critical_count").notNull().default(0),
  warningCount: integer("warning_count").notNull().default(0),
  passedCount: integer("passed_count").notNull().default(0),
  issues: jsonb("issues").notNull().default([]),
  categoryScores: jsonb("category_scores").notNull().default([]),
  screenshots: jsonb("screenshots").notNull().default([]),
  shareToken: text("share_token"),
  aiSummary: text("ai_summary"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
