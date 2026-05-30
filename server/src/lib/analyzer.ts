import { db } from "../db/client.js";
import { reports } from "../db/schema.js";
import { eq } from "drizzle-orm";
import { chromium } from "playwright";
import OpenAI from "openai";
import { logger } from "./logger.js";

interface BugIssue {
  id: string;
  category: "performance" | "security" | "accessibility" | "seo" | "broken_links" | "console_errors" | "mobile" | "visual";
  severity: "critical" | "warning" | "info" | "passed";
  title: string;
  description: string;
  recommendation: string;
  screenshot?: string | null;
  details?: string | null;
}

interface CategoryScore {
  category: string;
  score: number;
  issues: number;
  warnings: number;
  passed: number;
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

async function checkSecurity(url: string): Promise<BugIssue[]> {
  const issues: BugIssue[] = [];
  try {
    const res = await fetch(url, { method: "HEAD" });
    const headers = res.headers;
    const isHttps = url.startsWith("https://");

    if (!isHttps) {
      issues.push({
        id: uid(), category: "security", severity: "critical",
        title: "Site not served over HTTPS",
        description: "The URL uses HTTP instead of HTTPS. All data is transmitted unencrypted.",
        recommendation: "Configure your server with an SSL/TLS certificate and redirect HTTP to HTTPS.",
      });
    }

    const securityHeaders = [
      { header: "strict-transport-security", title: "Missing HSTS header", severity: "warning" as const, recommendation: "Add 'Strict-Transport-Security: max-age=31536000; includeSubDomains' to enforce HTTPS." },
      { header: "x-content-type-options", title: "Missing X-Content-Type-Options header", severity: "warning" as const, recommendation: "Add 'X-Content-Type-Options: nosniff' to prevent MIME-type sniffing attacks." },
      { header: "x-frame-options", title: "Missing X-Frame-Options header", severity: "warning" as const, recommendation: "Add 'X-Frame-Options: DENY' or 'SAMEORIGIN' to prevent clickjacking." },
      { header: "content-security-policy", title: "Missing Content-Security-Policy header", severity: "warning" as const, recommendation: "Define a Content Security Policy to reduce XSS risk." },
      { header: "referrer-policy", title: "Missing Referrer-Policy header", severity: "info" as const, recommendation: "Add 'Referrer-Policy: strict-origin-when-cross-origin' to control referrer information." },
      { header: "permissions-policy", title: "Missing Permissions-Policy header", severity: "info" as const, recommendation: "Add a Permissions-Policy header to control browser feature access." },
    ];

    for (const sh of securityHeaders) {
      if (!headers.get(sh.header)) {
        issues.push({
          id: uid(), category: "security", severity: sh.severity,
          title: sh.title,
          description: `The '${sh.header}' HTTP response header is absent.`,
          recommendation: sh.recommendation,
        });
      } else {
        issues.push({
          id: uid(), category: "security", severity: "passed",
          title: `${sh.header} header present`,
          description: `The '${sh.header}' header is correctly set.`,
          recommendation: "No action needed.",
        });
      }
    }
  } catch (err) {
    issues.push({
      id: uid(), category: "security", severity: "critical",
      title: "Failed to fetch URL headers",
      description: "The URL could not be reached or returned an error.",
      recommendation: "Ensure the URL is publicly accessible and returns a valid HTTP response.",
    });
  }
  return issues;
}

async function runBrowserAnalysis(url: string): Promise<{
  issues: BugIssue[];
  screenshots: string[];
  perfMetrics: Record<string, number>;
}> {
  const issues: BugIssue[] = [];
  const screenshots: string[] = [];
  let perfMetrics: Record<string, number> = {};

  let browser;
  try {
    browser = await chromium.launch({ args: ["--no-sandbox", "--disable-setuid-sandbox"] });
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      userAgent: "Mozilla/5.0 (compatible; BugHunterAI/1.0)",
    });
    const page = await context.newPage();

    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    const failedRequests: string[] = [];
    page.on("requestfailed", (req) => {
      failedRequests.push(req.url());
    });

    const startTime = Date.now();
    try {
      await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
    } catch {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
    }
    const loadTime = Date.now() - startTime;

    // Desktop screenshot
    const desktopShot = await page.screenshot({ fullPage: true, type: "jpeg", quality: 60 });
    screenshots.push(`data:image/jpeg;base64,${desktopShot.toString("base64")}`);

