import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { AdminHomePage } from './pages/AdminHomePage';
import { CitizenHomePage } from './pages/CitizenHomePage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OfficerHomePage } from './pages/OfficerHomePage';
import { RegisterPage } from './pages/RegisterPage';
import { TrackPage } from './pages/TrackPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { ROLES } from './utils/roles';

export default function App() {
  return (
    <AuthProvider>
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
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[ROLES.OFFICER]} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/officer" element={<OfficerHomePage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[ROLES.STATE_ADMIN, ROLES.SUPER_ADMIN]} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/admin" element={<AdminHomePage />} />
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
            borderRadius: '4px',
            border: '1px solid #D9D7D0',
            background: '#FFFFFF',
            color: '#1E293B',
            fontSize: '14px',
          },
        }}
      />
    </AuthProvider>
  );
}
