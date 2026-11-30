/**
 * Grace Touch Massage - Web Application Server Entrypoint
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config } from '../config/default.js';

import apiRoutes from './routes/apiRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { requireAdminAuth } from './middleware/auth.js';
import { csrfTokenMiddleware, csrfValidateMiddleware } from './middleware/csrf.js';
import schedulerService from './services/schedulerService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const app = express();

// Trust reverse proxies (Render, Cloudflare, etc.)
app.set('trust proxy', 1);

// Security Headers via Helmet
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          'https://maps.googleapis.com',
          'https://cdn.jsdelivr.net'
        ],
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          'https://fonts.googleapis.com'
        ],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://*.googleapis.com', 'https://*.gstatic.com'],
        mediaSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: [
          "'self'",
          'https://maps.googleapis.com',
          'https://places.googleapis.com'
        ],
        frameSrc: ["'self'", 'https://www.google.com'],
        objectSrc: ["'none'"]
      }
    },
    crossOriginEmbedderPolicy: false
  })
);

// Restrict CORS to application origin (same host, onrender.com, custom domain, and localhost)
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (!origin) return next();

  try {
    const originUrl = new URL(origin);
    const host = req.get('host');
    const isSameHost = host && (originUrl.host === host || host.startsWith(originUrl.host));
    const isLocal = originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1';
    const isRender = originUrl.hostname.endsWith('.onrender.com');
    const isAppUrl = config.appUrl && origin.startsWith(config.appUrl);

    if (isSameHost || isLocal || isRender || isAppUrl || config.env !== 'production') {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token, Authorization');
      if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
      }
    }
  } catch {}
  next();
});

// Strictly limit request body payloads (files stream via multer)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser(config.sessionSecret));

// CSRF Defense for State-Changing Requests
app.use(csrfTokenMiddleware);
app.use(csrfValidateMiddleware);

app.get('/api/csrf-token', (req, res) => {
  res.json({ csrfToken: req.cookies?.gt_csrf || '' });
});

// Serve translation files from /locales
app.use('/locales', express.static(path.join(rootDir, 'locales')));

// Serve public static assets (HTML, CSS, JS, Images, Video)
app.use(express.static(path.join(rootDir, 'public')));

// Public Configuration API (Sanitized - no secrets)
app.get('/api/config/public', (req, res) => {
  res.json({
    business: config.business,
    policy: {
      targetAudience: config.policy.targetAudience,
      audienceNotice: config.policy.audienceNotice,
      minimumAge: config.policy.minimumAge,
      leadTimeHours: config.policy.leadTimeHours,
      cancellationWorkingHours: config.policy.cancellationWorkingHours,
      prepaymentPercentage: config.policy.prepaymentPercentage,
      workingHours: config.policy.workingHours,
      cancellationPolicySummary: config.policy.cancellationPolicySummary
    },
    packages: config.packages,
    serviceArea: config.serviceArea,
    paymentMethods: Object.entries(config.paymentMethods).reduce((acc, [key, method]) => {
      acc[key] = {
        id: method.id,
        name: method.name,
        name_am: method.name_am || method.name,
        accountHolder: method.accountHolder,
        accountNumber: method.accountNumber,
        instructions: method.instructions,
        instructions_am: method.instructions_am || method.instructions,
        referencePlaceholder: method.referencePlaceholder
      };
      return acc;
    }, {}),
    faq: config.faq,
    googleMapsApiKey: config.googleMaps.apiKey || ''
  });
});

// Dedicated Public Testimonials API
app.get('/api/testimonials', (req, res) => {
  try {
    const raw = fs.readFileSync(path.join(rootDir, 'config/testimonials.json'), 'utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json(JSON.parse(raw));
  } catch (err) {
    res.status(500).json({ error: 'Failed to load testimonials' });
  }
});

// Mount Public API Routes
app.use('/api', apiRoutes);

// Mount Admin Management API Routes
app.use('/api/admin', adminRoutes);

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'Grace Touch Massage Platform'
  });
});

// Page Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(rootDir, 'public', 'index.html'));
});

app.get('/book', (req, res) => {
  res.sendFile(path.join(rootDir, 'public', 'book.html'));
});

app.get('/confirmation', (req, res) => {
  res.sendFile(path.join(rootDir, 'public', 'confirmation.html'));
});

app.get('/lookup', (req, res) => {
  res.sendFile(path.join(rootDir, 'public', 'lookup.html'));
});

app.get('/terms', (req, res) => {
  res.sendFile(path.join(rootDir, 'public', 'terms.html'));
});

app.get('/privacy', (req, res) => {
  res.sendFile(path.join(rootDir, 'public', 'privacy.html'));
});

app.get('/admin/login', (req, res) => {
  res.sendFile(path.join(rootDir, 'public', 'admin', 'login.html'));
});

app.get('/admin', requireAdminAuth, (req, res) => {
  res.sendFile(path.join(rootDir, 'public', 'admin', 'index.html'));
});

// 404 Fallback
app.use((req, res) => {
  if (req.accepts('html')) {
    res.status(404).sendFile(path.join(rootDir, 'public', '404.html'));
  } else {
    res.status(404).json({ error: 'Endpoint not found' });
  }
});

// Global 500 Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  if (req.accepts('html')) {
    res.status(500).sendFile(path.join(rootDir, 'public', '500.html'));
  } else {
    res.status(500).json({ error: 'Internal server error', message: err.message });
  }
});

// Start Server (Skip automatic listen in test runner or serverless environments like Vercel)
const isTestEnv = process.env.NODE_ENV === 'test' || process.argv[1]?.includes('test') || process.execArgv.some(a => a.includes('test'));
if (!isTestEnv && !process.env.VERCEL) {
  app.listen(config.port, () => {
    console.log(`🌸 Grace Touch Massage server running on http://localhost:${config.port}`);
    console.log(`📍 Timezone: ${config.business.timezone} | Environment: ${config.env}`);
    schedulerService.start();
  });
}

export default app;
