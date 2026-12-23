import { Bot, Fingerprint, ShieldCheck } from 'lucide-react';
import { PRODUCT_SLIDES, type ProductSlide as Slide } from '@/lib/presentation';

const ICONS = [Bot, Fingerprint, ShieldCheck];

export function ProductSlide({ slide, index }: { slide: Slide; index: number }) {
  return <article className="product-slide" aria-label={`Slide ${index + 1}: ${slide.title}`}>
    <div className="flex items-center justify-between gap-3 text-xs font-semibold text-primary"><span>{slide.eyebrow}</span><span className="text-navy-muted">GUARDMINT</span></div>
    <h1 className="mt-5 text-3xl font-bold lg:text-4xl">{slide.title}</h1>
    <p className="mt-3 max-w-4xl text-base text-navy-muted lg:text-xl">{slide.summary}</p>
    <div className="my-8 grid gap-6 sm:grid-cols-3">
      {slide.columns.map((column, i) => { const Icon = ICONS[i] ?? ShieldCheck; return <section key={column.title} className="min-w-0 border-t border-navy-muted/30 pt-4">
        <Icon className="mb-3 h-6 w-6 text-primary" />
        <h2 className="text-lg font-semibold">{column.title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-navy-muted lg:text-lg">{column.body}</p>
      </section>; })}
    </div>
    <div className="mt-auto border-t border-navy-muted/30 pt-4"><p className="text-sm text-navy-foreground lg:text-base">{slide.takeaway}</p>{slide.source && <p className="mt-2 text-xs text-navy-muted">{slide.source}</p>}</div>
    <div className="mt-4 flex justify-between text-xs text-navy-muted"><span>Product analysis · not a customer audit report</span><span>{index + 1} / {PRODUCT_SLIDES.length}</span></div>
  </article>;
}