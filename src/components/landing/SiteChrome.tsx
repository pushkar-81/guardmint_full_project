import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const nav = [
  { label: "Product", hash: "product" },
  { label: "How It Works", hash: "how-it-works" },
  { label: "Integrations", hash: "integrations" },
  { label: "Security", hash: "security" },
  { label: "Resources", hash: "resources" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  useEffect(() => {
    const els = nav.map((n) => document.getElementById(n.hash)).filter((e): e is HTMLElement => !!e);
    if (els.length === 0) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-40% 0px -55% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  return (
    <header className="sticky top-0 z-40 border-b border-navy-foreground/10 bg-navy/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" aria-label="GuardMint home">
          <Logo tone="light" />
        </Link>
        <nav className="hidden items-center gap-6 lg:flex">
          {nav.map((n) => (
            <Link key={n.hash} to="/" hash={n.hash} className={cn("relative py-1 text-sm transition-colors hover:text-navy-foreground", active === n.hash ? "text-navy-foreground after:absolute after:inset-x-0 after:-bottom-[21px] after:h-0.5 after:bg-primary" : "text-navy-muted")}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <Button asChild variant="ghost" className="text-navy-foreground hover:bg-navy-2 hover:text-navy-foreground">
            <Link to="/auth">Sign In</Link>
          </Button>
          <Button asChild>
            <Link to="/request-audit">Request an Audit</Link>
          </Button>
        </div>
        <button className="text-navy-foreground lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <div className="border-t border-navy-foreground/10 px-4 pb-4 lg:hidden">
          {nav.map((n) => (
            <Link key={n.hash} to="/" hash={n.hash} onClick={() => setOpen(false)} className="block py-2 text-sm text-navy-muted">
              {n.label}
            </Link>
          ))}
          <div className="mt-2 flex gap-2">
            <Button asChild variant="secondary" className="flex-1"><Link to="/auth">Sign In</Link></Button>
            <Button asChild className="flex-1"><Link to="/request-audit">Request an Audit</Link></Button>
          </div>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-navy text-navy-muted">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo tone="light" />
          <p className="mt-3 max-w-xs text-sm">Evidence-based audits of AI agent access. Inspect, analyse, document and report — never auto-remediate.</p>
        </div>
        <div className="space-y-2 text-sm">
          <div className="font-semibold text-navy-foreground">Product</div>
          <Link to="/" hash="product" className="block hover:text-navy-foreground">Product</Link>
          <Link to="/" hash="integrations" className="block hover:text-navy-foreground">Integrations</Link>
          <Link to="/" hash="security" className="block hover:text-navy-foreground">Security</Link>
        </div>
        <div className="space-y-2 text-sm">
          <div className="font-semibold text-navy-foreground">Company</div>
          <Link to="/request-audit" className="block hover:text-navy-foreground">Contact</Link>
          <Link to="/privacy" className="block hover:text-navy-foreground">Privacy Policy</Link>
          <Link to="/terms" className="block hover:text-navy-foreground">Terms</Link>
        </div>
        <div className="text-sm">
          <div className="font-semibold text-navy-foreground">Built by</div>
          <p className="mt-2">WebMobril Technologies</p>
        </div>
      </div>
      <div className="border-t border-navy-foreground/10 py-5 text-center text-xs">© {new Date().getFullYear()} GuardMint. No certification is claimed or implied.</div>
    </footer>
  );
}
