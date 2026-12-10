import { Navigate, Outlet, useLocation } from "react-router";
import { Loader2 } from "lucide-react";
import { useAuth } from "../hooks/useAuth.js";

function FullPageLoader() {
  return (
    <div
      className="flex min-h-screen items-center justify-center gap-3 text-slate-500"
      role="status"
    >
      <Loader2 className="animate-spin text-brand-600" aria-hidden="true" />
      Getting your study space ready...
    </div>
  );
}

// Only logged-in users may pass
export function ProtectedRoute() {
  const { isAuthenticated, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <FullPageLoader />;
  if (!isAuthenticated) {
    // Remember where they wanted to go, so login can send them back
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}

// Only logged-out users may pass (login and register pages)
export function GuestRoute() {
  const { isAuthenticated, initializing } = useAuth();

  if (initializing) return <FullPageLoader />;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
