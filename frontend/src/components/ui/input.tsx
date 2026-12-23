import * as React from "react";

import { cn } from "@/lib/utils";

// Remembers what was typed into each field (per field id, on this device) and offers it back as suggestions.
const SUGGEST_TYPES = new Set([undefined, "text", "email", "url", "tel"]);
const KEY = "gm-field-suggestions";
const MAX = 8;
// Suggestions are opt-in (suggest) so typed audit details are not kept in the browser by default.
// Remove anything an earlier version saved.
if (typeof window !== "undefined") {
  try {
    if (!localStorage.getItem("gm-suggestions-cleared")) { localStorage.removeItem(KEY); localStorage.setItem("gm-suggestions-cleared", "1"); }
  } catch { /* blocked storage */ }
}
function readAll(): Record<string, string[]> {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
}
export function rememberFieldValue(field: string, value: string) {
  const v = value.trim();
  if (!v || v.length > 200) return;
  const all = readAll();
  all[field] = [v, ...(all[field] ?? []).filter((x) => x !== v)].slice(0, MAX);
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage full or blocked */ }
}

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input"> & { suggest?: boolean }>(
  ({ className, type, suggest = false, onBlur, list, ...props }, ref) => {
    const field = typeof props.id === "string" ? props.id : undefined;
    const enabled = suggest && !!field && !list && SUGGEST_TYPES.has(type) && !props.readOnly;
    const [items, setItems] = React.useState<string[]>([]);
    React.useEffect(() => { if (enabled) setItems(readAll()[field!] ?? []); }, [enabled, field]);
    const listId = enabled && items.length ? `${field}-suggestions` : list;
    return (
      <>
        <input
          type={type}
          className={cn(
            "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
            className,
          )}
          ref={ref}
          list={listId}
          onBlur={(e) => {
            if (enabled) { rememberFieldValue(field!, e.currentTarget.value); setItems(readAll()[field!] ?? []); }
            onBlur?.(e);
          }}
          {...props}
        />
        {enabled && items.length > 0 && (
          <datalist id={`${field}-suggestions`}>{items.map((v) => <option key={v} value={v} />)}</datalist>
        )}
      </>
    );
  },
);
Input.displayName = "Input";

export { Input };
