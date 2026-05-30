import { useState } from "react";
import { ChevronDown, ChevronUp, AlertTriangle, XCircle, Info, CheckCircle } from "lucide-react";

interface BugIssue {
  id: string;
  category: string;
  severity: "critical" | "warning" | "info" | "passed";
  title: string;
  description: string;
  recommendation: string;
  screenshot?: string | null;
  details?: string | null;
}

interface BugCardProps {
  issue: BugIssue;
}

const severityConfig = {
  critical: { icon: XCircle, label: "Critical", textClass: "severity-critical", bgClass: "bg-severity-critical" },
  warning: { icon: AlertTriangle, label: "Warning", textClass: "severity-warning", bgClass: "bg-severity-warning" },
  info: { icon: Info, label: "Info", textClass: "severity-info", bgClass: "bg-severity-info" },
  passed: { icon: CheckCircle, label: "Passed", textClass: "severity-passed", bgClass: "bg-severity-passed" },
};

export function BugCard({ issue }: BugCardProps) {
  const [expanded, setExpanded] = useState(issue.severity === "critical");
  const config = severityConfig[issue.severity];
  const Icon = config.icon;

  if (issue.severity === "passed") {
    return (
      <div className="flex items-center gap-3 px-4 py-3 glass rounded-xl border" data-testid={`bug-card-${issue.id}`}>
        <CheckCircle className="w-4 h-4 severity-passed shrink-0" />
        <span className="text-sm text-muted-foreground">{issue.title}</span>
      </div>
    );
  }

  return (
    <div className={`glass rounded-xl border overflow-hidden ${config.bgClass}`} data-testid={`bug-card-${issue.id}`}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-white/[0.02] transition-colors"
        data-testid={`bug-card-toggle-${issue.id}`}
      >
        <Icon className={`w-4 h-4 mt-0.5 ${config.textClass} shrink-0`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-foreground">{issue.title}</span>
            <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${config.textClass} bg-black/20`}>
              {config.label}
            </span>
          </div>
          {!expanded && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">{issue.description}</p>
          )}
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-white/[0.06]">
          <p className="text-sm text-muted-foreground pt-3">{issue.description}</p>

          <div className="glass rounded-lg p-3 border border-white/[0.06]">
            <p className="text-xs font-medium text-foreground mb-1">Fix recommendation</p>
            <p className="text-xs text-muted-foreground">{issue.recommendation}</p>
          </div>

          {issue.details && (
            <div className="rounded-lg bg-black/20 p-3">
              <p className="text-xs font-mono text-muted-foreground whitespace-pre-wrap break-all">{issue.details}</p>
            </div>
          )}

          {issue.screenshot && (
            <div>
              <p className="text-xs font-medium text-foreground mb-1">Screenshot</p>
              <img
                src={issue.screenshot}
                alt="Issue screenshot"
                className="rounded-lg max-w-full border border-white/[0.08]"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
