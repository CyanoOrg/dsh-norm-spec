/**
 * Request-level prefix measurement for convention delivery on a real DSH host.
 *
 * Two arms run the same scripted session against a recording loopback provider:
 * read B, warm the history with 18 deterministic files in A (about 9.5 KiB each),
 * then read A again (control) or B again (switch). A and B inherit the same root
 * rule and carry one distinct marker each, so the switch changes only the target
 * recency order. Each request's serialized message array is compared with the
 * previous one; the session log is read back for reminder replacements and
 * request headers.
 *
 * Set DSH_NORM_BRIDGE and DSH_NORM_PAYLOAD to a verified local runtime
 * (scripts/build-local-runtime.sh). DSH_BIN selects the host binary (default
 * dsh). DSH_E2E_ROUTE selects the wire route: `native` (dsh-llm-deepseek,
 * /v1/messages, default) or `openai` (dsh-llm-pi-ai, /chat/completions).
 * DSH_E2E_DELIVERY selects the adapter's delivery mechanism (D024):
 * §tail-snapshot§ (default) or §slot§ (the pre-D024 single slot). A third arm,
 * §growth§, reads a directory with its own .norm so the projection genuinely
 * changes. DSH_E2E_TRACE_DIR keeps the sanitized traces (synthetic workspace
 * content only); by default they are removed. The suite asserts, per delivery:
 * D025 (G2) — a target reorder adds no replacement and keeps the prefix; and for
 * §tail-snapshot§ D024 (G3) — a declaration change is delivered by a superseding
 * tail snapshot that keeps at least 99.5% of the prefix. The pre-D025 arm S
 * baseline is recorded in docs/planning/request-delivery-execution-plan.md.
 */
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const bridge = process.env.DSH_NORM_BRIDGE;
const payload = process.env.DSH_NORM_PAYLOAD;
assert.ok(bridge && bridge.startsWith("/"), "DSH_NORM_BRIDGE must be an absolute executable path");
assert.ok(payload && payload.startsWith("/"), "DSH_NORM_PAYLOAD must be an absolute payload path");
const route = process.env.DSH_E2E_ROUTE ?? "native";
assert.ok(route === "native" || route === "openai", "DSH_E2E_ROUTE must be native or openai");
const delivery = process.env.DSH_E2E_DELIVERY ?? "tail-snapshot";
assert.ok(delivery === "tail-snapshot" || delivery === "slot", "DSH_E2E_DELIVERY must be tail-snapshot or slot");
const plugin = fileURLToPath(new URL("../src/index.ts", import.meta.url));
const WARM_FILES = 18;
const MARK = { root: "PREFIX_ROOT_BODY", A: "PREFIX_A_BODY", B: "PREFIX_B_BODY", C: "PREFIX_C_BODY" };

const normFile = (layer, description, title, body) => [
  "---", "metadata:", "  layer: " + layer, "  profile: " + layer, "  scope: ./", '  version: "1.0"',
  "  description: " + description, "---", "", "# " + title, "", body, "",
].join("\n");

function modelReply(toolInput, index, openAi) {
  const tool = toolInput !== undefined;
  if (openAi) {
    const delta = tool ? { tool_calls: [{ index: 0, id: "probe_" + index, type: "function", function: { name: "read", arguments: JSON.stringify(toolInput) } }] } : { content: "Done." };
    const chunk = { choices: [{ index: 0, delta, finish_reason: tool ? "tool_calls" : "stop" }] };
    return "data: " + JSON.stringify(chunk) + "\n\ndata: [DONE]\n\n";
  }
  const block = tool ? { type: "tool_use", id: "probe_" + index, name: "read", input: {} } : { type: "text", text: "" };
  const delta = tool ? { type: "input_json_delta", partial_json: JSON.stringify(toolInput) } : { type: "text_delta", text: "Done." };
  const events = [
    { type: "message_start", message: { usage: { input_tokens: 1, output_tokens: 1 } } },
    { type: "content_block_start", index: 0, content_block: block },
    { type: "content_block_delta", index: 0, delta },
    { type: "content_block_stop", index: 0 },
    { type: "message_delta", delta: { stop_reason: tool ? "tool_use" : "end_turn" } },
    { type: "message_stop" },
  ];
  return events.map((event) => "data: " + JSON.stringify(event) + "\n\n").join("") + "data: [DONE]\n\n";
}

