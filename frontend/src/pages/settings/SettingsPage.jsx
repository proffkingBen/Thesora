import { useNavigate } from "react-router";
import { LogOut, Info } from "lucide-react";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { formatDate } from "../../utils/formatters.js";

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const displayName = user?.fullName ?? user?.name ?? "Student";

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900">Profile and settings</h1>
        <p className="mt-1 text-slate-600">Your account details.</p>
      </div>

      <Card>
        <div className="flex items-center gap-4">
          <span
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-100 font-display text-2xl font-bold text-brand-700"
            aria-hidden="true"
          >
            {displayName.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-slate-900">{displayName}</p>
            {user?.email && <p className="truncate text-slate-600">{user.email}</p>}
          </div>
        </div>

        <dl className="mt-6 grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-slate-500">Full name</dt>
            <dd className="mt-1 font-medium text-slate-900">{displayName}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Email address</dt>
            <dd className="mt-1 break-all font-medium text-slate-900">{user?.email ?? "Not available"}</dd>
          </div>
          {user?.createdAt && (
            <div>
              <dt className="text-sm text-slate-500">Member since</dt>
              <dd className="mt-1 font-medium text-slate-900">{formatDate(user.createdAt)}</dd>
            </div>
          )}
        </dl>
      </Card>

      <Card className="flex items-start gap-3 bg-slate-50">
        <Info size={18} className="mt-0.5 shrink-0 text-slate-500" aria-hidden="true" />
        <p className="text-sm text-slate-600">
          Changing your password and other account settings are not available yet.
        </p>
      </Card>

      <div>
        <Button variant="secondary" onClick={handleLogout}>
          <LogOut size={16} aria-hidden="true" /> Log out
        </Button>
      </div>
    </div>
  );
}
