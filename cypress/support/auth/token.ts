// Pure functions. They call no Cypress commands, so they are easy to test.
import type { LoginResponse, StoredToken } from "./config";

/**
 * Turns a login response into the text the app keeps in localStorage.
 * Throws if the API did not report a successful login.
 */
export function toStoredToken(email: string, response: LoginResponse | null | undefined): string {
  // The response may not have the expected shape at all (an error page, an
  // empty body), so every field is read defensively.
  const { Token, TokenExpiration, IsLoginSuccessful }: Partial<LoginResponse["Data"]> = response?.Data ?? {};
  if (!response?.IsSuccessful || !IsLoginSuccessful || !Token || !TokenExpiration) {
    throw new Error(`Login failed for ${email}: the API did not report a successful login.`);
  }
  const stored: StoredToken = {
    Token,
    TokenExpiration,
    LoginErrors: [],
    IsLoginSuccessful: true,
  };
  return JSON.stringify(stored);
}

/** Parses the stored text. Returns null for a missing, broken or incomplete value. */
export function readStoredToken(text: string | null): StoredToken | null {
  if (!text) return null;
  try {
    const value = JSON.parse(text) as Partial<StoredToken> | null;
    if (value && typeof value.Token === "string" && value.Token && typeof value.TokenExpiration === "string") {
      return value as StoredToken;
    }
  } catch {
    // fall through: not JSON
  }
  return null;
}

/** True when the token's own expiry time is not in the future. */
export function isExpired(token: StoredToken, nowMs: number): boolean {
  const expiresAt = Date.parse(token.TokenExpiration);
  return Number.isNaN(expiresAt) || expiresAt <= nowMs;
}
