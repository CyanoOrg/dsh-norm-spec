# Request-scoped convention context plan

2026-12-23 · Candidate investigation and host proposal · Requires separate
decisions before changing host compatibility, the session contract or write
admission.

Extends the [reminder lifecycle plan](reminder-lifecycle-plan.md) and
[working-scope handoff](reminder-lifecycle-plan.md#working-scope-handoff-follow-up).
D002/D008 govern durable injection and the single slot, D016/D022 govern
its current scope and reconciliation, D003 protects session integrity,
D006 governs soft validation, and D023 governs batch collection.
The existing stable and RC release criteria remain authoritative.

## Evidence at the request boundary

### Published adapter and supported host (2026-12-17)

DSH 0.2.2-rc.5 was installed with separate headless profiles for published
dsh-norm-spec 0.2.4, 0.2.5 and 0.3.0-rc.1. The fixtures used their packaged
bridge and upstream runtime, synthetic workspaces, dummy keys, and a
recording loopback endpoint. RC.1 used norm-spec 0.2.0-rc.1 and collect/v2.
The older releases used norm-spec 0.1.0-rc.1 and collect/v1.

For the control, read B then warm history with 18 deterministic files of
approximately 9.5 KiB in A. Read A again. In the switch arm read B at the
same point. A and B have identical inherited root-only rules; the active
directory set is A,B,. throughout the measured switch. Compare the actual
next request with the previous one, resolving duplicate shared references
before comparing declaration identity. The change is target recency order,
with equal ordered declaration identity per target, one full root body and
the same 1,064-byte reminder length. Tool declarations and system text
are constant.

| dsh-norm-spec 0.3.0-rc.1 wire route | Control: common message prefix / previous bytes | Switch: common message prefix / previous bytes |
| --- | ---: | ---: |
| DeepSeek-native `/v1/messages` | 186,383 / 186,384 | 725 / 186,363 |
| pi-ai GLM-compatible `/v1/chat/completions` | 189,065 / 189,066 | 3,984 / 189,045 |

Repeating both routes and controls gave the same pattern. Versions 0.2.4
and 0.2.5 showed the corresponding early-prefix change on the native
route. The switch recorded one replacement and one `request/header`
with series reason; the control recorded neither. The next unchanged
step preserved nearly all of the previous messages. The native wire
also carries a changing incremental `dsh_session_log` envelope; the
message-prefix measurement concerns the ordered model messages. These
are serialized UTF-8 byte counts. A loopback fixture cannot establish
backend cache reuse or monetary savings.

The distinct-scope fixture confirmed first direct write to B receives
B's rules after the write, explicit `norm_collect` before writing B
delivers them before the deciding write request, and shared root can
then occur twice across the tool history and the managed reminder.
Versions 0.2.5 and RC.1 retired old automatic bodies on empty and invalid
collection (distinct unavailable diagnostic for failure) and recovered
one new rule body. Version 0.2.4 retained the stale automatic body.
Explicit collect results persisted through eviction and later rule
changes. These observations extend D022's earlier compaction/resume
evidence; the 2026-12-17 suite did not retest those cases.

### Public host interfaces (2026-12-17)

A separate probe exercised DSH 0.2.2-rc.5 and then published DSH
0.3.0-rc.3 with a synthetic Cordis plugin. The latter was tested on
checksum-verified official Node 24.24.0 without installing the production
adapter into the unsupported host line. The plugin registered
`tools/pre-execute`, `tools/result`, `systemPrompt.context()` and
`llm/stream`. It recorded the following sequence on both loopback routes.

| Model request | Latest synthetic context | A and B markers anywhere in messages | B destination exists |
| --- | --- | --- | --- |
| Read A | Empty contribution | Neither | No |
| First proposed B write | A | A | No |
| Re-proposed B write after denial | B | A and B | No |
| After successful B write and clearing the contribution | Empty contribution | A and B | Yes |

The first proposed mutation returned a model-facing denial before the
tool body ran, and scheduled B's context. After the next request the
fixture re-proposed the write. The final file matched the proposed text.
The contribution used synthetic markers to test admission, so this
does not establish actual rule delivery by the adapter.

On 0.3.0-rc.3 the A-to-B switch shared 2,503 / 2,504 bytes of the previous
native message array and 5,995 / 5,996 bytes on the GLM-compatible route.
The subsequent empty contribution continued to retain both old markers.
Each primary request reached `llm/stream` frozen (envelope, message
array and messages). The evidence distinguishes semantic supersession
from physical retirement.

Official pinned references:

- [Agent loop and runtime context](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.3/packages/core/agent-loop/README.md#runtime-context-reminders).
- [Frozen request and LLM stream](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.3/docs/subsystems/llm-streaming.md#llmstream--waterfall).
- [Session surface and message projection](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.3/docs/subsystems/session.md).
- [Reconstructable requests design](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.3/.agents/notes/implemented/architecture/2026-07-05-reconstructable-requests.md).

The npm `latest` and `next` tags were both 0.3.0-rc.3 during that
probe. At the 2026-12-23 inventory, npm `latest` is 0.3.0-rc.4 and
`next` is 0.3.0-rc.5. The rc.4 [LLM documentation](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/docs/subsystems/llm-streaming.md#llmstream--waterfall)
still describes frozen loop requests. Both newer releases require actual
request verification; the supported adapter window was 0.1.0-rc.6 through 0.2.2-rc.5
under D021 at that inventory (D027, recorded 2026-12-23, extends it to the
newest verified 0.3.0-rc release). The previous temporary raw probe directories are no longer
present. This evidence summary is transcribed from the prior recorded
results; repeat the fixtures and retain durable sanitized traces before
using the numbers as a new release gate.

## Delivery choices

| Public mechanism | Lifecycle and limitations |
| --- | --- |
| `agent/pre-step` + `surfaceOp.replace` | D022 can withdraw an owned automatic rule block and preserve provenance. Replacement at an old position can change a long prefix; target recency alone can trigger it. |
| `systemPrompt.context()` | Appends a superseding durable user snapshot near the tail. Earlier snapshots remain model input after supersession. |
| `tools/pre-execute` | Can stop a recognized pending call before execution, after the model proposed its arguments. A subsequent model request is needed to deliver rules before a new decision. |
| `tools/post-execute` and `tools/result` | Can deliver validation feedback and record confirmed effects; these occur after execution. |
| `llm/stream` | Observes immutable loop requests. The documented continuation does not admit rewritten messages. |
| Session message projections | Interpret recorded changes to current message nodes, including restoring via the registered interpreter. They change existing message content, lack a request-tail context lifetime, and missing interpreters affect replay. D003 still governs this adapter. |

A stable rule block with a current target mapping toward the tail is
a worthwhile comparison arm. Its active projection must preserve
scope-specific inheritance and old rules need a verifiable exit. A
merely superseding snapshot may improve the common prefix, but grows
history and transmits old rule bodies. A request rewrite in a proxy,
monkey-patched loop, or provider wrapper outside the recorded admission
would break agreement between reconstructed and delivered requests.
Use DSH-supported APIs and a host-owned extension for the intended
lifecycle.

## Candidate host contract

DSH already distinguishes the append-only event log from its
model-visible session surface. Extend request assembly with a
host-owned replaceable context contribution, scoped to the agent and
the request, that can be provided by independent plugins. A Norm
contributor supplies the current projection from canonical collected
rules. The host assembles ordinary model messages through its normal
provider adapters, with the current context toward the request tail
where the route permits. It records sufficient immutable evidence before
dispatch to reconstruct the exact model-facing input. A path and digest
alone are insufficient if the old content cannot be recovered.

Proposed behavior for a contribution:

- Identify the owner, workspace, current work targets and ordered
  applicable declaration revisions. Consumers may supply a new complete
  contribution, a successful empty result, or a distinguishable
  unavailable result. Preserve per-target order and shared references.
- Keep the contribution outside the accumulated ordinary conversation
  messages. Replay of a prior request reconstructs the recorded
  contribution; resume and subsequent requests recollect current scope.
  Compaction cannot make a stale active automatic rule authoritative
  again. The host should own any needed durable event or reference type
  and detached replay support.
- Scope selection follows explicit work intent or confirmed operation
  boundaries. A recent read is a discovery hint. Completion of work in A
  retires A-only rules when no remaining target depends on them; starting
  B resolves B's chain. A tool result alone cannot establish work
  completion. Persist or re-establish active work intent on resume before
  recollection. Distinguish a vanished stale hint from a required target
  failure. Concurrent operations may require multiple targets.
- On rule change, target move, confirmed external mutation, new root or
  resumed work, re-resolve and recollect. Preserve whole-request errors;
  never silently reuse obsolete active rules. Cancellation must not
  publish a stale completion.
- Report/honor empty, unavailable and limit outcomes before selecting a
  mutation. Keep diagnostics and ordinary validation feedback separate
  from current rules. Explicit text collection and historical quotations
  can still be model-facing history; any claim of whole-request rule
  retirement must test those sources and summaries as well. The native
  DeepSeek log upload is a separate wire field from model messages.

This extends the existing reconstructability invariant. A new mutable
provider field or an unlogged request-transform hook is unnecessary.
The interface shape and persistence representation are upstream design
questions. Prepare a version-specific upstream proposal if the latest
host has no supported equivalent; external submission follows maintainer
review. D003's custom-event prohibition remains in force meanwhile.

## Proposed work sequence and gates

1. **Host baseline and evidence.** Verify installed host/adapter
   identities and the public seams available at each supported endpoint
   and newly released host target. On the rc.6 floor verify the supported
   D022 slot behavior. Where the host exposes newer runtime-context and
   immutable request interfaces, verify snapshot and freeze behavior.
   Keep profile, tool list, workspace, model options, dummy credentials
   and runtime pinned.
   Recreate the two fixtures above with test-owned synthetic traces.
   Investigate the official host upgrade separately under D021.
2. **Projection and prefix experiments.** Compare the shipped slot,
   stable declarations plus tail mapping, official append/supersede,
   and a supported request-scoped contribution when available. Cover
   unchanged input, reordered equal scopes, same declarations across
   different targets, distinct sibling/nested overrides, changing
   rule revisions, and old-scope removal. Include a long unchanged
   interval before switching targets. Capture actual provider messages,
   system/tool definitions, header/series state and the first differing
   byte. A success requires correct current rules and meaningful prefix
   preservation together. Provider cache counts require a separately
   authorized controlled provider run with paired order, bounded delays,
   cache namespace when supported, retry and usage evidence.
3. **Prepare before a covered write.** Evaluate a separate D006/D016
   decision for lifecycle admission, independent of interpreting prose
   as a typed hard policy. For an unknown first destination, defer the
   mutation, deliver the complete collected rules through a subsequent
   request, and require a new model decision. Establish readiness from
   evidence of the admitted model request containing the current complete
   rule chain. Bind it to the target, operation,
   rule revision and exact final tool input/effects; invalidate it on
   input or rule changes. Cover denied and cancelled work,
   same-batch read/write or multiple mutations, stale/moved paths,
   unsupported shell/custom effects and explicit collect fallback.
   Check the exact deciding request and file state before/after.
   A denial-only synthetic probe is insufficient for this gate.
4. **Scope retirement and replay.** Prove A-only automatic text leaves
   the actual next request when work leaves A, B's inherited rules are
   complete and shared ancestors appear once. Assert fresh empty,
   invalid/unavailable, limits, recovery, concurrent changes, compaction,
   retry and process-resume behavior including non-root work. Compare
   historical replay to captured request content; preserve unrelated
   conversation, audit and post-edit feedback. Keep the existing
   [lifecycle regression](reminder-lifecycle-plan.md#request-level-acceptance)
   cases. Verify layout freshness independently.
5. **Review and delivery.** Decide any new host contract, supported
   window, target/admission policy and protocol changes before
   implementing. Explicitly supersede D002/D008 if delivery is changed
   from the durable single slot to a request-only contribution. Keep
   TypeScript as event/host adaptation and use the pinned Rust engine
   and SDK for collection/projection. Run existing
   quality and packaged real-host gates with independent review of the
   candidate. Adoption and promotion are separate from the prior
   0.3.0-rc.1 release record.

The outcome sought is timely, limited rule delivery with measurable
retirement and replay. The latest verified public hooks support
pre-execution deferral and append-only supersession; the complete
request-local contribution remains a candidate host capability.