const commonPrefixBytes = (a, b) => {
  const x = Buffer.from(a, "utf8"), y = Buffer.from(b, "utf8");
  let i = 0; const n = Math.min(x.length, y.length);
  while (i < n && x[i] === y[i]) i++;
  return i;
};
const count = (text, needle) => text.split(needle).length - 1;

async function runArm(arm, scratch) {
  const home = join(scratch, arm, "home");
  const profile = join(home, "profiles", "headless");
  const project = join(scratch, arm, "project");
  const records = [];
  const server = createServer(async (request, response) => {
    try {
      let body = "";
      for await (const chunk of request) body += chunk;
      const input = JSON.parse(body);
      const openAi = request.url.endsWith("/chat/completions");
      const mainRequest = input.tools?.some((tool) => (tool.name ?? tool.function?.name) === "read");
      let toolInput;
      const index = records.length;
      if (mainRequest) {
        const messages = JSON.stringify(input.messages);
        const previous = records[index - 1];
        const prefixBytes = previous ? commonPrefixBytes(previous.serialized, messages) : null;
        records.push({
          i: index, bytes: Buffer.byteLength(messages), prefixBytes,
          prefixShare: previous ? prefixBytes / Buffer.byteLength(previous.serialized) : null,
          systemBytes: input.system === undefined ? null : Buffer.byteLength(typeof input.system === "string" ? input.system : JSON.stringify(input.system)),
          toolsBytes: Buffer.byteLength(JSON.stringify(input.tools)),
          normBlocks: count(messages, "DSH_NORM_SPEC_CONTEXT"),
          root: count(messages, MARK.root), A: count(messages, MARK.A), B: count(messages, MARK.B), C: count(messages, MARK.C),
          serialized: messages, // stripped from the report after the arm
        });
        if (index === 0) toolInput = { file_path: "B/note.md" };
        else if (index <= WARM_FILES) toolInput = { file_path: "A/file-" + String(index - 1).padStart(2, "0") + ".md" };
        else if (index === WARM_FILES + 1) {
          toolInput = { file_path: arm === "switch" ? "B/note.md" : arm === "growth" ? "C/note.md" : "A/file-00.md" };
        }
      }
      response.writeHead(200, { "content-type": "text/event-stream" });
      response.end(modelReply(toolInput, index, openAi));
    } catch (error) {
      console.error("[stub] " + request.method + " " + request.url + " failed: " + String(error));
      response.writeHead(500);
      response.end(String(error));
    }
  });
  try {
    await mkdir(profile, { recursive: true });
    await mkdir(join(project, "A"), { recursive: true });
    await mkdir(join(project, "B"), { recursive: true });
    await mkdir(join(project, "C"), { recursive: true });
    await writeFile(join(project, ".norm"), normFile("root", "Prefix fixture root", "Root", MARK.root));
    await writeFile(join(project, "A", ".norm"), normFile("module", "Prefix fixture A", "A", MARK.A));
    await writeFile(join(project, "B", ".norm"), normFile("module", "Prefix fixture B", "B", MARK.B));
    await writeFile(join(project, "B", "note.md"), "# B note\nRead me.\n");
    await writeFile(join(project, "C", ".norm"), normFile("module", "Prefix fixture C", "C", MARK.C));
    await writeFile(join(project, "C", "note.md"), "# C note\nRead me.\n");
    for (let i = 0; i < WARM_FILES; i += 1) {
      const head = "chunk " + i + " ";
      await writeFile(join(project, "A", "file-" + String(i).padStart(2, "0") + ".md"), "# File " + i + "\n" + head.repeat(Math.ceil(9728 / head.length)).slice(0, 9728) + "\n");
    }
    await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
    const endpoint = "http://127.0.0.1:" + server.address().port + "/v1";
    const patch = [
      "- insert:",
      "    - id: norm-prefix-probe",
      "      name: " + JSON.stringify(plugin),
      "      config:",
      "        launch: " + JSON.stringify({ command: bridge, args: ["serve", "--payload", payload] }),
      "        delivery: " + JSON.stringify(delivery),
    ];
    if (route === "native") {
      patch.push("- id: llm-deepseek", "  config:", "    baseUrl: " + endpoint, "    thinking: disabled",
        "    models:", "      - id: stub-model", "        contextWindow: 128000", "");
    } else {
      patch.push("- insert:", "    - id: llm-pi-ai", "      name: '@deepseek-ai/dsh-llm-pi-ai'", "      config:",
        "        providers:", "          stub:", "            apiKeyEnv: STUB_API_KEY", "            api: openai-completions",
        "            baseURL: " + endpoint, "            models:", "              - id: stub-model", "                contextWindow: 128000",
        "    - id: agent-default-model", "      name: '@deepseek-ai/dsh-agent-default-model'", "      config:", "        provider: stub", "        model: stub-model", "");
    }
    await writeFile(join(profile, "cordis.patch.yml"), patch.join("\n"));
    await promisify(execFile)(process.env.DSH_BIN ?? "dsh", ["--profile", "headless", "Run the prefix probe."], {
      cwd: project, timeout: 180_000,
      env: { PATH: process.env.PATH, HOME: home, DSH_HOME: home, DEEPSEEK_API_KEY: "local-stub", DEEPSEEK_BASE_URL: endpoint, STUB_API_KEY: "local-stub" },
    });
  } finally {
    server.close();
  }
  const session = await readSession(home);
  for (const record of records) delete record.serialized;
  return { records, session };
}

