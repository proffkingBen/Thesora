import { Sparkles } from "lucide-react";

export default function ComingSoon({ title, phase }) {
  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-slate-900">
        {title}
      </h1>
      <p className="mt-2 flex items-center gap-2 text-slate-500">
        <Sparkles size={16} className="text-aura-500" aria-hidden="true" />
        This page will be built in Phase {phase}.
      </p>
    </div>
  );
}
