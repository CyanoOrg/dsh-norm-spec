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
import { hostSessionEvents, pluginReminderSource } from "../src/host-compat.ts";
import { renderContribution, type MultiPromptContextResult } from "../src/multi-prompt-context.ts";
import * as plugin from "../src/index.ts";

/**
 * D024 tail-snapshot delivery (the default): the adapter publishes the current
 * projection as a required runtime-context contribution and never writes a
 * reminder slot. The host owns the superseding snapshot near the request tail.
 */
const fixture = fileURLToPath(new URL("./fixtures/fake-bridge.mjs", import.meta.url));
const ruleMarker = "DSH_NORM_SPEC_CONTEXT_MULTI_V1";

type Responder = (call: number, targets: string[]) => MultiPromptContextResult | BridgeClientError;

function context(targets: string[]): MultiPromptContextResult {
  const scopes = targets.map((target) => ({
    target,
    conventionPaths: [`${target}/.norm`],
    conventions: [{ path: `${target}/.norm`, frontmatter: { metadata: { layer: "module" } }, body: `# ${target}` }],
  }));
  return {
    apiVersion: "dsh-norm-spec/prompt-context-multi/v1", root: ".", scopes,
    prompt: `${ruleMarker}\ntargets=${targets.join(",")}\nEND_${ruleMarker}`,
  };
}
const empty = (): MultiPromptContextResult => ({
  apiVersion: "dsh-norm-spec/prompt-context-multi/v1", root: ".", scopes: [], prompt: null,
});

async function mounted(id: string, responder?: Responder) {
  const app = new Context();
  app.plugin((await import("@deepseek-ai/dsh-system-prompt")).default);
  app.plugin((await import("@deepseek-ai/dsh-tools")).default);
  app.plugin((await import("@deepseek-ai/dsh-skill")).default);
  app.plugin(plugin, { launch: { command: process.execPath, args: [fixture, "ready"] }, bridgeIdleTtlMs: 0 });
  // 0.2.1+ host line: prompt assembly consults the selected tool executor
  // (conditional tools); the rc.6 floor has no executor concept, so the
  // capability is probed and a minimal executor registered (D021).
  const tools = (app as unknown as {
    tools?: { setExecutor?: (executor: unknown) => () => void };
  }).tools;
  if (typeof tools?.setExecutor === "function") {
    tools.setExecutor({
      describe: () => ({ schemas: [], knownNames: [] }),
      execute: async () => ({ results: [], additionalContexts: [], concluded: false }),
    });
  }
  const sessionId = SessionId(id);
  const header = {
    version: SESSION_FORMAT_VERSION, id: sessionId, createdAt: Date.now(), cwd: tmpdir(), isSeeded: false,
  } as unknown as SessionHeader;
  const session = Session.create(sessionId, [], header);
  const agent = { session } as unknown as Agent;
  let phase: "warm" | "run" = "warm";
  let calls = 0;
  const original = BridgeClient.prototype.request;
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
    const payload = {
      messages: [], turn: 1, step: index, signal: new AbortController().signal,
      modelSelection: { provider: "stub", model: "stub" },
    };
    const decision = await agentEvents(app, agent).waterfall(
      "agent/pre-step", payload, () => Promise.resolve({ kind: "enter" as const, messages: [] }),
    );
    assert.equal(decision.kind, "enter");
    for (const message of decision.messages) session.append("user/message", message, { surfaceOp: "append" });
    return decision;
  };
  const assembly = async () => app.systemPrompt.assemble({ scope: agent as never });
  const contribution = async () => {
    const section = (await assembly()).contexts.find((candidate) => candidate.name === plugin.CONTRIBUTION_CONTEXT_NAME);
    return section?.text ?? "";
  };
  const ownedMessages = () => hostSessionEvents(session).filter((event) =>
    event.type === "user/message" && JSON.stringify(event.data).includes("dsh-norm-spec"));
  const visibleTexts = () => {
    const visible = new Set(session.surface.nodes);
    return hostSessionEvents(session).filter((event) => event.type === "user/message" && visible.has(event.seq))
      .map((event) => JSON.stringify(event.data));
  };
  const ready = async () => {
    for (let attempt = 0; attempt < 50 && (await contribution()) === ""; attempt += 1) {
      await step(1);
      await setTimeout(100);
    }
    assert.notEqual(await contribution(), "", "the bridge serves a contribution before the measured steps");
    phase = "run";
    calls = 0;
  };
  const read = (file_path: string) => app.emit("tools/result",
    { agent, name: "read", arguments: { file_path } } as never, { isError: false } as never);
  const appendLegacySlot = (text: string) => session.append("user/message", createUserMessage({
    content: [{ type: "text", text }], source: pluginReminderSource(plugin.name, "instructions"),
  }), { surfaceOp: "append" });
  const dispose = async () => {
    if (responder !== undefined) BridgeClient.prototype.request = original;
    agentEvents(app, agent).emit("agent/disposed", {});
    await (app as { dispose?: () => Promise<unknown> }).dispose?.();
  };
  return { session, step, read, ready, contribution, assembly, ownedMessages, visibleTexts, appendLegacySlot, dispose };
}

