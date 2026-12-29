# Development Status

## Resume here

- 2026-12-29 — upstream published no `0.3.0` stable and moved npm
  `latest` to `0.4.0-rc.1`; the host-upgrade trigger moves with it. The
  adapter is type- and unit-clean on host `0.4.0-rc.1` (cordis 4.3.0;
  60/60 unit tests), and with a widened window the real-host prefix
  fixture matches the rc.4 run byte-for-byte on the native route (openai
  drifts ~0.6% in request-skeleton bytes only). Admission has two
  surfaces (bundle rows and patch rows; the repo root manifest is itself
  a surface), so D028 widens all of them and names the newest verified
  host build `0.4.0-rc.1`. The
  [host adoption plan](host-0.3.0-adoption-plan.md) is revised
  accordingly; D028 awaits the maintainer's decision.
- 2026-12-26 — the maintainer's host runs DSH `0.3.0-rc.4`. rc.4 and rc.5
  are byte-identical on every consumed package, the prefix fixture passes
  on the rc.4 composition with the rc.5 numbers, `main` typechecks and
  passes 60/60 unit tests against `0.4.0-alpha.1`, and the three pre-D024
  single-slot suites fail until they select `delivery: "slot"`. The
  [host 0.3.0 adoption plan](host-0.3.0-adoption-plan.md) sequences D028
  (window through `0.3.x` declared as `engines.dsh`), the gap
  verifications, the `host-next` lane and the `0.4.0-rc.1` re-cut; D028
  awaits the maintainer's decision. Publication of `0.4.0-rc.1` remains
  the maintainer's checkpoint.
- `0.4.0-rc.1` is prepared on `chore/promote-0.4.0-rc.1` (2026-12-24) as a
  first cut stacked on #46 (D025), #47 (D024), #48 (D026), #49 (D027) and #50
  (WP4 proposals): it must not be fast-forwarded to `main` or retargeted to
  `main` before those land; afterwards it is re-cut from `main` and the nine
  strict checks re-run on the new head. Versions bumped across the eight sites,
  `[Unreleased]` promoted, local gates green. The SOP's publication steps
  (PR to `main`, signed tag, candidates, `npm publish --tag beta`, P4, GitHub
  Pre-release) are the maintainer's checkpoints and have not run. `0.3.0-rc.1`
  remains the published release candidate; `0.2.5` the stable line.
