import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { api } from "../lib/api";
import { ScoreGauge } from "../components/ScoreGauge";
import { BugCard } from "../components/BugCard";
import { Loader2, XCircle, Bug } from "lucide-react";

export default function SharedReport() {
  const { token } = useParams<{ token: string }>();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    api.getSharedReport(token).then(setReport).catch(() => setReport(null)).finally(() => setLoading(false));
  }, [token]);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!report) return <div className="min-h-screen flex items-center justify-center text-center"><div><XCircle className="w-10 h-10 text-destructive mx-auto mb-3" /><p className="text-sm font-medium">Report not found</p></div></div>;

  const issues = report.issues || [];
  return (
    <div className="min-h-screen px-4 py-16">
      <div className="max-w-5xl mx-auto mb-8 flex items-center gap-2 text-xs text-muted-foreground">
        <Bug className="w-4 h-4 text-primary" />
        <span>Shared via <span className="text-primary font-medium">BugHunter AI</span></span>
      </div>
      <div className="max-w-5xl mx-auto space-y-6">
        <div><h1 className="text-xl font-bold mb-1">Bug Report</h1><p className="text-sm font-mono text-muted-foreground">{report.url}</p></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="glass rounded-2xl border border-white/[0.06] p-6 flex items-center justify-center">
            <ScoreGauge score={report.overallScore ?? 0} size={100} label="Overall" />
          </div>
          <div className="md:col-span-3 glass rounded-2xl border border-white/[0.06] p-5">
            {report.aiSummary && <p className="text-sm text-muted-foreground leading-relaxed mb-3">{report.aiSummary}</p>}
          </div>
        </div>
        <div className="space-y-2">{issues.filter((i: any) => i.severity !== "passed").map((i: any) => <BugCard key={i.id} issue={i} />)}</div>
      </div>
    </div>
  );
}
