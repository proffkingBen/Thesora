import { Link } from "react-router";
import { GraduationCap } from "lucide-react";

export default function Logo({ className = "" }) {
  return (
    <Link to="/" className={`inline-flex items-center gap-2 ${className}`}>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
        <GraduationCap size={20} aria-hidden="true" />
      </span>
      <span className="font-display text-xl font-bold text-brand-900">
        Thesora
      </span>
    </Link>
  );
}
