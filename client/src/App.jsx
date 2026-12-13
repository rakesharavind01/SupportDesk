import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useNavigate } from "react-router-dom";
import { useAuth } from "./features/auth/AuthContext.jsx";
import { AuthPage } from "./features/auth/AuthPage.jsx";
import { DashboardPage } from "./features/dashboard/DashboardPage.jsx";
import { TicketCreatePage } from "./features/tickets/TicketCreatePage.jsx";
import { TicketDetailPage } from "./features/tickets/TicketDetailPage.jsx";
import { TicketListPage } from "./features/tickets/TicketListPage.jsx";

function ProtectedRoute() {
  const { session } = useAuth();
  return session ? <Outlet /> : <Navigate to="/login" replace />;
}

function AppLayout() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();

  function signOut() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/tickets">SupportDesk<span>.</span></Link>
        <nav aria-label="Main navigation">
          <Link to="/tickets">Tickets</Link>
          <Link to="/tickets/new">Create ticket</Link>
          <Link to="/dashboard">Dashboard</Link>
        </nav>
        <div className="account">
          <div><strong>{session.user.name}</strong><small>{session.user.role}</small></div>
          <button className="quiet-button" onClick={signOut}>Sign out</button>
        </div>
      </header>
      <main className="workspace"><Outlet /></main>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route index element={<Navigate to="/tickets" replace />} />
            <Route path="/tickets" element={<TicketListPage />} />
            <Route path="/tickets/new" element={<TicketCreatePage />} />
            <Route path="/tickets/:ticketId" element={<TicketDetailPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/tickets" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
