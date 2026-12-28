import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  AUTOMATION_MODES,
  COUNTRY_PRESETS,
  DEVICE_PRESETS,
  buildUserAgent,
  createRandomProfileDraft,
  generateCanvasSeed,
  generateMacDisplayId,
  normalizeUrl,
  parseProxyString,
  type AutomationModeId,
  type BrowserProfile,
} from './src/shared/catalog.ts';
import { BidnexDatabase } from './server/db.ts';
import {
  checkDirectPublicIp,
  fetchProxiedBrowserDocument,
  fetchPublicProxies,
  formatProxyLabel,
  getSystemTelemetry,
  runFingerprintTest,
  runQaCheck,
  testProxyConnection,
  testTcpServerLatency,
  type UpstreamProxyConfig,
} from './server/networkEngine.ts';
import { validatePublicHost } from './server/networkGuard.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const db = new BidnexDatabase();

function resolveEffectiveProxy(profile: BrowserProfile | null): UpstreamProxyConfig | null {
  if (profile && profile.proxyHost.trim() && profile.proxyPort >= 1 && profile.proxyPort <= 65535) {
    return {
      host: profile.proxyHost.trim(),
      port: profile.proxyPort,
      protocol: profile.proxyProtocol || 'HTTP',
      username: profile.proxyUser,
      password: profile.proxyPass,
    };
  }
  const activeVpn = db.getActiveVpnServer();
  if (activeVpn && activeVpn.host.trim() && activeVpn.port >= 1 && activeVpn.port <= 65535) {
    return {
      host: activeVpn.host.trim(),
      port: activeVpn.port,
      protocol: activeVpn.protocol || 'HTTP',
    };
  }
  return null;
}

const VALID_MODES = new Set<string>(AUTOMATION_MODES.map((m) => m.id));

