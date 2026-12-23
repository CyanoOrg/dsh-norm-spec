# Architecture

## Boundary

dsh-norm-spec is a hybrid package because DeepSeek Harness (DSH) loads
Cordis plugins as TypeScript. Rust owns computation; TypeScript owns host
adaptation.

```text
DSH Cordis plugin (ctx)
      │
      ▼
src/index.ts (apply)         event mapping, cancellation, UI
      │ JSON/JSONL over stdio
      ▼
dsh-norm-bridge              process protocol and lifecycle
      ├──────────────────────► bundled norm executable
      │                        collect, validate, compatibility
      │                                  │
      │                                  │ normalized machine responses
      ▼                                  ▼
dsh-norm-engine              prompt context; future typed policy
```

## Host surface (DSH rc.6 through the newest verified 0.3.0-rc release, D017 window with the ceiling amended by D021 and D027; cross-line access concentrated in `src/host-compat.ts`)

The plugin adapts five DSH surfaces:

| Surface | Mode | dsh-norm-spec use |
|---|---|---|
| `agent/session-start` | emit | Start the session-scoped bridge child |
| `agent/pre-step` | waterfall | Inject the collected `.norm` prompt context |
| `tools/result` | emit | Track the active target from read/write/edit paths |
| `tools/post-execute` | waterfall | Post-edit validation feedback on write/edit |
| `ctx.tools.register` | — | `norm_validate` / `norm_collect` / `norm_scan` native tools |

Convention delivery (D024) publishes the current projection as a required
runtime-context contribution. At each entering pre-step the adapter collects
the bounded target set and updates that contribution; the host materializes it
as a durable user-role snapshot near the request tail whose text supersedes
earlier snapshots, re-emits it only when the text changes, and re-emits it
after compaction shadowed it. An empty projection clears the context
explicitly; a collection failure publishes an unavailable notice with the error
code. Superseded rule bodies remain in history until compaction: the adapter
claims semantic supersession, not physical retirement.

The bounded target set is a recency list of discovery hints (D016). A hint
that no longer exists is dropped and the batch re-issued once (D026); the
session root and any target the model collected explicitly through
`norm_collect` are confirmed, join the request set, and keep the engine's
whole-request failure. The bridge reports an upstream missing target as
`dsh-norm-spec/upstream/target-not-found` with the target path.

`delivery: "slot"` keeps the pre-D024 idiom for comparison and rollback:
one durable user-role `<system-reminder>` slot with a typed source that
D022 reconciles against fresh collection and the visible surface at each
entering step, rewritten only when the projection identity changes or the
visible text is no longer what the adapter last wrote (D025); an empty
collection retires it with a contentless notice and a failure uses an
unavailable notice with the error code, each citing the shadowed event.

## Hard constraint: no custom session event types

DSH Discussion #1584 (rc.6): `dsh-session` validates persisted logs against
a static list of known event types. A plugin appending a custom session
event makes the entire session log unloadable. dsh-norm-spec therefore:

- never calls `session.append` with a custom type;
- keeps all model-visible output in standard user messages and tool
  results;
- reports unavailable convention context in a standard user notice.

## `dsh-norm-engine`

Adapter-local shell over the family SDK `norm-adapter-engine` (exact pin
`=0.2.0`, D020; bumped by D023): this crate supplies the compile-time `DSH_IDENTITY` —
product namespace, machine API ids, and prompt markers — and re-exports
the shared merge/projection surface under unchanged names. The shared
engine consumes normalized, versioned norm-spec data and calculates
active prompt context (single- and multi-target, layout index); neither
parses YAML or traverses `.norm` inheritance. The projection remains
`dsh-norm-spec/prompt-context/v1`: deterministic, bounded, complete
normalized frontmatter and Markdown body for every collected convention,
most-specific-first, failing rather than truncating. `upstream_pin.rs`,
`RuntimeIdentity`, and `BRIDGE_API_VERSION` stay adapter-local.

## `dsh-norm-bridge`

Versioned JSON/JSONL framing between Node.js and Rust under the
`dsh-norm-spec/bridge/v1` identifier. It owns request correlation,
protocol errors, cancellation, and process-level diagnostics. It invokes
the verified upstream `norm` CLI rather than linking norm-spec crates.
Protocol shape mirrors `pi-norm-spec/bridge/v1` (methods: status,
collect, promptContext, validate, cancel, shutdown) with the
`dsh-norm-spec` error-code namespace; see docs/BRIDGE-PROTOCOL.md. Multi-target
context is one upstream process call per step (D023): `promptContextMulti`
runs `norm collect --target … --target …` under `norm-spec/collect/v2` and
projects the response through the SDK's `from_batch`, byte-identical to the
former per-target `collect/v1` fan-out for targets distinct after upstream
normalization (repeats collapse into one scope, norm-spec D020); the
single-target `collect` and `promptContext` methods stay on `collect/v1`.

The bridge is forked from pi-norm-spec's `pi-norm-bridge`/`pi-norm-engine`
with mechanical namespace renaming (pi-norm-spec → dsh-norm-spec, prompt
context API id, error-code prefixes). The engine-side merge/projection
converged on the family SDK `norm-adapter-engine` (D020; extracted from
this repository's 0.2.1 by norm-adapter-sdk D001) — bridge, sealing,
upstream pin, and host injection stay adapter-local, and adapter
divergence is recorded in docs/decisions.md.

## Upstream runtime

The adapter consumes norm-spec through its CLI machine boundary (D005
pattern). The pinned payload is norm-spec `v0.2.0-rc.1` (D023); its archive
inventory is unchanged from the first payload line, so sealing and the
contract lock are unchanged. Compatibility discovery is mandatory before collect or validate
output is trusted. Distribution bundles the sealed upstream payload with
the bridge binary in one npm package (no platform matrix in the first
local milestone; platform packages follow the pi-norm-spec D012 pattern
when publishing).

## TypeScript plugin

`src/index.ts` exports `apply(ctx, config)` and stays thin: event
registration, input projection, bridge calls, cancellation, and
user-facing messages only. It never parses `.norm`, walks inheritance,
validates schemas, or duplicates policy evaluation. Bridge failures are
visible and never become an empty convention set.

## Enforcement boundary

Mirrors pi-norm-spec D010: the hard-enforcement subset is empty. No
blocking `tools/pre-execute` deny is registered from prose `.norm`
declarations. Prompt context is guidance; post-edit validation is soft
feedback. `tools/pre-execute` guard APIs exist in DSH but require a
closed typed operation-policy declaration upstream, which does not exist
yet.

## Process model

One persistent `dsh-norm-bridge` child per DSH agent session. Started on
session creation (host-line creation event via the compat seam), waits
for the versioned `ready` event, shut down on plugin disposal. Idle
recycling (D019): a bridge with no lease, queued validation, or activity
for `bridgeIdleTtlMs` (default 10 minutes) is shut down and lazily
restarted on next use — lifecycle management, not failure fallback.
Failure policy unchanged (pi-norm-spec D008): malformed frame, startup
failure, unexpected EOF, or non-zero exit rejects pending work and
becomes visible state; after a failed start the plugin never silently
retries.
