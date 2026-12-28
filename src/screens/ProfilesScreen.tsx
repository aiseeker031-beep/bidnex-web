import React, { useState } from 'react';
import {
  ArrowUpDown,
  ClipboardPaste,
  Edit3,
  Fingerprint,
  Gauge,
  Globe,
  Play,
  Plus,
  Settings,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  COUNTRY_PRESETS,
  DEVICE_PRESETS,
  type BrowserProfile,
  type CountryPreset,
  type DevicePreset,
  type ProxyCheckResult,
} from '../shared/catalog';
import {
  BidnexLogoBadge,
  GlowCard,
  NeonOutlinedButton,
  NeonPrimaryButton,
  NeonSwitch,
  StatusPill,
} from '../components/BidnexComponents';
import { ModalShell } from '../components/BidnexDialogs';

export function ProfilesScreen({
  profiles,
  globalTargetUrl,
  inlineProxyResult,
  isTestingInlineProxy,
  onCreateSingle,
  onUpdateProfile,
  onCreateMultiple,
  onBulkPasteProxies,
  onTestInlineProxy,
  onClearInlineProxyTest,
  onExportJson,
  onImportJson,
  onOpenReports,
  onOpenTargetInAll,
  onToggleAutoEnabled,
  onTestProfileProxy,
  onInspectFingerprint,
  onLaunchInBrowser,
  onDeleteProfile,
}: {
  profiles: BrowserProfile[];
  globalTargetUrl: string;
  inlineProxyResult: ProxyCheckResult | null;
  isTestingInlineProxy: boolean;
  onCreateSingle: (
    name: string,
    proxy: string,
    protocol: string,
    country: CountryPreset,
    device: DevicePreset,
    targetUrl: string
  ) => void;
  onUpdateProfile: (
    existing: BrowserProfile,
    name: string,
    proxy: string,
    protocol: string,
    country: CountryPreset,
    device: DevicePreset,
    targetUrl: string
  ) => void;
  onCreateMultiple: (count: number) => void;
  onBulkPasteProxies: (raw: string, protocol: string) => void;
  onTestInlineProxy: (proxyInput: string, defaultProtocol: string) => void;
  onClearInlineProxyTest: () => void;
  onExportJson: () => Promise<string>;
  onImportJson: (rawJson: string) => void;
  onOpenReports: () => void;
  onOpenTargetInAll: (url: string) => void;
  onToggleAutoEnabled: (profile: BrowserProfile, enabled: boolean) => void;
  onTestProfileProxy: (profile: BrowserProfile) => void;
  onInspectFingerprint: (profile: BrowserProfile) => void;
  onLaunchInBrowser: (profile: BrowserProfile) => void;
  onDeleteProfile: (profile: BrowserProfile) => void;
}) {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingProfile, setEditingProfile] = useState<BrowserProfile | null>(null);
  const [showMultiDialog, setShowMultiDialog] = useState(false);
  const [showBulkProxyDialog, setShowBulkProxyDialog] = useState(false);
  const [showImportExportDialog, setShowImportExportDialog] = useState(false);
  const [showTargetLinkDialog, setShowTargetLinkDialog] = useState(false);

  return (
    <div className="relative min-h-full px-3.5 pb-24 pt-3 space-y-3">
      {/* Header Control Card */}
      <GlowCard highlighted>
        <div className="flex items-center gap-3">
          <BidnexLogoBadge size={42} />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[15.5px] font-bold text-[#F0FDF4]">
              Multiple Profiles — {profiles.length} bane hain
            </h1>
            <p className="mt-0.5 text-[11.5px] leading-[1.4] text-[#9BB8A5]">
              Har profile alag phone model, Android version, proxy, cookies aur pehchan. 50 tab tak list me khulenge.
            </p>
          </div>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2">
          <NeonPrimaryButton
            onClick={() => {
              onClearInlineProxyTest();
              setShowCreateDialog(true);
            }}
            icon={<UserPlus className="h-4 w-4" />}
          >
            Ek Profile
          </NeonPrimaryButton>
          <NeonOutlinedButton
            onClick={() => setShowMultiDialog(true)}
            icon={<Users className="h-4 w-4" />}
          >
            Multiple Banao
          </NeonOutlinedButton>
        </div>

        <div className="mt-2">
          <NeonOutlinedButton
            onClick={() => setShowBulkProxyDialog(true)}
            icon={<ClipboardPaste className="h-4 w-4" />}
            className="w-full"
          >
            Bulk Proxy Paste Karo — Sari Profile Ek Saath
          </NeonOutlinedButton>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <NeonOutlinedButton
            onClick={() => setShowImportExportDialog(true)}
            icon={<ArrowUpDown className="h-4 w-4" />}
          >
            Import / Export
          </NeonOutlinedButton>
          <NeonOutlinedButton
            onClick={onOpenReports}
            icon={<Settings className="h-4 w-4" />}
          >
            Settings / Reports
          </NeonOutlinedButton>
        </div>

        <div className="mt-2.5">
          <NeonPrimaryButton
            onClick={() => setShowTargetLinkDialog(true)}
            icon={<Play className="h-4 w-4 fill-current" />}
            className="w-full"
          >
            TARGET LINK SAB PROFILE ME KHOLO ({profiles.length})
          </NeonPrimaryButton>
        </div>
      </GlowCard>

      {/* Profiles List or Empty State */}
      {profiles.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
          <Users className="h-14 w-14 text-[#6B8574]" />
          <h2 className="font-display mt-3 text-[16px] font-bold text-[#F0FDF4]">
            Koi profile nahi hai
          </h2>
          <p className="mt-1 text-[12px] text-[#9BB8A5]">
            Neeche + Profile dabakar pehla profile banao.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {profiles.map((profile) => (
            <ProfileItemCard
              key={profile.id}
              profile={profile}
              onToggleAuto={(enabled) => onToggleAutoEnabled(profile, enabled)}
              onEdit={() => {
                onClearInlineProxyTest();
                setEditingProfile(profile);
              }}
              onTestProxy={() => onTestProfileProxy(profile)}
              onInspectFingerprint={() => onInspectFingerprint(profile)}
              onLaunchBrowser={() => onLaunchInBrowser(profile)}
              onDelete={() => onDeleteProfile(profile)}
            />
          ))}
        </div>
      )}

      {/* Floating + Profile FAB */}
      <div className="pointer-events-none fixed bottom-[76px] left-1/2 z-20 flex w-full max-w-[760px] -translate-x-1/2 justify-end px-4">
        <button
          type="button"
          onClick={() => {
            onClearInlineProxyTest();
            setShowCreateDialog(true);
          }}
          className="font-display pointer-events-auto inline-flex items-center gap-1.5 rounded-2xl bg-[#15F559] px-4 py-3 text-[13px] font-extrabold text-[#031508] shadow-lg shadow-[#15F559]/25 transition-all hover:bg-[#00FF55] active:scale-95"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Profile</span>
        </button>
      </div>

      {/* Create / Edit Profile Dialog */}
      {(showCreateDialog || editingProfile) && (
        <ProfileEditorDialog
          existing={editingProfile}
          defaultTargetUrl={editingProfile?.targetUrl || globalTargetUrl}
          inlineProxyResult={inlineProxyResult}
          isTestingInlineProxy={isTestingInlineProxy}
          onTestProxy={onTestInlineProxy}
          onDismiss={() => {
            setShowCreateDialog(false);
            setEditingProfile(null);
            onClearInlineProxyTest();
          }}
          onConfirm={(name, proxy, protocol, country, device, targetUrl) => {
            if (editingProfile) {
              onUpdateProfile(editingProfile, name, proxy, protocol, country, device, targetUrl);
            } else {
              onCreateSingle(name, proxy, protocol, country, device, targetUrl);
            }
            setShowCreateDialog(false);
            setEditingProfile(null);
            onClearInlineProxyTest();
          }}
        />
      )}

      {/* Multiple Profiles Dialog */}
      {showMultiDialog && (
        <MultipleProfilesDialog
          onDismiss={() => setShowMultiDialog(false)}
          onConfirm={(count) => {
            onCreateMultiple(count);
            setShowMultiDialog(false);
          }}
        />
      )}

      {/* Bulk Proxy Paste Dialog */}
      {showBulkProxyDialog && (
        <BulkProxyPasteDialog
          onDismiss={() => setShowBulkProxyDialog(false)}
          onConfirm={(raw, proto) => {
            onBulkPasteProxies(raw, proto);
            setShowBulkProxyDialog(false);
          }}
        />
      )}

      {/* Import / Export JSON Dialog */}
      {showImportExportDialog && (
        <ImportExportDialog
          onExportJson={onExportJson}
          onImportJson={(json) => {
            onImportJson(json);
            setShowImportExportDialog(false);
          }}
          onDismiss={() => setShowImportExportDialog(false)}
        />
      )}

      {/* Target Link All Profiles Dialog */}
      {showTargetLinkDialog && (
        <TargetLinkAllDialog
          initialUrl={globalTargetUrl}
          profileCount={profiles.length}
          onDismiss={() => setShowTargetLinkDialog(false)}
          onConfirm={(url) => {
            onOpenTargetInAll(url);
            setShowTargetLinkDialog(false);
          }}
        />
      )}
    </div>
  );
}

