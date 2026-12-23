# Request delivery execution plan — prefix-stable convention delivery

2026-12-23 · Execution plan (candidate until the maintainer accepts WP0) ·
Decisions D024–D027 and the optional SDK D003 below are drafts; none is
recorded by this document.

Extends the [request-scoped convention context plan](request-context-projection-plan.md)
(candidate host contract and gates) and the
[reminder lifecycle plan](reminder-lifecycle-plan.md). D002/D008 govern
durable injection and the single slot, D016/D022 its scope and
reconciliation, D003 prohibits custom session events, D006 governs soft
validation, D021 fixes the host window, and D023 governs batch collection.
The pending stable `0.3.0` promotion keeps its own criteria.

Goal: stop convention delivery from invalidating the cached request prefix
on every target change, without losing D022's verified retirement and
recovery behavior or the D023 one-call batch path. Ship the result as the
next minor line, `0.4.0`, independently of `0.3.0`.

This plan records execution facts as they happen. It does not grant
publication authority, widen a supported host window, or supersede a
decision before that decision is recorded under WP0.

## Baseline (2026-12-23)

`main` is `c933095`. Published: `0.2.5` under `latest`, `0.3.0-rc.1` under
`beta`. The delivery code in TypeScript is identical in `0.2.5` and
`0.3.0-rc.1`: one `promptContextMulti` call per entering step, then an
in-place `surfaceOp.replace` of the owned slot whenever the rendered text
differs. The supported host window is DSH `0.1.0-rc.6` through
`0.2.2-rc.5` (D021); npm `latest` is `0.3.0-rc.4` and `next` is
`0.3.0-rc.5`, both outside the peer range. The maintainer's web profile ran
`0.2.4` (before D022); the plugin was disabled there on 2026-12-23 and the
installed package was upgraded to `0.3.0-rc.1` (`8fba326`) the same day
with the maintainer's approval. It stays disabled until WP3 ships, because
the delivery code is unchanged in `0.3.0-rc.1`.

## Evidence from the local session store (2026-12-23)

Method. A read-only pass over the local DSH session logs
(`session.v4.jsonl.zstd`): every `user/message` sourced from
`dsh-norm-spec`, the usage of every response
(`assistant/message.usage`: `inputTokens` is the uncached part of the input,
`cacheReadTokens` the cached part), the events between consecutive
responses, and a declaration-identity classification of each replacement
(convention path to exact rendered text, independent of which scope renders
a shared convention in full). Only aggregates were kept; no transcript
content is retained in this repository. The analyzer is a WP1 deliverable
(`scripts/analyze-session-usage.mjs`).

Corpus: 3,292 sessions from 2026-08-24 to 2026-12-23 on one deployment and
one model route (glm-5.4 through the pi-ai adapter): 51 coordinator/main
sessions and 2,827 subagent sessions carrying reminders, 162,400 responses.

| Measure | Value |
| --- | ---: |
| Uncached input, all measured responses | 2.17 B tokens |
| Uncached input in the response right after a replacement | 1.01 B (46.6%) |
| Replacements with a following response | 12,518 |
| … target set changed, declarations identical | 8,044 (64.3%), 0.83 B |
| … order changed only | 1,947 (15.6%), 0.17 B |
| … a new target brought new declarations | 2,409 (19.2%), 0.28 B |
| … an existing declaration was edited | 112 (0.9%), 0.03 B |
| Replacements that changed no rule text | 9,991 (79.8%), 1.00 B (76.1%) |
| Mean uncached input per replacement | 100k (main 260k, subagent 91k) |
| Mean uncached input for an unchanged step | 2.2k–2.7k (about 480–500k cached) |
| Consecutive reminder texts diverging within their first 1 kB | 12,282 of 12,518 |

Cost follows the slot's age, because a replacement keeps the position of
the first reminder until compaction prunes it:

| Slot age in events | Replacements | Mean uncached | Full misses |
| --- | ---: | ---: | ---: |
| < 100 | 4,594 | 26k | 8% |
| 100–1,000 | 4,868 | 79k | 67% |
| 1,000–5,000 | 1,714 | 301k | 76% |
| > 5,000 | 167 | 506k | 74% |

