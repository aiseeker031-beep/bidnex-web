import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import os from 'node:os';
import { HttpProxyAgent } from 'http-proxy-agent';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { SocksProxyAgent } from 'socks-proxy-agent';
import {
  normalizeUrl,
  type AutomationModeId,
  type BrowserProfile,
  type FingerprintCheckResult,
  type PhoneTelemetry,
  type ProxyCheckResult,
  type PublicProxyItem,
  type QaReport,
} from '../src/shared/catalog.ts';
import {
  buildBrowserBridgeScript,
  isPrivateOrReservedIp,
  parseHtmlMetrics,
  stripTrackerScripts,
  validatePublicHost,
  validatePublicUrl,
} from './networkGuard.ts';

export interface UpstreamProxyConfig {
  host: string;
  port: number;
  protocol: string;
  username?: string;
  password?: string;
}

export function formatProxyLabel(proxy: UpstreamProxyConfig | null): string {
  if (!proxy || !proxy.host || proxy.port < 1 || proxy.port > 65535) return 'Direct';
  return `${proxy.protocol.toUpperCase()}://${proxy.host}:${proxy.port}`;
}

function buildProxyUri(proxy: UpstreamProxyConfig): string {
  const proto = proxy.protocol.toUpperCase();
  const scheme = proto === 'SOCKS5' || proto === 'SOCKS' ? 'socks5h' : proto === 'HTTPS' ? 'https' : 'http';
  const auth =
    proxy.username && proxy.username.length > 0
      ? `${encodeURIComponent(proxy.username)}:${encodeURIComponent(proxy.password ?? '')}@`
      : '';
  return `${scheme}://${auth}${proxy.host}:${proxy.port}`;
}

function createAgent(targetIsHttps: boolean, proxy: UpstreamProxyConfig | null): http.Agent | undefined {
  if (!proxy || !proxy.host || proxy.port < 1 || proxy.port > 65535) {
    return undefined;
  }
  const uri = buildProxyUri(proxy);
  const proto = proxy.protocol.toUpperCase();
  if (proto === 'SOCKS5' || proto === 'SOCKS') {
    return new SocksProxyAgent(uri);
  }
  return targetIsHttps ? new HttpsProxyAgent(uri) : new HttpProxyAgent(uri);
}

async function resolveAndGuardHostname(hostname: string): Promise<string> {
  const hostCheck = validatePublicHost(hostname);
  if (!hostCheck.valid) {
    throw new Error(hostCheck.reason ?? 'Blocked host');
  }
  if (net.isIP(hostname)) {
    return hostname;
  }
  const looked = await dns.lookup(hostname);
  if (isPrivateOrReservedIp(looked.address)) {
    throw new Error('Resolved IP is private or reserved');
  }
  return looked.address;
}

export interface HttpFetchResponse {
  statusCode: number;
  headers: http.IncomingHttpHeaders;
  body: string;
  finalUrl: string;
  sslValid: boolean;
  elapsedMs: number;
  setCookies: string[];
}

