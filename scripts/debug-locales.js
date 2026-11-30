import { chromium } from 'playwright';

async function testLocalesInBrowser() {
  const executablePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const browser = await chromium.launch({ executablePath, headless: true });
  const page = await browser.newPage();

  page.on('console', msg => console.log('PAGE LOG:', msg.type(), msg.text()));

  await page.goto('https://grace-massage-booking-website.onrender.com/', { waitUntil: 'load' });
  await page.waitForTimeout(3000);

  const result = await page.evaluate(async () => {
    try {
      const en = await fetch('/locales/en.json');
      const enText = await en.text();
      let enJson = null;
      try { enJson = JSON.parse(enText); } catch (e) { }

      return {
        enStatus: en.status,
        enContentType: en.headers.get('content-type'),
        enLength: enText.length,
        hasFaqTitleInJson: enJson?.faq?.title,
        faqTitleInDOM: document.querySelector('[data-i18n="faq.title"]')?.innerHTML,
        ctaTitleInDOM: document.querySelector('[data-i18n="cta.title"]')?.innerHTML
      };
    } catch (err) {
      return { error: err.message };
    }
  });

  console.log('Result:', result);
  await browser.close();
}

testLocalesInBrowser().catch(console.error);
