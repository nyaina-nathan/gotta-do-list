'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

type Mode = 'login' | 'register';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FIELD_CLASS =
  'h-11 w-full rounded-[14px] border border-line bg-canvas/70 px-3.5 text-sm font-medium text-ink placeholder:text-muted transition-[border-color,background-color,box-shadow] duration-150 focus:border-accent focus:bg-white focus:outline-none focus:ring-4 focus:ring-accent/10 disabled:cursor-not-allowed disabled:opacity-50';

const LABEL_CLASS = 'mb-1.5 block text-xs font-semibold text-ink-soft';

const TAB_BUTTON =
  'pressable flex-1 rounded-full px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas';

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function resetForm() {
    setEmail('');
    setPassword('');
    setUsername('');
    setError('');
  }

  function toggleMode() {
    setMode((m) => (m === 'login' ? 'register' : 'login'));
    resetForm();
  }

  function validate(): string | null {
    if (!email || !EMAIL_RE.test(email)) return 'Please enter a valid email address';
    if (!password) return 'Password is required';
    if (password.length < 8) return 'Password must be at least 8 characters';
    if (mode === 'register' && !username.trim()) return 'Username is required';
    return null;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = mode === 'login'
        ? { email, password }
        : { email, password, username };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Something went wrong');
      }

      router.push('/');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-canvas px-4 py-10">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-card-lavender opacity-90 blur-3xl" />
        <div className="absolute -bottom-28 -left-24 h-80 w-80 rounded-full bg-card-peach opacity-80 blur-3xl" />
        <div className="absolute left-[10%] top-[14%] h-24 w-24 rotate-[-12deg] rounded-[28px] bg-card-blue/80" />
        <div className="absolute bottom-[15%] right-[12%] h-20 w-20 rotate-[10deg] rounded-[24px] bg-card-mint/85" />
        <div className="absolute right-[20%] top-[16%] hidden h-14 w-14 rotate-[18deg] rounded-[18px] bg-card-pink/90 sm:block" />
      </div>

      <div className="relative w-full max-w-[400px]">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-accent text-white shadow-[0_12px_24px_-12px_rgba(109,74,255,0.95)]"
            aria-hidden="true"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 12.5l4.2 4.2L19 7" />
            </svg>
          </span>
          <span className="text-[19px] font-extrabold lowercase tracking-[-0.04em] text-ink">
            gotta-do
          </span>
        </div>

        <div className="rounded-[28px] border border-white/90 bg-panel p-5 shadow-panel sm:p-7">
          <div className="mb-5">
            <h1 className="text-2xl font-bold tracking-[-0.04em] text-ink">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h1>
            <p className="mt-1.5 text-sm font-medium text-muted">
              {mode === 'login'
                ? 'Sign in to pick up where you left off.'
                : 'A few details and your projects are ready.'}
            </p>
          </div>

          <div className="flex rounded-full border border-line bg-canvas p-1">
            <button
              type="button"
              onClick={() => { setMode('login'); resetForm(); }}
              aria-pressed={mode === 'login'}
              className={`${TAB_BUTTON} ${
                mode === 'login'
                  ? 'bg-ink text-white shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); resetForm(); }}
              aria-pressed={mode === 'register'}
              className={`${TAB_BUTTON} ${
                mode === 'register'
                  ? 'bg-ink text-white shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-danger/15 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger"
              >
                <svg className="mt-0.5 h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path strokeLinecap="round" d="M12 7.5v5M12 16.2v.1" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label htmlFor="username" className={LABEL_CLASS}>
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                  autoComplete="username"
                  className={FIELD_CLASS}
                  placeholder="Your username"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className={LABEL_CLASS}>
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                autoComplete="email"
                className={FIELD_CLASS}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="password" className={LABEL_CLASS}>
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className={FIELD_CLASS}
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="pressable flex h-11 w-full items-center justify-center rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-[#2b2738] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white motion-reduce:animate-none" />
                  {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                </span>
              ) : (
                mode === 'login' ? 'Sign in' : 'Create account'
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm font-medium text-muted">
            {mode === 'login' ? (
              <>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={toggleMode}
                  className="rounded font-semibold text-accent-strong hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={toggleMode}
                  className="rounded font-semibold text-accent-strong hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
