import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  Lock,
  Mail,
} from 'lucide-react';
import { useLogin } from '../../hooks/useAuth';
import { useAuthStore } from '../../store/authStore';
import { LoginFormError } from '../../components/LoginFormError';
import { BrandLogo, OffsiteMark } from '../../components/BrandLogo';
import { Button } from '../../components/ui/Button';

const REMEMBER_EMAIL_KEY = 'offsite-remember-email';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClass =
  'h-10 w-full rounded-md border border-border bg-surface pl-10 text-sm text-ink placeholder:text-muted outline-none transition focus:ring-2 focus:ring-navy/15';

export default function LoginPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState(() => localStorage.getItem(REMEMBER_EMAIL_KEY) ?? '');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(() => Boolean(localStorage.getItem(REMEMBER_EMAIL_KEY)));
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const accessToken = useAuthStore((s) => s.accessToken);
  const login = useLogin();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? '/dashboard';

  if (accessToken) {
    return <Navigate to={from} replace />;
  }

  function validate(): boolean {
    const value = email.trim();
    let valid = true;

    if (!value) {
      setEmailError(t('auth.emailRequired'));
      valid = false;
    } else if (!EMAIL_RE.test(value)) {
      setEmailError(t('auth.emailInvalid'));
      valid = false;
    } else {
      setEmailError(null);
    }

    if (!password) {
      setPasswordError(t('auth.passwordRequired'));
      valid = false;
    } else {
      setPasswordError(null);
    }

    return valid;
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;

    if (remember) {
      localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
    } else {
      localStorage.removeItem(REMEMBER_EMAIL_KEY);
    }

    login.mutate(
      { email: email.trim(), password },
      {
        onSuccess: () => navigate(from, { replace: true }),
        onError: () => setFormError(t('auth.loginError')),
      },
    );
  }

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-navy lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="arch-grid-light pointer-events-none absolute inset-0" aria-hidden="true" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full border border-white/10"
        />
        <OffsiteMark
          className="pointer-events-none absolute -bottom-12 -right-12 h-64 w-64 text-white/[0.06]"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <BrandLogo tone="light" />
        </div>

        <div className="relative z-10 max-w-md">
          <div className="mb-6 h-px w-12 bg-orange" aria-hidden="true" />
          <h1 className="text-display font-semibold tracking-tight text-white">
            {t('auth.sidebarTagline')}
          </h1>
          <p className="mt-4 text-sm leading-6 text-white/70">
            {t('auth.sidebarDescription')}
          </p>

          <ul className="mt-8 space-y-2.5">
            {[
              { icon: FolderKanban, label: t('auth.featureProjects') },
              { icon: CalendarCheck, label: t('auth.featureAttendance') },
              { icon: FileText, label: t('auth.featureDocuments') },
            ].map((item) => (
              <li
                key={item.label}
                className="flex items-center gap-3 rounded-md border border-white/10 bg-white/5 px-3.5 py-2.5"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white/10 text-orange">
                  <item.icon className="h-4 w-4" />
                </span>
                <span className="text-sm text-white/80">{item.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-3 text-xs text-white/50">
          <OffsiteMark className="h-4 w-4" />
          {t('auth.internalWorkspace')}
        </div>
      </aside>

      <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12 sm:px-6 lg:px-12">
        <div className="arch-grid-paper pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative z-10 w-full max-w-md">
          <div className="mb-10 lg:hidden">
            <BrandLogo />
          </div>

          <div className="rounded-lg border border-border bg-surface p-8 shadow-card">
            <span className="mb-5 flex items-center gap-3" aria-hidden="true">
              <OffsiteMark className="h-5 w-5 text-navy" />
              <span className="h-px w-10 bg-orange" />
            </span>

            <h2 className="text-2xl font-bold leading-9 tracking-tight text-ink">
              {t('auth.loginTitle')}
            </h2>
            <p className="mt-1 text-sm text-muted">{t('auth.loginSubtitle')}</p>

            {formError && (
              <div className="mt-5">
                <LoginFormError message={formError} />
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink">
                  {t('auth.email')}
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError(null);
                      if (formError) setFormError(null);
                    }}
                    placeholder={t('auth.enterEmail')}
                    aria-invalid={Boolean(emailError)}
                    aria-describedby={emailError ? 'email-error' : undefined}
                    className={`${inputClass} ${emailError ? 'border-danger/60 focus:border-danger/60' : 'border-border focus:border-navy/50'}`}
                  />
                </div>
                {emailError && (
                  <p id="email-error" role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {emailError}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-ink">
                  {t('auth.password')}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) setPasswordError(null);
                      if (formError) setFormError(null);
                    }}
                    placeholder={t('auth.enterPassword')}
                    aria-invalid={Boolean(passwordError)}
                    aria-describedby={passwordError ? 'password-error' : undefined}
                    className={`${inputClass} pr-10 ${passwordError ? 'border-danger/60 focus:border-danger/60' : 'border-border focus:border-navy/50'}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                    className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-muted transition hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {passwordError && (
                  <p id="password-error" role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {passwordError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-graphite">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-border accent-orange"
                  />
                  {t('auth.rememberMe')}
                </label>
              </div>

              <Button
                type="submit"
                size="lg"
                loading={login.isPending}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                className="w-full"
              >
                {login.isPending ? t('auth.signingIn') : t('auth.signIn')}
              </Button>
            </form>
          </div>

          <p className="mt-6 text-center text-xs text-muted">
            {t('auth.accessManaged')}
          </p>
        </div>
      </main>
    </div>
  );
}
