import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ROLE_LABELS, ROLES, getRoleHomePath } from '../utils/roles';

function getNavItems(role) {
  switch (role) {
    case ROLES.CITIZEN:
      return [
        { label: 'Overview', to: '/citizen' },
        { label: 'Register a complaint', to: '/citizen/new' },
        { label: 'My complaints', to: '/citizen/complaints' },
      ];
    case ROLES.OFFICER:
      return [
        { label: 'Overview', to: '/officer' },
        { label: 'Assigned queue', to: '/officer/complaints' },
      ];
    case ROLES.STATE_ADMIN:
      return [
        { label: 'Dashboard', to: '/admin' },
        { label: 'All complaints', to: '/admin/complaints' },
        { label: 'Escalated queue', to: '/admin/escalated' },
        { label: 'Officers', to: '/admin/officers' },
      ];
    case ROLES.SUPER_ADMIN:
      return [
        { label: 'Dashboard', to: '/admin' },
        { label: 'All complaints', to: '/admin/complaints' },
        { label: 'Escalated queue', to: '/admin/escalated' },
        { label: 'Officers', to: '/admin/officers' },
        { label: 'Departments', to: '/admin/departments' },
        { label: 'Categories', to: '/admin/categories' },
        { label: 'Users', to: '/admin/users' },
      ];
    default:
      return [];
  }
}

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = getNavItems(user?.role);
  const homePath = getRoleHomePath(user?.role);

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-slate-900">
      <header className="border-b border-navy-dark bg-navy text-white">
        <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="rounded border border-navy-light p-1.5 text-white hover:bg-navy-light md:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link to={homePath} className="flex items-center gap-2 font-semibold tracking-tight">
              <span className="inline-block h-5 w-1.5 rounded-sm bg-accent" aria-hidden="true" />
              <span>Smart City Complaint Portal</span>
            </Link>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <div className="hidden text-right sm:block">
              <div className="font-medium leading-tight">{user?.name}</div>
              <div className="text-xs text-slate-300">
                {ROLE_LABELS[user?.role] || user?.role}
                {user?.stateName ? ` · ${user.stateName}` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded border border-navy-light bg-navy-dark px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-navy-light"
            >
              Logout
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav className="border-t border-navy-light bg-navy-dark px-4 py-2 md:hidden">
            <div className="mb-2 border-b border-navy-light pb-2 text-xs text-slate-300 sm:hidden">
              {user?.name} ({ROLE_LABELS[user?.role] || user?.role})
            </div>
            <ul className="space-y-1">
              {navItems.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === homePath}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      `block rounded px-3 py-2 text-sm font-medium ${
                        isActive ? 'bg-navy text-white' : 'text-slate-200 hover:bg-navy'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      <div className="flex flex-1">
        <aside className="hidden w-56 shrink-0 border-r border-bordergray bg-white md:block">
          <nav className="p-3">
            <ul className="space-y-1">
              {navItems.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === homePath}
                    className={({ isActive }) =>
                      `block rounded px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? 'border-l-4 border-accent bg-canvas text-navy'
                          : 'text-slate-700 hover:bg-canvas hover:text-navy'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
