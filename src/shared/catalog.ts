export type ProxyStatus = 'DIRECT' | 'LIVE' | 'DEAD' | 'TESTING';

export type ProxyProtocol = 'HTTP' | 'HTTPS' | 'SOCKS5';

export type BidnexTab = 'home' | 'profiles' | 'browser' | 'automation' | 'vpn' | 'privacy';

export type AutomationModeId =
  | 'QUICK_CHECK'
  | 'DEEP_READER'
  | 'BROWSER_QA'
  | 'LINK_CHECKER'
  | 'FORM_TESTER'
  | 'WORKFLOW'
  | 'SCHEDULED_MONITOR';

export interface AutomationModeMeta {
  id: AutomationModeId;
  title: string;
  subtitle: string;
  badge: string;
}

export interface BrowserProfile {
  id: number;
  name: string;
  countryCode: string;
  countryName: string;
  flagEmoji: string;
  deviceModel: string;
  androidVersion: string;
  ramGb: number;
  screenResolution: string;
  macDisplayId: string;
  userAgent: string;
  language: string;
  timezone: string;
  canvasSeed: string;
  proxyRaw: string;
  proxyProtocol: string;
  proxyHost: string;
  proxyPort: number;
  proxyUser: string;
  proxyPass: string;
  proxyStatus: ProxyStatus;
  proxyError: string;
  lastIp: string;
  lastLatencyMs: number;
  cookiesCount: number;
  autoEnabled: boolean;
  isSelectedForBatch: boolean;
  targetUrl: string;
  createdAt: number;
}

export interface QaReport {
  id: number;
  modeName: string;
  targetUrl: string;
  profileName: string;
  httpStatus: number;
  responseTimeMs: number;
  pageTitle: string;
  wordCount: number;
  imageCount: number;
  totalLinks: number;
  brokenLinks: number;
  formsCount: number;
  inputsCount: number;
  sslValid: boolean;
  dnsResolvedIp: string;
  summary: string;
  passed: boolean;
  timestamp: number;
}

export interface VpnServer {
  id: number;
  name: string;
  host: string;
  port: number;
  protocol: string;
  countryCode: string;
  flagEmoji: string;
  latencyMs: number;
  isConnected: boolean;
  notes: string;
  createdAt: number;
}

export interface DevicePreset {
  model: string;
  androidVersion: string;
  buildCode: string;
  ramGb: number;
  screen: string;
  chromeVersion: string;
}

export interface CountryPreset {
  code: string;
  name: string;
  flag: string;
  language: string;
  timezone: string;
}

export interface PublicProxyItem {
  host: string;
  port: number;
  protocol: string;
  country: string;
  latencyMs: number;
  status: 'LIVE' | 'DEAD' | 'UNCHECKED';
}

export interface VpnDirectoryProvider {
  name: string;
  description: string;
  officialUrl: string;
  badgeColorHex: string;
}

export interface ProxyCheckResult {
  isLive: boolean;
  resolvedIp: string;
  latencyMs: number;
  detail: string;
}

export interface FingerprintCheckResult {
  publicIp: string;
  proxyRoute: string;
  echoedUserAgent: string;
  echoedLanguage: string;
  latencyMs: number;
  success: boolean;
  note: string;
}

export interface PhoneTelemetry {
  ramSummary: string;
  ramUsedPercent: number;
  cpuStatusText: string;
  cpuCores: number;
  internetOk: boolean;
  networkType: string;
  deviceModel: string;
  androidRelease: string;
}

export interface LiveProfileCardStatus {
  profileId: number;
  profileName: string;
  flagEmoji: string;
  state: 'QUEUED' | 'RUNNING' | 'OK' | 'FAIL';
  detail: string;
  httpStatus: number;
  responseTimeMs: number;
}

export interface PageQaSnapshot {
  url: string;
  title: string;
  linksCount: number;
  imagesCount: number;
  formsCount: number;
  wordCount: number;
  cookiesCount: number;
  scrollHeight: number;
  blockedTrackers: number;
  checkedAt: number;
}