Examples: coordinator `c707e63f` (12-07 to 12-17) made 99 replacements that
account for 17.1M of its 32.9M uncached tokens; its first twenty minutes
held nine consecutive full misses while the target list changed each step.
Subagent `9774da5b` made 273 replacements for 98% of its uncached input.
An unrelated reminder in the same deployment that uses the same in-place
replace idiom (the cyano-pipeline live board) showed the same cost: 376k
mean uncached input per replacement in one session.

Mechanism, verified in the installed host `0.2.2-rc.5`: the replacement
plan is folded with `nodes.splice` at the slot and increments
`contentGeneration` (`dsh-session/src/surface.ts`); `deriveMessages()`
therefore changes from the slot onward, and the agent loop starts a new
request series when `requestSurfaceGeneration` differs from
`contentGeneration` (`dsh-agent-loop/src/agent.ts`). The provider prefix
cache is lost from the slot to the tail. Unchanged steps on the same route
read the cached prefix, which is the control.

Limits. These are usage counters from one deployment and route, without
billing or provider cache-key visibility. The 2026-12-17 loopback fixtures
establish message-shape causality, not backend reuse. The 2026-12-23
numbers motivate the plan; WP1 and WP6 repeat the measurement with
test-owned fixtures and, when the maintainer authorizes it, a controlled
provider run.

## Scope

In: the decisions below; a durable measurement harness; deterministic
target projection; prefix-stable delivery on supported host APIs; scope
lifecycle follow-up from the handoff probes; the host window extension; the
`0.4.0` release with explicit soak criteria.

Out: hard enforcement or a write-admission policy (a D006/D016 amendment is
evaluated in WP4 and decided separately); a host-owned request-scoped
contribution (an upstream proposal stays tracked in the candidate plan;
this plan ships on supported APIs); changes to the `.norm` format, schemas,
machine contracts or `collect/v1`/`collect/v2`; pi-norm-spec work (it
shares the SDK and follows the family sequencing after the DSH evidence);
the stable `0.3.0` promotion.

## Decisions required before implementation (drafts)

Numbers are assigned when recorded under WP0.

**D024 — Prefix-stable convention delivery (amends D008, D016 and D022).**
The adapter stops replacing its reminder at an early slot when the content
changes. The volatile contribution — the current work targets with their
complete applicable declarations, or a distinguishable empty or unavailable
result — is delivered as a superseding durable snapshot near the request
tail through `ctx.systemPrompt.context()` (or the equivalent snapshot-form
user message), re-emitted only when its content changes. Static guidance
stays in the adapter's system prompt section. Withdrawal after an empty or
failed collection is an explicit snapshot, never silence. The 2026-08-15
durability intent of D002/D008 is kept; the bounded-occupancy single slot
is superseded because its replacements cost the cached prefix. Physical
retirement of old rule bodies is not claimed while snapshots remain in
history; the plan reports the measured history growth and keeps D022's
regression cases as the retirement floor until a host contract exists.

**D025 — Deterministic target projection (amends D016).**
Targets are ordered by depth and then by path, independent of tool
completion order; the projection is recomputed per entering step and
emitted only when the declaration set or the target set changes; a
reordering alone never emits. Pending (discovered) and confirmed targets are
distinct states recorded by the adapter. The ordering statement moves out of
the SDK prose only if WP2 shows the adapter cannot own it (then SDK D003).

**D026 — Stale targets are re-resolved before failing a batch (amends D016,
D023).**
A discovered target that no longer exists is dropped from the hint set and
the batch is re-issued once; a confirmed target that fails keeps the
engine's whole-request failure and its diagnostic. No result is ever an
empty ruleset after an error.

**D027 — DSH host compat window through `0.3.0-rc.x` (amends D021).**
Peer ranges, the dev/CI host line and the `host-floor` guard cover both
`0.2.2-rc.5` and the newest verified `0.3.0-rc` release; the API migrations
listed in WP5 are test-covered on both ends.

