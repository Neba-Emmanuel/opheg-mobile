export const apiUrl = (
  process.env.EXPO_PUBLIC_API_URL || "https://api.opheg.com/api"
).replace(/\/+$/, "");
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
export async function request<T = any>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const base = new URL(apiUrl);
  if (base.protocol !== "https:")
    throw new Error("Configure an HTTPS backend URL.");
  if (!path.startsWith("/") || path.startsWith("//"))
    throw new Error("Invalid API path.");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  const abort = () => controller.abort();
  options.signal?.addEventListener("abort", abort, { once: true });
  if (options.signal?.aborted) controller.abort();
  try {
    const response = await fetch(`${apiUrl}${path}`, {
      method: options.method || (options.body === undefined ? "GET" : "POST"),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
    let result: any;
    try {
      result = await response.json();
    } catch {
      result = null;
    }
    if (!response.ok) {
      const fallback =
        response.status === 401
          ? "Your session has expired. Sign in again; local records are safe."
          : response.status === 403
            ? "You do not have permission for this action."
            : response.status === 409
              ? "This record changed on another device. Refresh before saving again."
              : `Unable to complete request (${response.status}).`;
      throw new ApiError(
        response.status,
        typeof result?.message === "string"
          ? result.message.slice(0, 400)
          : fallback,
      );
    }
    if (!result || typeof result !== "object")
      throw new ApiError(502, "The backend returned an invalid response.");
    return result as T;
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener("abort", abort);
  }
}
export async function api(path: string, body?: unknown, token?: string) {
  return request(path, { body, token });
}
