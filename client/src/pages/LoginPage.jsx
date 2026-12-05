import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAuthErrorMessage } from '../api/axios';
import { Button } from '../components/common/Button';
import { Bug, ArrowRight, ShieldCheck, Loader2 } from 'lucide-react';

const QUICK_TEST_ROLES = [
  {
    role: 'Admin',
    email: 'admin@bugtrack.io',
    classes: 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100',
  },
  {
    role: 'Developer',
    email: 'dev@bugtrack.io',
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100',
  },
  {
    role: 'Tester',
    email: 'tester@bugtrack.io',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
  },
  {
    role: 'Reporter',
    email: 'reporter@bugtrack.io',
    classes: 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100',
  },
];

export const LoginPage = () => {
  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    try {
      setLoading(true);
      setError('');
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(getAuthErrorMessage(err, 'Login failed. Please check your credentials.'));
    } finally {
      setLoading(false);
    }
  };

  // 1-click quick test login (fills credentials and signs in directly)
  const handleQuickDemoLogin = async ({ role, email: demoEmail }) => {
    setEmail(demoEmail);
    setPassword('password123');
    setError('');
    try {
      setDemoLoadingRole(role);
      await demoLogin(role);
      navigate('/');
    } catch (err) {
      setError(getAuthErrorMessage(err, `Quick test login failed for ${role}.`));
    } finally {
      setDemoLoadingRole(null);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-8">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white flex items-center justify-center shadow-lg shadow-indigo-200 mb-3">
            <Bug className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Sign in to Bug<span className="text-indigo-600">Tracker</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Enterprise Issue Tracking & Sprint Board Platform
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700">Password</label>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full mt-2"
            loading={loading}
          >
            Sign In <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </form>

        {/* Demo Fast Login Pills */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
            Quick Test Accounts (1-Click Sign In)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {QUICK_TEST_ROLES.map((item) => {
              const isRoleLoading = demoLoadingRole === item.role;
              return (
                <button
                  key={item.role}
                  type="button"
                  disabled={loading || !!demoLoadingRole}
                  onClick={() => handleQuickDemoLogin(item)}
                  className={`px-2 py-1.5 text-[11px] font-semibold rounded-lg border transition truncate flex items-center justify-center gap-1 disabled:opacity-60 disabled:cursor-not-allowed ${item.classes}`}
                >
                  {isRoleLoading && <Loader2 className="w-3 h-3 animate-spin shrink-0" />}
                  <span className="truncate">{item.role}</span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-center text-xs text-slate-500 mt-6">
          Don't have an account?{' '}
          <Link
            to="/register"
            className="text-indigo-600 font-bold hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};
