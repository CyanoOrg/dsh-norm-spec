# Changelog

All notable changes are documented here under `[Unreleased]` until release
preparation.

## [Unreleased]

## [0.4.0-rc.1] - 2026-12-24

### Changed

- Supported DSH host window through the newest verified `0.3.0-rc` release
  (D027; `0.3.0-rc.5` verified 2026-12-24 locally on macOS with the CI
  package sets; hosted CI confirms on the pull request). The dev and CI
  line moves to `0.3.0-rc.5` with cordis 4.2.1; the
  rc.6 floor stays verified by `host-floor` and the previous `0.2.2-rc.5`
  ceiling by a new `host-previous` job. Adapter-visible deltas: `Session` is
  an interface on 0.3.0 (the host-compat probe resolves the class through
  the module namespace), and unit harnesses create sessions through
  `SessionData`/`Session.fromData` and mount the `sessionData` stand-in,
  `sessionProjections` and the native tool registry that 0.3.0's
  `systemPrompt` and `tools` depend on. Peer ranges are unchanged: the host's
  `includePrerelease` evaluation already admitted the rc line.
- A discovery hint that no longer exists is dropped and the batch re-issued
  once before any failure is reported (D026). The bridge reports an upstream
  missing target as `dsh-norm-spec/upstream/target-not-found` with the target
  path; the adapter narrows its request only for a hint that is neither the
  root nor explicitly collected, and keeps the whole-request failure for a
  confirmed target or a second vanish. A target collected through
  `norm_collect` becomes confirmed and joins the bounded request set.
- Convention delivery defaults to a superseding tail snapshot (D024). The
  adapter publishes the current projection as a required runtime-context
  contribution; the host appends it as a durable snapshot near the request
  tail and re-emits it only when the order-insensitive projection changes
  (D025), so neither a target reorder nor a shared-reference drift re-emits
  it and a declaration change no longer replaces an early reminder or breaks
  the cached prefix. The contribution is served literally (no prompt-variable
  interpolation) and, on the rc.6 floor, `{{…}}` groups in rule text are
  neutralized because that host interpolates contexts unconditionally. An
  empty collection clears the context explicitly and an unavailable bridge
  publishes an explicit notice; reminders left by earlier versions are retired
  once. Superseded rule bodies stay in history until compaction (semantic
  supersession, not physical retirement). `delivery: "slot"` keeps the
  pre-D024 single-slot delivery for comparison and rollback.
- Convention reminders are replaced only when the projection identity — the
  target set, the convention paths per target and the declaration content —
  changes, or when the visible reminder is no longer the text the adapter
  last wrote (D025). A target reorder alone, for example from parallel tool
  completion order or a shared convention moving between full and reference
  rendering, keeps the visible reminder, so it no longer starts a new request
  series or breaks the cached prefix; the kept reminder's scope order is the
  one at its last emission. Scopes are still requested most recent first; the
  canonical depth-then-path order waits for the family SDK header decision
  (norm-adapter-sdk D003).

## [0.3.0-rc.1] - 2026-12-04

### Changed

- Multi-target convention context is one upstream process call per step
  (D023): `promptContextMulti` runs `norm collect` under
  `norm-spec/collect/v2` and projects the batch through the family SDK's
  `from_batch`; the rendered reminder is byte-identical to the former
  per-target fan-out for targets that are distinct after upstream
  normalization, and targets that normalize to the same directory now
  collapse into one scope (norm-spec D020). Single-target paths stay on
  `collect/v1`.
- The sealed upstream payload moves to norm-spec `v0.2.0-rc.1`
  (`productCompat` `=0.2.0-rc.1`) and the family SDK to `norm-adapter-engine`
  `=0.2.0` (D020's deliberate-bump rule: the `0.1.0` compatibility mirror
  rejected the `conformanceSuites` handshake field). The archive inventory is
  unchanged, so sealing and the contract lock are unchanged.

## [0.2.5] - 2026-11-27

### Fixed

