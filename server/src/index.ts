import "dotenv/config";
import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import { createRequire } from "module";
import { db } from "./db/client.js";
import analyzeRouter from "./routes/analyze.js";
import reportsRouter from "./routes/reports.js";
import statsRouter from "./routes/stats.js";

const app = express();

app.use(cors({ credentials: true, origin: true }));
app.use(express.json());

const hasValidClerkKeys =
  typeof process.env.CLERK_PUBLISHABLE_KEY === "string" &&
  typeof process.env.CLERK_SECRET_KEY === "string" &&
  process.env.CLERK_PUBLISHABLE_KEY.trim() !== "" &&
  process.env.CLERK_SECRET_KEY.trim() !== "" &&
  !process.env.CLERK_PUBLISHABLE_KEY.includes("YOUR_") &&
  !process.env.CLERK_SECRET_KEY.includes("YOUR_");

if (hasValidClerkKeys) {
  app.use(
    clerkMiddleware({
      publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
      secretKey: process.env.CLERK_SECRET_KEY,
    }),
  );
} else {
  console.warn("CLERK environment variables are missing or placeholder values. Authentication is disabled.");
}

app.use("/api/analyze", analyzeRouter);
app.use("/api/reports", reportsRouter);
app.use("/api/stats", statsRouter);

app.get("/api/healthz", (_req, res) => res.json({ ok: true }));

const PORT = Number(process.env.PORT || 5000);
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