async function readSession(home) {
  const root = join(home, "sessions");
  const find = async (dir) => {
    const out = [];
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) out.push(...await find(path));
      else if (entry.name === "session.v4.jsonl.zstd") out.push(path);
    }
    return out;
  };
  const files = await find(root);
  assert.equal(files.length, 1, "expected exactly one session log");
  const text = spawnSync("zstd", ["-dc", files[0]], { encoding: "utf8", maxBuffer: 1 << 28 }).stdout;
  const events = text.split("\n").filter(Boolean).map((line) => { try { return JSON.parse(line); } catch { return null; } }).filter(Boolean);
  const headerReasons = [];
  let replacements = 0, appends = 0, unavailable = 0, snapshots = 0, snapshotBytes = 0;
  for (const event of events) {
    if (event.type === "request/header") headerReasons.push(event.data?.header?.reason ?? event.data?.reason ?? null);
    if (event.type === "user/message") {
      const body = (event.data?.content ?? []).map((part) => part.text ?? "").join("");
      const kind = event.data?.source?.kind;
      if (kind === "runtime-context" && body.includes("DSH_NORM_SPEC_CONTEXT") && event.surfaceOp === "append") {
        snapshots += 1;
        snapshotBytes += Buffer.byteLength(body);
      }
      if (body.includes("DSH_NORM_SPEC_CONTEXT") && kind !== "runtime-context") {
        const op = event.surfaceOp;
        if (op === "append") appends += 1;
        else if (op && typeof op === "object" && op.op === "replace") replacements += 1;
      }
      if (body.includes("conventions unavailable")) unavailable += 1;
    }
  }
  return { file: files[0].replace(home, "~"), events: events.length, headerReasons, seriesHeaders: headerReasons.filter((r) => r === "series").length, replacements, appends, unavailable, snapshots, snapshotBytes };
}

