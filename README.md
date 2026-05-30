# BugHunter AI — VS Code Starter

A full-stack SaaS that analyzes any URL and returns a structured bug report covering SEO, accessibility, security headers, performance, broken links, console errors, mobile rendering, and visual screenshots.

## Stack

- **Frontend**: React 18 + Vite + Tailwind CSS v4 + Wouter routing
- **Backend**: Express 5 + Playwright + OpenAI
- **Database**: PostgreSQL + Drizzle ORM
- **Auth**: Clerk (email + Google)
- **Validation**: Zod

## Prerequisites

- Node.js 20+ and pnpm (`npm i -g pnpm`)
- PostgreSQL database (local or [Supabase](https://supabase.com) free tier)
- [Clerk](https://clerk.com) account (free tier)
- [OpenAI](https://platform.openai.com) API key (optional — skips AI summary if missing)
- Playwright Chromium: `npx playwright install chromium`

## Quick Start

### 1. Install dependencies

```bash
pnpm install
```

### 2. Set up environment variables

Copy the example files and fill in your values:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**`server/.env`**
```env
DATABASE_URL=postgresql://user:password@localhost:5432/bughunter
CLERK_SECRET_KEY=sk_test_...
CLERK_PUBLISHABLE_KEY=pk_test_...
OPENAI_API_KEY=sk-...        # optional
PORT=5000
```

**`client/.env`**
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_API_BASE_URL=http://localhost:5000
```

### 3. Push the database schema

```bash
cd server && pnpm db:push
```

### 4. Start development servers

In two terminals:

```bash
# Terminal 1 — API server
cd server && pnpm dev

# Terminal 2 — Frontend
cd client && pnpm dev
```

Open [http://localhost:5173](http://localhost:5173).

## Project Structure

```
bughunter-vscode/
├── client/              # React + Vite frontend
│   ├── src/
│   │   ├── components/  # Navbar, ScoreGauge, BugCard
│   │   ├── pages/       # Landing, Dashboard, Report, SharedReport
│   │   ├── lib/         # API client, query client
│   │   ├── App.tsx
│   │   └── index.css
│   └── package.json
├── server/              # Express API
│   ├── src/
│   │   ├── lib/         # analyzer.ts (Playwright + OpenAI)
│   │   ├── routes/      # analyze, reports, stats
│   │   ├── db/          # Drizzle schema + client
│   │   └── index.ts
│   └── package.json
└── README.md
```

## Deployment

- **Frontend**: Vercel / Netlify — set env vars in the dashboard
- **Backend**: Railway / Render / Fly.io — set env vars, ensure Playwright Chromium is installed
- **Database**: Supabase / Neon / Railway Postgres

## Notes

- Reports are analyzed asynchronously. The frontend polls `/api/reports/:id` every 2s while status is `pending` or `running`.
- The OpenAI key is optional — the app runs fully without it (AI summary section is hidden).
- Playwright uses `--no-sandbox` for containerized environments. Remove that flag if running locally with a full OS.
