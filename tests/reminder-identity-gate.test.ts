import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import test from "node:test";
import { setTimeout } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { Context } from "@deepseek-ai/cordis";
import { agentEvents, type Agent } from "@deepseek-ai/dsh-agent";
import { createUserMessage } from "@deepseek-ai/dsh-llm";
import {
  SESSION_FORMAT_VERSION,
  Session,
  SessionId,
  type SessionHeader,
} from "@deepseek-ai/dsh-session";
import { BridgeClient, BridgeClientError } from "../src/bridge-client.ts";
import { hostSessionEvents, pluginReminderSource, replaceSurfaceOp } from "../src/host-compat.ts";
import { renderMultiSystemReminder, type MultiPromptContextResult } from "../src/multi-prompt-context.ts";
import * as plugin from "../src/index.ts";

/**
 * D025 projection-identity gate: when the visible reminder is rewritten and
 * when it is left alone, across resume, external rewrites, availability and
 * empty-state transitions, shared-reference drift, and tool completion order.
 * Each harness waits for its bridge to be ready before the measured steps, so
 * a slow spawn cannot turn the first step into an unavailable notice.
 */
const fixture = fileURLToPath(new URL("./fixtures/fake-bridge.mjs", import.meta.url));
const ruleMarker = "DSH_NORM_SPEC_CONTEXT_MULTI_V1";

type Responder = (call: number, targets: string[]) => MultiPromptContextResult | BridgeClientError;

async function mounted(id: string, responder?: Responder, events: Parameters<typeof Session.create>[1] = []) {
  const app = new Context();
  app.plugin((await import("@deepseek-ai/dsh-system-prompt")).default);
  app.plugin((await import("@deepseek-ai/dsh-tools")).default);
  app.plugin((await import("@deepseek-ai/dsh-skill")).default);
  app.plugin(plugin, { launch: { command: process.execPath, args: [fixture, "ready"] }, bridgeIdleTtlMs: 0, delivery: "slot" });
  const sessionId = SessionId(id);
  const header = {
    version: SESSION_FORMAT_VERSION, id: sessionId, createdAt: Date.now(), cwd: tmpdir(), isSeeded: false,
  } as unknown as SessionHeader;
  const session = Session.create(sessionId, events, header);
  const agent = { session } as unknown as Agent;
  let phase: "warm" | "run" = "warm";
  let calls = 0;
  const original = BridgeClient.prototype.request;
  // The prototype is patched explicitly and restored on dispose: node:test's
  // mock tracker did not reliably restore a doubly-patched prototype here.
  if (responder !== undefined) {
    BridgeClient.prototype.request = function (
      this: BridgeClient, method: string, params: Parameters<BridgeClient["request"]>[1], signal?: AbortSignal,
    ) {
      if (method !== "promptContextMulti") return original.call(this, method, params, signal);
      const targets = (params as { targets?: string[] }).targets ?? [];
      if (phase === "warm") return Promise.resolve(context(targets));
      calls += 1;
      const answer = responder(calls, targets);
      if (answer instanceof BridgeClientError) return Promise.reject(answer);
      return Promise.resolve(answer);
    } as typeof original;
  }
  const step = async (index: number) => {
    // Assigned first: the rc.6 host-floor typings carry no modelSelection on
    // the pre-step payload, and an inline literal would trip the excess-property check.
    const payload = {
      messages: [], turn: 1, step: index, signal: new AbortController().signal,
      modelSelection: { provider: "stub", model: "stub" },
    };
    const decision = await agentEvents(app, agent).waterfall(
      "agent/pre-step", payload, () => Promise.resolve({ kind: "enter" as const, messages: [] }),
    );
    assert.equal(decision.kind, "enter");
    for (const message of decision.messages) session.append("user/message", message, { surfaceOp: "append" });
  };
  const markerEvents = (after = 0) => hostSessionEvents(session).filter((event) =>
    event.seq > after && event.type === "user/message" && JSON.stringify(event.data).includes(ruleMarker));
  const lastSeq = () => Math.max(0, ...session.surface.nodes);
  const visibleReminder = () => {
    const visible = new Set(session.surface.nodes);
    return hostSessionEvents(session).find((candidate) =>
      candidate.type === "user/message" && visible.has(candidate.seq) && JSON.stringify(candidate.data).includes(ruleMarker));
  };
  const visibleText = () => {
    const event = visibleReminder();
    assert.ok(event, "a visible reminder exists");
    const first = (event.data as { content?: Array<{ type: string; text?: string }> }).content?.[0];
    return first?.text ?? "";
  };
  /** Step until the bridge answers with rules, then start the measured phase. */
  const ready = async () => {
    for (let attempt = 0; attempt < 50 && visibleReminder() === undefined; attempt += 1) {
      await step(1);
      await setTimeout(100);
    }
    assert.ok(visibleReminder(), "the bridge serves rules before the measured steps");
    phase = "run";
    calls = 0;
    return lastSeq();
  };
  const read = (file_path: string) => app.emit("tools/result",
    { agent, name: "read", arguments: { file_path } } as never, { isError: false } as never);
  const surface = () => [...session.surface.nodes];
  const visibleNotice = (needle: string) => {
    const visible = new Set(session.surface.nodes);
    return hostSessionEvents(session).some((candidate) =>
      candidate.type === "user/message" && visible.has(candidate.seq) && JSON.stringify(candidate.data).includes(needle));
  };
  /** Overwrite the visible reminder slot with other text, as an outside writer would. */
  const overwriteSlot = (text: string) => {
    const slot = visibleReminder();
    assert.ok(slot, "a visible reminder exists");
    session.append("user/message", createUserMessage({
      content: [{ type: "text", text }], source: pluginReminderSource(plugin.name, "instructions"),
    }), { surfaceOp: replaceSurfaceOp(slot.seq), sourceEventSeqs: [slot.seq] });
  };
  const dispose = async () => {
    if (responder !== undefined) BridgeClient.prototype.request = original;
    agentEvents(app, agent).emit("agent/disposed", {});
    await (app as { dispose?: () => Promise<unknown> }).dispose?.();
  };
  return { session, step, read, ready, markerEvents, visibleText, visibleReminder, visibleNotice, surface, overwriteSlot, dispose };
}

