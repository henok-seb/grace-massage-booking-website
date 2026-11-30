/**
 * Grace Touch Massage - SQLite Database Layer via better-sqlite3
 */

import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import config from '../config/default.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Ensure database directory exists
const dbDir = path.dirname(config.db.path);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Ensure secure uploads directory exists
if (!fs.existsSync(config.upload.dir)) {
  fs.mkdirSync(config.upload.dir, { recursive: true });
}

export const db = new Database(config.db.path);

// Performance & Integrity Pragmas
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('synchronous = NORMAL');

// Initialize Schema
export function initDatabase() {
  const schemaPath = path.join(rootDir, 'data', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  db.exec(schemaSql);

  // Safe schema migrations
  const bookingCols = db.prepare(`PRAGMA table_info(bookings)`).all();
  if (!bookingCols.some(c => c.name === 'reminder_sent')) {
    db.exec(`ALTER TABLE bookings ADD COLUMN reminder_sent INTEGER DEFAULT 0`);
  }
  if (!bookingCols.some(c => c.name === 'language')) {
    db.exec(`ALTER TABLE bookings ADD COLUMN language TEXT DEFAULT 'en'`);
  }

  const adminCols = db.prepare(`PRAGMA table_info(admins)`).all();
  if (!adminCols.some(c => c.name === 'failed_attempts')) {
    db.exec(`ALTER TABLE admins ADD COLUMN failed_attempts INTEGER DEFAULT 0`);
  }
  if (!adminCols.some(c => c.name === 'locked_until')) {
    db.exec(`ALTER TABLE admins ADD COLUMN locked_until DATETIME DEFAULT NULL`);
  }

  // Seed administrator if configured via environment variables and not present
  if (config.admin.username && config.admin.passwordHash) {
    const adminCheck = db.prepare('SELECT id FROM admins WHERE username = ?').get(config.admin.username);
    if (!adminCheck) {
      db.prepare(`
        INSERT INTO admins (username, password_hash, email, role)
        VALUES (?, ?, ?, 'admin')
      `).run(
        config.admin.username,
        config.admin.passwordHash,
        config.smtp.adminEmail || 'admin@gracetouchmassage.et'
      );
    }
  }
}

// Auto-initialize when imported
initDatabase();

export default db;
