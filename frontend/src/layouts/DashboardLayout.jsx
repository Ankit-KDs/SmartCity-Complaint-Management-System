import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bell,
  ChevronDown,
  ClipboardList,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Settings,
  User as UserIcon,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { dashboardApi } from '../api/dashboardApi';
import { LogoMark } from '../components/LogoMark';
import { Modal } from '../components/Modal';
import { useLive } from '../context/LiveContext';
import { useAuth } from '../hooks/useAuth';
import { formatFullDate, formatRelativeTime, formatStatusLabel } from '../utils/dateUtils';
import { ROLE_LABELS, ROLES, getRoleHomePath } from '../utils/roles';

function getNavGroups(role, pendingApprovalsCount = 0) {
  switch (role) {
    case ROLES.CITIZEN:
      return [
        {
          heading: 'Citizen Desk',
          items: [
            { label: 'Overview', to: '/citizen', icon: LayoutDashboard },
            { label: 'Register a complaint', to: '/citizen/new', icon: FilePlus2 },
            { label: 'My complaints', to: '/citizen/complaints', icon: ClipboardList },
          ],
        },
      ];
    case ROLES.OFFICER:
      return [
        {
          heading: 'Officer Desk',
          items: [
            { label: 'Dashboard', to: '/officer', icon: LayoutDashboard },
            { label: 'My tasks', to: '/officer/tasks', icon: ClipboardList },
          ],
        },
      ];
    case ROLES.STATE_ADMIN:
      return [
        {
          heading: 'Operations',
          items: [
            { label: 'Dashboard', to: '/admin', icon: LayoutDashboard },
            { label: 'Complaints', to: '/admin/complaints', icon: ClipboardList },
            { label: 'Escalations', to: '/admin/escalations', icon: AlertTriangle },
            { label: 'Officers', to: '/admin/officers', icon: Users },
            { label: 'Approvals', to: '/admin/approvals', icon: UserCheck, badge: pendingApprovalsCount },
          ],
        },
      ];
    case ROLES.SUPER_ADMIN:
      return [
        {
          heading: 'Operations',
          items: [
            { label: 'Dashboard', to: '/admin', icon: LayoutDashboard },
            { label: 'Complaints', to: '/admin/complaints', icon: ClipboardList },
            { label: 'Escalations', to: '/admin/escalations', icon: AlertTriangle },
            { label: 'Officers', to: '/admin/officers', icon: Users },
            { label: 'Approvals', to: '/admin/approvals', icon: UserCheck, badge: pendingApprovalsCount },
          ],
        },
        {
          heading: 'Administration',
          items: [{ label: 'Manage', to: '/admin/manage', icon: Settings }],
        },
      ];
    default:
      return [];
  }
}

