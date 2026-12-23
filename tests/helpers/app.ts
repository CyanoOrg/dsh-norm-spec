import { Service, type Context } from "@deepseek-ai/cordis";
import * as sessionModule from "@deepseek-ai/dsh-session";

/** In-memory stand-in for the host's `sessionData` service on the 0.3.0 line. */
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
  getState(): undefined {
    return undefined;
  }
  getStates(): [] {
    return [];
  }
}

/** True on the 0.3.0 line, where `Session` is an interface rather than a class. */
const sessionIsInterface = (sessionModule as unknown as { Session?: unknown }).Session === undefined;

/**
 * Mount the host plugins the adapter's unit harnesses need, in dependency
 * order, on every supported host line. 0.3.0 inserts `sessionData` and
 * `sessionProjections` beneath `systemPrompt` and routes `tools` through a
 * root registry; earlier lines select an executor through the test-only
 * `setExecutor` probe and publish none of those layers as dependencies, so
 * the optional layers are imported only on the 0.3.0 line — an overlay lane
 * may still carry the 0.3.0-only packages in node_modules. The harnesses
 * never persist sessions, so the `sessionData` stand-in only satisfies the
 * dependency.
 */
export async function mountHostPlugins(app: Context): Promise<void> {
  if (sessionIsInterface) {
    app.plugin(TestSessionDataService);
    for (const name of ["@deepseek-ai/dsh-session-projection", "@deepseek-ai/dsh-tool-registry-native"]) {
      const module = await import(/* @vite-ignore */ name) as { apply?: unknown; default?: unknown };
      const plugin = typeof module.apply === "function" ? module : module.default;
      if (plugin === undefined) throw new Error(name + " does not export an applicable plugin");
      (app as unknown as { plugin: (plugin: unknown) => unknown }).plugin(plugin);
    }
  }
  app.plugin((await import("@deepseek-ai/dsh-system-prompt")).default);
  app.plugin((await import("@deepseek-ai/dsh-tools")).default);
  app.plugin((await import("@deepseek-ai/dsh-skill")).default);
}
