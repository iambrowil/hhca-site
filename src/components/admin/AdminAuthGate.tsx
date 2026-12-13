import { ArrowLeft, CheckCircle2, Clock, Mail, Moon, RefreshCw, Sun, XCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useCms } from '../../context/CmsContext';
import type { StaffRole } from '../../types/cms';

interface AdminAuthGateProps {
  darkMode: boolean;
  onToggleDark: () => void;
  onExitAdmin: () => void;
}

export function AdminAuthGate({ darkMode, onToggleDark, onExitAdmin }: AdminAuthGateProps) {
  const {
    user,
    accessRequest,
    signIn,
    signInWithEmail,
    registerWithEmail,
    submitStaffRequest,
    resendVerificationEmail,
    reloadAuthUser,
    sendPasswordReset,
    logout,
  } = useCms();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [requestedRole, setRequestedRole] = useState<StaffRole>('moderator');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Check your credentials.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setBusy(true);
    try {
      await registerWithEmail({
        displayName,
        email,
        password,
        requestedRole,
        note,
      });
      setInfo('Account created and verification email sent. Please check your inbox.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await sendPasswordReset(email);
      setInfo('Password reset link sent if an account exists for that email.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await signIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handlePostSignInRequest = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await submitStaffRequest({
        displayName: displayName || user?.displayName || user?.email || 'Staff Member',
        requestedRole,
        note,
      });
      setInfo('Access request submitted for administrator review.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit access request.');
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await resendVerificationEmail();
      setInfo('Verification email sent. Open the link in your inbox, then click Refresh Status.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send verification email.');
    } finally {
      setBusy(false);
    }
  };

  const handleRefreshSession = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await reloadAuthUser();
      setInfo('Account status refreshed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not refresh status.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-[#f6f0ed] dark:bg-neutral-950 text-[#201d1e] dark:text-neutral-100 flex flex-col justify-between p-6 transition-colors">
        <div className="max-w-md w-full mx-auto flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6f6869] dark:text-neutral-400 hover:text-[#880a27] dark:hover:text-rose-400 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Website</span>
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#e9e0dd] dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-semibold text-[#4d4547] dark:text-neutral-200 hover:border-[#880a27] cursor-pointer whitespace-nowrap"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{darkMode ? 'Light' : 'Dark'}</span>
          </button>
        </div>

        <div className="max-w-md w-full mx-auto my-8 bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-8">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-[#880a27] dark:text-rose-400 uppercase">
            HHCA Staff Portal
          </p>

          {!user ? (
            <>
              <h1 className="mt-2 font-serif text-3xl font-semibold text-[#201d1e] dark:text-neutral-100">
                {mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Request Access'
                    : 'Reset Password'}
              </h1>
              <p className="mt-2 text-sm text-[#6f6869] dark:text-neutral-400 leading-relaxed">
                {mode === 'login'
                  ? 'Sign in with your approved staff email or Google account.'
                  : mode === 'register'
                    ? 'Create your staff account and submit an access request for administrator approval.'
                    : 'Enter your staff email to receive a password reset link.'}
              </p>

              {mode !== 'reset' && (
                <div className="mt-5 grid grid-cols-2 p-1 bg-[#f6f0ed] dark:bg-neutral-800 border border-[#e9e0dd] dark:border-neutral-700">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                      setInfo(null);
                    }}
                    className={`py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'login'
                        ? 'bg-white dark:bg-neutral-900 text-[#201d1e] dark:text-neutral-100 shadow-xs'
                        : 'text-[#6f6869] dark:text-neutral-400 hover:text-[#201d1e] dark:hover:text-neutral-200'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError(null);
                      setInfo(null);
                    }}
                    className={`py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'register'
                        ? 'bg-white dark:bg-neutral-900 text-[#201d1e] dark:text-neutral-100 shadow-xs'
                        : 'text-[#6f6869] dark:text-neutral-400 hover:text-[#201d1e] dark:hover:text-neutral-200'
                    }`}
                  >
                    Register
                  </button>
                </div>
              )}

              {error && (
                <div
                  className="mt-4 p-3 border border-[#880a27] dark:border-rose-500/50 bg-[#fff5f7] dark:bg-rose-950/30 text-xs text-[#880a27] dark:text-rose-300"
                  role="alert"
                >
                  {error}
                </div>
              )}

              {info && (
                <div className="mt-4 p-3 border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-800 dark:text-emerald-300">
                  {info}
                </div>
              )}

              {mode === 'login' && (
                <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@hhca.edu.ph"
                      className="w-full px-3 py-2.5 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950 text-[#201d1e] dark:text-neutral-100"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('reset');
                          setError(null);
                          setInfo(null);
                        }}
                        className="text-[11px] font-medium text-[#880a27] dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full px-3 py-2.5 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950 text-[#201d1e] dark:text-neutral-100"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 px-4 bg-[#880a27] text-white text-sm font-semibold hover:bg-[#65071d] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {busy ? 'Signing in...' : 'Sign In with Email'}
                  </button>
                </form>
              )}

              {mode === 'register' && (
                <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Maria Santos"
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950 text-[#201d1e] dark:text-neutral-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="staff@hhca.edu.ph"
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950 text-[#201d1e] dark:text-neutral-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1">
                      Password (min 8 characters) *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950 text-[#201d1e] dark:text-neutral-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1">
                      Requested Role
                    </label>
                    <select
                      value={requestedRole}
                      onChange={(e) => setRequestedRole(e.target.value as StaffRole)}
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950 text-[#201d1e] dark:text-neutral-100"
                    >
                      <option value="moderator">Moderator (News & Photo Gallery)</option>
                      <option value="admin">Administrator (Full Site & Inquiries)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1">
                      Department / Position
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g. Registrar, Student Council Adviser"
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950 text-[#201d1e] dark:text-neutral-100"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 px-4 bg-[#880a27] text-white text-sm font-semibold hover:bg-[#65071d] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {busy ? 'Creating Account...' : 'Create Account & Request Access'}
                  </button>
                </form>
              )}

              {mode === 'reset' && (
                <form onSubmit={handleResetSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1">
                      Staff Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@hhca.edu.ph"
                      className="w-full px-3 py-2.5 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950 text-[#201d1e] dark:text-neutral-100"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 px-4 bg-[#880a27] text-white text-sm font-semibold hover:bg-[#65071d] disabled:opacity-60 cursor-pointer"
                  >
                    {busy ? 'Sending...' : 'Send Reset Link'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                      setInfo(null);
                    }}
                    className="w-full py-2 text-xs font-semibold text-[#6f6869] dark:text-neutral-400 hover:text-[#201d1e] dark:hover:text-neutral-200 cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </form>
              )}

              {mode !== 'reset' && (
                <>
                  <div className="my-5 flex items-center gap-3 text-[11px] text-[#6f6869] dark:text-neutral-500">
                    <div className="flex-1 h-px bg-[#e9e0dd] dark:bg-neutral-800" />
                    <span>or</span>
                    <div className="flex-1 h-px bg-[#e9e0dd] dark:bg-neutral-800" />
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleGoogleSignIn}
                    className="w-full py-2.5 px-4 border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950 text-xs font-semibold text-[#201d1e] dark:text-neutral-100 hover:border-[#880a27] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    Continue with Google
                  </button>
                </>
              )}
            </>
          ) : (
            <div className="mt-2 space-y-5">
              {error && (
                <div
                  className="p-3 border border-[#880a27] dark:border-rose-500/50 bg-[#fff5f7] dark:bg-rose-950/30 text-xs text-[#880a27] dark:text-rose-300"
                  role="alert"
                >
                  {error}
                </div>
              )}

              {info && (
                <div className="p-3 border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-800 dark:text-emerald-300">
                  {info}
                </div>
              )}

              {!user.emailVerified ? (
                <>
                  <div className="flex items-center gap-2.5 text-[#880a27] dark:text-rose-400">
                    <Mail className="w-5 h-5" />
                    <h1 className="font-serif text-2xl font-semibold text-[#201d1e] dark:text-neutral-100">
                      Verify Your Email
                    </h1>
                  </div>
                  <p className="text-sm text-[#6f6869] dark:text-neutral-400 leading-relaxed">
                    Signed in as <strong className="text-[#201d1e] dark:text-neutral-100">{user.email}</strong>.
                    Open the verification link sent to your inbox so your account can be activated
                    once approved by an administrator.
                  </p>
                  <div className="flex flex-col gap-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleRefreshSession}
                      className="w-full py-2.5 px-4 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>I&apos;ve Verified — Refresh Status</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleResendVerification}
                      className="w-full py-2.5 px-4 border border-[#e9e0dd] dark:border-neutral-700 text-xs font-semibold hover:border-[#880a27] cursor-pointer"
                    >
                      Resend Verification Email
                    </button>
                  </div>
                </>
              ) : !accessRequest || accessRequest.status === 'declined' ? (
                <>
                  <div className="flex items-center gap-2.5">
                    {accessRequest?.status === 'declined' ? (
                      <XCircle className="w-5 h-5 text-[#880a27] dark:text-rose-400" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-[#880a27] dark:text-rose-400" />
                    )}
                    <h1 className="font-serif text-2xl font-semibold">
                      {accessRequest?.status === 'declined'
                        ? 'Request Not Approved'
                        : 'Request Staff Access'}
                    </h1>
                  </div>
                  <p className="text-sm text-[#6f6869] dark:text-neutral-400 leading-relaxed">
                    Signed in as <strong className="text-[#201d1e] dark:text-neutral-100">{user.email}</strong>.
                    {accessRequest?.status === 'declined'
                      ? ' Your previous request was declined. You can update your details and submit a new request.'
                      : ' Submit your name and desired role below so an administrator can approve your dashboard access.'}
                  </p>
                  <form onSubmit={handlePostSignInRequest} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1">
                        Your Display Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={displayName || user.displayName || ''}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Full Name"
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1">
                        Requested Role
                      </label>
                      <select
                        value={requestedRole}
                        onChange={(e) => setRequestedRole(e.target.value as StaffRole)}
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950"
                      >
                        <option value="moderator">Moderator (News & Photo Gallery)</option>
                        <option value="admin">Administrator (Full Site & Inquiries)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1">
                        Department / Note
                      </label>
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="e.g. Faculty, Registrar, Media Team"
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full py-2.5 px-4 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer"
                    >
                      {busy ? 'Submitting...' : 'Submit Access Request'}
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-5 h-5 text-[#880a27] dark:text-rose-400" />
                    <h1 className="font-serif text-2xl font-semibold">Approval Pending</h1>
                  </div>
                  <p className="text-sm text-[#6f6869] dark:text-neutral-400 leading-relaxed">
                    Your access request for{' '}
                    <strong className="text-[#201d1e] dark:text-neutral-100">
                      {accessRequest.displayName}
                    </strong>{' '}
                    ({accessRequest.requestedRole}) has been received and is waiting for an
                    administrator to approve it.
                  </p>
                  <div className="p-3.5 border border-[#e9e0dd] dark:border-neutral-800 bg-[#f6f0ed]/60 dark:bg-neutral-800/50 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-[#6f6869] dark:text-neutral-400">Account</span>
                      <span className="font-mono">{accessRequest.email}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6f6869] dark:text-neutral-400">Requested Role</span>
                      <span className="font-semibold capitalize">{accessRequest.requestedRole}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6f6869] dark:text-neutral-400">Status</span>
                      <span className="font-semibold capitalize text-amber-700 dark:text-amber-400">
                        {accessRequest.status}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleRefreshSession}
                    className="w-full py-2.5 px-4 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh Approval Status</span>
                  </button>
                </>
              )}

              <div className="pt-3 border-t border-[#e9e0dd] dark:border-neutral-800 flex items-center justify-between">
                <button
                  type="button"
                  onClick={logout}
                  className="text-xs font-semibold text-[#880a27] dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Sign Out
                </button>
                <button
                  type="button"
                  onClick={onExitAdmin}
                  className="text-xs text-[#6f6869] dark:text-neutral-400 hover:text-[#201d1e] dark:hover:text-neutral-200 cursor-pointer"
                >
                  Return to Website
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-[11px] text-[#6f6869] dark:text-neutral-500">
          Holy Heart Christian Academy · Content & Admissions Management
        </p>
      </div>
    </div>
  );
}
