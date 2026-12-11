import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";
import {
  LayoutDashboard,
  Library,
  Upload,
  Settings,
  Menu,
  X,
  Sparkles,
  LogOut,
} from "lucide-react";
import Logo from "../common/Logo.jsx";
import ThemeToggle from "../common/ThemeToggle.jsx";
import { useAuth } from "../../hooks/useAuth.js";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/library", label: "My Library", icon: Library },
  { to: "/upload", label: "Upload", icon: Upload },
  { to: "/settings", label: "Settings", icon: Settings },
];

function NavItems({ onNavigate }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {links.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"
            }`
          }
        >
          <Icon size={18} aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function StudyNudge() {
  return (
    <div className="mt-auto rounded-2xl bg-aura-100 p-4 text-sm text-amber-900">
      <p className="flex items-center gap-1.5 font-semibold">
        <Sparkles size={14} aria-hidden="true" /> Small steps count
      </p>
      <p className="mt-1">Read just one page today. Momentum builds from there.</p>
    </div>
  );
}

function UserCard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const displayName = user?.fullName ?? user?.name ?? user?.email ?? "Student";

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700"
        aria-hidden="true"
      >
        {displayName.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900">{displayName}</p>
        {user?.email && <p className="truncate text-xs text-slate-500">{user.email}</p>}
      </div>
      <button
        type="button"
        onClick={handleLogout}
        aria-label="Log out"
        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
      >
        <LogOut size={18} aria-hidden="true" />
      </button>
    </div>
  );
}

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen lg:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>
      {/* Desktop sidebar (hidden below the "lg" breakpoint) */}
      <aside className="hidden w-64 shrink-0 flex-col gap-8 border-r border-slate-200 bg-white p-5 lg:flex">
        <div className="flex items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>
        <NavItems />
        <StudyNudge />
        <UserCard />
      </aside>

      {/* Mobile top bar (hidden from "lg" upward) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          >
            <Menu size={22} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Mobile slide-in menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute left-0 top-0 flex h-full w-72 flex-col gap-8 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <Logo />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <NavItems onNavigate={() => setMenuOpen(false)} />
            <StudyNudge />
            <UserCard />
          </aside>
        </div>
      )}

      {/* Page content appears here */}
      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 p-4 outline-none sm:p-8">
        <Outlet />
      </main>
    </div>
  );
}
