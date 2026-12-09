// The app-specific part of the helper. Change this file to match your app;
// the rest of the helper does not know your login payload or token shape.

export interface TestUser {
  email: string;
  password: string;
}

/**
 * What the demo app's POST /api/login answers, 200 on success and 401 with the
 * same shape on failure. Change it to match your API.
 */
export interface LoginResponse {
  IsSuccessful: boolean;
  Message?: string;
  Data: {
    IsLoginSuccessful: boolean;
    Token: string | null;
    TokenExpiration: string | null;
  };
}

/** What the app keeps in localStorage under `tokenKey`, as JSON text. */
export interface StoredToken {
  Token: string;
  TokenExpiration: string;
  LoginErrors: string[];
  IsLoginSuccessful: true;
}

export const authConfig = {
  /** Login endpoint, relative to baseUrl. */
  loginPath: "/api/login",
  /** Endpoint that answers 200 for a good token and anything else for a bad one. */
  validatePath: "/api/me",
  /** localStorage keys the app reads. */
  usernameKey: "username",
  tokenKey: "token",
  /** The login request body. */
  loginBody: (user: TestUser) => ({
    UserName: user.email,
    Password: user.password,
  }),
  /** How the validate request carries the token. */
  authHeader: (token: StoredToken) => ({ Authorization: `Bearer ${token.Token}` }),
} as const;
