import React from 'react';
import {
  Activity,
  Bot,
  CloudOff,
  Cookie,
  Cpu,
  Crown,
  FileText,
  Globe,
  Lock,
  Pause,
  Play,
  RefreshCw,
  Shield,
  ShieldCheck,
  Square,
  Users,
} from 'lucide-react';
import type { BrowserProfile, PhoneTelemetry, QaReport } from '../shared/catalog';
import {
  BidnexLogoBadge,
  GlowCard,
  NeonOutlinedButton,
  NeonPrimaryButton,
  SectionHeader,
  StatusPill,
} from '../components/BidnexComponents';

export function HomeScreen({
  telemetry,
  profiles,
  reports,
  openTabsCount,
  qaRunning,
  qaPaused,
  autoEngineRunning,
  autoEnginePaused,
  onRefreshTelemetry,
  onStartAll,
  onPauseLoad,
  onStopAll,
  onOpenVpn,
  onOpenAutoEngine,
  onOpenAutomation,
  onOpenProfiles,
  onOpenMaxPlanDialog,
  onOpenReportsDialog,
}: {
  telemetry: PhoneTelemetry;
  profiles: BrowserProfile[];
  reports: QaReport[];
  openTabsCount: number;
  qaRunning: boolean;
  qaPaused: boolean;
  autoEngineRunning: boolean;
  autoEnginePaused: boolean;
  onRefreshTelemetry: () => void;
  onStartAll: () => void;
  onPauseLoad: () => void;
  onStopAll: () => void;
  onOpenVpn: () => void;
  onOpenAutoEngine: () => void;
  onOpenAutomation: () => void;
  onOpenProfiles: () => void;
  onOpenMaxPlanDialog: () => void;
  onOpenReportsDialog: () => void;
}) {
  const proxyCount = profiles.filter((p) => p.proxyHost.trim().length > 0).length;
  const proxyLiveCount = profiles.filter((p) => p.proxyStatus === 'LIVE').length;
  const proxyDeadCount = profiles.filter((p) => p.proxyStatus === 'DEAD').length;
  const cookiesTotal = profiles.reduce((sum, p) => sum + (p.cookiesCount || 0), 0);
  const autoTargetsOn = profiles.filter((p) => p.autoEnabled).length;
  const isLive = qaRunning || autoEngineRunning;

  return (
    <div className="space-y-3 px-3.5 py-3">
      {/* Hero Card */}
      <GlowCard highlighted>
        <div className="flex items-center gap-3">
          <BidnexLogoBadge size={46} />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[18px] font-extrabold leading-tight text-[#F0FDF4]">
              BIDNEX V6.6
            </h1>
            <p className="font-mono-code text-[10.5px] font-bold text-[#15F559]">
              MAX PLAN ACTIVE
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenMaxPlanDialog}
            className="font-display min-h-[32px] min-w-[48px] rounded-full bg-[#15F559] px-3.5 py-1.5 text-[12px] font-extrabold text-[#031508] transition-colors hover:bg-[#00FF55]"
          >
            MAX
          </button>
        </div>

        <p className="mt-2.5 text-[12px] leading-[1.45] text-[#9BB8A5]">
          Har profile apna browser, apna proxy apni pehchan. Target link daalo, RUN ALL dabao — sab tabs ek saath.
        </p>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <HeroMiniStatTile
            icon={<Users className="h-[18px] w-[18px] text-[#15F559]" />}
            value={String(profiles.length)}
            label="Profiles"
            onClick={onOpenProfiles}
          />
          <HeroMiniStatTile
            icon={<Globe className="h-[18px] w-[18px] text-[#15F559]" />}
            value={String(proxyCount)}
            label="Proxy wale"
            onClick={onOpenProfiles}
          />
          <HeroMiniStatTile
            icon={<ShieldCheck className="h-[18px] w-[18px] text-[#15F559]" />}
            value="v6.6.0"
            label="Version"
            onClick={onOpenMaxPlanDialog}
          />
        </div>
      </GlowCard>

      {/* 6-Tile Live Stats Grid (2x3) */}
      <div className="grid grid-cols-3 gap-2.5">
        <DashboardStatTile
          icon={<Users className="h-5 w-5 text-[#15F559]" />}
          value={String(profiles.length)}
          label="Profiles"
          onClick={onOpenProfiles}
        />
        <DashboardStatTile
          icon={<Globe className="h-5 w-5 text-[#1AD6FF]" />}
          value={String(proxyLiveCount)}
          label="Proxy LIVE"
          onClick={onOpenProfiles}
        />
        <DashboardStatTile
          icon={<CloudOff className="h-5 w-5 text-[#FF4D5E]" />}
          value={String(proxyDeadCount)}
          label="Proxy DEAD"
          onClick={onOpenProfiles}
        />
        <DashboardStatTile
          icon={<Cookie className="h-5 w-5 text-[#FFB81C]" />}
          value={String(cookiesTotal)}
          label="Cookies saved"
          onClick={onOpenProfiles}
        />
        <DashboardStatTile
          icon={<Crown className="h-5 w-5 text-[#A855F7]" />}
          value={String(autoTargetsOn)}
          label="Auto targets ON"
          onClick={onOpenAutoEngine}
        />
        <DashboardStatTile
          icon={<FileText className="h-5 w-5 text-[#15F559]" />}
          value={String(reports.length)}
          label="Test reports"
          onClick={onOpenReportsDialog}
        />
      </div>

      {/* Live Monitor — System Telemetry */}
      <GlowCard>
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Activity className="h-[18px] w-[18px] shrink-0 text-[#15F559]" />
            <h2 className="font-display truncate text-[15px] font-semibold text-[#F0FDF4]">
              Live Monitor — Phone System (asli)
            </h2>
          </div>
          <button
            type="button"
            onClick={onRefreshTelemetry}
            aria-label="Refresh system telemetry"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#15F559] transition-colors hover:bg-[#0D2E18]"
          >
            <RefreshCw className="h-[18px] w-[18px]" />
          </button>
        </div>

        <p className="font-mono-code mt-1.5 text-[11px] text-[#15F559]/92">
          {telemetry.ramSummary} • {telemetry.cpuStatusText} •{' '}
          {telemetry.internetOk ? `Internet OK (${telemetry.networkType})` : 'Offline'}
        </p>
        <p className="font-mono-code mt-1 text-[10.5px] text-[#9BB8A5]">
          Tabs: {openTabsCount} • Profiles: {profiles.length} • Plan MAX • {telemetry.deviceModel} ({telemetry.androidRelease})
        </p>

        <div className="mt-3.5 grid grid-cols-[1.15fr_0.9fr_1.05fr] gap-2">
          <NeonPrimaryButton
            onClick={onStartAll}
            icon={<Play className="h-3.5 w-3.5 shrink-0 fill-current" />}
          >
            START ALL
          </NeonPrimaryButton>
          <NeonOutlinedButton
            onClick={onPauseLoad}
            icon={<Pause className="h-3.5 w-3.5 shrink-0" />}
          >
            {autoEnginePaused || qaPaused ? 'RESUME' : 'PAUSE'}
          </NeonOutlinedButton>
          <NeonOutlinedButton
            onClick={onStopAll}
            variant="danger"
            icon={<Square className="h-3 w-3 shrink-0 fill-current" />}
          >
            STOP ALL
          </NeonOutlinedButton>
        </div>
      </GlowCard>

      {/* Quick Access Tools Row */}
      <div className="grid grid-cols-3 gap-2">
        <QuickShortcutCard
          icon={<Lock className="h-4 w-4 text-[#15F559]" />}
          label="VPN Center"
          onClick={onOpenVpn}
        />
        <QuickShortcutCard
          icon={<Cpu className="h-4 w-4 text-[#15F559]" />}
          label="Monitor"
          onClick={onOpenAutoEngine}
        />
        <QuickShortcutCard
          icon={<Bot className="h-4 w-4 text-[#15F559]" />}
          label="Ad QA"
          onClick={onOpenAutomation}
        />
      </div>

      {/* RECENT QA ACTIVITY */}
      <div>
        <SectionHeader
          title="RECENT QA ACTIVITY"
          icon={<Shield className="h-4 w-4" />}
          trailing={
            <StatusPill
              text={isLive ? 'LIVE' : `${reports.length} LOGS`}
              showDot={isLive}
            />
          }
        />
        <div className="mt-1.5">
          {reports.length === 0 ? (
            <GlowCard>
              <p className="text-[12px] text-[#9BB8A5]">
                No QA checks run yet. Tap START ALL or open Automation to run real website checks.
              </p>
            </GlowCard>
          ) : (
            <GlowCard className="space-y-2 p-3">
              {reports.slice(0, 3).map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={onOpenReportsDialog}
                  className="flex w-full items-center justify-between gap-2 rounded-[10px] bg-[#07120B] p-2.5 text-left transition-colors hover:bg-[#0D2E18]/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-semibold text-[#F0FDF4]">
                      {rep.profileName} • {rep.modeName.replace(/_/g, ' ')}
                    </p>
                    <p
                      className={`font-mono-code truncate text-[10.5px] ${
                        rep.passed ? 'text-[#15F559]' : 'text-[#FF4D5E]'
                      }`}
                    >
                      {rep.summary}
                    </p>
                  </div>
                  <StatusPill
                    text={rep.passed ? `HTTP ${rep.httpStatus}` : 'ERR'}
                    tone={rep.passed ? 'green' : 'red'}
                  />
                </button>
              ))}
            </GlowCard>
          )}
        </div>
      </div>
    </div>
  );
}

function HeroMiniStatTile({
  icon,
  value,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[68px] flex-col items-center justify-center rounded-xl border border-[#1C3C26] bg-[#07130B] px-1.5 py-2 transition-colors hover:border-[#15F559]/65"
    >
      {icon}
      <span className="font-display mt-1 text-[15px] font-bold leading-tight text-[#F0FDF4]">
        {value}
      </span>
      <span className="truncate text-[10px] text-[#6B8574]">{label}</span>
    </button>
  );
}

function DashboardStatTile({
  icon,
  value,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[82px] flex-col items-center justify-center rounded-[14px] border border-[#1C3C26] bg-[#0C1810] px-2 py-2.5 transition-colors hover:border-[#19C951]"
    >
      {icon}
      <span className="font-display mt-1.5 text-[18px] font-bold leading-tight text-[#F0FDF4]">
        {value}
      </span>
      <span className="truncate text-center text-[10.5px] text-[#9BB8A5]">{label}</span>
    </button>
  );
}

function QuickShortcutCard({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-xl border border-[#1C3C26] bg-[#0C1810] px-2 py-2.5 text-[11.5px] font-semibold text-[#F0FDF4] transition-colors hover:border-[#19C951] hover:bg-[#102216]"
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}