function ProfileItemCard({
  profile,
  onToggleAuto,
  onEdit,
  onTestProxy,
  onInspectFingerprint,
  onLaunchBrowser,
  onDelete,
}: {
  profile: BrowserProfile;
  onToggleAuto: (enabled: boolean) => void;
  onEdit: () => void;
  onTestProxy: () => void;
  onInspectFingerprint: () => void;
  onLaunchBrowser: () => void;
  onDelete: () => void;
}) {
  const statusTone =
    profile.proxyStatus === 'LIVE'
      ? 'green'
      : profile.proxyStatus === 'DEAD'
      ? 'red'
      : profile.proxyStatus === 'TESTING'
      ? 'amber'
      : 'cyan';

  return (
    <GlowCard className="p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[15px]">{profile.flagEmoji}</span>
            <h3 className="font-display truncate text-[14.5px] font-bold text-[#F0FDF4]">
              {profile.name}
            </h3>
            <StatusPill text={profile.proxyStatus} tone={statusTone} showDot />
          </div>
          <p className="mt-0.5 text-[11.5px] text-[#9BB8A5]">
            {profile.deviceModel} • Android {profile.androidVersion} • {profile.ramGb}GB RAM
          </p>
        </div>

        <NeonSwitch
          checked={profile.autoEnabled}
          onChange={onToggleAuto}
          ariaLabel={`Toggle auto engine for ${profile.name}`}
        />
      </div>

      <div className="mt-2 rounded-[10px] border border-[#14281B] bg-[#07120B] px-2.5 py-2">
        <p className="font-mono-code truncate text-[10.5px] text-[#15F559]">
          {profile.proxyRaw
            ? `${profile.proxyProtocol}://${profile.proxyRaw}${profile.proxyUser ? ' (AUTH)' : ''}`
            : 'Direct Connection (No Proxy)'}
        </p>
        <p className="font-mono-code mt-0.5 truncate text-[10px] text-[#9BB8A5]">
          IP: {profile.lastIp}
          {profile.lastLatencyMs > 0 ? ` • ${profile.lastLatencyMs}ms` : ''} • {profile.language} •{' '}
          {profile.cookiesCount} cookies
        </p>
        {profile.proxyError && (
          <p className="font-mono-code mt-0.5 truncate text-[9.5px] text-[#FF4D5E]">
            Error: {profile.proxyError}
          </p>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onLaunchBrowser}
            aria-label={`Open ${profile.name} in Browser`}
            title="Open in Browser"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#15F559] transition-colors hover:bg-[#0D2E18]"
          >
            <Globe className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${profile.name}`}
            title="Edit profile & proxy"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#F0FDF4] transition-colors hover:bg-[#102216]"
          >
            <Edit3 className="h-[17px] w-[17px]" />
          </button>
          <button
            type="button"
            onClick={onTestProxy}
            aria-label={`Test proxy for ${profile.name}`}
            title="Test proxy connection"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#1AD6FF] transition-colors hover:bg-[#0B2732]"
          >
            <Gauge className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={onInspectFingerprint}
            aria-label={`Inspect fingerprint for ${profile.name}`}
            title="Inspect device fingerprint"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#FFB81C] transition-colors hover:bg-[#2C2109]"
          >
            <Fingerprint className="h-[18px] w-[18px]" />
          </button>
        </div>

        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${profile.name}`}
          title="Delete profile"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#FF4D5E] transition-colors hover:bg-[#2D1016]"
        >
          <Trash2 className="h-[18px] w-[18px]" />
        </button>
      </div>
    </GlowCard>
  );
}

