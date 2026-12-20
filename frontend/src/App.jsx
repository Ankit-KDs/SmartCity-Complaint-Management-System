import { Suspense, lazy, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes, matchPath, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SkeletonCard } from './components/Skeleton';
import { AuthProvider } from './context/AuthContext';
import { LiveProvider } from './context/LiveContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import { TrackPage } from './pages/TrackPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { ROLES } from './utils/roles';

const CitizenHomePage = lazy(() =>
  import('./pages/CitizenHomePage').then((m) => ({ default: m.CitizenHomePage }))
);
const CitizenNewComplaintPage = lazy(() =>
  import('./pages/CitizenNewComplaintPage').then((m) => ({ default: m.CitizenNewComplaintPage }))
);
const CitizenComplaintsPage = lazy(() =>
  import('./pages/CitizenComplaintsPage').then((m) => ({ default: m.CitizenComplaintsPage }))
);
const ComplaintDetailPage = lazy(() =>
  import('./pages/ComplaintDetailPage').then((m) => ({ default: m.ComplaintDetailPage }))
);
const OfficerHomePage = lazy(() =>
  import('./pages/OfficerHomePage').then((m) => ({ default: m.OfficerHomePage }))
);
const OfficerTasksPage = lazy(() =>
  import('./pages/OfficerTasksPage').then((m) => ({ default: m.OfficerTasksPage }))
);
const AdminHomePage = lazy(() =>
  import('./pages/AdminHomePage').then((m) => ({ default: m.AdminHomePage }))
);
const AdminComplaintsPage = lazy(() =>
  import('./pages/AdminComplaintsPage').then((m) => ({ default: m.AdminComplaintsPage }))
);
const AdminEscalationsPage = lazy(() =>
  import('./pages/AdminEscalationsPage').then((m) => ({ default: m.AdminEscalationsPage }))
);
const AdminOfficersPage = lazy(() =>
  import('./pages/AdminOfficersPage').then((m) => ({ default: m.AdminOfficersPage }))
);
const AdminManagePage = lazy(() =>
  import('./pages/AdminManagePage').then((m) => ({ default: m.AdminManagePage }))
);
const AdminApprovalsPage = lazy(() =>
  import('./pages/AdminApprovalsPage').then((m) => ({ default: m.AdminApprovalsPage }))
);

const PORTAL_TITLE = 'Smart City Complaint Portal';

const ROUTE_TITLES = [
  { pattern: '/', title: PORTAL_TITLE },
  { pattern: '/login', title: `Login | ${PORTAL_TITLE}` },
  { pattern: '/register', title: `Citizen Registration | ${PORTAL_TITLE}` },
  { pattern: '/track', title: `Track Complaint | ${PORTAL_TITLE}` },
  { pattern: '/track/:trackingId', title: `Track Complaint | ${PORTAL_TITLE}` },
  { pattern: '/unauthorized', title: `Access Denied | ${PORTAL_TITLE}` },
  { pattern: '/citizen', title: `Citizen Dashboard | ${PORTAL_TITLE}` },
  { pattern: '/citizen/new', title: `Register Complaint | ${PORTAL_TITLE}` },
  { pattern: '/citizen/complaints', title: `My Complaints | ${PORTAL_TITLE}` },
  { pattern: '/citizen/complaints/:id', title: `Complaint Details | ${PORTAL_TITLE}` },
  { pattern: '/officer', title: `Officer Dashboard | ${PORTAL_TITLE}` },
  { pattern: '/officer/tasks', title: `My Tasks | ${PORTAL_TITLE}` },
  { pattern: '/officer/tasks/:id', title: `Task Details | ${PORTAL_TITLE}` },
  { pattern: '/admin', title: `Operations Dashboard | ${PORTAL_TITLE}` },
  { pattern: '/admin/complaints', title: `All Complaints | ${PORTAL_TITLE}` },
  { pattern: '/admin/complaints/:id', title: `Complaint Details | ${PORTAL_TITLE}` },
  { pattern: '/admin/escalations', title: `Escalations | ${PORTAL_TITLE}` },
  { pattern: '/admin/officers', title: `Officer Performance | ${PORTAL_TITLE}` },
  { pattern: '/admin/approvals', title: `Staff Approvals | ${PORTAL_TITLE}` },
  { pattern: '/admin/manage', title: `Manage Portal | ${PORTAL_TITLE}` },
];

function RouteTitleUpdater() {
  const { pathname } = useLocation();

  useEffect(() => {
    const matched = ROUTE_TITLES.find((entry) =>
      matchPath({ path: entry.pattern, end: true }, pathname)
    );
    document.title = matched ? matched.title : `Page Not Found | ${PORTAL_TITLE}`;
  }, [pathname]);

  return null;
}

function PageFallback() {
  return (
    <div className="space-y-4">
      <SkeletonCard />
      <SkeletonCard />
    </div>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10 * 1000,
      retry: 1,
    },
  },
});

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <LiveProvider>
            <BrowserRouter>
              <RouteTitleUpdater />
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  <Route element={<PublicLayout />}>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/track" element={<TrackPage />} />
                    <Route path="/track/:trackingId" element={<TrackPage />} />
                    <Route path="/unauthorized" element={<UnauthorizedPage />} />
                  </Route>

                  <Route element={<ProtectedRoute allowedRoles={[ROLES.CITIZEN]} />}>
                    <Route element={<DashboardLayout />}>
                      <Route path="/citizen" element={<CitizenHomePage />} />
                      <Route path="/citizen/new" element={<CitizenNewComplaintPage />} />
                      <Route path="/citizen/complaints" element={<CitizenComplaintsPage />} />
                      <Route path="/citizen/complaints/:id" element={<ComplaintDetailPage />} />
                    </Route>
                  </Route>

                  <Route element={<ProtectedRoute allowedRoles={[ROLES.OFFICER]} />}>
                    <Route element={<DashboardLayout />}>
                      <Route path="/officer" element={<OfficerHomePage />} />
                      <Route path="/officer/tasks" element={<OfficerTasksPage />} />
                      <Route path="/officer/tasks/:id" element={<ComplaintDetailPage />} />
                    </Route>
                  </Route>

                  <Route
                    element={<ProtectedRoute allowedRoles={[ROLES.STATE_ADMIN, ROLES.SUPER_ADMIN]} />}
                  >
                    <Route element={<DashboardLayout />}>
                      <Route path="/admin" element={<AdminHomePage />} />
                      <Route path="/admin/complaints" element={<AdminComplaintsPage />} />
                      <Route path="/admin/complaints/:id" element={<ComplaintDetailPage />} />
                      <Route path="/admin/escalations" element={<AdminEscalationsPage />} />
                      <Route path="/admin/officers" element={<AdminOfficersPage />} />
                      <Route path="/admin/approvals" element={<AdminApprovalsPage />} />
                    </Route>
                  </Route>

                  <Route element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]} />}>
                    <Route element={<DashboardLayout />}>
                      <Route path="/admin/manage" element={<AdminManagePage />} />
                    </Route>
                  </Route>

                  <Route element={<PublicLayout />}>
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>

            <Toaster
              position="top-right"
              toastOptions={{
                style: {
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  background: '#FFFFFF',
                  color: '#0F172A',
                  fontSize: '14px',
                },
              }}
            />
          </LiveProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