export interface ParsedProxy {
  raw: string;
  protocol: ProxyProtocol;
  host: string;
  port: number;
  user: string;
  pass: string;
}

export const AUTOMATION_MODES: AutomationModeMeta[] = [
  {
    id: 'QUICK_CHECK',
    title: 'Quick Check — status + response time',
    subtitle: 'URL ko fast check karo, status aur response time ke saath.',
    badge: 'FAST',
  },
  {
    id: 'DEEP_READER',
    title: 'Deep Reader — content, title, images analysis',
    subtitle: 'Page ka content, title, images aur structure analyze karo.',
    badge: 'READ',
  },
  {
    id: 'BROWSER_QA',
    title: 'Browser QA — WebView me kholo, scroll/back/forward test',
    subtitle: 'Real browser jaisa test — scroll, back, forward, load check.',
    badge: 'QA',
  },
  {
    id: 'LINK_CHECKER',
    title: 'Link Checker — broken links dhundho',
    subtitle: 'Page ke saare links check karo, broken links report ke saath.',
    badge: 'LINK',
  },
  {
    id: 'FORM_TESTER',
    title: 'Form Tester — forms/fields/validation check',
    subtitle: 'Forms, input fields aur validation ka test karo.',
    badge: 'FORM',
  },
  {
    id: 'WORKFLOW',
    title: 'Workflow — Quick + Links + Forms + SSL/DNS sab',
    subtitle: 'Complete workflow test — page, links, forms, SSL/DNS.',
    badge: 'FLOW',
  },
  {
    id: 'SCHEDULED_MONITOR',
    title: 'Scheduled Monitor — app khula rehte time-time par check',
    subtitle: 'Set kiye gaye interval par automatic website monitoring.',
    badge: 'AUTO',
  },
];

export const DEVICE_PRESETS: DevicePreset[] = [
  { model: 'Infinix Note 40', androidVersion: '14', buildCode: 'X6853', ramGb: 8, screen: '1080x2436', chromeVersion: '131.0.0.0' },
  { model: 'OnePlus 12', androidVersion: '14', buildCode: 'CPH2581', ramGb: 12, screen: '1440x3168', chromeVersion: '132.0.0.0' },
  { model: 'iQOO Neo 9', androidVersion: '14', buildCode: 'I2304', ramGb: 12, screen: '1260x2800', chromeVersion: '131.0.0.0' },
  { model: 'Google Pixel 8 Pro', androidVersion: '15', buildCode: 'Pixel 8 Pro', ramGb: 12, screen: '1344x2992', chromeVersion: '133.0.0.0' },
  { model: 'Samsung Galaxy S24 Ultra', androidVersion: '14', buildCode: 'SM-S928B', ramGb: 12, screen: '1440x3120', chromeVersion: '132.0.0.0' },
  { model: 'Nokia G21', androidVersion: '11', buildCode: 'Nokia G21', ramGb: 4, screen: '720x1600', chromeVersion: '129.0.0.0' },
  { model: 'Xiaomi 14 Pro', androidVersion: '14', buildCode: '23116PN5BC', ramGb: 16, screen: '1440x3200', chromeVersion: '131.0.0.0' },
  { model: 'Nothing Phone (2a)', androidVersion: '14', buildCode: 'A142', ramGb: 8, screen: '1084x2412', chromeVersion: '130.0.0.0' },
  { model: 'Realme GT 6', androidVersion: '14', buildCode: 'RMX3851', ramGb: 12, screen: '1264x2780', chromeVersion: '132.0.0.0' },
  { model: 'Motorola Edge 50', androidVersion: '14', buildCode: 'XT2407-1', ramGb: 8, screen: '1220x2712', chromeVersion: '131.0.0.0' },
];