const scratch = await mkdtemp(join(tmpdir(), "dsh-norm-prefix-"));
try {
  const host = (spawnSync(process.env.DSH_BIN ?? "dsh", ["--version"], { encoding: "utf8" }).stdout ?? "").trim();
  const control = await runArm("control", scratch);
  const switchArm = await runArm("switch", scratch);
  const growth = await runArm("growth", scratch);
  const report = { host, route, delivery, warmFiles: WARM_FILES, control, switch: switchArm, growth };
  // The closing request follows the final read's tool result; the target update lands at tools/result, so a reorder's effect (replacement and prefix break before D025) appears there.
  const last = (arm) => arm.records[arm.records.length - 1];
  const table = (arm) => arm.records.map((r) => [r.i, r.bytes, r.prefixBytes, r.prefixShare === null ? "-" : (r.prefixShare * 100).toFixed(2) + "%", r.normBlocks, r.root, r.A, r.B, r.systemBytes, r.toolsBytes]);
  console.log("request | bytes | common prefix with previous | share | norm blocks | root A B markers | system bytes | tools bytes");
  for (const [name, arm] of [["control", control], ["switch", switchArm], ["growth", growth]]) {
    console.log("== " + name + " ==");
    for (const row of table(arm)) console.log(row.join(" | "));
    console.log("session: " + JSON.stringify(arm.session));
  }
  const c = last(control), s = last(switchArm);
  const g = last(growth);
  console.log(JSON.stringify({
    controlClosing: { bytes: c.bytes, prefixBytes: c.prefixBytes, share: c.prefixShare },
    switchClosing: { bytes: s.bytes, prefixBytes: s.prefixBytes, share: s.prefixShare },
    growthClosing: { bytes: g.bytes, prefixBytes: g.prefixBytes, share: g.prefixShare, carriesC: g.C },
    sessions: { control: control.session, switch: switchArm.session, growth: growth.session },
  }));
  if (process.env.DSH_E2E_TRACE_DIR) {
    await mkdir(process.env.DSH_E2E_TRACE_DIR, { recursive: true });
    await writeFile(join(process.env.DSH_E2E_TRACE_DIR, "prefix-report-" + route + ".json"), JSON.stringify(report, null, 2));
    console.log("traces: " + process.env.DSH_E2E_TRACE_DIR);
  }
  // D025 gate (G2): the switch changes only the target recency order, so both arms keep
  // their prefix and the switch adds neither a replacement nor a series header. The
  // pre-D025 arm S baseline (switch broken at the reminder slot after one replacement)
  // stays recorded in docs/planning/request-delivery-execution-plan.md.
  assert.ok(c.prefixShare >= 0.99, "control arm should keep the message prefix on an unchanged target order");
  assert.ok(s.prefixShare >= 0.99, "switch arm keeps the message prefix when only the target order changes (D025)");
  if (delivery === "slot") assert.equal(control.session.replacements, 2, "the control replaces exactly twice: the first target-set change only");
  assert.equal(switchArm.session.replacements, control.session.replacements, "a target reorder adds no reminder replacement");
  assert.equal(switchArm.session.seriesHeaders, control.session.seriesHeaders, "a target reorder adds no series header");
  // The slot carries B once; a superseded snapshot keeps earlier copies visible until compaction.
  assert.ok(delivery === "slot" ? s.B === 1 : s.B >= 1, "the switched request carries B's rules");
  if (delivery === "slot") {
    // Pre-D024 delivery: a declaration change still replaces the early slot.
    assert.ok(g.prefixShare < 0.10, "slot delivery breaks the prefix when declarations change");
    assert.equal(growth.session.replacements, control.session.replacements + 1, "slot delivery adds one replacement for the growth arm");
    assert.equal(g.C, 1, "the growth request carries C's rules");
  } else {
    // D024 (G3): the change is a superseding tail snapshot.
    assert.ok(g.prefixShare >= 0.995, "tail-snapshot delivery keeps at least 99.5% of the prefix when declarations change");
    assert.equal(growth.session.replacements + growth.session.appends, 0, "tail-snapshot delivery never writes an owned slot");
    assert.equal(control.session.replacements + control.session.appends, 0, "no owned slot in the control either");
    assert.ok(growth.session.snapshots >= control.session.snapshots + 1, "the growth arm appends one more runtime-context snapshot");
    assert.equal(g.C, 1, "the growth request carries C's rules");
  }
  console.log("Prefix fixture passed on " + host + ", route " + route + ", delivery " + delivery + ": reorder adds no replacement; " + (delivery === "slot" ? "slot delivery breaks the prefix on a declaration change" : "a declaration change is a superseding tail snapshot that keeps the prefix") + ".");
} finally {
  if (!process.env.DSH_E2E_TRACE_DIR) await rm(scratch, { recursive: true, force: true });
  else console.log("scratch kept: " + scratch);
}
