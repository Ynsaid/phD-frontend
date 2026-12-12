import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from 'lucide-react'
import { Link, Navigate, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, KeyRound, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Logo from "@/components/common/Logo";
import LanguageSelect from "@/components/layout/LanguageSelect";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { useAdminAuth } from "@/admin/AdminAuth";
import { ApiError } from "@/api/client";
import { useAuthCopy } from "@/admin/auth-copy";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export default function AdminLoginPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const { status, pending, signIn, refreshSession } = useAdminAuth();
  const copy = useAuthCopy();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestedFrom = (location.state as { from?: unknown } | null)?.from;
  const from =
    typeof requestedFrom === "string" &&
    /^\/admin(?:\/documents(?:\/new|\/[a-f0-9-]+\/edit)?|\/catalog|\/reports)?$/i.test(
      requestedFrom,
    )
      ? requestedFrom
      : "/admin";
  useDocumentTitle(t("admin.login.title"));

  if (status === "authenticated") return <Navigate to={from} replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending || status === "checking" || status === "error") return;
    if (!email.trim() || !password) {
      setError(t("admin.login.missing"));
      return;
    }
    setError(null);
    try {
      const ok = await signIn(email, password);
      if (!ok) setError(copy.invalid);
    } catch (error) {
      setError(
        error instanceof ApiError && error.status === 429
          ? copy.rateLimit
          : copy.loginError,
      );
    } finally {
      setPassword("");
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-muted/30">
      <header className="flex h-16 items-center justify-between px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-1">
          <LanguageSelect />
          <ThemeToggle />
        </div>
      </header>
      <main
        id="main"
        className="flex flex-1 items-center justify-center px-4 py-10"
      >
        <div className="w-full max-w-sm">
          <div className="rounded-xl border bg-card p-6 shadow-sm sm:p-8">
            <span className="flex size-10 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <KeyRound className="size-5" aria-hidden />
            </span>
            <h1 className="mt-5 text-xl font-semibold">
              {t("admin.login.title")}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("admin.login.subtitle")}
            </p>
            {status === "checking" ? (
              <p
                role="status"
                className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"
              >
                <LoaderCircle className="size-4 animate-spin" />
                {t("common.loading")}
              </p>
            ) : status === "error" ? (
              <div className="mt-6 space-y-3">
                <p role="alert" className="text-sm text-danger">
                  {copy.sessionError}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void refreshSession()}
                >
                  <RefreshCw />
                  {t("common.retry")}
                </Button>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-6 grid gap-4">
                {/* Email Field */}
                <div className="grid gap-2">
                  <Label htmlFor="admin-email">{t("admin.login.email")}</Label>
                  <Input
                    id="admin-email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={!!error}
                    required
                    disabled={!!pending}
                  />
                </div>
                {/* Password Field */}
                <div className="grid gap-2">
                  <Label htmlFor="admin-password">{t("admin.login.password")}</Label>
                  <div className="relative">
                    <Input
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      aria-invalid={!!error}
                      required
                      disabled={!!pending}
                      className="pe-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      disabled={!!pending}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      aria-pressed={showPassword}
                      className="absolute inset-y-0 end-0 flex w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                </div>
                {error && (
                  <p role="alert" className="text-sm text-danger">
                    {error}
                  </p>
                )}
                <Button type="submit" disabled={!!pending} className="mt-1">
                  {pending && <LoaderCircle className="animate-spin" />}
                  {t("admin.login.submit")}
                </Button>
              </form>
            )}
          </div>
          <Link
            to="/"
            className="mx-auto mt-6 flex w-fit items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
            {t("admin.login.back")}
          </Link>
        </div>
      </main>
    </div>
  );
}
