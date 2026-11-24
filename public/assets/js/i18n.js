/**
 * Grace Touch Massage - Client-side Internationalization (i18n)
 * Supports English (en) and Amharic (am)
 */

class I18nManager {
  constructor() {
    this.currentLang = localStorage.getItem('gt_lang') || 'en';
    this.translations = {};
    this.listeners = [];
  }

  async init() {
    try {
      const [enRes, amRes] = await Promise.all([
        fetch('/locales/en.json'),
        fetch('/locales/am.json')
      ]);

      if (enRes.ok) this.translations.en = await enRes.json();
      if (amRes.ok) this.translations.am = await amRes.json();
    } catch (err) {
      console.warn('Could not load locale files dynamically, falling back to default:', err);
    }

    this.applyLanguage(this.currentLang);
  }

  t(path, fallback = '') {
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
            return fallback || path;
          }
        }
        return enCurrent;
      }
    }
    return current;
  }

  setLanguage(lang) {
    if (lang !== 'en' && lang !== 'am') return;
    this.currentLang = lang;
    localStorage.setItem('gt_lang', lang);
    this.applyLanguage(lang);
    this.listeners.forEach(fn => fn(lang));
  }

  onLanguageChange(callback) {
    this.listeners.push(callback);
  }

  applyLanguage(lang) {
    document.documentElement.lang = lang;
    if (lang === 'am') {
      document.body.style.fontFamily = "var(--font-amharic)";
    } else {
      document.body.style.fontFamily = "var(--font-body)";
    }

    const elements = document.querySelectorAll('[data-i18n]');
    elements.forEach(el => {
      const key = el.getAttribute('data-i18n');
      const translation = this.t(key);
      if (translation) {
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
          el.placeholder = translation;
        } else {
          el.innerHTML = translation;
        }
      }
    });

    // Update active state in UI language selectors
    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-lang') === lang);
    });
  }
}

export const i18n = new I18nManager();
