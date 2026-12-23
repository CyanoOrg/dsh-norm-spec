# Roadmap

## 0.1 — Initial Rust-backed DSH plugin

### Alpha

- Repository governance, architecture, and bridge contracts (done 2026-08-15).
- Rust engine + bridge forked from pi-norm-spec with the dsh-norm-spec
  namespace (done 2026-08-15, 16 tests green).
- Thin TypeScript Cordis plugin: bridge lifecycle, pre-step convention
  injection, post-edit validation feedback (done 2026-08-15).
- Single-slot convention replacement via session surface replace
  (D008, done 2026-08-15): at most one convention reminder on the
  surface, superseded in place when collected conventions change;
  step-level E2E verified replacement against the real host.
- Native tools `norm_validate` / `norm_collect` / `norm_scan`.
- TS test suite with a fake-bridge fixture.
- Real DSH rc.6 host verification: plugin loads from `cordis.yml`, one
  session against a sample `.norm` project, injection and validation
  observed.
- Local-only distribution story: `DSH_NORM_BRIDGE` + `DSH_NORM_PAYLOAD`
  environment resolution (no `PATH` fallback).

### Beta — SHIPPED 2026-08-17 (0.1.0-beta.2)

- Packaged distribution following pi-norm-spec D012: platform-optional npm
  packages bundling the sealed upstream payload and bridge binary.
  Shipped as the five @cyanoorg packages (D011), beta.1 rehearsal
  2026-08-16, beta.2 (registry-installable) 2026-08-17; P4 registry E2E
  verified zero-modification against published beta.2.
- Release manifests binding package version, source revision, and the exact
  upstream release asset.
- Public repository + hosted CI (unblocked by D011 superseding D004's
  publication-deferral trigger; CI green and required by main-quality).

### Stable — SHIPPED 2026-08-18 (0.1.0)

- Version-only promotion from beta.2 (staging smoke re-run green per
  the 2026-08-17 incident lesson), signed tag `v0.1.0`, human publish
  without `--tag` so `latest` landed on stable across all five
  packages, P4 registry E2E green against the published 0.1.0, public
  README pass.

## 0.2 — Adapter convergence and enforcement prerequisites

- Host Adapter SDK convergence with pi-norm-spec: **shipped** — the
  extraction became the family SDK `norm-adapter-engine`
  (norm-adapter-sdk D001, extracted from this repository's 0.2.1); this
  repository swapped onto it as `=0.1.0` (D020), closing the WS-D plan.
- Enforcement reopened only under D006's prerequisites.

Shipped in 0.2.0 (2026-09-03): directory-scoped convention paging
restored (D013), bridge scan and layout-index surfaces (D014/D015), and
bounded multi-target context (D016). Enforcement prerequisites are
unchanged.

Shipped in 0.2.1 (2026-10-01): DSH host compat window through
0.2.0-rc.2 (D017) — dual-arm peer range, dev/CI line lift, the
host-compat seam restoring the D008 injection on 0.2.0 hosts (H9),
and a CI `host-floor` guard; the E2E harness moved to the dsh 0.2.0
Messages SSE protocol.

Shipped in 0.2.2 (2026-10-29): per-session layout index (D018,
Amends D015's global registration — the cross-session misbinding
incident) and bridge idle recycling with request leases (D019).

Shipped in 0.2.3 (2026-10-29): the WS-D closing swap (D020) — the
engine-side merge/projection now comes from the family SDK
`norm-adapter-engine` =0.1.0 with byte-stable output.

Shipped in 0.2.4 (2026-11-25): DSH host compat window through
0.2.2-rc.5 (D021, amends D017's ceiling) — dev/CI line lift to the
installed host, Node 24 CI, and test-fixture-only adaptation (the
required `modelSelection` on pre-step payloads; a probed tool executor
for 0.2.1+-line prompt assembly). Production code unchanged.

Shipped in 0.2.5 (2026-11-27): D022 retires old convention text when
collection returns empty or fails and restores the current reminder
when its visible slot disappears. The lifecycle plan also documents
when a workflow needs explicit collection before a write.
[Reminder lifecycle plan](docs/planning/reminder-lifecycle-plan.md)

Note: single-slot convention replacement — the bounded-occupancy
follow-up approved in D008 — was implemented and verified on
2026-08-15 and has shipped in every published version since
`0.1.0-beta.1`; it is recorded under Alpha above, not scheduled here.

## 0.3 — Upstream batch collect

Release candidate `0.3.0-rc.1` (published 2026-12-05 under the `beta` dist-tag):
multi-target context consumes one norm-spec `collect/v2` process call per
step through the family SDK `=0.2.0`, byte-identical to the former fan-out
for distinct normalized targets (D023); the upstream pin moves to norm-spec
`v0.2.0-rc.1`. Stable `0.3.0` follows the RC soak; `0.2.5` remains the
published stable line meanwhile.

## 0.4 — Prefix-stable convention delivery

Release candidate `0.4.0-rc.1` prepared 2026-12-24 on
`chore/promote-0.4.0-rc.1` as a first cut stacked on the feature pull
requests, to be re-cut from `main` once they land: prefix-stable
tail-snapshot delivery (D024), projection-identity gating (D025),
stale-target re-resolution (D026), and the host window through the newest
verified `0.3.0-rc` release (D027). Scope completion retirement and
first-write preparation remain proposals and are not part of this candidate.
Publication under the `beta` dist-tag is the maintainer's checkpoint.

Goal: stop convention delivery from invalidating the cached request prefix
on target changes while keeping D022 retirement and the D023 batch path.
Decisions D024–D027 were recorded on 2026-12-23 (tail-snapshot delivery,
deterministic projection, stale-target re-resolution, and the host window
through the newest verified 0.3.0-rc amending D021); their implementation is
in the 0.4.0-rc.1 candidate above.
[Execution plan](docs/planning/request-delivery-execution-plan.md)

## Beyond

- Candidate lifecycle work: reproduce the prefix/first-write evidence,
  evaluate a supported replayable request-context contribution with DSH,
  and separately decide scoped write preparation. Preserve D022's verified
  retirement behavior and qualify new host versions deliberately.
  [Request-context plan](docs/planning/request-context-projection-plan.md)
- Track upstream Discussion #1584 (session event registration surface);
  revisit D003 only if it ships. An upstream ephemeral injection channel
  would add a second delivery mode alongside the durable single-slot
  (D008 watch item, rc.7+; the single-slot mode itself is superseded by
  D024's tail snapshots for 0.4.0).
- Watch the DSH plugin ecosystem (`dsh-plugin` topic) for injection-pattern
  evolution that D002 should track.
