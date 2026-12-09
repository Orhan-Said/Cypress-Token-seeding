import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../auth/AuthContext";

const TIME_FORMAT = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

export function SettingsPage() {
  const { user, expiresAt, updateName, signOut } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => setName(user?.name ?? ""), [user?.name]);

  if (!user) return null;

  const onSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      await updateName(name);
      setMessage({ kind: "ok", text: "Saved." });
    } catch (reason) {
      setMessage({ kind: "error", text: reason instanceof Error ? reason.message : "Could not save." });
    } finally {
      setSaving(false);
    }
  };

  const onSignOut = () => {
    signOut();
    navigate("/login", { replace: true });
  };

  return (
    <>
      <div className="page__header">
        <div>
          <h1 className="page__title" data-testid="page-title">
            Account settings
          </h1>
          <p className="page__subtitle">Your profile and this browser's session.</p>
        </div>
      </div>

      <section className="card card--padded" aria-labelledby="profile-heading">
        <h2 className="card__title" id="profile-heading">
          Profile
        </h2>
        <form className="form form--narrow" onSubmit={onSave}>
          <label className="field">
            <span className="field__label">Email</span>
            <input className="input" type="email" value={user.email} readOnly data-testid="account-email" />
            <span className="field__hint">You sign in with this address. It cannot be changed here.</span>
          </label>
          <label className="field">
            <span className="field__label">Display name</span>
            <input
              className="input"
              name="name"
              maxLength={60}
              value={name}
              onChange={(event) => setName(event.target.value)}
              data-testid="display-name"
            />
          </label>
          <div className="form__actions">
            <button className="button button--primary" type="submit" disabled={saving || name.trim() === user.name} data-testid="save-profile">
              {saving ? "Saving" : "Save changes"}
            </button>
            {message && (
              <span className={message.kind === "ok" ? "form__ok" : "form__error"} role="status" data-testid="profile-status">
                {message.text}
              </span>
            )}
          </div>
        </form>
      </section>

      <section className="card card--padded" aria-labelledby="session-heading">
        <h2 className="card__title" id="session-heading">
          Session
        </h2>
        <p className="muted">
          Signed in as <strong data-testid="session-email">{user.email}</strong>
          {expiresAt ? ` until ${TIME_FORMAT.format(new Date(expiresAt))}.` : "."}
        </p>
        <button className="button" type="button" onClick={onSignOut}>
          Sign out of this browser
        </button>
      </section>
    </>
  );
}
