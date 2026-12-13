import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { request } from "../../lib/api.js";

export function TicketCreatePage() {
  const { session } = useAuth();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const result = await request("/tickets", {
        method: "POST",
        token: session.token,
        body: JSON.stringify(values),
      });
      navigate(`/tickets/${result.data._id}`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="form-page">
      <Link className="back-link" to="/tickets">← Back to tickets</Link>
      <div className="page-heading"><div><p className="eyebrow">NEW REQUEST</p><h1>Create a ticket</h1><p className="muted">Tell us what you need help with.</p></div></div>
      <form className="panel ticket-form" onSubmit={submit}>
        <label>Subject
          <input name="subject" minLength="3" maxLength="160" required placeholder="A short summary of the issue" />
        </label>
        <label>Description
          <textarea name="description" rows="7" minLength="5" maxLength="10000" required placeholder="Add the details our support team needs..." />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="form-actions"><Link className="text-link" to="/tickets">Cancel</Link><button disabled={saving}>{saving ? "Creating..." : "Submit ticket"}</button></div>
      </form>
    </section>
  );
}
