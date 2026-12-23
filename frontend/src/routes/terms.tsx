import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader, SiteFooter } from "@/components/landing/SiteChrome";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms — GuardMint" },
      { name: "description", content: "GuardMint Terms." },
      { property: "og:title", content: "Terms — GuardMint" },
      { property: "og:description", content: "GuardMint Terms." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="text-3xl font-bold">Terms</h1>
        <p className="mt-2 text-sm text-muted-foreground">Draft — to be replaced with reviewed legal text before launch.</p>
        <div className="mt-8 space-y-4 text-sm leading-relaxed text-foreground/90">
          <p>GuardMint is an audit and reporting product. It inspects, analyses, documents and reports; it does not change permissions, block access or execute remediation.</p>
          <p>Audit decisions apply only to the reviewed workflow and evidence. GuardMint does not certify systems or guarantee that all risks have been identified.</p>
          <p>Customers remain responsible for corrective actions in their own systems.</p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
