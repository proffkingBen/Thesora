import { Link } from "react-router";
import Logo from "./Logo.jsx";

export default function PlaceholderPage({ title, phase }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <Logo />
      <h1 className="font-display text-3xl font-bold text-slate-900">
        {title}
      </h1>
      {phase && (
        <p className="text-slate-500">
          This screen will be built in Phase {phase}.
        </p>
      )}
      <Link
        to="/"
        className="rounded-xl bg-brand-600 px-5 py-2.5 font-medium text-white transition hover:bg-brand-700"
      >
        Back home
      </Link>
    </main>
  );
}
