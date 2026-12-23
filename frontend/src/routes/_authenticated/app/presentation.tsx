import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Maximize2, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProductSlide } from '@/components/app/ProductSlide';
import { PRODUCT_SLIDES, RESEARCH_SOURCES } from '@/lib/presentation';
import { workspaceHead } from '@/lib/page-head';

export const Route = createFileRoute('/_authenticated/app/presentation')({
  head: () => workspaceHead('Product presentation', 'GuardMint product workflow, capabilities, market positioning and proposed growth strategy.'),
  component: Presentation,
});

function Presentation() {
  const [index, setIndex] = useState(0);
  const slide = PRODUCT_SLIDES[index];
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'A'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight') setIndex(i => Math.min(i + 1, PRODUCT_SLIDES.length - 1));
      if (e.key === 'ArrowLeft') setIndex(i => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  if (!slide) return null;
  return <div>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold">Product presentation</h1>
      <div className="flex gap-2"><Button variant="outline" size="icon" aria-label="Enter fullscreen" title="Enter fullscreen" onClick={() => { const el = document.getElementById('product-deck'); if (el?.requestFullscreen) void el.requestFullscreen().catch(() => undefined); }}><Maximize2 className="h-4 w-4" /></Button>
        <Button variant="outline" asChild><Link to="/presentation-print" target="_blank" rel="noopener"><Printer className="mr-2 h-4 w-4" />Print / PDF</Link></Button></div>
    </div>
    <div id="product-deck" className="bg-navy"><ProductSlide slide={slide} index={index} /></div>
    <div className="my-4 flex items-center justify-between gap-3">
      <Button variant="outline" size="icon" aria-label="Previous slide" disabled={index === 0} onClick={() => setIndex(Math.max(0, index - 1))}><ArrowLeft className="h-4 w-4" /></Button>
      <span className="text-sm text-muted-foreground">{index + 1} / {PRODUCT_SLIDES.length}</span>
      <Button variant="outline" size="icon" aria-label="Next slide" disabled={index === PRODUCT_SLIDES.length - 1} onClick={() => setIndex(Math.min(PRODUCT_SLIDES.length - 1, index + 1))}><ArrowRight className="h-4 w-4" /></Button>
    </div>
    {index === PRODUCT_SLIDES.length - 1 && <ul className="space-y-2 text-sm">{RESEARCH_SOURCES.map(s => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">{s.label}</a></li>)}</ul>}
  </div>;
}