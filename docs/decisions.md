# Decision Records

Decision records are append-only. Reversals are new records referencing the
decision they replace.

Conventions: decision numbers are assigned in adoption order and never
pre-assigned in planning prose; anticipatory references are renumbered
when the number is consumed. References to another repository's
decisions are always qualified by repository (e.g. `norm-spec D020`,
`pi-norm-spec D018`).

## D001 — Fork the pi-norm-spec bridge instead of linking or rewriting

**Decision.** dsh-norm-spec forks the Rust `pi-norm-bridge`/`pi-norm-engine`
crates and the TypeScript bridge client from pi-norm-spec at its E2-complete
state (commit `1b820ff`), renaming the protocol namespace to
`dsh-norm-spec/bridge/v1`. It does not link pi-norm-spec crates as a
dependency and does not rewrite the bridge from scratch.

**Context.** The 2026-08-14 strategy discussion deferred a shared Host
Adapter SDK until after the second adapter exists. pi-norm-spec's bridge
carries a verified protocol (status/collect/promptContext/validate/cancel/
shutdown), sealed-payload verification, compatibility handshake, and
one-active-operation semantics; rewriting it would duplicate ~3,300 lines
of already-tested Rust for no semantic gain.

**Rationale.** Fork-now-converge-later matches the agreed SDK timing: the
fork documents exactly what differs between hosts (apiVersion strings,
error-code prefixes, prompt-context API id), which becomes the SDK's
extraction boundary. A crate dependency would couple two independently
released adapters more tightly than their SemVer permits (pi-norm-spec
D005's own argument against linking).

## D002 — Follow the DSH agent-instructions injection idiom, not pi's

**Decision.** Context injection uses DSH's durable model: one user-role
message framed in the plugin-owned `<system-reminder>` pattern, injected at
`agent/pre-step`, with a typed source and SHA-1 content digest suppressing
re-injection of unchanged content. It does not attempt pi's per-turn
deep-copy ephemeral injection.

**Context.** DSH rc.6 has no per-provider-turn context-copy event. The
official `dsh-agent-instructions` plugin establishes durable injection with
digest-based dedup as the platform idiom; it is KV-cache-friendly and
resume-stable.

**Rationale.** Host-native behavior beats cross-host uniformity: the
adapter's job is to project norm-spec semantics into the host's
established pattern, not to force pi semantics onto DSH.

## D003 — Never write custom session event types

**Decision.** The plugin never appends custom event types to the DSH
session log. All model-visible output uses standard user messages and tool
results; diagnostics go to plugin logs only.

**Context.** DSH Discussion #1584 (verified rc.6): `dsh-session` validates
persisted logs against a static event-type list; a plugin-written custom
event makes the whole session log unloadable (no history, no resume).

**Rationale.** Session-log integrity outranks any diagnostic convenience.
This constraint may be revisited only if upstream ships the registration
surface proposed in #1584.

## D004 — Pin DSH at 0.1.0-rc.6 and develop locally; publication waits

**Decision.** Development targets `@deepseek-ai/dsh@0.1.0-rc.6` with
peerDependencies pinned to `^0.1.0-rc.6`. npm publication is deferred
until DSH ships a tagged stable-compatible release or the official plugin
ecosystem demonstrates API stability across consecutive rc versions. The
repository stays local (no GitHub remote) until Wade returns.

**Context.** The 2026-08-14 strategy discussion's D5 said "wait for the
first tagged release". rc.6 is not that, but official plugins are now
published on npm (dsh-fs-local, dsh-app-boot, dsh-credentials-local),
which de-risks the plugin API surface. The 69k-star window favors early
development; publication carries the break-risk.

**Rationale.** Separates development progress (reversible, low cost) from
publication (irreversible, reputation-bound). Local-first matches Wade's
instruction on 2026-08-15.

## D005 — Start an independent product line at 0.1.0-alpha.1

**Decision.** dsh-norm-spec begins its product line at `0.1.0-alpha.1`
with its own Git history. Forked code from pi-norm-spec carries this
repository's identity; pi-norm-spec's history is not imported.

**Context.** Same pattern as pi-norm-spec D004 (independent public history
for an independent product) and the 2026-08-10 two-repository plan.

**Rationale.** The adapter's maturity is described by its own version;
forked behavior is captured as protocol fixtures and tests in this repo.

## D006 — Hard enforcement stays empty

**Decision.** dsh-norm-spec registers no blocking `tools/pre-execute`
guard. Prompt context is guidance; post-edit validation is soft feedback
appended through `tools/post-execute` `PostToolDecision.content`.

**Context.** Mirrors pi-norm-spec D010. DSH's guard API exists, but the
upstream closed typed operation-policy declaration does not.

**Rationale.** Blocking on prose `.norm` declarations would create false
assurance. Reopen requires the same two prerequisites as pi-norm-spec:
an upstream typed policy declaration and a host-side final-input
guarantee.

## D007 — Provide an ambient fallback bridge for agent-less tool calls

**Decision.** Native tools resolve their bridge through the calling agent's
session state when `exec.agent` exists, and through one plugin-level ambient
bridge otherwise. The ambient bridge is created lazily on first agent-less
resolution, disposed through a named Cordis effect, and never replaces
per-agent session bridges.

**Context.** The 2026-08-15 Cordis smoke against the real dsh-tools
ToolRuntime showed tool calls can arrive without an agent (harnesses, Code
Mode sub-dispatch views, direct registry consumers). The first
implementation threw `tool-unavailable` for every such call.

**Rationale.** Tool semantics do not depend on agent session state; the
sealed-payload bridge is stateless across calls. A single ambient child
keeps agent-less calls functional while per-agent bridges preserve D008's
observable session lifecycle for the injection path.

## D008 — Injection stays durable; bounded occupancy via single-slot replacement is the approved direction

**Decision.** Convention injection keeps the durable `agent/pre-step`
semantics confirmed by the 2026-08-15 E2E (D002): injected reminders enter
the session surface once, suppressed thereafter by digest. The pi-norm-spec
ephemeral per-turn injection model ("use and discard, never entering the
next turn's context") is explicitly **not** pursued on DSH rc.6. The
approved follow-up direction is single-slot replacement: keep the
convention reminder to at most one surface message, shadowing the previous
one through a session `surfaceOp` replace when conventions change.

**Context.** Source verification against dsh-agent-loop rc.6 (2026-08-15):

- `agent/pre-step` is the only supported message-injection seam, and the
  loop appends every `decision.messages` entry to the session log as
  `user/message` with `surfaceOp: "append"` — injection is necessarily
  durable.
- The `agent/request` waterfall documents that it "cannot mutate
  messages"; no ephemeral per-request channel exists in the public API.
- The dsh-native precedent for bounded occupancy is
  `RuntimeContextProjection` (runtime-context snapshots): one retained
  message, superseded snapshots replaced on the surface ("This snapshot
  supersedes earlier runtime-context snapshots").
- D007's rationale references "D008" by number in error; it means D002's
  session-scoped injection lifecycle. Recorded here rather than editing an
  immutable decision.

**Rationale.** Ephemeral per-turn injection re-sends the prompt every
request at identical token cost while its position varies per turn,
defeating prefix-stable KV cache reuse. Durable-once with digest
suppression is prefix-stable and cache-friendly; the real cost under
frequent convention changes is unbounded growth, which single-slot
replacement bounds to one message — the practical equivalent of
"discarded after use": bounded occupancy, automatic refresh, prior
versions invisible to the model. Implementation requires verifying a
plugin can produce replace ops (strict `sourceEventSeqs` provenance
checks); if a public helper is needed, raise it upstream before
implementation. Revisit only if the host ships a supported ephemeral
channel (watch rc.7+).

## D009 — One dsh-specific Skill, registered at runtime from the plugin package

**Decision.** dsh-norm-spec exposes one Skill owned by this repository.
The plugin registers it into `ctx.skills` at `apply()` time as a runtime
skill from the package file, following the pi-norm-spec D007 pattern.
The Skill documents dsh-specific behavior (injection lifecycle, single
slot, post-edit feedback, native tools) and links to upstream canonical
documentation for format authoring and validation; it does not copy or
surface the upstream canonical Skill as a second product Skill. The
bundled upstream payload may retain canonical files for provenance, but
they are not registered as dsh resources.

**Context.** Source verification against dsh-skill rc.6 (2026-08-16):

- `ctx.skills.register(registration)` accepts an embedded runtime skill:
  `name`, `description`, `content` (markdown body), plus optional
  `whenToUse`, `invocation`, `provider`. Omitted invocation defaults to
  both-invocable; omitted provider labels it `"runtime"`.
- Runtime skills use rank 250: project roots (`.dsh/skills`,
  `.agents/skills`) override them, and they override the local
  provider's custom and user roots. Rank 600 is reserved for the
  host-controlled bundled root (`DSH_BUNDLED_SKILL_DIR`), which a plugin
  neither controls nor needs.
- The filesystem provider discovers skills as directories named for the
  skill containing a `SKILL.md` with YAML frontmatter (`name`,
  `description` required; `whenToUse`/`invocation` optional). Invalid
  frontmatter is warned and ignored, not a load failure.
- The skill consumer surface: `ctx.skills.list()` feeds the durable
  catalog and the `skill` tool; `ctx.skills.get(name)` loads the body on
  demand; `renderSkillContent` renders the canonical
  `<skill_content>` block for the model. A runtime-registered skill is
  model- and user-invocable by default — no extra registration needed.

**Rationale.** Skill distribution is where multi-framework projects
actually collide, and runtime registration keeps every collision surface
clean:

- The plugin is the single distribution unit: `dsh plugin --profile X
  add dsh-norm-spec` installs automation and skill together; uninstall
  removes both; user project trees stay untouched.
- Cross-framework coexistence is structural: host skills are registered
  in each host's registry and never touch the shared `.norm` data or
  each other. A user-placed canonical skill (rank wins over runtime) and
  a plugin-registered host skill describe different concerns (CLI
  workflow vs host injection behavior) and can coexist by design.
- The bundled root (`DSH_BUNDLED_SKILL_DIR`) and installer-driven file
  copies into user roots are explicitly rejected: the first is
  host-controlled, the second re-creates the exact multi-framework
  residue problem D009 exists to avoid.
- Fidelity to pi-norm-spec D007: same shape (one host skill, upstream
  links, no canonical duplication), mapped onto DSH's runtime
  registration seam.

## D010 — Public GitHub repository with layered main governance

**Decision.** The canonical repository is `CyanoOrg/dsh-norm-spec`, public,
default branch `main`, governed by the layered rulesets replicated from
pi-norm-spec D014: `main-integrity` (no deletion, no non-fast-forward,
linear signed history), `main-quality` (exact strict CI contexts
rust-quality / ts-quality / norm-validate, no bypass), `main-review`
(one approving review, stale-review dismissal, resolved threads; the
`norm-release-managers` team may bypass), and `release-tag-immutable`
(v* tags cannot be updated or deleted, no bypass). Secret scanning,
push protection, and Dependabot security updates are enabled. npm
publication stays deferred per D004; D010 supersedes only the
"local until Wade returns" clause of D004's context.

**Context.** Wade created and pushed the repository on 2026-08-16. The
first CI run (31934962929) passed all three jobs on the exact pushed
head; required-status contexts were configured from that run's job
names. Automation identities (cyano-bot) are not in the release-manager
team; every merge to main therefore goes through pull requests with the
strict checks.

**Rationale.** Same layered-integrity rationale as pi-norm-spec D014:
integrity and quality have no bypass because history and evidence are
non-negotiable; review has a narrow bypass for exact-candidate
fast-forwards by release managers only. Reusing the org teams
(norm-maintainers, norm-release-managers) keeps release authority
uniform across the norm-spec family without sharing required checks.

**Supersedes.** D004's "no GitHub remote until Wade returns" clause;
D004's npm deferral stands unchanged.

## D011 — Five-package @cyanoorg distribution under release-manager authority

**Decision.** Public distribution uses the npm organization `cyanoorg`
created by Wade on 2026-08-16, with a five-package topology mirroring
pi-norm-spec D012 under one exact SemVer: root `@cyanoorg/dsh-norm-spec`
(TS plugin lib, dsh Skill, cordis.patch.yml, root release manifest,
docs, license) plus four exact-version native optional packages —
`@cyanoorg/dsh-norm-spec-darwin-arm64`, `-darwin-x64`, `-linux-x64`,
`-win32-x64` — each carrying the bridge binary and sealed norm-spec
payload for one target. The root manifest pins all four via
`optionalDependencies` with exact versions (no ranges). First public
version is `0.1.0-beta.1`. Publication authority belongs to human
release managers (`bravetwo`) executing local signed `npm publish`
with 2FA; CI builds and retains candidates only and never holds npm
credentials. The `DSH_NORM_BRIDGE`/`DSH_NORM_PAYLOAD` environment
override remains available for development; packaged resolution
resolves the native runtime inside the installed package tree with
fail-loud verification of the sealed payload.

**Context.** Wade decided on 2026-08-16 to stop waiting for a DSH
stable tag (superseding D004's deferral trigger) and to unify family
governance under an npm organization. All five scoped names were
confirmed absent from the npm registry before this record; the
`cyanoorg` organization exists with `bravetwo` as a member. DSH's
plugin surface is pnpm-forwarding (`dsh plugin add` = `pnpm add` in
the profile directory), so npm publication is the complete
installation story: any user can `dsh plugin --profile <name> add
@cyanoorg/dsh-norm-spec` once published. DSH host pin remains
`@deepseek-ai/dsh@^0.1.0-rc.6` in peerDependencies.

**Rationale.** One exact-version five-package set preserves the
single-engine boundary (one bridge, one sealed payload per host) and
the audit chain from source revision to installed bytes, proven by
pi-norm-spec's Gate E rehearsal. Scoped names under `cyanoorg` put
ownership and access control at the organization level — packages
cannot be individually transferred or squatted — and align npm
identity with the GitHub organization. Native optionalDependencies
gives per-platform selection without making foreign platforms
installation failures. Human-only publication keeps the release
authority in the same hands the rulesets already trust.

**Supersedes.** D004's "publication deferred until DSH ships a
tagged stable-compatible release" clause; D004's rc.6 pin stands.
pi-norm-spec is advised to mirror this scope decision in a D012
amendment before its own publication.

## D012 — Family-uniform layered repository governance

**Decision.** This repository's GitHub governance moves to the
family-standard layered form shared with `norm-spec` and
`pi-norm-spec`: four active rulesets — `main-integrity` (no
deletion, no non-fast-forward, linear history, signed commits),
`main-quality` (strict required checks), `main-review` (PR with one
approval, stale dismissal, thread resolution), and
`release-tag-immutable` (`refs/tags/v*` immutable) — every layer
`bypass_mode: none`. `main-quality` now requires all nine checks
(rust-quality, ts-quality, norm-validate, cross-platform x4,
package-root-candidate, package-candidate-set) instead of the
original three, so the ruleset gates the same cross-platform and
candidate paths that produce npm artifacts. Repository settings
align with the family: wikis off; head branches are never
auto-deleted (explicit cleanup only, so future release or
maintenance branches cannot be silently removed). `cyano-bot` holds
no direct repository role; its effective access is Write through
the `norm-automation` team, verified after admin removal by API
readback and a real branch push.

**Context.** After this repository's 0.1.0 stable release
(2026-08-18), a family-wide governance audit found the three
repositories had drifted: this repository was layered but required
only three of its nine checks, `norm-spec` still ran a monolithic
ruleset, and `pi-norm-spec` carried a disabled leftover set. The
unification was executed in the Web UI the same day and verified by
ruleset API readback on all three repositories. The family-wide
record is `norm-spec` D018/D019; this record keeps the repository
self-contained. The 0.1.0 exact promotion (approved candidate-head
PR, all checks green, release-manager fast-forward) had already run
under these rules, proving the loop needs no bypass.

**Rationale.** Required checks now match release reality: every
cross-platform and candidate path that produces a published artifact
is merge-blocking, not merely observational. One uniform form across
the family gives a single audit answer, one merge loop, and one
release-promotion path. No-bypass everywhere is the narrowest
enforceable shape; the verified promotion loop shows nothing wider
is needed.

## D013 — Track `file_path` and normalize targets to directories

**Decision.** Active-target projection reads the raw DSH tool-argument
field `file_path` (with `path` retained only as a harmless alias) and
normalizes every tracked `read`/`edit`/`write` target to the tool path's
parent directory. The projection becomes a pure, unit-tested function.

**Context.** Shipped 0.1.0 read `record.path`, a field DSH rc.6 file
tools never send (`@deepseek-ai/dsh-tool-fs` `parseReadArgs` /
`parseWriteArgs` / `parseEditArgs` all take `file_path`), so the active
target never left the session root and directory-scoped paging — the
README's core positioning — never engaged. The defect passed the 0.1.0
gates because the step-level E2E asserts replacement through a root
`.norm` content change only (no re-scoping assertion) and the projection
had no unit test. Upstream `norm collect` treats a file target as its
parent directory (norm-spec `collect_candidate_paths`), so file- and
directory-grained targets yield the identical chain, while the prompt
projection embeds the target string: file-grained tracking therefore
produced two replacements with identical conventions when the agent
read one file and edited another in the same directory, each rewriting
the reminder slot and breaking the KV prefix at that position.

**Rationale.** Directory normalization is information-preserving (the
parent directory determines the collected chain) and removes same-
directory digest churn; the field fix restores the documented paging
behavior. The regression gap is closed with unit tests over the field
names and an E2E re-scoping assertion on a subdirectory chain.

## D014 — Expose upstream scan through a bridge `scan` method

**Decision.** `dsh-norm-spec/bridge/v1` gains an additive `scan` method
(`root` parameter) that invokes the pinned upstream
`norm scan --root .` and returns the `norm-spec/scan/v1` response verbatim
behind the bridge framing. The `norm_scan` native tool calls it instead of
substituting `collect` at the root target. No existing method changes.

**Context.** Shipped 0.1.0 faked scanning: the `norm_scan` tool called
`collect` with the root as target, which returns only the root inheritance
chain, contradicting the tool's declared contract and the Skill text
("report which directories declare conventions") — in any project with
subdirectory `.norm` files the tool under-reports. Upstream has shipped
the capability all along: `norm scan` (norm-spec rc.1,
`norm-spec/scan/v1`) is a deterministic structural traversal reporting
per-directory `has_norm` coverage through the same sealed-payload
boundary. The layout map is also the prerequisite for the timing-lag
layout index (target-context plan F4/D-D/WS5).

**Rationale.** Scanning is a read-only structural traversal with
upstream-defined semantics; routing it through the verified bridge keeps
one engine, one payload, and one verification path, and keeps format
semantics upstream. The wire fields of `norm-spec/scan/v1` are
snake_case (unlike the camelCase collect/validate responses), so the
typed mirror matches the upstream serde spelling exactly; the additive
method is invisible to consumers that never call it.

## D015 — Layout index in a system-prompt section; education over enforcement for first touches

**Decision.** The adapter contributes one system-prompt section,
`dsh-norm-spec:layout-index` (order 150), whose provider renders the
project's convention map: every directory declaring a `.norm` file with
its `metadata.description` one-liner, plus an instruction to consult a
directory's conventions before working there. The map is computed by a
new additive bridge method `layoutIndex` (`root`): the bridge scans
through the pinned upstream engine and collects each declaring directory
(capped at 16 in scan order), and `dsh-norm-engine` renders the
deterministic `dsh-norm-spec/layout-index/v1` projection with
fail-not-truncate sizing. The section text refreshes when a post-edit
validation follows an edit to a `.norm` file; between refreshes it is
stable, so the system prompt — the most KV-cache-stable prefix — never
churns. Residual first-touch risk is measured through plugin debug logs
(never the session log): first touches per directory classified by tool
(read- vs write-first), whether the directory declared its own `.norm`,
taken from the loaded index.

**Context.** The first action into a directory cannot be preceded by that
directory's conventions: rc.6 `PreToolDecision` is `allow | deny | ask`
with no context attachment, and the earliest injection seam is the next
step's `agent/pre-step` (target-context plan F2). Deny-until-informed is
rejected in the plan (soft-feedback positioning, D006's spirit, failure
noise) with measurement-gated reopen conditions. The layout itself is
statically enumerable (F4): `norm-spec/scan/v1` plus per-directory
collects answer "where do deeper conventions exist" without predicting
model output, and the model — the only predictor with access to its own
intent — is educated instead. The DSH-specific rule "model-visible output
uses standard user messages and tool results only" is hereby amended: a
registered `dsh-system-prompt` section is a first-class host surface, not
a session event; D003 (no custom session event types) is unchanged. The
section is registered globally and reflects the most recently refreshed
project layout — matching the dominant one-project-per-process host;
per-session scoping is deferred until a scoped provider surface is
verified on the rc line. A failed layout-index fetch degrades to an empty
section contribution, records the failure in session state, and surfaces
through the existing post-edit failure path; it never fabricates content.

**Rationale.** The system prompt is the one prefix that never churns, so
a map that changes rarely belongs there rather than in the replaceable
reminder slot; the map turns the uninformed first touch from an unknown
unknown into a known unknown. Projection stays in `dsh-norm-engine` and
collection semantics upstream; TypeScript only caches text and refreshes
it, keeping the thin-TS rule intact.

## D016 — Bounded multi-target prompt context over a `promptContextMulti` method

**Decision.** The bridge gains `promptContextMulti` (`root`,
`targets: string[]`, non-empty, no duplicates, capped at 4) as a new
`dsh-norm-spec/bridge/v1` method; `promptContext` stays single-target.
The bridge fans out serially over `collect` v1 in request order under the
existing one-active-operation rule, with one cancellation token spanning
the fan-out. `dsh-norm-engine` renders the merged
`dsh-norm-spec/prompt-context-multi/v1` projection: one scope per
requested target in request order, conventions most-specific-first within
a scope, and a convention collected by several scopes rendered with full
content exactly once — in the first scope that collects it; later scopes
carry a `{path, shared: true}` marker. The rendered prompt shares the
256 KiB fail-not-truncate budget; `prompt` is `null` only when every
scope is empty. The adapter tracks a bounded recency set of at most 4
directories (most recent first) as of each step, requests the whole set,
renders one `<system-reminder>` (single-slot mechanics and digest
suppression unchanged), and skips optional user-message prefetch.

**Context.** Alternating or parallel work across directories made the
single active target flap: each scope change replaced the reminder (KV
prefix churn) and at most one directory's conventions were visible. A
bounded set fixes the visibility without unbounded token growth: four
scopes bound the fan-out (at most four upstream spawns per step, rarely
more than one after the set stabilizes) and the shared-content rule keeps
the rendered prompt near the size of a single chain despite multiple
scopes. Method-per-shape (rather than overloading `promptContext`) keeps
every parameter set strictly validatable under `deny_unknown_fields`, and
the new payload carries its own `prompt-context-multi/v1` identifier so
old and new callers fail loudly instead of mis-parsing. Merge semantics
remain projection-level (union, order, dedupe, labeling); inheritance
itself stays upstream pending batch collect (WS3, norm-spec proposal).

**Rationale.** The recency set matches how agents actually move — a
handful of active directories per session — and recency ordering is the
deterministic, meaningful priority for eviction and rendering. Full
content once with shared markers preserves the complete-content contract
while making multi-scope occupancy roughly the union, not the sum.

## D017 — DSH host compat window through 0.2.0-rc.2; D004 pin clause superseded

**Decision.** The supported DSH host window is `0.1.0-rc.6` through
`0.2.0-rc.2`. `peerDependencies` for the five `@deepseek-ai/dsh-*`
peers become `>=0.1.0-rc.6 <0.3.0 || >=0.2.0-rc.1 <0.3.0` (cordis
stays `^4.0.1`); the dev and CI line rises to `0.2.0-rc.2`, with a
dedicated `host-floor` CI job keeping the rc.6 floor compile- and
unit-verified on every push. The 0.2.0 session-surface break (H9 in
`docs/planning/host-sync-plan.md`) is fixed with a runtime shim —
`snapshotEvents()` when present, else the rc.6 `events` array — so
every host inside the window keeps full behavior, injection included.
Anything newer than `0.2.0-rc.2` is smoke-only until the next
deliberate sync. The sync ships as patch release 0.2.1 in five-package
lockstep; no runtime protocol changes (`bridgeApi` / `promptContextApi`
untouched).

**Context.** npm `latest` moved to `0.2.0-rc.2` and the local host
followed; the rev.1 plan (0.1.5-rc.3) was never executed. Tag-level
verification found the event and service surface unchanged, but
instrumented E2E on the real host exposed H9: rc.6's public
`session.events` no longer exists on 0.2.0, `findConventionSlot`
throws, and the generic catch silently disables the D008 injection —
published 0.2.0 on 0.2.0 hosts runs with conventions invisible to the
model. dsh 0.2.0's plugin compatibility manager surfaces peer ranges
to users (`compatibility.json`), and node-semver's prerelease-tuple
rule requires the dual arm for `0.2.0-rc.2` to match at all.

**Rationale.** A window with a shim beats a floor raise: every 0.1.x
host keeps full behavior, the published compatibility claim stays
true, and the shim is one small helper behind a single seam. The
dual-arm range expresses exactly "floor plus releases plus the
verified 0.2.0-rc line" and deliberately excludes untested
`0.2.1-rc.x` / `0.3.x` prereleases.

**Supersedes.** D004's pin clause only (D010 already superseded its
local-visibility clause; publication itself long since happened under
D011).

## D018 — Per-session layout index resolved through the assembly scope key

**Decision.** The `dsh-norm-spec:layout-index` section becomes
per-session: the plugin keeps a `WeakMap<object, SessionState>` keyed by
the agent object — the identity the host itself uses as the assembly
scope — and the section provider resolves `AssembleContext.scope` through
it, returning that session's own snapshot. An absent or unknown scope
contributes the empty string, which the host's renderer drops: agent-less
assemblies carry no map at all. The plugin-level
`layoutSectionText`/`layoutEntryPaths` singletons are removed; the
snapshot (`text` + `entryPaths`) moves onto SessionState; `stateFor`
re-keys the map and marks the layout digest stale whenever it sees a
different agent for a session, so each fresh agent re-fetches once. The
D015 first-touch measurement reads the session's own `entryPaths`.

**Context.** A verified incident (2026-10-29, dsh web host 0.2.0-rc.2):
every session's system prompt carried the same convention map —
whichever session refreshed last, frozen thereafter by the per-session
digest guard — including directories that do not exist in the affected
session's repository, while the reminder and tools faces stayed correctly
scoped. Root cause: two apply()-scope singletons served one map to all
sessions. D015 deferred per-session scoping "until a scoped provider
surface is verified on the rc line"; this record is that verification, on
both host lines: `assembleContextFor(agent)` returns `{ agent, scope:
agent }` (dsh-agent 0.2.0-rc.2 dispatch.js:92-94; npm rc.6 pack
index.js:384-387), section providers are evaluated with the assembly
context on both lines, globally registered sections participate in every
scoped assembly, `renderPrompt` drops empty sections, and the same agent
object is delivered in the creation event, `agent/pre-step`, and
`tools/*` events — so the scope key the provider receives is the object
the plugin already keys session state by. Resume/clear/compaction announce
a fresh agent through the same creation event; the re-key handles churn,
and dead agents' WeakMap entries are collected with the agent object.
Full evidence and the three-round review record:
`docs/planning/layout-session-isolation-plan.md`.

**Rationale.** Keying by the object the host itself uses as the assembly
scope removes the guessing: the provider can only reach the state
`stateFor` recorded for exactly that agent, so cross-session service is
structurally impossible rather than merely guarded against. Undefined
scope yielding empty is the correct agent-less semantics — Code Mode has
no session and must not see any session's map — and a strict improvement
over the last-writer map such assemblies received before. Keeping the
snapshot on SessionState (with the WeakMap as a scope→state index,
re-keyed at the single `stateFor` choke point every agent-bearing path
already calls) means agent churn can never serve a gap: same session ⇒
same root ⇒ same map, with one forced re-fetch per fresh agent buying
freshness at negligible cost. The provider is total (`WeakMap.get` +
optional chaining), satisfying the assembly's no-throw contract. Scoped
same-name registration was considered and rejected: it needs per-agent
scope minting, re-registration on churn, and disposal ordering against
host teardown — strictly more lifecycle for the same per-session text.

**Amends.** D015's global-registration clause ("The section is registered
globally and reflects the most recently refreshed project layout …
per-session scoping is deferred until a scoped provider surface is
verified on the rc line"). Every other D015 mechanism — the bridge
`layoutIndex` method, the digest guard, the `.norm`-edit stale trigger,
the measurement — stands unchanged.

## D019 — Idle-TTL recycling for session and ambient bridges

**Decision.** Every bridge this plugin starts — per-session and the
agent-less ambient fallback — gains idle recycling: activity (bridge
start settle, each plugin-issued request, each native-tool lease, each
queued validation-tail item) arms a per-state `unref()`-ed timer for
`bridgeIdleTtlMs` (default 10 minutes; 0 disables); on fire with nothing
in flight, the client is detached and shut down gracefully with the same
failed-state guard `stopBridge` uses. `agent/disposed` and Cordis
disposal keep their immediate shutdown and now also clear the timer. The
next use restarts lazily through the existing `startBridgeFor` paths;
retained digests and layout snapshots mean a restart re-fetches nothing
and churns no prompt. Native tools acquire a bridge lease (the resolver
contract widens to `{ client, release }`) so no tool call can be reaped
between client resolution and its request; plugin-issued requests
(`layoutIndex`, `promptContextMulti`) are wrapped in the same lease
primitive; the lease increment and client read share one synchronous
block, a throwing resolver path decrements before throwing, and release
is idempotent. `validateAfterTool` awaits `startBridgeFor` before
reading the client, so a bridge reaped mid-tool-call restarts instead of
reporting a false validation failure.

**Context.** A verified incident (2026-10-29): six `dsh-norm-bridge
serve` children under one dsh web host (started 10:08–11:41, all PPID =
the host). Bridges stop only on `agent/disposed`, and web sidebar
sessions stay resident for the host's lifetime, so per-session bridges
accumulate without bound on long-lived hosts — exactly the dominant
deployment for this adapter. The TTL equals the host tool-timeout ceiling
(600,000 ms), making mid-tool-call reaps a real case rather than a
corner. Known limitation recorded: the agent-less ambient bridge resolves
tool-call roots from `process.cwd()` — pre-existing D007 semantics,
unchanged here.

**Rationale.** Idle TTL is the only lifecycle signal the plugin owns that
matches the observed accumulation: steady-state bridge count becomes
"sessions active within the last TTL" instead of "sessions ever opened".
Ten minutes reaps the incident's bridges within minutes of their sessions
going quiet while a restart costs one spawn+handshake hidden behind the
next action; the config knob keeps the number tunable without a release.
Reap-detach-then-shutdown plus the lease and enqueue-time validation
counting close the reap races without touching the bridge protocol, and
the unref'd, cleared-everywhere timer cannot hold the host process open
or leak a state past one TTL. Failure surfaces are unchanged: a bridge
down at an unexpected moment is the existing visible
`tool-unavailable` / validation-failure path, never a silent empty
ruleset.

**Documentation.** docs/ARCHITECTURE.md Process model gains the lifecycle
clause alongside the unchanged failure clause: after a failed start the
plugin never silently retries; an idle bridge is recycled and lazily
restarted on next use — idle recycling is lifecycle management, not
failure fallback.

## D020 — Adopt the family adapter SDK for the engine-side merge and projection

**Decision.** The engine-side merge/projection moves to the family SDK
`norm-adapter-engine` (crates.io, exact pin `=0.1.0`;
CyanoOrg/norm-adapter-sdk D001, mirroring pi-norm-spec D018).
`dsh-norm-engine` becomes the adapter-local shell: it supplies the
compile-time `DSH_IDENTITY` (`AdapterIdentity` with product
`dsh-norm-spec`, the three machine API ids, and the three prompt
markers), re-exports the SDK surface under unchanged names, and keeps
`upstream_pin.rs`, `RuntimeIdentity`, and `BRIDGE_API_VERSION`
adapter-local. Bridge call sites pass `&DSH_IDENTITY` to the three
projection constructors. This closes the last open item of the WS-D
convergence plan (pi-norm-spec
`docs/planning/wsd-sdk-convergence-plan.md`). SDK upgrades happen only
through a deliberate exact-pin bump decision; cross-adapter coordination
happens through SDK SemVer, never a direct adapter dependency.

**Context.** dsh-norm-spec D001 forked pi-norm-spec's engine under a
fork-now-converge-later agreement; the shared Host Adapter SDK waited for
a second adapter. Both adapters are now published, and the 2026-10-23
family audit extracted the SDK from dsh-norm-spec `0.2.1` (the richer
side): `norm_protocol.rs` verbatim, the three projection modules
identity-parameterized. `git diff v0.2.1..main -- crates/` is empty, so
the SDK content is byte-current for this repository. pi-norm-spec
completed its swap and its multi-target/layout adoption through the SDK
(`0.1.0-beta.3`, 2026-10-24) under byte-identical golden gates, and the
SDK's cross-identity golden fixtures lock parity with each adapter's
pre-swap output (dsh-norm-spec `0.2.1`; pi-norm-spec `0.1.0-beta` line).

**Rationale.** Convergence removes the defect class where a fix lands in
one fork only — the family's oldest standing risk since D001. Because the
SDK was extracted from this repository's published `0.2.1` and the
engine has not drifted since, adoption is verifiable by existing gates
rather than review trust: the unchanged engine surface, bridge contract
tests, and the real-host E2E suite, with the SDK's goldens holding
byte-parity upstream. A thin shell keeps every adapter-local concern
(upstream pin, runtime identity, bridge protocol) in this repository,
preserving release independence.

**Documentation.** docs/ARCHITECTURE.md records the engine-side
provenance change in the same commit as the swap. Sequencing: the swap is
hard-ordered behind the `v0.2.2` tag and ships as 0.2.3.

## D021 — DSH host compat window through 0.2.2-rc.5

**Decision.** The supported DSH host window is `0.1.0-rc.6` through
`0.2.2-rc.5`: D017's ceiling clause moves from `0.2.0-rc.2` to the
locally installed `0.2.2-rc.5`; the rc.6 floor, the dual-arm
`peerDependencies` range (`>=0.1.0-rc.6 <0.3.0 || >=0.2.0-rc.1
<0.3.0`; cordis `^4.0.1`), and the host-compat shim all stand — the
range admits every release inside the wider window under the host's
own peer evaluation (`semver.satisfies` with `includePrerelease`,
dsh-app-boot's plugin compatibility, the check `dsh plugin add` and
profile installs run; D017's endpoints were additionally plain-npm
admitted, the rc ceiling is not). Plain-npm resolution beside
0.2.2-rc.5 subpackages is out of contract; the range freeze is
deliberate and moves only with the next window decision. The dev
and CI line rises to `0.2.2-rc.5`; `@deepseek-ai/dsh-invariants`
leaves devDependencies (upstream removed the package after
0.2.0-rc.2) while the `host-floor` rc.6 pack keeps it, mirroring what
each line still publishes. CI runs Node 24 (the host's runtime floor
on this line). The one adapter-visible API delta is
`PayloadRest<"agent/pre-step">` gaining the required `modelSelection`
field (step-admitted conditional tools); the adapter never reads it,
so the delta lands in test fixtures. No runtime protocol changes
(`bridgeApi` / `promptContextApi` untouched); ships as a patch
release.

**Context.** The local host updated to 0.2.2-rc.5 (2026-11-24), above
the D017 ceiling. The 0.2.0-rc.2 → 0.2.2-rc.5 upgrade guides were
checked surface by surface: `Session.snapshotEvents()`, the
`startSeq`/`endSeq` surface-replace shape, `agent/created` /
`agent/disposed` / `agent/pre-step` / `tools/result` /
`tools/post-execute`, and single-event `Session.append` are all
verified present in the installed 0.2.2-rc.5 typings; step-admitted
tool declarations and `engines.dsh`-first compatibility (peer
fallback when absent) do not touch this adapter. Live evidence on the
real 0.2.2-rc.5 web host: the profile loads the published 0.2.3
bundle, per-session bridges spawn (D018 isolation intact), and
injection plus the runtime Skill register. A scratch smoke against
the installed 0.2.2-rc.5 packages registers all three native tools,
lists the Skill, assembles the system-prompt section, and round-trips
`norm_validate` / `norm_collect` through the sealed bridge;
`tsc --noEmit` over `src/` and `tests/` reports exactly the
`modelSelection` fixture break.

**Rationale.** Extending the ceiling beats D017's smoke-only posture
for anything newer: every checked surface is present or live-proven,
the peer range already covers the line, and the single compile-level
delta is confined to test fixtures. The rc.6 floor guard keeps the
window's lower end verified, so the widened window costs one widened
test payload helper. `@deepseek-ai/dsh-invariants` stays in the floor
pack only because the rc.6 line still publishes it.

**Amends.** D017's ceiling clause ("through `0.2.0-rc.2`"); D017's
floor, peer range, and shim mechanics stand.

## D022 — Reconcile convention reminders with the current session surface

**Decision.** At each entering pre-step, reconcile the adapter's durable
slot with the current collection result and the visible session surface.
Use the existing single-node surface replacement and cite the shadowed
node in the session log.

- A successful nonempty result supplies one active instruction block. An
  identical visible instruction can be reused. If the slot is absent,
  inject the result even when the content matches an earlier reminder.
- A successful empty result retires the previous instruction or failure
  notice with a standard user notice carrying no model content. An
  already empty or fresh session needs no action.
- An unavailable bridge or a failed collection retires the previous rule
  body and supplies an unavailable notice with the error code. A later
  successful collection reconciles that notice with the new result.
  Cancellation leaves the current surface for the next entering step to
  reconcile.
- Identify the managed slot by the adapter's instruction source or its
  reminder-status notice source. Preserve post-edit feedback and messages
  from other producers. Superseded rule events remain in session history.

**Context.** The 2026-11-26 dogfood on DSH 0.2.2-rc.5 observed the previous
rule body in provider requests after both successful empty collection and a
collection error. A session-surface probe also showed that digest-based
suppression skipped an unchanged reminder after its slot was shadowed.
[Reminder lifecycle plan](planning/reminder-lifecycle-plan.md)

**Rationale.** The live surface is authoritative for suppression. DSH
supports replacing a node with another standard message carrying explicit
provenance. A notice with empty model content leaves an audit event and
retires the old rules. The unavailable state remains distinguishable from
successful empty collection.

**Amends.** D008's digest-based suppression and replacement trigger. D003
standard session event types, D016 bounded scope selection, and D021 host
compatibility govern the change. The layout index follows D018 and keeps
its own freshness rules. The current sealed collect/v1 payload and bridge
contract continue to supply collection results.

## D023 — Consume upstream batch collect (norm-spec `collect/v2`) and pin `0.2.0-rc.1`

**Decision.** WS3 migrates the WS2 merge upstream. `promptContextMulti` keeps
its bridge contract (`root`, `targets` 1–4, the
`dsh-norm-spec/prompt-context-multi/v1` result) but its implementation becomes
one upstream process call per step: `norm collect --root . --target A --target
B …` (`--batch` added for a single target) under norm-spec `collect/v2`, parsed
through the family SDK's strict `NormCollectV2Response` mirror and projected by
`MultiPromptContext::from_batch`. The per-target `collect/v1` fan-out and
`from_collections` leave the bridge; the `collect` method and single-target
`promptContext` stay on `collect/v1`. The adapter's 4-target working set (D016)
stays under the protocol cap of 8. The projection is byte-identical by the
SDK's equivalence gate (norm-adapter-sdk D002) for targets that are distinct
after upstream normalization; targets that normalize to the same directory
now collapse into one scope (norm-spec D020), where the fan-out had echoed
them as repeated scopes. TypeScript rendering, single-slot replacement, digest
mechanics, and the layout index are untouched.

The upstream pin moves deliberately from `v0.1.0-rc.1` to `v0.2.0-rc.1`
(norm-spec tag `v0.2.0-rc.1` at `173bc7506fe3564d4639e1c03cfc6e83eaf5936e`,
GitHub Pre-release, four native archives with their SHA-256, and the exact
handshake including `norm-spec/collect/v2` and `conformanceSuites`).
`productCompat` becomes `=0.2.0-rc.1`. The family SDK pin moves to
`norm-adapter-engine = "=0.2.0"` under D020's deliberate-bump rule: the `0.1.0`
compatibility mirror is `deny_unknown_fields` and rejects `conformanceSuites`,
so the SDK bump is a hard precondition of the pin bump. The pinned release
keeps the D016 archive inventory (A1 bundle only), so payload sealing and the
contract lock are unaffected. The change ships as `0.3.0`: a deliberate
compatibility-surface change is a minor version.

**Context.** norm-spec landed `collect/v2` on 2026-11-30 (D020/D021),
published `0.2.0-rc.1` on 2026-12-03, and the SDK shipped `0.2.0` the same day.
WS2 (D016) mirrored the upstream batch semantics at the projection layer, so
this migration is mechanical: one call site, one process call instead of N,
cancellation spanning one process. norm-spec's stable `v0.2.0` promotion asks
for at least one adapter to consume `0.2.0-rc.1` in a published pre-release;
this repository's stable line makes it the natural soak leg.

**Rationale.** One process call per step removes N−1 spawns and the serial
fan-out and moves merge semantics to their single owner, norm-spec, as the
repository rule requires. Keeping the bridge method shape and the projection
bytes identical leaves the TypeScript adapter, its tests, the reminder
lifecycle (D022), and the host window (D017/D021) untouched; the SDK's
byte-equivalence gate, the bridge contract tests, and the real-host E2E suite
are the verification rather than review trust. Pinning the RC rather than
waiting for stable is exactly what the upstream promotion criteria ask of an
adapter.

**Amends.** D016's "serial collect fan-out over collect v1" implementation
clause; its bridge method shape is unchanged. D003, D008, D017, D018, D021,
and D022 are unchanged. D020's SDK pin moves from `=0.1.0` to `=0.2.0` by this
decision.

**Documentation.** `docs/BRIDGE-PROTOCOL.md` (method table),
`docs/ARCHITECTURE.md` (process model), `AGENTS.md`, the README pair,
`docs/planning/status.md`, the target-context plan's WS3 section, and the
CHANGELOG `[Unreleased]` entry land in the same pull request.
