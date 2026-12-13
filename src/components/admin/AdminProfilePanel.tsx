import { KeyRound, LogOut, Moon, Save, Sun, User as UserIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useCms } from '../../context/CmsContext';

interface AdminProfilePanelProps {
  darkMode: boolean;
  onToggleDark: () => void;
  onNotify: (msg: string) => void;
}

export function AdminProfilePanel({
  darkMode,
  onToggleDark,
  onNotify,
}: AdminProfilePanelProps) {
  const {
    user,
    staffRole,
    staffProfile,
    updateMyDisplayName,
    changeMyPassword,
    logout,
  } = useCms();

  const currentName =
    staffProfile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Staff Member';
  const [displayName, setDisplayName] = useState(currentName);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPasswordProvider = Boolean(
    user?.providerData?.some((p) => p.providerId === 'password')
  );

  const initials = currentName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await updateMyDisplayName(displayName);
      onNotify('Display name updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update display name.');
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await changeMyPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify('Password updated.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update password. Check your current password.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div
          className="p-4 border border-[#880a27] dark:border-rose-500/50 bg-[#fff5f7] dark:bg-rose-950/30 text-xs text-[#880a27] dark:text-rose-300"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* Profile Header Card */}
      <div className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-[#880a27] text-white font-serif text-xl font-semibold flex items-center justify-center shrink-0">
            {initials || <UserIcon className="w-6 h-6" />}
          </div>
          <div>
            <h2 className="font-serif text-2xl font-semibold">{currentName}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6f6869] dark:text-neutral-400">
              <span className="font-mono">{user?.email}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#880a27] dark:text-rose-400 capitalize">
                {staffRole === 'admin' ? 'Administrator' : 'Moderator'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{isPasswordProvider ? 'Email & Password' : 'Google Account'}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#e9e0dd] dark:border-neutral-700 text-xs font-semibold text-[#880a27] dark:text-rose-400 hover:bg-[#880a27] hover:text-white dark:hover:bg-rose-600 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Account Identity */}
        <form
          onSubmit={handleSaveName}
          className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-6 space-y-4"
        >
          <div className="border-b border-[#e9e0dd] dark:border-neutral-800 pb-3">
            <h3 className="font-serif text-lg font-semibold">Profile Details</h3>
            <p className="text-xs text-[#6f6869] dark:text-neutral-400">
              Update the name displayed in the Admin Console header and team roster.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1">
              Display Name
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1">
              Staff Role & Permissions
            </label>
            <p className="text-xs text-[#6f6869] dark:text-neutral-400 bg-[#f6f0ed] dark:bg-neutral-800/60 border border-[#e9e0dd] dark:border-neutral-800 px-3 py-2">
              {staffRole === 'admin'
                ? 'Administrator — Full access to site identity, page sections, gallery, news, admissions inquiries, analytics, and team approvals.'
                : 'Moderator — Permitted to publish and edit campus gallery items and school news posts.'}
            </p>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{busy ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </form>

        {/* Password & Appearance Settings */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#e9e0dd] dark:border-neutral-800 pb-3">
              <div>
                <h3 className="font-serif text-lg font-semibold">Appearance</h3>
                <p className="text-xs text-[#6f6869] dark:text-neutral-400">
                  Choose Light or Dark theme for the Admin Console.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleDark}
                className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#e9e0dd] dark:border-neutral-700 text-xs font-semibold hover:border-[#880a27] cursor-pointer whitespace-nowrap"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-[#e9e0dd] dark:border-neutral-800 pb-3">
              <KeyRound className="w-4 h-4 text-[#880a27] dark:text-rose-400" />
              <h3 className="font-serif text-lg font-semibold">Password & Security</h3>
            </div>

            {isPasswordProvider ? (
              <form onSubmit={handlePasswordChange} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1">
                      New Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {busy ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            ) : (
              <p className="text-xs text-[#6f6869] dark:text-neutral-400 leading-relaxed">
                Your session is authenticated through Google. Password and two-factor security
                settings are managed in your Google Account.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
