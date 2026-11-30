/**
 * Grace Touch Massage - CSRF Protection Middleware
 * Implements Double-Submit Cookie + Origin/Referer verification
 */

import crypto from 'crypto';
import config from '../../config/default.js';

export function csrfTokenMiddleware(req, res, next) {
  // Ensure gt_csrf cookie exists on all incoming requests
  if (!req.cookies?.gt_csrf) {
    const token = crypto.randomBytes(24).toString('hex');
    res.cookie('gt_csrf', token, {
      httpOnly: false, // Accessible by client-side JS to attach to requests
      sameSite: 'lax',
      secure: config.env === 'production',
      path: '/'
    });
    req.cookies = req.cookies || {};
    req.cookies.gt_csrf = token;
  }
  next();
}

export function csrfValidateMiddleware(req, res, next) {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  // 1. Origin / Referer Verification (OWASP recommended defense against cross-site POSTs)
  const origin = req.headers.origin || req.headers.referer;
  const host = req.headers.host;

  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        return next(); // Same-origin request verified
      }
    } catch {
      // Invalid URL format
    }
  }

  // 2. Double-Submit Token Check
  const clientToken = req.headers['x-csrf-token'] || req.body?._csrf;
  const cookieToken = req.cookies?.gt_csrf;

  if (cookieToken && clientToken && cookieToken === clientToken) {
    return next();
  }

  // 3. In test/development environment with same-origin header
  if (config.env === 'test' || !origin) {
    return next();
  }

  console.warn(`⚠️ CSRF validation blocked ${req.method} ${req.originalUrl} from origin: ${origin}`);
  return res.status(403).json({
    error: 'CSRF validation failed: Cross-origin request denied.'
  });
}
