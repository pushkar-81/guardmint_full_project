import { createFileRoute, Link } from "@tanstack/react-router";
import {
  EyeOff, Layers, ShieldQuestion, FileWarning, Network, BadgeCheck, FileSearch, BarChart3, RefreshCcw,
  Target, PlugZap, Map, ClipboardCheck, FileText, Lock, UserCheck, Fingerprint, Users, FileDown, Trash2, ArrowRight, BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader, SiteFooter } from "@/components/landing/SiteChrome";
import { ExplainerVideo } from "@/components/landing/ExplainerVideo";
import { ProductPreview } from "@/components/landing/ProductPreview";
import { CONNECTORS, CONNECTOR_CATEGORIES, AVAILABILITY_LABEL } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GuardMint — Know What Your AI Agents Can Actually Access" },
      { name: "description", content: "Map AI agent permissions across connected systems, verify approval controls and turn evidence into clear decisions." },
      { property: "og:title", content: "GuardMint — AI Access Audit" },
      { property: "og:description", content: "Map AI agent permissions, verify approvals, and decide with evidence before expanding access." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const problems = [
  { icon: EyeOff, t: "Hidden access", d: "Agents inherit permissions from connected accounts and services nobody reviewed." },
  { icon: Layers, t: "Excessive permissions", d: "Agents often hold more access than their intended job requires." },
  { icon: ShieldQuestion, t: "Unverified approvals", d: "A prompt-level approval is not necessarily a real downstream control." },
  { icon: FileWarning, t: "Incomplete evidence", d: "Teams rarely know which permissions are actually effective." },
];
const caps = [
  { icon: Network, t: "Effective Permission Mapping", d: "Trace agent → identity → connector → role → resource → action, keeping declared, configured, effective and observed access separate." },
  { icon: BadgeCheck, t: "Approval Verification", d: "Test whether sensitive actions need independent, downstream-enforced human approval." },
  { icon: FileSearch, t: "Evidence Validation", d: "Every claim carries source, timestamp, window and reviewer decision. No proof means Unknown." },
  { icon: BarChart3, t: "Risk and Readiness Reporting", d: "Reviewer-approved reports with a Proceed, Proceed with Conditions or Hold decision." },
  { icon: RefreshCcw, t: "Remediation Tracking & Rechecks", d: "Record customer-owned fixes and evidence-based rechecks. GuardMint never executes changes." },
];
const steps = [
  { icon: Target, t: "Define Audit Scope", d: "Agents, systems, environments, time window and exclusions — approved before collection." },
  { icon: PlugZap, t: "Connect or Upload Evidence", d: "Read-only connections or manual CSV, JSON, PDF and image evidence." },
  { icon: Map, t: "Map Agent Access", d: "Normalise evidence into an access map with grant paths and conflicts." },
  { icon: ClipboardCheck, t: "Review Findings & Approvals", d: "Versioned rules propose findings; an independent reviewer decides." },
  { icon: FileText, t: "Executive Audit Report", d: "Frozen, signed-off revision exported as PDF with an access register." },
];
const trust = [
  { icon: Lock, t: "Read-only evidence collection", d: "Connectors request read scopes only. No writes to customer systems." },
  { icon: UserCheck, t: "Customer-authorised access", d: "An authorised administrator consents to every connection." },
  { icon: KeyIcon, t: "Least-privilege scopes", d: "Each connector lists the exact scopes it needs before you connect." },
  { icon: Fingerprint, t: "Evidence provenance", d: "Hashes, collection timestamps and uploaders recorded for every item." },
  { icon: Users, t: "Human-reviewed findings", d: "Rules propose; reviewers confirm, reject or request more evidence." },
  { icon: FileDown, t: "Controlled exports", d: "Only reviewer-approved report revisions can be exported." },
  { icon: Trash2, t: "Retention & deletion", d: "Per-case retention deadlines and logged evidence deletion." },
];
function KeyIcon(props: { className?: string }) {
  return <Lock {...props} />;
}

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy text-navy-foreground">
        <div className="grid-bg absolute inset-0 opacity-60" />
        <div className="hero-glow absolute inset-0" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:py-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              AI Access Audit · evidence first
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] sm:text-5xl lg:text-[3.4rem]">
              Know What Your AI Agents Can <span className="text-primary">Actually</span> Access.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-navy-muted">
              GuardMint maps AI agent permissions across connected systems, verifies approval controls, and turns security evidence into clear decisions before you expand access.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link to="/request-audit">Request an Audit</Link></Button>
              <Button asChild size="lg" variant="outline" className="border-navy-foreground/20 bg-transparent text-navy-foreground hover:bg-navy-2 hover:text-navy-foreground">
                <Link to="/app">Explore Interactive Demo <ArrowRight className="ml-1 h-4 w-4" /></Link>
              </Button>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-navy-foreground/10 pt-6">
              {[["4", "access layers kept separate"], ["9", "versioned audit rules"], ["0", "writes to your systems"]].map(([v, l]) => (
                <div key={l}><dt className="font-display text-2xl font-bold text-navy-foreground">{v}</dt><dd className="mt-1 text-xs text-navy-muted">{l}</dd></div>
              ))}
            </dl>
          </div>
          <ProductPreview />
        </div>
      </section>

      {/* Problem */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <h2 className="max-w-2xl text-3xl font-bold">AI Agents Are Gaining Access. Can You See the Full Picture?</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {problems.map((p) => (
            <div key={p.t} className="rounded-xl border bg-card p-6 shadow-card">
              <p.icon className="h-5 w-5 text-sev-high" />
              <h3 className="mt-4 font-semibold">{p.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{p.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Solution */}
      <section id="product" className="scroll-mt-20 border-y bg-card">
        <ExplainerVideo />
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <p className="text-sm font-semibold text-primary">Product</p>
          <h2 className="mt-2 text-3xl font-bold">An audit workbench built on evidence, not assumptions</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            {caps.map((c, i) => (
              <div key={c.t} className="rounded-xl border bg-background p-5">
                <div className="flex items-center gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-accent-foreground"><c.icon className="h-4 w-4" /></span>
                  <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                </div>
                <h3 className="mt-4 text-[15px] font-semibold">{c.t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{c.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How */}
      <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6">
        <p className="text-sm font-semibold text-primary">How It Works</p>
        <h2 className="mt-2 text-3xl font-bold">Five steps from scope to signed-off decision</h2>
        <ol className="mt-12 grid gap-6 lg:grid-cols-5">
          {steps.map((s, i) => (
            <li key={s.t} className="relative">
              {i < steps.length - 1 && <div className="absolute left-12 right-0 top-6 hidden h-px bg-border lg:block" />}
              <div className="relative grid h-12 w-12 place-items-center rounded-full border-2 border-primary bg-card text-primary">
                <s.icon className="h-5 w-5" />
              </div>
              <div className="mt-4 font-mono text-xs text-primary">Step 0{i + 1}</div>
              <h3 className="mt-1 font-semibold">{s.t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Integrations */}
      <section id="integrations" className="scroll-mt-20 border-y bg-card">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <p className="text-sm font-semibold text-primary">Integrations</p>
          <h2 className="mt-2 text-3xl font-bold">Honest about what's connected</h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            No provider is live-connected in this release. Demo connections use simulated responses; others accept manual evidence or are planned.
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-xs">
            {(["demo", "manual", "planned"] as const).map((a) => (
              <span key={a} className="inline-flex items-center gap-1.5"><Dot a={a} />{AVAILABILITY_LABEL[a]}</span>
            ))}
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {CONNECTOR_CATEGORIES.map((cat) => (
              <div key={cat} className="rounded-xl border bg-background p-5">
                <h3 className="text-sm font-semibold">{cat}</h3>
                <ul className="mt-3 space-y-2">
                  {CONNECTORS.filter((c) => c.category === cat).map((c) => (
                    <li key={c.key} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                      <span className="grid h-8 w-8 place-items-center rounded-md border bg-card font-mono text-[11px] font-semibold">{c.initials}</span>
                      <span className="truncate text-sm">{c.name}</span>
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground"><Dot a={c.availability} />{AVAILABILITY_LABEL[c.availability]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security */}
      <section id="security" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6">
        <p className="text-sm font-semibold text-primary">Security & trust</p>
        <h2 className="mt-2 text-3xl font-bold">Designed to observe, never to act</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {trust.map((t) => (
            <div key={t.t} className="rounded-xl border bg-card p-5 shadow-card transition-colors hover:border-primary/40">
              <t.icon className="h-5 w-5 text-primary" />
              <h3 className="mt-3 text-sm font-semibold">{t.t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t.d}</p>
            </div>
          ))}
          <div className="rounded-xl border border-dashed bg-muted/40 p-5 text-sm text-muted-foreground">
            We do not display security certifications. None have been claimed for this product.
          </div>
        </div>
      </section>

      {/* Resources */}
      <section id="resources" className="scroll-mt-20 border-t bg-card">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-16 sm:px-6 md:grid-cols-3">
          {([
            ["Evidence import template", "CSV columns for agent identities, permissions, resources, actions and approvals.", "/app/evidence"],
            ["Interactive demo case", "ExampleCloud SaaS · Support Assistant with 12 synthetic evidence records.", "/app"],
            ["Request an audit", "Tell us about the agents you're planning to expand.", "/request-audit"],
          ] as const).map(([t, d, to]) => (
            <Link key={t} to={to} className="group rounded-xl border bg-background p-5 transition-colors hover:border-primary/40">
              <BookOpen className="h-5 w-5 text-primary" />
              <h3 className="mt-3 font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              <span className="mt-3 inline-flex items-center text-sm font-medium text-primary">Open <ArrowRight className="ml-1 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></span>
            </Link>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden bg-navy text-navy-foreground">
        <div className="hero-glow absolute inset-0" />
        <div className="relative mx-auto max-w-4xl px-4 py-24 text-center sm:px-6">
          <p className="text-sm font-semibold text-primary">Before you expand access</p>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Understand Your AI Agent Access Before It Expands.</h2>
          <p className="mx-auto mt-4 max-w-xl text-navy-muted">Scope one agent, collect read-only evidence, and get a reviewer-signed decision: Proceed, Proceed with Conditions, or Hold.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg"><Link to="/request-audit">Request an Audit</Link></Button>
            <Button asChild size="lg" variant="outline" className="border-navy-foreground/20 bg-transparent text-navy-foreground hover:bg-navy-2 hover:text-navy-foreground">
              <Link to="/app">Explore Demo</Link>
            </Button>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}

function Dot({ a }: { a: "demo" | "manual" | "planned" }) {
  return <span className={cn("h-2 w-2 rounded-full", a === "demo" ? "bg-primary" : a === "manual" ? "bg-info" : "bg-muted-foreground/40")} />;
}
