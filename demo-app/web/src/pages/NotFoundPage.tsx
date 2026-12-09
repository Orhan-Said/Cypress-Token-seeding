import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <div className="empty-page" data-testid="not-found">
      <h1 className="page__title">Page not found</h1>
      <p className="page__subtitle">There is nothing at this address.</p>
      <Link className="button" to="/">
        Back to dashboard
      </Link>
    </div>
  );
}
