import assert from "node:assert/strict";
import test from "node:test";

import { projectionIdentity } from "../src/projection-identity.ts";
import type { MultiPromptContextResult, MultiScopeContext } from "../src/multi-prompt-context.ts";

const root = { path: ".norm", frontmatter: { metadata: { layer: "root" } }, body: "# root" };
const docs = { path: "docs/.norm", frontmatter: { metadata: { layer: "docs" } }, body: "# docs" };
const sharedRoot = { path: ".norm", shared: true };

function context(scopes: Array<Omit<MultiScopeContext, "conventionPaths">>): MultiPromptContextResult {
  return {
    apiVersion: "dsh-norm-spec/prompt-context-multi/v1",
    root: ".",
    scopes: scopes.map((scope) => ({ conventionPaths: scope.conventions.map((c) => c.path), ...scope })),
    prompt: "DSH_NORM_SPEC_CONTEXT_MULTI_V1",
  };
}

test("D025 identity ignores scope order and which scope renders a shared convention in full", () => {
  const a = context([
    { target: "docs", conventions: [docs, root] },
    { target: ".", conventions: [sharedRoot] },
  ]);
  const b = context([
    { target: ".", conventions: [root] },
    { target: "docs", conventions: [docs, sharedRoot] },
  ]);
  assert.equal(projectionIdentity(a), projectionIdentity(b));
});

test("D025 identity changes with the declaration content", () => {
  const a = context([{ target: "docs", conventions: [docs, root] }]);
  const edited = context([{ target: "docs", conventions: [{ ...docs, body: "# docs (edited)" }, root] }]);
  assert.notEqual(projectionIdentity(a), projectionIdentity(edited));
  const refronted = context([{ target: "docs", conventions: [{ ...docs, frontmatter: { metadata: { layer: "module" } } }, root] }]);
  assert.notEqual(projectionIdentity(a), projectionIdentity(refronted));
});

test("D025 identity changes with the target set and the per-target convention paths", () => {
  const a = context([{ target: "docs", conventions: [docs, root] }]);
  const added = context([{ target: "docs", conventions: [docs, root] }, { target: ".", conventions: [root] }]);
  assert.notEqual(projectionIdentity(a), projectionIdentity(added));
  const dropped = context([{ target: "docs", conventions: [root] }]);
  assert.notEqual(projectionIdentity(a), projectionIdentity(dropped));
});

test("D025 identity is independent of object key order in frontmatter", () => {
  const a = context([{ target: "docs", conventions: [{ ...docs, frontmatter: { metadata: { layer: "docs", profile: "docs" } } }] }]);
  const b = context([{ target: "docs", conventions: [{ ...docs, frontmatter: { metadata: { profile: "docs", layer: "docs" } } }] }]);
  assert.equal(projectionIdentity(a), projectionIdentity(b));
});