function context(targets: string[]): MultiPromptContextResult {
  // Mirrors the engine: every convention in full once, in the first scope that
  // collects it, and as a shared marker in every later scope.
  const seen = new Set<string>();
  const scopes = targets.map((target) => {
    const wanted = [
      ...(target === "." ? [] : [`${target}/.norm`]),
      ".norm",
    ];
    const conventions = wanted.map((path) => {
      if (seen.has(path)) return { path, shared: true };
      seen.add(path);
      return { path, frontmatter: { metadata: { layer: path === ".norm" ? "root" : "module" } }, body: `# ${path}` };
    });
    return { target, conventionPaths: conventions.map((convention) => convention.path), conventions };
  });
  return {
    apiVersion: "dsh-norm-spec/prompt-context-multi/v1", root: ".", scopes,
    prompt: `${ruleMarker}\ntargets=${targets.join(",")}\nEND_${ruleMarker}`,
  };
}

const empty = (): MultiPromptContextResult => ({
  apiVersion: "dsh-norm-spec/prompt-context-multi/v1", root: ".", scopes: [], prompt: null,
});

test("D025 resume: a persisted reminder identical to the current projection is left untouched", async () => {
  // First process: reach a steady reminder, then persist the whole log.
  const first = await mounted("gate-resume-1", () => context(["docs", "."]));
  await first.ready();
  const persisted = [...hostSessionEvents(first.session)];
  await first.dispose();
  // Second process: the same log, a fresh adapter state that knows nothing yet.
  const h = await mounted("gate-resume-2", () => context(["docs", "."]), persisted);
  try {
    const base = await h.ready();
    const before = h.surface();
    await h.step(2);
    assert.deepEqual(h.surface(), before, "a persisted reminder equal to the current projection is not rewritten");
    assert.equal(h.markerEvents(base).length, 0);
  } finally {
    await h.dispose();
  }
});

