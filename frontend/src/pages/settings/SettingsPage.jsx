import { useState } from "react";
import { useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LogOut, Moon, CheckCircle2, AlertCircle } from "lucide-react";
import Card from "../../components/common/Card.jsx";
import Input from "../../components/common/Input.jsx";
import PasswordInput from "../../components/common/PasswordInput.jsx";
import Button from "../../components/common/Button.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { useTheme } from "../../hooks/useTheme.js";
import { profileSchema, changePasswordSchema } from "../../utils/authSchemas.js";
import { changePassword } from "../../services/authService.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { formatDate } from "../../utils/formatters.js";

function describeError(error) {
  if (error.response?.status === 404) {
    return "The server does not support this yet. Ask whoever runs the backend to add it.";
  }
  return getErrorMessage(error);
}

function FormMessage({ message }) {
  if (!message) return null;
  const ok = message.type === "success";
  const Icon = ok ? CheckCircle2 : AlertCircle;
  return (
    <div
      role={ok ? "status" : "alert"}
      className={`flex items-start gap-2 rounded-xl p-3 text-sm ${
        ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
      }`}
    >
      <Icon size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      {message.text}
    </div>
  );
}

function ProfileCard() {
  const { user, updateProfile } = useAuth();
  const [message, setMessage] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: user?.fullName ?? user?.name ?? "" },
  });

  async function onSubmit(values) {
    setMessage(null);
    try {
      await updateProfile(values);
      reset(values); // the saved name becomes the new starting point
      setMessage({ type: "success", text: "Your name has been updated." });
    } catch (error) {
      setMessage({ type: "error", text: describeError(error) });
    }
  }

  return (
    <Card>
      <h2 className="font-display text-xl font-bold text-slate-900">Profile</h2>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-5">
        <FormMessage message={message} />
        <Input label="Full name" autoComplete="name" error={errors.fullName?.message} {...register("fullName")} />
        <Input
          label="Email address"
          type="email"
          value={user?.email ?? ""}
          readOnly
          hint="Your email address cannot be changed here."
        />
        <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
          {isSubmitting ? "Saving..." : "Save changes"}
        </Button>
      </form>
    </Card>
  );
}

function PasswordCard() {
  const [message, setMessage] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmNewPassword: "" },
  });

  async function onSubmit({ currentPassword, newPassword }) {
    setMessage(null);
    try {
      
      await changePassword({ currentPassword, newPassword });
      reset(); // clear the three fields
      setMessage({ type: "success", text: "Your password has been changed." });
    } catch (error) {
      setMessage({ type: "error", text: describeError(error) });
    }
  }

  return (
    <Card>
      <h2 className="font-display text-xl font-bold text-slate-900">Change password</h2>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-5">
        <FormMessage message={message} />
        <PasswordInput
          label="Current password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          {...register("currentPassword")}
        />
        <PasswordInput
          label="New password"
          autoComplete="new-password"
          hint="At least 8 characters, with a letter and a number."
          error={errors.newPassword?.message}
          {...register("newPassword")}
        />
        <PasswordInput
          label="Confirm new password"
          autoComplete="new-password"
          error={errors.confirmNewPassword?.message}
          {...register("confirmNewPassword")}
        />
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? "Updating..." : "Update password"}
        </Button>
      </form>
    </Card>
  );
}

function AppearanceCard() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <Card className="flex items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <Moon size={20} aria-hidden="true" />
        </span>
        <div>
          <h2 id="dark-mode-label" className="font-semibold text-slate-900">Dark mode</h2>
          <p className="text-sm text-slate-600">Easier on the eyes for late-night study sessions.</p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-labelledby="dark-mode-label"
        onClick={toggleTheme}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
          isDark ? "bg-brand-600" : "bg-slate-300"
        }`}
      >
        {/* Inline colour so the knob stays white in dark mode too */}
        <span
          style={{ backgroundColor: "#ffffff" }}
          className={`inline-block h-5 w-5 rounded-full shadow transition-transform ${
            isDark ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </Card>
  );
}

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900">Profile and settings</h1>
        <p className="mt-1 text-slate-600">Manage your account and how Thesora looks.</p>
      </div>

      <ProfileCard />
      <PasswordCard />
      <AppearanceCard />

      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold text-slate-900">Account</h2>
          {user?.createdAt && (
            <p className="text-sm text-slate-600">Member since {formatDate(user.createdAt)}</p>
          )}
        </div>
        <Button variant="secondary" onClick={handleLogout}>
          <LogOut size={16} aria-hidden="true" /> Log out
        </Button>
      </Card>
    </div>
  );
}
