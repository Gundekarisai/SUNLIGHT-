import React, { useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DemoBadge } from '../components/UiPrimitives';

export const LoginPage: React.FC = () => {
  const { loginWithGoogle, loginWithEmail, resetPassword, loginDemoAccount, store, navigate } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginWithEmail(email, password);
    } catch (err: any) {
      setError(err?.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setError(err?.message || 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 grid md:grid-cols-2 gap-8">
      <div className="command-card p-6">
        <h1 className="text-xl font-extrabold text-slate-900">Sign In to SUNLIGHT</h1>
        <p className="text-sm text-slate-500 mt-1">Access disaster reporting, matching alerts, and recovery tools.</p>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-700">{error}</div>
        )}

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="mt-5 w-full btn-secondary justify-center"
        >
          Continue with Google Account
        </button>

        <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          <span>or sign in with email</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="you@example.org"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
              placeholder="••••••••"
            />
          </div>
          <button type="submit" disabled={loading} className="w-full btn-primary">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => email && resetPassword(email)}
            className="text-orange-600 font-semibold hover:underline inline-flex items-center gap-1"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Reset Password
          </button>
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="text-slate-600 font-semibold hover:underline"
          >
            Create Account
          </button>
        </div>
      </div>

      <div className="command-card p-6 bg-navy-900 text-white border-navy-800">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-orange-400" />
            Demo Role Accounts
          </h2>
          <DemoBadge isDemo />
        </div>
        <p className="mt-2 text-xs text-slate-300 leading-relaxed">
          Evaluate role-based access control immediately. Privileged responder and admin roles cannot be self-granted
          by public accounts.
        </p>
        <div className="mt-4 space-y-2.5">
          {store.users.slice(0, 4).map((acc) => (
            <button
              key={acc.uid}
              type="button"
              onClick={() => loginDemoAccount(acc.uid)}
              className="w-full text-left rounded-lg bg-navy-800 hover:bg-navy-700 border border-navy-700 p-3 transition"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-white">{acc.name}</span>
                <span className="text-xs font-mono uppercase text-orange-300">{acc.role}</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{acc.email}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
