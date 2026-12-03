import React, { useState } from 'react';
import { Sparkles, Lock, Mail, ArrowRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export const LoginScreen: React.FC = () => {
  const [mode, setMode] = useState<'password' | 'magic'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (mode === 'password') {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (authError) {
          setError(authError.message);
        }
      } else {
        const { error: otpError } = await supabase.auth.signInWithOtp({
          email: normalizedEmail,
          options: {
            shouldCreateUser: false,
            emailRedirectTo: window.location.origin,
          },
        });
        if (otpError) {
          setError(otpError.message);
        } else {
          setMessage('If this email is authorized, a sign-in link has been sent.');
        }
      }
    } catch {
      setError('Unable to reach the authentication service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#faf7fb] px-4 py-10 font-sans text-[#302a35]">
      <div className="w-full max-w-md rounded-2xl border border-[#e8e1eb] bg-white p-7 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#512064] text-white">
            <Sparkles className="h-6 w-6 fill-white/20" />
          </div>
          <div>
            <p className="text-sm font-extrabold tracking-wide text-[#512064]">BRAINY STARS</p>
            <p className="text-xs font-medium text-[#716879]">Academic Operating System</p>
          </div>
        </div>

        <h1 className="text-xl font-bold text-[#302a35]">Academic In-Charge Sign In</h1>
        <p className="mt-1 text-xs text-[#817687]">
          Invite-only access for authorized Brainy Stars academic leadership.
        </p>

        <div className="mt-5 flex rounded-lg border border-[#e8e1eb] bg-[#faf7fb] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode('password');
              setError(null);
              setMessage(null);
            }}
            className={`flex-1 rounded-md py-1.5 transition ${
              mode === 'password' ? 'bg-white text-[#512064] shadow-sm' : 'text-[#716879]'
            }`}
          >
            Password
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('magic');
              setError(null);
              setMessage(null);
            }}
            className={`flex-1 rounded-md py-1.5 transition ${
              mode === 'magic' ? 'bg-white text-[#512064] shadow-sm' : 'text-[#716879]'
            }`}
          >
            Email Magic Link
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-[#302a35]">
              School Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#817687]" />
              <input
                id="login-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="arshiya@brainystars.edu.in"
                className="h-10 w-full rounded-lg border border-[#e8e1eb] bg-white pl-9 pr-3 text-sm outline-none focus:border-[#512064]"
              />
            </div>
          </div>

          {mode === 'password' && (
            <div>
              <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-[#302a35]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#817687]" />
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-10 w-full rounded-lg border border-[#e8e1eb] bg-white pl-9 pr-3 text-sm outline-none focus:border-[#512064]"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-[#f6c4ce] bg-[#fff0f3] px-3 py-2 text-xs font-medium text-[#b41d3e]">
              {error}
            </div>
          )}

          {message && (
            <div className="rounded-lg border border-[#cbe6bf] bg-[#edf7e8] px-3 py-2 text-xs font-medium text-[#39752c]">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#512064] text-sm font-semibold text-white transition hover:bg-[#421750] disabled:opacity-60"
          >
            <span>
              {loading
                ? 'Please wait...'
                : mode === 'password'
                ? 'Sign In'
                : 'Send Magic Link'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
