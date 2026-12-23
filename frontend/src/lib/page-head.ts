export function workspaceHead(title: string, description: string) {
  return { meta: [
    { title: `${title} — GuardMint` },
    { name: 'description', content: description },
    { property: 'og:title', content: `${title} — GuardMint` },
    { property: 'og:description', content: description },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
    { name: 'robots', content: 'noindex' },
  ] };
}