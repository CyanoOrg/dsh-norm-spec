# Host 0.3.0 adoption plan — verified window through stable, gap verification, delivery-channel evaluation

Planning input recorded 2026-12-26 after the maintainer's host moved to DSH
`0.3.0-rc.4`, the 2026-12-25 upstream research, and the live confirmation
below. It adjusts `request-delivery-execution-plan.md` (WP5/WP6, sequencing,
risks) and the ROADMAP's "Beyond" items; it does not reopen D024–D027. Two
decision records precede implementation: D028 (window and declaration) and,
after its spike, D029 (delivery channel). Dates are estimates; the gates
decide progression.

## Baseline (2026-12-26)

- npm `@deepseek-ai/dsh` dist-tags: `latest` = `0.3.0-rc.4`, `next` =
  `0.3.0-rc.5`, `alpha` = `0.4.0-alpha.1`; no `0.3.0` stable. Cadence:
  rc.1 12-12, rc.2 12-14, rc.3 12-16, rc.4 12-17, rc.5 12-23 (one pwsh
  polish item), `0.4.0-alpha.1` 12-23.
- The maintainer's host: global `@deepseek-ai/dsh@0.3.0-rc.4`
  (`dsh web --no-open`), Node `v26.5.0` — below the host's engines
  `^24.22.3 || >=26.13.1` (the CLI does not enforce it at runtime; npm
  only warns). Web profile bundles `dsh-base` + `dsh-web-app`.
- Adapter in the web profile: `@cyanoorg/dsh-norm-spec@0.3.0-rc.1` is
  declared in `package.json` but has no plugin row in the composition
  (all 240 rows enumerated with `plugin_manager list_plugins`); the
  maintainer removed it after the 2026-12-23 token analysis.
  `compatibility.json` carries `@cyanoorg/dsh-norm-spec@0.3.0-rc.1 ->
  ["0.3.0-rc.4"]` and `@cyanoorg/dsh-cyano-pipeline@0.4.0 ->
  ["0.3.0-rc.4"]`. `~/.dsh/profiles/headless` still declares
  `0.1.0-beta.2`.
- Repository: `main` = `3857f1f` with `0.4.0-rc.1` prepared and
  unpublished; D027's window is `0.1.0-rc.6` through the newest verified
  `0.3.0-rc` (`0.3.0-rc.5`).
- Upstream facts (record
  `~/Tuatara/_records/dsh-norm-study/2026-12-25/dsh-0.3.0-research.md`,
  notes `api-surface.md` and `upstream-changes.md`): the `0.3.0-rc`
  line is a release-line build — its rc.3/rc.4/rc.5 packages are identical
  — while main's later breaks (`agent/request-finish`, `AgentFactory.start`,
  the tool-registry selector, workflow/Ralph removal, `credentials`
  required at startup, workspace storage v3, boolean `ctx.on` prepend,
  `agentCarrier` removal) first ship in `0.4.0-alpha.1`. The rc line
  itself brings system-prompt section deltas with `replacement`/
  `retirement`, `dsh-latest-reminder` (a date/platform line; it touches
  no third-party event), timeline, auto-resume, optional SQLite
  persistence, Computer Use on by default on macOS, cordis `~4.2.1`, and
  the Node engines above.

## Evidence (2026-12-26)

- E1 — `0.3.0-rc.4` and `0.3.0-rc.5` are byte-identical in `lib/` for
  every package the adapter consumes — `dsh-agent`, `dsh-session`,
  `dsh-system-prompt`, `dsh-tools`, `dsh-llm`, `dsh-skill`,
  `dsh-session-store`, `dsh-session-data`, `dsh-session-projection` —
  and for the meta package's `lib/` (`diff -rq`, global rc.4 install
  against the rc.5 tarballs). The G5 evidence recorded on rc.5 (60 unit
  tests on the rc.6 floor, `0.2.2-rc.5` and `0.3.0-rc.5`; the prefix
  fixture on both routes and deliveries) therefore holds for rc.4 by
  identity.
- E2 — Admission on the live host: the installed `0.3.0-rc.1` manifest is
  admitted on `0.3.0-rc.4` under app-boot's evaluation
  (`semver.satisfies(runtime, range, { includePrerelease: true })` over
  every `@deepseek-ai/dsh-*` peer); the recorded exemption is redundant
  for this pair. The same `… <0.3.0` range denies `0.3.0` stable and
  every `0.4.x` (`0.3.0 < 0.3.0` is false), so the plugin row would be
  detached (`disabled: true`, module never imported) on the day stable
  lands.
