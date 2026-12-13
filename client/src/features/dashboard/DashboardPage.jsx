import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { request } from "../../lib/api.js";

const statusNames = ["open", "in_progress", "resolved", "closed"];
const priorityNames = ["urgent", "high", "medium", "low"];

function StatsGroup({ title, values, names, tone }) {
  return (
    <section className="panel stats-panel">
      <div className="section-title"><h2>{title}</h2><span>Current tickets</span></div>
      <div className="stats-grid">
        {names.map((name) => (
          <div className="stat-tile" key={name}>
            <span className={`stat-dot ${tone}-${name}`}></span>
            <span>{name.replaceAll("_", " ")}</span>
            <strong>{values[name] ?? 0}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

export function DashboardPage() {
  const { session } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    request("/dashboard/stats", { token: session.token })
      .then((result) => { if (active) setStats(result.data); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [session.token]);

  return (
    <section>
      <div className="page-heading">
        <div><p className="eyebrow">OVERVIEW</p><h1>Dashboard</h1><p className="muted">A snapshot of the tickets in your queue.</p></div>
        <Link className="primary-link" to="/tickets">View tickets</Link>
      </div>
      {error && <p className="notice error" role="alert">{error}</p>}
      {loading ? <div className="empty-state">Loading statistics...</div> : stats && (
        <>
          <div className="total-card"><span>Total tickets</span><strong>{stats.total}</strong><span>Across your accessible queue</span></div>
          <div className="stats-columns">
            <StatsGroup title="By status" values={stats.byStatus} names={statusNames} tone="status" />
            <StatsGroup title="By priority" values={stats.byPriority} names={priorityNames} tone="priority" />
          </div>
        </>
      )}
    </section>
  );
}