- Reconcile the convention reminder with the current session surface
  (D022). Empty collection and collection failures retire old rule text.
  Failures retain a visible error code, and an unchanged reminder is
  restored when its visible slot disappears.

## [0.2.4] - 2026-11-25

### Fixed

- DSH host compatibility window extended through `0.2.2-rc.5` (D021,
  amends D017's ceiling): the dev/CI line and verified window move from
  `0.2.0-rc.2` to the installed `0.2.2-rc.5` host; the rc.6 floor stays
  CI-verified and the dual-arm peer range is unchanged (the host's
  `includePrerelease` peer evaluation — the check `dsh plugin add`
  runs — admits the line; plain-npm resolution would not). The one adapter-visible API delta — the required
  `modelSelection` field on `agent/pre-step` payloads (step-admitted
  conditional tools) — is absorbed in test fixtures; the adapter never
  reads it. `@deepseek-ai/dsh-invariants` leaves devDependencies
  (upstream removed the package after 0.2.0-rc.2), the cordis dev
  toolchain moves to 4.1.0/1.1.0, and CI runs Node 24.

## [0.2.3] - 2026-10-29

### Changed

- Engine-side merge/projection is now owned by the family SDK
  `norm-adapter-engine` (exact pin `=0.1.0`, D020; extracted from this
  repository's 0.2.1 by norm-adapter-sdk D001). `dsh-norm-engine` becomes
  the adapter-local shell supplying the compile-time `DSH_IDENTITY` and
  re-exporting the SDK surface under unchanged names; the upstream pin,
  runtime identity, and bridge protocol stay adapter-local. Wire output
  is byte-stable (SDK cross-identity golden fixtures). Closes the WS-D
  family convergence plan's final item.

## [0.2.2] - 2026-10-29

### Fixed

- Per-session layout index (D018): the system-prompt layout map was
  global plugin state, so on multi-session hosts every session showed
  the most recently refreshed project's map — sessions in one workspace
  were handed another workspace's directory map (the cross-session
  misbinding incident). The layout snapshot now lives on per-session
  state keyed by the assembly-scope object: each session renders its own
  map, a session with no scope renders none, and agent re-keying marks
  the snapshot stale instead of leaking a previous agent's layout.
- Bridge idle recycling (D019): the bridge process stayed resident for
  the host's lifetime once started. It now reaps after an idle TTL
  (default 600000 ms, configurable via `bridgeIdleTtlMs`; 0 disables),
  with leases protecting in-flight native-tool calls and plugin-issued
  requests, enqueued validation runs counted until settled, lazy
  restart on the next need, and idle timers cleared on stop/dispose.

### Changed

- Skill notes cover the per-session layout map (sessions without an
  agent scope get none) and the nested-harness manual fallback via
  `norm_collect` / `norm_validate`.

## [0.2.1] - 2026-10-01

### Fixed

- Convention injection was silently dead on DSH 0.2.0 hosts: rc.6's
  public `session.events` array no longer exists, `findConventionSlot`
  threw, and the generic catch swallowed it — published 0.2.0 running on
  0.2.0 hosts carried no conventions in model context at all (H9). A new
  host-compat seam (`src/host-compat.ts`, D017) restores the D008
  single-slot injection across the whole supported window: cross-line
  session event reads, per-producer message sources, `startSeq`/`endSeq`
  replace coordinates, the `agent/created` event, and outermost
  (`prepend`) pre-step registration — without it, 0.2.0 silently drops
  messages added by inner listeners.
- `scripts/build-plugin-lib.sh` compiled from the wrong directory:
  resolution could not find `@types/node` or the peer types, all
  compiler output was discarded, and the entry verification imported
  without resolvable peers. It now compiles from the repository root,
  fails on any non-TS5097 error, and links `node_modules` for the
  verification import.

### Changed

- DSH host compat window `0.1.0-rc.6` through `0.2.0-rc.2` (D017,
  superseding the D004 pin): `peerDependencies` use the dual-arm range
  `>=0.1.0-rc.6 <0.3.0 || >=0.2.0-rc.1 <0.3.0` (node-semver's
  prerelease-tuple rule), the dev/CI line tracks 0.2.0-rc.2, and a new
  `host-floor` CI job installs the rc.6 peer pack and keeps the floor
  compile- and unit-verified on every push.
- E2E harness speaks the dsh 0.2.0 DeepSeek/Anthropic Messages SSE
  protocol, asserts both envelope markers
  (`DSH_NORM_SPEC_CONTEXT_V1` and the multi-target
  `DSH_NORM_SPEC_CONTEXT_MULTI_V1`), and reads the v4-generation
  session log for post-edit assertions.

## [0.2.0] - 2026-09-03

### Added

- Bounded multi-target convention context (D016): the adapter tracks a
  recency set of at most 4 active directories and injects one
  `<system-reminder>` covering all of them — scope sections in
  most-recent-first order, shared conventions rendered with full content
  once and shared markers thereafter. Backed by an additive bridge
  `promptContextMulti` method (serial `collect` fan-out under the existing
  one-active-operation rule, one cancellation token across the fan-out)
  and the engine's `dsh-norm-spec/prompt-context-multi/v1` merged
  projection. Single-slot replacement and digest suppression are
  unchanged; alternating directories no longer churn the reminder.
- System-prompt layout index (D015): one registered
  `dsh-norm-spec:layout-index` section maps every directory declaring
  `.norm` conventions with its `metadata.description`, so the model knows
  where deeper conventions exist before its first action there. Backed by
  an additive bridge `layoutIndex` method (scan + one collect per
  declaring directory, capped at 16) rendered by the engine as
  `dsh-norm-spec/layout-index/v1`. The map refreshes after `.norm` edits;
  plugin debug logs record first touches (read- vs write-first, whether
  the directory declares conventions) per the measurement plan.

### Fixed

- Active-target tracking never engaged: the projection read a `path`
  tool-argument field, while DSH rc.6 file tools send `file_path`, so the
  injection target stayed at the session root for the whole session and
  directory-scoped convention paging never happened (D013). The projection
  now reads `file_path` (`path` kept as a harmless alias), normalizes every
  tracked target to the parent directory, is unit-tested, and a step-level
  E2E (`scripts/dsh-e2e-rescope.mjs`) asserts re-scoping on a subdirectory
  chain.
- `norm_scan` reported only the root inheritance chain: it substituted
  `collect` at the root target instead of scanning, contradicting its
  contract and the Skill text (D014). The bridge gains an additive `scan`
  method running the pinned upstream `norm scan` (`norm-spec/scan/v1`,
  snake_case wire fields), and the tool now renders real per-directory
  coverage. See `docs/planning/target-context-plan.md` for the full
  post-0.1.0 runtime review.

## [0.1.0] - 2026-08-18

First stable release of the dsh adapter.

### Changed

- Version promoted 0.1.0-beta.2 -> 0.1.0 across the Rust workspace,
  npm manifests, and package candidates. No code changes since
  0.1.0-beta.2; the packaging fix and the 17-package rc.6 peer-closure
  pin from beta.2 carry over unchanged.
- Stable publish executes without `--tag` so the `latest` dist-tag
  moves from 0.1.0-beta.1 to 0.1.0 (the registry force-created
  `latest` on the first publish; see docs/RELEASE-SOP.md). The
  `beta` dist-tag remains on the prerelease line.

## [0.1.0-beta.2] - 2026-08-17

Packaging fix release: the packaged bundle patch now carries the scoped
loader-entry name, unblocking registry installs (P4 finding).

### Fixed

- Packaged `cordis.patch.yml` emitted by `scripts/package-staging.ts`
  referenced the plugin by the bare name `dsh-norm-spec`; the dsh loader
  resolves loader-entry names as import specifiers from the profile
  directory, so every registry install (`dsh plugin add
  @cyanoorg/dsh-norm-spec`) failed to boot with "Cannot find package
  'dsh-norm-spec'". The patch now emits the scoped publish name
  `@cyanoorg/dsh-norm-spec`. The dev E2E (file: install) had masked the
  mismatch via the profile-local bundle patch path.

### Added

- `tests/package-staging.test.ts`: pins the packaged-patch generator
  output and asserts every `packages/*/package.json` manifest stays
  scoped (regression guard for the D011 rename class).
- `scripts/check-staging-smoke.ts` derives tarball names from the staged
  manifests instead of the hardcoded `0.1.0-alpha.1`.

### Changed

- Version promoted 0.1.0-beta.1 -> 0.1.0-beta.2 across the workspace,
  npm manifests, and package candidates.
- The full transitive `@deepseek-ai` peer closure (17 packages) is now
  pinned to the DSH host rc.6 line in devDependencies: upstream
  published `0.1.0-rc.7` during this promotion and floating
  `^0.1.0-rc.6` peers started resolving into the rc.7 line, breaking
  the staging smoke with ERESOLVE peer conflicts.

## [0.1.0-beta.1] - 2026-08-16

First public distribution rehearsal (D011): five @cyanoorg npm packages.

### Added

- Single-slot convention replacement via session surface replace
  (implemented 2026-08-15, first published in this version): the
  convention reminder occupies at most one surface message, superseded
  in place through a `surfaceOp` replace with `sourceEventSeqs`
  provenance when collected conventions change; step-level E2E
  (`scripts/dsh-e2e-slot.mjs`) verified replacement — exactly one
  reminder carrying the revised text — against the real host.
  (Backfilled 2026-08-18: the feature shipped in every published
  version but had no changelog entry.)

- D010 governance: public repository, layered branch protection, strict CI
  (rust-quality, ts-quality, norm-validate), linear signed history.
- D011 distribution decision: five `@cyanoorg/dsh-norm-spec*` packages
  (root + four exact-version native optionalDependencies), human-only
  publication, `0.1.0-beta.1` first public version.
- Packaged runtime resolution (`src/runtime-resolver.ts`): root release.json
  identity -> platform-package locator -> version match -> safe relative
  bridge/payload paths; env overrides stay development-only.
- Package staging (`scripts/package-staging.ts`): deterministic five-package
  candidate assembly (compiled lib, packaged bundle patch without env launch,
  skills, release manifests, sealed upstream payload).
- Hosted candidate production (D011 P2): `package-candidates` workflow —
  root candidate, four-platform native candidates with checksum-verified
  upstream pins, and the aggregate five-package candidate set with a
  source-revision-bound inventory.

### Changed

- Version promoted 0.1.0-alpha.1 -> 0.1.0-beta.1 across the workspace,
  npm manifests, and package candidates.

### Constraints

- Never writes custom DSH session event types (D003).
- No `PATH` fallback for the bridge runtime.
- Hard enforcement subset is empty (D006); injection is guidance and
  validation is soft feedback only.

## [0.1.0-alpha.1] - 2026-08-15

### Added

- Independent `0.1.0-alpha.1` product line for the DeepSeek Harness (dsh)
  norm-spec adapter (D005).
- Repository governance: `AGENTS.md`, `.norm` (strict-validated), decision
  records D001–D006, architecture and bridge-protocol documents.
- `dsh-norm-engine` and `dsh-norm-bridge` Rust crates forked from
  pi-norm-spec with the `dsh-norm-spec` namespace: sealed-payload
  verification, compatibility discovery, collect, validate, and the
  `dsh-norm-spec/bridge/v1` JSONL process contract.
- TypeScript Cordis plugin skeleton: session-scoped bridge lifecycle,
  `agent/pre-step` durable convention injection with SHA-1 digest
  suppression, `tools/post-execute` soft validation feedback, active-target
  tracking from first-party fs tool calls.
- Development-only runtime resolution via `DSH_NORM_BRIDGE` /
  `DSH_NORM_PAYLOAD` environment variables.

### Constraints

- Never writes custom DSH session event types (D003).
- No `PATH` fallback for the bridge runtime.
- Hard enforcement subset is empty (D006); injection is guidance and
  validation is soft feedback only.
