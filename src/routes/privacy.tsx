import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader, SiteFooter } from "@/components/landing/SiteChrome";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — GuardMint" },
      { name: "description", content: "GuardMint Privacy Policy." },
      { property: "og:title", content: "Privacy Policy — GuardMint" },
      { property: "og:description", content: "GuardMint Privacy Policy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="text-3xl font-bold">Privacy Policy</h1>
        <p className="mt-2 text-sm text-muted-foreground">Draft — to be replaced with reviewed legal text before launch.</p>
        <div className="mt-8 space-y-4 text-sm leading-relaxed text-foreground/90">
          <p>GuardMint collects audit evidence only with customer authorisation and only for the scope approved in each audit case.</p>
          <p>We do not store passwords, bearer tokens or customer message bodies by default. Uploaded evidence is kept in private storage, visible only to members of the organisation it belongs to.</p>
          <p>Evidence is retained until the retention deadline set on the audit case, after which it is deleted and the deletion is logged.</p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
