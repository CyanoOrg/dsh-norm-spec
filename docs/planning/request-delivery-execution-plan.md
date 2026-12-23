# Request delivery execution plan — prefix-stable convention delivery

2026-12-23 · Execution plan · Decisions D024–D027 were recorded in
`docs/decisions.md` on 2026-12-23 after the maintainer's acceptance; the
SDK D003 below stays conditional and unrecorded.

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
`0.3.0-rc.5`, both above D021's ceiling; the host's peer evaluation
(`semver.satisfies` with `includePrerelease`) admits them, so the adapter
installs there unverified. The maintainer's web profile ran
`0.2.4` (before D022); the plugin was disabled there on 2026-12-23 and the
installed package was upgraded to `0.3.0-rc.1` (`8fba326`) the same day
with the maintainer's approval. It stays disabled until WP3 ships, because
the delivery code is unchanged in `0.3.0-rc.1`.

## Evidence from the local session store (2026-12-23)

Method. `scripts/analyze-session-usage.mjs` (this branch) reads one DSH v4
session log (`session.v4.jsonl.zstd`) and emits aggregates only: every
`user/message` sourced from `dsh-norm-spec`, the usage of every response
(`assistant/message.usage`: `inputTokens` is the uncached part of the input,
`cacheReadTokens`, when present, the cached part; a missing counter counts as
zero cached and is never dropped), the class of each interval between
consecutive responses (`normReplace`, another reminder replaced in place,
`compaction`, `resume` after `session/end-seed`, a real user message, else
`clean`), and a declaration-identity classification of each replacement
(convention path to exact rendered text, independent of which scope renders
a shared convention in full). No transcript content is retained.

Corpus: every v4 main session plus every subagent session of at least 200 KB
under the maintainer's DSH home — 3,986 sessions, 3,495 of them carrying
reminders (56 main, 3,439 subagent), 2026-08-24 to 2026-12-23, 196,373
responses, one deployment on two main GLM routes (glm-5.4 and glm-5.3); the
figures below are for those 3,495 sessions (the 491 sessions without
reminders add 19,684 responses and 0.10 B uncached tokens). The aggregate
files stay outside the repository; the committed analyzer and this corpus
definition reproduce them. The corpus is frozen at the 2026-12-24T00:06+08:00
file list recorded in the evidence log; the session store keeps growing.

| Measure | Value |
| --- | ---: |
| Uncached input, all responses | 3.61 B tokens |
| … in the response after a norm reminder replacement | 1.49 B (41.3%) |
| … after another plugin's in-place reminder replacement | 0.86 B (23.7%) |
| … after a session resume | 0.25 B (7.0%) |
| … in an unchanged step | 0.85 B over 168,804 steps (mean 5.0k) |
| Replacements with a following response | 14,899 |
| … target set changed, declarations identical | 9,514 (63.9%), 0.93 B |
| … order changed only | 2,345 (15.7%), 0.20 B |
| … a new target brought new declarations | 2,896 (19.4%), 0.33 B |
| … an existing declaration was edited | 138 (0.9%), 0.04 B |
| Replacements that changed no rule text | 11,859 (79.6%), 1.13 B (75.3%) |
| Mean uncached input per replacement | 100k |
| Consecutive reminder texts diverging within their first 1 kB | 14,634 of 14,899 |

The four replacement rows omit six replacements with a following response
(five format-only, one with the same declaration set); all rows count every
response, with a missing cache counter treated as zero cached.

Cost follows the slot's age, because a replacement keeps the position of
the first reminder until compaction prunes it. Slot age is the event distance
from the reminder's first position; a full miss is a following response with
more than 50k uncached tokens; the rows cover all 14,899 replacements:

| Slot age in events | Replacements | Mean uncached | Full misses |
| --- | ---: | ---: | ---: |
| < 100 | 5,647 | 26k | 8% |
| 100–1,000 | 6,272 | 80k | 67% |
| 1,000–5,000 | 2,686 | 271k | 67% |
| > 5,000 | 294 | 391k | 57% |