**SDK D003 (conditional, norm-adapter-sdk).** Record it only if WP2/WP3
need SDK changes: an adapter-defined scope order, or a split rendering
(stable declaration table plus ordered scope references, the proposal
already drafted on the SDK's lifecycle branch). Dependency order stays SDK
first, then the adapters' deliberate pin bumps.

## Work packages

### WP0 — Adoption (estimate: half a day)

- [ ] Maintainer accepts, edits or rejects each draft decision above.
- [ ] Record the accepted decisions in `docs/decisions.md` (append-only).
- [ ] Land order: `docs/consistency-audit`, then
      `docs/request-context-lifecycle`, then this plan; rebase, never merge
      `main` into a branch. Push and open the pull requests.
- [ ] Independent written review of this plan before human review.

### WP1 — Baseline and measurement (1–2 days; depends on WP0)

- [x] Upgrade the maintainer's web profile to `0.3.0-rc.1` (carries D022;
      delivery unchanged) and record the identity in the status document.
      (Done 2026-12-23 with the maintainer's approval: exact pin
      `0.3.0-rc.1` from `8fba326`, platform package `aarch64-apple-darwin`
      `0.3.0-rc.1`; the plugin remains deselected in the profile patch.)
- [ ] Recreate the 2026-12-17 fixtures as test-owned scripts
      (`scripts/dsh-e2e-prefix.mjs`): synthetic workspace with root,
      sibling and nested rules; isolated headless profile; recording
      loopback provider on both routes; pinned host, adapter, model options
      and tool list; retained sanitized traces.
- [ ] Add `scripts/analyze-session-usage.mjs`: read-only, aggregate-only,
      with the classification above documented in its header.
- [ ] Record the baseline on DSH `0.2.2-rc.5` in this plan's evidence log:
      common message prefix on a target-only switch, series headers, and
      the replacement counts per fixture arm.
- Gate G1: the fixture reproduces the 2026-12-17 shape (switch arm loses
      the prefix, control arm keeps it) and the analyzer reproduces the
      table above on the maintainer's store within 1%.

### WP2 — Deterministic projection (1–2 days; depends on WP1)

- [ ] Order targets by depth then path; make `tools/result` completion
      order irrelevant; emit only on a declaration-set or target-set
      change.
- [ ] Suppress the shared-reference drift so that equal declarations render
      identically regardless of order (adapter-side, or SDK D003 if needed).
- [ ] Tests: reordered equal scopes, parallel completions, unchanged steps,
      and the D022 reconciliation cases stay green.
- Gate G2: in the recorded fixture, reordered equal scopes and parallel
      completions produce zero replacement events and zero series headers.

### WP3 — Prefix-stable delivery (3–5 days; depends on WP2)

- [ ] Compare the arms on the WP1 fixture and record the evidence:
      S (shipped slot, control), T1 (complete superseding snapshot at the
      tail on every change), T2 (stable declaration block plus a tail
      mapping, where the host can change the block without a prefix break),
      R (a request-scoped contribution, evaluation only if the host offers
      one).
- [ ] Implement the accepted arm: snapshot emission, empty/unavailable
      snapshots, compaction and resume reconciliation, and the layout
      section unchanged. Use existing session event types only (D003).
- [ ] Measure per arm: common prefix bytes, series headers, correct current
      rules, history growth per 1,000 steps, and the dual-session isolation
      case from the layout plan.
