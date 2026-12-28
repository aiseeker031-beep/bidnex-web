import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  LayoutGrid,
  Link2,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Shield,
  X,
} from 'lucide-react';
import {
  normalizeUrl,
  type BrowserProfile,
  type PageQaSnapshot,
  type PhoneTelemetry,
  type VpnServer,
} from '../shared/catalog';
import { bidnexApi, type BrowserLoadResponse } from '../api/bidnexApi';
import {
  NeonOutlinedButton,
  NeonPrimaryButton,
  StatusPill,
} from '../components/BidnexComponents';
import { ModalShell } from '../components/BidnexDialogs';

export function BrowserScreen({
  profiles,
  vpnServers,
  telemetry,
  openTabProfileIds,
  activeTabProfileId,
  tabUrls,
  globalTargetUrl,
  webRtcProtection,
  trackerProtection,
  canvasNoiseMode,
  blockedTrackersCount,
  onSelectTab,
  onCloseTab,
  onOpenProfileTab,
  onCreateQuickProfile,
  onUpdateTabUrl,
  onCookiesUpdated,
  onTrackersBlocked,
  onStatusMessage,
}: {
  profiles: BrowserProfile[];
  vpnServers: VpnServer[];
  telemetry: PhoneTelemetry;
  openTabProfileIds: number[];
  activeTabProfileId: number | null;
  tabUrls: Record<number, string>;
  globalTargetUrl: string;
  webRtcProtection: boolean;
  trackerProtection: boolean;
  canvasNoiseMode: boolean;
  blockedTrackersCount: number;
  onSelectTab: (profileId: number) => void;
  onCloseTab: (profileId: number) => void;
  onOpenProfileTab: (profile: BrowserProfile) => void;
  onCreateQuickProfile: () => void;
  onUpdateTabUrl: (profileId: number | null, url: string) => void;
  onCookiesUpdated: (profileId: number, cookiesCount: number) => void;
  onTrackersBlocked: (delta: number) => void;
  onStatusMessage: (msg: string) => void;
}) {
  const openTabs = useMemo(() => {
    const mapped = openTabProfileIds
      .map((id) => profiles.find((p) => p.id === id))
      .filter((p): p is BrowserProfile => Boolean(p));
    return mapped.length > 0 ? mapped : profiles.slice(0, 3);
  }, [openTabProfileIds, profiles]);

  const activeProfile = useMemo(
    () => openTabs.find((p) => p.id === activeTabProfileId) ?? openTabs[0] ?? null,
    [openTabs, activeTabProfileId]
  );

  const activeVpn = useMemo(() => vpnServers.find((v) => v.isConnected) ?? null, [vpnServers]);

  const activeUrl = activeProfile
    ? tabUrls[activeProfile.id] || activeProfile.targetUrl || globalTargetUrl
    : globalTargetUrl;

  const [urlInput, setUrlInput] = useState(activeUrl);
  const [loading, setLoading] = useState(false);
  const [docData, setDocData] = useState<BrowserLoadResponse | null>(null);
  const [historyMap, setHistoryMap] = useState<Record<string, { stack: string[]; index: number }>>({});
  const [showPageQaDialog, setShowPageQaDialog] = useState(false);
  const [pageQaSnapshot, setPageQaSnapshot] = useState<PageQaSnapshot | null>(null);
  const [showTabPickerDialog, setShowTabPickerDialog] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const tabKey = String(activeProfile?.id ?? 'direct');

  const currentHist = historyMap[tabKey] ?? { stack: [activeUrl], index: 0 };
  const canGoBack = currentHist.index > 0;
  const canGoForward = currentHist.index < currentHist.stack.length - 1;

  const loadUrlIntoBrowser = async (rawUrl: string, pushHistory: boolean = true) => {
    const normalized = normalizeUrl(rawUrl);
    setUrlInput(normalized);
    setLoading(true);

    if (pushHistory) {
      setHistoryMap((prev) => {
        const entry = prev[tabKey] ?? { stack: [], index: -1 };
        const nextStack = [...entry.stack.slice(0, entry.index + 1), normalized];
        return { ...prev, [tabKey]: { stack: nextStack, index: nextStack.length - 1 } };
      });
    }

    try {
      const res = await bidnexApi.loadBrowserPage({
        url: normalized,
        profileId: activeProfile?.id ?? null,
        webRtcProtection,
        trackerProtection,
        canvasNoiseMode,
      });
      setDocData(res);
      setUrlInput(res.finalUrl || normalized);
      if (activeProfile && res.cookiesCount !== activeProfile.cookiesCount) {
        onCookiesUpdated(activeProfile.id, res.cookiesCount);
      }
      if (res.blockedTrackers > 0) {
        onTrackersBlocked(res.blockedTrackers);
      }
    } catch (err) {
      onStatusMessage(err instanceof Error ? err.message : 'Failed to load URL');
    } finally {
      setLoading(false);
    }
  };

  // Load whenever active profile, proxy, VPN, or tab URL changes
  useEffect(() => {
    void loadUrlIntoBrowser(activeUrl, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeProfile?.id,
    activeProfile?.proxyHost,
    activeProfile?.proxyPort,
    activeProfile?.proxyProtocol,
    activeVpn?.id,
    activeVpn?.isConnected,
    activeUrl,
  ]);

  // Listen for iframe navigation & Page QA responses
  useEffect(() => {
    const handler = (ev: MessageEvent) => {
      const data = ev.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'BIDNEX_NAVIGATE' && typeof data.url === 'string') {
        onUpdateTabUrl(activeProfile?.id ?? null, data.url);
      } else if (data.type === 'BIDNEX_PAGE_QA_RESULT' && data.payload) {
        const p = data.payload;
        setPageQaSnapshot({
          url: p.url || urlInput,
          title: p.title || docData?.title || urlInput,
          linksCount: Number(p.linksCount ?? docData?.metrics.totalLinks ?? 0),
          imagesCount: Number(p.imagesCount ?? docData?.metrics.imageCount ?? 0),
          formsCount: Number(p.formsCount ?? docData?.metrics.formsCount ?? 0),
          wordCount: Number(p.wordCount ?? docData?.metrics.wordCount ?? 0),
          cookiesCount: docData?.cookiesCount ?? activeProfile?.cookiesCount ?? 0,
          scrollHeight: Number(p.scrollHeight ?? 0),
          blockedTrackers: blockedTrackersCount + (docData?.blockedTrackers ?? 0),
          checkedAt: Date.now(),
        });
        setShowPageQaDialog(true);
      } else if (data.type === 'BIDNEX_SCROLL_QA_DONE') {
        onStatusMessage(`Scroll QA completed (${data.scrollHeight ?? 0}px height)`);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [activeProfile, blockedTrackersCount, docData, onStatusMessage, onUpdateTabUrl, urlInput]);

  const handleNavigateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeUrl(urlInput);
    onUpdateTabUrl(activeProfile?.id ?? null, norm);
    void loadUrlIntoBrowser(norm, true);
  };

  const handleBack = () => {
    if (!canGoBack) return;
    const nextIdx = currentHist.index - 1;
    const target = currentHist.stack[nextIdx];
    setHistoryMap((prev) => ({
      ...prev,
      [tabKey]: { ...currentHist, index: nextIdx },
    }));
    void loadUrlIntoBrowser(target, false);
  };

  const handleForward = () => {
    if (!canGoForward) return;
    const nextIdx = currentHist.index + 1;
    const target = currentHist.stack[nextIdx];
    setHistoryMap((prev) => ({
      ...prev,
      [tabKey]: { ...currentHist, index: nextIdx },
    }));
    void loadUrlIntoBrowser(target, false);
  };

  const handleTriggerPageQa = () => {
    // Ask iframe for live DOM metrics, with fallback to server-parsed metrics
    iframeRef.current?.contentWindow?.postMessage({ type: 'BIDNEX_PAGE_QA' }, '*');
    setTimeout(() => {
      setShowPageQaDialog((open) => {
        if (!open) {
          setPageQaSnapshot({
            url: docData?.finalUrl || urlInput,
            title: docData?.title || urlInput,
            linksCount: docData?.metrics.totalLinks ?? 0,
            imagesCount: docData?.metrics.imageCount ?? 0,
            formsCount: docData?.metrics.formsCount ?? 0,
            wordCount: docData?.metrics.wordCount ?? 0,
            cookiesCount: docData?.cookiesCount ?? activeProfile?.cookiesCount ?? 0,
            scrollHeight: 900,
            blockedTrackers: blockedTrackersCount,
            checkedAt: Date.now(),
          });
          return true;
        }
        return open;
      });
    }, 250);
  };

  const handleRunScrollQa = () => {
    iframeRef.current?.contentWindow?.postMessage({ type: 'BIDNEX_SCROLL_QA' }, '*');
    setShowPageQaDialog(false);
    onStatusMessage('Running smooth Scroll QA test...');
  };

  const proxyStatusText = docData?.proxyStatus ?? 'Direct Connection (No Proxy)';
  const proxyActive = Boolean(docData?.proxyActive);

  return (
    <div className="flex h-[calc(100dvh-66px)] flex-col bg-[#040906]">
      {/* 1. Multi-Profile Tab Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#14281B] bg-[#08110B] px-2.5 py-2">
        {openTabs.length === 0 ? (
          <div className="flex items-center gap-2 rounded-[10px] border border-[#15F559]/55 bg-[#0D2E18] px-3 py-1.5 text-xs font-semibold text-[#15F559]">
            <span>Direct Browser</span>
          </div>
        ) : (
          openTabs.map((tabProfile) => {
            const isActive = tabProfile.id === activeProfile?.id;
            return (
              <div
                key={tabProfile.id}
                className={`flex shrink-0 items-center gap-1.5 rounded-[10px] border px-2.5 py-1.5 text-xs transition-colors ${
                  isActive
                    ? 'border-[#15F559] bg-[#0D2E18] text-[#F0FDF4]'
                    : 'border-[#1C3C26] bg-[#0C1810] text-[#9BB8A5] hover:border-[#19C951]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectTab(tabProfile.id)}
                  className="flex items-center gap-1.5 font-medium"
                >
                  <span>{tabProfile.flagEmoji}</span>
                  <span className="max-w-[110px] truncate">{tabProfile.name}</span>
                </button>
                {openTabs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onCloseTab(tabProfile.id)}
                    aria-label={`Close ${tabProfile.name} tab`}
                    className="rounded p-0.5 text-[#9BB8A5] hover:bg-[#1C3C26] hover:text-[#F0FDF4]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })
        )}

        <button
          type="button"
          onClick={() => setShowTabPickerDialog(true)}
          aria-label="Open another profile tab"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[#1C3C26] bg-[#0C1810] text-[#15F559] hover:border-[#15F559]"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* 2. Navigation Bar */}
      <div className="flex items-center gap-1 border-b border-[#14281B] bg-[#08110B] px-2 py-1.5">
        <button
          type="button"
          onClick={handleBack}
          disabled={!canGoBack}
          aria-label="Navigate back"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#F0FDF4] hover:bg-[#102216] disabled:text-[#6B8574]"
        >
          <ArrowLeft className="h-[18px] w-[18px]" />
        </button>
        <button
          type="button"
          onClick={handleForward}
          disabled={!canGoForward}
          aria-label="Navigate forward"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#F0FDF4] hover:bg-[#102216] disabled:text-[#6B8574]"
        >
          <ArrowRight className="h-[18px] w-[18px]" />
        </button>
        <button
          type="button"
          onClick={() => void loadUrlIntoBrowser(urlInput, false)}
          aria-label="Reload page"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#F0FDF4] hover:bg-[#102216]"
        >
          <RefreshCw className={`h-[17px] w-[17px] ${loading ? 'animate-spin text-[#15F559]' : ''}`} />
        </button>

        <form onSubmit={handleNavigateSubmit} className="min-w-0 flex-1">
          <div className="flex h-10 items-center gap-1.5 rounded-[10px] border border-[#1C3C26] bg-[#0A160E] px-2.5 focus-within:border-[#15F559]">
            <Lock className="h-3.5 w-3.5 shrink-0 text-[#15F559]" />
            <input
              type="text"
              aria-label="Browser URL"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="font-mono-code min-w-0 flex-1 bg-transparent text-xs text-[#F0FDF4] outline-none"
            />
          </div>
        </form>

        <button
          type="button"
          onClick={() => setShowTabPickerDialog(true)}
          aria-label="Open tab manager"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#15F559] hover:bg-[#0D2E18]"
        >
          <LayoutGrid className="h-[19px] w-[19px]" />
        </button>
      </div>

      {/* 3. Active Profile + Proxy Telemetry Strip with PAGE QA Pill */}
      <div className="flex items-center justify-between gap-2 bg-[#061009] px-2.5 py-1.5">
        <p
          className={`font-mono-code min-w-0 flex-1 truncate text-[10px] ${
            proxyActive ? 'text-[#15F559]' : 'text-[#9BB8A5]'
          }`}
        >
          {activeProfile
            ? `${activeProfile.flagEmoji} ${activeProfile.name} | ${
                activeProfile.proxyRaw
                  ? `${activeProfile.proxyProtocol}://${activeProfile.proxyRaw}`
                  : activeVpn
                  ? `VPN:${activeVpn.host}:${activeVpn.port}`
                  : 'Direct'
              } | IP: ${activeProfile.lastIp}`
            : `Direct Profile | IP: ${telemetry.internetOk ? 'Online' : 'Offline'}`}
        </p>

        <button
          type="button"
          onClick={handleTriggerPageQa}
          className="font-mono-code inline-flex shrink-0 items-center gap-1 rounded-full border border-[#15F559]/75 bg-[#0D2E18] px-2.5 py-1 text-[10px] font-bold text-[#15F559] transition-colors hover:bg-[#15F559]/20"
        >
          <Shield className="h-3 w-3" />
          <span>PAGE QA</span>
        </button>
      </div>

      {/* Error banner if any */}
      {docData?.error && (
        <div className="bg-[#2B0F15] px-3 py-1.5 font-mono-code text-[10px] text-[#FF4D5E]">
          {docData.error}
        </div>
      )}

      {/* Progress bar */}
      {loading && (
        <div className="h-[2.5px] w-full overflow-hidden bg-transparent">
          <div className="h-full w-1/2 animate-pulse bg-[#15F559]" />
        </div>
      )}

      {/* 4. Sandboxed Proxied Browser Viewport */}
      <div className="relative mx-2 my-1.5 flex-1 overflow-hidden rounded-[14px] border border-[#1C3C26] bg-white">
        <iframe
          ref={iframeRef}
          title="Bidnex Isolated Browser Viewport"
          sandbox="allow-scripts allow-forms"
          srcDoc={docData?.html ?? ''}
          className="h-full w-full border-0 bg-white"
        />
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040906]/75 backdrop-blur-[1px]">
            <Loader2 className="h-7 w-7 animate-spin text-[#15F559]" />
            <p className="mt-2.5 text-xs font-medium text-[#15F559]">
              Binding profile proxy &amp; cookie vault...
            </p>
          </div>
        )}
      </div>

      {/* 5. Bottom Proxy Connected Status Strip + Check IP */}
      <div className="flex items-center gap-1.5 bg-[#07160C] px-2.5 py-1.5">
        <Link2 className={`h-4 w-4 shrink-0 ${proxyActive ? 'text-[#15F559]' : 'text-[#1AD6FF]'}`} />
        <p
          className={`font-mono-code min-w-0 flex-1 truncate text-[10px] ${
            proxyActive ? 'text-[#15F559]' : 'text-[#9BB8A5]'
          }`}
        >
          {proxyStatusText}
        </p>

        <button
          type="button"
          onClick={() => {
            const ipUrl = 'https://api.ipify.org?format=json';
            onUpdateTabUrl(activeProfile?.id ?? null, ipUrl);
            void loadUrlIntoBrowser(ipUrl, true);
          }}
          className="font-mono-code shrink-0 rounded-full border border-[#1C3C26] bg-[#0C1810] px-2.5 py-1 text-[9.5px] font-bold text-[#1AD6FF] hover:border-[#1AD6FF]"
        >
          Check IP
        </button>

        <StatusPill
          text={
            loading
              ? 'BINDING'
              : proxyActive
              ? 'PROXY ON'
              : telemetry.internetOk
              ? 'DIRECT'
              : 'OFFLINE'
          }
          tone={
            loading
              ? 'amber'
              : proxyActive
              ? 'green'
              : telemetry.internetOk
              ? 'cyan'
              : 'red'
          }
        />
      </div>

      {/* Page QA & Scroll Inspector Dialog */}
      {showPageQaDialog && pageQaSnapshot && (
        <ModalShell
          title="Page QA & Scroll Inspector"
          onClose={() => setShowPageQaDialog(false)}
          footer={
            <NeonPrimaryButton onClick={() => setShowPageQaDialog(false)}>
              Done
            </NeonPrimaryButton>
          }
        >
          <div className="space-y-2 text-xs">
            <p className="font-display text-sm font-bold text-[#15F559]">
              {pageQaSnapshot.title || pageQaSnapshot.url}
            </p>
            <p className="font-mono-code break-all text-[10.5px] text-[#9BB8A5]">
              {pageQaSnapshot.url}
            </p>
            <div className="mt-2 space-y-1 rounded-xl border border-[#1C3C26] bg-[#0C1810] p-3">
              <p className="text-[#15F559]">Proxy route: {proxyStatusText}</p>
              <p className="text-[#F0FDF4]">Words parsed: {pageQaSnapshot.wordCount}</p>
              <p className="text-[#F0FDF4]">Links detected: {pageQaSnapshot.linksCount}</p>
              <p className="text-[#F0FDF4]">Images detected: {pageQaSnapshot.imagesCount}</p>
              <p className="text-[#F0FDF4]">Forms detected: {pageQaSnapshot.formsCount}</p>
              <p className="text-[#F0FDF4]">Cookies in profile vault: {pageQaSnapshot.cookiesCount}</p>
              <p className="text-[#1AD6FF]">Trackers blocked: {pageQaSnapshot.blockedTrackers}</p>
              <p className="text-[#9BB8A5]">Scroll height: {pageQaSnapshot.scrollHeight}px</p>
            </div>
            <NeonOutlinedButton
              variant="emerald"
              icon={<ArrowUpDown className="h-4 w-4" />}
              onClick={handleRunScrollQa}
              className="mt-2 w-full"
            >
              Run Scroll QA Test
            </NeonOutlinedButton>
          </div>
        </ModalShell>
      )}

      {/* Tab Picker Dialog */}
      {showTabPickerDialog && (
        <ModalShell
          title="Open Profile Tab"
          onClose={() => setShowTabPickerDialog(false)}
          footer={
            <NeonPrimaryButton onClick={() => setShowTabPickerDialog(false)}>
              Close
            </NeonPrimaryButton>
          }
        >
          {profiles.length === 0 ? (
            <div className="space-y-3">
              <p className="text-xs text-[#9BB8A5]">No profiles created yet.</p>
              <NeonPrimaryButton
                onClick={() => {
                  onCreateQuickProfile();
                  setShowTabPickerDialog(false);
                }}
                className="w-full"
              >
                Create First Profile
              </NeonPrimaryButton>
            </div>
          ) : (
            <div className="space-y-2">
              {profiles.slice(0, 15).map((p) => (
                <NeonOutlinedButton
                  key={p.id}
                  onClick={() => {
                    onOpenProfileTab(p);
                    setShowTabPickerDialog(false);
                  }}
                  className="w-full justify-start"
                >
                  {p.flagEmoji} {p.name} •{' '}
                  {p.proxyRaw ? `${p.proxyProtocol}://${p.proxyRaw}` : 'Direct'}
                </NeonOutlinedButton>
              ))}
            </div>
          )}
        </ModalShell>
      )}
    </div>
  );
}
