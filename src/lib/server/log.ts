import "server-only";

// One logger for the server. In production each line is a JSON object (time, level, scope,
// message, fields), which log services can search and alert on; in development it is plain text.
// Never pass request bodies, passwords, passport numbers or tokens as fields.
type Level = "debug" | "info" | "warn" | "error";
type Fields = Record<string, string | number | boolean | null | undefined>;

const order: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const json = process.env.NODE_ENV === "production";
const minimum: Level = (process.env.LOG_LEVEL as Level) in order ? (process.env.LOG_LEVEL as Level) : json ? "info" : "debug";

function write(level: Level, scope: string, message: string, fields?: Fields) {
  if (process.env.NODE_ENV === "test" && level !== "error") return;
  if (order[level] < order[minimum]) return;
  const out = level === "error" || level === "warn" ? console.error : console.log;
  if (json) {
    out(JSON.stringify({ time: new Date().toISOString(), level, scope, message, ...fields }));
  } else {
    const extra = fields && Object.keys(fields).length ? ` ${JSON.stringify(fields)}` : "";
    out(`[${scope}] ${message}${extra}`);
  }
}

/** A logger for one part of the app, e.g. logger("api").error("Request failed", { path }). */
export function logger(scope: string) {
  return {
    debug: (message: string, fields?: Fields) => write("debug", scope, message, fields),
    info: (message: string, fields?: Fields) => write("info", scope, message, fields),
    warn: (message: string, fields?: Fields) => write("warn", scope, message, fields),
    error: (message: string, fields?: Fields) => write("error", scope, message, fields),
  };
}

/** The message of an unknown thrown value, without stack traces that might carry data. */
export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : String(e));

// The messages React gives when the connection closes while a page is still streaming, and the
// error names Next.js uses for an aborted response.
const DISCONNECT_MESSAGES = ["The destination stream errored while writing data.", "The destination stream closed early."];
const DISCONNECT_NAMES = ["AbortError", "ResponseAborted"];

/**
 * True when a render "failed" only because the visitor left (closed the tab, navigated away)
 * before a streamed section finished. Nothing is wrong with the site, so this is not an error.
 */
export function isClientDisconnect(e: unknown, depth = 0): boolean {
  if (!(e instanceof Error) || depth > 3) return false;
  if (DISCONNECT_NAMES.includes(e.name) || DISCONNECT_MESSAGES.includes(e.message)) return true;
  return isClientDisconnect(e.cause, depth + 1);
}
