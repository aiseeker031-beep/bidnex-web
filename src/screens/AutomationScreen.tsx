import React from 'react';
import {
  Activity,
  Clock,
  FileSearch,
  FormInput,
  Globe,
  Layers,
  Link2,
  Play,
  RefreshCw,
  Repeat,
  Settings,
  Sliders,
  Square,
  Timer,
  Workflow,
  Zap,
} from 'lucide-react';
import {
  AUTOMATION_MODES,
  type AutomationModeId,
  type QaReport,
} from '../shared/catalog';
import {
  GlowCard,
  NeonOutlinedButton,
  NeonPrimaryButton,
  NeonSliderRow,
  SectionHeader,
  StatusPill,
} from '../components/BidnexComponents';

function modeIcon(mode: AutomationModeId) {
  switch (mode) {
    case 'QUICK_CHECK':
      return <Zap className="h-[18px] w-[18px]" />;
    case 'DEEP_READER':
      return <FileSearch className="h-[18px] w-[18px]" />;
    case 'BROWSER_QA':
      return <Globe className="h-[18px] w-[18px]" />;
    case 'LINK_CHECKER':
      return <Link2 className="h-[18px] w-[18px]" />;
    case 'FORM_TESTER':
      return <FormInput className="h-[18px] w-[18px]" />;
    case 'WORKFLOW':
      return <Workflow className="h-[18px] w-[18px]" />;
    case 'SCHEDULED_MONITOR':
      return <Activity className="h-[18px] w-[18px]" />;
  }
}

