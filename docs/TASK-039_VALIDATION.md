# TASK-039 Validation

## Evidence status

- Repository-verified: taxonomy identifier, input-boundary, full unit,
  formatting, lint, strict typecheck, and production build gates. The final
  unit run reports 61 test files and 231 tests passed.
- HOST-VERIFIED: local database reset, schema lint, regenerated database
  types, taxonomy public RLS/canonical browse, concurrent merge regression,
  authenticated Admin taxonomy creation/alias/rename/stable-slug/merge flow,
  Chinese/mobile Admin navigation, and all 17 public browser regressions.
- UNVERIFIED: none before the deterministic PRE_REVIEW_GATE.

## Acceptance-criteria sweep

- Browse-first governance UX: implementation and authenticated browser evidence
  verified; existing Activity Categories, Provider Types, aliases, hierarchy,
  references, status, and detail sections remain the canonical domain.
- Server-generated identifiers: label-only category/type creation generates
  normalized ASCII code/slug identifiers, handles Unicode-only labels with a
  deterministic hash fallback, and retries collisions without trusting client
  code/slug input.
- Human-target aliases: alias target options use canonical human labels; no
  internal identifier is required as ordinary input.
- Rename and stable identity: authorized rename updates labels only; existing
  code/slug and public category URL remain stable.
- Lifecycle protection: existing merge/deprecation authorization and
  concurrency remain active; active category descendants now block unsafe
  retirement with operator-facing feedback.
- Public discovery: existing category slug reads and public provider/category
  projections remain unchanged and are covered by RLS/public E2E checks.
- Product quality: responsive accessible sections, native details disclosure,
  explicit error/status feedback, EN/ZH labels, and mobile browser evidence
  are covered.
- Scope: no taxonomy_v2/provider_types_v2 or unrelated domain was added; the
  existing taxonomy schema/functions were extended only for TASK-039 governance.

## Current gate decision

The current candidate has complete implementation and host evidence for the
TASK-039 acceptance sweep. Authenticated taxonomy E2E passed 1 test, public
browser E2E passed 17 tests, and the final unit run passed 61 files / 231
tests. The deterministic PRE_REVIEW_GATE remains the next controller-owned
transition; no READY_FOR_REVIEW transition has been requested yet.