export async function routedHttpRequest(options: {
  url: string;
  method?: 'GET' | 'HEAD';
  headers?: Record<string, string>;
  proxy?: UpstreamProxyConfig | null;
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
}): Promise<HttpFetchResponse> {
  const start = Date.now();
  let currentUrl = options.url;
  const maxRedirects = options.maxRedirects ?? 5;
  const timeoutMs = Math.max(2000, Math.min(options.timeoutMs ?? 12000, 60000));
  const maxBytes = options.maxBytes ?? 1_500_000;
  const collectedCookies: string[] = [];

  if (options.proxy && options.proxy.host) {
    await resolveAndGuardHostname(options.proxy.host);
  }

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const check = validatePublicUrl(currentUrl);
    if (!check.valid || !check.url) {
      throw new Error(check.reason ?? 'Invalid target URL');
    }
    const parsedUrl = check.url;
    if (!options.proxy) {
      await resolveAndGuardHostname(parsedUrl.hostname);
    }

    const isHttps = parsedUrl.protocol === 'https:';
    const agent = createAgent(isHttps, options.proxy ?? null);

    const response = await new Promise<{
      statusCode: number;
      headers: http.IncomingHttpHeaders;
      body: string;
      sslValid: boolean;
    }>((resolve, reject) => {
      const lib = isHttps ? https : http;
      const req = lib.request(
        parsedUrl,
        {
          method: options.method ?? 'GET',
          headers: {
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Encoding': 'identity',
            ...(options.headers ?? {}),
          },
          agent,
          timeout: timeoutMs,
        },
        (res) => {
          const statusCode = res.statusCode ?? 0;
          const sslValid =
            isHttps &&
            Boolean((res.socket as unknown as { authorized?: boolean })?.authorized !== false);

          const chunks: Buffer[] = [];
          let totalLen = 0;

          res.on('data', (chunk: Buffer) => {
            if (options.method === 'HEAD') return;
            if (totalLen < maxBytes) {
              const remaining = maxBytes - totalLen;
              chunks.push(chunk.length > remaining ? chunk.subarray(0, remaining) : chunk);
              totalLen += chunk.length;
            } else {
              res.destroy();
            }
          });
          res.on('end', () => {
            resolve({
              statusCode,
              headers: res.headers,
              body: Buffer.concat(chunks).toString('utf8'),
              sslValid,
            });
          });
          res.on('error', (err) => {
            if (totalLen >= maxBytes) {
              resolve({
                statusCode,
                headers: res.headers,
                body: Buffer.concat(chunks).toString('utf8'),
                sslValid,
              });
            } else {
              reject(err);
            }
          });
        }
      );

      req.on('timeout', () => {
        req.destroy(new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s`));
      });
      req.on('error', reject);
      req.end();
    });

    const rawSetCookie = response.headers['set-cookie'];
    if (Array.isArray(rawSetCookie)) {
      collectedCookies.push(...rawSetCookie);
    } else if (typeof rawSetCookie === 'string') {
      collectedCookies.push(rawSetCookie);
    }

    if (
      response.statusCode >= 300 &&
      response.statusCode < 400 &&
      response.headers.location &&
      hop < maxRedirects
    ) {
      currentUrl = new URL(response.headers.location, parsedUrl).href;
      continue;
    }

    return {
      statusCode: response.statusCode,
      headers: response.headers,
      body: response.body,
      finalUrl: currentUrl,
      sslValid: response.sslValid,
      elapsedMs: Math.max(1, Date.now() - start),
      setCookies: collectedCookies,
    };
  }

  throw new Error('Too many redirects');
}

async function resolvePublicIp(
  proxy: UpstreamProxyConfig | null,
  userAgent: string,
  timeoutSec: number = 10
): Promise<{ code: number; ipOrErr: string }> {
  const endpoints = [
    'https://api.ipify.org?format=json',
    'https://icanhazip.com',
    'http://api.ipify.org?format=json',
  ];
  let lastCode = 0;
  let lastErr = 'Unreachable';

  for (const ep of endpoints) {
    try {
      const resp = await routedHttpRequest({
        url: ep,
        headers: { 'User-Agent': userAgent },
        proxy,
        timeoutMs: timeoutSec * 1000,
        maxBytes: 16_384,
      });
      lastCode = resp.statusCode;
      const body = resp.body.trim();
      if (resp.statusCode >= 200 && resp.statusCode < 300 && body) {
        let ip = '';
        if (body.startsWith('{')) {
          try {
            const parsed = JSON.parse(body) as { ip?: string };
            ip = String(parsed.ip ?? '').trim();
          } catch {
            ip = '';
          }
        } else {
          ip = body.split(/\r?\n/)[0]?.trim() ?? '';
        }
        if (ip) return { code: resp.statusCode, ipOrErr: ip };
      } else if (resp.statusCode === 407) {
        return { code: 407, ipOrErr: 'Proxy Auth Required (407)' };
      } else {
        lastErr = `HTTP ${resp.statusCode}`;
      }
    } catch (err) {
      lastErr = (err instanceof Error ? err.message : 'Connection error').slice(0, 72);
    }
  }
  return { code: lastCode, ipOrErr: lastErr };
}

export async function testProxyConnection(options: {
  host: string;
  port: number;
  protocol?: string;
  user?: string;
  pass?: string;
  timeoutSec?: number;
}): Promise<ProxyCheckResult> {
  const start = Date.now();
  const timeoutSec = Math.max(3, Math.min(options.timeoutSec ?? 10, 30));

  if (!options.host?.trim() || !Number.isInteger(options.port) || options.port < 1 || options.port > 65535) {
    return checkDirectPublicIp(timeoutSec);
  }

  const upstream: UpstreamProxyConfig = {
    host: options.host.trim(),
    port: options.port,
    protocol: (options.protocol || 'HTTP').toUpperCase(),
    username: options.user || '',
    password: options.pass || '',
  };

  try {
    const { code, ipOrErr } = await resolvePublicIp(
      upstream,
      'Mozilla/5.0 (Linux; Android 14) Chrome/131.0.0.0 Mobile',
      timeoutSec
    );
    const elapsed = Math.max(1, Date.now() - start);
    if (code >= 200 && code < 300 && ipOrErr) {
      return {
        isLive: true,
        resolvedIp: ipOrErr,
        latencyMs: elapsed,
        detail: `Verified exit IP via ${formatProxyLabel(upstream)}`,
      };
    }
    return {
      isLive: false,
      resolvedIp: code === 407 ? 'Auth Failed' : 'Dead',
      latencyMs: elapsed,
      detail: ipOrErr,
    };
  } catch (err) {
    return {
      isLive: false,
      resolvedIp: 'Dead',
      latencyMs: Math.max(1, Date.now() - start),
      detail: (err instanceof Error ? err.message : 'Proxy connection failed').slice(0, 72),
    };
  }
}

export async function checkDirectPublicIp(timeoutSec: number = 8): Promise<ProxyCheckResult> {
  const start = Date.now();
  try {
    const { code, ipOrErr } = await resolvePublicIp(null, 'BidnexSuite/6.6', timeoutSec);
    const ms = Math.max(1, Date.now() - start);
    if (code >= 200 && code < 300) {
      return { isLive: true, resolvedIp: ipOrErr, latencyMs: ms, detail: 'Direct network active' };
    }
    return { isLive: false, resolvedIp: 'Offline', latencyMs: ms, detail: ipOrErr };
  } catch (err) {
    return {
      isLive: false,
      resolvedIp: 'Offline',
      latencyMs: Math.max(1, Date.now() - start),
      detail: (err instanceof Error ? err.message : 'No internet').slice(0, 64),
    };
  }
}

export async function testTcpServerLatency(host: string, port: number): Promise<number> {
  try {
    await resolveAndGuardHostname(host);
  } catch {
    return -1;
  }
  const start = Date.now();
  return new Promise((resolve) => {
    const sock = net.createConnection({ host, port, timeout: 3500 });
    sock.once('connect', () => {
      const ms = Math.max(1, Date.now() - start);
      sock.destroy();
      resolve(ms);
    });
    sock.once('timeout', () => {
      sock.destroy();
      resolve(-1);
    });
    sock.once('error', () => {
      sock.destroy();
      resolve(-1);
    });
  });
}

export async function runFingerprintTest(
  profile: BrowserProfile,
  effectiveProxy: UpstreamProxyConfig | null
): Promise<FingerprintCheckResult> {
  const start = Date.now();
  const routeLabel = effectiveProxy ? formatProxyLabel(effectiveProxy) : 'Direct Connection';

  try {
    const { code, ipOrErr } = await resolvePublicIp(effectiveProxy, profile.userAgent, 12);
    if (code < 200 || code >= 300) {
      return {
        publicIp: 'Proxy Failed',
        proxyRoute: routeLabel,
        echoedUserAgent: profile.userAgent,
        echoedLanguage: profile.language,
        latencyMs: Math.max(1, Date.now() - start),
        success: false,
        note: `Route failed via ${routeLabel}: ${ipOrErr}`,
      };
    }

    let echoedUa = profile.userAgent;
    let echoedLang = profile.language;

    try {
      const hdrResp = await routedHttpRequest({
        url: 'https://httpbin.org/headers',
        headers: {
          'User-Agent': profile.userAgent,
          'Accept-Language': profile.language,
        },
        proxy: effectiveProxy,
        timeoutMs: 8000,
        maxBytes: 32_768,
      });
      if (hdrResp.statusCode >= 200 && hdrResp.statusCode < 300) {
        const parsed = JSON.parse(hdrResp.body) as { headers?: Record<string, string> };
        echoedUa = parsed.headers?.['User-Agent'] || profile.userAgent;
        echoedLang = parsed.headers?.['Accept-Language'] || profile.language;
      }
    } catch {
      // keep profile header values if httpbin is temporarily rate-limited
    }

    return {
      publicIp: ipOrErr,
      proxyRoute: routeLabel,
      echoedUserAgent: echoedUa,
      echoedLanguage: echoedLang,
      latencyMs: Math.max(1, Date.now() - start),
      success: true,
      note: `Exit IP ${ipOrErr} verified via ${routeLabel}`,
    };
  } catch (err) {
    return {
      publicIp: 'Error',
      proxyRoute: routeLabel,
      echoedUserAgent: profile.userAgent,
      echoedLanguage: profile.language,
      latencyMs: Math.max(1, Date.now() - start),
      success: false,
      note: `Proxy error: ${(err instanceof Error ? err.message : 'unreachable').slice(0, 60)}`,
    };
  }
}

export async function fetchPublicProxies(): Promise<PublicProxyItem[]> {
  const list: PublicProxyItem[] = [];
  const seen = new Set<string>();

  try {
    const resp = await routedHttpRequest({
      url: 'https://api.proxyscrape.com/v2/?request=displayproxies&protocol=http&timeout=4000&country=all&ssl=all&anonymity=all',
      headers: { 'User-Agent': 'BidnexSuite/6.6' },
      timeoutMs: 9000,
      maxBytes: 120_000,
    });
    if (resp.statusCode >= 200 && resp.statusCode < 300) {
      const lines = resp.body.split(/\r?\n/);
      for (const line of lines) {
        if (list.length >= 25) break;
        const trimmed = line.trim();
        if (!trimmed.includes(':')) continue;
        const [host, portStr] = trimmed.split(':');
        const port = Number(portStr);
        if (host && Number.isInteger(port) && port >= 1 && port <= 65535 && validatePublicHost(host).valid) {
          const key = `${host}:${port}`;
          if (!seen.has(key)) {
            seen.add(key);
            list.push({
              host,
              port,
              protocol: 'HTTP',
              country: 'Public',
              latencyMs: -1,
              status: 'UNCHECKED',
            });
          }
        }
      }
    }
  } catch {
    // try geonode fallback below
  }

  if (list.length === 0) {
    try {
      const resp = await routedHttpRequest({
        url: 'https://proxylist.geonode.com/api/proxy-list?limit=25&page=1&sort_by=lastChecked&sort_type=desc',
        headers: { 'User-Agent': 'BidnexSuite/6.6' },
        timeoutMs: 9000,
        maxBytes: 250_000,
      });
      if (resp.statusCode >= 200 && resp.statusCode < 300) {
        const json = JSON.parse(resp.body) as {
          data?: Array<{
            ip?: string;
            port?: string;
            protocols?: string[];
            country?: string;
            latency?: number;
          }>;
        };
        for (const item of json.data ?? []) {
          const host = String(item.ip ?? '').trim();
          const port = Number(item.port);
          if (!host || !Number.isInteger(port) || port < 1 || port > 65535) continue;
          if (!validatePublicHost(host).valid) continue;
          const proto = String(item.protocols?.[0] ?? 'HTTP').toUpperCase();
          const latency = typeof item.latency === 'number' ? Math.round(item.latency) : -1;
          list.push({
            host,
            port,
            protocol: proto === 'SOCKS5' || proto === 'HTTPS' ? proto : 'HTTP',
            country: String(item.country ?? 'INTL'),
            latencyMs: latency,
            status: latency > 0 && latency <= 2000 ? 'LIVE' : 'UNCHECKED',
          });
        }
      }
    } catch {
      // handled by caller
    }
  }

  return list;
}

export async function runQaCheck(options: {
  urlRaw: string;
  mode: AutomationModeId;
  profile: BrowserProfile | null;
  effectiveProxy: UpstreamProxyConfig | null;
  timeoutSec: number;
  retries: number;
}): Promise<Omit<QaReport, 'id'>> {
  const url = normalizeUrl(options.urlRaw);
  const profileName = options.profile?.name ?? 'Default Profile';
  const timeoutMs = Math.max(5, Math.min(options.timeoutSec, 60)) * 1000;
  const maxAttempts = Math.max(1, Math.min(options.retries + 1, 6));

  const urlCheck = validatePublicUrl(url);
  if (!urlCheck.valid || !urlCheck.url) {
    return {
      modeName: options.mode,
      targetUrl: url,
      profileName,
      httpStatus: 0,
      responseTimeMs: 1,
      pageTitle: url,
      wordCount: 0,
      imageCount: 0,
      totalLinks: 0,
      brokenLinks: 0,
      formsCount: 0,
      inputsCount: 0,
      sslValid: false,
      dnsResolvedIp: '',
      summary: `FAIL • ${urlCheck.reason ?? 'Blocked URL'}`,
      passed: false,
      timestamp: Date.now(),
    };
  }

  const host = urlCheck.url.hostname;
  let dnsIp = '';
  if (!options.effectiveProxy) {
    try {
      dnsIp = await resolveAndGuardHostname(host);
    } catch {
      dnsIp = '';
    }
  } else {
    dnsIp = `via ${options.effectiveProxy.host}`;
  }

  let httpCode = 0;
  let elapsedMs = 0;
  let html = '';
  let sslValid = false;
  let lastError = '';

  const ua =
    options.profile?.userAgent ||
    'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
  const lang = options.profile?.language || 'en-US';

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const t0 = Date.now();
    try {
      const resp = await routedHttpRequest({
        url,
        method: options.mode === 'QUICK_CHECK' ? 'GET' : 'GET',
        headers: { 'User-Agent': ua, 'Accept-Language': lang },
        proxy: options.effectiveProxy,
        timeoutMs,
        maxBytes: options.mode === 'QUICK_CHECK' ? 32_768 : 220_000,
      });
      httpCode = resp.statusCode;
      elapsedMs = resp.elapsedMs;
      sslValid = resp.sslValid;
      if (options.mode !== 'QUICK_CHECK') {
        html = resp.body;
      }
      if (httpCode >= 200 && httpCode < 400) {
        lastError = '';
        break;
      } else {
        lastError = `HTTP ${httpCode}`;
      }
    } catch (err) {
      elapsedMs = Math.max(1, Date.now() - t0);
      lastError = (err instanceof Error ? err.message : 'Request failed').slice(0, 80);
    }
  }

  const metrics = parseHtmlMetrics(html, host || url);
  let brokenLinks = 0;

  if ((options.mode === 'LINK_CHECKER' || options.mode === 'WORKFLOW') && metrics.links.length > 0) {
    const sample = metrics.links.slice(0, 8);
    await Promise.all(
      sample.map(async (linkUrl) => {
        try {
          const res = await routedHttpRequest({
            url: linkUrl,
            method: 'HEAD',
            headers: { 'User-Agent': ua },
            proxy: options.effectiveProxy,
            timeoutMs: 5000,
            maxBytes: 1024,
            maxRedirects: 2,
          });
          if (res.statusCode >= 400 || res.statusCode === 0) brokenLinks++;
        } catch {
          brokenLinks++;
        }
      })
    );
  }

  const passed = httpCode >= 200 && httpCode < 400;
  const routeTag = formatProxyLabel(options.effectiveProxy);
  const shortTitle = metrics.title.slice(0, 32);

  let summary: string;
  switch (options.mode) {
    case 'QUICK_CHECK':
      summary = passed
        ? `OK • HTTP ${httpCode} • ${elapsedMs}ms • ${routeTag}`
        : `FAIL • ${lastError} (${elapsedMs}ms) • ${routeTag}`;
      break;
    case 'DEEP_READER':
      summary = `Title: ${shortTitle} • ${metrics.wordCount} words • ${metrics.imageCount} imgs • HTTP ${httpCode}`;
      break;
    case 'BROWSER_QA':
      summary = `WebView QA • HTTP ${httpCode} • ${elapsedMs}ms • ${routeTag}`;
      break;
    case 'LINK_CHECKER':
      summary = `Checked ${Math.min(metrics.totalLinks, 8)}/${metrics.totalLinks} links • ${brokenLinks} broken • HTTP ${httpCode}`;
      break;
    case 'FORM_TESTER':
      summary = `Found ${metrics.formsCount} forms, ${metrics.inputsCount} fields • HTTP ${httpCode} • ${elapsedMs}ms`;
      break;
    case 'WORKFLOW':
      summary = `HTTP ${httpCode} • DNS ${dnsIp || 'N/A'} • SSL ${sslValid ? 'VALID' : 'N/A'} • ${brokenLinks} broken • ${metrics.formsCount} forms`;
      break;
    case 'SCHEDULED_MONITOR':
      summary = `Monitor tick • HTTP ${httpCode} • ${elapsedMs}ms • ${passed ? 'UP' : 'DOWN'} (${routeTag})`;
      break;
  }

  return {
    modeName: options.mode,
    targetUrl: url,
    profileName,
    httpStatus: httpCode,
    responseTimeMs: elapsedMs,
    pageTitle: metrics.title,
    wordCount: metrics.wordCount,
    imageCount: metrics.imageCount,
    totalLinks: metrics.totalLinks,
    brokenLinks,
    formsCount: metrics.formsCount,
    inputsCount: metrics.inputsCount,
    sslValid,
    dnsResolvedIp: dnsIp,
    summary,
    passed,
    timestamp: Date.now(),
  };
}

export async function fetchProxiedBrowserDocument(options: {
  urlRaw: string;
  profile: BrowserProfile | null;
  effectiveProxy: UpstreamProxyConfig | null;
  cookieHeader: string;
  webRtcProtection: boolean;
  trackerProtection: boolean;
  canvasNoiseMode: boolean;
}): Promise<{
  html: string;
  finalUrl: string;
  statusCode: number;
  elapsedMs: number;
  blockedTrackers: number;
  setCookies: string[];
  title: string;
  metrics: ReturnType<typeof parseHtmlMetrics>;
  error?: string;
}> {
  const url = normalizeUrl(options.urlRaw);
  const check = validatePublicUrl(url);
  if (!check.valid || !check.url) {
    const errMsg = check.reason ?? 'Invalid or restricted URL';
    return {
      html: renderErrorHtml(url, errMsg),
      finalUrl: url,
      statusCode: 400,
      elapsedMs: 1,
      blockedTrackers: 0,
      setCookies: [],
      title: 'Blocked URL',
      metrics: parseHtmlMetrics('', 'Blocked URL'),
      error: errMsg,
    };
  }

  const ua =
    options.profile?.userAgent ||
    'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
  const lang = options.profile?.language || 'en-US';
  const tz = options.profile?.timezone || 'America/Chicago';
  const seed = options.profile?.canvasSeed || 'seed-default';

  try {
    const headers: Record<string, string> = {
      'User-Agent': ua,
      'Accept-Language': lang,
    };
    if (options.cookieHeader) {
      headers.Cookie = options.cookieHeader;
    }

    const resp = await routedHttpRequest({
      url,
      headers,
      proxy: options.effectiveProxy,
      timeoutMs: 15000,
      maxBytes: 1_500_000,
    });

    const contentType = String(resp.headers['content-type'] ?? 'text/html').toLowerCase();
    let rawHtml = resp.body;

    if (!contentType.includes('html')) {
      const escaped = rawHtml
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      rawHtml = `<!doctype html><html><head><meta charset="utf-8"><title>${resp.finalUrl}</title><style>body{background:#08110B;color:#F0FDF4;font-family:monospace;padding:16px;white-space:pre-wrap;word-break:break-word;}</style></head><body>${escaped}</body></html>`;
    }

    let blockedTrackers = 0;
    if (options.trackerProtection) {
      const stripped = stripTrackerScripts(rawHtml);
      rawHtml = stripped.html;
      blockedTrackers = stripped.blockedCount;
    }

    // Remove frame-busting meta tags so sandboxed Bidnex viewport renders cleanly
    rawHtml = rawHtml.replace(
      /<meta[^>]+http-equiv\s*=\s*["']?content-security-policy["']?[^>]*>/gi,
      ''
    );

    const metrics = parseHtmlMetrics(rawHtml, new URL(resp.finalUrl).hostname);
    const baseTag = `<base href="${resp.finalUrl.replace(/"/g, '&quot;')}">`;
    const bridgeScript = buildBrowserBridgeScript({
      language: lang,
      timezone: tz,
      canvasSeed: seed,
      webRtcProtection: options.webRtcProtection,
      canvasNoiseMode: options.canvasNoiseMode,
      targetUrl: resp.finalUrl,
    });

    let injectedHtml = rawHtml;
    if (/<head[^>]*>/i.test(injectedHtml)) {
      injectedHtml = injectedHtml.replace(/<head[^>]*>/i, (m) => `${m}\n${baseTag}\n${bridgeScript}`);
    } else {
      injectedHtml = `${baseTag}\n${bridgeScript}\n${injectedHtml}`;
    }

    return {
      html: injectedHtml,
      finalUrl: resp.finalUrl,
      statusCode: resp.statusCode,
      elapsedMs: resp.elapsedMs,
      blockedTrackers,
      setCookies: resp.setCookies,
      title: metrics.title,
      metrics,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to load URL';
    return {
      html: renderErrorHtml(url, msg),
      finalUrl: url,
      statusCode: 0,
      elapsedMs: 1,
      blockedTrackers: 0,
      setCookies: [],
      title: 'Load Error',
      metrics: parseHtmlMetrics('', 'Load Error'),
      error: msg,
    };
  }
}

function renderErrorHtml(url: string, error: string): string {
  const safeUrl = url.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeErr = error.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Connection Error</title>
<style>
  body { margin:0; padding:28px; background:#08110B; color:#F0FDF4; font-family:system-ui,sans-serif; }
  .box { max-width:520px; margin:32px auto; background:#0C1810; border:1px solid #FF4D5E; border-radius:14px; padding:20px; }
  h2 { margin:0 0 8px; color:#FF4D5E; font-size:18px; }
  p { margin:6px 0; color:#9BB8A5; font-size:13px; line-height:1.5; word-break:break-word; }
  code { display:block; margin-top:12px; padding:10px; background:#040906; border:1px solid #1C3C26; border-radius:8px; color:#15F559; font-size:12px; }
</style></head><body>
  <div class="box">
    <h2>BIDNEX Proxy / Network Error</h2>
    <p>Could not load target page via active profile route.</p>
    <p><strong>URL:</strong> ${safeUrl}</p>
    <code>${safeErr}</code>
  </div>
</body></html>`;
}

export function getSystemTelemetry(): PhoneTelemetry {
  const totalBytes = os.totalmem();
  const freeBytes = os.freemem();
  const usedBytes = Math.max(0, totalBytes - freeBytes);
  const usedGb = (usedBytes / 1024 / 1024 / 1024).toFixed(1);
  const totalGb = (totalBytes / 1024 / 1024 / 1024).toFixed(1);
  const ramUsedPercent = totalBytes > 0 ? Math.round((usedBytes / totalBytes) * 100) : 0;

  const cpus = os.cpus();
  const cpuCores = cpus.length || 1;
  const load1 = os.loadavg()[0] ?? 0;
  const loadPct = Math.min(100, Math.round((load1 / cpuCores) * 100));
  const cpuStatusText = `CPU ${loadPct}% (${cpuCores} cores)`;

  const ifaces = os.networkInterfaces();
  let internetOk = false;
  let networkType = 'Offline';
  for (const [name, list] of Object.entries(ifaces)) {
    for (const addr of list ?? []) {
      if (!addr.internal && addr.family === 'IPv4') {
        internetOk = true;
        networkType = name.startsWith('wl') ? 'Wi-Fi' : 'Ethernet';
        break;
      }
    }
    if (internetOk) break;
  }

  return {
    ramSummary: `RAM ${usedGb}/${totalGb} GB (${ramUsedPercent}%)`,
    ramUsedPercent,
    cpuStatusText,
    cpuCores,
    internetOk,
    networkType,
    deviceModel: `${os.hostname()} • ${os.arch()}`,
    androidRelease: `${os.type()} ${os.release().split('-')[0]}`,
  };
}
