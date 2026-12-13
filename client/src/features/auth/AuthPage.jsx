import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";

export function AuthPage() {
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { session, authenticate } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const formData = new FormData(event.currentTarget);
    const credentials = Object.fromEntries(formData.entries());
    try {
      await authenticate(mode, credentials);
      navigate("/tickets", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  if (session) return <Navigate to="/tickets" replace />;

  const registering = mode === "register";
  return (
    <main className="card">
      <p className="eyebrow">SUPPORTDESK</p>
      <h1>{registering ? "Create your account" : "Welcome back"}</h1>
      <p className="muted">
        {registering ? "Register to manage your support requests." : "Sign in to continue to your support desk."}
      </p>
      <form onSubmit={handleSubmit}>
        {registering && (
          <label>
            Full name
            <input name="name" autoComplete="name" minLength="2" maxLength="80" required />
          </label>
        )}
        <label>
          Email address
          <input name="email" type="email" autoComplete="email" maxLength="254" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete={registering ? "new-password" : "current-password"} minLength={registering ? "8" : undefined} maxLength="128" required />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy}>{busy ? "Please wait..." : registering ? "Create account" : "Sign in"}</button>
      </form>
      <p className="switch-mode">
        {registering ? "Already have an account?" : "New to SupportDesk?"}{" "}
        <button className="link" onClick={() => { setError(""); setMode(registering ? "login" : "register"); }}>
          {registering ? "Sign in" : "Create an account"}
        </button>
      </p>
    </main>
  );
}
