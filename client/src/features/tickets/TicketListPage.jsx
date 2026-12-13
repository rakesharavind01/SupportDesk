import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { request } from "../../lib/api.js";

const statuses = ["open", "in_progress", "resolved", "closed"];
const priorities = ["low", "medium", "high", "urgent"];

function label(value) {
  return value.replaceAll("_", " ");
}

export function TicketListPage() {
  const { session } = useAuth();
  const [filters, setFilters] = useState({ q: "", status: "", priority: "" });
  const [draft, setDraft] = useState(filters);
  const [page, setPage] = useState(1);
  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page), limit: "10", sortBy: "updatedAt", order: "desc" });
    for (const [key, value] of Object.entries(filters)) {
      if (value) params.set(key, value);
    }

    setLoading(true);
    setError("");
    request(`/tickets?${params}`, { token: session.token })
      .then((result) => {
        if (!active) return;
        setTickets(result.data);
        setPagination(result.pagination);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [filters, page]);

  function applyFilters(event) {
    event.preventDefault();
    setFilters({ ...draft, q: draft.q.trim() });
    setPage(1);
  }

  const totalPages = Math.max(pagination.pages, 1);
  return (
    <section>
      <div className="page-heading">
        <div><p className="eyebrow">SUPPORT QUEUE</p><h1>{["agent", "admin"].includes(session.user.role) ? "All tickets" : "Your tickets"}</h1><p className="muted">{pagination.total} tickets found</p></div>
        <Link className="primary-link" to="/tickets/new">＋ New ticket</Link>
      </div>

      <form className="filter-bar" onSubmit={applyFilters}>
        <label className="search-field">Search tickets
          <input value={draft.q} onChange={(event) => setDraft({ ...draft, q: event.target.value })} maxLength="100" placeholder="Search subject or description" />
        </label>
        <label>Status
          <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>
            <option value="">All statuses</option>
            {statuses.map((status) => <option key={status} value={status}>{label(status)}</option>)}
          </select>
        </label>
        <label>Priority
          <select value={draft.priority} onChange={(event) => setDraft({ ...draft, priority: event.target.value })}>
            <option value="">All priorities</option>
            {priorities.map((priority) => <option key={priority} value={priority}>{priority}</option>)}
          </select>
        </label>
        <button>Apply filters</button>
      </form>

      {error && <p className="notice error" role="alert">{error}</p>}
      {loading ? <div className="empty-state">Loading tickets...</div> : (
        <div className="ticket-list">
          {tickets.map((ticket) => (
            <Link className="ticket-row" to={`/tickets/${ticket._id}`} key={ticket._id}>
              <div className="ticket-main">
                <span className="ticket-id">#{ticket._id.slice(-6).toUpperCase()}</span>
                <h2>{ticket.subject}</h2>
                <p>{ticket.description}</p>
              </div>
              <div className="ticket-meta">
                <span className={`badge status-${ticket.status}`}>{label(ticket.status)}</span>
                <span className={`priority priority-${ticket.priority}`}>{ticket.priority}</span>
                <time dateTime={ticket.updatedAt}>{new Date(ticket.updatedAt).toLocaleDateString()}</time>
              </div>
            </Link>
          ))}
          {!tickets.length && !error && <div className="empty-state">No tickets match these filters.</div>}
        </div>
      )}

      <div className="pagination">
        <span>Page {pagination.pages ? pagination.page : 1} of {totalPages}</span>
        <div>
          <button className="secondary-button" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)}>Previous</button>
          <button className="secondary-button" disabled={page >= totalPages || loading} onClick={() => setPage((current) => current + 1)}>Next</button>
        </div>
      </div>
    </section>
  );
}
