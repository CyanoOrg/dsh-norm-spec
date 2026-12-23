import { Service, type Context } from "@deepseek-ai/cordis";

/** In-memory stand-in for the host's `sessionData` service on lines that publish it as a dependency. */
class TestSessionDataService extends Service {
  constructor(ctx: Context) {
    super(ctx, "sessionData");
  }
  register(): () => void {
    return () => undefined;
  }
  getStatesFromCache(): [] {
    return [];
  }
}

/**
 * Mount the host plugins the adapter's unit harnesses need, in dependency
 * order, on every supported host line. 0.3.0 inserts `sessionData` and
 * `sessionProjections` beneath `systemPrompt`; earlier lines do not publish
 * them, so the optional layer is imported through a non-literal specifier
 * and skipped when absent. The harnesses never persist sessions, so the
 * `sessionData` stand-in only satisfies the dependency.
 */
export async function mountHostPlugins(app: Context): Promise<void> {
  const services = app as unknown as Record<string, unknown>;
  if (services.sessionProjections !== undefined) return;
  const projectionName = "@deepseek-ai/dsh-session-projection";
  const projection = await import(/* @vite-ignore */ projectionName).catch(() => undefined) as
    | { default?: unknown }
    | undefined;
  if (typeof projection?.default === "function") {
    if (services.sessionData === undefined) app.plugin(TestSessionDataService);
    (app as unknown as { plugin: (plugin: unknown) => unknown }).plugin(projection.default);
  }
  app.plugin((await import("@deepseek-ai/dsh-system-prompt")).default);
  app.plugin((await import("@deepseek-ai/dsh-tools")).default);
  app.plugin((await import("@deepseek-ai/dsh-skill")).default);
  // 0.3.0 routes tools through a root registry; earlier lines selected an
  // executor through the test-only setExecutor probe.
  const registryName = "@deepseek-ai/dsh-tool-registry-native";
  const registry = await import(/* @vite-ignore */ registryName).catch(() => undefined) as
    | { apply?: unknown }
    | undefined;
  if (typeof registry?.apply === "function") {
    (app as unknown as { plugin: (plugin: unknown) => unknown }).plugin(registry);
  }
}