function ProfileEditorDialog({
  existing,
  defaultTargetUrl,
  inlineProxyResult,
  isTestingInlineProxy,
  onTestProxy,
  onDismiss,
  onConfirm,
}: {
  existing: BrowserProfile | null;
  defaultTargetUrl: string;
  inlineProxyResult: ProxyCheckResult | null;
  isTestingInlineProxy: boolean;
  onTestProxy: (proxyInput: string, defaultProtocol: string) => void;
  onDismiss: () => void;
  onConfirm: (
    name: string,
    proxy: string,
    protocol: string,
    country: CountryPreset,
    device: DevicePreset,
    targetUrl: string
  ) => void;
}) {
  const initialProxy =
    existing && existing.proxyHost
      ? `${existing.proxyHost}:${existing.proxyPort}${
          existing.proxyUser ? `:${existing.proxyUser}:${existing.proxyPass}` : ''
        }`
      : '';

  const [name, setName] = useState(existing?.name ?? '');
  const [proxyInput, setProxyInput] = useState(initialProxy);
  const [proxyProtocol, setProxyProtocol] = useState(existing?.proxyProtocol || 'HTTP');
  const [targetUrl, setTargetUrl] = useState(defaultTargetUrl);
  const [countryCode, setCountryCode] = useState(existing?.countryCode || COUNTRY_PRESETS[0].code);
  const [deviceModel, setDeviceModel] = useState(existing?.deviceModel || DEVICE_PRESETS[0].model);

  const selectedCountry =
    COUNTRY_PRESETS.find((c) => c.code === countryCode) ?? COUNTRY_PRESETS[0];
  const selectedDevice =
    DEVICE_PRESETS.find((d) => d.model === deviceModel) ?? DEVICE_PRESETS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(name, proxyInput, proxyProtocol, selectedCountry, selectedDevice, targetUrl);
  };

  return (
    <ModalShell
      title={existing ? `Edit ${existing.name}` : 'Create Profile'}
      onClose={onDismiss}
      footer={
        <>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#9BB8A5] hover:bg-[#102216]"
          >
            Cancel
          </button>
          <NeonPrimaryButton onClick={() => onConfirm(name, proxyInput, proxyProtocol, selectedCountry, selectedDevice, targetUrl)}>
            {existing ? 'Save Changes' : 'Create Profile'}
          </NeonPrimaryButton>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label htmlFor="profile-name" className="mb-1 block text-xs font-medium text-[#9BB8A5]">
            Profile Name
          </label>
          <input
            id="profile-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="US - Main 01"
            className="w-full rounded-xl border border-[#1C3C26] bg-[#0C1810] px-3 py-2.5 text-sm text-[#F0FDF4] placeholder-[#6B8574] outline-none focus:border-[#15F559]"
          />
        </div>

        <div>
          <span className="mb-1 block text-xs font-medium text-[#9BB8A5]">Proxy Protocol</span>
          <div className="grid grid-cols-3 gap-1.5">
            {(['HTTP', 'HTTPS', 'SOCKS5'] as const).map((proto) => {
              const selected = proxyProtocol.toUpperCase() === proto;
              return (
                <button
                  key={proto}
                  type="button"
                  onClick={() => setProxyProtocol(proto)}
                  className={`font-display rounded-[10px] border py-2 text-xs font-bold transition-colors ${
                    selected
                      ? 'border-[#15F559] bg-[#15F559] text-[#031508]'
                      : 'border-[#1C3C26] bg-[#0C1810] text-[#F0FDF4] hover:border-[#19C951]'
                  }`}
                >
                  {proto}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="profile-proxy" className="mb-1 block text-xs font-medium text-[#9BB8A5]">
            Proxy (host:port or host:port:user:pass)
          </label>
          <div className="flex gap-2">
            <input
              id="profile-proxy"
              type="text"
              value={proxyInput}
              onChange={(e) => setProxyInput(e.target.value)}
              placeholder="185.199.108.133:8080:user:pass"
              className="font-mono-code min-w-0 flex-1 rounded-xl border border-[#1C3C26] bg-[#0C1810] px-3 py-2.5 text-xs text-[#F0FDF4] placeholder-[#6B8574] outline-none focus:border-[#15F559]"
            />
            <NeonOutlinedButton
              variant="emerald"
              disabled={isTestingInlineProxy}
              onClick={() => onTestProxy(proxyInput, proxyProtocol)}
              className="shrink-0 px-3"
            >
              {isTestingInlineProxy ? 'Testing...' : 'Test'}
            </NeonOutlinedButton>
          </div>
          {inlineProxyResult && (
            <div
              className={`font-mono-code mt-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                inlineProxyResult.isLive
                  ? 'border-[#15F559]/50 bg-[#0D2E18] text-[#15F559]'
                  : 'border-[#FF4D5E]/50 bg-[#2D1016] text-[#FF4D5E]'
              }`}
            >
              {inlineProxyResult.isLive ? 'LIVE' : 'DEAD'} • IP: {inlineProxyResult.resolvedIp} •{' '}
              {inlineProxyResult.latencyMs}ms — {inlineProxyResult.detail}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="profile-start-url" className="mb-1 block text-xs font-medium text-[#9BB8A5]">
            Start URL
          </label>
          <input
            id="profile-start-url"
            type="text"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="https://www.whatismyip.com"
            className="font-mono-code w-full rounded-xl border border-[#1C3C26] bg-[#0C1810] px-3 py-2.5 text-xs text-[#F0FDF4] placeholder-[#6B8574] outline-none focus:border-[#15F559]"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-country" className="mb-1 block text-xs font-medium text-[#9BB8A5]">
              Country / Locale
            </label>
            <select
              id="profile-country"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="w-full rounded-xl border border-[#1C3C26] bg-[#0C1810] px-3 py-2.5 text-xs text-[#F0FDF4] outline-none focus:border-[#15F559]"
            >
              {COUNTRY_PRESETS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="profile-device" className="mb-1 block text-xs font-medium text-[#9BB8A5]">
              Device Model
            </label>
            <select
              id="profile-device"
              value={deviceModel}
              onChange={(e) => setDeviceModel(e.target.value)}
              className="w-full rounded-xl border border-[#1C3C26] bg-[#0C1810] px-3 py-2.5 text-xs text-[#F0FDF4] outline-none focus:border-[#15F559]"
            >
              {DEVICE_PRESETS.map((d) => (
                <option key={d.model} value={d.model}>
                  {d.model} (Android {d.androidVersion})
                </option>
              ))}
            </select>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}

function MultipleProfilesDialog({
  onDismiss,
  onConfirm,
}: {
  onDismiss: () => void;
  onConfirm: (count: number) => void;
}) {
  const [count, setCount] = useState(6);

  return (
    <ModalShell
      title="Multiple Profiles Banao"
      onClose={onDismiss}
      footer={
        <>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#9BB8A5] hover:bg-[#102216]"
          >
            Cancel
          </button>
          <NeonPrimaryButton onClick={() => onConfirm(count)}>
            Create {count} Profiles
          </NeonPrimaryButton>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-[12px] leading-relaxed text-[#9BB8A5]">
          Auto-generate isolated profiles with unique Android device models, User-Agents, timezones, and canvas seeds.
        </p>
        <div className="grid grid-cols-4 gap-2">
          {[3, 6, 10, 20].map((preset) => {
            const selected = count === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => setCount(preset)}
                className={`font-display rounded-[10px] border py-3 text-sm font-bold transition-colors ${
                  selected
                    ? 'border-[#15F559] bg-[#15F559] text-[#031508]'
                    : 'border-[#1C3C26] bg-[#0C1810] text-[#F0FDF4] hover:border-[#19C951]'
                }`}
              >
                {preset}
              </button>
            );
          })}
        </div>
      </div>
    </ModalShell>
  );
}

function BulkProxyPasteDialog({
  onDismiss,
  onConfirm,
}: {
  onDismiss: () => void;
  onConfirm: (raw: string, protocol: string) => void;
}) {
  const [text, setText] = useState('');
  const [defaultProto, setDefaultProto] = useState<'HTTP' | 'SOCKS5'>('HTTP');

  return (
    <ModalShell
      title="Bulk Proxy Paste"
      onClose={onDismiss}
      footer={
        <>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#9BB8A5] hover:bg-[#102216]"
          >
            Cancel
          </button>
          <NeonPrimaryButton onClick={() => onConfirm(text, defaultProto)}>
            Assign &amp; Test
          </NeonPrimaryButton>
        </>
      }
    >
      <div className="space-y-2.5">
        <p className="text-[12px] text-[#9BB8A5]">
          Paste one proxy per line (host:port, host:port:user:pass, user:pass@host:port, or socks5://...).
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(['HTTP', 'SOCKS5'] as const).map((proto) => {
            const selected = defaultProto === proto;
            return (
              <button
                key={proto}
                type="button"
                onClick={() => setDefaultProto(proto)}
                className={`font-display rounded-[10px] border py-2 text-xs font-bold ${
                  selected
                    ? 'border-[#15F559] bg-[#15F559] text-[#031508]'
                    : 'border-[#1C3C26] bg-[#0C1810] text-[#F0FDF4]'
                }`}
              >
                Default: {proto}
              </button>
            );
          })}
        </div>
        <textarea
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'proxy.example.net:3120\nsocks5://user:pass@198.51.100.12:1080'}
          className="font-mono-code w-full rounded-xl border border-[#1C3C26] bg-[#0C1810] p-3 text-xs text-[#F0FDF4] placeholder-[#6B8574] outline-none focus:border-[#15F559]"
        />
      </div>
    </ModalShell>
  );
}

function ImportExportDialog({
  onExportJson,
  onImportJson,
  onDismiss,
}: {
  onExportJson: () => Promise<string>;
  onImportJson: (raw: string) => void;
  onDismiss: () => void;
}) {
  const [jsonText, setJsonText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const handleExport = async () => {
    const exported = await onExportJson();
    setJsonText(exported);
    try {
      await navigator.clipboard.writeText(exported);
      setNotice('Copied JSON to clipboard!');
    } catch {
      setNotice('Exported JSON below (copy manually).');
    }
  };

  return (
    <ModalShell
      title="Import / Export Profiles"
      onClose={onDismiss}
      footer={
        <>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#9BB8A5] hover:bg-[#102216]"
          >
            Close
          </button>
          <NeonPrimaryButton
            disabled={!jsonText.trim()}
            onClick={() => onImportJson(jsonText)}
          >
            Import JSON
          </NeonPrimaryButton>
        </>
      }
    >
      <div className="space-y-2.5">
        <NeonOutlinedButton variant="emerald" onClick={handleExport} className="w-full">
          Export All Profiles to JSON &amp; Copy
        </NeonOutlinedButton>
        {notice && <p className="text-xs font-medium text-[#15F559]">{notice}</p>}
        <div>
          <label htmlFor="import-json" className="mb-1 block text-xs text-[#9BB8A5]">
            JSON Data (paste here to import)
          </label>
          <textarea
            id="import-json"
            rows={7}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder='{"suite":"BIDNEX V6.6","profiles":[...]}'
            className="font-mono-code w-full rounded-xl border border-[#1C3C26] bg-[#0C1810] p-3 text-xs text-[#F0FDF4] placeholder-[#6B8574] outline-none focus:border-[#15F559]"
          />
        </div>
      </div>
    </ModalShell>
  );
}

function TargetLinkAllDialog({
  initialUrl,
  profileCount,
  onDismiss,
  onConfirm,
}: {
  initialUrl: string;
  profileCount: number;
  onDismiss: () => void;
  onConfirm: (url: string) => void;
}) {
  const [url, setUrl] = useState(initialUrl);

  return (
    <ModalShell
      title="Target Link Sab Profile Me Kholo"
      onClose={onDismiss}
      footer={
        <>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#9BB8A5] hover:bg-[#102216]"
          >
            Cancel
          </button>
          <NeonPrimaryButton onClick={() => onConfirm(url)}>
            Launch in {Math.max(1, profileCount)} Tabs
          </NeonPrimaryButton>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-[12px] text-[#9BB8A5]">
          Target URL daalo — sabhi profiles ke isolated browser tabs me load hoga.
        </p>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com"
          className="font-mono-code w-full rounded-xl border border-[#1C3C26] bg-[#0C1810] px-3 py-2.5 text-xs text-[#F0FDF4] outline-none focus:border-[#15F559]"
        />
      </div>
    </ModalShell>
  );
}
