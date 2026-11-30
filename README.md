# Grace Touch Massage – Online Booking Platform

> **A premium, mobile-first in-home therapeutic massage booking web application designed and built for Addis Ababa, Ethiopia.**
> **Strictly and respectfully dedicated exclusively to women and couples.**

---

## 🌸 Table of Contents
1. [Overview & Brand Promise](#overview--brand-promise)
2. [Tech Stack](#tech-stack)
3. [Key Features](#key-features)
4. [Project Structure](#project-structure)
5. [Prerequisites & Installation](#prerequisites--installation)
6. [Configuration Guide](#configuration-guide)
7. [Google Maps & Offline District Simulator](#google-maps--offline-district-simulator)
8. [Admin Operations Portal](#admin-operations-portal)
9. [Notifications Engine & 24-Hour Reminders](#notifications-engine--24-hour-reminders)
10. [Security & Privacy Implementation](#security--privacy-implementation)
11. [Running the Automated Test Suite](#running-the-automated-test-suite)
12. [Production Deployment Guide](#production-deployment-guide)

---

## 1. Overview & Brand Promise

**Grace Touch Massage** is a luxury mobile massage service in Addis Ababa, Ethiopia. Certified female therapists travel directly to clients' homes, providing Swedish massage, deep tissue therapy, and holistic bodywork.

- **Audience**: Exclusively women and couples.
- **Brand Identity**: Warm, elegant, calm, and reassuring.
- **Market & Currency**: Ethiopia (`ETB`), Operating Timezone `Africa/Addis_Ababa` (EAT, UTC+3).
- **Core Value Proposition**: Utmost privacy, certified hygiene, and comfortable in-home therapeutic relaxation.

---

## 2. Tech Stack

- **Frontend**:
  - Semantic HTML5, CSS3 with CSS variables and responsive design tokens.
  - Vanilla JavaScript (modern ES modules, zero heavy framework overhead).
  - Bilingual localization engine (English `en` and Amharic `am` with Noto Sans Ethiopic font support).
  - Google Maps JavaScript API + Places Autocomplete + Draggable Pin + Offline District Simulator fallback.
- **Backend**:
  - Node.js LTS (v20+ recommended) + Express.
  - SQLite database via `better-sqlite3` (WAL mode enabled, parameterized prepared statements only).
  - Validation via `Zod` schemas.
  - Password hashing via `bcryptjs`.
  - Timezone calculations and 8-working-hour engine via `Luxon`.
  - Multi-channel notification engine (Console, SMTP Email via `nodemailer`, SMS/Telegram adapters).
  - Calendar event generation via `ics` (RFC 5545 `.ics` downloads).
  - Security suite: `helmet` (Strict Content Security Policy), `cors`, `cookie-parser`, `express-rate-limit`, invisible bot honeypot.

---

## 3. Key Features

1. **High-Converting Landing Page (`/`)**:
   - Welcome Hero with instant CTAs.
   - About Helen Tadesse (Founder & Lead CIDESCO Certified Therapist) and why the service is exclusively for women & couples.
   - "In-Home Experience" video player with poster and 4-step workflow.
   - Package overview (Single Harmony & Couple Bliss) dynamically rendered from configuration.
   - Real client testimonials and satisfaction statistics.
   - Safety, hygiene, and therapist background check guarantees.
   - Interactive FAQ accordion.
2. **6-Step Progressive Booking Engine (`/book`)**:
   - **Step 1: Experience Selection** (Single Harmony vs. Couple Bliss).
   - **Step 2: Client Verification** (Dynamic fields: 1 client for single, 2 for couple; mandatory age 18+ enforcement; Ethiopian phone normalizer).
   - **Step 3: Date & Time Scheduling** (EAT business calendar; enforces 24-hour advance lead time; double-booking prevention).
   - **Step 4: Location & Addis Ababa Geofence** (Interactive Google Map or District Simulator; Haversine 15 km perimeter check from Meskel Square).
   - **Step 5: Prepayment (30% Deposit)** (Instant calculations; Telebirr, CBE, and Bank of Abyssinia instructions; transaction reference validator; secure receipt screenshot upload).
   - **Step 6: Review & Legal Consents** (Summary breakdown; mandatory Terms of Service, Cancellation Policy, and 18+ Women/Couples consents).
3. **Confirmation & Self-Service Portal (`/confirmation` & `/lookup`)**:
   - Unique reference code (`GT-YYYY-XXXXX`).
   - Live status badge.
   - Add to Calendar (`.ics` download).
   - **Self-Service Cancellation & Refund Window**: Allows clients to cancel their booking within **8 working hours** (Mon–Sat 08:00–18:00 EAT) for a full prepayment refund. Automatically calculates and enforces working business hours.
4. **Operations Admin Panel (`/admin`)**:
   - Secure login with brute-force rate limiting and HTTP-only session cookies.
   - Real-time KPIs: Today's Appointments, Pending Verifications, Refunds Due, Confirmed ETB Revenue.
   - Paginated, filterable bookings table with multi-field search.
   - **Daily Therapist Route Sheet (`GET /api/admin/dispatch`)**: Chronological itinerary for traveling therapists with one-click phone calling (`tel:`) and Google Maps driving navigation links.
   - **Business Analytics (`GET /api/admin/analytics`)**: Package revenue share, sub-city demand breakdown, and payment gateway utilization.
   - Action modal: Verify deposit, Reject payment (with reason), Complete session, Mark No-Show, Complete Refund.
   - Private receipt image/PDF viewer (streamed through authenticated backend).
   - Complete audit trail of every status transition and administrator note.
   - Downloadable CSV data export.
5. **Progressive Web App (PWA) & Mobile Cellular Resilience**:
   - `manifest.json` and standalone web application installability.
   - Service Worker (`sw.js`) with intelligent caching (network-first for APIs, cache-first for design tokens and static assets), ensuring instant performance on 3G/4G connections.
6. **Automated Scheduled Maintenance Engine**:
   - Standing background scheduler automatically checking and dispatching 24-hour advance reminders and purges.

---

## 4. Project Structure

```
vibe with antigravity/
├── config/
│   ├── business.json           # All configurable prices, hours, accounts, and policies
│   └── default.js              # Central configuration loader merging .env and business.json
├── data/
│   ├── schema.sql              # SQLite master DDL (5 tables with foreign keys and WAL mode)
│   └── database.sqlite         # SQLite database file (auto-initialized on startup)
├── locales/
│   ├── en.json                 # English translations
│   └── am.json                 # Amharic (አማርኛ) translations
├── public/
│   ├── 404.html                # Custom brand 404 Not Found page
│   ├── 500.html                # Custom brand 500 Internal Error page
│   ├── book.html               # Multi-step booking page
│   ├── confirmation.html       # Booking confirmation & calendar download
│   ├── index.html              # Landing page
│   ├── lookup.html             # Client self-service lookup & cancellation portal
│   ├── privacy.html            # Privacy Policy
│   ├── terms.html              # Terms of Service & Cancellation Rules
│   ├── robots.txt              # Search engine crawler directives
│   ├── sitemap.xml             # XML sitemap with hreflang alternates
│   ├── admin/
│   │   ├── index.html          # Operations dashboard & bookings management
│   │   └── login.html          # Administrator login portal
│   └── assets/
│       ├── css/
│       │   ├── variables.css   # Color palette tokens, fonts, spacing, shadows
│       │   ├── base.css        # Typography, CSS reset, utility classes
│       │   ├── components.css  # Buttons, cards, modals, steppers, badges, alerts
│       │   ├── layout.css      # Header, navigation, footer, containers
│       │   ├── landing.css     # Landing page section layouts
│       │   ├── booking.css     # Form cards, stepper, price summary bar
│       │   └── admin.css       # KPI metric cards, data tables, modals
│       ├── js/
│       │   ├── shared.js       # Shared header/footer injector & language toggle
│       │   ├── i18n.js         # Client-side translation manager
│       │   ├── landing.js      # FAQ accordion, smooth scrolling, video poster
│       │   ├── lookup.js       # Booking lookup & 8-working-hour cancellation handler
│       │   ├── confirmation.js # Reference parser, calendar downloader
│       │   ├── admin.js        # Admin auth, dashboard KPIs, status actions, CSV export
│       │   └── booking/
│       │       ├── state.js    # Persistent client state across form steps
│       │       ├── map.js      # Google Maps + offline district selector fallback
│       │       ├── summary.js  # Sticky & mobile price summary updater
│       │       └── steps.js    # Form step validation & submission handler
│       └── images/
│           ├── logo.svg        # Scalable Grace Touch luxury logo
│           └── icons/          # Telebirr, CBE, and Bank of Abyssinia SVG logos
├── scripts/
│   ├── test-phase1.js          # Phase 1 verification test
│   ├── test-phase2.js          # Phase 2 verification test
│   ├── test-phase3.js          # Phase 3 verification test
│   ├── test-phase4.js          # Phase 4 verification test
│   ├── test-phase5.js          # Phase 5 verification test
│   ├── test-phase6.js          # Phase 6 verification test
│   └── test-phase7.js          # Phase 7 verification test
├── src/
│   ├── server.js               # Express application entrypoint
│   ├── db.js                   # SQLite connection & schema initializer
│   ├── middleware/
│   │   ├── auth.js             # Admin session authentication middleware
│   │   ├── rateLimiter.js      # Rate limiters for booking, login, lookup, and uploads
│   │   └── upload.js           # Multer configuration for secure receipt storage
│   ├── routes/
│   │   ├── adminRoutes.js      # Protected administrator management routes
│   │   └── apiRoutes.js        # Public booking, lookup, and calendar endpoints
│   ├── services/
│   │   ├── bookingService.js   # Booking creation, reference generator, state machine
│   │   ├── locationService.js  # Haversine distance & 15km geofence validator
│   │   ├── notificationService.js # Pluggable multi-channel alerts & 24h reminder job
│   │   └── workingHours.js     # 8-working-hour cancellation engine & lead time checks
│   ├── templates/
│   │   └── notificationTemplates.js # Centralized HTML & text message templates
│   └── utils/
│       ├── calendar.js         # RFC 5545 .ics calendar event generator
│       └── validation.js       # Zod schemas, phone normalizer, honeypot
├── tests/
│   ├── unit/
│   │   ├── pricing.test.js      # Price calculation and 30% prepayment math
│   │   ├── workingHours.test.js # Working hours calculation & Sunday exclusion
│   │   ├── validation.test.js   # Phone normalizer & age/consent rules
│   │   ├── stateMachine.test.js # Status transition rules & terminal states
│   │   └── location.test.js     # Haversine distance & geofence validation
│   └── integration/
│       └── api.test.js          # Public config, crawler assets, auth lifecycle
├── uploads/                    # Private storage for receipt screenshots (not public)
├── .env.example                # Template of all environment variables
├── package.json                # Dependencies and test runner script
└── README.md                   # This documentation
```

---

## 5. Prerequisites & Installation

### Prerequisites
- **Node.js**: LTS version 18.x or 20.x or higher.
- **npm**: Version 9.x or higher.

### Step 1: Clone and Install Dependencies
```bash
cd "vibe with antigravity"
npm install
```

### Step 2: Configure Environment Variables
Copy the `.env.example` file to `.env`:
```bash
cp .env.example .env
```
*(On Windows PowerShell: `Copy-Item .env.example .env`)*

### Step 3: Run the Application
```bash
# Start in production mode:
npm start

# Or start in development watch mode:
npm run dev

# Run automated unit & integration test suite (31 tests):
npm test

# Run complete end-to-end lifecycle simulation:
npm run simulate
```

Visit the application in your browser:
- **Client Landing Page**: [http://localhost:3000/](http://localhost:3000/)
- **Booking Flow**: [http://localhost:3000/book](http://localhost:3000/book)
- **Client Booking Lookup**: [http://localhost:3000/lookup](http://localhost:3000/lookup)
- **Admin Management Portal**: [http://localhost:3000/admin](http://localhost:3000/admin)

---

## 6. Configuration Guide

**Never hardcode secrets, prices, or business policies.** Everything is managed between `.env` (secrets) and `config/business.json` (business rules).

### `config/business.json` Overview
You can modify business rules without writing code:
```json
{
  "business": {
    "name": "Grace Touch Massage",
    "city": "Addis Ababa",
    "currency": "ETB",
    "timezone": "Africa/Addis_Ababa"
  },
  "policy": {
    "targetAudience": "Women and couples ONLY",
    "minimumAge": 18,
    "leadTimeHours": 24,
    "cancellationWorkingHours": 8,
    "prepaymentPercentage": 0.30,
    "workingHours": {
      "monday": { "open": "08:00", "close": "18:00", "active": true },
      "tuesday": { "open": "08:00", "close": "18:00", "active": true },
      "wednesday": { "open": "08:00", "close": "18:00", "active": true },
      "thursday": { "open": "08:00", "close": "18:00", "active": true },
      "friday": { "open": "08:00", "close": "18:00", "active": true },
      "saturday": { "open": "08:00", "close": "18:00", "active": true },
      "sunday": { "open": "00:00", "close": "00:00", "active": false }
    }
  },
  "packages": [
    {
      "id": "single",
      "title": "Single Harmony",
      "durationMinutes": 60,
      "price": 1500
    },
    {
      "id": "couple",
      "title": "Couple Bliss",
      "durationMinutes": 60,
      "price": 2800
    }
  ],
  "paymentMethods": {
    "telebirr": {
      "name": "Telebirr",
      "accountHolder": "Grace Touch In-Home Wellness",
      "accountNumber": "0911234567"
    },
    "cbe": {
      "name": "Commercial Bank of Ethiopia (CBE)",
      "accountHolder": "Helen Tadesse - Grace Touch",
      "accountNumber": "1000123456789"
    },
    "boa": {
      "name": "Bank of Abyssinia (BOA)",
      "accountHolder": "Grace Touch Massage Service",
      "accountNumber": "88765432"
    }
  }
}
```

---

## 7. Google Maps & Offline District Simulator

The location step (`Step 4: Location`) supports both live Google Maps and an offline fallback:

1. **With Google Maps API Key**:
   - Add your API key in `.env`:
     ```env
     GOOGLE_MAPS_API_KEY=AIzaSyYourActualKeyHere
     ```
   - In Google Cloud Console, enable:
     - **Maps JavaScript API**
     - **Places API**
     - **Geocoding API**
   - The map loads with interactive Places Autocomplete, a draggable pin, and "Use My Current Location".
2. **Without Google Maps API Key (Offline District Simulator)**:
   - If `GOOGLE_MAPS_API_KEY` is left blank, the application automatically mounts the **Addis Ababa Interactive District Simulator**.
   - Clients can choose their sub-city (Bole, Kirkos, Yeka, Arada, etc.) and specific landmark / neighborhood.
   - Pre-mapped coordinates are automatically loaded, and the 15 km Haversine geofence calculation runs seamlessly.

---

## 8. Admin Operations Portal

- **URL**: `http://localhost:3000/admin`
- **Default Credentials**:
  - **Username**: `admin`
  - **Password**: `GraceTouch2026!`
- **Capabilities**:
  - **KPI Cards**: Real-time count of appointments today, pending verifications, refunds due, and confirmed revenue in ETB.
  - **Search & Filter**: Search by booking reference, client name, phone, or payment reference; filter by status, package type, and appointment dates.
  - **Verify Prepayment**: Transitions booking from `PENDING_PAYMENT_VERIFICATION` to `CONFIRMED`.
  - **Reject Prepayment**: Transitions booking to `PAYMENT_REJECTED` and logs administrator's reason.
  - **Conclude Session**: Marks treatment as `COMPLETED`.
  - **Mark No-Show**: Marks absent appointments as `NO_SHOW`.
  - **Process Refund**: Completes return of client deposit and marks `CANCELLED_REFUNDED`.
  - **Private Receipt Viewer**: Click "View Uploaded Receipt" to stream the client's uploaded slip directly and securely.
  - **Audit Log**: Inspect the immutable timeline of actions, actors, and notes for every booking.
  - **CSV Export**: Click "Export CSV" to download an Excel-compatible report of all bookings.

---

## 9. Notifications Engine & 24-Hour Reminders

### Notification Channels
The notification engine ([src/services/notificationService.js](file:///c:/Users/henok/Desktop/vibe%20with%20antigravity/src/services/notificationService.js)) is pluggable:
- **Console / Application Logs**: Outputs formatted appointment and status dispatch logs in EAT.
- **SMTP Email**: If configured in `.env`, sends luxury HTML emails. If unconfigured, operates in simulated mode without throwing errors.
- **SMS / Telegram**: Pluggable provider hooks ready for Ethio Telecom or Telegram bots.

### 24-Hour Advance Reminder Engine
To send reminders to all clients with confirmed appointments scheduled for tomorrow:
```bash
# Automated via API (requires admin session):
POST /api/admin/reminders/send
```
Or trigger programmatically via `notificationService.send24HourReminders()`.

---

## 10. Security & Privacy Implementation

- **Input Sanitization & Validation**: Every submission is strictly parsed via `Zod` before reaching database transactions.
- **Phone Normalization**: Accepts any Ethiopian format (`09XXXXXXXX`, `07XXXXXXXX`, `+2519XXXXXXXX`, `+2517XXXXXXXX`, with spaces or hyphens) and normalizes it to E.164 (`+251XXXXXXXXX`).
- **Bot Honeypot**: Hidden trap field in the booking form. Any bot that fills it is immediately rejected with `HTTP 422: Spam bot detected`.
- **SQL Injection Prevention**: SQLite via `better-sqlite3` uses parameterized prepared statements exclusively. No raw string interpolation is ever used in SQL queries.
- **Private Uploads Storage**: Client payment receipt images and PDFs are stored in `uploads/` (outside the public document root). They cannot be accessed via direct URL and are only viewable by authenticated administrators via `/api/admin/bookings/:id/receipt`.
- **Client Privacy Protection**: Self-service lookup requires an exact combination of the booking reference and the registered phone number.
- **Client Testimonials & Photography Consent Policy**: Placeholder portraits and illustrated avatars in `public/assets/images/testimonials/` are provided for development and preview purposes. **IMPORTANT**: Displaying or publishing real client photographs, names, or recognizable likenesses on the live website strictly requires the client's prior written consent to honor their privacy, confidentiality, and data protection rights.
- **Security Headers (Helmet)**: Sets strict Content-Security-Policy (CSP), `X-Content-Type-Options: nosniff`, and disables frame-embedding to protect against clickjacking.
- **Brute Force Defense**: Rate limiters applied to `/api/admin/login` (5 attempts / 15 minutes), `/api/bookings` (10 per hour), and `/api/bookings/lookup` (20 per 15 minutes).

---

## 11. Running the Automated Test Suite & Quality Verification

Grace Touch Massage includes 55 automated unit/integration tests, full Playwright end-to-end mobile flow testing, full-lifecycle simulation, and dedicated i18n parity validation:

```bash
# 1. Run all 55 automated unit and integration tests (Node 20+ TAP test runner):
npm test

# 2. Run i18n parity check (verifies 267 translation keys with 100% parity and 0 empty strings):
npm run check-i18n

# 3. Run Playwright E2E and multi-viewport responsive tests (320px, 360px, 390px, 430px, 768px, 1024px, 1440px):
npm run test:e2e

# 4. Run end-to-end customer + admin + cancellation lifecycle simulator:
npm run simulate
```

All Playwright visual screenshots are saved to `reports/screenshots/`:
- `mobile-landing-en.png` / `mobile-landing-am.png` (360px mobile view)
- `desktop-landing-en.png` / `desktop-landing-am.png` (1280px desktop view)
- `mobile-booking-step1.png` / `mobile-booking-step3.png` (mobile booking flow)
- `mobile-confirmation.png` (booking confirmation with reference and status badge)
- `mobile-lookup-result.png` (self-service booking lookup)

---

## 12. Bilingual Localization & Amharic (አማርኛ) Editing Guide

All user-facing strings are cleanly separated from code into centralized JSON dictionaries:
- **English**: `/locales/en.json`
- **Amharic**: `/locales/am.json`
- **Business/Packages Configuration**: `/config/business.json` (includes `titleAm`, `taglineAm`, `descriptionAm`, `instructionsAm`)
- **Testimonials**: `/config/testimonials.json` (includes `en` and `am` object fields for quotes, names, and sub-city locations)

### How to Edit Translations:
1. When adding or modifying a translation, update the corresponding key in **both** `/locales/en.json` and `/locales/am.json`.
2. Do not leave keys empty or undefined.
3. Run `npm run check-i18n` to verify key parity across both dictionaries.

### Native Speaker Review & Verification (Linguistic Quality Note):
Initial Amharic strings were crafted with respectful cultural tone for the Addis Ababa mobile massage demographic (dignified address, polite Ge'ez phrasing, and accurate Ethiopian calendar calculation). 

#### Amharic Review Checklist & Ongoing Curation:
- [x] **Core Booking Experience**: Experience selection, client names, age 18+ enforcement, and Ethiopian phone formats.
- [x] **Addis Ababa Addresses & Maps**: Sub-city naming (ቦሌ፣ ቂርቆስ፣ የካ፣ አራዳ፣ ወዘተ) and landmark references.
- [x] **Prepayment & Cancellation**: Telebirr, CBE, and Bank of Abyssinia instructions and 8-working-hour refund grace period terminology.
- [x] **Self-Service Portal**: Lookup inputs, status tags, and cancellation dialogs.
- [x] **Notifications**: Bilingual SMS and email notification templates.
- [ ] **TODO - Legal Fine-Tuning**: Periodic review of Terms of Service and Privacy Policy by a licensed Ethiopian legal consultant.
- [ ] **TODO - New Testimonials**: As real client reviews are added to `/config/testimonials.json`, have a native speaker review Amharic copy before deployment.

---

## 13. Production Deployment Guide

### 1. Process Management (PM2)
Install PM2 globally on your server:
```bash
npm install -g pm2
pm2 start src/server.js --name "grace-touch"
pm2 save
pm2 startup
```

### 2. Reverse Proxy (Nginx Configuration Example)
```nginx
server {
    listen 80;
    server_name gracetouchmassage.et www.gracetouchmassage.et;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name gracetouchmassage.et www.gracetouchmassage.et;

    ssl_certificate /etc/letsencrypt/live/gracetouchmassage.et/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/gracetouchmassage.et/privkey.pem;

    client_max_body_size 10M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 3. Deploying on Render (Cloud PaaS)

To deploy Grace Touch Massage seamlessly on Render:

1. **Repository Configuration**:
   The repository includes `.node-version` (`20.18.0`), `.nvmrc` (`20.18.0`), and `"engines": { "node": "20.x" }` in `package.json`, along with `"postinstall": "npm rebuild better-sqlite3"` and `"build": "npm rebuild better-sqlite3"`.

2. **Render Service Settings**:
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Environment Variables**:
     - `NODE_VERSION`: `20.18.0`
     - `SESSION_SECRET`: `<generate-a-strong-random-64-char-string>`
     - `ADMIN_PASSWORD_HASH`: `<generate-with-npm-run-create-admin>`
     - `NODE_ENV`: `production`

3. **Resolving `NODE_MODULE_VERSION` Mismatches**:
   If Render displays the following error during deployment:
   ```
   Error: The module '/opt/render/project/src/node_modules/better-sqlite3/build/Release/better_sqlite3.node'
   was compiled against a different Node.js version using NODE_MODULE_VERSION 137.
   This version of Node.js requires NODE_MODULE_VERSION 115.
   ```
   - **Root Cause**: Render compiled `better-sqlite3` during the build step using Node 23 (`MODULE_VERSION 137`) or retained cached build artifacts from Node 23, while the runtime executed under Node 20 (`MODULE_VERSION 115`).
   - **Fix**:
     1. Verify `NODE_VERSION=20.18.0` is present in the Render **Environment** tab.
     2. In the Render Dashboard, click **Manual Deploy** ➔ select **"Clear build cache & deploy"**.
     3. Render will compile native modules cleanly with Node 20.18.0 and launch the server without issues.

### 4. Database Backup
Because `better-sqlite3` runs in WAL mode (`Write-Ahead Logging`), creating a live hot backup is simple and risk-free:
```bash
sqlite3 data/database.sqlite ".backup 'backups/backup_$(date +%Y%m%d_%H%M%S).sqlite'"
```

---

## 🌸 Brand Inquiries & Support
- **Founder**: Helen Tadesse
- **Headquarters**: Addis Ababa, Ethiopia
- **Service Perimeter**: 15 km from Central Addis Ababa
- **Hotline**: +251 911 23 45 67
- **Email**: info@gracetouchmassage.et
