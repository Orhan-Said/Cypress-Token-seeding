import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, apiRequest, requestLogin, setUnauthorizedHandler } from "../api/client";
import type { User } from "../api/types";
import { TOKEN_KEY, clearSession, readSession, writeSession } from "./session";

type Status = "checking" | "signed_in" | "signed_out";

interface AuthValue {
  status: Status;
  user: User | null;
  /** Expiry of the current token, ISO text. */
  expiresAt: string | null;
  /** True after the server refused a token the app was using. */
  sessionEnded: boolean;
  signIn(email: string, password: string): Promise<void>;
  signOut(): void;
  updateName(name: string): Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>(() => (readSession() ? "checking" : "signed_out"));
  const [user, setUser] = useState<User | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(() => readSession()?.expiresAt ?? null);
  const [sessionEnded, setSessionEnded] = useState(false);

  const endSession = useCallback((byServer: boolean) => {
    clearSession();
    setUser(null);
    setExpiresAt(null);
    setStatus("signed_out");
    setSessionEnded(byServer);
  }, []);

  // A 401 from any API call ends the session.
  useEffect(() => setUnauthorizedHandler(() => endSession(true)), [endSession]);

  // On load, ask the server who the stored token belongs to.
  useEffect(() => {
    if (status !== "checking") return;
    const controller = new AbortController();
    apiRequest<User>("/api/me", { signal: controller.signal })
      .then((me) => {
        setUser(me);
        setStatus("signed_in");
      })
      .catch((error: unknown) => {
        // A 401 has already ended the session through the handler above.
        if (controller.signal.aborted || (error instanceof ApiError && error.status === 401)) return;
        endSession(false);
      });
    return () => controller.abort();
  }, [status, endSession]);

  // Signing out in another tab signs this tab out too.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if ((event.key === TOKEN_KEY || event.key === null) && !readSession()) endSession(false);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [endSession]);

  const signIn = useCallback(async (email: string, password: string) => {
    const login = await requestLogin(email, password);
    writeSession(email, login.token, login.expiresAt);
    const me = await apiRequest<User>("/api/me");
    setUser(me);
    setExpiresAt(login.expiresAt);
    setSessionEnded(false);
    setStatus("signed_in");
  }, []);

  const signOut = useCallback(() => endSession(false), [endSession]);

  const updateName = useCallback(async (name: string) => {
    const me = await apiRequest<User>("/api/me", { method: "PATCH", body: { name } });
    setUser(me);
  }, []);

  const value = useMemo(
    () => ({ status, user, expiresAt, sessionEnded, signIn, signOut, updateName }),
    [status, user, expiresAt, sessionEnded, signIn, signOut, updateName]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}
