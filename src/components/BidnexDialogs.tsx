import React from 'react';
import { X } from 'lucide-react';
import type { QaReport } from '../shared/catalog';
import { NeonPrimaryButton, StatusPill } from './BidnexComponents';

export function ModalShell({
  title,
  headerRight,
  onClose,
  children,
  footer,
}: {
  title: React.ReactNode;
  headerRight?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[86vh] w-full max-w-[480px] flex-col overflow-hidden rounded-3xl border border-[#1C3C26] bg-[#08110B] shadow-2xl shadow-black/80">
        <div className="flex items-center justify-between gap-2 border-b border-[#14281B] px-5 py-4">
          <div className="flex min-w-0 items-center gap-2 font-display text-[17px] font-bold text-[#F0FDF4]">
            {title}
          </div>
          <div className="flex items-center gap-2">
            {headerRight}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9BB8A5] hover:bg-[#102216] hover:text-[#F0FDF4]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-[#14281B] px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function QaReportsDialog({
  reports,
  onClearReports,
  onDismiss,
}: {
  reports: QaReport[];
  onClearReports: () => void;
  onDismiss: () => void;
}) {
  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

  return (
    <ModalShell
      title={`QA Test Reports (${reports.length})`}
      headerRight={
        reports.length > 0 ? (
          <button
            type="button"
            onClick={onClearReports}
            className="rounded-lg px-2 py-1 text-xs font-semibold text-[#FF4D5E] hover:bg-[#2D1016]"
          >
            Clear
          </button>
        ) : undefined
      }
      onClose={onDismiss}
      footer={<NeonPrimaryButton onClick={onDismiss}>Close</NeonPrimaryButton>}
    >
      {reports.length === 0 ? (
        <p className="text-[12.5px] leading-relaxed text-[#9BB8A5]">
          No QA reports logged yet. Run Quick Check, Workflow, or Auto Engine to generate real reports.
        </p>
      ) : (
        <div className="space-y-2.5">
          {reports.map((rep) => (
            <div
              key={rep.id}
              className={`rounded-xl border p-2.5 bg-[#0C1810] ${
                rep.passed ? 'border-[#15F559]/45' : 'border-[#FF4D5E]/55'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[11.5px] font-semibold text-[#F0FDF4]">
                  {rep.profileName} • {rep.modeName.replace(/_/g, ' ')}
                </span>
                <StatusPill
                  text={rep.passed ? `HTTP ${rep.httpStatus}` : 'ERR'}
                  tone={rep.passed ? 'green' : 'red'}
                />
              </div>
              <p className="font-mono-code mt-1 truncate text-[10px] text-[#9BB8A5]">
                {rep.targetUrl}
              </p>
              <p
                className={`font-mono-code mt-0.5 text-[10.5px] ${
                  rep.passed ? 'text-[#15F559]' : 'text-[#FF4D5E]'
                }`}
              >
                {rep.summary}
              </p>
              <p className="mt-1 text-[10px] text-[#9BB8A5]">
                Logged at {formatTime(rep.timestamp)} • {rep.responseTimeMs}ms
              </p>
            </div>
          ))}
        </div>
      )}
    </ModalShell>
  );
}

export function MaxPlanDialog({ onDismiss }: { onDismiss: () => void }) {
  return (
    <ModalShell
      title={
        <span className="flex items-center gap-2">
          <span>BIDNEX V6.6 Suite</span>
          <StatusPill text="MAX ACTIVE" tone="green" />
        </span>
      }
      onClose={onDismiss}
      footer={<NeonPrimaryButton onClick={onDismiss}>Awesome</NeonPrimaryButton>}
    >
      <div className="space-y-3">
        <p className="text-[12px] leading-relaxed text-[#9BB8A5]">
          All local automation, QA, multi-profile browser, proxy testing, and fingerprint inspection tools are unlocked in this build.
        </p>
        <div className="rounded-xl border border-[#15F559]/70 bg-[#0C1810] p-3.5 space-y-1.5">
          <p className="font-display text-[13px] font-bold text-[#15F559]">Included Capabilities</p>
          <p className="text-[12px] text-[#F0FDF4]">• Up to 50 isolated browser profile tabs</p>
          <p className="text-[12px] text-[#F0FDF4]">
            • 7 Website QA modes (Quick, Deep, Browser, Links, Forms, Workflow, Monitor)
          </p>
          <p className="text-[12px] text-[#F0FDF4]">
            • Bulk proxy paste, live IP/latency probe &amp; public proxy feeds
          </p>
          <p className="text-[12px] text-[#F0FDF4]">
            • Per-profile Device Fingerprint inspector &amp; JSON Import/Export
          </p>
          <p className="text-[12px] text-[#F0FDF4]">
            • Real System Live Monitor (RAM / CPU / Network)
          </p>
        </div>
      </div>
    </ModalShell>
  );
}
