import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth-store';
import { dashboardPathForDomain } from '../domain-slugs';
import { resolvePrimaryDomain } from '../primary-domain';

/** `/dashboard`: opens the dashboard of the user's primary domain. */
export function DashboardHomeRedirect() {
  const user = useAuthStore((state) => state.user);
  return <Navigate to={dashboardPathForDomain(resolvePrimaryDomain(user))} replace />;
}

/** `/`: signed-in users go to their dashboard, everyone else to sign in. */
export function IndexRedirect() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  if (isAuthenticated) {
    return <Navigate to={dashboardPathForDomain(resolvePrimaryDomain(user))} replace />;
  }
  return <Navigate to="/login" replace />;
}
