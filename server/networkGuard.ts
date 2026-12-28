import net from 'node:net';
import { TRACKER_DOMAINS } from '../src/shared/catalog.ts';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata.goog',
  '169.254.169.254',
]);

export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (clean.startsWith('::ffff:')) {
    return isPrivateOrReservedIp(clean.slice(7));
  }

  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a >= 224) return true; // multicast/reserved
    return false;
  }

  if (net.isIPv6(clean)) {
    if (clean === '::1' || clean === '::') return true;
    if (clean.startsWith('fc') || clean.startsWith('fd')) return true; // ULA fc00::/7
    if (clean.startsWith('fe8') || clean.startsWith('fe9') || clean.startsWith('fea') || clean.startsWith('feb')) {
      return true; // fe80::/10 link-local
    }
    return false;
  }

  return false;
}

export function validatePublicHost(host: string): { valid: boolean; reason?: string } {
  const cleaned = host.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!cleaned) return { valid: false, reason: 'Host is empty' };
  if (BLOCKED_HOSTNAMES.has(cleaned) || cleaned.endsWith('.local') || cleaned.endsWith('.internal')) {
    return { valid: false, reason: 'Local or internal hostnames are blocked' };
  }
  if (net.isIP(cleaned) && isPrivateOrReservedIp(cleaned)) {
    return { valid: false, reason: 'Private, loopback, or metadata IP addresses are blocked' };
  }
  return { valid: true };
}

export function validatePublicUrl(rawUrl: string): { valid: boolean; url?: URL; reason?: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { valid: false, reason: 'Invalid URL format' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Only http:// and https:// URLs are allowed' };
  }
  const hostCheck = validatePublicHost(parsed.hostname);
  if (!hostCheck.valid) {
    return { valid: false, reason: hostCheck.reason };
  }
  return { valid: true, url: parsed };
}

export interface HtmlQaMetrics {
  title: string;
  wordCount: number;
  imageCount: number;
  formsCount: number;
  inputsCount: number;
  links: string[];
  totalLinks: number;
}

export function parseHtmlMetrics(html: string, fallbackTitle: string = ''): HtmlQaMetrics {
  const slice = html.slice(0, 180_000);
  const titleMatch = slice.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = (titleMatch?.[1] ?? '').replace(/\s+/g, ' ').trim() || fallbackTitle;

  const imgMatches = slice.match(/<img\b/gi);
  const formMatches = slice.match(/<form\b/gi);
  const inputMatches = slice.match(/<(input|textarea|select)\b/gi);

  const linkSet = new Set<string>();
  const hrefRegex = /href\s*=\s*["'](https?:\/\/[^"'#>\s]+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = hrefRegex.exec(slice)) !== null) {
    if (m[1]) linkSet.add(m[1]);
  }
  const links = Array.from(linkSet);

  const textOnly = slice
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .trim();
  const wordCount = textOnly ? textOnly.split(/\s+/).length : 0;

  return {
    title,
    wordCount,
    imageCount: imgMatches ? imgMatches.length : 0,
    formsCount: formMatches ? formMatches.length : 0,
    inputsCount: inputMatches ? inputMatches.length : 0,
    links,
    totalLinks: links.length,
  };
}

export function stripTrackerScripts(html: string): { html: string; blockedCount: number } {
  let blockedCount = 0;
  const cleaned = html.replace(
    /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>[\s\S]*?<\/script>/gi,
    (fullMatch, src: string) => {
      const lower = src.toLowerCase();
      if (TRACKER_DOMAINS.some((domain) => lower.includes(domain))) {
        blockedCount++;
        return '<!-- tracker blocked by Bidnex Privacy -->';
      }
      return fullMatch;
    }
  );
  return { html: cleaned, blockedCount };
}

