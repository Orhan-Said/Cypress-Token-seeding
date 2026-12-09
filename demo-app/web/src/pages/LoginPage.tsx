import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { useAuth } from "../auth/AuthContext";
import { Logo } from "../components/Logo";

/** Only same-site paths are allowed as a return address. */
export function safeNext(next: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/login")) return "/";
  return next;
}

export function LoginPage() {
  const { status, sessionEnded, signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === "signed_in" && !pending) return <Navigate to={next} replace />;

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      await signIn(email.trim(), password);
      navigate(next, { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign-in failed. Try again.");
      setPending(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth__card">
        <div className="auth__brand">
          <Logo />
          <span>Mosswork</span>
        </div>
        <h1 className="auth__title">Sign in to your workspace</h1>
        {sessionEnded && !error && (
          <p className="notice" role="status" data-testid="session-ended">
            Your session has ended. Sign in again to continue.
          </p>
        )}
        <form className="form" onSubmit={onSubmit} noValidate data-testid="login-form">
          <label className="field">
            <span className="field__label">Email</span>
            <input
              className="input"
              type="email"
              name="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={pending}
              data-testid="login-email"
            />
          </label>
          <label className="field">
            <span className="field__label">Password</span>
            <input
              className="input"
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={pending}
              data-testid="login-password"
            />
          </label>
          {error && (
            <p className="alert" role="alert" data-testid="login-error">
              {error}
            </p>
          )}
          <button className="button button--primary button--block" type="submit" disabled={pending} aria-busy={pending} data-testid="login-submit">
            {pending && <span className="spinner spinner--small" aria-hidden="true" />}
            {pending ? "Signing in" : "Sign in"}
          </button>
        </form>
        <p className="auth__hint">This is a demo app for testing. Use the account the test run gave you.</p>
      </div>
    </div>
  );
}
