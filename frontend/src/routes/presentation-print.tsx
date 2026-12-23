import { createFileRoute } from '@tanstack/react-router';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProductSlide } from '@/components/app/ProductSlide';
import { PRODUCT_SLIDES, RESEARCH_SOURCES } from '@/lib/presentation';
import { workspaceHead } from '@/lib/page-head';

export const Route = createFileRoute('/presentation-print')({
  head: () => workspaceHead('Printable product presentation', 'Printable GuardMint product overview, audit workflow and researched growth recommendations. No customer audit data.'),
  component: PrintPresentation,
});

function PrintPresentation() {
  return <div className="presentation-print">
    <div className="presentation-print-toolbar flex justify-end p-4"><Button onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />Print / Save PDF</Button></div>
    {PRODUCT_SLIDES.map((slide, index) => <div className="print-slide-page" key={slide.title}><ProductSlide slide={slide} index={index} />{index === PRODUCT_SLIDES.length - 1 && <ul className="print-source-links">{RESEARCH_SOURCES.map(s => <li key={s.url}><a href={s.url}>{s.label}</a></li>)}</ul>}</div>)}
  </div>;
}