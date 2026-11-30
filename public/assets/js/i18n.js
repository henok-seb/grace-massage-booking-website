/**
 * Grace Touch Massage - Client-side Internationalization (i18n) Engine
 * Supports English (en) and Amharic (am)
 * Features:
 * - Automatic browser language detection (defaults to Amharic if browser is am-ET)
 * - Ethiopian calendar date conversion algorithm (Geez / Ethiopian calendar)
 * - Currency and Intl formatting
 * - HTML tagging support: [data-i18n], [data-i18n-placeholder], [data-i18n-aria], [data-i18n-title]
 * - Parametric interpolation: {step}, {total}, etc.
 */

class I18nManager {
  constructor() {
    const browserLang = (typeof navigator !== 'undefined' ? (navigator.language || navigator.userLanguage || '') : '').toLowerCase();
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('gt_lang') : null;
    this.currentLang = stored || (browserLang.startsWith('am') ? 'am' : 'en');
    this.translations = {};
    this.listeners = [];
  }

  async init() {
    try {
      const [enRes, amRes] = await Promise.all([
        fetch('/locales/en.json?v=2'),
        fetch('/locales/am.json?v=2')
      ]);

      if (enRes.ok) this.translations.en = await enRes.json();
      if (amRes.ok) this.translations.am = await amRes.json();
    } catch (err) {
      console.warn('Could not load locale files dynamically, falling back to default:', err);
    }

    this.applyLanguage(this.currentLang);
  }

  t(path, fallback = '', params = {}) {
    if (!path) return fallback;
    const keys = path.split('.');
    let current = this.translations[this.currentLang];

    for (const key of keys) {
      if (current && current[key] !== undefined) {
        current = current[key];
      } else {
        // Fallback to English if translation missing
        let enCurrent = this.translations.en;
        for (const k of keys) {
          if (enCurrent && enCurrent[k] !== undefined) {
            enCurrent = enCurrent[k];
          } else {
            return this.interpolate(fallback || path, params);
          }
        }
        return this.interpolate(enCurrent, params);
      }
    }

    return this.interpolate(current, params);
  }

  interpolate(text, params) {
    if (typeof text !== 'string' || !params || Object.keys(params).length === 0) {
      return text;
    }
    return text.replace(/\{(\w+)\}/g, (_, key) => {
      return params[key] !== undefined ? params[key] : `{${key}}`;
    });
  }

  setLanguage(lang) {
    if (lang !== 'en' && lang !== 'am') return;
    this.currentLang = lang;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('gt_lang', lang);
    }
    if (typeof document !== 'undefined') {
      document.cookie = `gt_lang=${lang}; path=/; max-age=31536000; SameSite=Lax`;
    }
    this.applyLanguage(lang);
    this.listeners.forEach((fn) => fn(lang));
  }

  onLanguageChange(callback) {
    if (typeof callback === 'function') {
      this.listeners.push(callback);
    }
  }

  applyLanguage(lang) {
    if (typeof document === 'undefined') return;

    document.documentElement.lang = lang;
    if (lang === 'am') {
      document.body.style.fontFamily = 'var(--font-amharic)';
    } else {
      document.body.style.fontFamily = 'var(--font-body)';
    }

    // Process [data-i18n] for text / html (never overwrite with key name if translation missing)
    const elements = document.querySelectorAll('[data-i18n]');
    elements.forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const translation = this.t(key);
      if (translation && typeof translation === 'string' && translation !== key) {
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
          el.placeholder = translation;
        } else {
          el.innerHTML = translation;
        }
      }
    });

    // Process [data-i18n-placeholder]
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      const translation = this.t(key);
      if (translation && typeof translation === 'string' && translation !== key) {
        el.placeholder = translation;
      }
    });

    // Process [data-i18n-aria]
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria');
      const translation = this.t(key);
      if (translation && typeof translation === 'string' && translation !== key) {
        el.setAttribute('aria-label', translation);
      }
    });

    // Process [data-i18n-title]
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      const translation = this.t(key);
      if (translation && typeof translation === 'string' && translation !== key) {
        el.setAttribute('title', translation);
      }
    });

    // Update active class on all language switcher buttons in header and mobile drawer
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-lang') === lang);
    });
  }

  /**
   * Currency formatter: '1,500 ETB' (EN) or '1,500 ብር' (AM)
   */
  formatCurrency(amount, lang = this.currentLang) {
    const num = Number(amount) || 0;
    const formattedNum = num.toLocaleString('en-US');
    if (lang === 'am') {
      return `${formattedNum} ብር`;
    }
    return `${formattedNum} ETB`;
  }

  /**
   * Convert Gregorian Date to Ethiopian Calendar Date
   * Uses precise astronomical Julian Day Number (JDN) epoch formula
   */
  toEthiopianDate(dateInput) {
    try {
      const d = new Date(dateInput);
      if (isNaN(d.getTime())) return null;

      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      const day = d.getDate();

      const a = Math.floor((14 - month) / 12);
      const y = year + 4800 - a;
      const m = month + 12 * a - 3;
      const jdn = day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;

      const ethJdn = jdn - 1723856;
      const ethYear = Math.floor((4 * ethJdn + 3) / 1461);
      const remainder = ethJdn - Math.floor((1461 * ethYear) / 4);
      const ethMonth = Math.floor(remainder / 30) + 1;
      const ethDay = (remainder % 30) + 1;

      const ethMonthsAm = [
        '', 'መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት',
        'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜ'
      ];
      const ethMonthsEn = [
        '', 'Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit',
        'Megabit', 'Miyazya', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'
      ];

      return {
        year: ethYear,
        month: ethMonth,
        day: ethDay,
        monthNameAm: ethMonthsAm[ethMonth] || '',
        monthNameEn: ethMonthsEn[ethMonth] || '',
        formattedAm: `${ethMonthsAm[ethMonth]} ${ethDay} ቀን ${ethYear} ዓ.ም.`,
        formattedEn: `${ethMonthsEn[ethMonth]} ${ethDay}, ${ethYear}`
      };
    } catch {
      return null;
    }
  }

  /**
   * Comprehensive bilingual Date Formatter
   * Shows Ethiopian date alongside Gregorian date if requested
   */
  formatDate(dateInput, lang = this.currentLang, showEthiopian = true) {
    try {
      const d = new Date(dateInput);
      if (isNaN(d.getTime())) return String(dateInput);

      const gregStr = d.toLocaleDateString(lang === 'am' ? 'am-ET' : 'en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      if (!showEthiopian) return gregStr;

      const eth = this.toEthiopianDate(d);
      if (!eth) return gregStr;

      if (lang === 'am') {
        return `${eth.formattedAm} (${gregStr})`;
      }
      return `${gregStr} (${eth.formattedEn})`;
    } catch {
      return String(dateInput);
    }
  }
}

export const i18n = new I18nManager();
