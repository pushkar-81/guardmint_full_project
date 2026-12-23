import { workspaceHead } from "@/lib/page-head";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useConnections, useOrgs } from "@/lib/db";
import {
  AVAILABILITY_LABEL,
  CONNECTION_STATUS_LABEL,
  CONNECTOR_CATEGORIES,
  CONNECTORS,
} from "@/lib/catalog";
import { PageHeader, Pill } from "@/components/app/Status";
import { fmtDateTime } from "@/components/case/common";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/app/integrations/")({
  head: () =>
    workspaceHead(
      "Integrations",
      "Browse GuardMint evidence sources with transparent demo, manual and planned availability.",
    ),
  component: Integrations,
});

function Integrations() {
  const conns = useConnections().data ?? [];
  const orgs = useOrgs().data ?? [];
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const list = CONNECTORS.filter(
    (c) => (cat === "All" || c.category === cat) && c.name.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div>
      <PageHeader
        title="Integration Center"
        description="Read-only connectors. GitHub, AWS, Salesforce, Zendesk, HubSpot and Stripe have a collection pipeline; live reads start only after that tool’s own secrets are configured. Demo connections stay simulated."
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input
          placeholder="Search connectors…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-9 max-w-xs"
        />
        {["All", ...CONNECTOR_CATEGORIES].map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs",
              cat === c
                ? "border-primary bg-accent text-accent-foreground"
                : "bg-card text-muted-foreground",
            )}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((c) => {
          const conn = conns.filter((x) => x.connector_key === c.key);
          const status =
            c.availability === "planned" ? "planned" : (conn[0]?.status ?? "not_connected");
          return (
            <div key={c.key} className="flex flex-col rounded-xl border bg-card p-5 shadow-card">
              <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-lg border bg-background font-mono text-xs font-semibold">
                  {c.initials}
                </span>
                <div className="min-w-0">
                  <div className="truncate font-semibold">{c.name}</div>
                  <div className="text-xs text-muted-foreground">{c.category}</div>
                </div>
                <Pill
                  t={
                    status === "connected"
                      ? "success"
                      : status === "collection_failed"
                        ? "danger"
                        : "neutral"
                  }
                >
                  {CONNECTION_STATUS_LABEL[status]}
                </Pill>
              </div>
              <div className="mt-4 text-xs text-muted-foreground">
                Evidence: {c.capabilities.join(" · ")}
              </div>
              <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                Scopes: {c.scopes.join(", ")}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                Last collection:{" "}
                {conn[0]?.last_collected_at
                  ? `${fmtDateTime(conn[0].last_collected_at)} (${orgs.find((o) => o.id === conn[0]?.org_id)?.name})`
                  : "—"}
              </div>
              <div className="mt-auto flex items-center justify-between pt-4">
                <Pill
                  t={
                    c.availability === "demo"
                      ? "warning"
                      : c.availability === "manual"
                        ? "info"
                        : "neutral"
                  }
                >
                  {AVAILABILITY_LABEL[c.availability]}
                </Pill>
                <Button
                  asChild
                  size="sm"
                  variant={
                    c.availability === "demo" && status !== "connected" ? "default" : "outline"
                  }
                >
                  <Link to="/app/integrations/$key" params={{ key: c.key }}>
                    {c.availability === "demo" && status !== "connected"
                      ? "Connect"
                      : "View details"}
                  </Link>
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