- E3 — Live composition (`dsh-base` rows): `tool-registry-native`
  enabled, `tool-registry-ptc` disabled in base (PTC arrives through a
  preset), `compaction-basic` disabled in base (preset-level),
  `session-persistence-jsonl` and `session-query-sqlite` enabled — the
  event log stays JSONL v4; SQLite is the query index.
- E4 — Real-host E2E on the installed `0.3.0-rc.4` composition:
  scaffold `/tmp/dsh-e2e` at `installed: 0.3.0-rc.4` (Node 26.5.0 with an
  `EBADENGINE` warning; the host starts), release bridge
  `target/release/dsh-norm-bridge`, sealed norm-spec `0.2.0-rc.1` payload
  (conformance 82/82). Summary and logs in
  `.local-runtime/e2e-prefix-0.3.0-rc4/lead-summary.md` (gitignored).
  - Prefix fixture: PASS on both routes and both deliveries, numbers
    identical to the rc.5 run — the slot-arm reports are byte-identical
    JSON (host and session fields masked): control and switch keep
    99.998% on both routes, growth 1.41% (native) / 8.10% (openai),
    owned writes 3/3/4, series headers 2/2/3; tail-snapshot: control
    keeps 99.998%, owned writes 0/0/0, series headers 0/0/0, snapshots
    3/3/4 (6,258 / 6,252 / 8,902 bytes), switch+growth prefix 53,095
    (native) / 56,457 (openai) bytes, session events 123/123/124.
  - `dsh-e2e-stub` PASS (`<system-reminder>` injection observed).
    `dsh-e2e-postedit` PASS through the session-log signal; its
    next-request signal (`sawFeedback`) was false on all four requests
    (C5 checks whether that differs from `0.2.2-rc.5`).
  - `dsh-e2e-slot`, `dsh-e2e-rescope` and `dsh-e2e-reminder-lifecycle`
    FAIL as written and PASS on rc.4 with `delivery: "slot"` in
    diagnostic copies: the three pre-D024 suites assert single-slot
    eviction while the default is now tail-snapshot (F8). Host-independent
    cause; the same failures are expected on any host since D024.
- E5 — `host-next` lane: `main` `3857f1f` typechecks with zero errors
  and passes 60/60 unit tests against the `0.4.0-alpha.1` peer pack
  (cordis `4.2.2-alpha.3`, `--legacy-peer-deps` install over the
  checkout, Node 26.5.0).
- E6 — Adapter source against the upstream break lists: `agentCarrier`,
  boolean `ctx.on` prepend, `AgentRegistry.register()`,
  `agent/request-error`, `session/page`, the workspace service,
  `exec.parent`, `schemas()/definitions()/executable()/setExecutor()`
  — 0 hits in `src/`, `tests/`, `scripts/`. The pre-step listener is
  already the sanctioned waterfall (`{ prepend: true }` + `next()`);
  `agent/created` is the modern-host creation event (`src/host-compat.ts`).

## Findings

- F1 — The window decision D027 reserved "before `0.3.0` stable" is due:
  the rc line is in polish and the current declaration turns the plugin
  off on a stable host. D027's own stance (admission is not support) and
  upstream's primary declaration (`engines.dsh`, alone decisive, peers
  ignored) shape the fix.
- F2 — Verification of a new rc or stable build can be mechanical: byte
  identity of the consumed packages to a G5-verified build. E1 is the
  first instance; it turns "stable-landing day" into a scripted check
  instead of a full rerun.
- F3 — Three behaviors of the 0.3.0 line are unverified for this adapter:
  the conventions context after a compaction (the host documents a re-log
  "when it changed or compaction removed it"; no test), PTC sessions (the
  PTC root exposes one program entry; plugin tools are reachable only as
  nested `run_code` calls; G5 ran the native route), and section-level
  admission of the layout section (WP5 recorded it as not exercised; on
  0.3.0 a section change is appended as a `system/message` delta instead
  of re-rendering the head).
- F4 — Upstream now owns the pattern D024/D025 implement by hand: named
  sections with host-owned change detection, `replacement`/`retirement`
  notices, and head rebuild after compaction. Upstream classifies
  `section()` as instructions and `context()` as operational facts; the
  conventions ride `context()`. Whether to move is a design question with
  a host-line fallback (on `0.2.2` a section change re-renders the head
  and breaks the prefix), so it is spiked and decided (D029), not folded
  into `0.4.0`.
