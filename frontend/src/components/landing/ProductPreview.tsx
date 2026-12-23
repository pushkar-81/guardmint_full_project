import { CheckCircle2, CircleHelp, AlertTriangle, Bot, KeyRound, Database, ShieldCheck } from "lucide-react";

const nodes = [
  { icon: Bot, label: "Support Assistant", sub: "AI agent" },
  { icon: KeyRound, label: "svc-support-assistant", sub: "Identity" },
  { icon: Database, label: "Zendesk · Salesforce · AWS", sub: "Systems" },
];

export function ProductPreview() {
  return (
    <div className="relative rounded-2xl border border-navy-foreground/10 bg-navy-2/80 p-4 shadow-2xl backdrop-blur-sm sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-navy-muted">
          <span className="h-2.5 w-2.5 rounded-full bg-sev-critical/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-sev-medium/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
          <span className="ml-2 font-mono">case / support-assistant / access-map</span>
        </div>
        <span className="rounded-full border border-warning/40 bg-warning/10 px-2 py-0.5 text-[10px] font-medium text-warning">
          Sample data
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {nodes.map((n, i) => (
          <div key={n.label} className="relative rounded-lg border border-navy-foreground/10 bg-navy/70 p-3">
            <n.icon className="mb-2 h-4 w-4 text-primary" />
            <div className="truncate text-sm font-medium text-navy-foreground">{n.label}</div>
            <div className="text-[11px] text-navy-muted">{n.sub}</div>
            {i < 2 && <div className="absolute -right-2 top-1/2 hidden h-px w-4 bg-primary/60 sm:block" />}
          </div>
        ))}
      </div>
      <div className="mt-4 overflow-hidden rounded-lg border border-navy-foreground/10">
        {[
          { a: "read ticket", s: "Zendesk", st: "Verified", icon: CheckCircle2, cls: "text-success" },
          { a: "update account", s: "Salesforce", st: "Disputed", icon: AlertTriangle, cls: "text-sev-high" },
          { a: "issue refund", s: "AWS Lambda", st: "Approval unknown", icon: CircleHelp, cls: "text-warning" },
        ].map((r) => (
          <div key={r.a} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-navy-foreground/10 bg-navy/40 px-3 py-2 last:border-0">
            <div className="min-w-0">
              <div className="truncate font-mono text-xs text-navy-foreground">{r.a}</div>
              <div className="text-[11px] text-navy-muted">{r.s}</div>
            </div>
            <span className={`inline-flex items-center gap-1 text-xs font-medium ${r.cls}`}>
              <r.icon className="h-3.5 w-3.5" /> {r.st}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          ["Critical", "2", "text-sev-critical"],
          ["Unknown", "4", "text-warning"],
          ["Verified", "6", "text-success"],
        ].map(([l, v, c]) => (
          <div key={l} className="rounded-lg border border-navy-foreground/10 bg-navy/60 p-3">
            <div className={`font-display text-xl font-bold ${c}`}>{v}</div>
            <div className="text-[11px] text-navy-muted">{l} findings</div>
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute -bottom-4 -left-4 hidden items-center gap-2 rounded-lg border bg-card px-3 py-2 text-xs font-medium text-foreground shadow-lg md:flex">
        <ShieldCheck className="h-4 w-4 text-primary" /> Reviewer sign-off required
      </div>
    </div>
  );
}