export function AutomationScreen({
  globalTargetUrl,
  selectedMode,
  concurrentChecks,
  pageTimeoutSec,
  failRetry,
  scheduleIntervalMin,
  qaRounds,
  qaRoundIntervalMin,
  qaRunning,
  qaCurrentRound,
  qaActiveProfileLabel,
  qaProgress,
  qaLatestReport,
  qaPreviewHtml,
  onUpdateTargetUrl,
  onSelectMode,
  onSetConcurrent,
  onSetTimeout,
  onSetRetry,
  onSetScheduleInterval,
  onSetRounds,
  onSetRoundInterval,
  onStartQaCycle,
  onStopQaCycle,
  onOpenAutoEngine,
}: {
  globalTargetUrl: string;
  selectedMode: AutomationModeId;
  concurrentChecks: number;
  pageTimeoutSec: number;
  failRetry: number;
  scheduleIntervalMin: number;
  qaRounds: number;
  qaRoundIntervalMin: number;
  qaRunning: boolean;
  qaCurrentRound: number;
  qaActiveProfileLabel: string;
  qaProgress: number;
  qaLatestReport: QaReport | null;
  qaPreviewHtml: string | null;
  onUpdateTargetUrl: (url: string) => void;
  onSelectMode: (mode: AutomationModeId) => void;
  onSetConcurrent: (v: number) => void;
  onSetTimeout: (v: number) => void;
  onSetRetry: (v: number) => void;
  onSetScheduleInterval: (v: number) => void;
  onSetRounds: (v: number) => void;
  onSetRoundInterval: (v: number) => void;
  onStartQaCycle: () => void;
  onStopQaCycle: () => void;
  onOpenAutoEngine: () => void;
}) {
  return (
    <div className="space-y-3 px-3.5 py-3">
      {/* Target URL + Auto Engine jump */}
      <GlowCard className="p-3">
        <label htmlFor="automation-target-url" className="mb-1 block text-xs font-medium text-[#9BB8A5]">
          Target Website URL
        </label>
        <input
          id="automation-target-url"
          type="text"
          value={globalTargetUrl}
          onChange={(e) => onUpdateTargetUrl(e.target.value)}
          placeholder="https://www.whatismyip.com"
          className="font-mono-code w-full rounded-xl border border-[#1C3C26] bg-[#08110B] px-3 py-2.5 text-xs text-[#F0FDF4] outline-none focus:border-[#15F559]"
        />

        <div className="mt-2.5">
          <NeonOutlinedButton
            variant="emerald"
            icon={<Layers className="h-4 w-4" />}
            onClick={onOpenAutoEngine}
            className="w-full"
          >
            Open BIDNEX Auto Engine (Batch Queue)
          </NeonOutlinedButton>
        </div>
      </GlowCard>

      {/* MODE CHUNO */}
      <SectionHeader
        title="MODE CHUNO"
        icon={<Layers className="h-4 w-4" />}
        trailing={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1C3C26] bg-[#0C1810] px-2.5 py-1 font-mono-code text-[10px] text-[#F0FDF4]">
            <Globe className="h-3.5 w-3.5 text-[#15F559]" />
            Website QA Tools
          </span>
        }
      />

      <div className="space-y-2">
        {AUTOMATION_MODES.map((mode) => {
          const selected = mode.id === selectedMode;
          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => onSelectMode(mode.id)}
              className={`flex w-full items-center gap-2.5 rounded-[14px] border px-3 py-2.5 text-left transition-colors ${
                selected
                  ? 'border-[1.5px] border-[#15F559] bg-[#102216]'
                  : 'border-[#1C3C26] bg-[#0C1810] hover:border-[#19C951]/60'
              }`}
            >
              {/* Custom neon radio */}
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                  selected ? 'border-[#15F559]' : 'border-[#9BB8A5]'
                }`}
              >
                {selected && <span className="h-2.5 w-2.5 rounded-full bg-[#15F559]" />}
              </span>

              <span
                className={`flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] border ${
                  selected
                    ? 'border-[#15F559]/60 bg-[#0D2E18] text-[#15F559]'
                    : 'border-[#1C3C26] bg-[#0A170E] text-[#9BB8A5]'
                }`}
              >
                {modeIcon(mode.id)}
              </span>

              <div className="min-w-0 flex-1">
                <p className="font-display text-[13px] font-bold leading-snug text-[#F0FDF4]">
                  {mode.title}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#9BB8A5]">
                  {mode.subtitle}
                </p>
              </div>

              <StatusPill text={mode.badge} tone={selected ? 'green' : 'muted'} />
            </button>
          );
        })}
      </div>

      {/* TIMING + TABS SETTING */}
      <div className="pt-1">
        <SectionHeader title="TIMING + TABS SETTING" icon={<Sliders className="h-4 w-4" />} />
        <GlowCard className="mt-1.5 divide-y divide-[#14281B]">
          <NeonSliderRow
            id="slider-concurrent"
            label="Ek saath tabs/checks"
            value={concurrentChecks}
            valueText={String(concurrentChecks)}
            min={1}
            max={10}
            onChange={onSetConcurrent}
            icon={<Layers className="h-4 w-4" />}
          />
          <NeonSliderRow
            id="slider-timeout"
            label="Page timeout (second)"
            value={pageTimeoutSec}
            valueText={String(pageTimeoutSec)}
            min={5}
            max={60}
            onChange={onSetTimeout}
            icon={<Timer className="h-4 w-4" />}
          />
          <NeonSliderRow
            id="slider-retry"
            label="Fail par retry"
            value={failRetry}
            valueText={String(failRetry)}
            min={0}
            max={5}
            onChange={onSetRetry}
            icon={<RefreshCw className="h-4 w-4" />}
          />
          <NeonSliderRow
            id="slider-schedule"
            label="Schedule interval (minute)"
            value={scheduleIntervalMin}
            valueText={String(scheduleIntervalMin)}
            min={1}
            max={60}
            onChange={onSetScheduleInterval}
            icon={<Repeat className="h-4 w-4" />}
          />
        </GlowCard>
      </div>

      {/* ROUNDS + INTERVAL */}
      <div className="pt-1">
        <SectionHeader title="ROUNDS + INTERVAL" icon={<Settings className="h-4 w-4" />} />
        <GlowCard className="mt-1.5 divide-y divide-[#14281B]">
          <NeonSliderRow
            id="slider-rounds"
            label="Rounds (max 20)"
            value={qaRounds}
            valueText={String(qaRounds)}
            min={1}
            max={20}
            onChange={onSetRounds}
            icon={<Layers className="h-4 w-4" />}
          />
          <NeonSliderRow
            id="slider-round-interval"
            label="Round ke beech interval (minute)"
            value={qaRoundIntervalMin}
            valueText={`${qaRoundIntervalMin} min`}
            min={0}
            max={30}
            onChange={onSetRoundInterval}
            icon={<Clock className="h-4 w-4" />}
          />
        </GlowCard>
      </div>

      {/* QA CYCLE START / STOP */}
      <div className="grid grid-cols-[1.35fr_1fr] gap-2.5">
        <NeonPrimaryButton
          disabled={qaRunning}
          onClick={onStartQaCycle}
          icon={<Play className="h-4 w-4 fill-current" />}
        >
          {qaRunning ? 'RUNNING...' : 'QA CYCLE START'}
        </NeonPrimaryButton>
        <NeonOutlinedButton
          variant="danger"
          onClick={onStopQaCycle}
          icon={<Square className="h-3.5 w-3.5 fill-current" />}
        >
          STOP
        </NeonOutlinedButton>
      </div>

      {/* Progress Banner while running */}
      {qaRunning && (
        <GlowCard highlighted className="p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-code text-[11px] font-bold text-[#15F559]">
              Round {qaCurrentRound}/{qaRounds} • {qaActiveProfileLabel || 'Running check...'}
            </span>
            <span className="font-mono-code text-[11px] text-[#9BB8A5]">
              {Math.round(qaProgress * 100)}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1C3C26]">
            <div
              className="h-full rounded-full bg-[#15F559] transition-all duration-300"
              style={{ width: `${Math.max(4, Math.min(100, qaProgress * 100))}%` }}
            />
          </div>
        </GlowCard>
      )}

      {/* Live Preview Box */}
      <div className="min-h-[210px] overflow-hidden rounded-2xl border border-[#1C3C26] bg-[#0C1810]">
        {selectedMode === 'BROWSER_QA' && qaPreviewHtml ? (
          <iframe
            title="Live QA Browser Preview"
            sandbox="allow-scripts allow-forms"
            srcDoc={qaPreviewHtml}
            className="h-[280px] w-full border-0 bg-white"
          />
        ) : qaLatestReport ? (
          <div className="space-y-1.5 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display truncate text-[15px] font-bold text-[#F0FDF4]">
                {qaLatestReport.pageTitle || qaLatestReport.targetUrl}
              </h3>
              <StatusPill
                text={qaLatestReport.passed ? `HTTP ${qaLatestReport.httpStatus}` : 'FAIL'}
                tone={qaLatestReport.passed ? 'green' : 'red'}
              />
            </div>
            <p className="font-mono-code truncate text-[11px] text-[#9BB8A5]">
              {qaLatestReport.targetUrl}
            </p>
            <p className="font-mono-code text-[11.5px] text-[#15F559]">
              {qaLatestReport.summary}
            </p>
            <p className="pt-1 text-[11.5px] text-[#9BB8A5]">
              Latency: {qaLatestReport.responseTimeMs}ms • DNS:{' '}
              {qaLatestReport.dnsResolvedIp || 'Resolved'} • SSL:{' '}
              {qaLatestReport.sslValid ? 'Valid TLS' : 'Checked'}
            </p>
            <p className="text-[11.5px] text-[#9BB8A5]">
              Links: {qaLatestReport.totalLinks} (Broken: {qaLatestReport.brokenLinks}) • Images:{' '}
              {qaLatestReport.imageCount} • Forms: {qaLatestReport.formsCount} • Words:{' '}
              {qaLatestReport.wordCount}
            </p>
          </div>
        ) : (
          <div className="flex min-h-[210px] flex-col items-center justify-center px-5 py-8 text-center">
            <Globe className="h-12 w-12 text-[#15F559]" />
            <p className="mt-2.5 text-[13px] text-[#9BB8A5]">
              QA run ke dauran yahan live page dikhega.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
