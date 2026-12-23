import { useState, useId } from 'react';
import { ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Guide } from '@/lib/guidance';

export function WorkflowGuide({ guide }: { guide: Guide }) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <aside aria-label="Getting started guidance" className="mb-6 border-l-2 border-primary bg-accent/50 px-4 py-3 sm:px-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div><p className="mb-1 text-xs font-medium text-muted-foreground">Getting started</p><h2 className="text-sm font-semibold">{guide.title}</h2></div>
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label={open ? 'Hide guidance' : 'Show guidance'} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>{open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</Button>
      </div>
      {open && <div id={id} className="mt-3 grid gap-4 text-sm lg:grid-cols-2">
        <div><h3 className="mb-1 text-xs font-semibold text-accent-foreground">Why this matters</h3><p className="text-muted-foreground">{guide.why}</p><p className="mt-3 text-muted-foreground"><strong className="text-foreground">Suggestion: </strong>{guide.suggestion}</p></div>
        <div><h3 className="mb-1 text-xs font-semibold text-accent-foreground">What to do</h3><ol className="list-decimal space-y-1 pl-5 text-muted-foreground">{guide.steps.map((step) => <li key={step}>{step}</li>)}</ol></div>
      </div>}
    </aside>
  );
}