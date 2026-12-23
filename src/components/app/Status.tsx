import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const tone = {
  neutral: "bg-muted text-muted-foreground border-border",
  primary: "bg-accent text-accent-foreground border-primary/20",
  info: "bg-info/10 text-info border-info/25",
  warning: "bg-warning/15 text-foreground border-warning/40",
  danger: "bg-destructive/10 text-destructive border-destructive/25",
  success: "bg-success/10 text-success border-success/25",
} as const;
export type Tone = keyof typeof tone;

export function Pill({ children, t = "neutral", className }: { children: ReactNode; t?: Tone; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium",
        tone[t],
        className,
      )}
    >
      {children}
    </span>
  );
}

const VER: Record<string, [string, Tone]> = {
  verified: ["Verified", "success"],
  reported: ["Reported", "info"],
  unknown: ["Unknown", "warning"],
  na: ["N/A", "neutral"],
};
export const VerificationBadge = ({ v }: { v: string }) => {
  const [l, t] = VER[v] ?? [v, "neutral" as Tone];
  return <Pill t={t}>{l}</Pill>;
};

const SEV: Record<string, string> = {
  critical: "bg-sev-critical/12 text-sev-critical border-sev-critical/30",
  high: "bg-sev-high/12 text-sev-high border-sev-high/30",
  medium: "bg-sev-medium/20 text-foreground border-sev-medium/40",
  low: "bg-sev-low/12 text-sev-low border-sev-low/30",
};
export const SeverityBadge = ({ s }: { s: string }) => (
  <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize", SEV[s])}>
    <span className="h-1.5 w-1.5 rounded-full bg-current" />
    {s}
  </span>
);

const CASE: Record<string, Tone> = {
  draft: "neutral",
  scoped: "info",
  collecting: "primary",
  reviewing: "warning",
  approved: "success",
  delivered: "success",
  closed: "neutral",
};
export const CaseStatusBadge = ({ s }: { s: string }) => <Pill t={CASE[s] ?? "neutral"}><span className="capitalize">{s}</span></Pill>;

const FIND: Record<string, [string, Tone]> = {
  proposed: ["Proposed", "info"],
  confirmed: ["Confirmed", "danger"],
  rejected: ["Rejected", "neutral"],
  more_evidence: ["More evidence requested", "warning"],
  unknown: ["Marked unknown", "warning"],
};
export const FindingStatusBadge = ({ s }: { s: string }) => {
  const [l, t] = FIND[s] ?? [s, "neutral" as Tone];
  return <Pill t={t}>{l}</Pill>;
};

export const DemoBadge = () => <Pill t="warning">Demo · synthetic data</Pill>;

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 grid grid-cols-1 gap-3 sm:flex sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed bg-card p-10 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-2 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

export function Loading() {
  return <div className="animate-pulse rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">Loading…</div>;
}

export function ErrorState({ error }: { error: unknown }) {
  return (
    <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
      Couldn't load this data: {error instanceof Error ? error.message : "unknown error"}
    </div>
  );
}
