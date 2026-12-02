import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useSession } from '../shared/hooks/useSession';
import { CropGrowthTrackingPanel } from './compositions/CropGrowthTrackingPanel';
import { CropGrowthPreview } from './compositions/CropGrowthPreview';
import type { RenderGrowthPreview } from '../shared/types/growthPreview.types';
import { Navbar } from '../shared/components/Navbar';
import { Sidebar } from '../shared/components/Sidebar';
import { hasAllowedRole } from '../shared/constants/roles';
import type { UserRole } from '../shared/constants/roles';
import { getDefaultRouteForRole, getRouteRoles } from '../shared/constants/routeAccess';

const renderCropGrowthPreview: RenderGrowthPreview = (subject, onClose) => (
  <CropGrowthPreview subject={subject} onClose={onClose} />
);

const LoginPage = lazy(() =>
  import('../features/auth/pages/LoginPage').then((mod) => ({ default: mod.LoginPage })),
);
const HomePage = lazy(() =>
  import('../features/home/pages/HomePage').then((mod) => ({ default: mod.HomePage })),
);
const MyTasksPage = lazy(() =>
  import('../features/my-tasks/pages/MyTasksPage').then((mod) => ({ default: mod.MyTasksPage })),
);
const DashboardPage = lazy(() =>
  import('../features/dashboard/pages/DashboardPage').then((mod) => ({
    default: mod.DashboardPage,
  })),
);
const PlotsPage = lazy(() =>
  import('../features/plots/pages/PlotsPage').then((mod) => ({ default: mod.PlotsPage })),
);
const CropsPage = lazy(() =>
  import('../features/crops/pages/CropsPage').then((mod) => ({ default: mod.CropsPage })),
);
const FieldRecordsPage = lazy(() =>
  import('../features/field-records/pages/FieldRecordsPage').then((mod) => ({
    default: mod.FieldRecordsPage,
  })),
);
const HarvestsPage = lazy(() =>
  import('../features/harvests/pages/HarvestsPage').then((mod) => ({ default: mod.HarvestsPage })),
);
const NewHarvestPage = lazy(() =>
  import('../features/harvests/pages/NewHarvestPage').then((mod) => ({
    default: mod.NewHarvestPage,
  })),
);
const SuppliesPage = lazy(() =>
  import('../features/supplies/pages/SuppliesPage').then((mod) => ({ default: mod.SuppliesPage })),
);
const ActivitiesPage = lazy(() =>
  import('../features/activities/pages/ActivitiesPage').then((mod) => ({
    default: mod.ActivitiesPage,
  })),
);
const NewActivityPage = lazy(() =>
  import('../features/activities/pages/NewActivityPage').then((mod) => ({
    default: mod.NewActivityPage,
  })),
);
const AssignmentsPage = lazy(() =>
  import('../features/assignments/pages/AssignmentsPage').then((mod) => ({
    default: mod.AssignmentsPage,
  })),
);
const NewAssignmentPage = lazy(() =>
  import('../features/assignments/pages/NewAssignmentPage').then((mod) => ({
    default: mod.NewAssignmentPage,
  })),
);
const UsersPage = lazy(() =>
  import('../features/users/pages/UsersPage').then((mod) => ({ default: mod.UsersPage })),
);

const RouteLoadingFallback: React.FC = () => (
  <div role="status" style={{ padding: 48, textAlign: 'center', color: 'var(--text-dim)' }}>
    Cargando módulo...
  </div>
);

const AccessDenied: React.FC = () => (
  <div role="alert" style={{ padding: 48, textAlign: 'center', color: 'var(--text-dim)' }}>
    <h2 style={{ marginBottom: 8, color: 'var(--text-primary)' }}>Acceso restringido</h2>
    <p>Su rol no tiene permisos para ver este módulo. Solicite acceso a un administrador.</p>
  </div>
);

interface ProtectedLayoutProps {
  children: React.ReactNode;
  allowedRoles?: readonly UserRole[];
}

const ProtectedLayout: React.FC<ProtectedLayoutProps> = ({ children, allowedRoles }) => {
  const { isAuthenticated, user, logout } = useSession();
  const location = useLocation();
  const navigate = useNavigate();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  const displayName = user
    ? `${user.firstName} ${user.lastName}`.trim() || user.email
    : 'AGROPACAYALES';
  const roleLabel = user?.role ?? 'Personal Autorizado';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-container">
      <Sidebar
        userDisplayName={displayName}
        userRoleLabel={roleLabel}
        onLogout={handleLogout}
        canAccess={(route) => hasAllowedRole(user?.role, getRouteRoles(route))}
      />
      <div className="main-layout">
        <Navbar />
        <main>
          {hasAllowedRole(user?.role, allowedRoles) ? (
            <Suspense fallback={<RouteLoadingFallback />}>{children}</Suspense>
          ) : (
            <AccessDenied />
          )}
        </main>
      </div>
    </div>
  );
};

const PublicOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useSession();
  if (isAuthenticated) {
    return <Navigate to={getDefaultRouteForRole(user?.role)} replace />;
  }
  return <Suspense fallback={<RouteLoadingFallback />}>{children}</Suspense>;
};

const RoleHomeRedirect: React.FC = () => {
  const { isAuthenticated, user } = useSession();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getDefaultRouteForRole(user?.role)} replace />;
};

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />

        <Route
          path="/home"
          element={
            <ProtectedLayout allowedRoles={getRouteRoles('/home')}>
              <HomePage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/my-tasks"
          element={
            <ProtectedLayout allowedRoles={getRouteRoles('/my-tasks')}>
              <MyTasksPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedLayout allowedRoles={getRouteRoles('/dashboard')}>
              <DashboardPage growthTrackingPanel={<CropGrowthTrackingPanel />} />
            </ProtectedLayout>
          }
        />
        <Route
          path="/plots"
          element={
            <ProtectedLayout allowedRoles={getRouteRoles('/plots')}>
              <PlotsPage renderGrowthPreview={renderCropGrowthPreview} />
            </ProtectedLayout>
          }
        />
        <Route
          path="/crops"
          element={
            <ProtectedLayout allowedRoles={getRouteRoles('/crops')}>
              <CropsPage renderGrowthPreview={renderCropGrowthPreview} />
            </ProtectedLayout>
          }
        />
        <Route
          path="/field-records"
          element={
            <ProtectedLayout allowedRoles={getRouteRoles('/field-records')}>
              <FieldRecordsPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/harvests"
          element={
            <ProtectedLayout allowedRoles={getRouteRoles('/harvests')}>
              <HarvestsPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/harvests/new"
          element={
            <ProtectedLayout allowedRoles={getRouteRoles('/harvests/new')}>
              <NewHarvestPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/supplies"
          element={
            <ProtectedLayout allowedRoles={getRouteRoles('/supplies')}>
              <SuppliesPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/activities"
          element={
            <ProtectedLayout allowedRoles={getRouteRoles('/activities')}>
              <ActivitiesPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/activities/new"
          element={
            <ProtectedLayout allowedRoles={getRouteRoles('/activities/new')}>
              <NewActivityPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/assignments"
          element={
            <ProtectedLayout allowedRoles={getRouteRoles('/assignments')}>
              <AssignmentsPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/assignments/new"
          element={
            <ProtectedLayout allowedRoles={getRouteRoles('/assignments/new')}>
              <NewAssignmentPage />
            </ProtectedLayout>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedLayout allowedRoles={getRouteRoles('/users')}>
              <UsersPage />
            </ProtectedLayout>
          }
        />

        <Route path="*" element={<RoleHomeRedirect />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRouter;
