import { workspaceHead } from "@/lib/page-head";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import { api } from "@/integrations/api/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { errMsg, logEvent, useConnections, useInvalidate, useOrgs, useRoles } from "@/lib/db";
import { AVAILABILITY_LABEL, CONNECTION_STATUS_LABEL, connectorByKey } from "@/lib/catalog";
import { connectorDescriptor } from "@/lib/connectors/registry";
import { Empty, PageHeader, Pill } from "@/components/app/Status";
import { ConnectorCollectPanel } from "@/components/app/ConnectorCollectPanel";
import { Card, Confirm, Field, fmtDateTime } from "@/components/case/common";

export const Route = createFileRoute("/_authenticated/app/integrations/$key")({
  head: () =>
    workspaceHead(
      "Connector",
      "Inspect source capabilities and distinguish simulated, manual and planned GuardMint integrations.",
    ),
  component: Detail,
});

function Detail() {
  const { key } = Route.useParams();
  const c = connectorByKey(key);
  const orgs = useOrgs().data ?? [];
  const conns = useConnections().data ?? [];
  const { canOperate, isAdmin } = useRoles();
  const inv = useInvalidate();
  const eligible = orgs.filter((o) => canOperate(o.id));
  const [orgId, setOrgId] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!c) return <Empty title="Connector not found" />;
  const org = orgId || eligible[0]?.id || "";
  const conn = conns.find((x) => x.org_id === org && x.connector_key === c.key);

  async function connect() {
    if (!consent) {
      toast.error("An authorised administrator must consent first");
      return;
    }
    setBusy(true);
    try {
      const up = await api.from("connections").upsert(
        {
          org_id: org,
          connector_key: c!.key,
          status: "collection_running",
          is_demo: true,
          scopes: c!.scopes,
          authorized_by: (await api.auth.getUser()).data.user?.id ?? null,
        },
        { onConflict: "org_id,connector_key" },
      );
      if (up.error) throw up.error;
      await logEvent({
        org_id: org,
        event_type: "connector.authorized",
        summary: `Demo connection authorised: ${c!.name}`,
        metadata: { connector: c!.key, demo: true, scopes: c!.scopes },
      });
      // Simulated connection test (Demo): no external call is made.
      await new Promise((r) => setTimeout(r, 900));
      const done = await api
        .from("connections")
        .update({ status: "connected", last_collected_at: new Date().toISOString() })
        .eq("org_id", org)
        .eq("connector_key", c!.key);
      if (done.error) throw done.error;
      await logEvent({
        org_id: org,
        event_type: "evidence.collected",
        summary: `Demo connection test passed: ${c!.name} (simulated)`,
      });
      await inv("connections", "audit_events");
      toast.success("Demo connection test passed (simulated)");
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }
  async function revoke() {
    const { error } = await api
      .from("connections")
      .update({ status: "revoked" })
      .eq("org_id", org)
      .eq("connector_key", c!.key);
    if (error) {
      toast.error(error.message);
      return;
    }
    await logEvent({
      org_id: org,
      event_type: "connector.revoked",
      summary: `Connection revoked: ${c!.name}`,
    });
    inv("connections", "audit_events");
  }

  return (
    <div>
      <Link
        to="/app/integrations"
        className="mb-3 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        Integration center
      </Link>
      <PageHeader
        title={c.name}
        description={`${c.category} · ${AVAILABILITY_LABEL[c.availability]}`}
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card title="What GuardMint will collect">
            <ul className="space-y-2 p-4 text-sm">
              {c.capabilities.map((x) => (
                <li key={x} className="flex gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                  {x}
                </li>
              ))}
            </ul>
            <p className="border-t px-4 py-3 text-xs text-muted-foreground">
              Read-only. GuardMint never writes to {c.name}, changes permissions or blocks access.
              Passwords, tokens and message bodies are not stored.
            </p>
          </Card>
          <Card title="Required permission scopes">
            <ul className="flex flex-wrap gap-2 p-4">
              {c.scopes.map((s) => (
                <Pill key={s}>
                  <span className="font-mono">{s}</span>
                </Pill>
              ))}
            </ul>
          </Card>
          {connectorDescriptor(c.key) && (
            <Card title="Write-scope refusal and allow-list">
              <div className="space-y-2 p-4 text-sm text-muted-foreground">
                <p>
                  Connect time: GuardMint re-reads the granted scopes and refuses the connection if
                  any write or admin access is present.
                </p>
                <p>
                  Request time: collection may only call HTTPS GET endpoints on this tool’s
                  allow-list. Anything else is blocked and logged.
                </p>
                <p className="font-mono text-[11px]">
                  {connectorDescriptor(c.key)!
                    .allowList.map((e) => `${e.method} ${e.host}${e.pathPrefix}`)
                    .join(" · ")}
                </p>
              </div>
            </Card>
          )}
        </div>
        <Card title="Connection">
          <div className="space-y-4 p-4">
            {c.availability === "planned" && !connectorDescriptor(c.key) && (
              <p className="text-sm text-muted-foreground">
                This connector is planned and not yet available. Upload evidence exported from{" "}
                {c.name} in the Evidence Center instead.
              </p>
            )}
            {c.availability === "manual" && (
              <p className="text-sm text-muted-foreground">
                Manual evidence is supported. A live connector requires provider OAuth credentials,
                which aren't configured yet — upload exports in the Evidence Center.
              </p>
            )}
            {connectorDescriptor(c.key) && <ConnectorCollectPanel connectorKey={c.key} />}
            {c.availability === "demo" &&
              (eligible.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  You need the operator or admin role in an organization to connect.
                </p>
              ) : (
                <>
                  <Pill t="warning">Demo — simulated responses, no real authorization</Pill>
                  <Field label="Organization">
                    <Select value={org} onValueChange={setOrgId}>
                      <SelectTrigger aria-label="Organization">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {eligible.map((o) => (
                          <SelectItem key={o.id} value={o.id}>
                            {o.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <div className="text-sm">
                    Status:{" "}
                    <strong>{CONNECTION_STATUS_LABEL[conn?.status ?? "not_connected"]}</strong>
                    {conn?.last_collected_at && (
                      <div className="text-xs text-muted-foreground">
                        Last collection {fmtDateTime(conn.last_collected_at)}
                      </div>
                    )}
                  </div>
                  <label className="flex items-start gap-2 text-sm">
                    <Checkbox
                      checked={consent}
                      onCheckedChange={(v) => setConsent(!!v)}
                      className="mt-0.5"
                    />
                    I am an authorised administrator and consent to read-only access with the scopes
                    listed.
                  </label>
                  <Button className="w-full" onClick={connect} disabled={busy}>
                    <ShieldCheck className="mr-1 h-4 w-4" />
                    {busy
                      ? "Testing connection…"
                      : conn?.status === "connected"
                        ? "Re-run connection test"
                        : "Authorise demo connection"}
                  </Button>
                  {conn && conn.status !== "revoked" && (isAdmin(org) || canOperate(org)) && (
                    <Confirm
                      title={`Revoke ${c.name}?`}
                      description="Collection stops. Evidence already collected is kept until its retention deadline."
                      action="Revoke"
                      onConfirm={revoke}
                      trigger={
                        <Button variant="outline" className="w-full">
                          Revoke connection
                        </Button>
                      }
                    />
                  )}
                </>
              ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
