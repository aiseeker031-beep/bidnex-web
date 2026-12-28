import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { BrowserProfile, ProxyStatus, QaReport, VpnServer } from '../src/shared/catalog.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'bidnex_v66.db');

export class BidnexDatabase {
  private db: DatabaseSync;

  constructor(dbFilePath: string = DB_PATH) {
    if (dbFilePath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });
    }
    this.db = new DatabaseSync(dbFilePath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS browser_profiles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        countryCode TEXT NOT NULL,
        countryName TEXT NOT NULL,
        flagEmoji TEXT NOT NULL,
        deviceModel TEXT NOT NULL,
        androidVersion TEXT NOT NULL,
        ramGb INTEGER NOT NULL,
        screenResolution TEXT NOT NULL,
        macDisplayId TEXT NOT NULL,
        userAgent TEXT NOT NULL,
        language TEXT NOT NULL,
        timezone TEXT NOT NULL,
        canvasSeed TEXT NOT NULL,
        proxyRaw TEXT NOT NULL DEFAULT '',
        proxyProtocol TEXT NOT NULL DEFAULT 'HTTP',
        proxyHost TEXT NOT NULL DEFAULT '',
        proxyPort INTEGER NOT NULL DEFAULT 0,
        proxyUser TEXT NOT NULL DEFAULT '',
        proxyPass TEXT NOT NULL DEFAULT '',
        proxyStatus TEXT NOT NULL DEFAULT 'DIRECT',
        proxyError TEXT NOT NULL DEFAULT '',
        lastIp TEXT NOT NULL DEFAULT 'Direct',
        lastLatencyMs INTEGER NOT NULL DEFAULT 0,
        cookiesCount INTEGER NOT NULL DEFAULT 0,
        autoEnabled INTEGER NOT NULL DEFAULT 1,
        isSelectedForBatch INTEGER NOT NULL DEFAULT 1,
        targetUrl TEXT NOT NULL DEFAULT 'https://example.com',
        createdAt INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS qa_reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        modeName TEXT NOT NULL,
        targetUrl TEXT NOT NULL,
        profileName TEXT NOT NULL,
        httpStatus INTEGER NOT NULL,
        responseTimeMs INTEGER NOT NULL,
        pageTitle TEXT NOT NULL,
        wordCount INTEGER NOT NULL,
        imageCount INTEGER NOT NULL,
        totalLinks INTEGER NOT NULL,
        brokenLinks INTEGER NOT NULL,
        formsCount INTEGER NOT NULL,
        inputsCount INTEGER NOT NULL,
        sslValid INTEGER NOT NULL,
        dnsResolvedIp TEXT NOT NULL,
        summary TEXT NOT NULL,
        passed INTEGER NOT NULL,
        timestamp INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS vpn_servers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        host TEXT NOT NULL,
        port INTEGER NOT NULL,
        protocol TEXT NOT NULL,
        countryCode TEXT NOT NULL,
        flagEmoji TEXT NOT NULL,
        latencyMs INTEGER NOT NULL DEFAULT 0,
        isConnected INTEGER NOT NULL DEFAULT 0,
        notes TEXT NOT NULL DEFAULT '',
        createdAt INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS profile_cookies (
        profileId INTEGER NOT NULL,
        origin TEXT NOT NULL,
        cookieName TEXT NOT NULL,
        cookieValue TEXT NOT NULL,
        updatedAt INTEGER NOT NULL,
        PRIMARY KEY (profileId, origin, cookieName),
        FOREIGN KEY (profileId) REFERENCES browser_profiles(id) ON DELETE CASCADE
      );
    `);
  }

  private mapProfile(row: Record<string, unknown>): BrowserProfile {
    return {
      id: Number(row.id),
      name: String(row.name),
      countryCode: String(row.countryCode),
      countryName: String(row.countryName),
      flagEmoji: String(row.flagEmoji),
      deviceModel: String(row.deviceModel),
      androidVersion: String(row.androidVersion),
      ramGb: Number(row.ramGb),
      screenResolution: String(row.screenResolution),
      macDisplayId: String(row.macDisplayId),
      userAgent: String(row.userAgent),
      language: String(row.language),
      timezone: String(row.timezone),
      canvasSeed: String(row.canvasSeed),
      proxyRaw: String(row.proxyRaw),
      proxyProtocol: String(row.proxyProtocol),
      proxyHost: String(row.proxyHost),
      proxyPort: Number(row.proxyPort),
      proxyUser: String(row.proxyUser),
      proxyPass: String(row.proxyPass),
      proxyStatus: String(row.proxyStatus) as ProxyStatus,
      proxyError: String(row.proxyError),
      lastIp: String(row.lastIp),
      lastLatencyMs: Number(row.lastLatencyMs),
      cookiesCount: Number(row.cookiesCount),
      autoEnabled: Boolean(row.autoEnabled),
      isSelectedForBatch: Boolean(row.isSelectedForBatch),
      targetUrl: String(row.targetUrl),
      createdAt: Number(row.createdAt),
    };
  }

  listProfiles(): BrowserProfile[] {
    const rows = this.db
      .prepare('SELECT * FROM browser_profiles ORDER BY id ASC')
      .all() as Record<string, unknown>[];
    return rows.map((r) => this.mapProfile(r));
  }

  getProfile(id: number): BrowserProfile | null {
    const row = this.db
      .prepare('SELECT * FROM browser_profiles WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    return row ? this.mapProfile(row) : null;
  }

  insertProfile(profile: Omit<BrowserProfile, 'id'>): BrowserProfile {
    const stmt = this.db.prepare(`
      INSERT INTO browser_profiles (
        name, countryCode, countryName, flagEmoji, deviceModel, androidVersion, ramGb,
        screenResolution, macDisplayId, userAgent, language, timezone, canvasSeed,
        proxyRaw, proxyProtocol, proxyHost, proxyPort, proxyUser, proxyPass,
        proxyStatus, proxyError, lastIp, lastLatencyMs, cookiesCount,
        autoEnabled, isSelectedForBatch, targetUrl, createdAt
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?
      )
    `);
    const result = stmt.run(
      profile.name,
      profile.countryCode,
      profile.countryName,
      profile.flagEmoji,
      profile.deviceModel,
      profile.androidVersion,
      profile.ramGb,
      profile.screenResolution,
      profile.macDisplayId,
      profile.userAgent,
      profile.language,
      profile.timezone,
      profile.canvasSeed,
      profile.proxyRaw,
      profile.proxyProtocol,
      profile.proxyHost,
      profile.proxyPort,
      profile.proxyUser,
      profile.proxyPass,
      profile.proxyStatus,
      profile.proxyError,
      profile.lastIp,
      profile.lastLatencyMs,
      profile.cookiesCount,
      profile.autoEnabled ? 1 : 0,
      profile.isSelectedForBatch ? 1 : 0,
      profile.targetUrl,
      profile.createdAt
    );
    const id = Number(result.lastInsertRowid);
    return { ...profile, id };
  }

  updateProfile(id: number, patch: Partial<Omit<BrowserProfile, 'id'>>): BrowserProfile | null {
    const existing = this.getProfile(id);
    if (!existing) return null;
    const merged: BrowserProfile = { ...existing, ...patch, id };
    this.db
      .prepare(`
        UPDATE browser_profiles SET
          name = ?, countryCode = ?, countryName = ?, flagEmoji = ?, deviceModel = ?,
          androidVersion = ?, ramGb = ?, screenResolution = ?, macDisplayId = ?,
          userAgent = ?, language = ?, timezone = ?, canvasSeed = ?,
          proxyRaw = ?, proxyProtocol = ?, proxyHost = ?, proxyPort = ?,
          proxyUser = ?, proxyPass = ?, proxyStatus = ?, proxyError = ?,
          lastIp = ?, lastLatencyMs = ?, cookiesCount = ?,
          autoEnabled = ?, isSelectedForBatch = ?, targetUrl = ?
        WHERE id = ?
      `)
      .run(
        merged.name,
        merged.countryCode,
        merged.countryName,
        merged.flagEmoji,
        merged.deviceModel,
        merged.androidVersion,
        merged.ramGb,
        merged.screenResolution,
        merged.macDisplayId,
        merged.userAgent,
        merged.language,
        merged.timezone,
        merged.canvasSeed,
        merged.proxyRaw,
        merged.proxyProtocol,
        merged.proxyHost,
        merged.proxyPort,
        merged.proxyUser,
        merged.proxyPass,
        merged.proxyStatus,
        merged.proxyError,
        merged.lastIp,
        merged.lastLatencyMs,
        merged.cookiesCount,
        merged.autoEnabled ? 1 : 0,
        merged.isSelectedForBatch ? 1 : 0,
        merged.targetUrl,
        id
      );
    return merged;
  }

  deleteProfile(id: number): boolean {
    const res = this.db.prepare('DELETE FROM browser_profiles WHERE id = ?').run(id);
    return Number(res.changes) > 0;
  }

  updateAllTargetUrls(url: string): number {
    const res = this.db.prepare('UPDATE browser_profiles SET targetUrl = ?').run(url);
    return Number(res.changes);
  }

  // --- Cookie Vault (Per-profile isolated cookie store) ---
  getCookieHeader(profileId: number, origin: string): string {
    const rows = this.db
      .prepare('SELECT cookieName, cookieValue FROM profile_cookies WHERE profileId = ? AND origin = ?')
      .all(profileId, origin) as { cookieName: string; cookieValue: string }[];
    return rows.map((r) => `${r.cookieName}=${r.cookieValue}`).join('; ');
  }

  saveSetCookies(profileId: number, origin: string, setCookieHeaders: string[]): number {
    const now = Date.now();
    const upsert = this.db.prepare(`
      INSERT INTO profile_cookies (profileId, origin, cookieName, cookieValue, updatedAt)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(profileId, origin, cookieName) DO UPDATE SET
        cookieValue = excluded.cookieValue,
        updatedAt = excluded.updatedAt
    `);
    for (const raw of setCookieHeaders) {
      const firstPart = raw.split(';')[0]?.trim();
      if (!firstPart) continue;
      const eqIdx = firstPart.indexOf('=');
      if (eqIdx <= 0) continue;
      const name = firstPart.slice(0, eqIdx).trim();
      const val = firstPart.slice(eqIdx + 1).trim();
      if (!name) continue;
      upsert.run(profileId, origin, name, val, now);
    }
    const countRow = this.db
      .prepare('SELECT COUNT(*) as cnt FROM profile_cookies WHERE profileId = ?')
      .get(profileId) as { cnt: number };
    const total = Number(countRow?.cnt ?? 0);
    this.db
      .prepare('UPDATE browser_profiles SET cookiesCount = ? WHERE id = ?')
      .run(total, profileId);
    return total;
  }

  clearProfileCookies(profileId: number): void {
    this.db.prepare('DELETE FROM profile_cookies WHERE profileId = ?').run(profileId);
    this.db.prepare('UPDATE browser_profiles SET cookiesCount = 0 WHERE id = ?').run(profileId);
  }

  // --- QA Reports ---
  listReports(limit: number = 100): QaReport[] {
    const rows = this.db
      .prepare('SELECT * FROM qa_reports ORDER BY timestamp DESC LIMIT ?')
      .all(limit) as Record<string, unknown>[];
    return rows.map((row) => ({
      id: Number(row.id),
      modeName: String(row.modeName),
      targetUrl: String(row.targetUrl),
      profileName: String(row.profileName),
      httpStatus: Number(row.httpStatus),
      responseTimeMs: Number(row.responseTimeMs),
      pageTitle: String(row.pageTitle),
      wordCount: Number(row.wordCount),
      imageCount: Number(row.imageCount),
      totalLinks: Number(row.totalLinks),
      brokenLinks: Number(row.brokenLinks),
      formsCount: Number(row.formsCount),
      inputsCount: Number(row.inputsCount),
      sslValid: Boolean(row.sslValid),
      dnsResolvedIp: String(row.dnsResolvedIp),
      summary: String(row.summary),
      passed: Boolean(row.passed),
      timestamp: Number(row.timestamp),
    }));
  }

  insertReport(report: Omit<QaReport, 'id'>): QaReport {
    const res = this.db
      .prepare(`
        INSERT INTO qa_reports (
          modeName, targetUrl, profileName, httpStatus, responseTimeMs,
          pageTitle, wordCount, imageCount, totalLinks, brokenLinks,
          formsCount, inputsCount, sslValid, dnsResolvedIp, summary, passed, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        report.modeName,
        report.targetUrl,
        report.profileName,
        report.httpStatus,
        report.responseTimeMs,
        report.pageTitle,
        report.wordCount,
        report.imageCount,
        report.totalLinks,
        report.brokenLinks,
        report.formsCount,
        report.inputsCount,
        report.sslValid ? 1 : 0,
        report.dnsResolvedIp,
        report.summary,
        report.passed ? 1 : 0,
        report.timestamp
      );
    return { ...report, id: Number(res.lastInsertRowid) };
  }

  clearReports(): void {
    this.db.prepare('DELETE FROM qa_reports').run();
  }

  // --- VPN Servers ---
  listVpnServers(): VpnServer[] {
    const rows = this.db
      .prepare('SELECT * FROM vpn_servers ORDER BY createdAt DESC')
      .all() as Record<string, unknown>[];
    return rows.map((row) => ({
      id: Number(row.id),
      name: String(row.name),
      host: String(row.host),
      port: Number(row.port),
      protocol: String(row.protocol),
      countryCode: String(row.countryCode),
      flagEmoji: String(row.flagEmoji),
      latencyMs: Number(row.latencyMs),
      isConnected: Boolean(row.isConnected),
      notes: String(row.notes),
      createdAt: Number(row.createdAt),
    }));
  }

  getVpnServer(id: number): VpnServer | null {
    const row = this.db
      .prepare('SELECT * FROM vpn_servers WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: Number(row.id),
      name: String(row.name),
      host: String(row.host),
      port: Number(row.port),
      protocol: String(row.protocol),
      countryCode: String(row.countryCode),
      flagEmoji: String(row.flagEmoji),
      latencyMs: Number(row.latencyMs),
      isConnected: Boolean(row.isConnected),
      notes: String(row.notes),
      createdAt: Number(row.createdAt),
    };
  }

  insertVpnServer(server: Omit<VpnServer, 'id'>): VpnServer {
    const res = this.db
      .prepare(`
        INSERT INTO vpn_servers (
          name, host, port, protocol, countryCode, flagEmoji, latencyMs, isConnected, notes, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        server.name,
        server.host,
        server.port,
        server.protocol,
        server.countryCode,
        server.flagEmoji,
        server.latencyMs,
        server.isConnected ? 1 : 0,
        server.notes,
        server.createdAt
      );
    return { ...server, id: Number(res.lastInsertRowid) };
  }

  updateVpnServer(id: number, patch: Partial<Omit<VpnServer, 'id'>>): VpnServer | null {
    const existing = this.getVpnServer(id);
    if (!existing) return null;
    const merged: VpnServer = { ...existing, ...patch, id };
    this.db
      .prepare(`
        UPDATE vpn_servers SET
          name = ?, host = ?, port = ?, protocol = ?, countryCode = ?,
          flagEmoji = ?, latencyMs = ?, isConnected = ?, notes = ?
        WHERE id = ?
      `)
      .run(
        merged.name,
        merged.host,
        merged.port,
        merged.protocol,
        merged.countryCode,
        merged.flagEmoji,
        merged.latencyMs,
        merged.isConnected ? 1 : 0,
        merged.notes,
        id
      );
    return merged;
  }

  disconnectAllVpnServers(): void {
    this.db.prepare('UPDATE vpn_servers SET isConnected = 0').run();
  }

  deleteVpnServer(id: number): boolean {
    const res = this.db.prepare('DELETE FROM vpn_servers WHERE id = ?').run(id);
    return Number(res.changes) > 0;
  }

  getActiveVpnServer(): VpnServer | null {
    const row = this.db
      .prepare('SELECT * FROM vpn_servers WHERE isConnected = 1 LIMIT 1')
      .get() as Record<string, unknown> | undefined;
    if (!row) return null;
    return this.getVpnServer(Number(row.id));
  }
}