- [ ] Keep the [lifecycle regression](reminder-lifecycle-plan.md#request-level-acceptance)
      cases green; add the 2026-12-23 evidence to the cache study follow-up.
- Gate G3: on the target-only switch, the common message prefix is at
      least 99.5% of the previous request on both loopback routes, no
      series header is attributable to a target-only switch, the current
      rules are complete and correct, and D022's cases pass. Physical
      retirement is reported, not claimed.

### WP4 — Scope lifecycle (3–5 days; depends on WP3)

- [ ] Pending versus confirmed targets; completion of work in A retires
      A-only declarations from the active contribution when no remaining
      target depends on them; B's chain resolves when B starts.
- [ ] Stale-hint re-resolution (D026) with the single-target failure
      diagnostic for confirmed targets.
- [ ] Evaluate first-write preparation with `tools/pre-execute` deferral on
      the fixture; write the separate D006/D016 amendment proposal with its
      evidence; do not ship admission in this release unless it is decided.
- [ ] Close the five [handoff acceptance](reminder-lifecycle-plan.md#proposed-acceptance)
      items with request-level evidence.
- Gate G4: the five handoff items pass; a vanished discovered target no
      longer retires every scope; a failed confirmed target keeps the
      whole-request failure; layout freshness is verified independently.

### WP5 — Host window through 0.3.0-rc.x (2–3 days; depends on WP1, parallel with WP2–WP4)

- [ ] Migrate: `Session.create` to the store API for offline probes,
      `ResolvedToolSet` to `ToolStep`, `TypeError` to `SkillError` where
      caught, the `<system-reminder>`-wrapped time context in tests.
- [ ] Verify `systemPrompt.context()` snapshot supersession and section
      admission on the new host; record any behavioral difference.
- [ ] Peer ranges, dev/CI host line and `host-floor` guard on both ends;
      D027 recorded first.
- Gate G5: quality, unit, packaged and real-host E2E suites green on
      `0.2.2-rc.5` and the newest verified `0.3.0-rc` release.

### WP6 — Release `0.4.0` (1–2 days plus soak; depends on WP3, WP4 and WP5)

- [ ] CHANGELOG entries under `[Unreleased]` landed with each `feat:`/`fix:`
      commit; independent written review of the candidate.
- [ ] Release preparation on a single identity branch per the Release SOP;
      `0.4.0-rc.1` under the `beta` dist-tag after the maintainer
      checkpoint; `latest` moves only with the stable promotion.
- [ ] Soak criteria (decided before publication): at least seven days and
      two coordinator sessions on the RC; the analyzer's post-switch
      uncached share below 10% of the pre-fix value on the maintainer's
      store; no open issue against the RC.
- Gate G6: criteria met; stable `0.4.0` follows the Release SOP.

## Sequencing

WP0 → WP1 → WP2 → WP3 → WP4 → WP6, with WP5 starting after WP1 and running
alongside WP2–WP4. Total estimate: 12–19 focused days. Indicative calendar
if work starts 2026-12-24: WP0 on day 1; WP1 by 12-26; WP2 by 12-29; WP5 by
12-31; WP3 by 2027-01-06; WP4 by 2027-01-12; `0.4.0-rc.1` around 2027-01-14
with the soak to about 2027-01-21. Dates are estimates; the gates, not the
calendar, decide progression. The stable `0.3.0` promotion is independent
and may land first.

Family sequencing is unchanged: DSH establishes the evidence, Pi verifies
its own seam with the same fixture, the SDK records D003 only on a
demonstrated shared need, and Codex keeps its receipt-bound preview.

## Risks

| Risk | Mitigation |
| --- | --- |
| Superseding snapshots grow history and keep old rule bodies model-visible | Measure growth per 1,000 steps; state semantic (not physical) retirement; compaction and D022 cases as the floor; host contract remains the exit |
| The system prompt section cannot change without a prefix break on `0.2.2-rc.5` | T2 is only an arm where section-level admission exists; T1 is the default; WP5 records the difference |
| Cross-session misbinding of a per-session contribution (the D018 incident) | Resolve through the assembly scope key as the layout section does; dual-session isolation is a WP3 gate |
| Fork subagents inherit snapshots; spawn subagents start empty | Test both backends; define the first-step contribution for each |
| Host `0.3.0-rc` API changes break the adapter | WP5 migrations with both-end CI before the window decision takes effect |
| Real provider savings differ from the loopback shape | Controlled provider run only with maintainer authorization; WP6 measures the maintainer's store |
| Scope creep into write admission | WP4 writes a separate proposal; admission is not shipped without its decision |

## Evidence log

- 2026-12-23: local usage analysis recorded above; plugin disabled in the
  maintainer's web profile; plan drafted.
- 2026-12-23: web profile upgraded from `0.2.4` to `0.3.0-rc.1` (`8fba326`)
  with the maintainer's approval; still disabled.
