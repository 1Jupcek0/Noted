import { useEffect, useState } from 'react';
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { selectUser, useAuth } from '../store/useAuth';
import { useData } from '../store/useData';
import { Icon, type IconName } from './Icon';
import { Toasts } from './Toasts';

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/inbox', label: 'Schránka', icon: 'inbox' },
  { to: '/projects', label: 'Projekty', icon: 'folder' },
  { to: '/calendar', label: 'Kalendář', icon: 'calendar' },
  { to: '/reports', label: 'Reporty', icon: 'chart' },
  { to: '/search', label: 'Hledání', icon: 'search' },
  { to: '/account', label: 'Účet', icon: 'user' },
];

/** Ochrana tras: nepřihlášený uživatel je přesměrován na přihlášení. */
export function RequireAuth() {
  const current = useAuth((s) => s.current);
  const location = useLocation();
  if (!current) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Shell />;
}

function Shell() {
  const user = useAuth(selectUser);
  const logout = useAuth((s) => s.logout);
  const navigate = useNavigate();
  const inboxCount = useData((s) => s.tasks.filter((t) => t.projectId === null && !t.done).length);
  const projectsCount = useData((s) => s.projects.length);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('noted.sidebar') === '1');

  useEffect(() => {
    try {
      localStorage.setItem('noted.sidebar', collapsed ? '1' : '0');
    } catch {
      /* ignorováno */
    }
  }, [collapsed]);

  return (
    <div className={`app${collapsed ? ' collapsed' : ''}`}>
      <aside className="sidebar">
        <div className="brand">
          <span className="logo">N</span>
          <strong>Noted</strong>
          <button
            className="icon-btn collapse"
            aria-label={collapsed ? 'Rozbalit menu' : 'Sbalit menu'}
            onClick={() => setCollapsed((c) => !c)}
          >
            <Icon name="menu" />
          </button>
        </div>
        <nav aria-label="Hlavní navigace">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} aria-label={n.label} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
              <Icon name={n.icon} />
              <span className="label">{n.label}</span>
              {n.to === '/inbox' && inboxCount > 0 && <span className="badge">{inboxCount}</span>}
              {n.to === '/projects' && projectsCount > 0 && <span className="badge">{projectsCount}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className="who">{user?.displayName}</span>
          <button
            className="btn ghost small"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            Odhlásit
          </button>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
      <Toasts />
    </div>
  );
}
