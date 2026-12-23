import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import test from "node:test";
import { setTimeout } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { Context } from "@deepseek-ai/cordis";
import { agentEvents, type Agent } from "@deepseek-ai/dsh-agent";
import {
  SESSION_FORMAT_VERSION,
  Session,
  SessionId,
  type SessionHeader,
} from "@deepseek-ai/dsh-session";
import { BridgeClient } from "../src/bridge-client.ts";
import { dropVanishedHint, UPSTREAM_TARGET_NOT_FOUND } from "../src/target-tracking.ts";
import * as plugin from "../src/index.ts";

/**
 * D026: a discovery hint that no longer exists is dropped and the batch is
 * re-issued once; a confirmed target's failure keeps the whole-request result.
 */
const fixture = fileURLToPath(new URL("./fixtures/fake-bridge.mjs", import.meta.url));

test("D026 rule: only a vanished, unconfirmed discovery hint is dropped", () => {
  const confirmed = new Set([".", "docs"]);
  const failure = { code: UPSTREAM_TARGET_NOT_FOUND, path: "gone" };
  assert.deepEqual(dropVanishedHint(["gone", "."], confirmed, failure), ["."]);
  assert.equal(dropVanishedHint(["gone", "."], confirmed, { code: "dsh-norm-spec/upstream/command-failed", path: "gone" }), undefined, "other failures stand");
  assert.equal(dropVanishedHint(["gone", "."], confirmed, { code: UPSTREAM_TARGET_NOT_FOUND }), undefined, "no target named");
  assert.equal(dropVanishedHint(["gone", "."], confirmed, { code: UPSTREAM_TARGET_NOT_FOUND, path: "elsewhere" }), undefined, "not a requested hint");
  assert.equal(dropVanishedHint([".", "docs"], confirmed, { code: UPSTREAM_TARGET_NOT_FOUND, path: "docs" }), undefined, "confirmed targets stand");
  assert.equal(dropVanishedHint(["."], confirmed, { code: UPSTREAM_TARGET_NOT_FOUND, path: "." }), undefined, "the root stands");
  assert.equal(dropVanishedHint(["gone"], new Set(), { code: UPSTREAM_TARGET_NOT_FOUND, path: "gone" }), undefined, "never an empty request");
});

async function mounted(id: string, mode: string) {
  const app = new Context();
  app.plugin((await import("@deepseek-ai/dsh-system-prompt")).default);
  app.plugin((await import("@deepseek-ai/dsh-tools")).default);
  app.plugin((await import("@deepseek-ai/dsh-skill")).default);
  app.plugin(plugin, { launch: { command: process.execPath, args: [fixture, mode] }, bridgeIdleTtlMs: 0 });
  const tools = (app as unknown as { tools?: { setExecutor?: (executor: unknown) => () => void } }).tools;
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
  const requests: string[][] = [];
  const original = BridgeClient.prototype.request;
  BridgeClient.prototype.request = function (
    this: BridgeClient, method: string, params: Parameters<BridgeClient["request"]>[1], signal?: AbortSignal,
  ) {
    if (method === "promptContextMulti") requests.push([...((params as { targets?: string[] }).targets ?? [])]);
    return original.call(this, method, params, signal);
  } as typeof original;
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
  };
  const contribution = async () => {
    const assembly = await app.systemPrompt.assemble({ scope: agent as never });
    return assembly.contexts.find((candidate) => candidate.name === plugin.CONTRIBUTION_CONTEXT_NAME)?.text ?? "";
  };
  const ready = async () => {
    for (let attempt = 0; attempt < 50 && (await contribution()) === ""; attempt += 1) {
      await step(1);
      await setTimeout(100);
    }
    assert.notEqual(await contribution(), "", "the bridge serves a contribution before the measured steps");
    requests.length = 0;
  };
  const read = (file_path: string) => app.emit("tools/result",
    { agent, name: "read", arguments: { file_path } } as never, { isError: false } as never);
  /** Run the registered norm_collect tool the way the host would. */
  const collect = async (target: string) => {
    const definition = (app as unknown as { tools: { get: (name: string) => { execute: (args: unknown, exec: unknown) => Promise<unknown> } } }).tools.get("norm_collect");
    return definition.execute({ target }, { agent, signal: new AbortController().signal, rootCallId: "probe", token: "probe" });
  };
  const dispose = async () => {
    BridgeClient.prototype.request = original;
    agentEvents(app, agent).emit("agent/disposed", {});
    await (app as { dispose?: () => Promise<unknown> }).dispose?.();
  };
  return { step, read, collect, ready, contribution, requests, dispose };
}

test("D026: a vanished discovery hint is dropped and the batch is re-issued once", async () => {
  const h = await mounted("stale-hint", "vanishing-target");
  try {
    await h.ready();
    h.read("gone/note.md");
    await h.step(2);
    assert.match(await h.contribution(), /targets=\./, "rules arrive after the re-issue");
    assert.doesNotMatch(await h.contribution(), /unavailable/);
    assert.deepEqual(h.requests, [["gone", "."], ["."]], "one failing request, one re-issue without the vanished hint");
    await h.step(3);
    assert.deepEqual(h.requests.at(-1), ["."], "the vanished hint stays dropped");
  } finally {
    await h.dispose();
  }
});

test("D026: a second vanish in the same step keeps the whole-request failure", async () => {
  const h = await mounted("stale-two", "vanishing-two");
  try {
    await h.ready();
    h.read("gone1/note.md");
    h.read("gone2/note.md");
    await h.step(2);
    assert.ok((await h.contribution()).includes(".norm conventions unavailable [dsh-norm-spec/upstream/target-not-found]."), "the second vanish is surfaced");
    assert.deepEqual(h.requests, [["gone2", "gone1", "."], ["gone2", "."]], "exactly one re-issue");
  } finally {
    await h.dispose();
  }
});

test("D026: an explicitly collected target is confirmed and its failure stands", async () => {
  const h = await mounted("stale-confirmed", "vanishing-docs");
  try {
    await h.ready();
    const collected = await h.collect("docs");
    assert.match(JSON.stringify(collected), /"ok":true/);
    h.read("docs/guide.md");
    await h.step(2);
    assert.ok((await h.contribution()).includes("unavailable [dsh-norm-spec/upstream/target-not-found]"), "a confirmed target's failure is surfaced");
    assert.deepEqual(h.requests, [["docs", "."]], "the confirmed target is not dropped");
  } finally {
    await h.dispose();
  }
});
