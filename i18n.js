// Two languages, no library. English text is the key, so a missing translation shows English and never breaks a page.
import { MS } from './ms.js?v=13';

/** Use as a tag: _`Waited ${n} days`, or as a function: _('Dog'). Values are put in once and never searched again. */
export const translator = lang => (s, ...v) => {
  const key = typeof s === 'string' ? s : s.reduce((a, x, i) => a + '{' + (i - 1) + '}' + x);
  return (lang === 'ms' && MS[key] || key).replace(/\{(\d)\}/g, (m, i) => i in v ? v[i] : m);
};

const KEY = 'pawpool-lang', known = l => l === 'ms' || l === 'en';
/** The language in the address (?lang=ms) wins, then the last choice on this device, then English. */
export function getLang() {
  const q = new URLSearchParams(location.search).get('lang'); if (known(q)) return q;
  try { const l = localStorage.getItem(KEY); if (known(l)) return l; } catch {}
  return 'en';
}
export function setLang(l) {
  try { localStorage.setItem(KEY, l); } catch {}
  const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.set('lang', l); history.replaceState(null, '', u); }
}
/** Translates the fixed parts of a page, marked with data-t, and marks the chosen language in the switch. */
export function fillPage(_) {
  const l = getLang(); document.documentElement.lang = l;
  document.querySelectorAll('[data-t]').forEach(e => { e.english ??= e.innerHTML.trim(); e.innerHTML = _(e.english); });
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
}
