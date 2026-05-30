import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useNavigate } from "../lib/navigate";
import { api } from "../lib/api";
import { useUser } from "@clerk/react";
import { LayoutDashboard, Plus, Trash2, ExternalLink, Clock, TrendingUp, AlertTriangle, FileSearch } from "lucide-react";

export default function Dashboard() {
  const { isSignedIn, isLoaded } = useUser();
  const navigate = useNavigate();
  const [reports, setReports] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isLoaded && !isSignedIn) navigate("/sign-in");
  }, [isLoaded, isSignedIn]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    Promise.all([api.listReports(), api.getDashboardStats()])
      .then(([r, s]: any) => { setReports(r.reports || []); setStats(s); })
      .finally(() => setLoading(false));
  }, [isLoaded, isSignedIn]);

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this report?")) return;
    await api.deleteReport(id);
    setReports((r) => r.filter((x) => x.id !== id));
  };

  if (!isLoaded || !isSignedIn) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="min-h-screen pt-20 px-4 pb-12">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3"><LayoutDashboard className="w-5 h-5 text-primary" /><h1 className="text-xl font-bold">Dashboard</h1></div>
          <Link href="/"><button className="gradient-btn px-4 py-2 rounded-xl text-sm flex items-center gap-2"><Plus className="w-4 h-4" />New Report</button></Link>
        </div>
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { icon: FileSearch, label: "Reports", value: stats?.totalReports ?? "—", color: "text-primary" },
            { icon: TrendingUp, label: "Avg Score", value: stats?.avgScore ?? "—", color: "text-green-400" },
            { icon: AlertTriangle, label: "Total Issues", value: stats?.totalIssues ?? "—", color: "text-red-400" },
          ].map((s, i) => { const Icon = s.icon; return (
            <div key={i} className="glass rounded-2xl border border-white/[0.06] p-5">
              <div className="flex items-center gap-2 mb-3"><Icon className={`w-4 h-4 ${s.color}`} /><span className="text-xs text-muted-foreground">{s.label}</span></div>
              <span className={`text-3xl font-bold ${s.color}`}>{s.value}</span>
            </div>
          ); })}
        </div>
        {loading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="glass rounded-xl border border-white/[0.06] h-16 animate-pulse" />)}</div>
        ) : reports.length === 0 ? (
          <div className="glass rounded-2xl border border-white/[0.06] p-12 text-center">
            <FileSearch className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium mb-1">No reports yet</p>
            <Link href="/"><button className="gradient-btn px-4 py-2 rounded-xl text-sm mt-4">Analyze a URL</button></Link>
          </div>
        ) : (
          <div className="space-y-2">
            {reports.map((r) => (
              <div key={r.id} className="glass rounded-xl border border-white/[0.06] px-4 py-3 flex items-center gap-4 hover:border-white/[0.12] transition-all">
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium truncate max-w-xs block">{r.url}</span>
                  <div className="flex items-center gap-1 mt-0.5"><Clock className="w-3 h-3 text-muted-foreground" /><span className="text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleDateString()}</span></div>
                </div>
                <span className="text-sm font-bold text-green-400">{r.overallScore ?? "—"}</span>
                <div className="flex gap-1">
                  <Link href={`/report/${r.id}`}><button className="p-1.5 hover:bg-white/[0.06] rounded-lg text-muted-foreground hover:text-foreground transition-colors"><ExternalLink className="w-4 h-4" /></button></Link>
                  <button onClick={() => handleDelete(r.id)} className="p-1.5 hover:bg-red-500/10 rounded-lg text-muted-foreground hover:text-red-400 transition-colors"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