    // Performance metrics
    const perfEntries = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
      return {
        domContentLoaded: nav?.domContentLoadedEventEnd - nav?.startTime || 0,
        loadEvent: nav?.loadEventEnd - nav?.startTime || 0,
        ttfb: nav?.responseStart - nav?.requestStart || 0,
      };
    });
    perfMetrics = { loadTime, ...perfEntries };

    // Performance issues
    if (loadTime > 5000) {
      issues.push({ id: uid(), category: "performance", severity: "critical", title: "Extremely slow page load", description: `Page took ${(loadTime / 1000).toFixed(1)}s to load. Users expect pages under 3s.`, recommendation: "Optimize images, enable compression (gzip/brotli), use a CDN, and reduce render-blocking resources." });
    } else if (loadTime > 3000) {
      issues.push({ id: uid(), category: "performance", severity: "warning", title: "Slow page load time", description: `Page took ${(loadTime / 1000).toFixed(1)}s to load.`, recommendation: "Consider lazy-loading images, minifying JS/CSS, and enabling browser caching." });
    } else {
      issues.push({ id: uid(), category: "performance", severity: "passed", title: "Good page load time", description: `Page loaded in ${(loadTime / 1000).toFixed(1)}s.`, recommendation: "No action needed." });
    }

    if (perfEntries.ttfb > 600) {
      issues.push({ id: uid(), category: "performance", severity: "warning", title: "High Time to First Byte (TTFB)", description: `TTFB is ${perfEntries.ttfb.toFixed(0)}ms. Recommended: under 600ms.`, recommendation: "Optimize server response time, use caching, or upgrade hosting." });
    }

    // Console errors
    if (consoleErrors.length > 0) {
      issues.push({ id: uid(), category: "console_errors", severity: "critical", title: `${consoleErrors.length} console error(s) detected`, description: `Errors found: ${consoleErrors.slice(0, 3).join("; ")}`, recommendation: "Fix JavaScript errors to prevent broken functionality for users.", details: consoleErrors.join("\n") });
    } else {
      issues.push({ id: uid(), category: "console_errors", severity: "passed", title: "No console errors detected", description: "The page loaded without any JavaScript console errors.", recommendation: "No action needed." });
    }

    // Broken links / failed requests
    if (failedRequests.length > 0) {
      issues.push({ id: uid(), category: "broken_links", severity: "warning", title: `${failedRequests.length} failed network request(s)`, description: `Resources failed to load: ${failedRequests.slice(0, 3).join(", ")}`, recommendation: "Check for broken URLs, expired CDN resources, or misconfigured assets.", details: failedRequests.join("\n") });
    } else {
      issues.push({ id: uid(), category: "broken_links", severity: "passed", title: "No broken resource requests", description: "All detected network requests succeeded.", recommendation: "No action needed." });
    }

    // SEO checks
    const seoData = await page.evaluate(() => {
      const title = document.title;
      const meta = (name: string) => document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.content || "";
      const ogTitle = document.querySelector<HTMLMetaElement>(`meta[property="og:title"]`)?.content || "";
      const canonical = document.querySelector<HTMLLinkElement>(`link[rel="canonical"]`)?.href || "";
      const h1Count = document.querySelectorAll("h1").length;
      const imgAlt = [...document.querySelectorAll("img")].filter((i) => !i.alt).length;
      const metaDesc = meta("description");
      const robots = meta("robots");
      return { title, metaDesc, ogTitle, canonical, h1Count, imgAlt, robots };
    });

    if (!seoData.title) {
      issues.push({ id: uid(), category: "seo", severity: "critical", title: "Missing page title", description: "The <title> tag is missing. This is critical for SEO and browser tabs.", recommendation: "Add a descriptive <title> tag to the <head> of your page." });
    } else if (seoData.title.length < 10 || seoData.title.length > 60) {
      issues.push({ id: uid(), category: "seo", severity: "warning", title: "Page title length not optimal", description: `Title is ${seoData.title.length} characters. Recommended: 30–60 characters.`, recommendation: "Adjust your title to be between 30–60 characters for best SERP display." });
    } else {
      issues.push({ id: uid(), category: "seo", severity: "passed", title: "Page title looks good", description: `Title: "${seoData.title}"`, recommendation: "No action needed." });
    }

    if (!seoData.metaDesc) {
      issues.push({ id: uid(), category: "seo", severity: "critical", title: "Missing meta description", description: "No meta description found. This affects search engine snippets.", recommendation: "Add a <meta name='description' content='...'> tag with 120–155 characters." });
    } else if (seoData.metaDesc.length < 70 || seoData.metaDesc.length > 160) {
      issues.push({ id: uid(), category: "seo", severity: "warning", title: "Meta description length not optimal", description: `Description is ${seoData.metaDesc.length} characters. Recommended: 120–155.`, recommendation: "Adjust the meta description to 120–155 characters." });
    } else {
      issues.push({ id: uid(), category: "seo", severity: "passed", title: "Meta description looks good", description: "Meta description is present and the right length.", recommendation: "No action needed." });
    }

    if (!seoData.ogTitle) {
      issues.push({ id: uid(), category: "seo", severity: "warning", title: "Missing Open Graph title", description: "No og:title meta tag found. Social sharing previews will be basic.", recommendation: "Add <meta property='og:title' content='...'> for better social sharing." });
    }

    if (seoData.h1Count === 0) {
      issues.push({ id: uid(), category: "seo", severity: "critical", title: "Missing H1 heading", description: "No H1 heading found on the page. H1 is important for SEO structure.", recommendation: "Add exactly one <h1> tag that describes the page's main topic." });
    } else if (seoData.h1Count > 1) {
      issues.push({ id: uid(), category: "seo", severity: "warning", title: "Multiple H1 headings", description: `Found ${seoData.h1Count} H1 headings. Best practice is one H1 per page.`, recommendation: "Reduce to a single H1 tag. Use H2-H6 for subheadings." });
    } else {
      issues.push({ id: uid(), category: "seo", severity: "passed", title: "Single H1 heading present", description: "Page has exactly one H1 heading.", recommendation: "No action needed." });
    }

    if (seoData.imgAlt > 0) {
      issues.push({ id: uid(), category: "seo", severity: "warning", title: `${seoData.imgAlt} image(s) missing alt text`, description: `${seoData.imgAlt} images have no alt attribute.`, recommendation: "Add descriptive alt attributes to all images for SEO and accessibility." });
    }

    if (!seoData.canonical) {
      issues.push({ id: uid(), category: "seo", severity: "info", title: "No canonical URL specified", description: "Missing <link rel='canonical'> tag.", recommendation: "Add a canonical link tag to specify the preferred URL for this page." });
    }

    // Accessibility checks
    const a11yData = await page.evaluate(() => {
      const noLang = !document.documentElement.lang;
      const inputs = [...document.querySelectorAll("input, textarea, select")];
      const unlabeledInputs = inputs.filter((el) => {
        const id = (el as HTMLElement).id;
        return !id || !document.querySelector(`label[for="${id}"]`);
      }).length;
      const emptyButtons = [...document.querySelectorAll("button, a")].filter(
        (el) => !el.textContent?.trim() && !el.getAttribute("aria-label")
      ).length;
      const contrastIssues = 0; // Would need real contrast calculation
      return { noLang, unlabeledInputs, emptyButtons, contrastIssues };
    });

    if (a11yData.noLang) {
      issues.push({ id: uid(), category: "accessibility", severity: "critical", title: "Missing lang attribute on <html>", description: "The <html> element has no lang attribute. Screen readers need this.", recommendation: "Add lang='en' (or appropriate language code) to your <html> tag." });
    } else {
      issues.push({ id: uid(), category: "accessibility", severity: "passed", title: "Language attribute present", description: "The <html> tag has a lang attribute.", recommendation: "No action needed." });
    }

    if (a11yData.unlabeledInputs > 0) {
      issues.push({ id: uid(), category: "accessibility", severity: "critical", title: `${a11yData.unlabeledInputs} input(s) without labels`, description: "Form inputs without associated labels are inaccessible to screen reader users.", recommendation: "Use <label for='id'> or aria-label attributes for all form inputs." });
    } else {
      issues.push({ id: uid(), category: "accessibility", severity: "passed", title: "All inputs appear to have labels", description: "No obviously unlabeled form inputs detected.", recommendation: "No action needed." });
    }

    if (a11yData.emptyButtons > 0) {
      issues.push({ id: uid(), category: "accessibility", severity: "warning", title: `${a11yData.emptyButtons} empty button/link(s) detected`, description: "Buttons or links with no text content or aria-label are not accessible.", recommendation: "Add visible text or aria-label attributes to all interactive elements." });
    }

    // Mobile check
    const mobilePage = await context.newPage();
    await mobilePage.setViewportSize({ width: 375, height: 812 });
    try {
      await mobilePage.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
    } catch {
      // ignore
    }

    const mobileData = await mobilePage.evaluate(() => {
      const viewport = document.querySelector("meta[name='viewport']");
      const hasViewport = !!viewport;
      return { hasViewport };
    });

    if (!mobileData.hasViewport) {
      issues.push({ id: uid(), category: "mobile", severity: "critical", title: "Missing viewport meta tag", description: "No viewport meta tag found. The site will not render correctly on mobile devices.", recommendation: "Add <meta name='viewport' content='width=device-width, initial-scale=1'> to <head>." });
    } else {
      issues.push({ id: uid(), category: "mobile", severity: "passed", title: "Viewport meta tag present", description: "The page has a viewport meta tag for mobile compatibility.", recommendation: "No action needed." });
    }

    const mobileShot = await mobilePage.screenshot({ type: "jpeg", quality: 60 });
    screenshots.push(`data:image/jpeg;base64,${mobileShot.toString("base64")}`);
    await mobilePage.close();
    await context.close();
  } catch (err) {
    logger.error({ err }, "Browser analysis failed");
    issues.push({ id: uid(), category: "visual", severity: "critical", title: "Browser analysis failed", description: "Could not load the page in a headless browser.", recommendation: "Ensure the URL is publicly accessible and does not block automated access." });
  } finally {
    if (browser) await browser.close();
  }

  return { issues, screenshots, perfMetrics };
}

