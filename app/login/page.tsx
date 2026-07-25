'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

type Mode = 'login' | 'register';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const TETROMINO_COLORS = ['#00E5FF', '#FFFF00', '#9B59B6', '#2ECC71', '#E74C3C', '#3498DB', '#E67E22'];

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
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex gap-1 mb-6 justify-center">
          {TETROMINO_COLORS.map((color, i) => (
            <div
              key={i}
              className="w-5 h-5 sm:w-6 sm:h-6 rounded-sm"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>

        <div className="bg-white border-2 border-primary rounded-lg p-6 shadow-lg">
          <div className="flex border-2 border-primary rounded mb-6">
            <button
              type="button"
              onClick={() => { setMode('login'); resetForm(); }}
              className={`flex-1 py-2.5 text-center font-bold text-sm tracking-wide transition-colors
                ${mode === 'login'
                  ? 'bg-primary text-white'
                  : 'bg-white text-primary hover:bg-gray-50'}`}
              style={{ borderRadius: mode === 'login' ? '0' : '0' }}
            >
              LOGIN
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); resetForm(); }}
              className={`flex-1 py-2.5 text-center font-bold text-sm tracking-wide transition-colors
                ${mode === 'register'
                  ? 'bg-primary text-white'
                  : 'bg-white text-primary hover:bg-gray-50'}`}
            >
              REGISTER
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="bg-red-50 text-danger text-sm p-3 rounded mb-4 border border-red-200"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="username" className="block text-sm font-semibold text-primary mb-1">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                  autoComplete="username"
                  className="w-full px-3 py-2 border-2 border-primary rounded text-text bg-white
                    focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20
                    disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  placeholder="Your username"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-primary mb-1">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                autoComplete="email"
                className="w-full px-3 py-2 border-2 border-primary rounded text-text bg-white
                  focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20
                  disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-primary mb-1">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="w-full px-3 py-2 border-2 border-primary rounded text-text bg-white
                  focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20
                  disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-secondary text-white font-bold text-lg py-3 px-4 rounded
                hover:brightness-110 focus-visible:outline-none focus-visible:ring-2
                focus-visible:ring-secondary focus-visible:ring-offset-2
                disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  {mode === 'login' ? 'SIGNING IN...' : 'CREATING...'}
                </span>
              ) : (
                mode === 'login' ? 'SIGN IN' : 'CREATE ACCOUNT'
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-text">
            {mode === 'login' ? (
              <>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={toggleMode}
                  className="text-secondary font-bold hover:underline focus-visible:underline focus-visible:outline-none"
                >
                  Register
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={toggleMode}
                  className="text-secondary font-bold hover:underline focus-visible:underline focus-visible:outline-none"
                >
                  Sign In
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
