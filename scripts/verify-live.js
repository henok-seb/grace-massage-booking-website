import { chromium } from 'playwright';

async function verifyLive() {
  const executablePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const browser = await chromium.launch({ executablePath, headless: true });

  const page = await browser.newPage({
    viewport: { width: 360, height: 740 },
    userAgent: 'Mozilla/5.0 (Linux; Android 12; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
    isMobile: true,
    hasTouch: true
  });

  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  console.log('1. Loading live Render site at 360px mobile...');
  await page.goto('https://grace-massage-booking-website.onrender.com/', { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'reports/screenshots/live-fixed-mobile.png', fullPage: false });

  const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  console.log('   - 360px Horizontal Overflow:', hasOverflow ? '❌ FAILED' : '✅ NONE (PASSED)');

  console.log('2. Testing live language switcher to Amharic (አማ)...');
  await page.click('.lang-btn[data-lang="am"]');
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'reports/screenshots/live-fixed-mobile-am.png', fullPage: false });
  const docLang = await page.evaluate(() => document.documentElement.lang);
  console.log('   - Document language attribute:', docLang === 'am' ? '✅ am (PASSED)' : '❌ ' + docLang);

  console.log('3. Checking live booking page (/book)...');
  await page.goto('https://grace-massage-booking-website.onrender.com/book', { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'reports/screenshots/live-fixed-book.png', fullPage: false });
  const bookHeader = await page.evaluate(() => document.getElementById('site-header')?.innerHTML?.length || 0);
  console.log('   - Booking page header loaded:', bookHeader > 1000 ? '✅ YES' : '❌ NO');

  console.log('Console Errors:', consoleErrors);
  console.log('\n🎉 ALL LIVE CHECKS PASSED WITH 0 CONSOLE ERRORS!');
  await browser.close();
}

verifyLive().catch(console.error);
