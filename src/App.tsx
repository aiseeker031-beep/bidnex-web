import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  normalizeUrl,
  type AutomationModeId,
  type BidnexTab,
  type BrowserProfile,
  type CountryPreset,
  type DevicePreset,
  type FingerprintCheckResult,
  type LiveProfileCardStatus,
  type PhoneTelemetry,
  type ProxyCheckResult,
  type PublicProxyItem,
  type QaReport,
  type VpnServer,
} from './shared/catalog';
import { bidnexApi } from './api/bidnexApi';
import {
  BidnexBottomNavBar,
  BidnexTopBar,
  TAB_CONFIG,
} from './components/BidnexComponents';
import { MaxPlanDialog, QaReportsDialog } from './components/BidnexDialogs';
import { HomeScreen } from './screens/HomeScreen';
import { ProfilesScreen } from './screens/ProfilesScreen';
import { BrowserScreen } from './screens/BrowserScreen';
import { AutomationScreen } from './screens/AutomationScreen';
import { AutoEngineScreen } from './screens/AutoEngineScreen';
import { VpnScreen } from './screens/VpnScreen';
import { PrivacyScreen } from './screens/PrivacyScreen';

const DEFAULT_TELEMETRY: PhoneTelemetry = {
  ramSummary: 'RAM --/-- GB (--%)',
  ramUsedPercent: 0,
  cpuStatusText: 'CPU --%',
  cpuCores: 1,
  internetOk: true,
  networkType: 'Network',
  deviceModel: 'Bidnex Host',
  androidRelease: 'Web Runtime',
};

