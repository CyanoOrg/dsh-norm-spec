#!/usr/bin/env node
// Read-only usage analysis of one DSH v4 session log (session.v4.jsonl.zstd).
//
// Purpose: quantify how convention reminder delivery (dsh-norm-spec) relates to
// uncached provider input. It emits aggregates only — no message text, paths of
// tool arguments, or transcript content. Requires the `zstd` CLI on PATH.
//
//   node scripts/analyze-session-usage.mjs <session.v4.jsonl.zstd>            # one JSON summary
//   node scripts/analyze-session-usage.mjs <session.v4.jsonl.zstd> --replaces # JSON array of replacements
//
// Definitions (keep in sync with docs/planning/request-delivery-execution-plan.md):
// - A response is an `assistant/message` event whose `data.usage.inputTokens` is
//   defined. `inputTokens` is the uncached part of the input; `cacheReadTokens`,
//   when present, is the cached part. A missing cache counter is reported as
//   `hasC: false` and counted as zero cached — never dropped from totals.
// - An interval is the span between two consecutive responses. Its class is the
//   first of: `normReplace` (a dsh-norm-spec reminder replaced), `ambientReplace`
//   (another reminder replaced in place), `compaction`, `resume`
//   (`session/end-seed`), `turnStart` (a real user message), else `clean`.
// - A reminder replacement is classified by declaration identity: every
//   convention rendered in full, keyed by path → exact text, independent of which
//   scope renders a shared convention. `order-only` and `target-set` change no
//   rule text; `new-target-decls` and `decl-edited` do.
import { spawn } from "node:child_process";

const [file, mode] = [process.argv[2], process.argv[3]];
if (!file) { console.error("usage: analyze-session-usage.mjs <session.v4.jsonl.zstd> [--replaces]"); process.exit(2); }

const z = spawn("zstd", ["-dc", file]);
let buf = ""; const events = [];
z.stdout.setEncoding("utf8");
z.stderr.on("data", (d) => process.stderr.write(d));
for await (const chunk of z.stdout) {
  buf += chunk; let i;
  while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); if (!line) continue; try { events.push(JSON.parse(line)); } catch {} }
}

const text = (e) => ((e.data && e.data.content) || []).map((c) => c.text || "").join("");
const sourceKind = (e) => (e.data && e.data.source && e.data.source.kind) || "";
const isReplace = (e) => e.surfaceOp && typeof e.surfaceOp === "object" && e.surfaceOp.op === "replace";
const isNorm = (t) => t.includes("DSH_NORM_SPEC_CONTEXT");

function parseNorm(t) {
  const scopes = []; let cur = null;
  for (const ln of t.split("\n")) {
    const m = /^scope (\d+)\/(\d+) target=(.*):\s*$/.exec(ln);
    if (m) { cur = { target: m[3], body: [] }; scopes.push(cur); continue; }
    if (/^END_DSH_NORM_SPEC/.test(ln)) cur = null;
    if (cur) cur.body.push(ln);
  }
  return scopes.map((s) => ({ target: s.target, body: s.body.join("\n").trim() }));
}
function decls(scopes) {
  const m = new Map();
  for (const s of scopes) for (const ln of s.body.split("\n")) {
    const t = ln.trim(); if (!t.startsWith("{")) continue;
    try { const j = JSON.parse(t); for (const c of j.conventions || []) if (!c.shared) m.set(c.path, JSON.stringify(c)); } catch {}
  }
  return m;
}
function classifyNormChange(prev, next) {
  if (!prev) return "first";
  if (prev.text === next.text) return "identical";
  const ta = prev.scopes.map((s) => s.target), tb = next.scopes.map((s) => s.target);
  const A = decls(prev.scopes), B = decls(next.scopes);
  let declSame = A.size === B.size; if (declSame) for (const [k, v] of A) if (B.get(k) !== v) { declSame = false; break; }
  const sameSet = ta.length === tb.length && [...ta].sort().join("|") === [...tb].sort().join("|");
  if (declSame && sameSet) return ta.join("|") === tb.join("|") ? "format-only" : "order-only";
  if (declSame) return "target-set";
  let edited = false; for (const [k, v] of A) if (B.has(k) && B.get(k) !== v) edited = true;
  return edited ? "decl-edited" : (sameSet ? "decl-set" : "new-target-decls");
}
const commonPrefix = (a, b) => { let i = 0; const n = Math.min(a.length, b.length); while (i < n && a.charCodeAt(i) === b.charCodeAt(i)) i++; return i; };

const meta = events.find((e) => e.type === "session") || {};
const responses = []; const norm = []; const rootBySeq = new Map(); let lastNorm = null;
const flags = {}; const reset = () => Object.assign(flags, { normReplace: null, normSlotAge: null, ambientReplace: 0, compact: 0, resume: 0, user: 0 });
reset(); let prevT = null;
const models = {};

