import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { useNavigate } from "../lib/navigate";
import { api } from "../lib/api";
import { ScoreGauge } from "../components/ScoreGauge";
import { BugCard } from "../components/BugCard";
import { ArrowLeft, Loader2, XCircle, Share2, Download, Check, AlertTriangle, CheckCircle } from "lucide-react";

export default function ReportView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState("Overview");

  useEffect(() => {
    if (!id) return;
    const poll = async () => {
      const r = await api.getReport(parseInt(id)) as any;
      setReport(r);
      setLoading(false);
      if (r.status === "pending" || r.status === "running") setTimeout(poll, 2000);
    };
    poll();
  }, [id]);

  const handleShare = async () => {
    const data = await api.shareReport(parseInt(id!)) as any;
    navigator.clipboard.writeText(data.url);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!report) return <div className="min-h-screen flex items-center justify-center"><XCircle className="w-10 h-10 text-destructive" /></div>;

  const issues = report.issues || [];
  const isPending = report.status === "pending" || report.status === "running";

  const filteredIssues = tab === "Overview"
    ? issues.filter((i: any) => i.severity === "critical" || i.severity === "warning")
    : issues.filter((i: any) => i.category === tab.toLowerCase());

  return (
    <div className="min-h-screen pt-20 px-4 pb-16">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate("/")} className="p-1.5 hover:bg-white/[0.06] rounded-lg text-muted-foreground hover:text-foreground transition-colors"><ArrowLeft className="w-4 h-4" /></button>
          <p className="text-sm font-mono font-medium truncate">{report.url}</p>
        </div>
        {isPending && (
          <div className="glass rounded-2xl border border-primary/30 p-6 mb-6 flex items-center gap-4">
            <div className="w-10 h-10 border-2 border-primary/30 border-t-primary rounded-full animate-spin shrink-0" />
            <div><p className="font-medium text-sm">Analyzing...</p><p className="text-xs text-muted-foreground mt-0.5">Running browser tests — ~15-30 seconds.</p></div>
          </div>
        )}
        {report.status === "completed" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="glass rounded-2xl border border-white/[0.06] p-6 flex items-center justify-center">
                <ScoreGauge score={report.overallScore ?? 0} size={110} label="Overall Score" />
              </div>
              <div className="md:col-span-3 glass rounded-2xl border border-white/[0.06] p-5 space-y-3">
                {report.aiSummary && <p className="text-sm text-muted-foreground leading-relaxed">{report.aiSummary}</p>}
                <div className="flex flex-wrap gap-3">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 glass rounded-lg border"><XCircle className="w-3.5 h-3.5 severity-critical" /><span className="text-sm font-bold severity-critical">{report.criticalCount}</span><span className="text-xs text-muted-foreground">Critical</span></div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 glass rounded-lg border"><AlertTriangle className="w-3.5 h-3.5 severity-warning" /><span className="text-sm font-bold severity-warning">{report.warningCount}</span><span className="text-xs text-muted-foreground">Warnings</span></div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 glass rounded-lg border"><CheckCircle className="w-3.5 h-3.5 severity-passed" /><span className="text-sm font-bold severity-passed">{report.passedCount}</span><span className="text-xs text-muted-foreground">Passed</span></div>
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.06]">
                  <button onClick={handleShare} className="flex items-center gap-1.5 px-3 py-1.5 glass rounded-lg border border-white/[0.08] text-xs font-medium hover:border-white/[0.16] transition-all">
                    {copied ? <><Check className="w-3.5 h-3.5 text-green-400" />Copied!</> : <><Share2 className="w-3.5 h-3.5" />Share Link</>}
                  </button>
                  <button onClick={() => window.print()} className="flex items-center gap-1.5 px-3 py-1.5 glass rounded-lg border border-white/[0.08] text-xs font-medium hover:border-white/[0.16] transition-all">
                    <Download className="w-3.5 h-3.5" />PDF
                  </button>
                </div>
              </div>
            </div>
            <div className="flex gap-1 mb-5 overflow-x-auto pb-1">
              {["Overview", "Performance", "SEO", "Accessibility", "Security"].map((t) => (
                <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${tab === t ? "bg-white/[0.10] text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"}`}>{t}</button>
              ))}
            </div>
            <div className="space-y-2">
              {filteredIssues.length === 0 ? (
                <div className="text-center py-12"><CheckCircle className="w-8 h-8 text-green-400 mx-auto mb-2" /><p className="text-sm text-muted-foreground">No issues in this category</p></div>
              ) : (
                filteredIssues.map((issue: any) => <BugCard key={issue.id} issue={issue} />)
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
