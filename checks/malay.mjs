// Opens every page in both languages in a pretend browser and lists any text that did not change. Needs jsdom, like checks/ui.mjs
import { JSDOM } from 'jsdom'; import fs from 'node:fs';
const root = new URL('../', import.meta.url).pathname, dom = new JSDOM(fs.readFileSync(root + 'index.html', 'utf8'), { url: 'https://example.test/', pretendToBeVisual: true }), w = dom.window;
for (const k of ['document', 'localStorage', 'location', 'history', 'HTMLElement', 'Event']) globalThis[k] = w[k];
globalThis.addEventListener = w.addEventListener.bind(w); globalThis.scrollTo = () => {}; globalThis.fetch = async p => ({ json: async () => JSON.parse(fs.readFileSync(root + p, 'utf8')) });
w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; };
await import(root + 'app.js'); const $ = s => document.querySelector(s), wait = () => new Promise(r => setTimeout(r, 20)); let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m); };
const submit = s => $(s).dispatchEvent(new w.Event('submit', { cancelable: true, bubbles: true })), lang = l => $(`[data-lang=${l}]`).click();
const seen = () => { const t = new Set(), it = document.createTreeWalker(document.body, 4); while (it.nextNode()) { const s = it.currentNode.data.trim(); if (/[a-z]{3}/i.test(s) && !['SCRIPT', 'STYLE'].includes(it.currentNode.parentNode.nodeName)) t.add(s); } document.querySelectorAll('[aria-label],[alt]').forEach(e => t.add(e.getAttribute('aria-label') || e.alt)); return t; };
// give, wait some weeks, and list a pet twice over the limit, so that every kind of text is on a page
submit('#give'); $('#ok').click(); $('#give').elements.m.checked = true; submit('#give'); const pay = seen(); $('#ok').click(); lang('ms'); submit('#give'); const bayar = seen(), kept = [...pay].filter(t => bayar.has(t) && /pretend|Pay |Your gift|Card|Cancel|Test a/.test(t)); ok(!kept.length && /Bayar RM25/.test($('#dlg').textContent), 'checkout is in Malay'); $('#ok').click(); console.log($('#toast').textContent); lang('en');
for (let i = 0; i < 6; i++) $('#wk').click(); $('[data-chk]').click();
location.hash = '#home'; await wait(); submit('#give'); $('#ok').click();
for (let i = 0; i < 8; i++) { location.hash = '#add'; await wait(); $('#add').elements.rescuer.selectedIndex = 1; submit('#add'); await wait(); }
const names = new Set(JSON.parse(localStorage.getItem('pawpool-demo-2')).pets.map(p => p.name)), same = /^(PawPool|English|Bahasa Melayu|Language \/ Bahasa|DuitNow QR|PetFinder\.my|Main|Kedai Kucing.*|Rumah Ekor.*|Subang Second.*|Ipoh Paw.*|0\.5|)$/;
for (const h of ['pool', 'add', 'home', 'sponsor', 'ledger', 'how']) {
  location.hash = '#' + h; await wait(); lang('en'); const a = seen(); lang('ms'); const b = seen(), left = [...a].filter(t => b.has(t) && !names.has(t) && !same.test(t));
  ok(!left.length, `${h}: ${b.size} texts, all in Malay` + (left.length ? ' EXCEPT ' + JSON.stringify(left) : '')); ok(!/NaN|undefined|\{\d\}/.test($('#main').textContent), h + ': no broken values'); if (process.argv[2]) console.log([...b].join(' | '));
}
location.hash = '#add'; await wait(); const f = () => $('#add').elements; f().name.value = 'Comel'; f().species.value = 'cat'; f().age.value = 7; $('#add').oninput({ target: $('#add') }); const cost = $('#fc .big').textContent; lang('en');
ok(f().name.value === 'Comel' && f().species.value === 'cat' && f().age.value === '7' && $('#fc .big').textContent === cost, 'typed values stay when the language changes');
lang('ms'); ok(document.documentElement.lang === 'ms' && localStorage.getItem('pawpool-lang') === 'ms' && /Tabung/.test($('#nav').textContent), 'choice is saved'); console.log(document.title);
console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