test("D024: the projection is served as runtime context and no reminder slot is written", async () => {
  const h = await mounted("tail-basic");
  try {
    await h.ready();
    assert.match(await h.contribution(), /targets=\./);
    assert.deepEqual(h.ownedMessages(), [], "the adapter never appends an owned reminder message");
    h.read("docs/guide.md");
    const decision = await h.step(2);
    assert.deepEqual(decision.messages, [], "the pre-step decision adds no message");
    assert.match(await h.contribution(), /targets=docs,\./, "the context follows the target set");
    const before = await h.contribution();
    h.read("README.md");
    await h.step(3);
    assert.equal(await h.contribution(), before, "a reorder re-renders nothing: the identity is unchanged (D025)");
    assert.deepEqual(h.ownedMessages(), []);
  } finally {
    await h.dispose();
  }
});

test("D024: a pre-D024 slot is retired once and the rules live on in the context", async () => {
  const h = await mounted("tail-legacy");
  try {
    await h.ready();
    h.appendLegacySlot(`<system-reminder>${ruleMarker}\nlegacy slot reminder\n</system-reminder>`);
    await h.step(2);
    assert.ok(h.visibleTexts().some((text) => text.includes("Superseded .norm reminder")), "the legacy slot is replaced by a contentless notice");
    assert.ok(!h.visibleTexts().some((text) => text.includes("legacy slot reminder")), "the legacy text is no longer visible");
    assert.match(await h.contribution(), /targets=\./);
  } finally {
    await h.dispose();
  }
});

test("D024: an unavailable bridge publishes an explicit notice; an empty projection clears the context", async () => {
  const rules = context(["."]);
  const h = await mounted("tail-states", (call) =>
    call === 1 ? new BridgeClientError("fake/down", "bridge down") : call === 2 ? empty() : rules);
  try {
    await h.ready();
    await h.step(2);
    assert.match(await h.contribution(), /^\.norm conventions unavailable \[fake\/down\]\.$/);
    await h.step(3);
    assert.equal(await h.contribution(), "", "an empty projection contributes nothing, so the host clears its context");
    await h.step(4);
    assert.equal(await h.contribution(), renderContribution(rules));
    assert.deepEqual(h.ownedMessages(), [], "none of these transitions writes an owned message");
  } finally {
    await h.dispose();
  }
});

test("D024: a rule body with template braces is served literally and never breaks rendering", async () => {
  // The bridge renders bodies into the prompt; a body with braces surfaces there.
  const braces = (targets: string[]): MultiPromptContextResult => ({
    ...context(targets),
    scopes: context(targets).scopes.map((scope) => ({
      ...scope,
      conventions: scope.conventions.map((convention) => ({ ...convention, body: "# use {{file_path}} here" })),
    })),
    prompt: `${ruleMarker}
targets=${targets.join(",")}
# use {{file_path}} here
END_${ruleMarker}`,
  });
  const h = await mounted("tail-braces", () => braces(["."]));
  try {
    await h.ready();
    await h.step(2);
    // rc.6 neutralizes the braces in the served text; the 0.2.0 line keeps them literal.
    assert.ok((await h.contribution()).includes("file_path"), "the rule body reaches the context");
    // The host's renderer is the component that used to throw on them; probe it
    // dynamically because the rc.6 floor exports a different surface.
    const render = (await import("@deepseek-ai/dsh-system-prompt") as unknown as {
      renderContextSections?: (input: unknown) => Array<{ name: string; text: string }>;
    }).renderContextSections;
    if (render !== undefined) {
      const own = render(await h.assembly()).find((section) => section.name === plugin.CONTRIBUTION_CONTEXT_NAME);
      assert.ok(own !== undefined, "the contribution renders without throwing on the braces");
      assert.ok(own.text.includes("file_path"), "the rendered snapshot carries the rule body");
    }
  } finally {
    await h.dispose();
  }
});

test("D024: each session's context carries its own projection", async () => {
  const a = await mounted("tail-session-a");
  const b = await mounted("tail-session-b");
  try {
    await a.ready();
    await b.ready();
    a.read("docs/guide.md");
    await a.step(2);
    assert.match(await a.contribution(), /targets=docs,\./);
    assert.match(await b.contribution(), /targets=\.\n/, "session B keeps its own projection");
  } finally {
    await a.dispose();
    await b.dispose();
  }
});