- Stage: **0.3.0-rc.1 shipped** (2026-12-05) under the `beta` dist-tag.
  Full arc: WS3 PR #38 ff-merged `68f045d` (independent review
  PASS-with-findings, incorporated); promotion PR #39 ff-merged `8fba326`;
  signed `v0.3.0-rc.1` (GitHub-verified); tag-bound candidates run
  [47342798513](https://github.com/CyanoOrg/dsh-norm-spec/actions/runs/47342798513)
  verified by `check-candidate-set.mjs` (five packages at `8fba326`; root
  `release.json` + scoped patch; platform `runtime.json` with the norm-spec
  `0.2.0-rc.1` payload at `173bc75`); human `npm publish --tag beta` of all
  five packages (four platforms first, root last) with the local `~/.npmrc`
  token; registry bytes match the tag archives for all five (bytes, sha256
  against `inventory.json`, sha512 against the registry integrity); `beta` →
  `0.3.0-rc.1`, `latest` stays `0.2.5`; P4 PASS from a fresh isolated pnpm
  profile (reminder injection, layout marker, own root description; zero
  bridge or payload overrides); GitHub Pre-release marked prerelease.
  `0.2.5` remains the stable line; stable `0.3.0` follows the RC soak. This
  publication is the downstream pre-release norm-spec's stable `v0.2.0`
  criterion asks for.
  [GitHub Pre-release](https://github.com/CyanoOrg/dsh-norm-spec/releases/tag/v0.3.0-rc.1)
- The 2026-12-23 read-only analysis of the local DSH session store (3,986
  v4 sessions, 196,373 responses, one deployment on two GLM routes;
  `scripts/analyze-session-usage.mjs`) attributes 1.49B of 3.61B uncached
  input tokens to the response after a reminder replacement; 79.6% of the
  14,899 replacements changed no rule text, only the target set or its
  order. The maintainer disabled `0.2.4` in the web profile
  pending this work. The execution plan sequences deterministic projection,
  prefix-stable tail delivery, scope lifecycle, the host window and the
  `0.4.0` release under decisions D024–D027 (recorded 2026-12-23).
  [Request delivery execution plan](request-delivery-execution-plan.md)
- The 2026-12-09 handoff probe used the published `0.3.0-rc.1` on DSH
  `0.2.2-rc.5`. Explicit collection delivered B's rules before its first
  write. A remained active in the automatic reminder. Removing A later
  retired the entire automatic reminder and reported collection failure,
  while B's earlier explicit collection stayed in the request.
  [Evidence and open work](reminder-lifecycle-plan.md#working-scope-handoff-follow-up)

- The 2026-12-17 isolated host experiments confirmed the target-only
  prefix break in our published adapter on DSH `0.2.2-rc.5`, and public
  pre-execute deferral, append-only runtime snapshots and frozen requests
  on DSH `0.3.0-rc.3`. The host seam probes used synthetic markers. The
  proposed replayable request-context contribution requires upstream
  support or a supported equivalent. On 2026-12-23 npm `latest` is
  `0.3.0-rc.4`, `next` is `0.3.0-rc.5`; both were verification targets
  outside D021's supported window at that inventory (D027, recorded the
  same day, moves the window to the newest verified `0.3.0-rc` release;
  `0.3.0-rc.5` was verified on 2026-12-24). The D006 admission posture and D003
  session constraint continue to govern shipping behavior.
  [Request-scoped convention context plan](request-context-projection-plan.md)

- Ops: `scripts/dsh-e2e-scaffold.sh` rebuilds the `/tmp` real-host E2E
  scaffold (host package, headless profile bundles with the rebuilt
  `~/dsh-dev/plugin`, `pnpm-workspace.yaml` `allowBuilds` placeholders set
  false, sample project with `ROOT-ONLY-MARKER`); /tmp is lost on reboot and
  `dsh-e2e-postedit` overwrites the sample `.norm` that P4 asserts, so run
  it before the suites and again before P4.
- WS3 implemented on branch `feat/ws3-collect-v2` (2026-12-03; D023 recorded
  before implementation; independent review PASS-with-findings, all findings
  incorporated). `promptContextMulti` keeps its bridge contract and result
  but issues one `norm collect` `collect/v2` call per step (`--batch` for a
  single target), parsed through the SDK's strict mirror and projected by
  `from_batch`; a bridge unit test locks the projection byte-identical to
  the former `collect/v1` fan-out merge for targets distinct after upstream
  normalization (repeats now collapse into one scope, norm-spec D020 —
  TS never compared scope count to the request). The upstream pin moved to
  `v0.2.0-rc.1` (`173bc75…`; the four Pre-release archives verified against
  their sidecars; the handshake captured from the archive binary and equal to
  the released `norm compatibility`), `productCompat` to `=0.2.0-rc.1`, and
  the SDK to `=0.2.0`; CI's payload download, the fake bridge, the Skill's
  upstream links, the protocol example, and `RuntimeIdentity` (now
  advertising `collect/v2`) follow the pin. The README pair carries no pin or
  fan-out mention and is unchanged. Branch gates: cargo fmt/clippy/test/doc
  (21 tests, the pin and handshake assertions extended in place), TS
  typecheck + 40 tests, `build-local-runtime.sh` restaged the
  `0.2.0-rc.1` payload from the compiled pin and `upstream-verify` passed
  (handshake with `conformanceSuites` through the SDK mirror, 82-case
  conformance), a direct bridge probe (two scopes in request order with the
  shared root marker; the single-target `--batch` path; the whole-request
  `norm/path/not-found` failure), and all five real-host E2E suites PASS on
  DSH `0.2.2-rc.5` (rescope, slot, stub, postedit, reminder-lifecycle; the
  /tmp scaffold was rebuilt: `@deepseek-ai/dsh@0.2.2-rc.5`, the
  `~/dsh-dev/plugin` bundle rebuilt with `build-plugin-lib.sh` and linked
  into the headless profile bundles). The rc.6 host-floor pack re-verified
  locally (typecheck, 40/40) and the dev line restored. Next: the PR; 0.3.0
  ships through a promotion PR (RELEASE-SOP). (Completed 2026-12-05: PR #38
  ff-merged as `68f045d`, promotion PR #39 as `8fba326`, and `0.3.0-rc.1`
  published under the `beta` dist-tag — see the 0.3.0-rc.1 stage above.)
- Open items refreshed (2026-11-30). norm-spec stable `v0.1.0` shipped
  2026-11-27 without `collect/v2` (that is its post-stable backlog,
  norm-spec D020), so WS3 stays gated. Closed since the 2026-09-05
  list: CI hygiene (`upload-artifact@v7` and the tag-triggered
  candidates workflow are live on `main`) and SDK convergence
  (0.2.3, D020). Still open: WS3, the D015 measurement review, the
  upstream host watch, and the `dsh-e2e-p4.mjs` `allowBuilds`
  self-heal noted above. (WS3 closed 2026-12-03, D023 — open item 1
  below.)

- Stage: **0.2.4 shipped** (2026-11-25). Full arc: host-sync PR #31
  (D021) ff-merged as `84fcc13` after 11/11 checks; promotion PR #32
  ff-merged as `768384b` (eight-site bump + locks, CHANGELOG 0.2.4,
  the staging smoke's pnpm production-shaped consumer — plain-npm
  strict resolution is out of contract for rc ceilings under D021);
  independent review PASS-with-findings on both PRs, findings
  incorporated; signed tag `v0.2.4` cut locally (same key as v0.2.3)
  and pushed; tag-bound candidates run `45621540366` green, five
  tarballs verified (sha256 x5, `release.json`, scoped loader-entry);
  human publish of all five packages without `--tag` — registry
  `latest` -> 0.2.4 verified; P4 registry E2E PASS (reminder
  injection + layout marker + own-root description, zero env
  overrides); GitHub Release `v0.2.4` attached as Latest; web profile
  refreshed 0.2.3 -> 0.2.4 (applies on the next host restart).
  P4 ops notes (the /tmp wipe took the original E2E scaffold; the
  rebuilt recipe): pnpm 11 exits 1 on unapproved dependency build
  scripts and appends `allowBuilds` placeholders to the workspace
  yaml — set them `false` (the E2E profile runs none of them); the
  scaffold yaml must keep the DEFAULT isolated linker (the probe
  reads `node_modules/.pnpm`), and the sample project's `.norm`
  description must be `ROOT-ONLY-MARKER`. Follow-up candidate: teach
  dsh-e2e-p4.mjs to self-heal the `allowBuilds` placeholders.

- D022 reminder retirement and restoration merged in PR #34 on
  2026-11-27 at `595cdbc`. The decision is `dd5edfb` and the
  implementation is `3a1244e`. The request probe reproduced old
  rule text after empty collection and a parse error on 0.2.4. The
  candidate passes the probe on DSH `0.1.0-rc.6` and `0.2.2-rc.5`.
  Independent review found a cancellation race, now covered by a
  regression test. Native compaction passed at both host endpoints,
  and a fresh `0.2.2-rc.5` headless process resumed the same persisted
  session with one rule copy. The remaining request-level fixtures
  passed on `0.2.2-rc.5`, including write timing, scope eviction,
  bridge startup failure and recovery, validation, and layout timing.
  The 11 hosted checks and maintainer approval are recorded on PR #34.
  [Reminder lifecycle plan](reminder-lifecycle-plan.md)

- 0.2.4 promotion in flight (2026-11-25, branch `chore/promote-0.2.4`).
  Payload: the eight-site bump via `promote-version.sh 0.2.3 0.2.4`
  (workspace, root + five package manifests incl. the root's platform
  cross-references, the intra-workspace engine pin) plus both locks,
  CHANGELOG [Unreleased] -> [0.2.4] - 2026-11-25, AGENTS current-state,
  ROADMAP shipped-in-0.2.4 entry, README pair status blocks, and this
  record. Next: gates + staging smoke, PR, then the SOP arc (tag
  `v0.2.4`, candidates, human publish, P4, GitHub Release, web-profile
  refresh). (Completed 2026-11-25: promotion PR #32 ff-merged as
  `768384b` and `v0.2.4` published — see the 0.2.4 shipped stage
  above.)

- Host sync to DSH 0.2.2-rc.5 **merged** (2026-11-25, PR #31 ff-merged
  as `84fcc13` after all eleven checks green; independent review
  PASS-with-findings, all incorporated). Delivered: D021 (window
  ceiling 0.2.0-rc.2 -> 0.2.2-rc.5, floor/dual-arm range/shim
  unchanged), dev line at 0.2.2-rc.5 (cordis 4.1.0 toolchain,
  `dsh-invariants` dropped), Node 24 CI, `@types/node` 24.19.2,
  test-only adaptation (widened `modelSelection` helper + probed
  executor in dual-scope), docs window batch, CHANGELOG [Unreleased].
  Gates on the branch: dual-line typecheck + 37/37, cordis-smoke,
  cargo fmt/clippy/test/doc, four E2E suites PASS on the real
  0.2.2-rc.5 host (postedit proves tools/post-execute there), rc.6
  floor locally re-verified twice (before and after the @types lift).
  Ops knowledge recorded below: the E2E restage recipe
  (home-layer norm row).

- Workflow hardening in flight (2026-10-29, branch
  `chore/workflow-hardening`; plan reviewed PASS over two rounds by an
  independent subagent — v1 FAIL 3 major / 5 minor / 5 editorial, all
  incorporated into v2). Converts the 0.2.2/0.2.3 arc's friction into
  norms and scripts: CHANGELOG [Unreleased] discipline + independent
  review gate + decision-numbering conventions; .norm gains a Workflow
  rules section (linear history, per-PR changelog entry, review pass);
  promote-version.sh guards all EIGHT bump sites incl. the intra-workspace
  engine pin (missed 8dfe0f0/0.2.2/0.2.3; the stale pin is repaired in
  this PR); dsh-e2e-p4.mjs replaces the improvised P4 (live PASS on
  0.2.3 incl. --layout-probe); check-candidate-set.mjs accepts flat,
  nested, and mixed layouts; build-local-runtime.sh refreshes the staged
  E2E bridge (npm-suffix mapping); ci.yml gains a pull_request-only
  linear-history guard (head-sha checkout, merge-base). AGENTS
  current-state refreshed to 0.2.3; CHANGELOG 0.1.0-alpha.1 heading
  restored; RELEASE-SOP gains the eighth bump site, scripted P4,
  --notes-file rule, AGENTS refresh step, and the pnpm
  minimumReleaseAgeExclude quirk. Next: PR, maintainer merge, owner
  optionally adds linear-history to the main-quality required checks.
  (Merged: `2ff811e`…`62fb251` are on `main`, committed 2026-10-29;
  the optional `linear-history` required-check addition is not
  recorded.)

- 0.2.3 promotion in flight (2026-10-29, branch
  `chore/promote-0.2.3`). PR #28 merged to main (linear rebase after
  the main-integrity ruleset rejected a merge-commit conflict
  resolution — lesson recorded in AGENTS: rebase main into branches,
  never merge). Payload: the WS-D closing SDK swap (D020, subagent
  review PASS; engine shell over `norm-adapter-engine` =0.1.0,
  byte-stable goldens). This branch: seven-manifest bump + both locks,
  CHANGELOG 0.2.3, ROADMAP SDK bullet marked shipped, RELEASE-SOP
  tarball-CDN quirk, AGENTS linear-history note. Next: gates + staging
  smoke, PR, then the SOP arc (tag `v0.2.3`, candidates, human
  publish, P4, GitHub Release, web-profile refresh). (Completed
  2026-10-29: promotion commit `2f6aaf7` on `main` and tag `v0.2.3`;
  shipped per the ROADMAP 0.2.3 entry.)

- WS-D closing swap ready to merge (2026-10-29, branch
  `refactor/adopt-adapter-sdk`, D020 recorded before implementation):
  `dsh-norm-engine` becomes the adapter-local shell over the family SDK
  `norm-adapter-engine` =0.1.0 (extracted from our 0.2.1; engine
  byte-identical since — `git diff v0.2.1..main -- crates/` empty).
  Subagent review PASS (0 major; the D020 golden-provenance minor fixed);
  merge resolved the status/Cargo.lock overlap against the 0.2.2
  promotion; ships as 0.2.3.

- 0.2.2 promotion merged and tagged (2026-10-29): PR #27 ff-merged to
  main (`ef6b695`) — PR #26 payload (D018 per-session layout index +
  D019 bridge idle recycling) plus the seven-manifest version bump, both
  locks, CHANGELOG/ROADMAP/status records; branch gates + staging smoke
  green, CI 10/10; signed tag `v0.2.2` cut per SOP. Next per SOP:
  candidates run bound to the tag, human publish, P4, GitHub Release,
  web-profile refresh.

