# dsh-norm-spec

DeepSeek Harness (dsh) Cordis plugin adapter for [norm-spec](https://github.com/CyanoOrg/norm-spec)
conventions: per-session `.norm` convention injection and soft post-edit
convention validation, backed by the canonical Rust engine.

## Why

Conventions only matter if they reach the agent while it works. A validated
`.norm` tree on disk is inert by itself; the common workaround — an
always-resident instruction file — spends tokens re-establishing the same
ambiguity while its effectiveness decays with distance and competing
context.

This adapter delivers convention knowledge the way a cache wants it:

> Page the conventions that apply to the current working directory into
> the agent's perception at action time, and check edits against them
> afterward.

Delivery is host-specific. On supported DSH hosts (rc.6 through the
newest verified 0.3.0-rc release, D017 as amended by D021 and D027) the
adapter publishes the current
conventions as a **required runtime-context contribution** at
`agent/pre-step` (D024). The host appends it to the session log as a
durable snapshot near the request tail that supersedes earlier
snapshots, re-emits it only when the content changes, and re-emits it
after compaction; an empty collection clears it explicitly and a failed
collection replaces it with a notice carrying the error code. Nothing
rewrites an earlier message, so the provider's cached prefix survives
scope changes. Superseded rule text stays in the history until
compaction. `delivery: "slot"` keeps the earlier single-slot reminder
(`surfaceOp` replace) for comparison and rollback. The same format and semantics run under a
different host in [pi-norm-spec](https://github.com/CyanoOrg/pi-norm-spec)
— the delivery layer is the host-specific part, and that boundary is the
point.

**Status: `0.2.5` stable, published to npm as
[`@cyanoorg/dsh-norm-spec`](https://www.npmjs.com/package/@cyanoorg/dsh-norm-spec);
`0.3.0-rc.1` is the current release candidate (`beta` dist-tag).
DSH host window: `@deepseek-ai/dsh@0.1.0-rc.6` through the newest
verified `0.3.0-rc` release (D017 as amended by D021 and D027; the rc.6
floor and the previous `0.2.2-rc.5` ceiling stay CI-verified). A host newer
than the verified ceiling installs and runs the adapter unverified.**

## Install

```bash
dsh plugin --profile web add @cyanoorg/dsh-norm-spec
```

DSH installs plugins per profile; there is no global install. The `web`
and `headless` profiles initialize from shipped templates on first use —
substitute whichever profile you boot (`dsh --profile <name>`).

That is all: the package ships a sealed upstream norm-spec payload and a
native bridge, resolved at runtime from the installed tree — no PATH
lookups, no environment variables. Platform binaries arrive through npm
`optionalDependencies` (`darwin-arm64`, `darwin-x64`, `linux-x64`,
`win32-x64`); npm selects the matching one automatically.

## What it does

- Starts one verified `dsh-norm-bridge` child per DSH agent session
  (`agent/session-start`) against a sealed upstream norm-spec payload.
- Publishes collected `.norm` conventions at `agent/pre-step` as a required
  runtime-context contribution, most-specific first (D024); the host
  materializes it as a superseding `<system-reminder>` snapshot near the
  request tail and re-emits it only when the content changes. Empty
  collection clears the context and collection failure publishes a
  notice carrying an error code. Reminders left by earlier versions are
  retired once. `delivery: "slot"` keeps the single-slot reminder that
  D022 reconciles.
- After successful `write`/`edit` tool calls, appends bounded strict
  validation feedback through `tools/post-execute` (soft feedback; never
  blocks or reverts).
- Registers native `norm_validate` / `norm_collect` / `norm_scan` tools
  and one `dsh-norm-spec` skill so the model can inspect conventions on
  demand.
- Never writes custom session event types; never falls back to a `norm`
  on `PATH`.

## Local development

```bash
# Rust gates
cargo fmt --check
cargo clippy --workspace --all-targets --all-features -- -D warnings
cargo test --workspace --all-features

# TypeScript
npm install
npm run typecheck
npm test
```

Development may override the packaged runtime resolution with
`DSH_NORM_BRIDGE` and `DSH_NORM_PAYLOAD` environment variables;
packaged installs never use them. Release procedure (five-package
publish, dist-tag policy, post-publish verification) lives in
`docs/RELEASE-SOP.md`.

## Documentation

- `docs/ARCHITECTURE.md` — Rust/TypeScript boundary and DSH host surface
- `docs/BRIDGE-PROTOCOL.md` — `dsh-norm-spec/bridge/v1` process contract
- `docs/decisions.md` — decision records D001–D023
- `docs/RELEASE-SOP.md` — release and publish procedure
- `docs/planning/status.md` — live development state
- `ROADMAP.md` — milestone plan

## License

MIT
