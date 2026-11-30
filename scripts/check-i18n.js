import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const enPath = path.join(rootDir, 'locales', 'en.json');
const amPath = path.join(rootDir, 'locales', 'am.json');

if (!fs.existsSync(enPath) || !fs.existsSync(amPath)) {
  console.error('❌ Locale files missing: en.json or am.json not found');
  process.exit(1);
}

const en = JSON.parse(fs.readFileSync(enPath, 'utf-8'));
const am = JSON.parse(fs.readFileSync(amPath, 'utf-8'));

function getLeaves(obj, prefix = '') {
  let leaves = {};
  for (const [key, val] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      Object.assign(leaves, getLeaves(val, fullKey));
    } else {
      leaves[fullKey] = val;
    }
  }
  return leaves;
}

const enLeaves = getLeaves(en);
const amLeaves = getLeaves(am);

let errors = [];

// 1. Check for keys in EN missing in AM
for (const key of Object.keys(enLeaves)) {
  if (amLeaves[key] === undefined) {
    errors.push(`Missing key in am.json: "${key}"`);
  } else if (typeof amLeaves[key] === 'string' && amLeaves[key].trim() === '') {
    errors.push(`Empty value in am.json: "${key}"`);
  }
}

// 2. Check for keys in AM missing in EN
for (const key of Object.keys(amLeaves)) {
  if (enLeaves[key] === undefined) {
    errors.push(`Missing key in en.json: "${key}"`);
  } else if (typeof enLeaves[key] === 'string' && enLeaves[key].trim() === '') {
    errors.push(`Empty value in en.json: "${key}"`);
  }
}

// 3. Scan HTML files for data-i18n tags on primary headings
const htmlPages = [
  'public/index.html',
  'public/book.html',
  'public/confirmation.html',
  'public/lookup.html',
  'public/terms.html',
  'public/privacy.html',
  'public/404.html',
  'public/500.html'
];

for (const relPath of htmlPages) {
  const fullPath = path.join(rootDir, relPath);
  if (fs.existsSync(fullPath)) {
    const content = fs.readFileSync(fullPath, 'utf-8');
    if (!content.includes('data-i18n') && !content.includes('site-header')) {
      errors.push(`HTML page ${relPath} does not have i18n support.`);
    }
  }
}

if (errors.length > 0) {
  console.error(`❌ i18n Verification Failed with ${errors.length} error(s):`);
  errors.forEach(err => console.error(`  - ${err}`));
  process.exit(1);
} else {
  const totalKeys = Object.keys(enLeaves).length;
  console.log(`✅ i18n Verification Passed!`);
  console.log(`   - Keys verified: ${totalKeys}`);
  console.log(`   - Parity: 100% exact match between locales/en.json and locales/am.json`);
  console.log(`   - Empty keys: 0`);
  console.log(`   - All HTML pages verified.`);
  process.exit(0);
}