test("D025 recovery: a reminder rewritten by someone else is replaced with the current projection", async () => {
  const current = context(["."]);
  const h = await mounted("gate-rewrite", () => current);
  try {
    const base = await h.ready();
    h.overwriteSlot(`${ruleMarker}\ntampered by another writer`);
    await h.step(2);
    assert.equal(h.visibleText(), renderMultiSystemReminder(current));
    assert.equal(h.markerEvents(base).length, 2, "the tampered slot is replaced exactly once");
    await h.step(3);
    assert.equal(h.markerEvents(base).length, 2, "and then left alone");
  } finally {
    await h.dispose();
  }
});

test("D025 availability: unavailable, then rules, then unchanged", async () => {
  const rules = context(["."]);
  const h = await mounted("gate-availability", (call) =>
    call === 1 ? new BridgeClientError("fake/down", "bridge down") : rules);
  try {
    const base = await h.ready();
    await h.step(2);
    assert.ok(h.visibleNotice("conventions unavailable [fake/down]"), "the unavailable notice names the failure");
    assert.equal(h.markerEvents(base).length, 0, "the rules are retired by a notice that carries no marker");
    await h.step(3);
    assert.equal(h.visibleText(), renderMultiSystemReminder(rules), "rules replace the unavailable notice");
    const surface = h.surface();
    await h.step(4);
    assert.deepEqual(h.surface(), surface, "an unchanged projection adds no event");
  } finally {
    await h.dispose();
  }
});

test("D025 empty state: rules, then empty, then rules again", async () => {
  const rules = context(["."]);
  const h = await mounted("gate-empty", (call) => (call === 1 ? empty() : rules));
  try {
    const base = await h.ready();
    await h.step(2);
    assert.equal(h.visibleReminder(), undefined, "an empty collection retires the rules with a contentless notice");
    await h.step(3);
    assert.equal(h.visibleText(), renderMultiSystemReminder(rules), "rules return when conventions exist again");
    const surface = h.surface();
    await h.step(4);
    assert.deepEqual(h.surface(), surface, "and are then left alone");
    assert.equal(h.markerEvents(base).length, 1, "the contentless retirement carries no marker; the return does");
  } finally {
    await h.dispose();
  }
});

test("D025 completion order: opposite read orders emit the same number of reminders", async () => {
  const first = await mounted("gate-order-1");
  const second = await mounted("gate-order-2");
  try {
    const base1 = await first.ready();
    const base2 = await second.ready();
    first.read("docs/guide.md"); await first.step(2);
    first.read("README.md"); await first.step(3);
    second.read("README.md"); await second.step(2);
    second.read("docs/guide.md"); await second.step(3);
    assert.equal(first.markerEvents(base1).length, 1, "docs then root: one set change, one reorder ignored");
    assert.equal(second.markerEvents(base2).length, 1, "root then docs: one no-op, one set change");
  } finally {
    await first.dispose();
    await second.dispose();
  }
});

test("D025 drift: a shared convention moving between full and reference rendering is not emitted", async () => {
  const fullFirst = context(["docs", "."]);
  const referenceFirst = context([".", "docs"]);
  assert.notEqual(renderMultiSystemReminder(fullFirst), renderMultiSystemReminder(referenceFirst), "the rendered text drifts with order");
  let call = 0;
  const h = await mounted("gate-drift", () => (call += 1) === 1 ? fullFirst : referenceFirst);
  try {
    const base = await h.ready();
    await h.step(2);
    assert.equal(h.visibleText(), renderMultiSystemReminder(fullFirst));
    await h.step(3);
    assert.equal(h.markerEvents(base).length, 1, "the drift alone does not replace the reminder");
    assert.equal(h.visibleText(), renderMultiSystemReminder(fullFirst), "the last emitted text stays visible");
  } finally {
    await h.dispose();
  }
});