async function getAiSummary(url: string, issues: BugIssue[]): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return "";

  try {
    const openai = new OpenAI({ apiKey });
    const critical = issues.filter((i) => i.severity === "critical").length;
    const warnings = issues.filter((i) => i.severity === "warning").length;
    const passed = issues.filter((i) => i.severity === "passed").length;

    const topIssues = issues.filter((i) => i.severity === "critical" || i.severity === "warning")
      .slice(0, 5)
      .map((i) => `- ${i.title}: ${i.description}`)
      .join("\n");

    const res = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 300,
      messages: [{
        role: "user",
        content: `You are a web quality expert. Summarize this bug report for ${url} in 2-3 sentences. Be concise and actionable.\n\nStats: ${critical} critical issues, ${warnings} warnings, ${passed} passed checks.\n\nTop issues:\n${topIssues}`
      }]
    });

    return res.choices[0]?.message?.content || "";
  } catch (err) {
    logger.error({ err }, "OpenAI summary failed");
    return "";
  }
}

function calculateCategoryScore(category: string, issues: BugIssue[]): CategoryScore {
  const categoryIssues = issues.filter((i) => i.category === category);
  const criticalCount = categoryIssues.filter((i) => i.severity === "critical").length;
  const warningCount = categoryIssues.filter((i) => i.severity === "warning").length;
  const passedCount = categoryIssues.filter((i) => i.severity === "passed").length;
  const total = categoryIssues.length || 1;

  const score = Math.max(0, Math.round(
    100 - (criticalCount * 30) - (warningCount * 10) + (passedCount * 5)
  ));

  return { category, score: Math.min(100, score), issues: criticalCount, warnings: warningCount, passed: passedCount };
}

