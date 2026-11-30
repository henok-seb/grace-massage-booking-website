/**
 * Grace Touch Massage - Centralized Configuration Loader
 * Combines business.json and environment variables
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const businessConfigPath = path.join(rootDir, 'config', 'business.json');
let businessData = {};

try {
  const raw = fs.readFileSync(businessConfigPath, 'utf-8');
  businessData = JSON.parse(raw);
} catch (err) {
  console.error('Failed to load config/business.json:', err);
  process.exit(1);
}

// Production Environment Validation
if (process.env.NODE_ENV === 'production') {
  if (!process.env.SESSION_SECRET || !process.env.ADMIN_PASSWORD_HASH) {
    console.error('❌ FATAL: Production startup requires SESSION_SECRET and ADMIN_PASSWORD_HASH environment variables.');
    process.exit(1);
  }
}

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  appUrl: process.env.APP_URL || '',
  sessionSecret: process.env.SESSION_SECRET || (process.env.NODE_ENV === 'test' ? 'test-secret-key' : 'dev-secret-grace-touch-change-in-prod'),
  admin: {
    username: process.env.ADMIN_USERNAME || 'admin',
    passwordHash: process.env.ADMIN_PASSWORD_HASH || ''
  },
  googleMaps: {
    apiKey: process.env.GOOGLE_MAPS_API_KEY || ''
  },
  db: {
    path: process.env.VERCEL
      ? '/tmp/database.sqlite'
      : path.resolve(rootDir, process.env.DATABASE_PATH || 'data/database.sqlite')
  },
  upload: {
    dir: process.env.VERCEL
      ? '/tmp/uploads'
      : path.resolve(rootDir, process.env.UPLOAD_DIR || 'uploads'),
    maxSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB || '5', 10)
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || '"Grace Touch Massage" <bookings@gracetouchmassage.et>',
    adminEmail: process.env.NOTIFY_ADMIN_EMAIL || 'admin@gracetouchmassage.et'
  },
  ...businessData
};

export default config;
