// One preference for every page. Explicit URLs override the saved preference.
(() => {
  const key = 'branbed-language';
  const valid = value => value === 'ja' || value === 'en';
  const explicit = new URL(location.href).searchParams.get('lang');
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  let active = valid(explicit) ? explicit : valid(saved) ? saved
    : (navigator.language || 'ja').toLowerCase().startsWith('ja') ? 'ja' : 'en';

  const textNodes = [...document.querySelectorAll('[data-en]')].map(el => ({el, ja: el.textContent, en: el.dataset.en}));
  const labels = [...document.querySelectorAll('[data-en-label]')].map(el => ({el, ja: el.getAttribute('aria-label'), en: el.dataset.enLabel}));
  const meta = [...document.querySelectorAll('[data-en-content]')].map(el => ({el, ja: el.getAttribute('content'), en: el.dataset.enContent}));
  const controls = [...document.querySelectorAll('[data-language]')];
  const languageGroup = document.querySelector('#language-switch');
  const internal = [...document.querySelectorAll('a[href^="/"]')];

  function apply(lang, updateUrl = false) {
    if (!valid(lang)) return;
    active = lang;
    document.documentElement.lang = lang;
    document.documentElement.dataset.language = lang;
    textNodes.forEach(({el,ja,en}) => el.textContent = lang === 'en' ? en : ja);
    labels.forEach(({el,ja,en}) => el.setAttribute('aria-label', lang === 'en' ? en : ja));
    meta.forEach(({el,ja,en}) => el.setAttribute('content', lang === 'en' ? en : ja));
    controls.forEach(el => el.setAttribute('aria-pressed', String(el.dataset.language === lang)));
    languageGroup?.setAttribute('aria-label',lang === 'en'?'Language':'表示言語');
    internal.forEach(el => {
      const url = new URL(el.getAttribute('href'),location.origin);
      if (url.origin !== location.origin) return;
      url.searchParams.set('lang',lang);
      el.setAttribute('href',url.pathname+url.search+url.hash);
    });
    try { localStorage.setItem(key,lang); } catch {}
    if (updateUrl) {
      const url = new URL(location.href);
      url.searchParams.set('lang',lang);
      history.replaceState(history.state,'',url.href);
    }
    window.dispatchEvent(new CustomEvent('branbed-language-change',{detail:{language:lang}}));
  }
  window.branbedLanguage = {get:()=>active, t:(ja,en)=>active === 'en' ? en : ja};
  controls.forEach(el => el.addEventListener('click',()=>apply(el.dataset.language,true)));
  apply(active);
})();
