# AGENTS.md

Entry point for humans and agents working on dsh-norm-spec.

## Purpose

dsh-norm-spec is the DeepSeek Harness (DSH) adapter for the canonical Rust
norm-spec engine. It provides per-session convention injection and post-edit
convention validation as a Cordis plugin, without becoming a second `.norm`
implementation.

DSH loads Cordis plugins as TypeScript. This repository is therefore
intentionally hybrid:

- Rust owns policy evaluation and the bridge protocol.
- TypeScript owns DSH event adaptation (Cordis `ctx.on` / `ctx.tools`).
- norm-spec owns parsing, collection, schema validation, and format
  semantics.

## Current state

Version `0.2.5` is the published stable release; `0.3.0-rc.1` is the
published release candidate under the `beta` dist-tag (2026-12-05; WS3,
D023). `0.4.0-rc.1` is prepared on `chore/promote-0.4.0-rc.1` (D024–D027)
and not yet published; that branch is stacked on the feature pull requests
and is re-cut from `main` once they land. Publication is the maintainer's
checkpoint. Convention delivery defaults to a superseding tail snapshot (D024,
D025): a required runtime-context contribution that the host re-emits
only when the order-insensitive projection changes; `delivery: "slot"`
keeps the D022 single-slot reminder. The family-SDK
engine convergence shipped in 0.2.3 (D020).
The repository was bootstrapped 2026-08-15 by forking the verified
pi-norm-spec bridge (D001). Public at CyanoOrg/dsh-norm-spec under D010
governance; DSH host compat window `0.1.0-rc.6` through the newest
verified `0.3.0-rc` release (D017; ceiling amended by D021, then D027 —
`0.3.0-rc.5` verified 2026-12-24), with the rc.6 floor CI-verified via the
`host-floor` job, the previous `0.2.2-rc.5` ceiling via `host-previous`, and
the dev line at `0.3.0-rc.5`.
The engine-side merge/projection is owned by the family SDK
`norm-adapter-engine` (`=0.2.0`, D020; bumped by D023). Multi-target
context is one upstream `collect/v2` process call per step against the
pinned norm-spec `v0.2.0-rc.1` payload (`productCompat` `=0.2.0-rc.1`, D023).

Read first:

- `docs/planning/status.md` for live state.
- `docs/ARCHITECTURE.md` for code boundaries.
- `docs/BRIDGE-PROTOCOL.md` for the process contract.
- `docs/decisions.md` for immutable decisions.

## Common commands

```bash
cargo fmt --check
cargo clippy --workspace --all-targets --all-features -- -D warnings
cargo test --workspace --all-features
cargo doc --workspace --no-deps
npm install
npm run typecheck
npm test
```

## Sources of truth

| Concern | Source of truth |
|---|---|
| project workflow and quality gates | `AGENTS.md` |
| adapter architecture | `docs/ARCHITECTURE.md` |
| TypeScript/Rust process protocol | `docs/BRIDGE-PROTOCOL.md` |
| rationale | `docs/decisions.md` |
| milestones | `ROADMAP.md` |
| shipped changes | `CHANGELOG.md` |
| in-flight state | `docs/planning/status.md` |
| bridge protocol verification | `tests/contract/` and bridge tests |
| `.norm` format and semantics | upstream `norm-spec` |

## Work loop

plan → decide → implement → test → review → merge → archive → release
review → release.

Non-trivial scope, protocol, enforcement, security, or distribution
decisions require a decision record before implementation. A green
regression suite is a merge gate, not proof that a release is complete.
Every user-visible `feat:`/`fix:` change adds its CHANGELOG entry under
`[Unreleased]` in the same PR; a promotion PR only promotes the section
to a version heading with the release date. Non-trivial PRs receive an
independent review pass (separate reviewer, written report) before
human review.

## Branching and commits

Use trunk-based development. `main` stays releasable. Use short-lived
`feat/*`, `fix/*`, `docs/*`, `refactor/*`, `test/*`, and `chore/*`
branches. Bootstrap commits may land directly on `main`; subsequent
non-trivial work uses a short-lived branch. `main` requires linear
history (the `main-integrity` ruleset rejects merge commits, observed
2026-10-29): resolve a branch's overlap with promoted `main` by
rebasing, never by merging `main` into the branch.

Use Conventional Commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`,
`chore:`, `perf:`, `build:`, and `ci:`. Each commit has one semantic
purpose. Stage files explicitly; never use `git add -A`. Run
`git diff --cached --check` before committing.

## Versioning and releases

dsh-norm-spec has independent Semantic Versioning starting at
`0.1.0-alpha.1`. Forked code from pi-norm-spec carries this repository's
identity (D005).

- Release tag: `vX.Y.Z` on `main`.
- Rust workspace and npm package versions must match in a release commit.
- Commit both `Cargo.lock` and `package-lock.json`.
- Pin the Rust development toolchain and define MSRV before public alpha.
- Declare compatible norm-spec product and machine protocol ranges
  explicitly.
- Distribution follows D011: five @cyanoorg packages, first public
  version 0.1.0-beta.1, human-only publication.

## Rust rules

- Forbid unsafe code workspace-wide unless an explicit audited decision
  says otherwise.
- `dsh-norm-engine` owns framework-neutral policy decisions over
  normalized upstream data.
- `dsh-norm-bridge` owns JSON/JSONL framing and process lifecycle.
- Libraries do not exit the process, write terminal output, or hide
  failures.
- Production code avoids `unwrap` and `expect` for recoverable failures.
- Structured outputs are versioned and deterministic.

## TypeScript rules

- Keep `src/` thin: event registration, input projection, bridge calls,
  cancellation, and user-facing messages only.
- Do not parse YAML, walk `.norm` inheritance, validate schemas, or
  duplicate policy evaluation in TypeScript.
- Use strict TypeScript with no implicit `any`.
- Never swallow bridge errors or convert them into an empty active
  ruleset.

## DSH-specific rules

- Never append custom session event types (D003; upstream Discussion
  #1584).
- Model-visible output uses standard user messages and tool results only.
- The plugin must boot and fail visibly when the sealed runtime payload
  is missing; no `PATH` fallback.