export function buildBrowserBridgeScript(options: {
  language: string;
  timezone: string;
  canvasSeed: string;
  webRtcProtection: boolean;
  canvasNoiseMode: boolean;
  targetUrl: string;
}): string {
  const safeLang = options.language.replace(/[^a-zA-Z0-9_-]/g, '');
  const safeTz = options.timezone.replace(/[^a-zA-Z0-9_/+.-]/g, '');
  const safeSeed = options.canvasSeed.replace(/[^a-zA-Z0-9_-]/g, '');
  let seedHash = 17;
  for (let i = 0; i < safeSeed.length; i++) {
    seedHash = (seedHash * 31 + safeSeed.charCodeAt(i)) & 0xff;
  }
  seedHash = Math.max(1, seedHash);

  return `
<script>
(function() {
  try {
    Object.defineProperty(navigator, 'language', { get: function(){ return ${JSON.stringify(safeLang)}; }, configurable: true });
    Object.defineProperty(navigator, 'languages', { get: function(){ return [${JSON.stringify(safeLang)}, ${JSON.stringify(safeLang.split('-')[0])}]; }, configurable: true });
    if (window.Intl && Intl.DateTimeFormat) {
      var origResolved = Intl.DateTimeFormat.prototype.resolvedOptions;
      Intl.DateTimeFormat.prototype.resolvedOptions = function() {
        var res = origResolved.apply(this, arguments);
        try { res.timeZone = ${JSON.stringify(safeTz)}; } catch(e) {}
        return res;
      };
    }
    ${options.webRtcProtection ? `
    var blockRtc = function(){ throw new DOMException('WebRTC blocked by Bidnex Privacy', 'NotAllowedError'); };
    window.RTCPeerConnection = blockRtc;
    window.webkitRTCPeerConnection = blockRtc;
    window.mozRTCPeerConnection = blockRtc;
    if (navigator.mediaDevices) {
      navigator.mediaDevices.getUserMedia = function(){ return Promise.reject(new Error('Blocked by Bidnex Privacy')); };
    }
    ` : ''}
    ${options.canvasNoiseMode ? `
    window.__bidnexCanvasSeed = ${JSON.stringify(safeSeed)};
    if (window.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.__bidnexPatched) {
      var origGetImg = CanvasRenderingContext2D.prototype.getImageData;
      CanvasRenderingContext2D.prototype.getImageData = function(x, y, w, h) {
        var data = origGetImg.apply(this, arguments);
        if (data && data.data && data.data.length > 4) {
          data.data[0] = (data.data[0] + (${seedHash} % 3)) & 255;
        }
        return data;
      };
      CanvasRenderingContext2D.prototype.__bidnexPatched = true;
    }
    ` : ''}

    // Intercept anchor clicks so navigation stays routed through Bidnex profile proxy
    document.addEventListener('click', function(ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;
      try {
        var resolved = new URL(href, ${JSON.stringify(options.targetUrl)}).href;
        if (resolved.startsWith('http://') || resolved.startsWith('https://')) {
          ev.preventDefault();
          window.parent.postMessage({ type: 'BIDNEX_NAVIGATE', url: resolved }, '*');
        }
      } catch(e) {}
    }, true);

    // Respond to Page QA and Scroll QA commands from Bidnex parent shell
    window.addEventListener('message', function(ev) {
      var msg = ev.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'BIDNEX_PAGE_QA') {
        var text = (document.body && document.body.innerText) ? document.body.innerText.trim() : '';
        var words = text ? text.split(/\\s+/).length : 0;
        window.parent.postMessage({
          type: 'BIDNEX_PAGE_QA_RESULT',
          payload: {
            url: ${JSON.stringify(options.targetUrl)},
            title: document.title || '',
            linksCount: document.querySelectorAll('a').length,
            imagesCount: document.querySelectorAll('img').length,
            formsCount: document.querySelectorAll('form').length,
            wordCount: words,
            scrollHeight: Math.max(document.body ? document.body.scrollHeight : 0, document.documentElement ? document.documentElement.scrollHeight : 0)
          }
        }, '*');
      } else if (msg.type === 'BIDNEX_SCROLL_QA') {
        var h = Math.max(document.body ? document.body.scrollHeight : 0, document.documentElement ? document.documentElement.scrollHeight : 0);
        window.scrollTo({ top: Math.round(h * 0.65), behavior: 'smooth' });
        setTimeout(function(){ window.scrollTo({ top: 0, behavior: 'smooth' }); }, 900);
        window.parent.postMessage({ type: 'BIDNEX_SCROLL_QA_DONE', scrollHeight: h }, '*');
      }
    });
  } catch(e) {}
})();
</script>`;
}
