# Parallel work claims — coordination pilot

This is a narrow repository-side collision guard, not an agent scheduler or a new Fleet Command. Forge Exchange remains the assignment authority. The owner reports five parallel AI workers; no assumption is made that these sessions are connected, registered or working on this repository.

Before changing a package, read current main, open PRs and the existing exchange inbox. Use a unique worker/session ID even if many workers use the same model. Record a proposed claim in `entries/<id>.json` using `template.json`, with exact base commit, branch, package IDs, exact files or directory scopes (trailing slash), actual UTC creation and review time. A claim is a reservation only after a reviewed merge. Do not begin overlapping edits based on a branch-only claim. Ask the integrator to resolve clashes or narrow the scope. No secrets, private data, provider identifiers or personal documents in claims.

Run from a repository checkout:
- `node tools/forge/claims.mjs status`: all claims, conflicts and review-overdue entries.
- `node tools/forge/claims.mjs validate`: deterministic collision/shape checks.
- `node tools/forge/claims.mjs preflight CLAIM-ID EXACT-BASE-SHA`: checks tracked/untracked changes against the scope, including deletions and both rename sides. Use the current branch's actual base SHA. Separate claim-entry edits are exempt; they are reviewed by the claim workflow.
- `node --test proofs/unit/forge-claims.test.mjs`: synthetic 55-worker stress test (not actual headcount) and failure fixtures.

A review deadline is NOT automatic expiration. An overdue reservation remains held until its owner/integrator explicitly releases it with merged, withdrawn or handed-off evidence. A new scope requires a new claim; history is retained. No self-asserted claim proves identity or authority. The check compares claim history against the PR base and rejects active overlap; branch protections/integrator must actually enforce it. Two concurrent unmerged claims can individually pass, so revalidate against current main immediately before merging. Unregistered work is not protected, and no automatic lock exists across other repositories or providers. The initial entries reflect the integrator's own current PR scopes only; no invented claims for other agents. Check open PRs separately, especially older Astra branches that overlap the shipped media approach.

This deliberately avoids adding any runtime application dependency or touching shared rendering, storage, registry, service-worker or agent task files. It does not change the 248-package denominator or award package completion credit.