- 0.2.2 arc opened (2026-10-29, branch `fix/layout-session-isolation`):
  the layout-index cross-session misbinding incident (verified live —
  three independent specimens incl. a review-session) drove a
  three-round adversarial review of the fix proposal (reviewer + refiner
  subagents, PASS; `docs/planning/layout-session-isolation-plan.md`).
  D018 (per-session layout via the assembly scope key, Amends D015's
  global-registration clause) and D019 (bridge idle-TTL recycling +
  native-tool leases + post-execute lazy restart) recorded before
  implementation per update order; ARCHITECTURE Process model carries
  the lifecycle clause. Implementation + tests (dual-scope, bridge-idle,
  rescope layout assertion) landed and verified: typecheck 0 errors and
  37/37 tests on BOTH host lines (dev 0.2.0-rc.2 and the rc.6 floor pack),
  cargo fmt/clippy/test green, and all four real-host E2E suites PASS on
  0.2.0-rc.2 — rescope now also asserts the session's OWN root description
  in the layout block (D018). Next: PR, then the 0.2.2 promotion arc.

- Stage: **0.2.1 shipped** (2026-10-01). Arc: PR #22 (D017 window, H9
  injection fix, E2E on the real 0.2.0-rc.2 host), #23 (host-floor CI
  job, docs window batch, promotion), #24 (bridge intra-workspace dep
  missed by 8dfe0f0's add list); main-quality raised to 10 required
  checks including host-floor (D012 governance, applied by owner over
  API/UI); signed tag `v0.2.1` @ `9dac5ca`; candidates run 36866723569
  verified (five tarballs, inventory-bound, scoped loader entry);
  human publish of all five packages (`latest` -> 0.2.1, `beta`
  unchanged); P4 registry verification green — fresh DSH_HOME, exact
  0.2.1 from the registry, zero env overrides, injection observed in
  the model request; GitHub Release attached to the tag. Web profile
  refreshed beta.2 -> 0.2.1 (H8 closed; compatibility.json records the
  new pair on the next session boot — running sessions keep the old
  in-process copy).
