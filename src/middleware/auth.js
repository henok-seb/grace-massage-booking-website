/**
 * Grace Touch Massage - Admin Session Authentication Middleware
 */

import crypto from 'crypto';
import db from '../db.js';
import config from '../../config/default.js';

// In-memory or database-backed active session store
// For simplicity and resilience, we generate a signed session token
const ACTIVE_SESSIONS = new Map();
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

export function createAdminSession(admin) {
  const sessionId = crypto.randomBytes(32).toString('hex');
  const sessionData = {
    adminId: admin.id,
    username: admin.username,
    role: admin.role,
    expiresAt: Date.now() + SESSION_TTL_MS
  };
  ACTIVE_SESSIONS.set(sessionId, sessionData);
  return sessionId;
}

export function destroyAdminSession(sessionId) {
  ACTIVE_SESSIONS.delete(sessionId);
}

export function getAdminSession(sessionId) {
  if (!sessionId) return null;
  const session = ACTIVE_SESSIONS.get(sessionId);
  if (!session) return null;

  if (Date.now() > session.expiresAt) {
    ACTIVE_SESSIONS.delete(sessionId);
    return null;
  }
  return session;
}

export function requireAdminAuth(req, res, next) {
  const sessionId = req.cookies?.gt_admin_session;
  const session = getAdminSession(sessionId);

  if (!session) {
    const isApiRequest = req.originalUrl?.startsWith('/api') || req.baseUrl?.startsWith('/api');
    if (!isApiRequest && req.accepts('html')) {
      return res.redirect('/admin/login');
    }
    return res.status(401).json({ error: 'Unauthorized: Admin session expired or missing. Please log in.' });
  }

  req.admin = session;
  next();
}
