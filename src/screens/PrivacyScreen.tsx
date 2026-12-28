import React, { useMemo } from 'react';
import {
  Clock,
  Cookie,
  Dices,
  Fingerprint,
  Globe,
  MapPin,
  Maximize2,
  Paintbrush,
  Play,
  Router,
  Settings,
  Shield,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {
  calculateSecurityScore,
  createRandomProfileDraft,
  getProtectionLabel,
  type BrowserProfile,
  type FingerprintCheckResult,
} from '../shared/catalog';
import {
  GlowCard,
  NeonOutlinedButton,
  NeonPrimaryButton,
  NeonSwitch,
  SectionHeader,
  StatusPill,
} from '../components/BidnexComponents';

export function PrivacyScreen({
  profiles,
  selectedPrivacyProfileId,
  webRtcProtection,
  trackerProtection,
  canvasNoiseMode,
  adsCountMode,
  isTestingFingerprint,
  fingerprintResult,
  onSelectProfile,
  onSetWebRtc,
  onSetTracker,
  onSetCanvasNoise,
  onSetAdsCount,
  onRunFingerprintTest,
  onRandomizeFingerprint,
  onClearCookies,
}: {
  profiles: BrowserProfile[];
  selectedPrivacyProfileId: number | null;
  webRtcProtection: boolean;
  trackerProtection: boolean;
  canvasNoiseMode: boolean;
  adsCountMode: boolean;
  isTestingFingerprint: boolean;
  fingerprintResult: FingerprintCheckResult | null;
  onSelectProfile: (profileId: number) => void;
  onSetWebRtc: (v: boolean) => void;
  onSetTracker: (v: boolean) => void;
  onSetCanvasNoise: (v: boolean) => void;
  onSetAdsCount: (v: boolean) => void;
  onRunFingerprintTest: (profile: BrowserProfile) => void;
  onRandomizeFingerprint: (profile: BrowserProfile) => void;
  onClearCookies: (profile: BrowserProfile) => void;
}) {
  const activeProfile: BrowserProfile = useMemo(() => {
    const found =
      profiles.find((p) => p.id === selectedPrivacyProfileId) ?? profiles[0];
    if (found) return found;
    return {
      ...createRandomProfileDraft({ index: 1, customName: 'Default Profile' }),
      id: 0,
    };
  }, [profiles, selectedPrivacyProfileId]);

  const score = calculateSecurityScore({
    webRtcProtection,
    trackerProtection,
    canvasNoiseMode,
    adsCountMode,
  });
  const protectionLabel = getProtectionLabel(score);

  // SVG 260-degree arc gauge geometry
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 260 / 360;
  const arcLength = circumference * arcFraction;
  const filledLength = arcLength * (score / 100);

  return (
    <div className="space-y-3 px-3.5 py-3">
      {/* Profile Selector Strip */}
      {profiles.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {profiles.map((p) => {
            const selected = p.id === activeProfile.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectProfile(p.id)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selected
                    ? 'border-[#15F559] bg-[#0D2E18] text-[#15F559]'
                    : 'border-[#1C3C26] bg-[#0C1810] text-[#9BB8A5] hover:border-[#19C951]'
                }`}
              >
                {p.flagEmoji} {p.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Security Score Radial Gauge + Toggles */}
      <GlowCard highlighted className="p-4">
        <div className="flex flex-col items-center">
          <div className="relative flex h-[140px] w-[140px] items-center justify-center">
            <svg viewBox="0 0 136 136" className="h-full w-full">
              {/* Background track arc (rotated 140deg) */}
              <circle
                cx="68"
                cy="68"
                r={radius}
                fill="none"
                stroke="#1C3C26"
                strokeWidth="11"
                strokeLinecap="round"
                strokeDasharray={`${arcLength} ${circumference}`}
                transform="rotate(140 68 68)"
              />
              {/* Active neon progress arc */}
              <circle
                cx="68"
                cy="68"
                r={radius}
                fill="none"
                stroke="#15F559"
                strokeWidth="11"
                strokeLinecap="round"
                strokeDasharray={`${filledLength} ${circumference}`}
                transform="rotate(140 68 68)"
                className="transition-all duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pt-1">
              <Shield className="h-5 w-5 text-[#15F559]" />
              <span className="mt-0.5 text-[11px] text-[#9BB8A5]">Security Score</span>
              <span className="font-display text-[24px] font-extrabold leading-tight text-[#F0FDF4]">
                {score}/100
              </span>
            </div>
          </div>

          <StatusPill text={protectionLabel} showDot />
        </div>

        <div className="mt-4 space-y-2.5">
          <PrivacyToggleRow
            title="WebRTC Protection"
            subtitle="Prevent real IP leak hints in browser QA"
            checked={webRtcProtection}
            onChange={onSetWebRtc}
          />
          <PrivacyToggleRow
            title="Tracker Protection"
            subtitle="Block common tracking scripts & analytics"
            checked={trackerProtection}
            onChange={onSetTracker}
          />
          <PrivacyToggleRow
            title="Canvas Noise Mode"
            subtitle={`Consistent profile seed (${activeProfile.canvasSeed})`}
            checked={canvasNoiseMode}
            onChange={onSetCanvasNoise}
          />
          <PrivacyToggleRow
            title="Ads Count Mode"
            subtitle="Inspect page ad visibility & layout behavior"
            checked={adsCountMode}
            onChange={onSetAdsCount}
          />
        </div>

        <div className="mt-3.5">
          <NeonPrimaryButton
            disabled={isTestingFingerprint}
            onClick={() => onRunFingerprintTest(activeProfile)}
            icon={<Play className="h-4 w-4 fill-current" />}
            className="w-full"
          >
            {isTestingFingerprint ? 'TESTING FINGERPRINT...' : 'TEST FINGERPRINT'}
          </NeonPrimaryButton>
        </div>

        {fingerprintResult && (
          <div
            className={`mt-3 rounded-xl border p-3 ${
              fingerprintResult.success
                ? 'border-[#15F559]/60 bg-[#0D2E18]/75'
                : 'border-[#FF4D5E]/60 bg-[#2D1016]/75'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-xs font-bold text-[#F0FDF4]">
                Live Fingerprint Verification
              </span>
              <StatusPill
                text={fingerprintResult.success ? `${fingerprintResult.latencyMs}ms` : 'FAILED'}
                tone={fingerprintResult.success ? 'green' : 'red'}
              />
            </div>
            <p className="font-mono-code mt-1.5 text-[11px] text-[#15F559]">
              Exit IP: {fingerprintResult.publicIp} • Route: {fingerprintResult.proxyRoute}
            </p>
            <p className="font-mono-code mt-1 break-all text-[10px] text-[#9BB8A5]">
              Echoed UA: {fingerprintResult.echoedUserAgent}
            </p>
            <p className="font-mono-code mt-0.5 text-[10px] text-[#9BB8A5]">
              Echoed Lang: {fingerprintResult.echoedLanguage}
            </p>
          </div>
        )}
      </GlowCard>

      {/* DEVICE FINGERPRINT INSPECTOR */}
      <SectionHeader title="DEVICE FINGERPRINT INSPECTOR" icon={<Fingerprint className="h-4 w-4" />} />

      <GlowCard className="divide-y divide-[#1C3C26]/55 p-3.5">
        <FingerprintDetailRow
          icon={<Smartphone className="h-5 w-5" />}
          color="#38BDF8"
          label="Device model (profile)"
          value={`${activeProfile.deviceModel} • Android ${activeProfile.androidVersion} • ${activeProfile.ramGb}GB RAM`}
        />
        <FingerprintDetailRow
          icon={<Router className="h-5 w-5" />}
          color="#A855F7"
          label="MAC Address (display identity)"
          value={activeProfile.macDisplayId}
          note="Display identity for this profile — does not modify host network hardware MAC."
          monospace
        />
        <FingerprintDetailRow
          icon={<Globe className="h-5 w-5" />}
          color="#15F559"
          label="User-Agent (browser identity)"
          value={activeProfile.userAgent}
          monospace
        />
        <FingerprintDetailRow
          icon={<Maximize2 className="h-5 w-5" />}
          color="#A855F7"
          label="Screen (profile setting)"
          value={activeProfile.screenResolution}
          note="This is the profile's target mobile screen specification."
        />
        <FingerprintDetailRow
          icon={<Globe className="h-5 w-5" />}
          color="#FFB81C"
          label="Language"
          value={activeProfile.language}
          note="The page's language (HTTP Accept-Language + JS level) will be shown as this."
        />
        <FingerprintDetailRow
          icon={<Clock className="h-5 w-5" />}
          color="#1AD6FF"
          label="Timezone"
          value={activeProfile.timezone}
          note="The page's timezone (JS Intl level). The host system timezone does not change."
        />
        <FingerprintDetailRow
          icon={<Paintbrush className="h-5 w-5" />}
          color="#15F559"
          label="Canvas"
          value={canvasNoiseMode ? `Noise mode (${activeProfile.canvasSeed})` : 'Standard Browser'}
          note="Noise mode keeps a consistent deterministic profile seed inside the isolated viewport."
        />
        <FingerprintDetailRow
          icon={<MapPin className="h-5 w-5" />}
          color="#FF4D5E"
          label="Country / Proxy"
          value={`${activeProfile.flagEmoji} ${activeProfile.countryName} • ${
            activeProfile.proxyRaw || 'Direct Connection'
          }`}
          note={`Last IP: ${activeProfile.lastIp} (${activeProfile.countryCode}) • ${activeProfile.proxyStatus}`}
          highlightNote={activeProfile.proxyStatus === 'LIVE'}
        />
        <FingerprintDetailRow
          icon={<Cookie className="h-5 w-5" />}
          color="#FFB81C"
          label="Cookies is profile me"
          value={`${activeProfile.cookiesCount} cookies, separate vault`}
        />
      </GlowCard>

      {/* RANDOMIZE / SETTINGS */}
      <SectionHeader title="RANDOMIZE / SETTINGS" icon={<Settings className="h-4 w-4" />} />
      <GlowCard className="p-3.5">
        <div className="grid grid-cols-2 gap-2.5">
          <NeonPrimaryButton
            disabled={profiles.length === 0}
            onClick={() => onRandomizeFingerprint(activeProfile)}
            icon={<Dices className="h-4 w-4" />}
          >
            Randomize ID
          </NeonPrimaryButton>
          <NeonOutlinedButton
            variant="amber"
            disabled={profiles.length === 0}
            onClick={() => onClearCookies(activeProfile)}
            icon={<Trash2 className="h-4 w-4" />}
          >
            Clear Cookies
          </NeonOutlinedButton>
        </div>
      </GlowCard>
    </div>
  );
}

function PrivacyToggleRow({
  title,
  subtitle,
  checked,
  onChange,
}: {
  title: string;
  subtitle: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <div className="min-w-0 flex-1">
        <p className="font-display text-[13px] font-semibold text-[#F0FDF4]">{title}</p>
        <p className="text-[11px] text-[#6B8574]">{subtitle}</p>
      </div>
      <NeonSwitch checked={checked} onChange={onChange} ariaLabel={title} />
    </div>
  );
}

function FingerprintDetailRow({
  icon,
  color,
  label,
  value,
  note,
  monospace = false,
  highlightNote = false,
}: {
  icon: React.ReactNode;
  color: string;
  label: string;
  value: string;
  note?: string;
  monospace?: boolean;
  highlightNote?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
      <div
        className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] border"
        style={{
          backgroundColor: `${color}24`,
          borderColor: `${color}73`,
          color,
        }}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11.5px] text-[#9BB8A5]">{label}</p>
        <p
          className={`mt-0.5 break-words font-bold leading-snug text-[#F0FDF4] ${
            monospace ? 'font-mono-code text-[11.5px]' : 'font-display text-[13.5px]'
          }`}
        >
          {value}
        </p>
        {note && (
          <p
            className={`mt-0.5 text-[10.5px] leading-snug ${
              highlightNote ? 'text-[#15F559]' : 'text-[#6B8574]'
            }`}
          >
            {note}
          </p>
        )}
      </div>
    </div>
  );
}