- F5 — `snapshotEvents()` is deprecated on every host line ("new calls
  are prohibited"; `readEvents()` exists from 0.3.0). The host-compat seam
  is the single call site; migration is small and rides the next touch.
- F6 — Operations: the host runs below its Node engines; Computer Use
  loads by default on macOS unless `ui-cua.enabled` is set; an exemption
  for our own plugin contradicts upstream's guidance ("correct the range
  rather than requesting a version exemption for a plugin you are
  writing"); the headless profile pins a 2026-10 build.
- F7 — `0.4.0-alpha.1` does not break the adapter today (E5), but its
  breaking list will move under alphas; a pinned `host-next` lane is the
  early-warning radar for the `0.4.0` window decision.
- F8 — Three legacy real-host suites (`slot`, `rescope`,
  `reminder-lifecycle`; dated 2026-10-01 and 2026-11-27) still assume the
  pre-D024 single-slot default, and none of the five suites selects a
  delivery. They fail on every host since D024 and were last run before
  it (status table: all PASS on `0.2.2-rc.5`). Left as they are, the
  Release SOP's real-host step and P4 fail for the wrong reason.

## Scope

In: D028 and the declaration migration; the identity-verification script;
the three gap verifications; the legacy-suite alignment; the `host-next`
lane; the `snapshotEvents` migration; the `0.4.0-rc.1` re-cut with D028;
the maintainer's operations checklist; the D029 spike and decision.
Out: implementing a `section()` delivery before D029; real-provider
measurements (maintainer authorization); any publication action (Release
SOP checkpoints are human); changes to norm-spec, pi-norm-spec,
norm-adapter-sdk or codex-norm-spec (the host boundary never crosses the
bridge protocol); changes to the maintainer's profiles by automation.

## Decisions required (append-only; before implementation)

### D028 — Host window through the 0.3.x line, declared as `engines.dsh`

Proposed decision: the supported window becomes `0.1.0-rc.6` through the
newest verified `0.3.x` release, including `0.3.0` stable and later
`0.3.x` patches, excluding `0.4.x`. Admission is declared with
`engines.dsh: ">=0.1.0-rc.6 <0.4.0"` (upstream's primary declaration;
the `@deepseek-ai/dsh-*` peers are ignored by admission once it is
present and are aligned to the same range as dependency metadata).
Verification by identity: a `0.3.x` build whose consumed packages (the
nine in E1 plus the meta package) are byte-identical to a build that
passed G5 is verified by recording the diff in this plan's evidence log;
any difference requires full G5 before the support statement names it.
Until that record exists a newer host runs the adapter unverified, as
D027 already states. The `compatibility.json` exemption for
`@cyanoorg/dsh-norm-spec` is retired at re-enable. The rc.6 floor and the
host-compat shim stand. Amends D027's ceiling clause; the dual-arm peer
rationale (host-sync plan H4) no longer governs admission.

Alternative (two-step): publish `0.4.0-rc.1` unchanged (`<0.3.0`), then
`0.4.0-rc.2` with the widened declaration once stable is verified. It
keeps every published range verified at publication time at the cost of a
second release and a plugin outage on stable hosts between the two.
Recommendation: the single re-cut, because stable is cut from the rc line
(E1) and the identity check closes the verification gap the day it lands.

### D029 — Conventions delivery channel on hosts that admit section deltas

Decided after WP-D: keep `context()` tail snapshots everywhere (status
quo, documented stable on all three lines), or deliver the conventions as
a `section()` on `0.3.0+` hosts (system role, host-owned change
detection, replacement and retirement notices, head rebuild after
compaction) while keeping tail snapshots on the rc.6/`0.2.2` lines.
Criteria: visibility after compaction, uncached bytes per change (switch
and growth arms), retirement semantics against D022, trimming effects on
rule text, fallback complexity against D025's gating. Target `0.5.0`.

## Work packages

### WP-A — Live-host confirmation and operations baseline (half day; 2026-12-26)

- [x] A1 Host, profile and admission facts (E2, E3; Baseline).
- [x] A2 rc.4/rc.5 byte identity (E1).
- [x] A3 `host-next` typecheck and unit run on `0.4.0-alpha.1` (E5).
- [ ] A4 Real-host E2E on the installed rc.4 composition (E4): the prefix
      fixture on both routes and deliveries, plus the suites the scaffold
      supports; numbers compared with the rc.5 run.
- [ ] A5 Operations checklist delivered to the maintainer (below).
- Gate GA: A4 green and recorded; A5 delivered.

### WP-B — D028 and the declaration migration (1 day; decision first)

- [ ] B1 Record D028 after the maintainer's approval.
- [ ] B2 `engines.dsh` in every published manifest that declares the
      peers (`packages/root` and the four platform packages).
- [ ] B3 Align `peerDependencies` to the same window.
- [ ] B4 `scripts/check-host-identity.mjs <verified> <candidate>`: pack
      the consumed packages of both versions and report byte identity;
      reproduces E1 and runs on every new `0.3.x` build.
- [ ] B5 A unit test that evaluates the manifests the way the host does
      (`semver.satisfies` with `includePrerelease`) against a fixture
      table — rc.6 admitted, `0.2.2-rc.5` admitted, `0.3.0-rc.4`
      admitted, `0.3.0` admitted, `0.4.0-alpha.1` denied — so a later
      edit cannot silently widen or narrow the window.
- [ ] B6 Window statements in `AGENTS.md`, the repository `.norm` hard
      constraint, the README pair, `docs/ARCHITECTURE.md`,
      `docs/planning/status.md` and the CHANGELOG, in the same pull
      request.
- Gate GB: the nine strict checks green; independent written review.

### WP-C — Verification gaps and suite alignment on the 0.3.0 line (2–3 days; depends on WP-A)

- [ ] C0 Legacy suites: `slot`, `rescope` and `reminder-lifecycle`
      select `delivery: "slot"` explicitly (their contract is the single
      slot and D022 eviction); `stub` and `postedit` state the delivery
      they assert; all five green on rc.4 and `0.2.2-rc.5`. First, because
      the rest of WP-C and the SOP's real-host step need a green baseline.
- [ ] C1 Compaction: a headless E2E profile with `dsh-compaction-basic`
      forced; assert the conventions snapshot is re-logged after a
      compaction, is present in the next request, and that D025's gating
      does not suppress it; record bytes.
- [ ] C2 PTC: a headless profile with the PTC root registry; assert
      `norm_scan`, `norm_collect` and `norm_validate` are bound inside
      `run_code` (`ctx.tools.getAll(agent)` frozen per step) while the
      model's top-level view is the program entry only; decide whether the
      definitions need `guidance` for discoverability and whether the
      Skill text names `run_code`; record the prompt-size delta.
- [ ] C3 Section admission: a "layout" arm in the prefix fixture (first
      touch of a new directory) measuring prefix retention when the layout
      section changes on `0.3.0` (appended `system/message` delta) against
      `0.2.2-rc.5` (head re-render).
- [ ] C4 Post-edit feedback visibility: record `sawFeedback` on
      `0.3.0-rc.4` and `0.2.2-rc.5`; if 0.3.0 differs (E4: false on all
      four requests), open a defect against D006's next-request feedback
      and fix or decide it before the re-cut.
- Gate GC: C0, C1–C4 green or resolved on rc.4 and `0.2.2-rc.5` where
  applicable; evidence recorded here.

### WP-D — Delivery-channel spike (3–4 days; depends on C1; D029 follows)

- [ ] D1 Spike branch (not merged): `delivery: "section"` on hosts that
      admit section deltas, `interpolate: false`, replacement and
      retirement notices derived from the D025 projection identity so a
      target reorder still sends nothing.
- [ ] D2 Measure with the prefix fixture (switch, growth) and the
      compaction arm: uncached bytes per change, placement, visibility
      after compaction.
- [ ] D3 Written comparison against the D029 criteria.
- [ ] D4 Record D029 or defer it with reasons.
- Gate GD: comparison written; decision recorded or deferred.

### WP-E — `host-next` CI lane (half day; any time after WP-B)

- [ ] E1 A `host-next` job installing the pinned `0.4.0-alpha.1` peer
      pack, then typecheck and unit tests, modeled on `host-floor`. Green
      today (E5). It joins the workflow as an ordinary job; making it a
      required context is a separate governance edit (`main-quality`,
      10 -> 11) and is not assumed here.
- [ ] E2 The pin moves by pull request when a new alpha lands; a red lane
      is the input to the `0.4.0` window decision, not a release blocker.
- Gate GE: lane green on its pull request.

### WP-F — Deprecation migration (1 day; rides with WP-C or WP-D)

- [ ] F1 `snapshotEvents()` -> `readEvents()` in `src/host-compat.ts`
      with the rc.6/`0.2.2` fallback retained (or a projection state if
      the seam allows).
- [ ] F2 Typecheck and unit tests on the three lines.
- Gate GF: green on all lines.

### WP-G — Release re-cut `0.4.0-rc.1` (1 day plus maintainer checkpoints; depends on WP-B and WP-C)

- [ ] G1 Re-cut from `main` once WP-B lands and WP-C has yielded its
      fixes (if any): D024–D027 plus D028; version sites unchanged (the
      tag does not exist).
- [ ] G2 Independent written review; Release SOP steps 6–12 remain the
      maintainer's checkpoints.
- [ ] G3 On the day `0.3.0` stable lands: run `check-host-identity`
      against the verified rc; record it here, or run full G5 if the
      packages differ; update the README's newest-verified line through a
      docs pull request.
- [ ] G4 Post-publication operations (maintainer): install in the web
      profile, enable the row, retire the exemption, run the live tool
      smoke; clean the headless profile.
- Gate GG: SOP gates; the soak criteria of the delivery plan's WP6.

### Operations checklist (maintainer-executed; automation changes no profile)

1. Node: move to >= 26.13.1 (brew stable 26.15.1) before or with the
   stable host; 26.5.0 runs but is outside the engines range.
2. Computer Use loads by default on macOS since the rc line; set
   `ui-cua.enabled: false` in the web profile if it is not wanted.
3. Retire `@cyanoorg/dsh-norm-spec@0.3.0-rc.1 -> 0.3.0-rc.4` once the
   re-enabled release declares the window (D028); an exemption is a risk
   acceptance, never a fix.
4. `~/.dsh/profiles/headless` declares `0.1.0-beta.2`: remove it or
   move it to the published line.
5. Before any `0.4.0` host: custom profiles (acp, sdk, open-design) need
   an activatable `credentials` entry, and workspace storage v3 has no
   downgrade path.

## Sequencing

WP-A (12-26) -> D028 (12-27) -> WP-B + WP-E in one pull request (12-28)
-> WP-C (12-29 to 12-31) -> WP-G re-cut (01-02) -> publication checkpoint
-> WP-D (01-04 to 01-08) -> D029. WP-F rides with WP-C or WP-D. The
stable-landing check (G3) interrupts whatever is in progress. The
delivery plan's WP4 proposals keep their own decision track and are not
re-sequenced by this plan.

## Adjustments to request-delivery-execution-plan.md

- WP5: "Section-level admission is not exercised by the tail-snapshot arm"
  becomes WP-C3 here; the dev/CI line stays `0.3.0-rc.5`, which E1 shows
  is the rc.4 the maintainer runs.
- The status table's "Real-host E2E (dev)" row (all five suites PASS on
  `0.2.2-rc.5`) predates D024; WP-C0 restores a true baseline.
