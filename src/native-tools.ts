/**
 * Native norm tools registered on `ctx.tools`.
 *
 * Each tool delegates to the session-scoped bridge and returns a bounded
 * canonical JSON value; no `.norm` parsing happens in TypeScript.
 *
 * @module dsh-norm-spec/native-tools
 */
import type { ToolDefinition, ToolRunContext } from "@deepseek-ai/dsh-tools";

import type { BridgeClient } from "./bridge-client.ts";
import { BridgeClientError } from "./bridge-client.ts";
import { parseValidationResponse, type ValidationResponse } from "./validation-feedback.ts";

const MAX_TOOL_TEXT_BYTES = 16 * 1024;

/** A bridge client held under an idle lease (D019); release when done. */
export interface BridgeLease {
  client: BridgeClient;
  release: () => void;
}

/** Adapter callback resolving a leased bridge client for one invocation. */
export type ClientResolver = (exec: ToolRunContext) => Promise<BridgeLease>;

interface ValidateValue {
  ok: boolean;
  root: string;
  files: number;
  errors: number;
  warnings: number;
  report: string;
  findings: Array<{
    path: string;
    severity: "error" | "warning";
    code: string;
    message: string;
    field: string | null;
    suggestion: string | null;
  }>;
}

interface CollectValue {
  ok: boolean;
  target: string;
  conventionPaths: string[];
  prompt: string | null;
}

interface ScanValue {
  ok: boolean;
  error: string | null;
  report: string;
  conventionPaths: string[];
}

/** Typed view of the `norm-spec/scan/v1` response (snake_case wire fields). */
interface NormScanResponse {
  apiVersion: string;
  root: string;
  directory_count: number;
  directories: Array<{ path: string; has_norm: boolean }>;
}

const NORM_SCAN_API = "norm-spec/scan/v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseScanResponse(value: unknown): NormScanResponse {
  if (
    !isRecord(value) ||
    value.apiVersion !== NORM_SCAN_API ||
    typeof value.root !== "string" ||
    typeof value.directory_count !== "number" ||
    !Array.isArray(value.directories) ||
    !value.directories.every(
      (entry) => isRecord(entry) && typeof entry.path === "string" && typeof entry.has_norm === "boolean",
    )
  ) {
    throw new BridgeClientError(
      "dsh-norm-spec/client/scan-invalid",
      "bridge scan result had an unexpected schema",
    );
  }
  return value as unknown as NormScanResponse;
}

function sessionRoot(exec: ToolRunContext): string {
  return exec.agent?.session.header.cwd ?? process.cwd();
}

async function withClient<T>(
  resolve: ClientResolver,
  exec: ToolRunContext,
  run: (client: BridgeClient) => Promise<T>,
): Promise<T> {
  const { client, release } = await resolve(exec);
  try {
    if (client.getStatus().state !== "ready") {
      throw new BridgeClientError(
        "dsh-norm-spec/client/tool-unavailable",
        "the verified bridge is not ready",
      );
    }
    return await run(client);
  } finally {
    release();
  }
}

function renderText(lines: string[]): string {
  return boundText(lines.join("\n"));
}

function boundText(value: string): string {
  if (Buffer.byteLength(value, "utf8") <= MAX_TOOL_TEXT_BYTES) return value;
  return `${value.slice(0, MAX_TOOL_TEXT_BYTES)}\n... truncated`;
}

function toolError(error: unknown): { ok: false; error: string; report: string } {
  const message = error instanceof Error ? error.message : String(error);
  return { ok: false, error: message, report: `dsh-norm-spec tool failed: ${message}` };
}

/** `norm_validate`: strict whole-project `.norm` validation. */
export function normValidateTool(resolve: ClientResolver): ToolDefinition {
  return {
    name: "norm_validate",
    description:
      "Validate every .norm file under the session project root with the canonical norm-spec engine (strict mode). Returns a per-file findings summary.",
    parameters: {
      type: "object",
      properties: {},
    },
    output: {
      schema: { type: "object" },
      render: (_args: unknown, value: unknown) => [
        {
          type: "text",
          text: typeof (value as ValidateValue)?.report === "string"
            ? (value as ValidateValue).report
            : String(value),
        },
      ],
    },
    async execute(_args: unknown, exec: ToolRunContext): Promise<unknown> {
      try {
        return await withClient(resolve, exec, async (client) => {
          const raw = await client.request<unknown>(
            "validate",
            { root: sessionRoot(exec) },
            exec.signal,
          );
          const response: ValidationResponse = parseValidationResponse(raw);
          return toValidateValue(response);
        });
      } catch (error) {
        return toolError(error);
      }
    },
  } as ToolDefinition;
}

