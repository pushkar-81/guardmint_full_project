<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## GuardMint project rules
- Audit-only product: never add code that writes to customer systems, changes permissions or executes remediation.
- Authorization lives in the database: org-scoped RLS via is_org_member/can_operate/can_review; workflow guards (finding decisions, report approval/freeze, remediation close, export of approved only) are triggers. UI checks are convenience only.
- Roles are per organization in organization_members (admin/operator/reviewer/viewer); every new user joins the synthetic demo org as viewer only and runs audits in an org they create (they become its admin). Why: auto-granted reviewer/operator in a shared org let anyone approve or verify.
- Audit rules engine (src/lib/rules.ts) and evidence importer (src/lib/importer.ts) are pure and unit-tested in src/test; rules propose findings, upsert by (case_id, fingerprint) so reviewer decisions survive reruns.
- Connectors: no real OAuth yet; catalogue availability in src/lib/catalog.ts must match reality (demo/manual/planned).
- Signed-in pages live under src/routes/_authenticated/app/*; case panels in src/components/case are reused by the global pages via a ?case= search param.
- Child rows (agents, evidence, findings, reviews, comments, etc.) are forced by triggers to share org_id with their case/finding; evidence storage_path must start with the org id. Why: RLS alone checks org_id, not the parent link.
- Reviews and comments are insertable only as auth.uid(); never add "team insert" policies that let one user write as another.
- Rule runs and report drafts refetch case data before computing. Why: cached/loading queries produced empty results.
- Signing off a report moves its case to approved via a DB trigger. Why: reviewers lack update rights on cases.
- Keep onboarding copy in a shared guidance registry and select it by workspace section, case tab or wizard step; this keeps global and case explanations consistent without changing audit permissions.
- Keep product presentation content separate from customer audit data, with a dedicated signed-in presentation and standalone print route; this avoids exposing organization records in a shareable deck.

- Access records are immutable after import; evidence acceptance (processing_status) is set only by reviewers/admins via trigger. Why: operators could otherwise self-verify the data the rules trust.

- Text inputs (src/components/ui/input.tsx) remember typed values per field id in browser storage and offer them as suggestions; opt out with suggest={false}. Why: speeds repeated audit data entry; suggestions are convenience only, never audit data.

- Field examples live in src/lib/field-examples.ts keyed by visible label and render under the shared Field component. Why: one registry explains every blank consistently.