- WP6: the `0.4.0-rc.1` re-cut includes D028; the soak criteria and the
  human publication checkpoints are unchanged.
- Sequencing: the calendar in that plan is superseded by this plan's.
- Risks: the rows below are added to that plan's table.
- ROADMAP "Beyond": "evaluate a supported replayable request-context
  contribution with DSH" is now concrete as the D029 spike, because
  upstream shipped the mechanism (`section()` deltas).

## Risks

| Risk | Mitigation |
| --- | --- |
| `0.3.0` stable lands before D028 ships | The current `<0.3.0` range denies the plugin on stable hosts; the exemption is the documented stopgap and is retired by G4. Publish the re-cut promptly after D028. |
| Stable is not the rc line | G3's identity check; any difference runs full G5 before the support statement names stable |
| A later `0.3.x` patch changes a consumed package | The identity script runs on every new build; a difference is a G5 rerun, not a guess |
| PTC sessions cannot reach the norm tools or the model cannot discover them | C2 measures reachability and the prompt-size cost of `guidance`; the Skill text is adjusted under D009 |
| The conventions context vanishes after a compaction | C1 verifies the host's re-log; a failure moves the conventions to D029's `section()` path sooner |
| The pre-release real-host run fails on stale suite assumptions | C0 pins the slot delivery in the single-slot suites before anything else in WP-C |
| Post-edit feedback no longer reaches the next request on 0.3.0 | C4 compares both lines; a difference becomes a D006 defect decided before the re-cut |
| A `section()` migration would break the prefix on `0.2.2` hosts | The spike is host-line gated; D029 keeps tail snapshots on the older lines |
| `0.4.0` alphas break the adapter under the `<0.4.0` exclusion | Intended: `0.4.x` is denied until its own window decision; the `host-next` lane shows what breaks |
| The maintainer's host runs outside the Node engines | Checklist item 1; CI lanes pin Node 24 and do not see this |
| Scope creep into the delivery migration before D029 | The spike branch is not merged; implementation waits for the decision |

## Evidence log

- 2026-12-26 — E1, E2, E3, E5, E6 recorded above (lead session; lane
  transcript in `/tmp/dsh-next-lane.log`, lost on reboot).
- 2026-12-26 — E4 recorded above (real-host run on the rc.4 scaffold;
  reports, logs and the slot-delivery diagnostic copies in
  `.local-runtime/e2e-prefix-0.3.0-rc4/`; prefix report files are
  per-route and overwritten per delivery, so the slot copies are kept as
  `.slot.json`).