function getInitials(name) {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getPageTitle(pathname, navGroups) {
  for (const group of navGroups) {
    for (const item of group.items) {
      if (item.to === pathname) {
        return item.label;
      }
    }
  }
  if (
    pathname.startsWith('/citizen/complaints/') ||
    pathname.startsWith('/officer/tasks/') ||
    pathname.startsWith('/admin/complaints/')
  ) {
    return 'Complaint Details';
  }
  return 'Dashboard';
}

function getComplaintDetailPath(role, complaintId) {
  if (role === ROLES.OFFICER) return `/officer/tasks/${complaintId}`;
  if (role === ROLES.STATE_ADMIN || role === ROLES.SUPER_ADMIN) {
    return `/admin/complaints/${complaintId}`;
  }
  return `/citizen/complaints/${complaintId}`;
}

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAllAsRead, liveStatus } = useLive();
  const navigate = useNavigate();
  const location = useLocation();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [nowTick, setNowTick] = useState(() => Date.now());

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const isAdmin = user?.role === ROLES.STATE_ADMIN || user?.role === ROLES.SUPER_ADMIN;
  const approvalsCountQuery = useQuery({
    queryKey: ['pending-approvals-count', user?.role, user?.stateId],
    queryFn: () => dashboardApi.getStats().then((res) => res?.pendingApprovalsCount ?? 0),
    enabled: isAdmin,
    refetchInterval: 15000,
    refetchIntervalInBackground: false,
  });

  const navGroups = getNavGroups(user?.role, approvalsCountQuery.data ?? 0);
  const homePath = getRoleHomePath(user?.role);
  const pageTitle = getPageTitle(location.pathname, navGroups);
  const initials = getInitials(user?.name);
  const roleLabel = ROLE_LABELS[user?.role] || user?.role;

  useEffect(() => {
    if (!liveStatus.active && notifications.length === 0) return undefined;
    const timer = window.setInterval(() => setNowTick(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, [liveStatus.active, notifications.length]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  function handleLogout() {
    setProfileOpen(false);
    logout();
    navigate('/login', { replace: true });
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    const targetPath =
      user?.role === ROLES.STATE_ADMIN || user?.role === ROLES.SUPER_ADMIN
        ? `/admin/complaints?keyword=${encodeURIComponent(trimmed)}`
        : user?.role === ROLES.OFFICER
        ? `/officer/tasks?keyword=${encodeURIComponent(trimmed)}`
        : `/citizen/complaints?keyword=${encodeURIComponent(trimmed)}`;
    navigate(targetPath);
    setSearchQuery('');
  }

  function renderSidebarContent(onNavigate) {
    return (
      <div className="flex h-full flex-col bg-navy text-white">
        <div className="flex items-center justify-between border-b border-navy-light px-5 py-4">
          <Link to={homePath} onClick={onNavigate} className="flex items-center gap-3">
            <LogoMark className="h-8 w-8 shrink-0" />
            <div>
              <div className="text-sm font-semibold leading-tight text-white">Smart City</div>
              <div className="text-xs text-slate-300">Complaint Portal</div>
            </div>
          </Link>
          {onNavigate && (
            <button
              type="button"
              onClick={onNavigate}
              aria-label="Close navigation menu"
              className="rounded-md p-1 text-slate-300 hover:bg-navy-light hover:text-white md:hidden"
            >
              <X className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {navGroups.map((group) => (
            <div key={group.heading}>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {group.heading}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === homePath}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-md border-l-[3px] px-3 py-2 text-sm font-medium transition-colors duration-150 ${
                            isActive
                              ? 'border-accent bg-navy-light text-white'
                              : 'border-transparent text-slate-300 hover:bg-navy-light/60 hover:text-white'
                          }`
                        }
                      >
                        <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
                        <span className="flex-1">{item.label}</span>
                        {item.badge > 0 && (
                          <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold leading-none text-white">
                            {item.badge}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-navy-light p-4">
          <div className="flex items-center gap-3 rounded-lg bg-navy-dark/70 px-3 py-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{user?.name}</p>
              <p className="truncate text-xs text-slate-300">
                {roleLabel}
                {user?.stateName ? ` · ${user.stateName}` : ''}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-canvas text-slate-900">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 md:block">
        {renderSidebarContent(undefined)}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 transition-opacity duration-150"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-50 h-full w-64 shrink-0 shadow-sm">
            {renderSidebarContent(() => setDrawerOpen(false))}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-bordergray bg-white">
          <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-md border border-bordergray p-2 text-slate-700 transition-colors duration-150 hover:bg-slate-50 md:hidden"
              >
                <Menu className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
              <div className="flex items-center gap-2 text-sm">
                <span className="hidden text-slate-400 sm:inline">{roleLabel}</span>
                <span className="hidden text-slate-300 sm:inline">/</span>
                <span className="font-semibold text-slate-900">{pageTitle}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              {liveStatus.active && (
                <div className="flex items-center gap-2 rounded-md border border-bordergray bg-canvas px-2.5 py-1 text-xs text-slate-600">
                  <span className="relative flex h-2 w-2" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
                  </span>
                  <span className="font-medium text-emerald-700">Live</span>
                  {liveStatus.updatedAt && (
                    <span
                      className="hidden text-slate-500 sm:inline"
                      title={formatFullDate(liveStatus.updatedAt)}
                    >
                      · Updated {formatRelativeTime(liveStatus.updatedAt, nowTick)}
                    </span>
                  )}
                  {liveStatus.onRefresh && (
                    <button
                      type="button"
                      onClick={liveStatus.onRefresh}
                      disabled={liveStatus.isFetching}
                      aria-label="Refresh data"
                      title="Refresh now"
                      className="rounded p-0.5 text-slate-500 transition-colors duration-150 hover:bg-white hover:text-navy disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${liveStatus.isFetching ? 'animate-spin' : ''}`}
                        strokeWidth={1.75}
                      />
                    </button>
                  )}
                </div>
              )}

              <form onSubmit={handleSearchSubmit} className="relative hidden lg:block">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400"
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search complaints or tracking ID..."
                  aria-label="Search complaints"
                  className="w-56 rounded-lg border border-bordergray bg-canvas py-1.5 pl-9 pr-3 text-sm text-slate-900 transition-colors duration-150 placeholder:text-slate-400 focus:border-navy focus:bg-white focus:outline-none"
                />
              </form>

              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Notifications"
                  className="relative rounded-md border border-bordergray bg-white p-2 text-slate-600 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-900"
                >
                  <Bell className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute -right-12 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-lg border border-bordergray bg-white shadow-sm sm:right-0">
                    <div className="flex items-center justify-between border-b border-bordergray px-4 py-3">
                      <span className="text-sm font-semibold text-slate-900">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllAsRead}
                          className="text-xs font-medium text-navy hover:underline"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <div className="px-4 py-6 text-center text-[13px] text-slate-500">
                        No status updates yet. Live polling checks for changes every 15 seconds.
                      </div>
                    ) : (
                      <ul className="max-h-72 divide-y divide-bordergray overflow-y-auto">
                        {notifications.map((item) => (
                          <li key={item.id}>
                            <Link
                              to={getComplaintDetailPath(user?.role, item.complaintId)}
                              onClick={() => setNotifOpen(false)}
                              className={`block px-4 py-3 text-sm transition-colors duration-150 hover:bg-slate-50 ${
                                !item.read ? 'bg-amber-50/50' : ''
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-medium text-slate-900">
                                  {item.message ||
                                    `${item.trackingId} is now ${formatStatusLabel(item.newStatus)}`}
                                </span>
                                {!item.read && (
                                  <span
                                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent"
                                    aria-hidden="true"
                                  />
                                )}
                              </div>
                              <p
                                className="mt-0.5 text-xs text-slate-500"
                                title={formatFullDate(item.timestamp)}
                              >
                                {formatRelativeTime(item.timestamp, nowTick)}
                              </p>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-md border border-bordergray bg-white px-2.5 py-1.5 text-sm transition-colors duration-150 hover:bg-slate-50"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white">
                    {initials}
                  </span>
                  <span className="hidden max-w-[120px] truncate font-medium text-slate-800 sm:inline">
                    {user?.name}
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-lg border border-bordergray bg-white py-1 shadow-sm">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setProfileModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-slate-700 transition-colors duration-150 hover:bg-slate-50"
                    >
                      <UserIcon className="h-[18px] w-[18px] text-slate-500" strokeWidth={1.75} />
                      <span>My profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-red-700 transition-colors duration-150 hover:bg-red-50"
                    >
                      <LogOut className="h-[18px] w-[18px]" strokeWidth={1.75} />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 p-4 sm:p-6 animate-fadeIn">
          <Outlet />
        </main>
      </div>

      <Modal open={profileModalOpen} onClose={() => setProfileModalOpen(false)} title="My profile">
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-4 border-b border-bordergray pb-2">
            <dt className="text-slate-500">Name</dt>
            <dd className="font-medium text-slate-900">{user?.name}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-bordergray pb-2">
            <dt className="text-slate-500">Email</dt>
            <dd className="font-medium text-slate-900">{user?.email}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-bordergray pb-2">
            <dt className="text-slate-500">Role</dt>
            <dd className="font-medium text-slate-900">{roleLabel}</dd>
          </div>
          {user?.stateName && (
            <div className="flex justify-between gap-4 border-b border-bordergray pb-2">
              <dt className="text-slate-500">State</dt>
              <dd className="font-medium text-slate-900">{user.stateName}</dd>
            </div>
          )}
          {user?.departmentName && (
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Department</dt>
              <dd className="font-medium text-slate-900">{user.departmentName}</dd>
            </div>
          )}
        </dl>
      </Modal>
    </div>
  );
}
