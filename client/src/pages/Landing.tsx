import { useState } from "react";
import { useLocation } from "wouter";
import { useAnalyzeUrl } from "../lib/api";
import {
  Zap, Shield, Eye, Search, Link2, Terminal, Smartphone, ImageIcon,
  ArrowRight, ChevronRight, Sparkles, Globe
} from "lucide-react";

const features = [
  { icon: Zap, title: "Performance & Response Time", desc: "Load time, TTFB, render-blocking resources, Core Web Vitals breakdown." },
  { icon: Shield, title: "Security Headers & HTTPS", desc: "CSP, HSTS, X-Frame-Options, Referrer-Policy, and HTTPS enforcement." },
  { icon: Eye, title: "Accessibility (A11Y)", desc: "Missing labels, lang attributes, empty buttons, ARIA violations." },
  { icon: Search, title: "SEO & Meta Tags", desc: "Title, meta description, Open Graph, canonical, H1 structure." },
  { icon: Link2, title: "Broken Links", desc: "Failed network requests and unreachable resources detected live." },
  { icon: Terminal, title: "Console Errors", desc: "JavaScript exceptions and runtime errors caught during load." },
  { icon: Smartphone, title: "Mobile Responsiveness", desc: "Viewport tag, mobile rendering, and layout at 375px width." },
  { icon: ImageIcon, title: "Visual Bugs", desc: "Full-page screenshots at desktop and mobile viewports." },
];

export default function Landing() {
  const [url, setUrl] = useState("");
  const [, setLocation] = useLocation();
  const analyze = useAnalyzeUrl();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    let normalized = url.trim();
    if (!/^https?:\/\//i.test(normalized)) normalized = "https://" + normalized;
    analyze.mutate(
      { data: { url: normalized } },
      { onSuccess: (report) => setLocation(`/report/${report.id}`) }
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center px-4 pt-32 pb-20">
        {/* Badge */}
        <div className="flex items-center gap-2 px-3 py-1.5 glass rounded-full border border-white/10 mb-8 text-xs font-medium text-muted-foreground" data-testid="hero-badge">
          <Sparkles className="w-3 h-3 text-primary" />
          <span>Instant page audit</span>
          <ChevronRight className="w-3 h-3" />
        </div>

        {/* Headline */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-center leading-tight tracking-tight max-w-3xl mb-6" data-testid="hero-headline">
          Find the bugs hiding in{" "}
          <span className="gradient-text">any URL.</span>
        </h1>

        {/* Subheadline */}
        <p className="text-base sm:text-lg text-muted-foreground text-center max-w-xl mb-10 leading-relaxed" data-testid="hero-subheadline">
          Paste a link and get a clean, shareable bug report — SEO, accessibility, security headers, performance, all in seconds.
        </p>

        {/* URL Input */}
        <form onSubmit={handleSubmit} className="w-full max-w-xl" data-testid="analyze-form">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1 relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full pl-9 pr-4 py-3 rounded-xl glass border border-white/10 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all"
                data-testid="url-input"
                disabled={analyze.isPending}
              />
            </div>
            <button
              type="submit"
              disabled={analyze.isPending || !url.trim()}
              className="gradient-btn px-5 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              data-testid="generate-report-btn"
            >
              {analyze.isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  Generate Report
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
          {analyze.isError && (
            <p className="text-xs text-destructive mt-2" data-testid="analyze-error">
              Failed to analyze URL. Please check the URL and try again.
            </p>
          )}
        </form>

        {/* Trusted by hint */}
        <p className="mt-6 text-xs text-muted-foreground">
          No sign-up required — analyze any public URL instantly
        </p>
      </section>

      {/* Features */}
      <section className="px-4 pb-24 max-w-6xl mx-auto w-full">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold mb-3 tracking-tight">
            Eight dimensions of quality
          </h2>
          <p className="text-muted-foreground text-sm max-w-md mx-auto">
            Every scan covers the full surface area — from network headers to visual rendering.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <div
                key={i}
                className="glass rounded-2xl border border-white/[0.06] p-5 hover:border-white/[0.12] transition-all group"
                data-testid={`feature-card-${i}`}
              >
                <div className="w-9 h-9 rounded-xl gradient-btn flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <Icon className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-sm font-semibold mb-1.5">{f.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