- Stage: **0.2.1 promotion in flight** (2026-10-01, branch
  `chore/promote-0.2.1`). Contents: host-floor CI job (rc.6 pack with
  `--legacy-peer-deps`, locally proven — node_modules flipped to rc.6,
  typecheck 0 errors, 33/33 unit tests), the docs window batch
  (README x2 same-commit, AGENTS, ARCHITECTURE, ROADMAP, CHANGELOG),
  and the version bump to 0.2.1 across all seven manifests plus both
  locks. Verified on the branch (2026-10-01): npm 33/33; cargo
  fmt+clippy+test green; staging smoke PASS on the bumped 0.2.1 set;
  host-floor proven locally (node_modules flipped to rc.6, typecheck 0
  errors, 33/33); four-suite E2E PASS on the 0.2.1 stage (stub / slot
  / postedit / rescope); P4-pre packaged smoke PASS — fresh DSH_HOME,
  staged 0.2.1 tarballs, no env overrides, injection reached the model
  request on the 0.2.0-rc.2 host. Next: promotion PR, then the SOP arc
  (signed tag `v0.2.1`, candidates, human publish, P4, GitHub Release).
  (Superseded 2026-10-01 by the 0.2.1 shipped stage above.)

- WS-HS2/HS3 implemented on `chore/host-sync-0.2.0-rc.2` (2026-10-01):
  dev line lifted to 0.2.0-rc.2 with dual-arm window peers; H9 closed by
  the D017 host-compat seam (`src/host-compat.ts`: cross-line event
  reads, message sources, replace coordinates, creation event) plus
  outermost pre-step registration — deeper findings: inner
  (non-prepended) listeners' message additions are silently dropped on
  0.2.0, and the renderer envelope is DSH_NORM_SPEC_CONTEXT_MULTI_V1
  (the legacy-string assertions were false-negatives). Verified on the
  real 0.2.0-rc.2 host: stub / slot / postedit / rescope all PASS;
  typecheck 0 errors, npm 33/33, cargo fmt+clippy+test green.
  build-plugin-lib.sh repaired (repo-root resolution, TS5097
  carve-out, node_modules link). Remaining for the 0.2.1 arc: CI
  host-floor job, README/AGENTS/ARCHITECTURE/ROADMAP pass, staging
  smoke + registry E2E, promotion.

