/**
 * Grace Touch Massage - Full Integration API Test Suite
 * Cross-platform, zero network socket dependency (works on Node 20 & 22)
 */

process.env.NODE_ENV = 'test';

import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import { Socket } from 'net';
import bcrypt from 'bcryptjs';
import app from '../../src/server.js';
import db from '../../src/db.js';

describe('Public & Admin API Integration Tests', () => {
  let client;
  let adminSessionCookie = '';
  const testPassword = 'TestPassword2026!';

  function createTestClient(expressApp) {
    return async function (path, options = {}) {
      const method = options.method || 'GET';
      const headers = { ...options.headers };
      let payload = null;
      if (options.body) {
        payload = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
        headers['content-type'] = headers['content-type'] || 'application/json';
        headers['content-length'] = String(Buffer.byteLength(payload));
      }

      return new Promise((resolve) => {
        const socket = new Socket();
        Object.defineProperty(socket, 'remoteAddress', { value: '127.0.0.1' });
        Object.defineProperty(socket, 'remotePort', { value: 12345 });
        const req = new http.IncomingMessage(socket);
        req.method = method;
        req.url = path;
        req.ip = '127.0.0.1';
        req.connection = socket;
        req.headers = { host: 'localhost', ...headers };

        const res = new http.ServerResponse(req);
        let responseBody = '';

        res.write = (c) => {
          if (c) responseBody += c;
          return true;
        };

        res.end = (c) => {
          if (c) responseBody += c;
          const resHeaders = res.getHeaders();
          resolve({
            status: res.statusCode,
            headers: {
              get: (name) => {
                const val = resHeaders[name.toLowerCase()];
                if (Array.isArray(val)) return val.join('; ');
                return val || null;
              }
            },
            text: async () => responseBody,
            json: async () => {
              try {
                return JSON.parse(responseBody);
              } catch {
                return responseBody;
              }
            }
          });
        };

        expressApp(req, res);

        process.nextTick(() => {
          if (payload) {
            req.emit('data', Buffer.from(payload));
          }
          req.emit('end');
        });
      });
    };
  }

  before(() => {
    client = createTestClient(app);

    // Seed dedicated test administrator in test database
    const hash = bcrypt.hashSync(testPassword, 10);
    const existing = db.prepare('SELECT id FROM admins WHERE username = ?').get('testadmin');
    if (existing) {
      db.prepare('UPDATE admins SET password_hash = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?').run(hash, existing.id);
    } else {
      db.prepare(`
        INSERT INTO admins (username, password_hash, email, role, failed_attempts, locked_until)
        VALUES ('testadmin', ?, 'testadmin@gracetouchmassage.et', 'admin', 0, NULL)
      `).run(hash);
    }
  });

  test('GET /api/health returns status ok', async () => {
    const res = await client('/api/health');
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.status, 'ok');
    assert.strictEqual(data.service, 'Grace Touch Massage Platform');
  });

  test('GET /api/config/public returns sanitized data without exposing secrets', async () => {
    const res = await client('/api/config/public');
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
    const rRes = await client('/robots.txt');
    assert.strictEqual(rRes.status, 200);
    const rText = await rRes.text();
    assert.match(rText, /User-agent: \*/);
    assert.match(rText, /Disallow: \/admin/);

    const sRes = await client('/sitemap.xml');
    assert.strictEqual(sRes.status, 200);
    const sText = await sRes.text();
    assert.match(sText, /<urlset/);
    assert.match(sText, /gracetouchmassage\.et\/book/);
  });

  test('Admin authentication lifecycle (Login -> Cookie -> Stats -> Logout)', async () => {
    // 1. Rejected with bad credentials
    const badLogin = await client('/api/admin/login', {
      method: 'POST',
      body: { username: 'testadmin', password: 'wrongpassword' }
    });
    assert.strictEqual(badLogin.status, 401);
    const badData = await badLogin.json();
    assert.strictEqual(badData.error, 'Invalid username or password');

    // 2. Successful login with test password
    const goodLogin = await client('/api/admin/login', {
      method: 'POST',
      body: { username: 'testadmin', password: testPassword }
    });
    assert.strictEqual(goodLogin.status, 200);
    const setCookie = goodLogin.headers.get('set-cookie');
    assert.ok(setCookie.includes('gt_admin_session='));
    const match = setCookie.match(/gt_admin_session=[^;]+/);
    adminSessionCookie = match ? match[0] : '';

    // 3. Authenticated query to /api/admin/stats
    const statsRes = await client('/api/admin/stats', {
      headers: { cookie: adminSessionCookie }
    });
    assert.strictEqual(statsRes.status, 200);
    const statsData = await statsRes.json();
    assert.ok(statsData.stats.totalBookings >= 0);

    // 4. Logout
    const logoutRes = await client('/api/admin/logout', {
      method: 'POST',
      headers: { cookie: adminSessionCookie }
    });
    assert.strictEqual(logoutRes.status, 200);
  });

  test('Account lockout enforces 15-minute lock after 5 consecutive failed attempts', async () => {
    const username = 'lockout_test_user';
    const hash = bcrypt.hashSync('RealPass123!', 10);
    db.prepare(`
      INSERT INTO admins (username, password_hash, email, role, failed_attempts, locked_until)
      VALUES (?, ?, 'lockout@test.com', 'admin', 0, NULL)
      ON CONFLICT(username) DO UPDATE SET failed_attempts = 0, locked_until = NULL
    `).run(username, hash);

    // Fail 4 times -> 401
    for (let i = 0; i < 4; i++) {
      const res = await client('/api/admin/login', {
        method: 'POST',
        body: { username, password: 'wrong' }
      });
      assert.strictEqual(res.status, 401);
    }

    // 5th failure -> triggers lockout 429
    const lockRes = await client('/api/admin/login', {
      method: 'POST',
      body: { username, password: 'wrong' }
    });
    assert.strictEqual(lockRes.status, 429);
    const data = await lockRes.json();
    assert.match(data.error, /Too many failed login attempts/i);
  });
});
