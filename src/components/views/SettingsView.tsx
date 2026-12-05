import React, { useEffect, useState } from 'react';
import { Check, HardDrive, Keyboard, LogOut, ShieldCheck, Sliders, User } from 'lucide-react';
import { useSonicWave } from '../../context/SonicWaveContext';
import { AudioQuality } from '../../types/music';
import { GoogleLogoSvg } from '../ArtworkImage';
import { PWAInstallButton } from '../PWAInstallButton';

export const SettingsView: React.FC = () => {
  const {
    user,
    isGuest,
    hasDriveToken,
    profile,
    updateProfile,
    signInGoogle,
    signOutUser,
    offlineEntries,
    setActiveSection,
  } = useSonicWave();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setBio(profile.bio);
  }, [profile.displayName, profile.bio]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({ displayName, bio });
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 2000);
  };

  const shortcuts = [
    { keys: 'Space / Ctrl + P', action: 'Play or pause current track' },
    { keys: 'Ctrl + N', action: 'Skip to next track' },
    { keys: 'Ctrl + B', action: 'Go to previous track' },
    { keys: 'Ctrl + L', action: 'Like or unlike current track' },
    { keys: 'Ctrl + M', action: 'Mute or unmute audio' },
  ];

  return (
    <div className="space-y-8 pb-8 max-w-4xl">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Profile & Settings
        </h2>
        <p className="text-sm text-zinc-400 mt-1">
          Manage your profile, Android cloud sync, Google Drive connection, and playback preferences.
        </p>
      </div>

      {/* Account & Sync Card */}
      <section className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {profile.photoUrl ? (
              <img
                src={profile.photoUrl}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-2xl object-cover border border-white/10"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center">
                <User className="w-6 h-6 text-emerald-400" />
              </div>
            )}
            <div>
              <div className="text-base font-bold text-white">{profile.displayName}</div>
              <div className="text-xs text-zinc-400 mt-0.5">
                {isGuest
                  ? 'Guest Mode · Saving playlists, likes, and stats locally in browser storage'
                  : `${profile.email} · Synced with SonicWave Android`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {isGuest ? (
              <button
                type="button"
                onClick={() => void signInGoogle()}
                className="gsi-material-button"
              >
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <GoogleLogoSvg className="w-4 h-4" />
                  </div>
                  <span className="gsi-material-button-contents">Sign in with Google</span>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-medium text-zinc-200"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>
              Cloud Sync: {user ? 'Connected to gen-lang-client-0264727927' : 'Optional (Guest Mode active)'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('drive')}
            className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-medium"
          >
            <HardDrive className="w-3.5 h-3.5" />
            {hasDriveToken ? 'Google Drive connected' : 'Connect Google Drive'}
          </button>
        </div>
      </section>

      {/* Profile Edit Form */}
      <form
        onSubmit={(e) => void handleSaveProfile(e)}
        className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-4"
      >
        <h3 className="font-display text-lg font-bold text-white">Listener Profile</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl bg-zinc-950 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Offline Cached Tracks
            </label>
            <div className="rounded-xl bg-zinc-950 border border-white/10 px-3.5 py-2.5 font-mono-nums text-sm text-zinc-300">
              {Object.keys(offlineEntries).length} files cached locally
            </div>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">Bio</label>
          <textarea
            rows={2}
            maxLength={500}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-xl bg-zinc-950 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 resize-none"
          />
        </div>
        <div className="flex items-center justify-between pt-1">
          <PWAInstallButton compact />
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold hover:bg-emerald-400"
          >
            {savedFlag && <Check className="w-4 h-4" />}
            {savedFlag ? 'Saved' : 'Save Profile'}
          </button>
        </div>
      </form>

      {/* Audio & Playback Settings */}
      <section className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-5">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-emerald-400" />
          <h3 className="font-display text-lg font-bold text-white">Playback Preferences</h3>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-zinc-400">Streaming Audio Quality</div>
          <div className="grid grid-cols-3 gap-2 max-w-md">
            {(['standard', 'high', 'lossless'] as AudioQuality[]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void updateProfile({ audioQuality: q })}
                className={`py-2 px-3 rounded-xl text-xs font-semibold capitalize border transition-colors ${
                  profile.audioQuality === q
                    ? 'bg-emerald-500 text-zinc-950 border-emerald-500'
                    : 'bg-zinc-950 text-zinc-300 border-white/10 hover:bg-white/[0.06]'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between py-2 border-t border-white/[0.06]">
          <div>
            <div className="text-sm font-medium text-white">Autoplay Next Track</div>
            <div className="text-xs text-zinc-400">
              Automatically continue playing queued tracks when a track finishes.
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={profile.autoplayEnabled}
            onClick={() => void updateProfile({ autoplayEnabled: !profile.autoplayEnabled })}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
              profile.autoplayEnabled ? 'bg-emerald-500' : 'bg-zinc-700'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                profile.autoplayEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="space-y-2 pt-2 border-t border-white/[0.06]">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-300">Crossfade Duration</span>
            <span className="font-mono-nums text-emerald-400">{profile.crossfadeSeconds}s</span>
          </div>
          <input
            type="range"
            min={0}
            max={12}
            step={1}
            value={profile.crossfadeSeconds}
            onChange={(e) => void updateProfile({ crossfadeSeconds: Number(e.target.value) })}
            className="w-full max-w-md h-1.5 rounded-full appearance-none bg-white/15 cursor-pointer accent-emerald-400"
          />
        </div>
      </section>

      {/* Keyboard Shortcuts */}
      <section className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-4">
        <div className="flex items-center gap-2">
          <Keyboard className="w-4 h-4 text-violet-400" />
          <h3 className="font-display text-lg font-bold text-white">Keyboard Shortcuts</h3>
        </div>
        <div className="divide-y divide-white/[0.06]">
          {shortcuts.map((s) => (
            <div key={s.keys} className="py-2.5 flex items-center justify-between gap-4 text-xs">
              <span className="text-zinc-300">{s.action}</span>
              <kbd className="font-mono-nums px-2.5 py-1 rounded-lg bg-zinc-950 border border-white/10 text-emerald-300">
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