- Baseline + D017 recorded (2026-10-01): the host-sync plan goes to
  main through PR #21 (9-check governance; direct main pushes are
  rule-rejected). `chore/host-sync-0.2.0-rc.2` opens with D017 —
  window rc.6 through 0.2.0-rc.2, dual-arm peer range, H9 runtime
  shim — plus the root `.norm` window constraint, and captures the
  three in-flight E2E adaptations as the harness baseline. WS-HS2
  implementation (version lift, stage regen, typecheck sweep, H9 fix)
  starts next on the same branch. Stale local soak branch pruned.
- Host sync plan rev.2 (2026-10-01): `docs/planning/host-sync-plan.md`
  re-targets the never-executed rev.1 (0.1.5-rc.3) to the new npm
  `latest` 0.2.0-rc.2. Surface parity re-verified at the
  `dsh-v0.2.0-rc.2` tag; live evidence: the profile's beta.2-era plugin
  still operates on the 0.2.0-rc.2 host. Peer range becomes dual-arm
  `>=0.1.0-rc.6 <0.3.0 || >=0.2.0-rc.1 <0.3.0` (dsh 0.2.0's plugin
  compatibility manager makes ranges user-visible); E2E harness needs
  the 0.2.0 LLM SSE protocol rewrite (in-flight scripts to adopt); local
  stage build and web-profile plugin install are stale and get refreshed.
  Workstreams HS1–HS5 end in a 0.2.1 five-package lockstep release; D017
  (D004 pin-clause revision) still precedes implementation.
- Same-day verified deep-dive (2026-10-01): the three in-flight E2E
  adaptations (Hermes leftovers) were run against a regenerated stage
  and the real 0.2.0-rc.2 host — postedit PASS, slot FAIL for the right
  reason, stub false-passes — exposing H9: the D008 single-slot injection
  is silently dead on 0.2.0 hosts (rc.6 `session.events` is gone;
  `findConventionSlot` throws and the catch swallows it). Tools, Skill,
  layout index, and post-edit feedback all still work. The fix (plus the
  shim-vs-floor decision) joins WS-HS2; `dsh-e2e-slot` becomes the
  regression gate. Upstream norm-spec needs no sync changes (scan/v1
  root semantics verified correct; assessment recorded in the plan).
