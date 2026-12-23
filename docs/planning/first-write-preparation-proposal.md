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

- 2026-12-17, DSH `0.3.0-rc.3`, synthetic Cordis plugin: `tools/pre-execute`
  can deny a proposed first write before the tool body runs and schedule the
  target's context; after the next request carries the marker, the
  re-proposed write succeeds and the file matches. On `0.2.2-rc.5` the
  public `tools/pre-execute` waterfall exists with the same `PreToolDecision`
  shape (`allow`/`deny`/`cancel`/`ask`); arguments are recorded and cannot be
  rewritten.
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
3. One denial per target per step; a second proposal of the same target in
   the same step is allowed through only if the contribution for it has
   been admitted since (bind to the admitted snapshot's sections).
4. Readiness is established from the admitted contribution, not from a
   `norm_collect` tool result alone (explicit results remain valid history).
5. Keep D006's posture: this is preparation, not a hard policy; the model
   may still write after re-proposal. The adapter records denials in the
   plugin log, never in the session log.

## Decision points for the maintainer

- Whether a first write to an unknown target should be deferred at all
  (one extra request per new target) versus leaving the D022 timing as the
  documented boundary.
- Whether `apply_patch`-style tools and shell effects are out of scope
  (they are: the adapter cannot see their destinations).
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
