# Scope completion retirement proposal

2026-12-24 · Candidate proposal for WP4 of the
[request delivery execution plan](request-delivery-execution-plan.md) ·
Requires a decision record before implementation; nothing here is implemented.

## Question

When work leaves directory A, A-only declarations stay in the active
contribution until recency evicts them (D016 keeps the four most recent
targets). With tail-snapshot delivery (D024) that is a bounded cost — the
latest snapshot still names A — but the model keeps receiving rules for a
scope it no longer works in, and a stale A hint can fail a later batch
before D026 re-issues it. The plan's WP4 asks for completion of work in A
to retire A-only declarations when no remaining target depends on them.

## What the host offers

No completion event exists. `tools/result` reports effects, not intent;
`agent/pre-step` sees the next step's claimed messages only. The candidate
host contract (request-scoped contribution with work-scope selection) would
make completion a host-owned input; until then the adapter can only infer.

## Options

| Option | Mechanism | Cost | Risk |
| --- | --- | --- | --- |
| A. Recency expiry for discovered hints | A discovered target that no successful `read`/`edit`/`write` touched for N entering steps leaves the request set; confirmed targets never expire by recency | None at runtime; one counter per hint | A directory touched only every few steps flickers in and out; N must be measured, not guessed |
| B. Work-movement signal | An explicit `norm_collect` of target B, or a write under B, marks the previously confirmed targets as finished | None | Heuristic: parallel work in A and B would retire A wrongly |
| C. Host work intent | The host reports the current operation's targets (candidate contract) | Depends on the host proposal | Not available on the supported hosts |

## Evidence to gather before deciding

- From the maintainer's local store (`scripts/analyze-session-usage.mjs`
  `--replaces`): the distribution of "steps since last touch" for targets
  at the moment they are evicted or re-touched. An N that covers the
  re-touch distribution for 90% of targets bounds the flicker.
- From the prefix fixture: an expiry changes the projection only when a
  hint actually leaves, so it is a declaration-set change like any other;
  measure that it does not add snapshots in the control arm.

## Recommendation

Decide A with N from the measurement, keep confirmed targets exempt (D026's
confirmation set), and record C as the exit when the host contract lands.
B is not recommended: it encodes a guess about intent that the adapter
cannot verify at the request boundary.

## Acceptance if adopted

- A target untouched for N steps leaves the request set; the next snapshot
  omits its A-only declarations and keeps shared ancestors once.
- A confirmed target stays until recency evicts it from the bounded set.
- A returning target re-enters through the ordinary discovery path.
- The prefix fixture's control arm gains no snapshot from expiry alone.
