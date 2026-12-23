# First-write preparation proposal (D006/D016 amendment)

2026-12-24 · Candidate proposal for WP4 of the
[request delivery execution plan](request-delivery-execution-plan.md) ·
Requires a decision record amending D006 and D016 before implementation;
nothing here is implemented or shipped.

## Question

When the model's first mutation targets a directory whose rules the current
request did not carry, the rules arrive only in the next step (D022's timing:
`tools/result` updates the target set, the next pre-step collects). The
2026-12-09 probe and the prefix fixture's `growth` arm show the same gap in
miniature. D006 keeps hard enforcement empty by decision; D016 bounds the
target set. The plan's WP4 asks for a separate proposal, not an
implementation, until the maintainer decides.

## Evidence already recorded

- The 2026-12-17 probe on DSH `0.3.0-rc.3` used a synthetic Cordis plugin:
  `tools/pre-execute` can deny a proposed first write before the tool body
  runs and schedule the target's context; after the next request carries the
  marker, the re-proposed write succeeds and the file matches. It used
  synthetic markers, so it establishes the host seam rather than rule
  delivery by this adapter, and its raw traces were not retained; the
  summary lives in the
  [request-scoped plan](request-context-projection-plan.md). On `0.2.2-rc.5`
  the public `tools/pre-execute` waterfall exists with the same
  `PreToolDecision` shape (`allow`/`deny`/`cancel`/`ask`); a denial returns an
  error result without running the tool body; arguments are recorded and
  cannot be rewritten.
- The fixture's `growth` arm: the request that decides the first `C` read
  carries no `C` rules; the closing request does. Reads are harmless; the
  same timing for a write is the gap.
- PTC `run_code` sub-calls pass through `prepare()` as well
  (`dsh-tool-executor-ptc`), so nested writes can be covered by the same
  seam; a model calling a native tool name directly under PTC is rejected
  before execution (`UNKNOWN_TOOL`).

## Shape of an amendment

1. Scope: `tools/pre-execute` denials only for `write`/`edit` (and the PTC
   nested equivalents) whose `file_path` resolves to a target that is not
   in the current request's admitted contribution. Never for reads.
2. Denial text names the target and says its conventions were not in the
   request that proposed the write; the model re-proposes after the next
   step.
3. Deny every proposal for that target until a request carrying its
   contribution has been admitted (bind to the admitted snapshot's
   sections). Within one step no new contribution can be admitted — D022's
   timing delivers it at the next pre-step — so a same-step re-proposal is
   denied again; the model re-proposes after the next request.
4. Readiness is established from the admitted contribution, not from a
   `norm_collect` tool result alone (explicit results remain valid history).
5. Keep D006's posture: this is preparation, not a hard policy; the model
   may still write after re-proposal. The adapter records denials in the
   plugin log, never in the session log.

## Decision points for the maintainer

- Whether a first write to an unknown target should be deferred at all
  (one extra request per new target) versus leaving the D022 timing as the
  documented boundary.
- How this relates to D006's reopen prerequisites: a typed upstream
  operation-policy declaration and a host-side guarantee about the model's
  final input. A readiness denial reads no policy and promises nothing about
  the final input; the maintainer decides whether that narrower posture is
  allowed to amend D006 on its own or must wait for both prerequisites.
- Whether `apply_patch`-style tools, shell effects and custom tools are out
  of scope. They are: the adapter cannot see their destinations. For them the
  fallback is the documented boundary — explicit `norm_collect` before the
  write, or the model's own care — and the adapter records in the plugin
  log that no preparation claim was made for that call.
- Whether the admitted-contribution binding is enough, or a receipt bound
  to the exact tool input is required (the Codex adapter's D003 precedent).

## Acceptance if adopted

- Fixture: a proposed first write to a fresh target is denied once; the
  next request carries that target's rules; the re-proposed write runs.
- A write to a target already in the admitted contribution is never denied.
- Reads, globs and shell calls are never denied.
- Under PTC, a nested write through `run_code` follows the same rule.
- D006's wording is amended, not silently bypassed; the Skill documents
  the one-request delay.