Examples: coordinator `c707e63f` (12-07 to 12-17, 69.1M uncached tokens)
spent 24.9M (36%) in the 99 responses after its replacements, 20.5M (30%)
after session resumes, 6.9M (10%) after the cyano-pipeline live board
replaced its own reminder in place, and 13.1M across its unchanged steps.
Subagent `9774da5b` spent 70.4M of 73.4M (96%) after its 273 replacements;
subagent `d54dcd82` 104.2M of 200.9M (52%) after 433. The live board is an
unrelated plugin using the same in-place replace idiom; across the corpus
that idiom costs 0.86 B tokens outside this adapter.

Mechanism, verified in the installed host `0.2.2-rc.5`: the replacement
plan is folded with `nodes.splice` at the slot and increments
`contentGeneration` (`dsh-session/src/surface.ts`); `deriveMessages()`
therefore changes from the slot onward, and the agent loop starts a new
request series when `requestSurfaceGeneration` differs from
`contentGeneration` (`dsh-agent-loop/src/agent.ts`). The provider prefix
cache is lost from the slot to the tail. Unchanged steps on the same routes
read the cached prefix, which is the control.

Limits. These are usage counters from one deployment, without billing or
provider cache-key visibility. Session resumes and the other plugin's
replacements are reported for honest attribution and are outside this plan.
The 2026-12-17 loopback fixtures establish message-shape causality, not
backend reuse. WP1 and WP6 repeat the measurement with test-owned fixtures
and, when the maintainer authorizes it, a controlled provider run.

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

## Decisions (recorded 2026-12-23 as D024–D027; SDK D003 conditional)

The records in `docs/decisions.md` are authoritative; the summaries below
are kept as the plan's working reference. The optional SDK D003 is recorded
only when WP2/WP3 demonstrate the shared need.

**D024 — Prefix-stable convention delivery through superseding tail
snapshots (amends D002, D008 and D022).**
The adapter stops replacing its reminder at an early slot when the content
changes. The volatile contribution — the current work targets with their
complete applicable declarations, or a distinguishable empty or unavailable
result — is registered as required runtime context through
`ctx.systemPrompt.context()` (or the equivalent snapshot-form user message),
so the host appends it as a superseding durable snapshot near the request
tail. The adapter re-emits it only when the declaration set or the target
set changes; the host re-sends the whole snapshot on any section change,
which WP3 measures. Static guidance stays in the adapter's system prompt
section. Withdrawal after an empty or failed collection is an explicit
snapshot, never silence. The durability intent of D002/D008 is kept; the
plugin-owned single message and the bounded-occupancy single slot are
superseded. Physical retirement of old rule bodies is not claimed while
snapshots remain in history; the plan reports the measured history growth
and keeps D022's regression cases as the retirement floor until a host
contract exists. T1 (complete snapshot per change) versus T2 (stable block
plus tail mapping) is settled by WP3's measurement; T2 applies only where
the host can append a changed system prompt without re-baselining node 0 —
route-dependent on `0.2.2-rc.5`, section-level admission on the `0.3.0-rc`
line.

**D025 — Deterministic target projection (amends D016).**
Targets are ordered by depth and then by path, independent of tool
completion order; the projection is recomputed per entering step and
emitted only when the declaration set or the target set changes; a
reordering alone never emits. Pending (discovered) and confirmed targets are
distinct states recorded by the adapter. The adapter owns the ordering
statement; the SDK records D003 first only if that prose cannot be
superseded adapter-side.

**D026 — Stale discovered targets are re-resolved before a batch fails
(amends D016 and D022).**
A discovered target that no longer exists is dropped from the hint set and
the batch is re-issued once; a confirmed target that fails keeps the
engine's whole-request failure and its diagnostic. No result is ever an
empty ruleset after an error. Upstream `collect/v2` is unchanged.

**D027 — DSH host compat window through the newest verified `0.3.0-rc`
release (amends D021).**
The window becomes `0.1.0-rc.6` through the newest `0.3.0-rc` release that
has passed G5; the move takes effect only when G5 passes, and D021 stands
until then. The peer range keeps its shape: under the host's peer evaluation
(`semver.satisfies` with `includePrerelease`) it already admits the
`0.3.0-rc` line, so the decision changes what is supported and verified,
not what installs — a host newer than the verified ceiling runs the adapter
unverified. The dev/CI host line and the `host-floor` guard cover both ends,
and the WP5 migrations are test-covered on both.

