import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/integrations/api/client";
import type { Database, Json } from "@/integrations/api/types";

type T = Database["public"]["Tables"];
export type Org = T["organizations"]["Row"];
export type AuditCase = T["audit_cases"]["Row"];
export type Agent = T["agents"]["Row"];
export type SystemRow = T["systems"]["Row"];
export type Connection = T["connections"]["Row"];
export type Evidence = T["evidence"]["Row"];
export type AccessRecord = T["access_records"]["Row"];
export type ApprovalControl = T["approval_controls"]["Row"];
export type AuditRule = T["audit_rules"]["Row"];
export type Finding = T["findings"]["Row"];
export type FindingComment = T["finding_comments"]["Row"];
export type ReportRevision = T["report_revisions"]["Row"];
export type Review = T["reviews"]["Row"];
export type Remediation = T["remediation_items"]["Row"];
export type AuditEvent = T["audit_events"]["Row"];
export type Member = T["organization_members"]["Row"];
export type Profile = T["profiles"]["Row"];
export type Role = Database["public"]["Enums"]["app_role"];

export const DEMO_ORG_ID = "00000000-0000-0000-0000-0000000000d1";
export const DEMO_CASE_ID = "00000000-0000-0000-0000-0000000000c1";

function check<D>(res: { data: D | null; error: { message: string } | null }): D {
  if (res.error) throw new Error(res.error.message);
  return res.data as D;
}

export function useSession() {
  return useQuery({
    queryKey: ["session-user"],
    queryFn: async () => {
      const { data } = await api.auth.getUser();
      return data.user;
    },
    staleTime: 60_000,
  });
}

export function useMemberships() {
  const user = useSession().data;
  return useQuery({
    queryKey: ["memberships", user?.id],
    enabled: !!user,
    queryFn: async () => check(await api.from("organization_members").select("*").eq("user_id", user!.id)),
  });
}

export function useRoles() {
  const m = useMemberships().data ?? [];
  const user = useSession().data;
  return {
    userId: user?.id ?? null,
    roles: (orgId: string | null | undefined) => m.filter((x) => x.org_id === orgId).map((x) => x.role),
    canOperate: (orgId: string | null | undefined) =>
      m.some((x) => x.org_id === orgId && (x.role === "admin" || x.role === "operator")),
    canReview: (orgId: string | null | undefined) =>
      m.some((x) => x.org_id === orgId && (x.role === "admin" || x.role === "reviewer")),
    isAdmin: (orgId: string | null | undefined) => m.some((x) => x.org_id === orgId && x.role === "admin"),
  };
}

export const useOrgs = () =>
  useQuery({
    queryKey: ["orgs"],
    queryFn: async () => check(await api.from("organizations").select("*").order("is_demo", { ascending: false }).order("name")),
  });

export const useCases = () =>
  useQuery({
    queryKey: ["cases"],
    queryFn: async () =>
      check(await api.from("audit_cases").select("*").order("is_demo", { ascending: false }).order("created_at", { ascending: false })),
  });

export const useCase = (id: string | undefined) =>
  useQuery({
    queryKey: ["case", id],
    enabled: !!id,
    queryFn: async (): Promise<AuditCase | null> => {
      const { data, error } = await api.from("audit_cases").select("*").eq("id", id!).maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });

function caseScoped<K extends "agents" | "systems" | "evidence" | "access_records" | "approval_controls" | "findings" | "report_revisions" | "remediation_items" | "audit_events" | "reviews">(table: K) {
  return (caseId: string | undefined | null) =>
    useQuery({
      queryKey: [table, caseId ?? "all"],
      queryFn: async () => {
        // Generic over several tables; the client's per-table types don't compose here.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const sb = api as unknown as { from: (t: string) => any };
        let q = sb.from(table).select("*").order("created_at", { ascending: false });
        if (caseId) q = q.eq("case_id", caseId);
        return check(await q) as T[K]["Row"][];
      },
    });
}
export const useAgents = caseScoped("agents");
export const useSystems = caseScoped("systems");
export const useEvidence = caseScoped("evidence");
export const useAccess = caseScoped("access_records");
export const useApprovals = caseScoped("approval_controls");
export const useFindings = caseScoped("findings");
export const useReports = caseScoped("report_revisions");
export const useRemediation = caseScoped("remediation_items");
export const useEvents = caseScoped("audit_events");
export const useReviews = caseScoped("reviews");

export const useRules = () =>
  useQuery({
    queryKey: ["rules"],
    queryFn: async () => check(await api.from("audit_rules").select("*").order("code")),
  });

export const useConnections = () =>
  useQuery({
    queryKey: ["connections"],
    queryFn: async () => check(await api.from("connections").select("*")),
  });

export const useProfiles = () =>
  useQuery({
    queryKey: ["profiles"],
    queryFn: async () => check(await api.from("profiles").select("*")),
  });

export const useMembers = (orgId: string | undefined) =>
  useQuery({
    queryKey: ["members", orgId],
    enabled: !!orgId,
    queryFn: async () => check(await api.from("organization_members").select("*").eq("org_id", orgId!)),
  });

export async function logEvent(e: {
  org_id: string;
  case_id?: string | null;
  event_type: string;
  summary: string;
  metadata?: Json;
}) {
  const { data } = await api.auth.getUser();
  const { error } = await api.from("audit_events").insert({
    org_id: e.org_id,
    case_id: e.case_id ?? null,
    event_type: e.event_type,
    summary: e.summary,
    metadata: e.metadata ?? {},
    actor_id: data.user?.id ?? null,
  });
  if (error) throw new Error(error.message);
}

export function useInvalidate() {
  const qc = useQueryClient();
  return (...keys: string[]) => Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: [k] })));
}

export function errMsg(e: unknown) {
  return e instanceof Error ? e.message : "Something went wrong";
}
