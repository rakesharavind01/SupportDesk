import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { request } from "../../lib/api.js";

const statuses = ["open", "in_progress", "resolved", "closed"];
const priorities = ["low", "medium", "high", "urgent"];

function ownerId(ticket) {
  return typeof ticket.createdBy === "string" ? ticket.createdBy : ticket.createdBy?._id;
}

export function TicketDetailPage() {
  const { ticketId } = useParams();
  const { session } = useAuth();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [body, setBody] = useState("");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadTicket = useCallback(async () => {
    const [ticketResult, commentResult] = await Promise.all([
      request(`/tickets/${ticketId}`, { token: session.token }),
      request(`/tickets/${ticketId}/comments`, { token: session.token }),
    ]);
    return { ticket: ticketResult.data, comments: commentResult.data };
  }, [session.token, ticketId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    loadTicket()
      .then(({ ticket: loadedTicket, comments: loadedComments }) => {
        if (!active) return;
        setTicket(loadedTicket);
        setComments(loadedComments);
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadTicket]);

  async function patchTicket(changes) {
    setError("");
    setSaving(true);
    try {
      const result = await request(`/tickets/${ticketId}`, {
        method: "PATCH",
        token: session.token,
        body: JSON.stringify(changes),
      });
      setTicket(result.data);
      setEditing(false);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function submitEdit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget).entries());
    await patchTicket(fields);
  }

  async function submitComment(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const result = await request(`/tickets/${ticketId}/comments`, {
        method: "POST",
        token: session.token,
        body: JSON.stringify({ body }),
      });
      setBody("");
      setComments((current) => [...current, result.data]);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteTicket() {
    if (!window.confirm("Permanently delete this ticket and its comments?")) return;
    setError("");
    setSaving(true);
    try {
      await request(`/tickets/${ticketId}`, { method: "DELETE", token: session.token });
      navigate("/tickets", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  }

  if (loading) return <div className="empty-state">Loading ticket...</div>;
  if (!ticket) return <section><p className="notice error" role="alert">{error || "Ticket not found."}</p><Link className="text-link" to="/tickets">Back to tickets</Link></section>;

  const staff = ["agent", "admin"].includes(session.user.role);
  const canEdit = staff || ownerId(ticket) === session.user.id;
  return (
    <section>
      <Link className="back-link" to="/tickets">← All tickets</Link>
      <div className="detail-heading">
        <div><p className="eyebrow">TICKET #{ticket._id.slice(-6).toUpperCase()}</p><h1>{ticket.subject}</h1><p className="muted">Created {new Date(ticket.createdAt).toLocaleString()} by {ticket.createdBy?.name ?? "you"}</p></div>
        <div className="detail-actions">{canEdit && <button className="secondary-button" onClick={() => setEditing((current) => !current)}>{editing ? "Cancel edit" : "Edit details"}</button>}<button className="danger-button" disabled={saving} onClick={deleteTicket}>Delete</button></div>
      </div>
      {error && <p className="notice error" role="alert">{error}</p>}

      <div className="detail-grid">
        <div className="panel detail-content">
          {editing ? (
            <form className="ticket-form" onSubmit={submitEdit}>
              <label>Subject<input name="subject" defaultValue={ticket.subject} minLength="3" maxLength="160" required /></label>
              <label>Description<textarea name="description" rows="7" defaultValue={ticket.description} minLength="5" maxLength="10000" required /></label>
              <div className="form-actions"><button disabled={saving}>Save changes</button></div>
            </form>
          ) : <><h2>Request details</h2><p className="description-text">{ticket.description}</p></>}

          <div className="comments-section">
            <div className="section-title"><h2>Conversation</h2><span>{comments.length} {comments.length === 1 ? "reply" : "replies"}</span></div>
            <div className="comment-list">
              {comments.map((comment) => (
                <article className="comment" key={comment._id}>
                  <div className="comment-header"><strong>{comment.author?.name ?? "SupportDesk user"}</strong><time dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleString()}</time></div>
                  <p>{comment.body}</p>
                </article>
              ))}
              {!comments.length && <p className="muted">No replies yet. Add the first message below.</p>}
            </div>
            <form className="comment-form" onSubmit={submitComment}>
              <label htmlFor="comment-body">Add a reply</label>
              <textarea id="comment-body" rows="4" maxLength="5000" value={body} onChange={(event) => setBody(event.target.value)} required placeholder="Write a message..." />
              <div className="form-actions"><span className="muted">{body.length}/5000</span><button disabled={saving || !body.trim()}>{saving ? "Sending..." : "Send reply"}</button></div>
            </form>
          </div>
        </div>

        <aside className="panel ticket-sidebar">
          <h2>Ticket properties</h2>
          <label>Status
            {staff ? <select value={ticket.status} disabled={saving} onChange={(event) => patchTicket({ status: event.target.value })}>{statuses.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select> : <span className={`badge status-${ticket.status}`}>{ticket.status.replaceAll("_", " ")}</span>}
          </label>
          <label>Priority
            {staff ? <select value={ticket.priority} disabled={saving} onChange={(event) => patchTicket({ priority: event.target.value })}>{priorities.map((value) => <option key={value} value={value}>{value}</option>)}</select> : <span className={`priority priority-${ticket.priority}`}>{ticket.priority}</span>}
          </label>
          <div className="property"><span>Assigned to</span><strong>{ticket.assignedTo?.name ?? "Unassigned"}</strong></div>
          <div className="property"><span>Last updated</span><strong>{new Date(ticket.updatedAt).toLocaleDateString()}</strong></div>
        </aside>
      </div>
    </section>
  );
}