**SDK D003 (conditional, norm-adapter-sdk).** Record it only if WP2/WP3
need SDK changes: an adapter-defined scope order, or a split rendering
(stable declaration table plus ordered scope references, the proposal
already drafted on the SDK's lifecycle branch). Dependency order stays SDK
first, then the adapters' deliberate pin bumps.

## Work packages

### WP0 — Adoption (estimate: half a day)

- [x] Maintainer accepts, edits or rejects each draft decision above.
      (Accepted 2026-12-23.)
- [x] Record the accepted decisions in `docs/decisions.md` (append-only).
      (Recorded 2026-12-23 as D024–D027 in the order below.)
- [ ] Land order: `docs/consistency-audit`, then
      `docs/request-context-lifecycle`, then this plan; rebase, never merge
      `main` into a branch. Push and open the pull requests.
- [ ] After `docs/consistency-audit` lands, extend the README decision range
      to D027 in both languages (it is not touched here to avoid a rebase
      conflict with that branch's D001–D023 correction).
- [ ] Independent written review of this plan before human review.

### WP1 — Baseline and measurement (1–2 days; depends on WP0)

- [x] Upgrade the maintainer's web profile to `0.3.0-rc.1` (carries D022;
      delivery unchanged) and record the identity in the status document.
      (Done 2026-12-23 with the maintainer's approval: exact pin
      `0.3.0-rc.1` from `8fba326`, platform package `aarch64-apple-darwin`
      `0.3.0-rc.1`; the plugin remains deselected in the profile patch.)
- [x] Recreate the 2026-12-17 fixtures as test-owned scripts
      (`scripts/dsh-e2e-prefix.mjs`): synthetic workspace with root and
      sibling rules (the nested-override case arrives with WP3's arms);
      isolated headless profile; recording loopback provider on both
      routes; pinned host, adapter, model options and tool list; retained
      sanitized traces. (Done 2026-12-24.)
- [x] Add `scripts/analyze-session-usage.mjs`: read-only, aggregate-only,
      with the classification above documented in its header. (Done
      2026-12-23 on this branch; the table above is its output on the
      recorded corpus.)
- [x] Record the baseline on DSH `0.2.2-rc.5` in this plan's evidence log:
      common message prefix on a target-only switch, series headers, and
      the replacement counts per fixture arm. (Done 2026-12-24; see the
      evidence log.)
- Gate G1: the fixture reproduces the 2026-12-17 shape (switch arm loses
      the prefix, control arm keeps it), and the committed analyzer
      reproduces the table above within 1% on the frozen corpus (the file
      list and cut-off in the evidence log), not on the live store. (Met
      2026-12-24 on both routes; the table is the committed analyzer's own
      output on that corpus.)

### WP2 — Deterministic projection (1–2 days; depends on WP1)

- [x] Make `tools/result` completion order irrelevant and emit only on a
      declaration-set or target-set change: the slot is rewritten only when
      the order-insensitive projection identity changes (or the visible text
      is no longer what the adapter wrote). (Done 2026-12-24.)
- [ ] Order targets by depth then path. Deferred: the SDK header states
      "ordered most recent first", so the adapter still requests scopes in
      recency order; the canonical order lands with norm-adapter-sdk D003
      (header prose) and the deliberate pin bump.
- [x] Suppress the replacement effect of the shared-reference drift. (Done
      adapter-side: the identity ignores which scope renders a shared
      convention in full. Rendering itself still depends on scope order —
      `scope i/N`, the full/reference position and `Conventions from:` —
      until the canonical order lands with SDK D003.)
- [x] Tests: reordered equal scopes, parallel completions, unchanged steps,
      and the D022 reconciliation cases stay green. (Done: identity unit
      tests, a reorder lifecycle test through `tools/result`, the D022
      cases, and the fixture below.)
- Gate G2: in the recorded fixture, a reordered equal scope set adds no
      replacement event and no series header relative to the control, and the
      control itself replaces exactly twice; completion-order independence is
      a unit test with opposite read orders across two sessions. (Met
      2026-12-24 on both routes; see the evidence log.)

### WP3 — Prefix-stable delivery (3–5 days; depends on WP2)

- [x] Compare the arms on the WP1 fixture and record the evidence:
      S (shipped slot, control), T1 (complete superseding snapshot at the
      tail on every change), T2 (stable declaration block plus a tail
      mapping, where the host can change the block without a prefix break),
      R (a request-scoped contribution, evaluation only if the host offers
      one). (Done 2026-12-24 for S and T1 on both routes; see the evidence
      log. T2 was rejected by analysis rather than measurement: its stable
      block would still change on every declaration change and re-baseline
      the system prompt on new series, while T1 already keeps the prefix
      with bounded growth; WP5 re-evaluates it on the `0.3.0-rc` line with
      section-level admission. R stays with the candidate host contract.)
- [x] Implement the accepted arm (T1): the contribution is a required
      runtime-context section evaluated per session through the assembly
      scope; the adapter updates it at each entering pre-step and never
      writes a reminder slot; pre-D024 slots are retired once; empty and
      unavailable states are explicit. Existing session event types only
      (D003); the host owns the snapshot's source. (Done 2026-12-24;
      `delivery: "slot"` retains the previous mechanism for comparison.)
- [ ] Measure per arm: common prefix bytes, series headers, correct current
      rules, history growth per 1,000 steps, the uncached cost of each
      host-triggered re-emission, T2's route dependence (append versus
      node-0 re-baseline), retention of superseded text in compaction
      summaries, and the dual-session isolation case from the layout plan.
      (Partly done 2026-12-24: prefix, series headers, current rules, slot
      writes and snapshot growth per session for S and T1; compaction
      retention and per-1,000-step growth await WP4's lifecycle fixture.)
- [ ] Keep the [lifecycle regression](reminder-lifecycle-plan.md#request-level-acceptance)
      cases green; add the 2026-12-23 evidence to the cache study follow-up.
      The new contribution keeps the `DSH_NORM_SPEC_CONTEXT` marker, or the
      analyzer switches to source/section identification in the same pull
      request.
- Gate G3: on the target-only switch, the common message prefix is at
      least 99.5% of the previous request on both loopback routes, no
      series header is attributable to a target-only switch, the current
      rules are complete and correct, and D022's cases pass. Physical
      retirement is reported, not claimed. (Met 2026-12-24 for T1: the
      switch and the declaration-change arm keep 99.998% on both routes, no
      owned slot is written, series headers stay at one, and the D022
      cases pass on the retained `slot` delivery.)

### WP4 — Scope lifecycle (3–5 days; depends on WP3)

- [ ] Pending versus confirmed targets; completion of work in A retires
      A-only declarations from the active contribution when no remaining
      target depends on them; B's chain resolves when B starts. (Partly done
      2026-12-24: explicitly collected targets are confirmed and join the
      request set; completion retirement is proposed in
      [scope completion](scope-completion-proposal.md) — recency expiry for
      discovered hints with a measured threshold, confirmed targets exempt —
      and waits for a decision.)
- [x] Stale-hint re-resolution (D026) with the single-target failure
      diagnostic for confirmed targets. (Done 2026-12-24: the bridge reports
      `dsh-norm-spec/upstream/target-not-found` with the target path; the
      adapter drops an unconfirmed vanished hint and re-issues once; a
      confirmed target or a second vanish keeps the whole-request failure.)
- [x] Write the separate D006/D016 amendment proposal with its evidence
      ([first-write preparation](first-write-preparation-proposal.md),
      2026-12-24): `tools/pre-execute` deferral bound to the admitted
      contribution, reads never denied, D006 amended rather than bypassed.
      Not implemented; admission ships only if the maintainer decides it.
      The fixture's `growth` arm already records the timing gap.
- [ ] Denial fixture on the real host: a proposed first write to a fresh
      target is denied once, the next request carries its rules, the
      re-proposed write runs. Waits for the decision above.
- [ ] Close the five [handoff acceptance](reminder-lifecycle-plan.md#proposed-acceptance)
      items with request-level evidence.
- Gate G4: the five handoff items pass; a vanished discovered target no
      longer retires every scope; a failed confirmed target keeps the
      whole-request failure; layout freshness is verified independently.

### WP5 — Host window through the newest verified 0.3.0-rc release (2–3 days; depends on WP1, parallel with WP2–WP4)

- [x] Migrate the adapter-visible deltas found on `0.3.0-rc.5` (done
      2026-12-24): `Session` became an interface, so the host-compat probe
      resolves the class through the module namespace; the unit harnesses
      create sessions through `SessionData` and `Session.fromData` and mount
      the `sessionData` stand-in, `sessionProjections` and the native tool
      registry that 0.3.0's `systemPrompt` and `tools` require. The
      `ResolvedToolSet`/`ToolStep`, `SkillError` and time-context deltas
      from the record do not touch this adapter's sources.
- [x] Verify `systemPrompt.context()` snapshot supersession on the new host
      (done 2026-12-24: the fixture passes on `0.3.0-rc.5` on both routes;
      series headers drop from one to zero because 0.3.0 no longer starts a
      series for the first snapshot; snapshot counts and bytes equal the
      0.2.2-rc.5 run). Section-level admission is not exercised by the
      tail-snapshot arm.
- [x] Peer ranges unchanged (they already admit the rc line under the
      host's `includePrerelease` evaluation), dev/CI host line at
      `0.3.0-rc.5`, `host-floor` keeps rc.6 and a new `host-previous` job
      keeps `0.2.2-rc.5` verified; D027 was recorded on 2026-12-23.
- Gate G5: quality, unit, packaged and real-host E2E suites green on
      `0.2.2-rc.5` and the newest verified `0.3.0-rc` release. (Met
      2026-12-24 locally: 60 unit tests green on the rc.6 floor, the
      `0.2.2-rc.5` line and `0.3.0-rc.5`; the prefix fixture passes on
      `0.3.0-rc.5` for both deliveries and routes; hosted CI confirms on
      the pull request.)

### WP6 — Release `0.4.0` (1–2 days plus soak; depends on WP3, WP4 and WP5)

- [ ] CHANGELOG entries under `[Unreleased]` landed with each `feat:`/`fix:`
      commit; independent written review of the candidate.
- [x] Release preparation on a single identity branch per the Release SOP
      (`chore/promote-0.4.0-rc.1`, 2026-12-24: a first cut stacked on the
      feature pull requests #46–#50, carrying D024–D027 only — the WP4
      proposals are not implemented — and to be re-cut from `main` with the
      nine checks re-run once they land). Publication —
      `0.4.0-rc.1` under the `beta` dist-tag — waits for the maintainer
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
| Superseding snapshots grow history and keep old rule bodies model-visible, including inside compaction summaries | Measure growth per 1,000 steps; state semantic (not physical) retirement; test summaries explicitly; D022 cases and the host contract remain the floor and the exit |
| The host re-emits the whole snapshot on any section change, so each change carries its full size as uncached tail input | WP3 measures per-change cost for T1 and T2; D025 minimizes the number of changes |
| Optional runtime context can be suppressed by the host (`suppressRuntimeContext`) | Register the contribution with `required: true`; verify in WP3 |
| A changed system prompt re-baselines node 0 on some routes (`0.2.2-rc.5` `SystemPromptProjection`); in-history continuing series append instead | T2 is measured per route in WP3; T1 is the default; WP5 records the `0.3.0-rc` behavior |
| The contribution is host-owned runtime context, so D022's reconciliation can no longer find it by a plugin-owned source kind | Locate it through the context registry; keep D022's recovery cases as the gate |
| Cross-session misbinding of a per-session contribution (the D018 incident) | Resolve through the assembly scope key as the layout section does; dual-session isolation is a WP3 gate |
| Fork subagents inherit snapshots; spawn subagents start empty | Test both backends; define the first-step contribution for each |
| Host `0.3.0-rc` API changes break the adapter | WP5 migrations with both-end CI before the window decision takes effect |
| Window statements in `AGENTS.md`, the repository `.norm` and the README drift between D027's adoption and WP5's landing | WP5 updates them in the same pull request; until then they state D021's window, as D027 defers |
| Real provider savings differ from the loopback shape | Controlled provider run only with maintainer authorization; WP6 measures the maintainer's store |
| Scope creep into write admission | WP4 writes a separate proposal; admission is not shipped without its decision |

## Evidence log

- 2026-12-23: local usage analysis recorded above; plugin disabled in the
  maintainer's web profile; plan drafted.
- 2026-12-23: web profile upgraded from `0.2.4` to `0.3.0-rc.1` (`8fba326`)
  with the maintainer's approval; still disabled.
- 2026-12-23: the maintainer accepted all four draft decisions; D024–D027
  recorded.
- 2026-12-23: independent review found the first evidence tables computed
  over responses with a cache counter only (dropping 3,990 responses), a
  wrong claim that the host rejects installation above the window, and an
  understated amendment of D002. The committed analyzer recounts every
  response; the tables above and the records were corrected before any
  push.
- 2026-12-24: re-review PASS-with-findings; slot-age table regenerated over
  all 14,899 replacements, the corpus subset and cut-off stated, D024 and
  D027 wording aligned. Corpus file list: 3,986 v4 sessions, frozen at
  2026-12-24T00:06+08:00; aggregates kept under the maintainer's records
  directory, outside the repository.
- 2026-12-24: `scripts/dsh-e2e-prefix.mjs` on DSH `0.2.2-rc.5`, arm S (the
  `main` adapter source, bridge pinned to norm-spec `0.2.0-rc.1`). Native
  route (`dsh-llm-deepseek`, `/v1/messages`): control closing request
  48,964 / 51,464 bytes of common prefix (100.00%), switch 700 / 48,944
  (1.43%). pi-ai route (`dsh-llm-pi-ai`, `/chat/completions`): control
  51,615 / 54,080 (100.00%), switch 4,012 / 51,615 (7.78%; the short
  fixture keeps a few kB of fixed head before the slot). Each arm records
  two replacements and two series headers in the control and three and
  three in the switch; the switch's replacement lands in the request after
  the final read's tool result, which is the first-write timing gap in
  miniature. Traces are synthetic and stay under `.local-runtime/`.
- 2026-12-24 (D025 gate): with the projection-identity gate, the switch arm
  no longer replaces the reminder. Native route: control 48,964 / 51,464
  bytes, switch 48,943 / 48,944 (100.00%); pi-ai route: control 51,615 /
  54,080, switch 51,594 / 51,615 (100.00%); replacements 2 / 2 and series
  headers 2 / 2 in both arms. The earlier one-byte replacement at the third
  request was a shared-convention full/reference drift and is gone as well.
- 2026-12-24 (D024, T1 on DSH `0.2.2-rc.5`): with `tail-snapshot` delivery
  the closing request keeps 53,095 / 53,095 bytes (native) and 55,772 /
  55,772 (pi-ai) of the previous prefix in the switch arm and in a new
  `growth` arm that reads a directory with its own `.norm`; no owned slot is
  written in any arm and the series headers stay at one. History growth in
  the fixture: three runtime-context snapshots (6.3 kB) in the control, four
  (8.6–8.9 kB) in the switch and growth arms. The retained `slot` delivery
  breaks the growth arm at 691 / 48,944 bytes (native) and 4,026 / 51,617
  (pi-ai) with one extra replacement and series header, which is the
  pre-D024 behavior.
- 2026-12-24 (D027 on DSH `0.3.0-rc.5`): the fixture passes for both
  deliveries on both routes. `tail-snapshot` keeps 53,095 / 53,095 bytes
  (native) and 56,457 / 56,457 (pi-ai) through the switch and the growth
  arms, writes no owned slot, and records zero series headers (0.2.2-rc.5
  recorded one for the first snapshot); snapshots 3 / 3 / 4 as before. The
  retained `slot` delivery breaks the growth arm at 691 / 48,944 (native)
  and 4,233 / 52,277 (pi-ai). Unit suites: 60 / 60 on the rc.6 floor, on
  `0.2.2-rc.5` and on `0.3.0-rc.5` through local lanes mirroring the CI
  jobs.