- Stage: **0.1.0 stable shipped** (2026-08-18). Full arc: promotion
  PR #9 (CI 9/9, staging smoke re-run green) -> ff merge `276f0e7` ->
  signed tag `v0.1.0` -> candidates run bound to the tag revision ->
  human publish of the five @cyanoorg packages without `--tag` ->
  `latest` landed on 0.1.0 across all five (verified via registry
  `npm view`), `beta` stays at 0.1.0-beta.2 -> P4 registry E2E green
  against the published 0.1.0 (fresh DSH_HOME, registry install, no
  env overrides, injection observed in the model-visible request).
  This wrap-up branch carries the public README pass.
- Repository governance unified with the family (2026-08-18, D012):
  four active layered rulesets all `bypass_mode: none`;
  `main-quality` raised from three to nine strict required checks
  (cross-platform x4 + both candidate jobs now merge-blocking); wikis
  off; head branches never auto-deleted; `cyano-bot` back to Write
  via `norm-automation` (admin removed, verified by readback and a
  real push).
- Post-0.1.0 runtime review (2026-09-03) produced
  `docs/planning/target-context-plan.md`: a verified tracking defect
  (active target stays at the session root; DSH file tools take
  `file_path`, the adapter reads `path`), the injection-timing host
  boundary, and the approved dual-track direction for multi-directory
  scoping (adapter-side bounded multi-target now; batch collect proposed
  upstream in norm-spec `docs/planning/batch-collect-proposal.md`).
  Implementation workstreams start there; decision records precede each.
  The same-day timing discussion added: the static convention layout is
  enumerable via upstream `norm scan`, so the first-touch gap is closed
  educationally — a layout index injected through a `dsh-system-prompt`
  section (D-D), a repaired `norm_scan` backed by a new bridge `scan`
  method (F5/WS1.5; the tool currently fakes scan with collect and cannot
  see subdirectory conventions), and deny-until-informed recorded as
  viable but rejected with measurement-gated reopen conditions. Watch
  item 3 additionally covers the rc.7+ pre-execute context seam
  (target-context plan D-C).
- WS1/WS1.5 implemented on branch `fix/target-context` (2026-09-03,
  D013/D014): `file_path` tracking + directory normalization with unit
  tests and the `dsh-e2e-rescope.mjs` step-level E2E (re-scoping PASS
  against real rc.6); bridge `scan` method + repaired `norm_scan` verified
  against the sealed rc.1 payload live (65 directories, coverage intact).
- WS5/WS4 implemented on the same branch (2026-09-03, D015): bridge
  `layoutIndex` method (engine projection, live-verified against the
  sealed payload), the `dsh-norm-spec:layout-index` system-prompt section
  (order 150, digest-refreshed after `.norm` edits), Skill
  collect-before-work guidance, and first-touch debug measurement.
  E2E extended: the convention map appears in the system prompt from the
  step after the first fetch.
- WS2 implemented on the same branch (2026-09-03, D016): bridge
  `promptContextMulti` (strict target-set validation, serial fan-out,
  one token across spawns) + engine `prompt-context-multi/v1` merged
  projection (request-order scopes, most-specific-first within a scope,
  full content once with shared markers, 256 KiB fail-not-truncate) +
  adapter bounded recency set (max 4). Live-verified against the sealed
  payload on a 3-scope demo tree; rescope E2E extended and PASS through
  the real rc.6 agent loop. Gates green: fmt/clippy/test (29) +
  typecheck/test (33). Target-context plan workstreams complete; branch
  `fix/target-context` ready for review/PR.
- Stage: **0.2.0 shipped** (2026-09-03). Arc: promotion PR #16 (9/9
  checks green) -> release-manager ff merge `190c69d` -> signed tag
  `v0.2.0` -> candidates run 33747948121 bound to the tag revision ->
  human publish of the five @cyanoorg packages without `--tag` ->
  `latest` = 0.2.0 on all five (registry `npm view`) -> P4 registry E2E
  green against the published 0.2.0 (fresh DSH_HOME, registry install,
  no env overrides: single-slot reminder, docs re-scope, layout index in
  the system prompt, zero modifications). GitHub Release notes attached
  to the tag. Carried items: intra-workspace bridge dependency raised to
  `0.2.0` (stale `0.1.0-alpha.1` caret surfaced by the promotion);
  `productCompat` intentionally stays `=0.1.0-rc.1` until WS3 (moved by
  D023; see open item 1).
