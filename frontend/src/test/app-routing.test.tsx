import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
  it("keeps the product presentation inside the authenticated workspace", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes('/app/presentation');
    expect(matches.at(-1)?.routeId).toBe('/_authenticated/app/presentation');
    expect(matches.some(match => match.routeId === '/_authenticated')).toBe(true);
  });
  it("provides a separate printable product deck without customer case data", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes('/presentation-print');
    expect(matches.at(-1)?.routeId).toBe('/presentation-print');
    expect(matches.some(match => match.routeId === '/_authenticated')).toBe(false);
  });
});
