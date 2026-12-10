import { GraduationCap, Sparkles } from "lucide-react";
import Logo from "../common/Logo.jsx";
import ThemeToggle from "../common/ThemeToggle.jsx";

export default function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel (desktop only) */}
      <aside className="hidden flex-col justify-between bg-brand-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
            <GraduationCap size={20} aria-hidden="true" />
          </span>
          <span className="font-display text-xl font-bold">Thesora</span>
        </div>

        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-aura-100 px-3 py-1 text-sm font-medium text-amber-800">
            <Sparkles size={14} aria-hidden="true" /> Keep your aura glowing
          </span>
          <p className="mt-6 font-display text-3xl font-bold leading-snug">
            Every page you read today is a step toward the thesis you will be proud of.
          </p>
          <p className="mt-4 text-brand-200">
            Upload a paper, ask questions, and understand it faster.
          </p>
        </div>

        <p className="text-sm text-brand-200">Study smarter, one paper at a time.</p>
      </aside>

      {/* Form side */}
      <main className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:justify-end">
            <Logo className="lg:hidden" />
            <ThemeToggle />
          </div>
          <h1 className="font-display text-3xl font-bold text-slate-900">{title}</h1>
          <p className="mt-2 text-slate-600">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-center text-sm text-slate-600">{footer}</p>
        </div>
      </main>
    </div>
  );
}
