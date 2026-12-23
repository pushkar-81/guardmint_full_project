import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import {
  LayoutDashboard, FolderKanban, Bot, PlugZap, FileStack, Network, ShieldAlert, FileText, History, Settings, Bell, Search, LogOut, User, Menu, X, Presentation,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { api } from "@/integrations/api/client";
import { Logo } from "@/components/brand/Logo";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useEvents, useOrgs, useSession } from "@/lib/db";
import { cn } from "@/lib/utils";
import { WorkflowGuide } from './WorkflowGuide';
import { GUIDES, guideKey } from '@/lib/guidance';

const NAV = [
  { to: "/app", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/app/cases", label: "Audit Cases", icon: FolderKanban },
  { to: "/app/agents", label: "AI Agents", icon: Bot },
  { to: "/app/integrations", label: "Integrations", icon: PlugZap },
  { to: "/app/evidence", label: "Evidence Center", icon: FileStack },
  { to: "/app/access", label: "Access Mapping", icon: Network },
  { to: "/app/findings", label: "Findings", icon: ShieldAlert },
  { to: "/app/reports", label: "Reports", icon: FileText },
  { to: "/app/history", label: "Audit History", icon: History },
  { to: "/app/settings", label: "Settings", icon: Settings },
  { to: "/app/presentation", label: "Product presentation", icon: Presentation },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const tab = useRouterState({ select: (s) => (s.location.search as { tab?: string }).tab });
  const guide = GUIDES[guideKey(path, tab) ?? ''];
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const user = useSession().data;
  const orgs = useOrgs().data ?? [];
  const events = useEvents(null).data ?? [];
  const [q, setQ] = useState("");

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await api.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const sidebar = (
    <nav className="flex flex-col gap-0.5 px-3">
      {NAV.map((n) => {
        const active = "exact" in n ? path === n.to : path.startsWith(n.to);
        return (
          <Link
            key={n.to}
            to={n.to}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              active ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
            )}
          >
            <n.icon className={cn("h-4 w-4", active && "text-sidebar-primary")} />
            {n.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-sidebar py-5 lg:flex">
        <Link to="/" className="mb-6 px-6"><Logo tone="light" /></Link>
        {sidebar}
        <div className="mt-auto px-6 text-[11px] text-sidebar-foreground/50">Audit-only · never changes customer permissions</div>
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy/60" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-64 bg-sidebar py-5">
            <div className="mb-6 flex items-center justify-between px-6">
              <Logo tone="light" />
              <button onClick={() => setOpen(false)} className="text-sidebar-foreground" aria-label="Close menu"><X className="h-5 w-5" /></button>
            </div>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-card/90 px-4 backdrop-blur-md sm:px-6">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <form
            className="relative w-full max-w-sm"
            onSubmit={(e) => {
              e.preventDefault();
              navigate({ to: "/app/cases", search: q.trim() ? { q: q.trim() } : {} });
            }}
          >
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search audit cases…" className="h-9 pl-9" aria-label="Search audit cases" />
          </form>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden max-w-48 truncate rounded-md border bg-background px-2.5 py-1 text-xs text-muted-foreground md:inline">
              {orgs.length} organization{orgs.length === 1 ? "" : "s"} · {orgs.find((o) => !o.is_demo)?.name ?? "Demo workspace"}
            </span>
            <Popover>
              <PopoverTrigger className="relative grid h-9 w-9 place-items-center rounded-md hover:bg-muted" aria-label="Notifications">
                <Bell className="h-4 w-4" />
                {events.length > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" />}
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0">
                <div className="border-b px-4 py-2.5 text-sm font-semibold">Recent activity</div>
                <ul className="max-h-80 overflow-auto">
                  {events.slice(0, 8).map((e) => (
                    <li key={e.id} className="border-b px-4 py-2.5 text-sm last:border-0">
                      <div>{e.summary}</div>
                      <div className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(e.created_at), { addSuffix: true })}</div>
                    </li>
                  ))}
                  {events.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted-foreground">No activity yet</li>}
                </ul>
                <Link to="/app/history" className="block border-t px-4 py-2 text-center text-xs font-medium text-primary">View audit history</Link>
              </PopoverContent>
            </Popover>
            <DropdownMenu>
              <DropdownMenuTrigger className="grid h-9 w-9 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground" aria-label="Account menu">
                {(user?.email ?? "?").slice(0, 2).toUpperCase()}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{user?.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate({ to: "/app/profile" })}><User className="mr-2 h-4 w-4" />Profile</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate({ to: "/app/settings" })}><Settings className="mr-2 h-4 w-4" />Settings</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={signOut}><LogOut className="mr-2 h-4 w-4" />Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{guide && <WorkflowGuide key={`${path}:${tab ?? ''}`} guide={guide} />}{children}</main>
      </div>
    </div>
  );
}
