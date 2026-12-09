// Every API call goes through here. It adds the bearer token, and on a 401 it
// clears the stored session and tells the auth layer, which sends the visitor
// to /login.
import { clearSession, readSession } from "../auth/session";
import type { LoginResponse } from "./types";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

let onUnauthorized: () => void = () => {};

/** The auth layer registers what happens when the server refuses the token. */
export function setUnauthorizedHandler(handler: () => void): () => void {
  onUnauthorized = handler;
  return () => {
    if (onUnauthorized === handler) onUnauthorized = () => {};
  };
}

async function errorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    if (body.error) return body.error;
  } catch {
    // not JSON
  }
  return `Request failed (${response.status})`;
}

export async function apiRequest<T>(path: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const session = readSession();
  const headers: Record<string, string> = { accept: "application/json" };
  if (session) headers.authorization = `Bearer ${session.token}`;
  if (init.body !== undefined) headers["content-type"] = "application/json";

  const response = await fetch(path, {
    method: init.method ?? "GET",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: init.signal,
  });
  if (response.status === 401) {
    clearSession();
    onUnauthorized();
    throw new ApiError(401, "Your session has ended.");
  }
  if (!response.ok) throw new ApiError(response.status, await errorMessage(response));
  return (await response.json()) as T;
}

/** POST /api/login. Resolves with the token, or throws an Error with a message for the form. */
export async function requestLogin(email: string, password: string): Promise<{ token: string; expiresAt: string }> {
  let response: Response;
  try {
    response = await fetch("/api/login", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ UserName: email, Password: password }),
    });
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }
  let body: LoginResponse | null = null;
  try {
    body = (await response.json()) as LoginResponse;
  } catch {
    // handled below
  }
  const token = body?.Data?.Token;
  const expiresAt = body?.Data?.TokenExpiration;
  if (!response.ok || !body?.IsSuccessful || !token || !expiresAt) {
    throw new Error(body?.Message ?? "Sign-in failed. Try again.");
  }
  return { token, expiresAt };
}