export async function runAnalysis(reportId: number, url: string) {
  await db.update(reports).set({ status: "running" }).where(eq(reports.id, reportId));

  try {
    const [securityIssues, browserResult] = await Promise.all([
      checkSecurity(url),
      runBrowserAnalysis(url),
    ]);

    const allIssues = [...securityIssues, ...browserResult.issues];

    const categories = ["performance", "security", "accessibility", "seo", "broken_links", "console_errors", "mobile", "visual"];
    const categoryScores = categories.map((cat) => calculateCategoryScore(cat, allIssues));

    const criticalCount = allIssues.filter((i) => i.severity === "critical").length;
    const warningCount = allIssues.filter((i) => i.severity === "warning").length;
    const passedCount = allIssues.filter((i) => i.severity === "passed").length;

    const overallScore = Math.round(
      categoryScores.reduce((sum, cs) => sum + cs.score, 0) / categoryScores.length
    );

    const aiSummary = await getAiSummary(url, allIssues);

    await db.update(reports).set({
      status: "completed",
      overallScore,
      criticalCount,
      warningCount,
      passedCount,
      issues: allIssues as any,
      categoryScores: categoryScores as any,
      screenshots: browserResult.screenshots as any,
      aiSummary,
      updatedAt: new Date(),
    }).where(eq(reports.id, reportId));

    logger.info({ reportId, overallScore, criticalCount }, "Analysis completed");
  } catch (err) {
    logger.error({ err, reportId }, "Analysis failed");
    await db.update(reports).set({ status: "failed", updatedAt: new Date() }).where(eq(reports.id, reportId));
  }
}