export const COUNTRY_PRESETS: CountryPreset[] = [
  { code: 'US', name: 'United States', flag: '🇺🇸', language: 'en-US', timezone: 'America/Chicago' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', language: 'en-GB', timezone: 'Europe/London' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪', language: 'de-DE', timezone: 'Europe/Berlin' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦', language: 'en-CA', timezone: 'America/Toronto' },
  { code: 'SG', name: 'Singapore', flag: '🇸🇬', language: 'en-SG', timezone: 'Asia/Singapore' },
  { code: 'NL', name: 'Netherlands', flag: '🇳🇱', language: 'nl-NL', timezone: 'Europe/Amsterdam' },
  { code: 'IN', name: 'India', flag: '🇮🇳', language: 'en-IN', timezone: 'Asia/Kolkata' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵', language: 'ja-JP', timezone: 'Asia/Tokyo' },
  { code: 'FR', name: 'France', flag: '🇫🇷', language: 'fr-FR', timezone: 'Europe/Paris' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺', language: 'en-AU', timezone: 'Australia/Sydney' },
];

export const VPN_DIRECTORY: VpnDirectoryProvider[] = [
  { name: 'ProtonVPN', description: 'Free plan with limited servers', officialUrl: 'https://protonvpn.com', badgeColorHex: '#6D4AFF' },
  { name: 'Windscribe', description: '10 GB free data per month', officialUrl: 'https://windscribe.com', badgeColorHex: '#1AD6FF' },
  { name: 'TunnelBear', description: 'Easy to use, free plan available', officialUrl: 'https://www.tunnelbear.com', badgeColorHex: '#FFB81C' },
  { name: 'hide.me', description: 'Free plan with basic locations', officialUrl: 'https://hide.me', badgeColorHex: '#00D2B8' },
];

export const TRACKER_DOMAINS: string[] = [
  'doubleclick.net',
  'google-analytics.com',
  'googletagmanager.com',
  'googlesyndication.com',
  'connect.facebook.net',
  'hotjar.com',
  'mixpanel.com',
  'segment.io',
  'scorecardresearch.com',
  'taboola.com',
  'outbrain.com',
  'criteo.com',
  'adservice.google.com',
];

export function buildUserAgent(device: DevicePreset): string {
  return `Mozilla/5.0 (Linux; Android ${device.androidVersion}; ${device.buildCode}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${device.chromeVersion} Mobile Safari/537.36`;
}

export function generateMacDisplayId(rng: () => number = Math.random): string {
  const hex = '0123456789ABCDEF';
  const firstOctets = ['02', '06', '0A', '0E'];
  const first = firstOctets[Math.floor(rng() * firstOctets.length)];
  const rest: string[] = [];
  for (let i = 0; i < 5; i++) {
    const a = hex[Math.floor(rng() * 16)];
    const b = hex[Math.floor(rng() * 16)];
    rest.push(`${a}${b}`);
  }
  return `${first}:${rest.join(':')}`;
}

export function generateCanvasSeed(rng: () => number = Math.random): string {
  const chars = '0123456789abcdef';
  let out = 'seed-';
  for (let i = 0; i < 8; i++) {
    out += chars[Math.floor(rng() * chars.length)];
  }
  return out;
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'https://example.com';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function parseProxyString(
  input: string,
  defaultProtocol: string = 'HTTP'
): ParsedProxy | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  let protocol: ProxyProtocol;
  if (
    lower.startsWith('socks5://') ||
    lower.startsWith('socks5h://') ||
    lower.startsWith('socks4://') ||
    lower.startsWith('socks://')
  ) {
    protocol = 'SOCKS5';
  } else if (lower.startsWith('https://')) {
    protocol = 'HTTPS';
  } else if (lower.startsWith('http://')) {
    protocol = 'HTTP';
  } else {
    const norm = defaultProtocol.trim().toUpperCase();
    protocol = norm === 'SOCKS5' || norm === 'HTTPS' ? norm : 'HTTP';
  }

  const cleaned = trimmed
    .replace(/^(https?|socks5h?|socks4|socks):\/\//i, '')
    .trim()
    .replace(/\/+$/, '');

  // Format: user:pass@host:port
  if (cleaned.includes('@')) {
    const atIdx = cleaned.indexOf('@');
    const credPart = cleaned.slice(0, atIdx);
    const hpPart = cleaned.slice(atIdx + 1);
    const credIdx = credPart.indexOf(':');
    const user = credIdx >= 0 ? credPart.slice(0, credIdx) : credPart;
    const pass = credIdx >= 0 ? credPart.slice(credIdx + 1) : '';
    const hpIdx = hpPart.lastIndexOf(':');
    if (hpIdx <= 0) return null;
    const host = hpPart.slice(0, hpIdx).trim();
    const port = Number(hpPart.slice(hpIdx + 1).trim());
    if (!host || !Number.isInteger(port) || port < 1 || port > 65535) return null;
    return {
      raw: `${host}:${port}`,
      protocol,
      host,
      port,
      user,
      pass,
    };
  }

  // Format: host:port or host:port:user:pass
  const parts = cleaned.split(':');
  if (parts.length < 2) return null;
  const host = parts[0].trim();
  const port = Number(parts[1].trim());
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  const user = (parts[2] ?? '').trim();
  const pass = parts.slice(3).join(':').trim();

  return {
    raw: `${host}:${port}`,
    protocol,
    host,
    port,
    user,
    pass,
  };
}

export function createRandomProfileDraft(options: {
  index: number;
  customName?: string;
  country?: CountryPreset;
  device?: DevicePreset;
  proxyInput?: string;
  proxyProtocol?: string;
  targetUrl?: string;
}): Omit<BrowserProfile, 'id'> {
  const country = options.country ?? COUNTRY_PRESETS[options.index % COUNTRY_PRESETS.length];
  const device = options.device ?? DEVICE_PRESETS[options.index % DEVICE_PRESETS.length];
  const parsed = parseProxyString(options.proxyInput ?? '', options.proxyProtocol ?? 'HTTP');
  const name = options.customName?.trim() || `Profile ${options.index}`;

  return {
    name,
    countryCode: country.code,
    countryName: country.name,
    flagEmoji: country.flag,
    deviceModel: device.model,
    androidVersion: device.androidVersion,
    ramGb: device.ramGb,
    screenResolution: device.screen,
    macDisplayId: generateMacDisplayId(),
    userAgent: buildUserAgent(device),
    language: country.language,
    timezone: country.timezone,
    canvasSeed: generateCanvasSeed(),
    proxyRaw: parsed ? parsed.raw : '',
    proxyProtocol: parsed ? parsed.protocol : 'HTTP',
    proxyHost: parsed ? parsed.host : '',
    proxyPort: parsed ? parsed.port : 0,
    proxyUser: parsed ? parsed.user : '',
    proxyPass: parsed ? parsed.pass : '',
    proxyStatus: parsed ? 'TESTING' : 'DIRECT',
    proxyError: '',
    lastIp: parsed ? 'Checking...' : 'Direct',
    lastLatencyMs: 0,
    cookiesCount: 0,
    autoEnabled: true,
    isSelectedForBatch: true,
    targetUrl: normalizeUrl(options.targetUrl ?? 'https://example.com'),
    createdAt: Date.now(),
  };
}

export function calculateSecurityScore(flags: {
  webRtcProtection: boolean;
  trackerProtection: boolean;
  canvasNoiseMode: boolean;
  adsCountMode: boolean;
}): number {
  let score = 52;
  if (flags.webRtcProtection) score += 14;
  if (flags.trackerProtection) score += 14;
  if (flags.canvasNoiseMode) score += 12;
  if (flags.adsCountMode) score += 8;
  return Math.max(0, Math.min(100, score));
}

export function getProtectionLabel(score: number): string {
  if (score >= 85) return 'High Protection';
  if (score >= 65) return 'Medium Protection';
  return 'Basic Protection';
}
