import type { MultiPromptContextResult } from "./multi-prompt-context.ts";

/**
 * Order-insensitive identity of a multi-scope projection (D025).
 *
 * Two projections share an identity when they name the same targets with the
 * same convention paths per target and carry the same declaration content,
 * regardless of scope order or of which scope renders a shared convention in
 * full. The adapter compares this identity, not the rendered text, when it
 * decides whether to replace the visible reminder: a target reorder alone —
 * for example from parallel tool completion order — must never replace it.
 */
export function projectionIdentity(context: MultiPromptContextResult): string {
  const scopes = context.scopes
    .map((scope) => ({ target: scope.target, paths: [...scope.conventionPaths].sort() }))
    .sort((a, b) => compare(a.target, b.target));
  const declarations = context.scopes
    .flatMap((scope) => scope.conventions)
    .filter((convention) => convention.shared !== true)
    .map((convention) => ({
      path: convention.path,
      frontmatter: canonical(convention.frontmatter),
      body: convention.body ?? "",
    }))
    .sort((a, b) => compare(a.path, b.path) || compare(a.body, b.body) || compare(a.frontmatter, b.frontmatter));
  return JSON.stringify({ scopes, declarations });
}

function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * JSON with sorted object keys, so key order never distinguishes equal data.
 * Absent, undefined and null all map to null: the engine never emits an
 * absent-versus-null distinction for frontmatter fields or bodies, so the
 * collapsing is safe under the prompt-context-multi contract.
 */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (typeof value === "object" && value !== null) {
    return "{" + Object.keys(value as object).sort()
      .map((key) => JSON.stringify(key) + ":" + canonical((value as Record<string, unknown>)[key]))
      .join(",") + "}";
  }
  return JSON.stringify(value ?? null);
}
