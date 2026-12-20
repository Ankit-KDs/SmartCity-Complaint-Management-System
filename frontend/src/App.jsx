import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { LiveProvider } from './context/LiveContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { AdminCategoriesPage } from './pages/AdminCategoriesPage';
import { AdminComplaintsPage } from './pages/AdminComplaintsPage';
import { AdminDepartmentsPage } from './pages/AdminDepartmentsPage';
import { AdminEscalatedPage } from './pages/AdminEscalatedPage';
import { AdminHomePage } from './pages/AdminHomePage';
import { AdminOfficersPage } from './pages/AdminOfficersPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { CitizenComplaintsPage } from './pages/CitizenComplaintsPage';
import { CitizenHomePage } from './pages/CitizenHomePage';
import { CitizenNewComplaintPage } from './pages/CitizenNewComplaintPage';
import { ComplaintDetailPage } from './pages/ComplaintDetailPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OfficerComplaintsPage } from './pages/OfficerComplaintsPage';
import { OfficerHomePage } from './pages/OfficerHomePage';
import { RegisterPage } from './pages/RegisterPage';
import { TrackPage } from './pages/TrackPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { ROLES } from './utils/roles';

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
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LiveProvider>
          <BrowserRouter>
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
                  <Route path="/officer/complaints" element={<OfficerComplaintsPage />} />
                  <Route path="/officer/complaints/:id" element={<ComplaintDetailPage />} />
                </Route>
              </Route>

              <Route element={<ProtectedRoute allowedRoles={[ROLES.STATE_ADMIN, ROLES.SUPER_ADMIN]} />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/admin" element={<AdminHomePage />} />
                  <Route path="/admin/complaints" element={<AdminComplaintsPage />} />
                  <Route path="/admin/complaints/:id" element={<ComplaintDetailPage />} />
                  <Route path="/admin/escalated" element={<AdminEscalatedPage />} />
                  <Route path="/admin/officers" element={<AdminOfficersPage />} />
                </Route>
              </Route>

              <Route element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]} />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/admin/departments" element={<AdminDepartmentsPage />} />
                  <Route path="/admin/categories" element={<AdminCategoriesPage />} />
                  <Route path="/admin/users" element={<AdminUsersPage />} />
                </Route>
              </Route>

              <Route element={<PublicLayout />}>
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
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
  );
}