- Known open items, in order. Items 3 and 4 were approved soak-window
  parallel work (2026-09-05): norm-spec's stable-promotion soak window
  (opened with the pi-norm-spec `v0.1.0-beta.1` publication) gates
  upstream norm-spec changes only, not downstream integration.
  Refreshed 2026-12-23: items 1, 3, and 4 are closed; 2 and 5 remain.
  1. WS3 migration trigger (closed 2026-12-03, D023): norm-spec shipped
     `collect/v2` as `0.2.0-rc.1`; the merge moved upstream, one `collect/v2`
     call is consumed per step, and the `productCompat` pin moved to
     `=0.2.0-rc.1` (plan WS3).
  2. D015 measurement review: after a period of normal use, read the
     first-touch debug logs (read- vs write-first, declaresNorm,
     norm_collect usage) and decide whether the rejected
     deny-until-informed strict mode has a case (plan WS4; reopen
     conditions in the strategy resolution).
  3. CI hygiene (closed; verified on `main` 2026-11-30): replace
     `upload-artifact@v5` (forced to Node 24 by the runner; deprecation
     warning in the release candidates run) and add
     `on.push.tags: ['v*']` + `workflow_dispatch` to
     `package-candidates.yml` — the 0.2.0 candidates run bound to the
     tag revision only because the ff merge made the main-push run
     land on the release commit. Both are live
     (`upload-artifact@v7`, tag and dispatch triggers).
  4. Host Adapter SDK convergence with pi-norm-spec (closed: shipped as
     the family SDK `norm-adapter-engine` =0.1.0 in 0.2.3, D020).
  5. Upstream watch: DSH host line drift (window 0.1.0-rc.6 through the
     newest verified 0.3.0-rc release — D017, D021, then D027; the rc.6
     floor and the previous 0.2.2-rc.5 ceiling stay CI-verified, and a newer
     0.3.0-rc moves the ceiling only after it passes those lanes); revisit
     D-C if a newer host ships a pre-execute context seam.
- Hard constraints active: never write custom session event types (D003);
  no `PATH` fallback for the bridge (packaged resolution is live since
  D011; env override remains for development); enforcement subset empty
  (D006).

## Verification snapshot (2026-12-05, 0.3.0-rc.1)

