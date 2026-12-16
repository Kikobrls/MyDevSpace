import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { initials } from "../utils/format";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: "bi-grid-1x2-fill", end: true },
  { to: "/profile", label: "Profile", icon: "bi-person-fill" },
  { to: "/education", label: "Education", icon: "bi-mortarboard-fill" },
  { to: "/skills", label: "Skills", icon: "bi-lightning-charge-fill" },
  { to: "/experience", label: "Experiences", icon: "bi-briefcase-fill" },
  { to: "/learning", label: "Learning", icon: "bi-book-half" },
  { to: "/projects", label: "Projects", icon: "bi-kanban-fill" },
  { to: "/portfolio", label: "Portfolio", icon: "bi-window-stack" },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="app-shell">
      {sidebarOpen ? (
        <div
          className="sidebar-backdrop d-lg-none"
          role="presentation"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <aside className={`app-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <span className="brand-mark">
            <i className="bi bi-code-slash" aria-hidden="true" />
          </span>
          <div>
            <div className="fw-bold">MyDevSpace</div>
            <div className="brand-sub">Learning · Projects · Portfolio</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-link-item ${isActive ? "active" : ""}`}
              onClick={() => setSidebarOpen(false)}
            >
              <i className={`bi ${item.icon}`} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <span className="user-avatar">{initials(user?.email ?? "")}</span>
            <div className="overflow-hidden">
              <div className="small fw-semibold text-truncate">{user?.email}</div>
              <div className="small text-white-50">Owner</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-outline-light btn-sm w-100 mt-3"
            onClick={() => void handleLogout()}
          >
            <i className="bi bi-box-arrow-right me-2" aria-hidden="true" />
            Logout
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="mobile-topbar d-lg-none">
          <button
            type="button"
            className="btn btn-light"
            aria-label="Buka menu"
            onClick={() => setSidebarOpen(true)}
          >
            <i className="bi bi-list fs-4" aria-hidden="true" />
          </button>
          <span className="fw-bold">MyDevSpace</span>
          <span style={{ width: 42 }} />
        </header>
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
