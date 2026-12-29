# Host adoption plan — verified window through the 0.4.0-rc line

Planning input recorded 2026-12-26 after the maintainer's host moved to DSH
`0.3.0-rc.4` (file `host-0.3.0-adoption-plan.md`, PR #54), and revised on
2026-12-29 when upstream published **no `0.3.0` stable** and moved npm
`latest` straight to `0.4.0-rc.1`. It adjusts
`request-delivery-execution-plan.md` (WP5/WP6, sequencing, risks) and the
ROADMAP's "Beyond" items; it does not reopen D024–D027. Two decision records
precede implementation: D028 (window and declaration) and, after its spike,
D029 (delivery channel). Dates are estimates; the gates decide progression.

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

### Baseline update (2026-12-29)

- npm dist-tags: `latest` = `next` = `0.4.0-rc.1` (published
  2026-12-26 16:31Z), `alpha` = `0.4.0-alpha.3` (15:54Z; alpha.2 07:37Z),
  `stage` = `0.0.0-stage.1`. **No `0.3.0` stable exists and none is
  announced**; the rc.1 release note says it aggregates the main
  user/developer changes since `v0.3.0-rc.5`. The 0.3 line ends at rc.5.
- The maintainer's host is unchanged (`0.3.0-rc.4`, Node 26.5.0), but the
  next upgrade path is directly onto the 0.4 rc line
  (`npm i -g @deepseek-ai/dsh` resolves `latest` = `0.4.0-rc.1`).
- Repository `main` = `6ce2728` (this plan merged as PR #54).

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
- E4 — Real-host E2E on the installed `0.3.0-rc.4` composition: scaffold
  `/tmp/dsh-e2e` at `installed: 0.3.0-rc.4` (Node 26.5.0 with an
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
    (C4 checks whether that differs from `0.2.2-rc.5`).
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

## Evidence update (2026-12-29)

- E7 — `0.4.0-rc.1` vs `0.4.0-alpha.1`: the nine consumed packages are
  byte-identical in `lib/`; the meta package moves cordis
  `~4.2.2-alpha.3` -> `~4.3.0` and keeps engines
  `^24.22.3 || >=26.13.1`. The alpha.2/alpha.3 break lists
  (`ctx.agents.create()`, `std:timer`, `session/searchStream`, PTC
  runtime modes, `scopeTarget`, auxiliary models, workspace v3, client
  UI items) have 0 hits in the adapter; alpha.3's LLM type-map move is
  type-level only and the adapter's message sources are cast-based
  (`pluginReminderSource` returns `never`; no `MessageSourceMap`
  declaration merge).
- E8 — `host-next` lane pinned at `0.4.0-rc.1` (cordis 4.3.0):
  typecheck zero errors, 60/60 unit tests pass.
- E9 — Real-host E2E on `0.4.0-rc.1` with the current declaration: the
  host skips the bundle — `dsh: skipping profile bundle "dsh-norm-spec":
  Plugin dsh-norm-spec@0.1.0-alpha.1 is incompatible with dsh 0.4.0-rc.1:
  requirements {...<0.3.0 peers>}` — so every suite fails with zero
  injection (63/63 requests carry no norm block, 0 owned writes, 0
  snapshots, 119 events/arm, only `[initial]` series headers). This is
  the admission gate working as documented (E2), now on the 0.4 rc line;
  not a delivery-mechanics change.
- E10 — Two admission surfaces: app-boot preflight checks profile bundle
  rows and profile/patch insert rows independently, each resolving the
  nearest `package.json` by walking up from the plugin path. For the
  E2E suites' probe rows (`<repo>/src/index.ts`) that is the **repo root
  `package.json`** (itself `dsh-norm-spec@0.4.0-rc.1` with the old
  peers): widening only the dev bundle manifest removes the bundle-skip
  line while the probe rows stay disabled. D028 must widen both the
  published/dev-bundle manifests and the repo root manifest.
- E11 — Diagnostic lane (`/tmp/dsh-norm-wide-lane`: byte-identical suite
  scripts, `src/`, `skills/`, node_modules symlinked, a widened
  `package.json` at the lane root — five dsh peers
  `>=0.1.0-rc.6 <0.5.0`; no repo change): on the real `0.4.0-rc.1` host
  the prefix fixture PASSES on both routes and both deliveries, stub and
  postedit PASS. Native numbers are byte-identical to the rc.4 run
  (tail-snapshot control/switch/growth kept 53,120/53,095/53,095 bytes,
  snapshots 3/3/4 at 6,258/6,252/8,902 B, events 123/123/124, slot
  growth break 691 B by design). OpenAI keeps the same structure, counts
  and snapshot bytes with a closing-bytes drift of about 0.6%
  (51969/51948/3904 slot; 56153/56128/56128 tail) — host request-skeleton
  drift, not delivery mechanics. Startup shows no skip/disable lines.
  Summary: `.local-runtime/e2e-prefix-0.4.0-rc1-wide/lead-summary.md`.

## Findings

- F1 — The window decision D027 reserved "before the next host line" is
  due, and its premise moved: there is no `0.3.0` stable to gate the
  upgrade — npm `latest` is already `0.4.0-rc.1`. The trigger event is
  the maintainer's host moving to a `0.4.0-rc+` build, which can happen
  any day. D027's own stance (admission is not support) and upstream's
  primary declaration (`engines.dsh`, alone decisive, peers ignored)
  shape the fix.
- F2 — Verification of a new rc or stable build can be mechanical: byte
  identity of the consumed packages to a verified build (rc.4==rc.5;
  rc.1==alpha.1) plus the lane and, where identity does not hold, the
  real-host suites. This turns a host-line move into a scripted check.
- F3 — Three behaviors remain unverified for this adapter: the conventions
  context after a compaction (the host documents a re-log "when it
  changed or compaction removed it"; no test), PTC sessions (the PTC root
  exposes one program entry; plugin tools are reachable only as nested
  `run_code` calls; G5 ran the native route), and section-level
  admission of the layout section (on 0.3.0+ a section change is appended
  as a `system/message` delta instead of re-rendering the head).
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
- F7 — `0.4.0` alphas will keep breaking; a pinned `host-next` lane is
  the early-warning radar for the `0.5.0` window decision. E8 shows the
  lane green on `0.4.0-rc.1` today.
- F8 — Three legacy real-host suites (`slot`, `rescope`,
  `reminder-lifecycle`; dated 2026-10-01 and 2026-11-27) still assume the
  pre-D024 single-slot default, and none of the five suites selects a
  delivery. They fail on every host since D024 and were last run before
  it (status table: all PASS on `0.2.2-rc.5`). Left as they are, the
  Release SOP's real-host step and P4 fail for the wrong reason.
- F9 — Upstream skipped the `0.3.0` stable promotion entirely: the plan's
  former trigger ("on the day `0.3.0` stable lands") is replaced by the
  host moving to the `0.4.0-rc` line, and the support statement must name
  the newest verified `0.4.0-rc` build, not a stable that never shipped.
- F10 — Admission has two surfaces (E10): bundle rows and patch rows.
  Widening only the published manifests would leave the dev-tree suites
  zero-injection while the installed bundle loads; the repo root
  manifest is part of the declaration change.

## Scope

In: D028 and the declaration migration (all admission surfaces); the
identity-verification script; the three gap verifications; the legacy-suite
alignment; the `host-next` lane; the `snapshotEvents` migration; the
`0.4.0-rc.1` re-cut with D028; the maintainer's operations checklist; the
D029 spike and decision.
Out: implementing a `section()` delivery before D029; real-provider
measurements (maintainer authorization); any publication action (Release
SOP checkpoints are human); changes to norm-spec, pi-norm-spec,
norm-adapter-sdk or codex-norm-spec (the host boundary never crosses the
bridge protocol); changes to the maintainer's profiles by automation.

## Decisions required (append-only; before implementation)

### D028 — Host window through the newest verified 0.4.0-rc, declared as `engines.dsh`

Proposed decision: the supported window becomes `0.1.0-rc.6` through the
newest verified `0.4.0-rc` release — first candidate `0.4.0-rc.1` — and
later `0.4.0` stable/patch builds that pass the verification rule below;
`0.5.0` and beyond are excluded until a future decision. Admission is
declared with `engines.dsh: ">=0.1.0-rc.6 <0.5.0"` (upstream's primary
declaration; once present it alone decides and the `@deepseek-ai/dsh-*`
peers are ignored for admission, staying as dependency metadata aligned to
the same window). The declaration lands on **every admission surface**:
the repo root `package.json`, `packages/root` and the four platform
packages (F10/E10).
Verification by identity, extended to the 0.4 line (E1/E7/E8/E11): a new
host build whose consumed packages are byte-identical to a verified build
is verified by recording the identity diff in this plan's evidence log;
any difference requires the lane and the real-host suites (G5) before the
support statement names it. Verified today: `0.3.0-rc.4`/`rc.5` (G5 on
rc.5 + identity), `0.4.0-rc.1` (identity to alpha.1 + lane E8 + widened
real-host E2E E11). Until a build is verified it runs the adapter
unverified, as D027 already states. The `compatibility.json` exemption
for `@cyanoorg/dsh-norm-spec` is retired at re-enable. The rc.6 floor and
the host-compat shim stand. Amends D027's ceiling clause; the dual-arm
peer rationale (host-sync plan H4) no longer governs admission.
Naming note: this repository's own release `0.4.0-rc.1` collides verbally
with the host build of the same version; documents and commits must say
"adapter `0.4.0-rc.1`" and "host `0.4.0-rc.1`" where confusion is
possible.

Alternative (two-step): publish the prepared `0.4.0-rc.1` unchanged
(`<0.3.0` peers), then a `0.4.0-rc.2` with the widened declaration. It
keeps every published range verified at publication time but ships a
release that cannot load on the host line npm `latest` already points at,
and the re-cut must follow quickly anyway. Recommendation: the single
re-cut with D028 included, because the behavior evidence on the 0.4 line
is already complete (E11) and the window statement lands verified.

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
- [x] A4 Real-host E2E on the installed rc.4 composition (E4).
- [x] A5 Operations checklist delivered to the maintainer (below).
- Gate GA: met 2026-12-26.

### WP-B — D028 and the declaration migration (1 day; decision first)

- [ ] B1 Record D028 after the maintainer's approval.
- [ ] B2 `engines.dsh` on every admission surface: the repo root
      `package.json` (E10's second surface), `packages/root` and the four
      platform packages.
- [ ] B3 Align `peerDependencies` to the same window on those manifests.
- [ ] B4 `scripts/check-host-identity.mjs <verified> <candidate>`: pack
      the consumed packages of both versions and report byte identity;
      reproduces E1/E7 and runs on every new host build.
- [ ] B5 A unit test that evaluates the manifests the way the host does
      (`semver.satisfies` with `includePrerelease`) against a fixture
      table — rc.6 admitted, `0.2.2-rc.5` admitted, `0.3.0-rc.4`
      admitted, `0.4.0-rc.1` admitted, `0.5.0-alpha.1` denied — so a
      later edit cannot silently widen or narrow the window.
- [ ] B6 Window statements in `AGENTS.md`, the repository `.norm` hard
      constraint, the README pair, `docs/ARCHITECTURE.md`,
      `docs/planning/status.md` and the CHANGELOG, in the same pull
      request; they name the newest verified host build (`0.4.0-rc.1`).
- Gate GB: the nine strict checks green; independent written review.

### WP-C — Verification gaps and suite alignment (2–3 days; depends on WP-A)

Primary line: host `0.4.0-rc.1` (the re-enable target), with
`0.3.0-rc.4`/`rc.5` and `0.2.2-rc.5` comparisons where the behavior can
differ.

- [ ] C0 Legacy suites: `slot`, `rescope` and `reminder-lifecycle`
      select `delivery: "slot"` explicitly (their contract is the single
      slot and D022 eviction); `stub` and `postedit` state the delivery
      they assert; all five green on `0.4.0-rc.1` and `0.2.2-rc.5`.
      First, because the rest of WP-C and the SOP's real-host step need a
      green baseline.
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
      section changes on `0.4.0-rc.1` (appended `system/message` delta)
      against `0.2.2-rc.5` (head re-render).
- [ ] C4 Post-edit feedback visibility: record `sawFeedback` on
      `0.4.0-rc.1` and `0.2.2-rc.5`; E4 showed it false on all four
      rc.4 requests while the session-log signal passed; if 0.4 differs
      from 0.2.2, open a defect against D006's next-request feedback and
      fix or decide it before the re-cut.
- Gate GC: C0, C1–C4 green or resolved on the primary line and
  `0.2.2-rc.5` where applicable; evidence recorded here.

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

### WP-E — `host-next` CI lane and the four-leg matrix (half day; any time after WP-B)

- [ ] E1 A `host-next` job installing the pinned `0.4.0-rc.1` peer pack
      (cordis 4.3.0), then typecheck and unit tests, modeled on
      `host-floor`. Green today (E8). It joins the workflow as an
      ordinary job; making it a required context is a separate governance
      edit (`main-quality`, 10 -> 11) and is not assumed here.
- [ ] E2 The dev line moves to host `0.4.0-rc.1` in the same pull
      request, and a `host-0.3` leg keeps `0.3.0-rc.5` verified (it
      covers the maintainer's rc.4 by identity, E1) while `host-floor`
      keeps rc.6 and `host-previous` keeps `0.2.2-rc.5` — four legs for
      a window that spans three host lines. Lane pins move by pull
      request when a new alpha lands; a red lane is the input to the
      `0.5.0` window decision, not a release blocker.
- Gate GE: all legs green on their pull request.

### WP-F — Deprecation migration (1 day; rides with WP-C or WP-D)

- [ ] F1 `snapshotEvents()` -> `readEvents()` in `src/host-compat.ts`
      with the rc.6/`0.2.2` fallback retained (or a projection state if
      the seam allows).
- [ ] F2 Typecheck and unit tests on the CI legs.
- Gate GF: green on all legs.

### WP-G — Release re-cut `0.4.0-rc.1` (1 day plus maintainer checkpoints; depends on WP-B and WP-C)

- [ ] G1 Re-cut from `main` once WP-B lands and WP-C has yielded its
      fixes (if any): D024–D027 plus D028; version sites unchanged (the
      tag does not exist). The adapter tag `v0.4.0-rc.1` is distinct from
      the host's `dsh-v0.4.0-rc.1`.
- [ ] G2 Independent written review; Release SOP steps 6–12 remain the
      maintainer's checkpoints.
- [ ] G3 When the maintainer's host moves to a new build (there is no
      `0.3.0` stable to wait for; the next move is a `0.4.0-rc+`
      build): run `check-host-identity` against the verified build,
      record it here, or run the lane plus real-host suites if the
      packages differ; update the README's newest-verified line through a
      docs pull request. `0.4.0-rc.1` is already verified (E7/E8/E11).
- [ ] G4 Post-publication operations (maintainer): upgrade the host to
      the 0.4 rc line (after checklist item 1), install the re-cut
      adapter in the web profile, enable the row, retire the exemption,
      run the live tool smoke; clean the headless profile.
- Gate GG: SOP gates; the soak criteria of the delivery plan's WP6.

### Operations checklist (maintainer-executed; automation changes no profile)

1. Node: move to >= 26.13.1 (brew stable 26.15.1) before or with the
   host upgrade; 26.5.0 runs but is outside the engines range.
2. Computer Use loads by default on macOS since the rc line; set
   `ui-cua.enabled: false` in the web profile if it is not wanted.
3. Retire `@cyanoorg/dsh-norm-spec@0.3.0-rc.1 -> 0.3.0-rc.4` once the
   re-enabled release declares the window (D028); an exemption is a risk
   acceptance, never a fix.
4. `~/.dsh/profiles/headless` declares `0.1.0-beta.2`: remove it or
   move it to the published line.
5. On the 0.4 host: custom profiles (acp, sdk, open-design) need an
   activatable `credentials` entry, and workspace storage v3 has no
   downgrade path.

## Sequencing

WP-A (12-26) -> D028 decision (12-30) -> WP-B + WP-E in one pull request
(12-31 to 01-02) -> WP-C (01-02 to 01-06) -> WP-G re-cut (01-07) ->
publication checkpoint -> WP-D (01-09 to 01-13) -> D029. WP-F rides with
WP-C or WP-D. The host-move check (G3) interrupts whatever is in
progress. The delivery plan's WP4 proposals keep their own decision track
and are not re-sequenced by this plan.

## Adjustments to request-delivery-execution-plan.md

- WP5: "Section-level admission is not exercised by the tail-snapshot arm"
  becomes WP-C3 here; the dev/CI host line rises to `0.4.0-rc.1` with a
  `host-0.3` leg keeping the 0.3 line verified (WP-E2).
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
| The host moves to the 0.4 rc line before D028 ships | Demonstrated (E9): the bundle is skipped, no crash. The adapter row is currently absent from the web composition, so nothing breaks operationally; the exemption is the documented stopgap and is retired by G4. Publish the re-cut promptly after D028. |
| A future `0.4.x` build changes a consumed package | The identity script runs on every new build; a difference is a lane + real-host run before the support statement names it |
| Only one admission surface is widened | B2 lists both (E10); B5's fixture table fails on a partial edit |
| PTC sessions cannot reach the norm tools or the model cannot discover them | C2 measures reachability and the prompt-size cost of `guidance`; the Skill text is adjusted under D009 |
| The conventions context vanishes after a compaction | C1 verifies the host's re-log; a failure moves the conventions to D029's `section()` path sooner |
| A `section()` migration would break the prefix on `0.2.2` hosts | The spike is host-line gated; D029 keeps tail snapshots on the older lines |
| OpenAI request-skeleton drift masks a delivery regression | E11 baselines the drift (~0.6% closing bytes, structure identical); C-arms compare structure and counts, not only bytes |
| Host `0.5.0` alphas break the adapter under the `<0.5.0` exclusion | Intended: denied until their own window decision; the `host-next` lane shows what breaks |
| The maintainer's host runs outside the Node engines | Checklist item 1; CI legs pin Node 24 and do not see this |
| Scope creep into the delivery migration before D029 | The spike branch is not merged; implementation waits for the decision |

## Evidence log

- 2026-12-26 — E1–E6 recorded above (lead session; lane transcript in
  `/tmp/dsh-next-lane.log`, lost on reboot; real-host reports, logs and
  the slot-delivery diagnostic copies in
  `.local-runtime/e2e-prefix-0.3.0-rc4/`; prefix report files are
  per-route and overwritten per delivery, so the slot copies are kept as
  `.slot.json`).
- 2026-12-29 — E7–E11 recorded above. Lane transcript
  `/tmp/dsh-rc1-lane.log` (lost on reboot); blocked-run artifacts in
  `.local-runtime/e2e-prefix-0.4.0-rc1/`; widened-run artifacts, the
  two-gate stderr captures and the three-way comparison in
  `.local-runtime/e2e-prefix-0.4.0-rc1-wide/lead-summary.md`. The
  diagnostic lane touched no tracked file, no profile, and restored the
  dev bundle manifest after the run.
