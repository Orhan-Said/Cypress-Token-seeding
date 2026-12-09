import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../auth/AuthContext";

/** Lets signed-in visitors through; sends everyone else to /login and back afterwards. */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "checking") {
    return (
      <div className="boot" data-testid="app-loading" role="status">
        <span className="spinner" aria-hidden="true" />
        Loading your workspace
      </div>
    );
  }
  if (status === "signed_out") {
    const next = location.pathname + location.search;
    const target = next === "/" ? "/login" : `/login?next=${encodeURIComponent(next)}`;
    return <Navigate to={target} replace />;
  }
  return <Outlet />;
}
