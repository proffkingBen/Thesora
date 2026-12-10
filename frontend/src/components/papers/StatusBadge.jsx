import {
  Clock,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
} from "lucide-react";

const styles = {
  PENDING: {
    label: "Queued",
    icon: Clock,
    classes: "bg-slate-100 text-slate-700",
  },
  PROCESSING: {
    label: "Processing",
    icon: Loader2,
    classes: "bg-blue-50 text-blue-700",
    spin: true,
  },
  READY: {
    label: "Ready",
    icon: CheckCircle2,
    classes: "bg-emerald-50 text-emerald-700",
  },
  FAILED: {
    label: "Failed",
    icon: AlertTriangle,
    classes: "bg-red-50 text-red-700",
  },
};

export default function StatusBadge({ status }) {
  const key = String(status ?? "").toUpperCase();
  const style = styles[key] ?? {
    label: status || "Unknown",
    icon: HelpCircle,
    classes: "bg-slate-100 text-slate-600",
  };
  const Icon = style.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${style.classes}`}
    >
      <Icon
        size={12}
        className={style.spin ? "animate-spin" : ""}
        aria-hidden="true"
      />
      {style.label}
    </span>
  );
}
