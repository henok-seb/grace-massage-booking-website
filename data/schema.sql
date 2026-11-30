-- ============================================================================
-- Grace Touch Massage - SQLite Database Schema
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Administrators Table
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  email TEXT,
  role TEXT DEFAULT 'admin',
  failed_attempts INTEGER DEFAULT 0,
  locked_until DATETIME DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_login DATETIME
);

-- 2. Bookings Master Table
CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT UNIQUE NOT NULL,
  package_type TEXT NOT NULL,          -- 'single' | 'couple'
  package_title TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  total_price REAL NOT NULL,
  prepayment_amount REAL NOT NULL,
  remaining_balance REAL NOT NULL,
  currency TEXT DEFAULT 'ETB',
  status TEXT NOT NULL,               -- 'PENDING_PAYMENT_VERIFICATION', 'CONFIRMED', 'COMPLETED', etc.
  service_date TEXT NOT NULL,          -- 'YYYY-MM-DD'
  service_time TEXT NOT NULL,          -- 'HH:MM' (in EAT)
  service_datetime_utc DATETIME NOT NULL,
  phone TEXT NOT NULL,                 -- Normalized Ethiopian phone, e.g. '+251911234567'
  email TEXT,
  special_notes TEXT,
  address_formatted TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  subcity TEXT NOT NULL,
  building_details TEXT,
  landmark TEXT,
  floor_apartment TEXT,
  payment_method TEXT NOT NULL,        -- 'telebirr' | 'cbe' | 'boa'
  payment_reference TEXT NOT NULL,
  payment_receipt_path TEXT,           -- Relative path in /uploads
  payment_verified_at DATETIME,
  payment_rejection_reason TEXT,
  cancellation_reason TEXT,
  cancelled_at DATETIME,
  refunded_at DATETIME,
  refund_notes TEXT,
  internal_notes TEXT,
  reminder_sent INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Clients Receiving Treatment Table (1 for single, 2 for couple)
CREATE TABLE IF NOT EXISTS booking_clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  person_number INTEGER NOT NULL,      -- 1 or 2
  full_name TEXT NOT NULL,
  age INTEGER NOT NULL,                -- >= 18
  gender TEXT
);

-- 4. Audit Trail Log Table
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  actor TEXT NOT NULL,                 -- 'client' | 'admin' | 'system'
  action TEXT NOT NULL,                -- 'CREATED', 'STATUS_CHANGE', 'NOTE_ADDED', etc.
  from_status TEXT,
  to_status TEXT,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 5. Payment Transaction References Table (Enforces uniqueness per reference)
CREATE TABLE IF NOT EXISTS payment_references (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  method TEXT NOT NULL,
  reference_number TEXT UNIQUE NOT NULL,
  booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indices for high performance queries
CREATE INDEX IF NOT EXISTS idx_bookings_reference ON bookings(reference);
CREATE INDEX IF NOT EXISTS idx_bookings_phone ON bookings(phone);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_service_date ON bookings(service_date);
CREATE INDEX IF NOT EXISTS idx_bookings_service_datetime ON bookings(service_datetime_utc);
CREATE INDEX IF NOT EXISTS idx_booking_clients_booking_id ON booking_clients(booking_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_booking_id ON audit_logs(booking_id);
CREATE INDEX IF NOT EXISTS idx_payment_references_ref ON payment_references(reference_number);
