import { Link, NavLink, Outlet } from 'react-router-dom';
import { PhoneCall, ShieldCheck } from 'lucide-react';
import { LogoMark } from '../components/LogoMark';
import { useAuth } from '../hooks/useAuth';
import { getRoleHomePath } from '../utils/roles';

export function PublicLayout() {
  const { isAuthenticated, user, logout } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-slate-900">
      <div className="grid h-1 w-full grid-cols-3" aria-hidden="true">
        <div className="bg-accent" />
        <div className="bg-white" />
        <div className="bg-emerald-700" />
      </div>

      <div className="border-b border-navy-light bg-navy-dark text-xs text-slate-200">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
            <span>Municipal Civic Services &amp; Public Grievance Redressal Portal</span>
          </div>
          <div className="hidden items-center gap-4 text-slate-300 sm:flex">
            <span className="inline-flex items-center gap-1.5">
              <PhoneCall className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
              <span>Civic Helpline: 1800-000-1916</span>
            </span>
            <span>|</span>
            <Link to="/track" className="hover:text-white">
              Track Status
            </Link>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-20 border-b border-bordergray bg-white shadow-sm">
        <div className="mx-auto flex h-[70px] max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3 text-navy">
            <LogoMark className="h-10 w-10 shrink-0" />
            <div>
              <div className="text-base font-semibold leading-tight tracking-tight text-navy">
                Smart City Complaint Portal
              </div>
              <div className="text-xs text-slate-500">
                Department of Urban Local Bodies &amp; Civic Services
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-4 text-sm font-medium sm:gap-6">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `hidden transition-colors duration-150 sm:inline ${
                  isActive ? 'text-navy underline underline-offset-4' : 'text-slate-600 hover:text-navy'
                }`
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/track"
              className={({ isActive }) =>
                `transition-colors duration-150 ${
                  isActive ? 'text-navy underline underline-offset-4' : 'text-slate-600 hover:text-navy'
                }`
              }
            >
              Track Complaint
            </NavLink>
            {isAuthenticated && user ? (
              <>
                <Link
                  to={getRoleHomePath(user.role)}
                  className="rounded-md bg-navy px-3.5 py-2 text-white transition-colors duration-150 hover:bg-navy-dark"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="text-slate-600 transition-colors duration-150 hover:text-navy"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    `transition-colors duration-150 ${
                      isActive ? 'text-navy underline underline-offset-4' : 'text-slate-600 hover:text-navy'
                    }`
                  }
                >
                  Login
                </NavLink>
                <NavLink
                  to="/register"
                  className="rounded-md bg-navy px-3.5 py-2 text-white transition-colors duration-150 hover:bg-navy-dark"
                >
                  Citizen Register
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1 animate-fadeIn">
        <Outlet />
      </main>

      <footer className="border-t-4 border-accent bg-navy-dark text-slate-300">
        <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-10 text-sm sm:px-6 md:grid-cols-3">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 text-white">
              <LogoMark className="h-7 w-7" />
              <span className="font-semibold">Smart City Complaint Portal</span>
            </div>
            <p className="text-[13px] leading-relaxed text-slate-400">
              Official municipal portal for registering, routing, and tracking civic service
              grievances across state urban departments under time-bound SLA norms.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Portal Services
            </h3>
            <ul className="space-y-1.5 text-[13px]">
              <li>
                <Link to="/" className="hover:text-white">
                  Portal Home
                </Link>
              </li>
              <li>
                <Link to="/track" className="hover:text-white">
                  Track Complaint Status
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white">
                  New Citizen Registration
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white">
                  Citizen / Officer / Admin Login
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Citizen Charter
            </h3>
            <ul className="space-y-1.5 text-[13px] text-slate-400">
              <li>Automated SLA escalation for overdue complaints</li>
              <li>7-day reopen window for resolved grievances</li>
              <li>Supported evidence uploads: JPG / PNG up to 2 MB</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-navy-light bg-navy-dark/80">
          <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-2 px-4 py-4 text-xs text-slate-400 sm:flex-row sm:px-6">
            <span>Smart City Complaint Portal — Municipal Civic Grievance Redressal</span>
            <span>Public Grievance Monitoring System</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
