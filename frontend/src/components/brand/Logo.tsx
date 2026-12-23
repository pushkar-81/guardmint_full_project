import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("h-7 w-7", className)}>
      <rect width="32" height="32" rx="7" className="fill-navy" />
      <path
        d="M16 5l9 3.5v6.6c0 5.6-3.8 10.2-9 11.9-5.2-1.7-9-6.3-9-11.9V8.5L16 5z"
        fill="none"
        className="stroke-primary"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M12 16.2l2.8 2.8L20.5 13"
        fill="none"
        className="stroke-primary"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span
        className={cn(
          "font-display text-lg font-bold tracking-tight",
          tone === "light" ? "text-navy-foreground" : "text-foreground",
        )}
      >
        Guard<span className="text-primary">Mint</span>
      </span>
    </span>
  );
}
