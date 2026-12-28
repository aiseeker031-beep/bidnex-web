import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isPrivateOrReservedIp,
  parseHtmlMetrics,
  stripTrackerScripts,
  validatePublicUrl,
} from './networkGuard';

test('SSRF guard blocks loopback, RFC1918, metadata, and unsafe schemes', () => {
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedIp('10.0.0.5'), true);
  assert.equal(isPrivateOrReservedIp('192.168.1.10'), true);
  assert.equal(isPrivateOrReservedIp('172.16.0.1'), true);
  assert.equal(isPrivateOrReservedIp('::1'), true);
  assert.equal(isPrivateOrReservedIp('8.8.8.8'), false);

  assert.equal(validatePublicUrl('http://localhost:3000/api').valid, false);
  assert.equal(validatePublicUrl('http://169.254.169.254/latest/meta-data/').valid, false);
  assert.equal(validatePublicUrl('javascript:alert(1)').valid, false);
  assert.equal(validatePublicUrl('file:///etc/passwd').valid, false);
  assert.equal(validatePublicUrl('https://example.com/path').valid, true);
});

test('parseHtmlMetrics extracts title, words, images, forms, inputs, and links', () => {
  const sampleHtml = `
    <html>
      <head><title>  Bidnex Test Page  </title></head>
      <body>
        <h1>Hello World</h1>
        <p>Testing QA extraction engine</p>
        <img src="a.png" /><img src="b.png" />
        <a href="https://example.com/one">One</a>
        <a href="https://example.com/two">Two</a>
        <form><input type="text" /><select></select></form>
      </body>
    </html>
  `;
  const metrics = parseHtmlMetrics(sampleHtml, 'fallback');
  assert.equal(metrics.title, 'Bidnex Test Page');
  assert.equal(metrics.imageCount, 2);
  assert.equal(metrics.formsCount, 1);
  assert.equal(metrics.inputsCount, 2);
  assert.equal(metrics.totalLinks, 2);
  assert.ok(metrics.wordCount >= 6);
});

test('stripTrackerScripts removes known analytics/ad scripts and counts blocks', () => {
  const html = `
    <script src="https://www.googletagmanager.com/gtag/js?id=G-123"></script>
    <script src="https://cdn.example.com/app.js"></script>
    <script src="https://connect.facebook.net/en_US/fbevents.js"></script>
  `;
  const res = stripTrackerScripts(html);
  assert.equal(res.blockedCount, 2);
  assert.ok(res.html.includes('cdn.example.com/app.js'));
  assert.ok(!res.html.includes('googletagmanager.com'));
});
