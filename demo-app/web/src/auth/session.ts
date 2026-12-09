// Where the app keeps its session: two localStorage keys.
//   username  the signed-in email
//   token     JSON text: { Token, TokenExpiration, LoginErrors, IsLoginSuccessful }
// cypress/support/auth/config.ts names the same keys; change both together.
export const USERNAME_KEY = "username";
export const TOKEN_KEY = "token";

export interface Session {
  email: string;
  token: string;
  expiresAt: string;
}

export function readSession(now = Date.now()): Session | null {
  let stored: unknown;
  try {
    stored = JSON.parse(localStorage.getItem(TOKEN_KEY) ?? "null");
  } catch {
    return null;
  }
  if (!stored || typeof stored !== "object") return null;
  const { Token, TokenExpiration } = stored as { Token?: unknown; TokenExpiration?: unknown };
  if (typeof Token !== "string" || !Token || typeof TokenExpiration !== "string") return null;
  const expiresAt = Date.parse(TokenExpiration);
  if (Number.isNaN(expiresAt) || expiresAt <= now) return null;
  return { email: localStorage.getItem(USERNAME_KEY) ?? "", token: Token, expiresAt: TokenExpiration };
}

export function writeSession(email: string, token: string, expiresAt: string): void {
  localStorage.setItem(USERNAME_KEY, email);
  localStorage.setItem(
    TOKEN_KEY,
    JSON.stringify({ Token: token, TokenExpiration: expiresAt, LoginErrors: [], IsLoginSuccessful: true })
  );
}

export function clearSession(): void {
  localStorage.removeItem(USERNAME_KEY);
  localStorage.removeItem(TOKEN_KEY);
}
