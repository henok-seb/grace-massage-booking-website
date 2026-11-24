/**
 * Grace Touch Massage - Full Integration API Test Suite
 */

process.env.NODE_ENV = 'test';

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import app from '../../src/server.js';
import config from '../../config/default.js';

describe('Public & Admin API Integration Tests', () => {
  let server;
  let baseUrl;
  let adminSessionCookie = '';

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(3099, '127.0.0.1', resolve));
    baseUrl = 'http://127.0.0.1:3099';
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  test('GET /api/health returns status ok', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.status, 'ok');
    assert.strictEqual(data.service, 'Grace Touch Massage Platform');
  });

  test('GET /api/config/public returns sanitized data without exposing secrets', async () => {
    const res = await fetch(`${baseUrl}/api/config/public`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();

    assert.ok(data.business);
    assert.ok(Array.isArray(data.packages));
    assert.ok(data.packages.find((p) => p.id === 'single'));
    assert.ok(data.paymentMethods.telebirr);
    assert.match(data.policy.targetAudience, /women and couples only/i);

    // Security check: verify no secrets or hashes leak
    assert.strictEqual(data.sessionSecret, undefined);
    assert.strictEqual(data.admin, undefined);
    assert.strictEqual(data.smtp, undefined);
  });

  test('GET /robots.txt and GET /sitemap.xml serve valid crawler assets', async () => {
    const rRes = await fetch(`${baseUrl}/robots.txt`);
    assert.strictEqual(rRes.status, 200);
    const rText = await rRes.text();
    assert.match(rText, /User-agent: \*/);
    assert.match(rText, /Disallow: \/admin/);

    const sRes = await fetch(`${baseUrl}/sitemap.xml`);
    assert.strictEqual(sRes.status, 200);
    const sText = await sRes.text();
    assert.match(sText, /<urlset/);
    assert.match(sText, /gracetouchmassage\.et\/book/);
  });

  test('Admin authentication lifecycle (Login -> Cookie -> Stats -> Logout)', async () => {
    // 1. Rejected with bad credentials
    const badLogin = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'badpassword' })
    });
    assert.strictEqual(badLogin.status, 401);

    // 2. Successful login
    const goodLogin = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'GraceTouch2026!' })
    });
    assert.strictEqual(goodLogin.status, 200);
    const setCookie = goodLogin.headers.get('set-cookie');
    assert.ok(setCookie.includes('gt_admin_session='));
    adminSessionCookie = setCookie.split(';')[0];

    // 3. Authenticated query to /api/admin/stats
    const statsRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Cookie: adminSessionCookie }
    });
    assert.strictEqual(statsRes.status, 200);
    const statsData = await statsRes.json();
    assert.ok(statsData.stats.totalBookings >= 0);

    // 4. Logout
    const logoutRes = await fetch(`${baseUrl}/api/admin/logout`, {
      method: 'POST',
      headers: { Cookie: adminSessionCookie }
    });
    assert.strictEqual(logoutRes.status, 200);
  });
});
