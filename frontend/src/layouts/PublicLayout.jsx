import { Link, NavLink, Outlet } from 'react-router-dom';

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-slate-900">
      <header className="border-b border-bordergray bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 text-navy">
            <span className="inline-block h-6 w-1.5 rounded-sm bg-accent" aria-hidden="true" />
            <span className="text-base font-semibold tracking-tight">Smart City Complaint Portal</span>
          </Link>

          <nav className="flex items-center gap-4 text-sm font-medium">
            <NavLink
              to="/track"
              className={({ isActive }) =>
                isActive ? 'text-navy underline underline-offset-4' : 'text-slate-700 hover:text-navy'
              }
            >
              Track complaint
            </NavLink>
            <NavLink
              to="/login"
              className={({ isActive }) =>
                isActive ? 'text-navy underline underline-offset-4' : 'text-slate-700 hover:text-navy'
              }
            >
              Login
            </NavLink>
            <NavLink
              to="/register"
              className="rounded border border-navy bg-navy px-3 py-1.5 text-white transition-colors hover:bg-navy-dark"
            >
              Register
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-bordergray bg-white">
        <div className="mx-auto flex max-w-5xl flex-col justify-between gap-2 px-4 py-4 text-xs text-slate-600 sm:flex-row sm:px-6">
          <span>Smart City Complaint Portal — Municipal Civic Grievance Redressal</span>
          <span>Public Service Desk</span>
        </div>
      </footer>
    </div>
  );
}
