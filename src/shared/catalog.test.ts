import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSecurityScore,
  createRandomProfileDraft,
  generateCanvasSeed,
  generateMacDisplayId,
  normalizeUrl,
  parseProxyString,
} from './catalog';

test('parseProxyString handles host:port, credentials, and protocols', () => {
  const basic = parseProxyString('185.199.108.133:8080', 'HTTP');
  assert.deepEqual(basic, {
    raw: '185.199.108.133:8080',
    protocol: 'HTTP',
    host: '185.199.108.133',
    port: 8080,
    user: '',
    pass: '',
  });

  const colonAuth = parseProxyString('proxy.example.net:3120:alice:secret', 'HTTPS');
  assert.deepEqual(colonAuth, {
    raw: 'proxy.example.net:3120',
    protocol: 'HTTPS',
    host: 'proxy.example.net',
    port: 3120,
    user: 'alice',
    pass: 'secret',
  });

  const socksAuth = parseProxyString('socks5://bob:pw@198.51.100.12:1080', 'HTTP');
  assert.deepEqual(socksAuth, {
    raw: '198.51.100.12:1080',
    protocol: 'SOCKS5',
    host: '198.51.100.12',
    port: 1080,
    user: 'bob',
    pass: 'pw',
  });

  assert.equal(parseProxyString('invalid-proxy'), null);
  assert.equal(parseProxyString('example.com:99999'), null);
});

test('normalizeUrl prepends https when scheme missing', () => {
  assert.equal(normalizeUrl('example.com'), 'https://example.com');
  assert.equal(normalizeUrl('http://example.com/a'), 'http://example.com/a');
  assert.equal(normalizeUrl('   '), 'https://example.com');
});

test('calculateSecurityScore matches Bidnex scoring weights', () => {
  assert.equal(
    calculateSecurityScore({
      webRtcProtection: true,
      trackerProtection: true,
      canvasNoiseMode: true,
      adsCountMode: true,
    }),
    100
  );
  assert.equal(
    calculateSecurityScore({
      webRtcProtection: false,
      trackerProtection: false,
      canvasNoiseMode: false,
      adsCountMode: false,
    }),
    52
  );
  assert.equal(
    calculateSecurityScore({
      webRtcProtection: true,
      trackerProtection: false,
      canvasNoiseMode: true,
      adsCountMode: false,
    }),
    78
  );
});

test('generators produce valid MAC display IDs, canvas seeds, and profiles', () => {
  const mac = generateMacDisplayId(() => 0.5);
  assert.match(mac, /^(02|06|0A|0E)(:[0-9A-F]{2}){5}$/);

  const seed = generateCanvasSeed(() => 0.25);
  assert.match(seed, /^seed-[0-9a-f]{8}$/);

  const draft = createRandomProfileDraft({
    index: 1,
    customName: 'US Main',
    proxyInput: 'socks5://u:p@198.51.100.9:1080',
  });
  assert.equal(draft.name, 'US Main');
  assert.equal(draft.proxyProtocol, 'SOCKS5');
  assert.equal(draft.proxyHost, '198.51.100.9');
  assert.equal(draft.proxyPort, 1080);
  assert.equal(draft.proxyStatus, 'TESTING');
});
