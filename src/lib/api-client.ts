// Browser-side helper for calling this site's API with one consistent result shape.

export type ApiResult<T> =
  | { ok: true; data: T; status: number }
  | { ok: false; error: string; fields: Record<string, string>; status: number };

export async function api<T>(url: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: init.signal,
      credentials: "same-origin",
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (res.ok) return { ok: true, data: json as T, status: res.status };
    return {
      ok: false,
      status: res.status,
      error: typeof json.error === "string" ? json.error : "Something went wrong. Please try again.",
      fields: (json.fields as Record<string, string>) ?? {},
    };
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    return { ok: false, status: 0, error: "We couldn't reach the server. Check your connection and try again.", fields: {} };
  }
}

/** A random key for one payment attempt, so retries don't charge twice. */
export function idempotencyKey() {
  return crypto.randomUUID();
}
