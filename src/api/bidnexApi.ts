import type {
  AutomationModeId,
  BrowserProfile,
  FingerprintCheckResult,
  PhoneTelemetry,
  ProxyCheckResult,
  PublicProxyItem,
  QaReport,
  VpnServer,
} from '../shared/catalog';

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `HTTP ${res.status}`);
  }
  return data as T;
}

export interface BootstrapResponse {
  profiles: BrowserProfile[];
  reports: QaReport[];
  vpnServers: VpnServer[];
  telemetry: PhoneTelemetry;
}

export interface BrowserLoadResponse {
  html: string;
  finalUrl: string;
  statusCode: number;
  elapsedMs: number;
  blockedTrackers: number;
  cookiesCount: number;
  title: string;
  metrics: {
    title: string;
    wordCount: number;
    imageCount: number;
    formsCount: number;
    inputsCount: number;
    totalLinks: number;
  };
  proxyActive: boolean;
  proxyStatus: string;
  error: string | null;
}

export const bidnexApi = {
  getBootstrap: () => apiFetch<BootstrapResponse>('/api/bootstrap'),
  getTelemetry: () => apiFetch<PhoneTelemetry>('/api/telemetry'),

  createProfile: (payload: {
    name: string;
    proxyInput: string;
    proxyProtocol: string;
    countryCode: string;
    deviceModel: string;
    targetUrl: string;
  }) =>
    apiFetch<{ profile: BrowserProfile }>('/api/profiles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createBatchProfiles: (count: number, targetUrl: string) =>
    apiFetch<{ profiles: BrowserProfile[]; count: number }>('/api/profiles/batch', {
      method: 'POST',
      body: JSON.stringify({ count, targetUrl }),
    }),

  updateProfile: (
    id: number,
    patch: Partial<{
      name: string;
      proxyInput: string;
      proxyProtocol: string;
      countryCode: string;
      deviceModel: string;
      targetUrl: string;
      autoEnabled: boolean;
      isSelectedForBatch: boolean;
    }>
  ) =>
    apiFetch<{ profile: BrowserProfile }>(`/api/profiles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),

  deleteProfile: (id: number) =>
    apiFetch<{ ok: boolean }>(`/api/profiles/${id}`, { method: 'DELETE' }),

  bulkPasteProxies: (rawText: string, defaultProtocol: string, targetUrl: string) =>
    apiFetch<{ profiles: BrowserProfile[]; allProfiles: BrowserProfile[] }>(
      '/api/profiles/bulk-proxies',
      {
        method: 'POST',
        body: JSON.stringify({ rawText, defaultProtocol, targetUrl }),
      }
    ),

  updateAllTargetUrls: (url: string) =>
    apiFetch<{ url: string; profiles: BrowserProfile[] }>('/api/profiles/target-url', {
      method: 'POST',
      body: JSON.stringify({ url }),
    }),

  exportProfilesJson: async (): Promise<string> => {
    const data = await apiFetch<unknown>('/api/profiles/export');
    return JSON.stringify(data, null, 2);
  },

  importProfilesJson: (rawJson: string) =>
    apiFetch<{ count: number; profiles: BrowserProfile[] }>('/api/profiles/import', {
      method: 'POST',
      body: JSON.stringify({ rawJson }),
    }),

  randomizeProfile: (id: number) =>
    apiFetch<{ profile: BrowserProfile }>(`/api/profiles/${id}/randomize`, {
      method: 'POST',
    }),

  clearProfileCookies: (id: number) =>
    apiFetch<{ profile: BrowserProfile }>(`/api/profiles/${id}/clear-cookies`, {
      method: 'POST',
    }),

  testProfileProxy: (id: number) =>
    apiFetch<{ profile: BrowserProfile; result: ProxyCheckResult }>(
      `/api/profiles/${id}/test-proxy`,
      { method: 'POST' }
    ),

  testInlineProxy: (proxyInput: string, defaultProtocol: string, timeoutSec: number = 10) =>
    apiFetch<{ result: ProxyCheckResult }>('/api/network/test-proxy', {
      method: 'POST',
      body: JSON.stringify({ proxyInput, defaultProtocol, timeoutSec }),
    }),

  fetchPublicProxies: () =>
    apiFetch<{ proxies: PublicProxyItem[] }>('/api/network/public-proxies'),

  runFingerprintTest: (profileId: number) =>
    apiFetch<{ result: FingerprintCheckResult; profile: BrowserProfile }>(
      '/api/network/fingerprint-test',
      {
        method: 'POST',
        body: JSON.stringify({ profileId }),
      }
    ),

  runQaCheck: (payload: {
    url: string;
    mode: AutomationModeId;
    profileId: number | null;
    timeoutSec: number;
    retries: number;
  }) =>
    apiFetch<{ report: QaReport; routeLabel: string }>('/api/qa/run', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  clearReports: () => apiFetch<{ ok: boolean }>('/api/reports', { method: 'DELETE' }),

  loadBrowserPage: (payload: {
    url: string;
    profileId: number | null;
    webRtcProtection: boolean;
    trackerProtection: boolean;
    canvasNoiseMode: boolean;
  }) =>
    apiFetch<BrowserLoadResponse>('/api/browser/load', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  addVpnServer: (payload: {
    name: string;
    host: string;
    port: number;
    protocol: string;
    countryCode: string;
    notes: string;
  }) =>
    apiFetch<{ server: VpnServer; vpnServers: VpnServer[] }>('/api/vpn', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  toggleVpnServer: (id: number) =>
    apiFetch<{
      connected: boolean;
      message: string;
      vpnServers: VpnServer[];
    }>(`/api/vpn/${id}/toggle`, { method: 'POST' }),

  applyVpnToAllProfiles: (id: number) =>
    apiFetch<{ count: number; profiles: BrowserProfile[] }>(`/api/vpn/${id}/apply-all`, {
      method: 'POST',
    }),

  deleteVpnServer: (id: number) =>
    apiFetch<{ ok: boolean; vpnServers: VpnServer[] }>(`/api/vpn/${id}`, {
      method: 'DELETE',
    }),
};
