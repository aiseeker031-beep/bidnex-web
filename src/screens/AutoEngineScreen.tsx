import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Layers,
  Loader2,
  Monitor,
  Pause,
  Play,
  Settings,
  Sliders,
  Square,
} from 'lucide-react';
import type { BrowserProfile, LiveProfileCardStatus } from '../shared/catalog';
import {
  GlowCard,
  NeonOutlinedButton,
  NeonPrimaryButton,
  NeonSwitch,
  SectionHeader,
} from '../components/BidnexComponents';

export function AutoEngineScreen({
  profiles,
  concurrency,
  running,
  paused,
  progress,
  liveCards,
  onToggleEnabled,
  onToggleSelected,
  onSetConcurrency,
  onStartAll,
  onPause,
  onStop,
  onCreateProfilesQuick,
}: {
  profiles: BrowserProfile[];
  concurrency: number;
  running: boolean;
  paused: boolean;
  progress: number;
  liveCards: LiveProfileCardStatus[];
  onToggleEnabled: (profile: BrowserProfile, enabled: boolean) => void;
  onToggleSelected: (profile: BrowserProfile, selected: boolean) => void;
  onSetConcurrency: (level: number) => void;
  onStartAll: () => void;
  onPause: () => void;
  onStop: () => void;
  onCreateProfilesQuick: () => void;
}) {
  const enabledCount = profiles.filter((p) => p.autoEnabled).length;

  return (
    <div className="space-y-3 px-3.5 py-3">
      {profiles.length === 0 ? (
        <GlowCard highlighted>
          <h2 className="font-display text-[15px] font-bold text-[#F0FDF4]">
            No profiles configured yet
          </h2>
          <p className="mt-1 text-[12px] text-[#9BB8A5]">
            Generate sample browser profiles to test the live BIDNEX Auto Engine queue.
          </p>
          <div className="mt-3">
            <NeonPrimaryButton onClick={onCreateProfilesQuick} className="w-full">
              Quick-Create 6 Profiles
            </NeonPrimaryButton>
          </div>
        </GlowCard>
      ) : (
        <div className="space-y-2.5">
          {profiles.map((profile) => (
            <div
              key={profile.id}
              className="flex items-center gap-2.5 rounded-[14px] border border-[#1C3C26] bg-[#0C1810] px-2.5 py-2.5"
            >
              <span
                className={`h-8 w-[3px] shrink-0 rounded-full ${
                  profile.autoEnabled ? 'bg-[#15F559]' : 'bg-[#6B8574]'
                }`}
              />

              <NeonSwitch
                checked={profile.autoEnabled}
                onChange={(val) => onToggleEnabled(profile, val)}
                ariaLabel={`Enable ${profile.name} in Auto Engine`}
              />

              <div className="min-w-0 flex-1">
                <p className="font-display truncate text-[14.5px] font-bold text-[#F0FDF4]">
                  {profile.flagEmoji} {profile.name}
                </p>
                <p className="truncate text-[11.5px] text-[#9BB8A5]">
                  {profile.deviceModel} • Android {profile.androidVersion}
                </p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      profile.autoEnabled ? 'bg-[#15F559]' : 'bg-[#6B8574]'
                    }`}
                  />
                  <span
                    className={`font-mono-code truncate text-[10.5px] ${
                      profile.autoEnabled ? 'text-[#15F559]' : 'text-[#6B8574]'
                    }`}
                  >
                    {profile.proxyRaw || 'direct.local'} • {profile.autoEnabled ? 'ON' : 'OFF'}
                  </span>
                </div>
              </div>

              <input
                type="checkbox"
                checked={profile.isSelectedForBatch}
                onChange={(e) => onToggleSelected(profile, e.target.checked)}
                aria-label={`Select ${profile.name} for batch run`}
                className="h-5 w-5 shrink-0 cursor-pointer accent-[#15F559]"
              />
            </div>
          ))}
        </div>
      )}

      {/* SETTINGS Section */}
      <div className="pt-1">
        <SectionHeader title="SETTINGS" icon={<Settings className="h-4 w-4" />} />
        <label htmlFor="engine-concurrency" className="mt-1 block text-[11.5px] text-[#9BB8A5]">
          Ek saath kitne (RAM ke hisaab se)
        </label>
        <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-[#1C3C26] bg-[#0C1810] px-3.5 py-2.5">
          <Layers className="h-5 w-5 shrink-0 text-[#15F559]" />
          <select
            id="engine-concurrency"
            value={concurrency}
            onChange={(e) => onSetConcurrency(Number(e.target.value))}
            className="font-display flex-1 bg-[#0C1810] text-[15px] font-semibold text-[#F0FDF4] outline-none"
          >
            {[1, 2, 3, 4, 5].map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl} concurrent check(s)
              </option>
            ))}
          </select>
        </div>

        <div className="mt-2.5 flex items-center gap-2.5 rounded-xl border border-[#1C3C26] bg-[#0A140E] p-3">
          <Info className="h-[18px] w-[18px] shrink-0 text-[#15F559]" />
          <p className="text-[11.5px] leading-[1.45] text-[#9BB8A5]">
            Scroll QA Browser Mode Menu me hai. Button/form click automation yahan nahi hai taaki galti se ad/purchase/third-party click na ho.
          </p>
        </div>
      </div>

      {/* MASTER CONTROL */}
      <div className="pt-1">
        <SectionHeader title="MASTER CONTROL" icon={<Sliders className="h-4 w-4" />} />
        <div className="mt-2 grid grid-cols-[1.2fr_1fr_1fr] gap-2">
          <NeonPrimaryButton
            onClick={onStartAll}
            disabled={running}
            icon={<Play className="h-4 w-4 fill-current" />}
          >
            START ALL
          </NeonPrimaryButton>
          <NeonOutlinedButton onClick={onPause} icon={<Pause className="h-4 w-4" />}>
            {paused ? 'RESUME' : 'PAUSE'}
          </NeonOutlinedButton>
          <NeonOutlinedButton
            onClick={onStop}
            variant="danger"
            icon={<Square className="h-3.5 w-3.5 fill-current" />}
          >
            STOP
          </NeonOutlinedButton>
        </div>

        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1C3C26]">
          <div
            className="h-full rounded-full bg-[#15F559] transition-all duration-300"
            style={{ width: `${Math.max(0, Math.min(100, progress * 100))}%` }}
          />
        </div>
      </div>

      {/* LIVE PROFILE CARDS */}
      <div className="pt-1">
        <SectionHeader title="LIVE PROFILE CARDS" icon={<Monitor className="h-4 w-4" />} />
        <GlowCard className="mt-1.5 p-3">
          <div className="flex items-center gap-2.5">
            <Layers className="h-[18px] w-[18px] shrink-0 text-[#15F559]" />
            <p className="text-[11.5px] text-[#9BB8A5]">
              Queue: {enabledCount} profile • concurrency setting {concurrency} (bounded parallel worker pool)
            </p>
          </div>
        </GlowCard>

        {liveCards.length > 0 && (
          <div className="mt-2.5 space-y-2">
            {liveCards.map((card) => (
              <div
                key={card.profileId}
                className={`flex items-center gap-2.5 rounded-xl border bg-[#0C1810] p-3 ${
                  card.state === 'OK'
                    ? 'border-[#15F559]/50'
                    : card.state === 'FAIL'
                    ? 'border-[#FF4D5E]/50'
                    : 'border-[#1C3C26]'
                }`}
              >
                {card.state === 'OK' ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15F559]" />
                ) : card.state === 'FAIL' ? (
                  <AlertCircle className="h-5 w-5 shrink-0 text-[#FF4D5E]" />
                ) : (
                  <Monitor className="h-5 w-5 shrink-0 text-[#15F559]" />
                )}

                <div className="min-w-0 flex-1">
                  <p className="font-display text-[13px] font-semibold text-[#F0FDF4]">
                    {card.profileName} {card.flagEmoji}
                  </p>
                  <p
                    className={`font-mono-code text-[10.5px] ${
                      card.state === 'OK'
                        ? 'text-[#15F559]'
                        : card.state === 'FAIL'
                        ? 'text-[#FF4D5E]'
                        : 'text-[#9BB8A5]'
                    }`}
                  >
                    {card.detail}
                  </p>
                </div>

                {card.state === 'RUNNING' && (
                  <Loader2 className="h-[18px] w-[18px] shrink-0 animate-spin text-[#15F559]" />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