export default function App() {
  const [currentTab, setCurrentTab] = useState<BidnexTab>('home');
  const [showAutoEngine, setShowAutoEngine] = useState(false);
  const [showReportsDialog, setShowReportsDialog] = useState(false);
  const [showMaxPlanDialog, setShowMaxPlanDialog] = useState(false);

  // Persisted entities from SQLite backend
  const [profiles, setProfiles] = useState<BrowserProfile[]>([]);
  const [reports, setReports] = useState<QaReport[]>([]);
  const [vpnServers, setVpnServers] = useState<VpnServer[]>([]);
  const [telemetry, setTelemetry] = useState<PhoneTelemetry>(DEFAULT_TELEMETRY);

  // Automation & QA Cycle state
  const [globalTargetUrl, setGlobalTargetUrl] = useState('https://example.com');
  const [selectedMode, setSelectedMode] = useState<AutomationModeId>('QUICK_CHECK');
  const [concurrentChecks, setConcurrentChecks] = useState(5);
  const [pageTimeoutSec, setPageTimeoutSec] = useState(20);
  const [failRetry, setFailRetry] = useState(1);
  const [scheduleIntervalMin, setScheduleIntervalMin] = useState(15);
  const [qaRounds, setQaRounds] = useState(2);
  const [qaRoundIntervalMin, setQaRoundIntervalMin] = useState(0);
  const [qaRunning, setQaRunning] = useState(false);
  const [qaPaused, setQaPaused] = useState(false);
  const [qaCurrentRound, setQaCurrentRound] = useState(0);
  const [qaActiveProfileLabel, setQaActiveProfileLabel] = useState('');
  const [qaProgress, setQaProgress] = useState(0);
  const [qaLatestReport, setQaLatestReport] = useState<QaReport | null>(null);
  const [qaPreviewHtml, setQaPreviewHtml] = useState<string | null>(null);

  // Auto Engine state
  const [autoEngineConcurrency, setAutoEngineConcurrency] = useState(2);
  const [autoEngineRunning, setAutoEngineRunning] = useState(false);
  const [autoEnginePaused, setAutoEnginePaused] = useState(false);
  const [autoEngineProgress, setAutoEngineProgress] = useState(0);
  const [liveProfileCards, setLiveProfileCards] = useState<LiveProfileCardStatus[]>([]);

  // Multi-Tab Browser state
  const [openTabProfileIds, setOpenTabProfileIds] = useState<number[]>([]);
  const [activeTabProfileId, setActiveTabProfileId] = useState<number | null>(null);
  const [tabUrls, setTabUrls] = useState<Record<number, string>>({});
  const [blockedTrackersCount, setBlockedTrackersCount] = useState(0);

  // VPN Public Proxies state
  const [publicProxies, setPublicProxies] = useState<PublicProxyItem[]>([]);
  const [isLoadingPublicProxies, setIsLoadingPublicProxies] = useState(false);
  const [publicProxyError, setPublicProxyError] = useState<string | null>(null);

  // Privacy & Fingerprint state
  const [selectedPrivacyProfileId, setSelectedPrivacyProfileId] = useState<number | null>(null);
  const [webRtcProtection, setWebRtcProtection] = useState(true);
  const [trackerProtection, setTrackerProtection] = useState(true);
  const [canvasNoiseMode, setCanvasNoiseMode] = useState(true);
  const [adsCountMode, setAdsCountMode] = useState(true);
  const [isTestingFingerprint, setIsTestingFingerprint] = useState(false);
  const [fingerprintResult, setFingerprintResult] = useState<FingerprintCheckResult | null>(null);

  // Inline Proxy Test & Status Snackbar
  const [inlineProxyTestResult, setInlineProxyTestResult] = useState<ProxyCheckResult | null>(null);
  const [isTestingInlineProxy, setIsTestingInlineProxy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Refs for cancellation & pause loops
  const qaCancelRef = useRef(false);
  const qaPausedRef = useRef(false);
  const engineCancelRef = useRef(false);
  const enginePausedRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setStatusMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setStatusMessage(null), 3600);
  }, []);

  // Initial load from SQLite backend
  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await bidnexApi.getBootstrap();
      setProfiles(data.profiles);
      setReports(data.reports);
      setVpnServers(data.vpnServers);
      setTelemetry(data.telemetry);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load workspace');
    }
  }, [showToast]);

  const refreshTelemetry = useCallback(async () => {
    try {
      const t = await bidnexApi.getTelemetry();
      setTelemetry(t);
    } catch {
      // ignore transient poll error
    }
  }, []);

  useEffect(() => {
    void refreshBootstrap();
    const id = window.setInterval(() => {
      void refreshTelemetry();
    }, 6000);
    return () => window.clearInterval(id);
  }, [refreshBootstrap, refreshTelemetry]);

  // --- Profiles Actions ---
  const handleTestProfileProxy = async (profile: BrowserProfile) => {
    setProfiles((prev) =>
      prev.map((p) => (p.id === profile.id ? { ...p, proxyStatus: 'TESTING', proxyError: '' } : p))
    );
    try {
      const { profile: updated, result } = await bidnexApi.testProfileProxy(profile.id);
      setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      if (profile.proxyHost.trim()) {
        showToast(
          result.isLive
            ? `${profile.name}: LIVE (${result.resolvedIp}, ${result.latencyMs}ms)`
            : `${profile.name}: DEAD (${result.detail})`
        );
      } else {
        showToast(`${profile.name}: Direct IP ${result.resolvedIp} (${result.latencyMs}ms)`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Proxy test failed');
    }
  };

  const handleCreateSingleProfile = async (
    name: string,
    proxyInput: string,
    proxyProtocol: string,
    country: CountryPreset,
    device: DevicePreset,
    targetUrl: string
  ) => {
    try {
      const { profile } = await bidnexApi.createProfile({
        name,
        proxyInput,
        proxyProtocol,
        countryCode: country.code,
        deviceModel: device.model,
        targetUrl,
      });
      setProfiles((prev) => [...prev, profile]);
      showToast(`Created ${profile.name}`);
      if (profile.proxyHost) {
        void handleTestProfileProxy(profile);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create profile');
    }
  };

  const handleUpdateProfileDetails = async (
    existing: BrowserProfile,
    name: string,
    proxyInput: string,
    proxyProtocol: string,
    country: CountryPreset,
    device: DevicePreset,
    targetUrl: string
  ) => {
    try {
      const { profile } = await bidnexApi.updateProfile(existing.id, {
        name: name.trim() || existing.name,
        proxyInput,
        proxyProtocol,
        countryCode: country.code,
        deviceModel: device.model,
        targetUrl,
      });
      setProfiles((prev) => prev.map((p) => (p.id === profile.id ? profile : p)));
      showToast(`Updated ${profile.name}`);
      if (profile.proxyHost) {
        void handleTestProfileProxy(profile);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleCreateMultipleProfiles = async (count: number) => {
    try {
      const res = await bidnexApi.createBatchProfiles(count, globalTargetUrl);
      setProfiles((prev) => [...prev, ...res.profiles]);
      showToast(`Generated ${res.count} isolated browser profiles`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Batch creation failed');
    }
  };

  const handleBulkPasteProxies = async (raw: string, defaultProtocol: string) => {
    try {
      const res = await bidnexApi.bulkPasteProxies(raw, defaultProtocol, globalTargetUrl);
      setProfiles(res.allProfiles);
      showToast(`Assigned ${res.profiles.length} proxies — verifying live exit IPs...`);
      res.profiles.forEach((p) => {
        void handleTestProfileProxy(p);
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No valid proxies found');
    }
  };

  const handleTestInlineProxy = async (proxyInput: string, defaultProtocol: string) => {
    setIsTestingInlineProxy(true);
    setInlineProxyTestResult(null);
    try {
      const { result } = await bidnexApi.testInlineProxy(proxyInput, defaultProtocol);
      setInlineProxyTestResult(result);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Proxy check failed');
    } finally {
      setIsTestingInlineProxy(false);
    }
  };

  const handleToggleProfileAutoEnabled = async (profile: BrowserProfile, enabled: boolean) => {
    setProfiles((prev) => prev.map((p) => (p.id === profile.id ? { ...p, autoEnabled: enabled } : p)));
    try {
      const { profile: updated } = await bidnexApi.updateProfile(profile.id, { autoEnabled: enabled });
      setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch {
      void refreshBootstrap();
    }
  };

  const handleToggleProfileBatchSelected = async (profile: BrowserProfile, selected: boolean) => {
    setProfiles((prev) =>
      prev.map((p) => (p.id === profile.id ? { ...p, isSelectedForBatch: selected } : p))
    );
    try {
      const { profile: updated } = await bidnexApi.updateProfile(profile.id, {
        isSelectedForBatch: selected,
      });
      setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch {
      void refreshBootstrap();
    }
  };

  const handleDeleteProfile = async (profile: BrowserProfile) => {
    try {
      await bidnexApi.deleteProfile(profile.id);
      setProfiles((prev) => prev.filter((p) => p.id !== profile.id));
      setOpenTabProfileIds((prev) => {
        const remaining = prev.filter((id) => id !== profile.id);
        setActiveTabProfileId((curr) => (curr === profile.id ? remaining[0] ?? null : curr));
        return remaining;
      });
      showToast(`${profile.name} deleted`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleImportProfilesJson = async (rawJson: string) => {
    try {
      const res = await bidnexApi.importProfilesJson(rawJson);
      setProfiles(res.profiles);
      showToast(`Imported ${res.count} profiles successfully`);
    } catch (err) {
      showToast(`Import failed: ${err instanceof Error ? err.message : 'invalid JSON'}`);
    }
  };

  const handleOpenTargetInAllProfiles = async (urlInput: string) => {
    try {
      const res = await bidnexApi.updateAllTargetUrls(urlInput);
      setProfiles(res.profiles);
      setGlobalTargetUrl(res.url);
      const ids = res.profiles.slice(0, 50).map((p) => p.id);
      const nextMap: Record<number, string> = {};
      ids.forEach((id) => {
        nextMap[id] = res.url;
      });
      setOpenTabProfileIds(ids);
      setActiveTabProfileId(ids[0] ?? null);
      setTabUrls(nextMap);
      setCurrentTab('browser');
      showToast(`Loaded target URL in ${ids.length} profile tabs`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to open target URL');
    }
  };

  const handleOpenProfileInBrowser = (profile: BrowserProfile) => {
    setOpenTabProfileIds((prev) => (prev.includes(profile.id) ? prev : [...prev, profile.id]));
    setActiveTabProfileId(profile.id);
    setTabUrls((prev) => ({
      ...prev,
      [profile.id]: prev[profile.id] || profile.targetUrl || globalTargetUrl,
    }));
    setCurrentTab('browser');
  };

  const handleNavigateBrowserUrl = (urlRaw: string) => {
    const norm = normalizeUrl(urlRaw);
    setGlobalTargetUrl(norm);
    if (activeTabProfileId !== null) {
      setTabUrls((prev) => ({ ...prev, [activeTabProfileId]: norm }));
    }
  };

  // --- Automation QA Cycle Runner ---
  const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

  const startQaCycle = async () => {
    if (qaRunning) return;
    qaCancelRef.current = false;
    qaPausedRef.current = false;
    setQaRunning(true);
    setQaPaused(false);
    setQaProgress(0.03);
    setQaPreviewHtml(null);

    const targetUrl = normalizeUrl(globalTargetUrl);
    const activeList = profiles.filter((p) => p.autoEnabled);
    const runProfiles: Array<BrowserProfile | null> =
      activeList.length > 0 ? activeList : [null];
    const totalRounds = selectedMode === 'SCHEDULED_MONITOR' ? qaRounds : qaRounds;
    const totalSteps = Math.max(1, totalRounds * runProfiles.length);
    let completedSteps = 0;

    for (let round = 1; round <= totalRounds; round++) {
      if (qaCancelRef.current) break;
      setQaCurrentRound(round);

      for (const profile of runProfiles) {
        if (qaCancelRef.current) break;
        while (qaPausedRef.current && !qaCancelRef.current) {
          await sleep(250);
        }
        if (qaCancelRef.current) break;

        setQaActiveProfileLabel(
          profile ? `${profile.flagEmoji} ${profile.name}` : 'Default Profile'
        );

        try {
          if (selectedMode === 'BROWSER_QA') {
            const doc = await bidnexApi.loadBrowserPage({
              url: targetUrl,
              profileId: profile?.id ?? null,
              webRtcProtection,
              trackerProtection,
              canvasNoiseMode,
            });
            setQaPreviewHtml(doc.html);
          }

          const { report } = await bidnexApi.runQaCheck({
            url: targetUrl,
            mode: selectedMode,
            profileId: profile?.id ?? null,
            timeoutSec: pageTimeoutSec,
            retries: failRetry,
          });
          setQaLatestReport(report);
          setReports((prev) => [report, ...prev].slice(0, 100));
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'QA check failed');
        }

        completedSteps++;
        setQaProgress(completedSteps / totalSteps);
        await sleep(selectedMode === 'BROWSER_QA' ? 900 : 250);
      }

      if (round < totalRounds && !qaCancelRef.current) {
        const waitMin =
          selectedMode === 'SCHEDULED_MONITOR' ? scheduleIntervalMin : qaRoundIntervalMin;
        if (waitMin > 0) {
          const waitEnd = Date.now() + waitMin * 60_000;
          while (Date.now() < waitEnd && !qaCancelRef.current) {
            await sleep(500);
          }
        }
      }
    }

    setQaRunning(false);
    setQaPaused(false);
    if (!qaCancelRef.current) {
      showToast(`QA Cycle finished (${completedSteps} checks saved to Reports)`);
    }
  };

  const stopQaCycle = () => {
    qaCancelRef.current = true;
    qaPausedRef.current = false;
    setQaRunning(false);
    setQaPaused(false);
    showToast('QA Cycle stopped');
  };

  // --- Auto Engine Master Queue Runner (Bounded Concurrency) ---
  const startAutoEngineAll = async (autoSeedIfEmpty: boolean = false) => {
    if (autoEngineRunning) return;
    engineCancelRef.current = false;
    enginePausedRef.current = false;

    let currentList = profiles;
    if (currentList.length === 0 && autoSeedIfEmpty) {
      try {
        const seeded = await bidnexApi.createBatchProfiles(3, globalTargetUrl);
        currentList = seeded.profiles;
        setProfiles(currentList);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not auto-create seed profiles');
        return;
      }
    }

    const selectedAndEnabled = currentList.filter((p) => p.autoEnabled && p.isSelectedForBatch);
    const targetList =
      selectedAndEnabled.length > 0
        ? selectedAndEnabled
        : currentList.filter((p) => p.autoEnabled);

    if (targetList.length === 0) {
      showToast('Enable and select at least one profile first');
      return;
    }

    setAutoEngineRunning(true);
    setAutoEnginePaused(false);
    setAutoEngineProgress(0.05);
    setLiveProfileCards(
      targetList.map((p) => ({
        profileId: p.id,
        profileName: p.name,
        flagEmoji: p.flagEmoji,
        state: 'QUEUED',
        detail: 'waiting in queue...',
        httpStatus: 0,
        responseTimeMs: 0,
      }))
    );

    const updateCard = (profileId: number, patch: Partial<LiveProfileCardStatus>) => {
      setLiveProfileCards((prev) =>
        prev.map((c) => (c.profileId === profileId ? { ...c, ...patch } : c))
      );
    };

    let nextIdx = 0;
    let completed = 0;
    const workerCount = Math.min(Math.max(1, autoEngineConcurrency), targetList.length);

    const worker = async () => {
      while (!engineCancelRef.current) {
        const idx = nextIdx++;
        if (idx >= targetList.length) break;
        const profile = targetList[idx];

        while (enginePausedRef.current && !engineCancelRef.current) {
          await sleep(250);
        }
        if (engineCancelRef.current) break;

        const routeLabel = profile.proxyRaw
          ? `${profile.proxyProtocol}://${profile.proxyRaw}`
          : 'direct';
        updateCard(profile.id, {
          state: 'RUNNING',
          detail: `checking via ${routeLabel}...`,
        });

        try {
          const url = normalizeUrl(profile.targetUrl || globalTargetUrl);
          const { report, routeLabel: usedRoute } = await bidnexApi.runQaCheck({
            url,
            mode: 'QUICK_CHECK',
            profileId: profile.id,
            timeoutSec: pageTimeoutSec,
            retries: failRetry,
          });
          setReports((prev) => [report, ...prev].slice(0, 100));
          if (report.passed) {
            updateCard(profile.id, {
              state: 'OK',
              detail: `OK • HTTP ${report.httpStatus} • ${report.responseTimeMs}ms • ${usedRoute}`,
              httpStatus: report.httpStatus,
              responseTimeMs: report.responseTimeMs,
            });
          } else {
            updateCard(profile.id, {
              state: 'FAIL',
              detail: report.summary,
              httpStatus: report.httpStatus,
              responseTimeMs: report.responseTimeMs,
            });
          }
        } catch (err) {
          updateCard(profile.id, {
            state: 'FAIL',
            detail: err instanceof Error ? err.message : 'Check failed',
          });
        }

        completed++;
        setAutoEngineProgress(completed / targetList.length);
      }
    };

    await Promise.all(Array.from({ length: workerCount }, () => worker()));

    setAutoEngineRunning(false);
    setAutoEnginePaused(false);
    if (!engineCancelRef.current) {
      showToast(`Auto Engine completed ${targetList.length} profiles`);
    }
  };

  const pauseAutoEngineOrQa = () => {
    if (autoEngineRunning) {
      const next = !autoEnginePaused;
      enginePausedRef.current = next;
      setAutoEnginePaused(next);
      showToast(next ? 'Auto Engine paused' : 'Auto Engine resumed');
    } else if (qaRunning) {
      const next = !qaPaused;
      qaPausedRef.current = next;
      setQaPaused(next);
      showToast(next ? 'QA Cycle paused' : 'QA Cycle resumed');
    } else {
      showToast('No active batch run to pause');
    }
  };

  const stopAllAutomation = () => {
    qaCancelRef.current = true;
    qaPausedRef.current = false;
    engineCancelRef.current = true;
    enginePausedRef.current = false;
    setQaRunning(false);
    setQaPaused(false);
    setAutoEngineRunning(false);
    setAutoEnginePaused(false);
    showToast('All active runs stopped');
  };

  // --- VPN & Public Proxy Actions ---
  const handleAddVpnServer = async (
    name: string,
    host: string,
    port: number,
    protocol: string,
    country: CountryPreset,
    notes: string
  ) => {
    try {
      const res = await bidnexApi.addVpnServer({
        name,
        host,
        port,
        protocol,
        countryCode: country.code,
        notes,
      });
      setVpnServers(res.vpnServers);
      showToast(`Added server ${res.server.name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add VPN server');
    }
  };

  const handleToggleConnectVpnServer = async (server: VpnServer) => {
    try {
      const res = await bidnexApi.toggleVpnServer(server.id);
      setVpnServers(res.vpnServers);
      showToast(res.message);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to toggle VPN server');
    }
  };

  const handleApplyVpnToAllProfiles = async (server: VpnServer) => {
    try {
      const res = await bidnexApi.applyVpnToAllProfiles(server.id);
      setProfiles(res.profiles);
      if (res.count === 0) {
        showToast('No profiles to assign yet');
      } else {
        showToast(`Applied ${server.host}:${server.port} to ${res.count} profiles`);
        res.profiles.forEach((p) => void handleTestProfileProxy(p));
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to apply server');
    }
  };

  const handleDeleteVpnServer = async (server: VpnServer) => {
    try {
      const res = await bidnexApi.deleteVpnServer(server.id);
      setVpnServers(res.vpnServers);
      showToast(`Removed ${server.name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete server');
    }
  };

  const handleFetchPublicProxies = async () => {
    setIsLoadingPublicProxies(true);
    setPublicProxyError(null);
    try {
      const { proxies } = await bidnexApi.fetchPublicProxies();
      setPublicProxies(proxies);
      if (proxies.length === 0) {
        setPublicProxyError('No public proxies returned right now');
      } else {
        showToast(`Loaded ${proxies.length} public proxies`);
      }
    } catch (err) {
      setPublicProxyError(
        err instanceof Error ? err.message : 'Could not fetch public proxy list'
      );
    } finally {
      setIsLoadingPublicProxies(false);
    }
  };

  const handleTestPublicProxy = async (item: PublicProxyItem) => {
    try {
      const { result } = await bidnexApi.testInlineProxy(
        `${item.protocol.toLowerCase()}://${item.host}:${item.port}`,
        item.protocol,
        7
      );
      setPublicProxies((prev) =>
        prev.map((p) =>
          p.host === item.host && p.port === item.port
            ? {
                ...p,
                latencyMs: result.latencyMs,
                status: result.isLive ? 'LIVE' : 'DEAD',
              }
            : p
        )
      );
    } catch {
      // ignore
    }
  };

  const handleAssignPublicProxy = async (item: PublicProxyItem) => {
    try {
      if (profiles.length === 0) {
        const { profile } = await bidnexApi.createProfile({
          name: 'Profile 1',
          proxyInput: `${item.protocol.toLowerCase()}://${item.host}:${item.port}`,
          proxyProtocol: item.protocol,
          countryCode: 'US',
          deviceModel: 'Google Pixel 8 Pro',
          targetUrl: globalTargetUrl,
        });
        setProfiles([profile]);
        showToast(`Created Profile 1 with ${item.host}:${item.port}`);
        void handleTestProfileProxy(profile);
      } else {
        const target = profiles.find((p) => !p.proxyHost.trim()) ?? profiles[0];
        const { profile } = await bidnexApi.updateProfile(target.id, {
          proxyInput: `${item.host}:${item.port}`,
          proxyProtocol: item.protocol,
        });
        setProfiles((prev) => prev.map((p) => (p.id === profile.id ? profile : p)));
        showToast(`Assigned ${item.host}:${item.port} to ${target.name}`);
        void handleTestProfileProxy(profile);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to assign proxy');
    }
  };

  // --- Privacy & Fingerprint Actions ---
  const handleRunFingerprintTest = async (profile: BrowserProfile) => {
    setIsTestingFingerprint(true);
    try {
      const { result, profile: updated } = await bidnexApi.runFingerprintTest(profile.id);
      setFingerprintResult(result);
      if (updated.id > 0) {
        setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      }
      showToast(result.note);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Fingerprint test failed');
    } finally {
      setIsTestingFingerprint(false);
    }
  };

  const handleRandomizeFingerprint = async (profile: BrowserProfile) => {
    if (profile.id <= 0) return;
    try {
      const { profile: updated } = await bidnexApi.randomizeProfile(profile.id);
      setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast(`Fingerprint randomized for ${updated.name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Randomize failed');
    }
  };

  const handleClearProfileCookies = async (profile: BrowserProfile) => {
    if (profile.id <= 0) return;
    try {
      const { profile: updated } = await bidnexApi.clearProfileCookies(profile.id);
      setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast(`Cookie vault cleared for ${updated.name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not clear cookies');
    }
  };

  const handleClearReports = async () => {
    try {
      await bidnexApi.clearReports();
      setReports([]);
      showToast('QA reports cleared');
    } catch {
      // ignore
    }
  };

  const activeTabMeta = TAB_CONFIG.find((t) => t.id === currentTab) ?? TAB_CONFIG[0];

  return (
    <div className="flex min-h-screen flex-col bg-[#040906] text-[#F0FDF4]">
      {/* Top Bar (Hidden on Multi-Tab Browser screen, matching MainActivity.kt) */}
      {showAutoEngine ? (
        <BidnexTopBar
          subtitle="BIDNEX Auto Engine"
          showBack
          onBackClick={() => setShowAutoEngine(false)}
          onQuickActionClick={() => void startAutoEngineAll(true)}
        />
      ) : currentTab !== 'browser' ? (
        <BidnexTopBar
          subtitle={activeTabMeta.subtitle}
          showMaxPlanBadge={currentTab === 'automation'}
          onMaxPlanClick={() => setShowMaxPlanDialog(true)}
          onQuickActionClick={() => setShowAutoEngine(true)}
        />
      ) : null}

      {/* Main Content Container (centered max-w-760px matching widthIn(max = 760.dp)) */}
      <main className="mx-auto w-full max-w-[760px] flex-1">
        {showAutoEngine ? (
          <AutoEngineScreen
            profiles={profiles}
            concurrency={autoEngineConcurrency}
            running={autoEngineRunning}
            paused={autoEnginePaused}
            progress={autoEngineProgress}
            liveCards={liveProfileCards}
            onToggleEnabled={handleToggleProfileAutoEnabled}
            onToggleSelected={handleToggleProfileBatchSelected}
            onSetConcurrency={setAutoEngineConcurrency}
            onStartAll={() => void startAutoEngineAll(false)}
            onPause={pauseAutoEngineOrQa}
            onStop={stopAllAutomation}
            onCreateProfilesQuick={() => void handleCreateMultipleProfiles(6)}
          />
        ) : currentTab === 'home' ? (
          <HomeScreen
            telemetry={telemetry}
            profiles={profiles}
            reports={reports}
            openTabsCount={openTabProfileIds.length}
            qaRunning={qaRunning}
            qaPaused={qaPaused}
            autoEngineRunning={autoEngineRunning}
            autoEnginePaused={autoEnginePaused}
            onRefreshTelemetry={() => void refreshTelemetry()}
            onStartAll={() => {
              setShowAutoEngine(true);
              void startAutoEngineAll(true);
            }}
            onPauseLoad={pauseAutoEngineOrQa}
            onStopAll={stopAllAutomation}
            onOpenVpn={() => setCurrentTab('vpn')}
            onOpenAutoEngine={() => setShowAutoEngine(true)}
            onOpenAutomation={() => setCurrentTab('automation')}
            onOpenProfiles={() => setCurrentTab('profiles')}
            onOpenMaxPlanDialog={() => setShowMaxPlanDialog(true)}
            onOpenReportsDialog={() => setShowReportsDialog(true)}
          />
        ) : currentTab === 'profiles' ? (
          <ProfilesScreen
            profiles={profiles}
            globalTargetUrl={globalTargetUrl}
            inlineProxyResult={inlineProxyTestResult}
            isTestingInlineProxy={isTestingInlineProxy}
            onCreateSingle={handleCreateSingleProfile}
            onUpdateProfile={handleUpdateProfileDetails}
            onCreateMultiple={handleCreateMultipleProfiles}
            onBulkPasteProxies={handleBulkPasteProxies}
            onTestInlineProxy={handleTestInlineProxy}
            onClearInlineProxyTest={() => {
              setInlineProxyTestResult(null);
              setIsTestingInlineProxy(false);
            }}
            onExportJson={bidnexApi.exportProfilesJson}
            onImportJson={handleImportProfilesJson}
            onOpenReports={() => setShowReportsDialog(true)}
            onOpenTargetInAll={handleOpenTargetInAllProfiles}
            onToggleAutoEnabled={handleToggleProfileAutoEnabled}
            onTestProfileProxy={handleTestProfileProxy}
            onInspectFingerprint={(profile) => {
              setSelectedPrivacyProfileId(profile.id);
              setFingerprintResult(null);
              setCurrentTab('privacy');
            }}
            onLaunchInBrowser={handleOpenProfileInBrowser}
            onDeleteProfile={handleDeleteProfile}
          />
        ) : currentTab === 'browser' ? (
          <BrowserScreen
            profiles={profiles}
            vpnServers={vpnServers}
            telemetry={telemetry}
            openTabProfileIds={openTabProfileIds}
            activeTabProfileId={activeTabProfileId}
            tabUrls={tabUrls}
            globalTargetUrl={globalTargetUrl}
            webRtcProtection={webRtcProtection}
            trackerProtection={trackerProtection}
            canvasNoiseMode={canvasNoiseMode}
            blockedTrackersCount={blockedTrackersCount}
            onSelectTab={(id) => setActiveTabProfileId(id)}
            onCloseTab={(id) => {
              setOpenTabProfileIds((prev) => {
                const next = prev.filter((t) => t !== id);
                setActiveTabProfileId((curr) => (curr === id ? next[0] ?? null : curr));
                return next;
              });
            }}
            onOpenProfileTab={handleOpenProfileInBrowser}
            onCreateQuickProfile={() => void handleCreateMultipleProfiles(1)}
            onUpdateTabUrl={(profileId, url) => {
              setGlobalTargetUrl(url);
              if (profileId !== null) {
                setTabUrls((prev) => ({ ...prev, [profileId]: url }));
              }
            }}
            onCookiesUpdated={(profileId, cookiesCount) => {
              setProfiles((prev) =>
                prev.map((p) => (p.id === profileId ? { ...p, cookiesCount } : p))
              );
            }}
            onTrackersBlocked={(delta) => setBlockedTrackersCount((c) => c + delta)}
            onStatusMessage={showToast}
          />
        ) : currentTab === 'automation' ? (
          <AutomationScreen
            globalTargetUrl={globalTargetUrl}
            selectedMode={selectedMode}
            concurrentChecks={concurrentChecks}
            pageTimeoutSec={pageTimeoutSec}
            failRetry={failRetry}
            scheduleIntervalMin={scheduleIntervalMin}
            qaRounds={qaRounds}
            qaRoundIntervalMin={qaRoundIntervalMin}
            qaRunning={qaRunning}
            qaCurrentRound={qaCurrentRound}
            qaActiveProfileLabel={qaActiveProfileLabel}
            qaProgress={qaProgress}
            qaLatestReport={qaLatestReport}
            qaPreviewHtml={qaPreviewHtml}
            onUpdateTargetUrl={setGlobalTargetUrl}
            onSelectMode={setSelectedMode}
            onSetConcurrent={setConcurrentChecks}
            onSetTimeout={setPageTimeoutSec}
            onSetRetry={setFailRetry}
            onSetScheduleInterval={setScheduleIntervalMin}
            onSetRounds={setQaRounds}
            onSetRoundInterval={setQaRoundIntervalMin}
            onStartQaCycle={() => void startQaCycle()}
            onStopQaCycle={stopQaCycle}
            onOpenAutoEngine={() => setShowAutoEngine(true)}
          />
        ) : currentTab === 'vpn' ? (
          <VpnScreen
            vpnServers={vpnServers}
            publicProxies={publicProxies}
            isLoadingPublicProxies={isLoadingPublicProxies}
            publicProxyError={publicProxyError}
            onAddServer={handleAddVpnServer}
            onToggleConnectServer={handleToggleConnectVpnServer}
            onApplyServerToAllProfiles={handleApplyVpnToAllProfiles}
            onDeleteServer={handleDeleteVpnServer}
            onOpenOfficialUrl={(url) => {
              handleNavigateBrowserUrl(url);
              setCurrentTab('browser');
            }}
            onRefreshPublicProxies={() => void handleFetchPublicProxies()}
            onTestPublicProxy={handleTestPublicProxy}
            onApplyPublicProxy={handleAssignPublicProxy}
          />
        ) : (
          <PrivacyScreen
            profiles={profiles}
            selectedPrivacyProfileId={selectedPrivacyProfileId}
            webRtcProtection={webRtcProtection}
            trackerProtection={trackerProtection}
            canvasNoiseMode={canvasNoiseMode}
            adsCountMode={adsCountMode}
            isTestingFingerprint={isTestingFingerprint}
            fingerprintResult={fingerprintResult}
            onSelectProfile={(id) => {
              setSelectedPrivacyProfileId(id);
              setFingerprintResult(null);
            }}
            onSetWebRtc={setWebRtcProtection}
            onSetTracker={setTrackerProtection}
            onSetCanvasNoise={setCanvasNoiseMode}
            onSetAdsCount={setAdsCountMode}
            onRunFingerprintTest={handleRunFingerprintTest}
            onRandomizeFingerprint={handleRandomizeFingerprint}
            onClearCookies={handleClearProfileCookies}
          />
        )}
      </main>

      {/* Bottom Nav Bar (hidden when Auto Engine overlay is open) */}
      {!showAutoEngine && (
        <BidnexBottomNavBar
          currentTab={currentTab}
          onSelectTab={(tab) => {
            setShowAutoEngine(false);
            setCurrentTab(tab);
          }}
        />
      )}

      {/* Snackbar Toast */}
      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[78px] left-1/2 z-40 w-[calc(100%-28px)] max-w-[520px] -translate-x-1/2 rounded-xl border border-[#15F559]/55 bg-[#102216] px-4 py-2.5 text-center text-xs font-medium text-[#F0FDF4] shadow-xl shadow-black/70"
        >
          {statusMessage}
        </div>
      )}

      {/* Global Dialogs */}
      {showReportsDialog && (
        <QaReportsDialog
          reports={reports}
          onClearReports={() => void handleClearReports()}
          onDismiss={() => setShowReportsDialog(false)}
        />
      )}
      {showMaxPlanDialog && <MaxPlanDialog onDismiss={() => setShowMaxPlanDialog(false)} />}
    </div>
  );
}
