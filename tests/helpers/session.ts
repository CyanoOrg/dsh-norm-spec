import * as sessionModule from "@deepseek-ai/dsh-session";
import { SESSION_FORMAT_VERSION, SessionId, type Session, type SessionEvent, type SessionHeader } from "@deepseek-ai/dsh-session";

/** Session header fields the test harnesses set; both host lines accept them. */
export interface TestSessionMeta {
  cwd?: string;
  createdAt?: number;
  isSeeded?: boolean;
}

type LegacySessionClass = {
  create: (
    id: SessionId,
    seed?: readonly SessionEvent[],
    header?: SessionHeader,
  ) => Session;
};

type ModernSessionModule = {
  buildSessionHeader?: (id: SessionId, meta?: TestSessionMeta) => SessionHeader;
  checkSessionLog?: (
    id: SessionId,
    header: SessionHeader,
    seed: readonly SessionEvent[],
    inheritedEventCount: number,
    eventState: string,
  ) => unknown;
};

type StoreModule = {
  Session: {
    fromData: (data: unknown, options: { mode: "create" | "restore" }) => Session;
  };
};

type DataModule = {
  ArraySessionData: new (log: unknown, service: unknown) => unknown;
};

const legacySession = (sessionModule as unknown as { Session?: LegacySessionClass }).Session;
const modern = sessionModule as unknown as ModernSessionModule;

/**
 * Create an in-memory session on every supported host line. rc.6 and 0.2.x
 * expose a `Session` class with a static `create`; 0.3.0 moved the class to
 * `@deepseek-ai/dsh-session-store` and constructs sessions from `SessionData`
 * (`Session.fromData`). The seed and header fields mean the same thing on
 * every line.
 */
export async function createTestSession(
  id: string,
  seed: readonly SessionEvent[] = [],
  meta: TestSessionMeta = {},
): Promise<Session> {
  if (legacySession !== undefined) {
    const header = {
      version: SESSION_FORMAT_VERSION,
      id: SessionId(id),
      createdAt: meta.createdAt ?? Date.now(),
      cwd: meta.cwd,
      isSeeded: meta.isSeeded ?? false,
    } as unknown as SessionHeader;
    return legacySession.create(SessionId(id), seed, header);
  }
  if (modern.buildSessionHeader === undefined || modern.checkSessionLog === undefined) {
    throw new Error("no session constructor found on this host line");
  }
  // Non-literal specifiers: these packages exist only on the 0.3.0 line, and the
  // earlier host lanes must still typecheck this helper.
  const dataName = "@deepseek-ai/dsh-session-data";
  const storeName = "@deepseek-ai/dsh-session-store";
  const data = (await import(/* @vite-ignore */ dataName)) as unknown as DataModule;
  const store = (await import(/* @vite-ignore */ storeName)) as unknown as StoreModule;
  const header = modern.buildSessionHeader(SessionId(id), meta);
  const checked = modern.checkSessionLog(header.id, header, seed, 0, "detached");
  const sessionData = new data.ArraySessionData(checked, { flush: async () => true });
  return store.Session.fromData(sessionData, { mode: "create" });
}