| Gate | Result |
|---|---|
| WS3 and promotion | 11/11 checks and maintainer approval on each of [PR #38](https://github.com/CyanoOrg/dsh-norm-spec/pull/38) and [PR #39](https://github.com/CyanoOrg/dsh-norm-spec/pull/39); independent review PASS-with-findings, all incorporated. |
| Rust / TypeScript | fmt, strict clippy, test (21), doc green; typecheck + 40 tests; rc.6 host-floor pack re-verified locally. |
| Real-host E2E (dev) | rescope, slot, stub, postedit, reminder-lifecycle PASS on DSH `0.2.2-rc.5` against the staged `0.2.0-rc.1` payload. |
| Signed tag and candidate artifacts | GitHub verified `v0.3.0-rc.1` at `8fba326`; tag run 47342798513; `check-candidate-set.mjs` → 5 packages @ 0.3.0-rc.1, revision `8fba326`. |
| Public npm artifacts | All five `0.3.0-rc.1` packages resolve from the registry; downloaded bytes match the tag archives (sha256 vs `inventory.json`, sha512 vs registry integrity). `beta` → 0.3.0-rc.1; `latest` stays 0.2.5. |
| P4 registry E2E | PASS on DSH `0.2.2-rc.5` in a fresh isolated pnpm profile with no bridge or payload overrides: reminder injection, layout marker, own root description. |
| GitHub Release | [v0.3.0-rc.1](https://github.com/CyanoOrg/dsh-norm-spec/releases/tag/v0.3.0-rc.1) published as a Pre-release (`notes-file`). |

## Verification snapshot (2026-11-27, 0.2.5)

| Gate | Result |
|---|---|
| Correction and promotion | 11/11 checks and maintainer approval on each of [PR #34](https://github.com/CyanoOrg/dsh-norm-spec/pull/34) and [PR #35](https://github.com/CyanoOrg/dsh-norm-spec/pull/35). |
| Signed tag and candidate artifacts | GitHub verified `v0.2.5` at `005afa38`. All five archives passed checksum and inventory verification from [tag run 45935505297](https://github.com/CyanoOrg/dsh-norm-spec/actions/runs/45935505297). |
| Public npm artifacts | All five `latest` tags resolve to 0.2.5. Registry SHA-512 integrity and downloaded bytes match the exact tag archives for all five packages. |
| P4 registry E2E | PASS on DSH `0.2.2-rc.5` in a fresh isolated pnpm profile with no bridge or payload overrides. The provider request carried the reminder. The packaged bridge returned the layout marker and sample root description. |
| D022 registry regression | PASS on the same npm installation. Across five model requests, rule counts were `1, 0, 1, 0, 1`. Only the failure request reported unavailability. |
| GitHub Release | [v0.2.5](https://github.com/CyanoOrg/dsh-norm-spec/releases/tag/v0.2.5) published and marked Latest. |

## Verification snapshot (2026-11-25, 0.2.4)

| Gate | Command | Result |
|---|---|---|
| TypeScript | `npm test` (typecheck + unit) | green, 37/37 |
| Rust | `cargo fmt --check` / `clippy -D warnings` / `test` / `doc` | green |
| Staging smoke | `scripts/check-staging-smoke.ts` (isolated pnpm consumer) | PASS on the bumped 0.2.4 set |
| CI (PR #31, #32) | 11 checks each | 11/11 green on both |
| Signed tag | `v0.2.4` on `768384b` | cut and pushed (signature verified) |
| Candidates | tag-bound run `45621540366` | 5 tarballs + inventory; sha256 x5 OK; `release.json` + scoped loader-entry |
| Publish | five packages, no `--tag` | done (human); registry `latest` -> 0.2.4 |
| P4 registry E2E | `node scripts/dsh-e2e-p4.mjs 0.2.4 --layout-probe` | PASS — reminder injection, layout marker, own root; zero modifications |
| GitHub Release | `v0.2.4` notes (`--notes-file`) | attached; marked Latest |
| Web profile | `~/.dsh/profiles/web` | refreshed 0.2.3 -> 0.2.4 (live on next host restart) |

## Verification snapshot (2026-09-03, 0.2.0)

| Gate | Command | Result |
|---|---|---|
| Rust format | `cargo fmt --check` | green |
| Rust lint | `cargo clippy --workspace --all-targets --all-features -- -D warnings` | green |
| Rust tests | `cargo test --workspace --all-features` | 29 passed |
| `.norm` | `norm validate .norm --strict` | OK, 0 errors (untouched by the arc) |
| TS typecheck | `npm run typecheck` | green |
| TS tests | `npm test` (typecheck + tests incl. staging regression guards) | 33 passed |
| Staging smoke | `scripts/check-staging-smoke.ts` on the bumped versions (isolated consumer) | green |
| CI (PR #15, #16) | cross-platform x4, candidates, quality gates | 9/9 green on both |
| 0.2.0 promotion | all local gates + staging smoke re-run | green (2026-09-03) |
| E2E (`dsh-e2e-rescope.mjs`) | real rc.6 agent loop: re-scope, single slot, layout index | PASS |
| Live payload smokes | scan / layoutIndex / promptContextMulti against the sealed rc.1 payload | green |
| Candidates (release run) | sha256 x5 sidecar + inventory cross-check, scoped loader-entry name | green, revision `190c69d`, run 33747948121 |
| Publish | five packages, no `--tag` | done; `latest` -> 0.2.0 on all five |
| P4 registry E2E | install 0.2.0 -> plugin boot -> single-slot reminder + re-scope + layout index | green, zero modifications |

## Verification snapshot (2026-08-18, 0.1.0)

| Gate | Command | Result |
|---|---|---|
| Rust format | `cargo fmt --check` | green |
| Rust lint | `cargo clippy --workspace --all-targets --all-features -- -D warnings` | green |
| Rust tests | `cargo test --workspace --all-features` | 16 passed |
| `.norm` | `norm validate .norm --strict` | OK, 0 errors |
| TS typecheck | `npm run typecheck` | green |
| TS tests | `npm test` (typecheck + tests incl. staging regression guards) | green |
| Staging smoke | `scripts/check-staging-smoke.ts` (isolated consumer) | green |
| CI (PR #9) | cross-platform x4, candidates, quality gates | 9/9 green |
| 0.1.0 promotion | all local gates + staging smoke re-run | green (2026-08-18) |
| Candidates (tag run) | sha256 x5 sidecar + inventory cross-check, scoped loader-entry name | green, revision `276f0e7` |
| Publish | five packages, no `--tag` | done; `latest` -> 0.1.0 on all five |
| P4 registry E2E | install 0.1.0 -> plugin boot -> injection -> session done | green, zero modifications |

## Decision index

- D001 — fork bridge; D002 — DSH durable injection idiom; D003 — no custom
  session events; D004 — rc.6 pin + local dev, publication deferred; D005 —
  independent 0.1.0-alpha.1 line; D006 — empty enforcement; D007 — ambient
  bridge for agent-less tool calls; D008 — durable injection stays,
  single-slot replacement implemented 2026-08-15 (`1d08f67`), step-level
  E2E verified, shipped since 0.1.0-beta.1; D009 —
  one dsh-specific Skill registered at runtime from the plugin package;
  D010 — public GitHub repository with layered main governance; D011 —
  five-package @cyanoorg distribution under release-manager authority. See
  `docs/decisions.md`.