for (const e of events) {
  switch (e.type) {
    case "request/header": { const m = e.data && e.data.header && e.data.header.config && e.data.header.config.model; if (m) models[m] = (models[m] || 0) + 1; break; }
    case "session/end-seed": flags.resume++; break;
    case "compaction/start": case "compaction/end": case "compaction/summary": flags.compact++; break;
    case "user/message": {
      const t = text(e), k = sourceKind(e);
      if (isNorm(t)) {
        const scopes = parseNorm(t);
        const op = isReplace(e) ? "replace" : "append";
        const kind = op === "replace" ? classifyNormChange(lastNorm, { text: t, scopes }) : op;
        const so = e.surfaceOp || {};
        const prevRoot = op === "replace" ? rootBySeq.get(so.startSeq) : undefined;
        const root = op === "append" ? e.seq : (prevRoot !== undefined ? prevRoot : (so.startSeq ?? e.seq));
        rootBySeq.set(e.seq, root);
        norm.push({ seq: e.seq, time: e.time, op, kind, chars: t.length, scopes: scopes.map((s) => s.target), rootSeq: root, prefixBytes: lastNorm ? commonPrefix(lastNorm.text, t) : 0 });
        if (op === "replace") { flags.normReplace = kind; flags.normSlotAge = e.seq - root; } lastNorm = { text: t, scopes };
      } else if (isReplace(e) && (t.includes("<system-reminder>") || k === "cyano-pipeline-live-board")) flags.ambientReplace++;
      else if (k === "user") flags.user++;
      break;
    }
    case "assistant/message": {
      const u = e.data && e.data.usage; if (!u || u.inputTokens === undefined) break;
      const cls = flags.normReplace ? "normReplace" : flags.ambientReplace ? "ambientReplace" : flags.compact ? "compaction" : flags.resume ? "resume" : flags.user ? "turnStart" : "clean";
      responses.push({ seq: e.seq, time: e.time, turn: e.data.turn, step: e.data.step, I: u.inputTokens, C: u.cacheReadTokens ?? 0, hasC: u.cacheReadTokens !== undefined, O: u.outputTokens ?? 0, gap: prevT ? (e.time - prevT) / 1000 : null, cls, kind: flags.normReplace, slotAge: flags.normSlotAge });
      reset(); prevT = e.time; break;
    }
  }
}

if (mode === "--replaces") {
  let ri = 0; const out = [];
  for (const n of norm) { if (n.op !== "replace") continue; while (ri < responses.length && responses[ri].seq < n.seq) ri++; const r = responses[ri] || {};
    out.push({ seq: n.seq, kind: n.kind, slotAge: n.seq - n.rootSeq, I: r.I ?? null, hasC: r.hasC ?? null, gap: r.gap ?? null, cls: r.cls ?? null, scopes: n.scopes.length, prefixBytes: n.prefixBytes, chars: n.chars }); }
  console.log(JSON.stringify(out)); process.exit(0);
}

const mean = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
const by = (name, rs) => ({ n: rs.length, uncached: rs.reduce((x, r) => x + r.I, 0), meanUncached: mean(rs.map((r) => r.I)), meanCached: mean(rs.map((r) => r.C)), withoutCacheCounter: rs.filter((r) => !r.hasC).length });
const classes = {}; for (const c of ["normReplace", "ambientReplace", "compaction", "resume", "turnStart", "clean"]) classes[c] = by(c, responses.filter((r) => r.cls === c));
const kinds = {}; for (const n of norm) if (n.op === "replace") kinds[n.kind] = (kinds[n.kind] || 0) + 1;
console.log(JSON.stringify({
  file: file.replace(process.env.HOME, "~"), id: meta.id, cwd: meta.cwd, origin: meta.origin || "main", preset: meta.agentPreset,
  events: events.length, first: events[0]?.time ?? null, last: events[events.length - 1]?.time ?? null, models,
  norm: { events: norm.length, append: norm.filter((n) => n.op === "append").length, replace: norm.filter((n) => n.op === "replace").length, kinds, charsMax: Math.max(0, ...norm.map((n) => n.chars)), charsMean: mean(norm.map((n) => n.chars)), firstTime: norm[0]?.time ?? null, lastTime: norm[norm.length - 1]?.time ?? null },
  responses: responses.length, withoutCacheCounter: responses.filter((r) => !r.hasC).length,
  uncached: { total: responses.reduce((x, r) => x + r.I, 0), afterNormReplace: responses.filter((r) => r.cls === "normReplace").reduce((x, r) => x + r.I, 0) },
  classes,
}));