function toValidateValue(response: ValidationResponse): ValidateValue {
  const findings: ValidateValue["findings"] = [];
  for (const result of response.results) {
    for (const [severity, list] of [
      ["error", result.errors],
      ["warning", result.warnings],
    ] as const) {
      for (const finding of list) {
        findings.push({
          path: result.path,
          severity,
          code: finding.code,
          message: finding.message,
          field: finding.field,
          suggestion: finding.suggestion,
        });
      }
    }
  }
  const { files, errors, warnings } = response.summary;
  const report = renderText([
    `norm validate --all --strict @ ${response.root}`,
    `${files} .norm files: ${errors} errors, ${warnings} warnings`,
    ...findings.slice(0, 20).map(
      (f) =>
        `- ${f.severity.toUpperCase()} ${f.path} [${f.code}]${f.field === null ? "" : ` field=${f.field}`}: ${f.message}${f.suggestion === null ? "" : ` Fix: ${f.suggestion}`}`,
    ),
    ...(findings.length > 20 ? [`... ${findings.length - 20} more findings omitted`] : []),
  ]);
  return { ok: errors === 0, root: response.root, files, errors, warnings, findings, report };
}

/** `norm_collect`: show the collected conventions for one target path. */
/** Called after an explicit collection succeeded, so the adapter can treat the target as confirmed (D025/D026). */
export type ConfirmTarget = (exec: ToolRunContext, target: string) => void;

export function normCollectTool(resolve: ClientResolver, confirm?: ConfirmTarget): ToolDefinition {
  return {
    name: "norm_collect",
    description:
      "Collect the .norm conventions that apply to a target path (default: the session root) and return the normalized prompt context.",
    parameters: {
      type: "object",
      properties: {
        target: {
          type: "string",
          description: "Project-relative target path to collect for.",
        },
      },
    },
    output: {
      schema: { type: "object" },
      render: (_args: unknown, value: unknown) => [
        {
          type: "text",
          text: typeof (value as CollectValue)?.prompt === "string"
            ? (value as CollectValue).prompt
            : JSON.stringify(value),
        },
      ],
    },
    async execute(args: unknown, exec: ToolRunContext): Promise<unknown> {
      const target =
        typeof (args as { target?: unknown })?.target === "string" &&
        (args as { target: string }).target.length > 0
          ? (args as { target: string }).target
          : sessionRoot(exec);
      try {
        return await withClient(resolve, exec, async (client) => {
          const raw = await client.request<unknown>(
            "promptContext",
            { root: sessionRoot(exec), target },
            exec.signal,
          );
          const context = raw as CollectValue;
          confirm?.(exec, context.target);
          return {
            ok: true,
            target: context.target,
            conventionPaths: context.conventionPaths,
            prompt: context.prompt === null ? null : boundText(context.prompt),
          };
        });
      } catch (error) {
        return toolError(error);
      }
    },
  } as ToolDefinition;
}

/** `norm_scan`: report `.norm` coverage under the session root. */
export function normScanTool(resolve: ClientResolver): ToolDefinition {
  return {
    name: "norm_scan",
    description:
      "Scan the session project for .norm files and report which directories declare conventions.",
    parameters: {
      type: "object",
      properties: {},
    },
    output: {
      schema: { type: "object" },
      render: (_args: unknown, value: unknown) => [
        {
          type: "text",
          text: typeof (value as ScanValue)?.report === "string"
            ? (value as ScanValue).report
            : String(value),
        },
      ],
    },
    async execute(_args: unknown, exec: ToolRunContext): Promise<unknown> {
      try {
        return await withClient(resolve, exec, async (client) => {
          const raw = await client.request<unknown>(
            "scan",
            { root: sessionRoot(exec) },
            exec.signal,
          );
          const response = parseScanResponse(raw);
          const declaring = response.directories.filter((entry) => entry.has_norm);
          const conventionPaths = declaring.map((entry) =>
            entry.path === "." ? ".norm" : `${entry.path}/.norm`,
          );
          const report = renderText([
            `norm scan @ ${sessionRoot(exec)}`,
            declaring.length === 0
              ? "No .norm conventions found."
              : `${declaring.length} director${declaring.length === 1 ? "y" : "ies"} declare .norm conventions:`,
            ...declaring.map((entry) => `- ${entry.path}`),
            `Coverage: ${declaring.length} of ${response.directory_count} directories.`,
          ]);
          return { ok: true, error: null, report, conventionPaths };
        });
      } catch (error) {
        const base = toolError(error);
        return { ...base, conventionPaths: [] };
      }
    },
  } as ToolDefinition;
}
