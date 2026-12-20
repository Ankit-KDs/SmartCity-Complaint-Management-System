import { Link, NavLink, Outlet } from 'react-router-dom';
import { LogoMark } from '../components/LogoMark';
import { useAuth } from '../hooks/useAuth';
import { getRoleHomePath } from '../utils/roles';

export function PublicLayout() {
  const { isAuthenticated, user, logout } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-slate-900">
      <header className="sticky top-0 z-20 border-b border-bordergray bg-white">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3 text-navy">
            <LogoMark className="h-8 w-8" />
            <span className="text-base font-semibold tracking-tight">Smart City Complaint Portal</span>
          </Link>

          <nav className="flex items-center gap-5 text-sm font-medium">
            <NavLink
              to="/track"
              className={({ isActive }) =>
                `transition-colors duration-150 ${
                  isActive ? 'text-navy underline underline-offset-4' : 'text-slate-600 hover:text-navy'
                }`
              }
            >
              Track complaint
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
                  Register
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-6 animate-fadeIn">
        <Outlet />
      </main>

      <footer className="border-t border-bordergray bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-3 px-4 py-5 text-[13px] text-slate-500 sm:flex-row sm:items-center sm:px-6">
          <span>Smart City Complaint Portal — Municipal Civic Grievance Redressal</span>
          <div className="flex items-center gap-5">
            <Link to="/track" className="hover:text-navy">
              Track complaint
            </Link>
            <Link to="/login" className="hover:text-navy">
              Login
            </Link>
            <Link to="/register" className="hover:text-navy">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