async function bootstrap(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // --- Bootstrap State & Telemetry ---
  app.get('/api/bootstrap', (_req, res) => {
    res.json({
      profiles: db.listProfiles(),
      reports: db.listReports(100),
      vpnServers: db.listVpnServers(),
      telemetry: getSystemTelemetry(),
    });
  });

  app.get('/api/telemetry', (_req, res) => {
    res.json(getSystemTelemetry());
  });

  // --- Profiles CRUD ---
  app.get('/api/profiles', (_req, res) => {
    res.json({ profiles: db.listProfiles() });
  });

  app.post('/api/profiles', (req, res) => {
    const body = req.body ?? {};
    const existingCount = db.listProfiles().length;
    const country =
      COUNTRY_PRESETS.find((c) => c.code.toUpperCase() === String(body.countryCode ?? '').toUpperCase()) ??
      COUNTRY_PRESETS[existingCount % COUNTRY_PRESETS.length];
    const device =
      DEVICE_PRESETS.find((d) => d.model.toLowerCase() === String(body.deviceModel ?? '').toLowerCase()) ??
      DEVICE_PRESETS[existingCount % DEVICE_PRESETS.length];

    const draft = createRandomProfileDraft({
      index: existingCount + 1,
      customName: typeof body.name === 'string' ? body.name : undefined,
      country,
      device,
      proxyInput: typeof body.proxyInput === 'string' ? body.proxyInput : '',
      proxyProtocol: typeof body.proxyProtocol === 'string' ? body.proxyProtocol : 'HTTP',
      targetUrl: typeof body.targetUrl === 'string' ? body.targetUrl : 'https://www.whatismyip.com',
    });

    const created = db.insertProfile(draft);
    res.status(201).json({ profile: created });
  });

  app.post('/api/profiles/batch', (req, res) => {
    const rawCount = Number(req.body?.count ?? 6);
    const count = Math.max(1, Math.min(Number.isFinite(rawCount) ? Math.floor(rawCount) : 6, 50));
    const targetUrl = normalizeUrl(String(req.body?.targetUrl ?? 'https://www.whatismyip.com'));
    const existingCount = db.listProfiles().length;
    const created: BrowserProfile[] = [];

    for (let i = 0; i < count; i++) {
      const idx = existingCount + i + 1;
      const draft = createRandomProfileDraft({
        index: idx,
        country: COUNTRY_PRESETS[(idx - 1) % COUNTRY_PRESETS.length],
        device: DEVICE_PRESETS[(idx - 1) % DEVICE_PRESETS.length],
        targetUrl,
      });
      created.push(db.insertProfile(draft));
    }

    res.status(201).json({ profiles: created, count: created.length });
  });

  app.put('/api/profiles/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid profile ID' });
      return;
    }
    const existing = db.getProfile(id);
    if (!existing) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const body = req.body ?? {};
    const patch: Partial<Omit<BrowserProfile, 'id'>> = {};

    if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim();
    if (typeof body.autoEnabled === 'boolean') patch.autoEnabled = body.autoEnabled;
    if (typeof body.isSelectedForBatch === 'boolean') patch.isSelectedForBatch = body.isSelectedForBatch;
    if (typeof body.targetUrl === 'string') patch.targetUrl = normalizeUrl(body.targetUrl);

    if (typeof body.countryCode === 'string') {
      const country = COUNTRY_PRESETS.find(
        (c) => c.code.toUpperCase() === body.countryCode.toUpperCase()
      );
      if (country) {
        patch.countryCode = country.code;
        patch.countryName = country.name;
        patch.flagEmoji = country.flag;
        patch.language = country.language;
        patch.timezone = country.timezone;
      }
    }

    if (typeof body.deviceModel === 'string') {
      const device = DEVICE_PRESETS.find(
        (d) => d.model.toLowerCase() === body.deviceModel.toLowerCase()
      );
      if (device) {
        patch.deviceModel = device.model;
        patch.androidVersion = device.androidVersion;
        patch.ramGb = device.ramGb;
        patch.screenResolution = device.screen;
        patch.userAgent = buildUserAgent(device);
      }
    }

    if (typeof body.proxyInput === 'string') {
      const parsed = parseProxyString(body.proxyInput, String(body.proxyProtocol ?? existing.proxyProtocol ?? 'HTTP'));
      if (parsed) {
        patch.proxyRaw = parsed.raw;
        patch.proxyProtocol = parsed.protocol;
        patch.proxyHost = parsed.host;
        patch.proxyPort = parsed.port;
        patch.proxyUser = parsed.user;
        patch.proxyPass = parsed.pass;
        patch.proxyStatus = 'TESTING';
        patch.proxyError = '';
        patch.lastIp = 'Checking...';
      } else {
        patch.proxyRaw = '';
        patch.proxyProtocol = 'HTTP';
        patch.proxyHost = '';
        patch.proxyPort = 0;
        patch.proxyUser = '';
        patch.proxyPass = '';
        patch.proxyStatus = 'DIRECT';
        patch.proxyError = '';
        patch.lastIp = 'Direct';
      }
    }

    const updated = db.updateProfile(id, patch);
    res.json({ profile: updated });
  });

  app.delete('/api/profiles/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid profile ID' });
      return;
    }
    const deleted = db.deleteProfile(id);
    if (!deleted) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/profiles/bulk-proxies', (req, res) => {
    const rawText = String(req.body?.rawText ?? '');
    const defaultProtocol = String(req.body?.defaultProtocol ?? 'HTTP').toUpperCase();
    const targetUrl = normalizeUrl(String(req.body?.targetUrl ?? 'https://www.whatismyip.com'));

    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsedList = lines
      .map((l) => parseProxyString(l, defaultProtocol))
      .filter((p): p is NonNullable<typeof p> => p !== null);

    if (parsedList.length === 0) {
      res.status(400).json({ error: 'No valid proxies found. Use host:port or host:port:user:pass' });
      return;
    }

    const current = db.listProfiles();
    const affected: BrowserProfile[] = [];

    parsedList.forEach((parsed, idx) => {
      if (idx < current.length) {
        const updated = db.updateProfile(current[idx].id, {
          proxyRaw: parsed.raw,
          proxyProtocol: parsed.protocol,
          proxyHost: parsed.host,
          proxyPort: parsed.port,
          proxyUser: parsed.user,
          proxyPass: parsed.pass,
          proxyStatus: 'TESTING',
          proxyError: '',
          lastIp: 'Checking...',
        });
        if (updated) affected.push(updated);
      } else if (current.length + (idx - current.length) < 50) {
        const num = idx + 1;
        const authPrefix = parsed.user ? `${parsed.user}:${parsed.pass}@` : '';
        const draft = createRandomProfileDraft({
          index: num,
          proxyInput: `${parsed.protocol.toLowerCase()}://${authPrefix}${parsed.host}:${parsed.port}`,
          proxyProtocol: parsed.protocol,
          targetUrl,
        });
        affected.push(db.insertProfile(draft));
      }
    });

    res.json({ profiles: affected, allProfiles: db.listProfiles() });
  });

  app.post('/api/profiles/target-url', (req, res) => {
    const url = normalizeUrl(String(req.body?.url ?? 'https://example.com'));
    let current = db.listProfiles();
    if (current.length === 0) {
      const created = db.insertProfile(createRandomProfileDraft({ index: 1, targetUrl: url }));
      current = [created];
    } else {
      db.updateAllTargetUrls(url);
      current = db.listProfiles();
    }
    res.json({ url, profiles: current });
  });

  app.get('/api/profiles/export', (_req, res) => {
    const list = db.listProfiles();
    res.json({
      suite: 'BIDNEX V6.6',
      exportedAt: Date.now(),
      profiles: list.map((p) => ({
        name: p.name,
        countryCode: p.countryCode,
        countryName: p.countryName,
        flagEmoji: p.flagEmoji,
        deviceModel: p.deviceModel,
        androidVersion: p.androidVersion,
        ramGb: p.ramGb,
        screenResolution: p.screenResolution,
        macDisplayId: p.macDisplayId,
        userAgent: p.userAgent,
        language: p.language,
        timezone: p.timezone,
        canvasSeed: p.canvasSeed,
        proxyRaw: p.proxyRaw,
        proxyProtocol: p.proxyProtocol,
        proxyHost: p.proxyHost,
        proxyPort: p.proxyPort,
        proxyUser: p.proxyUser,
        proxyPass: p.proxyPass,
        targetUrl: p.targetUrl,
      })),
    });
  });

  app.post('/api/profiles/import', (req, res) => {
    try {
      const raw = req.body?.rawJson;
      const parsed = typeof raw === 'string' ? JSON.parse(raw.trim()) : raw;
      const arr = Array.isArray(parsed) ? parsed : parsed?.profiles;
      if (!Array.isArray(arr)) {
        res.status(400).json({ error: 'JSON must be an array or an object with a "profiles" array' });
        return;
      }

      const imported: BrowserProfile[] = [];
      for (let i = 0; i < Math.min(arr.length, 50); i++) {
        const obj = arr[i] as Record<string, unknown>;
        const country =
          COUNTRY_PRESETS.find(
            (c) => c.code.toUpperCase() === String(obj.countryCode ?? 'US').toUpperCase()
          ) ?? COUNTRY_PRESETS[0];
        const device =
          DEVICE_PRESETS.find(
            (d) => d.model.toLowerCase() === String(obj.deviceModel ?? '').toLowerCase()
          ) ?? DEVICE_PRESETS[0];
        const host = String(obj.proxyHost ?? '').trim();
        const port = Number(obj.proxyPort ?? 0);
        const hasProxy = Boolean(host && Number.isInteger(port) && port >= 1 && port <= 65535);

        const created = db.insertProfile({
          name: String(obj.name ?? `Imported ${i + 1}`),
          countryCode: String(obj.countryCode ?? country.code),
          countryName: String(obj.countryName ?? country.name),
          flagEmoji: String(obj.flagEmoji ?? country.flag),
          deviceModel: String(obj.deviceModel ?? device.model),
          androidVersion: String(obj.androidVersion ?? device.androidVersion),
          ramGb: Number(obj.ramGb ?? device.ramGb) || device.ramGb,
          screenResolution: String(obj.screenResolution ?? device.screen),
          macDisplayId: String(obj.macDisplayId ?? generateMacDisplayId()),
          userAgent: String(obj.userAgent ?? buildUserAgent(device)),
          language: String(obj.language ?? country.language),
          timezone: String(obj.timezone ?? country.timezone),
          canvasSeed: String(obj.canvasSeed ?? generateCanvasSeed()),
          proxyRaw: String(obj.proxyRaw ?? (hasProxy ? `${host}:${port}` : '')),
          proxyProtocol: String(obj.proxyProtocol ?? 'HTTP'),
          proxyHost: hasProxy ? host : '',
          proxyPort: hasProxy ? port : 0,
          proxyUser: String(obj.proxyUser ?? ''),
          proxyPass: String(obj.proxyPass ?? ''),
          proxyStatus: hasProxy ? 'TESTING' : 'DIRECT',
          proxyError: '',
          lastIp: hasProxy ? 'Checking...' : 'Direct',
          lastLatencyMs: 0,
          cookiesCount: 0,
          autoEnabled: true,
          isSelectedForBatch: true,
          targetUrl: normalizeUrl(String(obj.targetUrl ?? 'https://example.com')),
          createdAt: Date.now(),
        });
        imported.push(created);
      }

      res.status(201).json({ count: imported.length, profiles: db.listProfiles() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message.slice(0, 80) : 'Invalid JSON',
      });
    }
  });

  app.post('/api/profiles/:id/randomize', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.getProfile(id);
    if (!existing) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const device = DEVICE_PRESETS[Math.floor(Math.random() * DEVICE_PRESETS.length)];
    const country = COUNTRY_PRESETS[Math.floor(Math.random() * COUNTRY_PRESETS.length)];
    const updated = db.updateProfile(id, {
      deviceModel: device.model,
      androidVersion: device.androidVersion,
      ramGb: device.ramGb,
      screenResolution: device.screen,
      macDisplayId: generateMacDisplayId(),
      userAgent: buildUserAgent(device),
      language: country.language,
      timezone: country.timezone,
      countryCode: country.code,
      countryName: country.name,
      flagEmoji: country.flag,
      canvasSeed: generateCanvasSeed(),
    });
    res.json({ profile: updated });
  });

  app.post('/api/profiles/:id/clear-cookies', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.getProfile(id);
    if (!existing) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    db.clearProfileCookies(id);
    res.json({ profile: db.getProfile(id) });
  });

  app.post('/api/profiles/:id/test-proxy', async (req, res) => {
    const id = Number(req.params.id);
    const profile = db.getProfile(id);
    if (!profile) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    db.updateProfile(id, { proxyStatus: 'TESTING', proxyError: '' });
    const result =
      profile.proxyHost.trim() && profile.proxyPort > 0
        ? await testProxyConnection({
            host: profile.proxyHost,
            port: profile.proxyPort,
            protocol: profile.proxyProtocol,
            user: profile.proxyUser,
            pass: profile.proxyPass,
          })
        : await checkDirectPublicIp();

    const newStatus = !profile.proxyHost.trim()
      ? 'DIRECT'
      : result.isLive
      ? 'LIVE'
      : 'DEAD';

    const updated = db.updateProfile(id, {
      proxyStatus: newStatus,
      proxyError: result.isLive ? '' : result.detail,
      lastIp: result.resolvedIp,
      lastLatencyMs: result.latencyMs,
    });

    res.json({ profile: updated, result });
  });

  // --- Network / Proxy / Fingerprint ---
  app.post('/api/network/test-proxy', async (req, res) => {
    const proxyInput = String(req.body?.proxyInput ?? '');
    const defaultProtocol = String(req.body?.defaultProtocol ?? 'HTTP');
    const timeoutSec = Number(req.body?.timeoutSec ?? 10);
    const parsed = parseProxyString(proxyInput, defaultProtocol);

    const result = parsed
      ? await testProxyConnection({
          host: parsed.host,
          port: parsed.port,
          protocol: parsed.protocol,
          user: parsed.user,
          pass: parsed.pass,
          timeoutSec,
        })
      : await checkDirectPublicIp(timeoutSec);

    res.json({ result, parsed });
  });

  app.get('/api/network/public-proxies', async (_req, res) => {
    try {
      const proxies = await fetchPublicProxies();
      res.json({ proxies });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Could not fetch public proxy list',
        proxies: [],
      });
    }
  });

  app.post('/api/network/fingerprint-test', async (req, res) => {
    const profileId = Number(req.body?.profileId ?? 0);
    let profile = profileId > 0 ? db.getProfile(profileId) : null;
    if (!profile) {
      profile = {
        ...createRandomProfileDraft({ index: 1, customName: 'Default Profile' }),
        id: 0,
      };
    }

    const effectiveProxy = resolveEffectiveProxy(profile);
    const result = await runFingerprintTest(profile, effectiveProxy);

    if (result.success && profile.id > 0) {
      db.updateProfile(profile.id, {
        lastIp: result.publicIp,
        lastLatencyMs: result.latencyMs,
        proxyStatus: profile.proxyHost.trim() ? 'LIVE' : 'DIRECT',
        proxyError: '',
      });
    }

    res.json({
      result,
      profile: profile.id > 0 ? db.getProfile(profile.id) : profile,
    });
  });

  // --- QA Execution & Reports ---
  app.get('/api/reports', (_req, res) => {
    res.json({ reports: db.listReports(100) });
  });

  app.delete('/api/reports', (_req, res) => {
    db.clearReports();
    res.json({ ok: true });
  });

  app.post('/api/qa/run', async (req, res) => {
    const urlRaw = String(req.body?.url ?? 'https://example.com');
    const modeRaw = String(req.body?.mode ?? 'QUICK_CHECK').toUpperCase();
    const mode: AutomationModeId = VALID_MODES.has(modeRaw)
      ? (modeRaw as AutomationModeId)
      : 'QUICK_CHECK';
    const profileId = Number(req.body?.profileId ?? 0);
    const timeoutSec = Number(req.body?.timeoutSec ?? 20);
    const retries = Number(req.body?.retries ?? 1);

    const profile = profileId > 0 ? db.getProfile(profileId) : null;
    const effectiveProxy = resolveEffectiveProxy(profile);

    const draftReport = await runQaCheck({
      urlRaw,
      mode,
      profile,
      effectiveProxy,
      timeoutSec,
      retries,
    });

    const saved = db.insertReport(draftReport);
    res.json({
      report: saved,
      routeLabel: formatProxyLabel(effectiveProxy),
    });
  });

  // --- Multi-Tab Browser Real Proxied Loader ---
  app.post('/api/browser/load', async (req, res) => {
    const urlRaw = String(req.body?.url ?? 'https://example.com');
    const profileId = Number(req.body?.profileId ?? 0);
    const webRtcProtection = Boolean(req.body?.webRtcProtection ?? true);
    const trackerProtection = Boolean(req.body?.trackerProtection ?? true);
    const canvasNoiseMode = Boolean(req.body?.canvasNoiseMode ?? true);

    const profile = profileId > 0 ? db.getProfile(profileId) : null;
    const effectiveProxy = resolveEffectiveProxy(profile);

    let origin = '';
    try {
      origin = new URL(normalizeUrl(urlRaw)).origin;
    } catch {
      origin = '';
    }

    const cookieHeader = profile && origin ? db.getCookieHeader(profile.id, origin) : '';
    const doc = await fetchProxiedBrowserDocument({
      urlRaw,
      profile,
      effectiveProxy,
      cookieHeader,
      webRtcProtection,
      trackerProtection,
      canvasNoiseMode,
    });

    let cookiesCount = profile?.cookiesCount ?? 0;
    if (profile && doc.setCookies.length > 0) {
      try {
        const finalOrigin = new URL(doc.finalUrl).origin;
        cookiesCount = db.saveSetCookies(profile.id, finalOrigin, doc.setCookies);
      } catch {
        // ignore invalid final origin
      }
    }

    res.json({
      html: doc.html,
      finalUrl: doc.finalUrl,
      statusCode: doc.statusCode,
      elapsedMs: doc.elapsedMs,
      blockedTrackers: doc.blockedTrackers,
      cookiesCount,
      title: doc.title,
      metrics: doc.metrics,
      proxyActive: Boolean(effectiveProxy),
      proxyStatus: effectiveProxy
        ? `Proxy Active: ${formatProxyLabel(effectiveProxy)}`
        : 'Direct Connection (No Proxy)',
      error: doc.error ?? null,
    });
  });

  // --- VPN & Proxy Server Center ---
  app.get('/api/vpn', (_req, res) => {
    res.json({ vpnServers: db.listVpnServers() });
  });

  app.post('/api/vpn', async (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const host = String(req.body?.host ?? '').trim();
    const port = Number(req.body?.port ?? 0);
    const protocol = String(req.body?.protocol ?? 'HTTP').trim().toUpperCase() || 'HTTP';
    const countryCode = String(req.body?.countryCode ?? 'US').trim().toUpperCase();
    const notes = String(req.body?.notes ?? '').trim();

    if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
      res.status(400).json({ error: 'Enter a valid host and port (1-65535)' });
      return;
    }
    const hostCheck = validatePublicHost(host);
    if (!hostCheck.valid) {
      res.status(400).json({ error: hostCheck.reason ?? 'Blocked host' });
      return;
    }

    const country = COUNTRY_PRESETS.find((c) => c.code === countryCode) ?? COUNTRY_PRESETS[0];
    const latency = await testTcpServerLatency(host, port);

    const server = db.insertVpnServer({
      name: name || `${country.name} Server`,
      host,
      port,
      protocol,
      countryCode: country.code,
      flagEmoji: country.flag,
      latencyMs: latency,
      isConnected: false,
      notes,
      createdAt: Date.now(),
    });

    res.status(201).json({ server, vpnServers: db.listVpnServers() });
  });

  app.post('/api/vpn/:id/toggle', async (req, res) => {
    const id = Number(req.params.id);
    const server = db.getVpnServer(id);
    if (!server) {
      res.status(404).json({ error: 'VPN server not found' });
      return;
    }

    if (server.isConnected) {
      db.updateVpnServer(id, { isConnected: false });
      res.json({
        connected: false,
        message: `Disconnected ${server.name} (Direct routing active)`,
        vpnServers: db.listVpnServers(),
      });
      return;
    }

    const probe = await testProxyConnection({
      host: server.host,
      port: server.port,
      protocol: server.protocol,
      timeoutSec: 8,
    });
    db.disconnectAllVpnServers();
    db.updateVpnServer(id, {
      isConnected: true,
      latencyMs: probe.latencyMs > 0 ? probe.latencyMs : server.latencyMs,
      notes: probe.isLive ? `Exit IP: ${probe.resolvedIp}` : probe.detail,
    });

    res.json({
      connected: true,
      probe,
      message: probe.isLive
        ? `Gateway active: ${server.name} (Exit IP ${probe.resolvedIp})`
        : `Gateway selected (${probe.detail})`,
      vpnServers: db.listVpnServers(),
    });
  });

  app.post('/api/vpn/:id/apply-all', (req, res) => {
    const id = Number(req.params.id);
    const server = db.getVpnServer(id);
    if (!server) {
      res.status(404).json({ error: 'VPN server not found' });
      return;
    }
    const all = db.listProfiles();
    for (const p of all) {
      db.updateProfile(p.id, {
        proxyRaw: `${server.host}:${server.port}`,
        proxyProtocol: server.protocol,
        proxyHost: server.host,
        proxyPort: server.port,
        proxyUser: '',
        proxyPass: '',
        proxyStatus: 'TESTING',
        proxyError: '',
      });
    }
    res.json({ count: all.length, profiles: db.listProfiles() });
  });

  app.delete('/api/vpn/:id', (req, res) => {
    const id = Number(req.params.id);
    const deleted = db.deleteVpnServer(id);
    if (!deleted) {
      res.status(404).json({ error: 'VPN server not found' });
      return;
    }
    res.json({ ok: true, vpnServers: db.listVpnServers() });
  });

  // --- Frontend Mounting (Vite dev middleware or static dist) ---
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BIDNEX V6.6 Suite server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start BIDNEX V6.6 server:', err);
  process.exit(1);
});
