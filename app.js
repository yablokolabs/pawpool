// The _ tag shows a text in the chosen language. The English words are the key; the Malay is in ms.js.
import * as E from './engine.js?v=12';
import { seedPets, RESCUERS, NEWCOMERS, newcomer, pickCoat, avatar } from './pets.js?v=12';
import { translator, getLang, setLang, fillPage } from './i18n.js?v=12';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rm = (v, d = 0) => 'RM' + Number(v).toLocaleString('en-MY', { minimumFractionDigits: d, maximumFractionDigits: d });
const rs = s => rm(s / 100, s % 100 ? 2 : 0);
const pc = (v, d = 0) => (v * 100).toFixed(d) + '%';
let _ = translator(getLang());
const days = n => { n = Math.round(n); return n === 1 ? _`1 day` : _`${n} days`; };
const KEY = 'pawpool-demo-2';
let M, MX, S;

// ---- state ----------------------------------------------------------------
function fresh() {
  const L = E.newLedger();
  [['Aisyah', 50], ['Wei Ling', 25], ['A friend', 100], ['Kumar', 30], ['Year 5 Cempaka', 120], ['Farah', 20], ['Jason', 60]].forEach(([name, a], i) => E.addGift(L, { id: 's' + i, name, rm: a, day: -20 + i * 2 }));
  E.addGift(L, { id: 'r0', name: 'Safety reserve (demo grant)', rm: 2400, kind: 'reserve', day: -21 });
  return { v: 1, day: 0, pets: seedPets(), L, seq: 1, home: [], review: [], mine: [], sponsor: { name: 'Kedai Kucing (demo)', left: 30000, ratio: 1, on: true }, costs: { ...E.DEFAULT_COSTS }, recent: [] };
}
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) { s.review.forEach(r => { const m = typeof r.why === 'string' && r.why.match(/^Photo looks like the one used for (.*)\.$/); if (m) r.why = ['photo', m[1]]; else if (/^Waited 100/.test(r.why)) r.why = ['days']; }); return s; }  // demos saved before the Malay version } catch {} return fresh(); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast(_`This browser is not saving the demo, so it will start again when you reload.`); } }
const waiting = () => S.pets.filter(p => p.status === 'waiting');
const petById = id => S.pets.find(p => p.id === id);

function toast(t) { const b = $('#toast'); b.textContent = t; b.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => b.classList.remove('on'), 4200); }
function dialog(html) { const d = $('#dlg'); d.innerHTML = html; d.showModal(); $$('[data-close]', d).forEach(b => b.onclick = () => d.close()); return d; }
const draw1 = p => avatar(p, p.species === 'cat' ? _`Drawing of a cat` : _`Drawing of a dog`);
const face = p => `<div class="av">${p.photo ? `<img src="${p.photo}" alt="${_`Photo of ${esc(p.name)}`}">` : draw1(p)}</div>`;

// ---- giving ---------------------------------------------------------------
function tooFast() { const t = Date.now(); S.recent = S.recent.filter(x => t - x < 60000); if (S.recent.length >= 4) return true; S.recent.push(t); return false; }

function checkout({ amount, name, monthly, kind = 'gift', after }) {
  if (!Number.isFinite(amount) || amount < 1 || amount > 10000) return toast(_`Please enter an amount from RM1 to RM10,000.`);
  const s = S.sponsor, match = s.on ? Math.min(E.sen(amount) * s.ratio, s.left) : 0;
  const d = dialog(`<h2 style="margin-top:0">${monthly ? _`Pay ${rm(amount, 2)} a month` : _`Pay ${rm(amount, 2)}`}</h2>
    <p>${_`This is a pretend checkout. No bank is contacted and no money moves.`}</p>
    <table><tr><td>${_`Your gift`}</td><td class="n">${rm(amount, 2)}</td></tr>${match ? `<tr><td>${_`Added by ${esc(s.name)}`}</td><td class="n">${rs(match)}</td></tr>` : ''}</table>
    <div class="pick" role="radiogroup" aria-label="${_`Payment method`}">${[_`FPX bank transfer`, 'DuitNow QR', _`Card`].map((m, i) => `<label><input type="radio" name="pm" ${i ? '' : 'checked'}><span>${m}</span></label>`).join('')}</div>
    <div class="row"><button class="go" id="ok">${_`Pay now (test)`}</button><button class="alt" id="bad">${_`Test a failed payment`}</button><button class="link" data-close>${_`Cancel`}</button></div>`);
  $('#bad', d).onclick = () => { d.close(); toast(_`Payment failed, as in a real bank decline. Nothing was added to the pool.`); };
  $('#ok', d).onclick = () => {
    if (tooFast()) { d.close(); return toast(_`That is a lot of payments in one minute. Please wait a little and try again.`); }
    const id = 'g' + S.seq++;
    E.addGift(S.L, { id, name, rm: amount, kind: monthly ? 'monthly' : kind, day: S.day }); S.mine.push(id);
    if (match) { E.addGift(S.L, { id: 'm' + id, name: s.name, rm: match / 100, kind: 'match', day: S.day }); s.left -= match; }
    save(); d.close(); after && after(); draw();
    toast(_`Thank you. ${rs(E.sen(amount) + match)} joined the pool.`);
  };
}

// ---- time: one week of care ----------------------------------------------
function week() {
  const r = E.rng(1000 + S.day * 7 + S.pets.length); let went = [], short = 0;
  for (const p of waiting()) {
    if (!p.checkin) continue;
    for (const i of E.oneOffCare(p, S.costs)) if (!p.paid.includes(i.key)) {
      if (E.balance(S.L) < E.sen(i.rm)) { short += E.sen(i.rm); continue; }
      E.payOut(S.L, { petId: p.id, petName: p.name, rm: i.rm, what: i.label + ' (clinic invoice)', day: S.day + 7 }); p.paid.push(i.key);
    }
    const f = E.forecast(M, E.toRow(p)), s0 = E.survival(f, p.waited), s1 = E.survival(f, p.waited + 7);
    const goes = p.waited < 90 && r() < (s0 > 0 ? 1 - s1 / s0 : 0), d = goes ? 1 + Math.floor(r() * 6) : Math.min(7, Math.max(0, 100 - p.waited));
    if (d) short += E.payOut(S.L, { petId: p.id, petName: p.name, rm: E.dailyCost(p, S.costs) * d, what: 'Daily care', day: S.day + 7 }).short;
    p.waited += d;
    if (goes) { p.status = 'home'; p.homeDay = S.day; S.home.unshift(p.id); went.push(p.name); }
    else if (p.waited >= 100) { p.status = 'review'; S.review.unshift({ id: p.id, why: ['days'] }); }
  }
  // The demo keeps breathing: a new pet or two is listed and pretend givers chip in each week.
  const names = NEWCOMERS.filter(n => !S.pets.some(p => p.name === n && p.status !== 'home')), came = [];
  for (let i = 0; i < 2 + Math.floor(r() * 3) && names[i]; i++) { const p = newcomer(names[i], S.day * 10 + i); S.pets.push(p); came.push(p.name); }
  const gave = 500 + 10 * Math.floor(r() * 31); E.addGift(S.L, { id: 'w' + S.day, name: 'Other givers (demo)', rm: gave, day: S.day + 7 });
  S.day += 7; save(); draw();
  toast([_`One week passed. ${rm(gave)} came in from other givers.`, came.length ? _`${came.join(', ')} joined.` : '', went.length ? _`${went.join(', ')} went home.` : _`No pet went home.`, short ? _`The pool ran short by ${rs(short)}.` : ''].filter(Boolean).join(' '));
}

// ---- pages ----------------------------------------------------------------
const pages = {
  pool: [() => _`The pool`, poolPage], add: [() => _`Add a pet`, addPage], home: [() => _`Went home`, homePage], sponsor: [() => _`Sponsors`, sponsorPage], ledger: [() => _`Ledger`, ledgerPage], how: [() => _`How it works`, howPage],
};

function giveBox(label) {
  const day = waiting().length ? E.dailyCost({ species: 'dog', size: 2 }, S.costs) : 2.67;
  return `<form id="give" class="panel" novalidate><h3>${label}</h3>
    <div class="pick" role="radiogroup" aria-label="${_`Amount`}">${[10, 25, 50].map((a, i) => `<label><input type="radio" name="a" value="${a}" ${i === 1 ? 'checked' : ''}><span>${rm(a)}</span></label>`).join('')}<label><input type="radio" name="a" value="x"><span>${_`Other`}</span></label></div>
    <div id="other" hidden><label class="l"><span>${_`Amount in RM`}</span><input name="o" inputmode="decimal" autocomplete="off"></label></div>
    <p id="means" data-day="${day}" style="margin-top:10px"></p>
    <label class="l" style="margin-bottom:10px"><span>${_`Name to show (optional)`}</span><input name="n" maxlength="40" autocomplete="off"></label>
    <label style="display:flex;gap:8px;align-items:center;margin-bottom:14px"><input type="checkbox" name="m" style="width:auto"> ${_`Give this every month`}</label>
    <button class="go">${_`Give to the pool`}</button></form>`;
}
function wireGive(kind, after) {
  const f = $('#give'); if (!f) return;
  const amt = () => f.elements.a.value === 'x' ? parseFloat(String(f.elements.o.value).replace(/[^0-9.]/g, '')) : +f.elements.a.value;
  const upd = () => { $('#other').hidden = f.elements.a.value !== 'x'; const a = amt(), d = +$('#means').dataset.day; $('#means').innerHTML = a >= 1 ? _`Pays for about <b>${days(a / d)}</b> of food and care for one waiting pet.` : _`Enter an amount to see what it pays for.`; };
  f.oninput = upd; upd();
  f.onsubmit = e => { e.preventDefault(); checkout({ amount: Math.round(amt() * 100) / 100, name: f.elements.n.value.trim(), monthly: f.elements.m.checked, kind, after }); };
}

function poolPage() {
  const W = waiting(), T = E.poolTarget(M, W, S.costs), bal = E.balance(S.L) / 100, share = T.total ? Math.min(bal / T.total, 1) : 1;
  const list = W.slice().sort((a, b) => b.waited - a.waited);
  return `<div class="hero"><div><h1>${_`Fund the wait, <span class="grad">together.</span>`}</h1>
    <p class="lead">${_`Rescued pets eat and need a vet while they wait for a home. PawPool forecasts what that wait will cost, and one shared fund pays for it week by week.`}</p>
    <p class="mute" style="margin:22px 0 0">${_`In the pool now, for ${T.pets} waiting pets`}</p>
    <div class="big">${rm(bal)} <span class="mute" style="font-size:18px;font-weight:500">${_`of ${rm(T.total)} needed`}</span></div>
    <div class="meter" role="progressbar" aria-valuenow="${Math.round(share * 100)}" aria-valuemin="0" aria-valuemax="100" aria-label="${_`Share of the target in the pool`}"><i style="width:${share * 100}%"></i></div>
    <details><summary>${_`Where the target comes from`}</summary><table style="margin-top:8px">
      <tr><td>${_`Forecast food and daily care still to come`}</td><td class="n">${rm(T.daily)}</td></tr><tr><td>${_`Vaccines, deworming and neutering still missing`}</td><td class="n">${rm(T.fixed)}</td></tr>
      <tr><td>${_`Safety buffer, so 9 pools in 10 never run dry`}</td><td class="n">${rm(T.buffer)}</td></tr></table></details>
    </div>${giveBox(_`Give to every pet that is waiting`)}</div>
    ${mineBox()}
    <div class="row" style="justify-content:space-between;margin-top:44px"><h2 style="margin:0">${_`Waiting now`}</h2><button class="alt" id="wk">${_`Move the demo on one week`}</button></div>
    <p class="mute">${_`The longest wait comes first.`}</p>
    <div class="grid">${list.map(petCard).join('') || `<p>${_`No pets are waiting. Add one to try the forecast.`}</p>`}</div>
    <h2>${_`Why a pool and not one pet's page?`}</h2>
    <ul class="steps"><li><b>${_`One pet is hard to predict`}</b>${_`It may go home tomorrow or wait for months. A goal set for one pet is usually wrong.`}</li><li><b>${_`Many pets are not`}</b>${_`Added together, the forecasts settle down. That lets us set a target you can trust.`}</li><li><b>${_`Nothing is left stranded`}</b>${_`When a pet goes home early, its unspent share pays for the next one.`}</li></ul>`;
}
const ageText = m => m === 1 ? _`1 month` : m < 12 ? _`${m} months` : m < 24 ? _`1 year` : _`${Math.floor(m / 12)} years`;
function petCard(p) {
  const b = E.careBill(M, p, S.costs), left = E.daysLeft(M, b.p, p.waited), need = left * b.rate + b.items.filter(i => !p.paid.includes(i.key)).reduce((a, i) => a + i.rm, 0);
  const age = ageText(p.age);
  return `<article class="card pet">${face(p)}<div><h3>${esc(p.name)}</h3><p>${p.species === 'cat' ? _`Cat` : _`Dog`}, ${age}</p><p>${esc(_(p.rescuer))}</p></div>
    <div class="facts">${p.waited < 1 ? _`<b>Joined today</b>.` : _`Waiting <b>${days(p.waited)}</b>.`} ${_`Still needs about <b>${rm(need)}</b>.`}${p.checkin ? '' : `<br><span class="tag w">${_`Paused: no weekly check-in`}</span>`}
    <div class="row" style="margin-top:8px"><button class="link small" data-home="${p.id}">${_`Went home`}</button><button class="link small" data-chk="${p.id}">${p.checkin ? _`Miss a check-in` : _`Check in again`}</button></div></div></article>`;
}
function mineBox() {
  const g = S.L.gifts.filter(x => S.mine.includes(x.id)); if (!g.length) return '';
  const used = {}; let t = 0, left = 0;
  g.forEach(x => { t += x.amt; left += x.left; x.used.forEach(u => used[u.petName] = (used[u.petName] || 0) + u.amt); });
  const n = Object.entries(used);
  return `<section class="panel" style="margin-top:26px"><h3>${_`Your gifts: ${rs(t)}`}</h3><p style="margin:0">${n.length ? _`So far you have paid for ${n.map(([k, v]) => `${esc(k)} (${rs(v)})`).join(', ')}.` : _`Not spent yet. Older gifts are used first, and the safety reserve last. Move the demo on a week to see payments start.`} ${left ? _`${rs(left)} is still in the pool.` : _`All of it has been spent on care.`}</p></section>`;
}
function wirePool() {
  wireGive('gift'); $('#wk').onclick = week;
  $$('[data-home]').forEach(b => b.onclick = () => { const p = petById(b.dataset.home); p.status = 'home'; p.homeDay = S.day; S.home.unshift(p.id); save(); location.hash = '#home'; });
  $$('[data-chk]').forEach(b => b.onclick = () => { const p = petById(b.dataset.chk); p.checkin = !p.checkin; save(); draw(); toast(p.checkin ? _`${p.name} is back in the weekly payments.` : _`${p.name} is paused. No check-in means no payment.`); });
}

// add a pet
const sel = (n, label, o, v) => `<label class="l"><span>${label}</span><select name="${n}">${o.map(([a, t]) => `<option value="${a}" ${a == v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
const yn = () => [[1, _`Yes`], [2, _`No`], [3, _`Not sure`]];
let photo = null;
function addPage() {
  photo = null; const load = r => waiting().filter(p => p.rescuer === r).length;
  return `<h1>${_`What will this pet's wait cost?`}</h1><p class="lead">${_`Fill in the listing. The forecast updates as you type and runs on this device, so nothing is sent anywhere.`}</p>
  <div class="two"><form class="f" id="add" novalidate>
    <label class="l"><span>${_`Name`}</span><input name="name" maxlength="30" value="Teddy" autocomplete="off"></label>${sel('species', _`Animal`, [['dog', _`Dog`], ['cat', _`Cat`]], 'dog')}
    <label class="l"><span>${_`Age in months`}</span><input name="age" type="number" min="0" max="240" value="24" inputmode="numeric"></label>${sel('gender', _`Sex`, [[1, _`Male`], [2, _`Female`], [3, _`Mixed group`]], 1)}
    ${sel('size', _`Size when grown`, [[0, _`Not sure`], [1, _`Small`], [2, _`Medium`], [3, _`Large`]], 2)}${sel('breed', _`Breed`, [[0, _`Mixed or domestic`], [2, _`Named breed`], [1, _`Cross of two breeds`]], 0)}
    ${sel('vacc', _`Vaccinated?`, yn(), 2)}${sel('deworm', _`Dewormed?`, yn(), 1)}${sel('neuter', _`Neutered?`, yn(), 2)}${sel('health', _`Health`, [[1, _`Healthy`], [2, _`Minor injury`], [3, _`Serious injury`]], 1)}
    ${sel('fur', _`Fur`, [[1, _`Short`], [2, _`Medium`], [3, _`Long`]], 1)}<label class="l"><span>${_`Photos in the listing`}</span><input name="photos" type="number" min="0" max="30" value="3" inputmode="numeric"></label>
    <label class="l"><span>${_`Pets in this listing`}</span><input name="qty" type="number" min="1" max="20" value="1" inputmode="numeric"></label><label class="l"><span>${_`Adoption fee, RM`}</span><input name="fee" type="number" min="0" max="3000" value="0" inputmode="numeric"></label>
    ${sel('kl', _`Where`, [[1, _`Kuala Lumpur or Selangor`], [0, _`Another state`]], 1)}${sel('rescuer', _`Rescuer`, RESCUERS.map(r => [r, _(r)]), RESCUERS.reduce((a, b) => load(b) < load(a) ? b : a))}
    <label class="l full"><span>${_`Description`}</span><textarea name="description" rows="3">${_`Gentle boy found near the market. Good with children and walks well on a lead.`}</textarea></label>
    <div class="full"><label class="l"><span>${_`Photo (optional, stays on this device)`}</span><input type="file" name="file" accept="image/*"></label><div id="ph" class="small" style="margin:10px 0 0" aria-live="polite"></div></div>
    <p class="full"><button id="join">${_`Join the pool`}</button></p></form><div id="fc" aria-live="polite"></div></div>`;
}
function readForm() { const f = $('#add'), o = {}; for (const e of f.elements) if (e.name && e.type !== 'file') o[e.name] = e.value; o.kl = +o.kl; o.qty = Math.min(20, Math.max(1, Math.round(+o.qty || 1))); o.age = Math.min(240, Math.max(0, +o.age || 0)); return o; }
function drawForecast() {
  const p = readForm(), b = E.careBill(M, p, S.costs), one = E.buffer(M, 1), n = waiting().length + 1;
  const avg = M.mid.reduce((a, m, i) => a + m * (M.base ? M.base[i] : 0), 0);
  $('#fc').innerHTML = `<div class="panel"><p class="mute" style="margin:0">${_`Forecast cost of the wait`}</p><div class="big">${rm(b.total)}</div>
    <p>${avg ? _`About <b>${days(b.days)}</b> of care, against ${days(avg)} for an average listing.` : _`About <b>${days(b.days)}</b> of care.`}</p>
    <table>${b.items.map(i => `<tr><td>${_(i.label)}</td><td class="n">${rm(i.rm)}</td></tr>`).join('')}<tr><td>${_`Daily care, ${rm(b.rate, 2)} a day`}</td><td class="n">${rm(b.daily)}</td></tr></table>
    <h3 style="margin-top:20px">${_`When pets like this went home`}</h3><div class="bars" role="img" aria-label="${E.WINDOWS.map((w, i) => _(w) + ' ' + pc(b.p[i])).join(', ')}">${E.WINDOWS.map((w, i) => `<div><span>${_(w)}</span><i style="width:${Math.max(b.p[i] / .6 * 100, .5)}%;max-width:100%"></i><b>${pc(b.p[i])}</b></div>`).join('')}</div>
    <p class="small mute" style="margin:0">${_`Raised alone, this pet would need a ${pc(one)} safety buffer. In this pool of ${n} it needs ${pc(E.buffer(M, n))}.`}</p></div>
    <p class="small mute" style="margin-top:12px">${_`The forecast sets the pool's target only. The rescuer is paid for days the pet really waits, so changing the form cannot win more money.`}</p>`;
}
async function greyOf(file) {
  const im = await createImageBitmap(file), c = document.createElement('canvas'); c.width = 72; c.height = 64;
  // halve step by step so that large photos shrink smoothly
  let w = im.width, h = im.height, src = im;
  while (w > 144 && h > 128) { w >>= 1; h >>= 1; const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').drawImage(src, 0, 0, w, h); src = t; }
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, 72, 64);
  const d = x.getImageData(0, 0, 72, 64).data, g = []; for (let i = 0; i < d.length; i += 4) g.push(.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]);
  const s = Math.min(im.width, im.height), t = document.createElement('canvas'); t.width = t.height = 160; t.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 160, 160);
  return { grey: g, thumb: t.toDataURL('image/jpeg', .8) };
}
function wireAdd() {
  const f = $('#add'); f.oninput = e => { if (e.target.name !== 'file') drawForecast(); }; drawForecast();
  f.elements.file.onchange = async () => {
    photo = null; const file = f.elements.file.files[0]; if (!file) return $('#ph').textContent = '';
    try {
      const { grey, thumb } = await greyOf(file);
      if (E.isFlat(grey)) { $('#ph').textContent = _`This picture has too little detail to check. Please choose a clear photo of the pet.`; return; }
      const h = E.dhash(grey), m = E.dhash(E.mirror(grey)); let hit = null;
      for (const p of S.pets) if (p.hash) { const d = Math.min(E.hamming(p.hash, h), E.hamming(p.hash, m)); if (d <= MAXBITS() && (!hit || d < hit.d)) hit = { p, d }; }
      photo = { h, thumb, hit };
      const fig = (src, t) => `<figure><img src="${src}" alt="">${t}</figure>`;
      $('#ph').innerHTML = `<span class="pair">${fig(thumb, _`Your photo`)}${hit?.p.photo ? fig(hit.p.photo, _`${esc(hit.p.name)}, in the pool`) : ''}</span>` + (hit ? _`<span class="tag w">Looks like ${esc(hit.p.name)}'s photo</span> You can still send it, and a person will check it before any payment.` : _`<span class="tag">New photo</span> It does not match any photo in the pool.`);
    } catch { $('#ph').textContent = _`This file could not be opened as a picture. Please try a JPG or PNG.`; }
  };
  f.onsubmit = e => {
    e.preventDefault(); const p = readForm(); if (!p.name.trim()) { f.elements.name.focus(); return toast(_`Please give the pet a name.`); }
    const mine = waiting().filter(x => x.rescuer === p.rescuer).length, cap = Math.max(5, Math.ceil(waiting().length / 4));
    const id = 'n' + S.seq++, q = { ...p, id, waited: 0, paid: [], status: 'waiting', checkin: true, coat: pickCoat(S.seq), patch: S.seq % 2 === 0 };
    if (photo) { q.photo = photo.thumb; q.hash = photo.h; }
    let why;
    if (photo?.hit) why = ['photo', photo.hit.p.name]; else if (mine >= cap) why = ['cap', p.rescuer, mine];
    if (why) { q.status = 'review'; S.review.unshift({ id, why }); }
    S.pets.unshift(q); save();
    if (why) { location.hash = '#ledger'; toast(_`Sent to a person to check. Nothing is paid until then.`); } else { location.hash = '#pool'; toast(_`${q.name} joined the pool.`); }
  };
}
const MAXBITS = () => MX?.dupBits ?? 8;

// went home
function homePage() {
  const id = S.home[0], p = id && petById(id);
  const rest = S.home.slice(1, 9).map(petById).filter(Boolean);
  if (!p) return `<h1>${_`Pay the wait forward`}</h1><p class="lead">${_`When a pet goes home, its new family sees what strangers paid for while it waited, and can do the same for the next pet.`}</p><p>${_`No pet has gone home in this demo yet.`}</p><p><a class="btn" href="#pool">${_`Go to the pool`}</a></p>`;
  const paid = S.L.payouts.filter(x => x.petId === p.id).reduce((a, x) => a + x.amt, 0), next = waiting().sort((a, b) => b.waited - a.waited)[0];
  return `<div class="hero"><div><div class="row" style="margin-bottom:14px"><div class="av" style="width:104px;height:104px;border-radius:50%;overflow:hidden">${p.photo ? `<img src="${p.photo}" alt="">` : draw1(p)}</div><h1 style="margin:0;flex:1;min-width:220px">${_`${esc(p.name)} is home.`}</h1></div>
    <p class="lead">${_`${esc(p.name)} waited ${days(p.waited)}.`} ${paid ? _`People who never met you paid ${rs(paid)} for food and care in that time.` : _`The pool stood ready to pay for care in that time.`}</p>
    ${next ? `<p>${_`${esc(next.name)} has been waiting ${days(next.waited)}. Would you cover part of the next wait?`}</p>` : ''}
    <p class="mute small">${_`The new family sees this page by link once the rescuer marks the pet as adopted. It is shown once and never sent again as a reminder.`}</p></div>${giveBox(_`Pay the wait forward`)}</div>
    ${rest.length ? `<h2>${_`Also home`}</h2><div class="grid">${rest.map(x => `<div class="card pet">${face(x)}<div><h3>${esc(x.name)}</h3><p>${_`Waited ${days(x.waited)}`}</p></div></div>`).join('')}</div>` : ''}`;
}

// sponsors
function sponsorPage() {
  const s = S.sponsor, m = S.L.gifts.filter(g => g.kind === 'match'), t = m.reduce((a, g) => a + g.amt, 0), used = {};
  m.forEach(g => g.used.forEach(u => used[u.petName] = (used[u.petName] || 0) + u.amt));
  const e = Object.entries(used).sort((a, b) => b[1] - a[1]).slice(0, 6);
  return `<h1>${_`Match every gift, up to a limit you set.`}</h1><p class="lead">${_`A pet shop, clinic or insurer doubles what the public gives. It gets its name at checkout, on receipts, and a report of exactly which pets its money fed.`}</p>
  <div class="two"><form class="f panel" id="sp"><label class="l full"><span>${_`Business name`}</span><input name="name" maxlength="40" value="${esc(s.name)}"></label>
    <label class="l"><span>${_`For each RM1 given, add RM`}</span><select name="ratio">${[.5, 1, 2].map(x => `<option ${x === s.ratio ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <label class="l"><span>${_`Limit, RM`}</span><input name="cap" type="number" min="10" max="100000" value="${Math.round(s.left / 100)}"></label>
    <p class="full" style="margin:0"><button>${s.on ? _`Update the match` : _`Start the match`}</button></p>
    <p class="full small mute" style="margin:0">${_`Matches stop by themselves at the limit. A match is counted only when a real gift clears, so bots that click without paying cost a sponsor nothing.`}</p></form>
  <div><h3>${_`Your report`}</h3><table><tr><td>${_`Matched so far`}</td><td class="n">${rs(t)}</td></tr><tr><td>${_`Left before the limit`}</td><td class="n">${rs(s.left)}</td></tr><tr><td>${_`Spent on care`}</td><td class="n">${rs(m.reduce((a, g) => a + g.amt - g.left, 0))}</td></tr></table>
  <p style="margin-top:14px">${e.length ? _`Pets helped: ${e.map(([k, v]) => `${esc(k)} (${rs(v)})`).join(', ')}.` : _`No matched money has been spent yet. Give once, then move the demo on a week.`}</p></div></div>`;
}
function wireSponsor() { $('#sp').onsubmit = e => { e.preventDefault(); const f = e.target, cap = +f.elements.cap.value; if (!(cap >= 10 && cap <= 100000)) return toast(_`Please set a limit from RM10 to RM100,000.`); S.sponsor = { name: f.elements.name.value.trim() || 'A sponsor', ratio: +f.elements.ratio.value, left: Math.round(cap * 100), on: true }; save(); draw(); toast(_`The match is live.`); }; }

// ledger
const reason = w => { const [k, a, b] = typeof w === 'string' ? [] : w; return !k ? w : k === 'photo' ? _`Photo looks like the one used for ${a}.` : k === 'cap' ? _`${_(a)} already has ${b} pets in the pool, which is the limit of a quarter of it.` : _`Waited 100 days. The pool pauses until a person reviews the plan for this pet.`; };
function ledgerPage() {
  const L = S.L, rows = [...L.gifts.map(g => ({ d: g.day, t: `${esc(S.mine.includes(g.id) && g.name !== 'A friend' ? g.name : _(g.name))} ${g.kind === 'reserve' ? _`set aside` : g.kind === 'match' ? _`matched a gift` : g.kind === 'monthly' ? _`gave, monthly` : g.kind === 'forward' ? _`paid a wait forward` : _`gave`}`, v: g.amt })), ...L.payouts.map(p => ({ d: p.day, t: _`${_(p.what)} for ${esc(p.petName)}`, v: -p.amt }))].reverse().sort((a, b) => b.d - a.d);
  const rv = S.review.map(r => ({ ...r, p: petById(r.id) })).filter(r => r.p && r.p.status === 'review');
  return `<h1>${_`Every ringgit in and out.`}</h1><p class="lead">${_`Anyone can read this page. In the live service each line would carry the bank or clinic reference.`}</p>
  <div class="three">${[[_`Received`, E.raised(L)], [_`Spent on care`, E.paidOut(L)], [_`In the pool`, E.balance(L)]].map(([a, b]) => `<div class="panel"><div class="mute">${a}</div><div class="big">${rs(b)}</div></div>`).join('')}</div>
  <h2>${_`Waiting for a person to check (${rv.length})`}</h2>${rv.length ? `<div class="grid">${rv.map(r => `<div class="card pet">${face(r.p)}<div><h3>${esc(r.p.name)}</h3><p>${esc(_(r.p.rescuer))}</p></div><div class="facts">${esc(reason(r.why))}<div class="row" style="margin-top:8px"><button class="link small" data-ok="${r.id}">${_`Approve`}</button><button class="link small" data-no="${r.id}">${_`Remove`}</button></div></div></div>`).join('')}</div>` : `<p class="mute">${_`Nothing to check. Upload the same photo for two pets to see this work.`}</p>`}
  <h2>${_`Entries`}</h2><div class="scroll"><table><thead><tr><th>${_`When`}</th><th>${_`What`}</th><th class="n">${_`Amount`}</th></tr></thead><tbody>${rows.slice(0, 80).map(r => `<tr><td>${S.day - r.d < 1 ? _`Today` : _`${days(S.day - r.d)} ago`}</td><td>${r.t}</td><td class="n">${r.v < 0 ? '−' + rs(-r.v) : '+' + rs(r.v)}</td></tr>`).join('')}</tbody></table></div>${rows.length > 80 ? `<p class="mute">${_`Showing the newest 80 of ${rows.length}.`}</p>` : ''}
  <h2>${_`What stops cheating`}</h2><table>
    <tr><td>${_`Making a pet look needier`}</td><td>${_`Payment follows days really waited, never the forecast.`}</td></tr><tr><td>${_`A pet that does not exist`}</td><td>${_`A dated photo each week, or the payment pauses.`}</td></tr>
    <tr><td>${_`The same pet listed twice`}</td><td>${_`Photo fingerprints, including mirrored copies. A match goes to a person.`}</td></tr><tr><td>${_`Vet bills that never happened`}</td><td>${_`The clinic is paid on its invoice, not the rescuer.`}</td></tr>
    <tr><td>${_`One rescuer draining the pool`}</td><td>${_`No rescuer can hold more than a quarter of it.`}</td></tr><tr><td>${_`Not reporting an adoption`}</td><td>${_`Weekly check-ins, a stop at 100 days, and a page that goes to the new family.`}</td></tr><tr><td>${_`Card testing by bots`}</td><td>${_`A limit on payments per minute, and matches that count only cleared gifts.`}</td></tr></table>`;
}
function wireLedger() {
  $$('[data-ok]').forEach(b => b.onclick = () => { const p = petById(b.dataset.ok); if (p.waited >= 100) { p.waited = 70; } p.status = 'waiting'; S.review = S.review.filter(r => r.id !== p.id); save(); draw(); toast(_`${p.name} is back in the pool.`); });
  $$('[data-no]').forEach(b => b.onclick = () => { const p = petById(b.dataset.no); p.status = 'removed'; S.review = S.review.filter(r => r.id !== p.id); save(); draw(); toast(_`${p.name} was removed. Nothing was paid.`); });
}

// how it works
const EC = { users: 1000, openRate: .1, convRate: .05, gift: 20, monthlyRate: .004, monthlyGift: 15, adoptions: 4, forwardRate: .15, forwardGift: 40, matchRate: .5, matchCap: 300, fee: 1.25, hosting: 0.5 };
function howPage() {
  const s = MX?.scores, A = s?.['PawPool'], B = s?.['Everyone alike'], pool = MX?.pool || [];
  return `<h1>${_`How it works`}</h1>
  <ul class="steps"><li><b>${_`1. Forecast`}</b>${_`A small model reads the listing and estimates how long the pet will wait and what it still needs from a vet.`}</li><li><b>${_`2. Pool`}</b>${_`All forecasts are added up with a safety buffer. That is the target people give towards.`}</li><li><b>${_`3. Pay weekly`}</b>${_`Rescuers are paid for days the pet really waited. Clinics are paid on their invoices.`}</li></ul>
  ${A ? `<h2>${_`How well the forecast does`}</h2><p>${_`We tested it on ${MX.n.toLocaleString()} past listings, always on rescuers the model had never seen.`}</p>
  <div class="scroll"><table><thead><tr><th>${_`Forecaster`}</th><th class="n">${_`Forecast error (lower is better)`}</th><th class="n">${_`Telling long waits from short`}</th></tr></thead><tbody>${Object.entries(s).map(([k, v]) => `<tr><td>${k === 'PawPool' ? _`<b>PawPool, this site</b>` : _(k)}</td><td class="n">${v.RPS.toFixed(4)}</td><td class="n">${v['AUC, waits over 30 days'].toFixed(3)}</td></tr>`).join('')}</tbody></table></div>
  <p class="small mute">${_`The second column is AUC: 0.5 is a coin toss and 1 is perfect. The model is modest for one pet, and we say so. Its value comes from adding pets up.`}</p>
  <h3 style="margin-top:26px">${_`Extra money needed so that 9 pools in 10 never run dry`}</h3><div class="bars" style="max-width:560px">${pool.map(x => `<div><span>${x.pets === 1 ? _`1 pet` : _`${x.pets} pets`}</span><i style="width:${x['buffer for 9 in 10'] / pool[0]['buffer for 9 in 10'] * 100}%"></i><b>${pc(x['buffer for 9 in 10'])}</b></div>`).join('')}</div>` : ''}
  <h2>${_`What it could raise`}</h2><p>${_`These are estimates, not results. Change any number to see the effect.`}</p><div class="two"><form class="f" id="ec">${[['users', _`Active users a month`, 1], ['openRate', _`Open the pool page, %`, 100], ['convRate', _`Of those, give, %`, 100], ['gift', _`One gift, RM`, 1], ['monthlyRate', _`Give monthly, % of users`, 100], ['monthlyGift', _`Monthly gift, RM`, 1], ['adoptions', _`Adoptions`, 1], ['forwardRate', _`New families who give, %`, 100], ['forwardGift', _`Their gift, RM`, 1], ['matchRate', _`Sponsor adds, % of gifts`, 100], ['fee', _`Payment fee each, RM`, 1], ['hosting', _`Hosting share, RM`, 1]].map(([k, l, m]) => `<label class="l"><span>${l}</span><input name="${k}" data-m="${m}" type="number" step="any" min="0" value="${+(EC[k] * m).toFixed(3)}"></label>`).join('')}</form><div id="eo" class="panel" aria-live="polite"></div></div>
  <h2>${_`Prices used for care`}</h2><p>${_`Vaccines, deworming and neutering use SPCA Selangor's published clinic prices. Daily care uses the low end of a published Malaysian pet-cost guide. A shelter can set its own.`}</p>
  <form class="f" id="cs" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">${[['catDay', _`Cat, a day`], ['dogDay', _`Medium dog, a day`], ['vaccine', _`Vaccination`], ['deworm', _`Deworming`], ['neuterCat', _`Neuter a cat`], ['neuterDog', _`Neuter a dog`]].map(([k, l]) => `<label class="l"><span>${l}, RM</span><input name="${k}" type="number" step="any" min="0" max="5000" value="${+S.costs[k].toFixed(2)}"></label>`).join('')}</form>
  <h2>${_`Limits`}</h2><p>${_`The listings behind the model are several years old, so waits may differ today. The data stops at 100 days. Payments, sponsors, pets and rescuers here are all pretend.`}</p>`;
}
function wireHow() {
  const upd = () => { const a = { ...EC }; for (const e of $('#ec').elements) if (e.name) a[e.name] = Math.max(0, (+e.value || 0) / +e.dataset.m); const r = E.economics(a);
    $('#eo').innerHTML = `<table><tr><td>${_`One-off gifts`}</td><td class="n">${rm(r.once)}</td></tr><tr><td>${_`Monthly gifts`}</td><td class="n">${rm(r.monthly)}</td></tr><tr><td>${_`New families paying forward`}</td><td class="n">${rm(r.forward)}</td></tr><tr><td>${_`Sponsor match`}</td><td class="n">${rm(r.match)}</td></tr><tr><td><b>${_`Raised in a month`}</b></td><td class="n"><b>${rm(r.raised)}</b></td></tr><tr><td>${_`Fees and hosting`}</td><td class="n">${rm(r.cost, 2)}</td></tr></table><p style="margin:14px 0 0">${_`That pays for about <b>${days(r.net / S.costs.dogDay)}</b> of care. Running costs take ${r.raised ? pc(r.cost / r.raised, 1) : '0%'}, and forecasts cost nothing because they run on the visitor's device.`}</p>`; };
  $('#ec').oninput = upd; upd();
  $('#cs').onchange = e => { const v = +e.target.value; if (v >= 0 && v <= 5000) { S.costs[e.target.name] = v; save(); upd(); toast(_`Price saved. The pool target now uses it.`); } };
}

// ---- router ---------------------------------------------------------------
const wires = { pool: wirePool, add: wireAdd, home: () => wireGive('forward'), sponsor: wireSponsor, ledger: wireLedger, how: wireHow };
function draw(top) {
  let k = location.hash.slice(1); if (!pages[k]) k = 'pool';
  $('#nav').innerHTML = Object.entries(pages).map(([a, [t]]) => `<a href="#${a}" ${a === k ? 'aria-current="page"' : ''}>${t()}</a>`).join('');
  $('#main').innerHTML = pages[k][1](); wires[k]?.();
  document.title = (k === 'pool' ? '' : pages[k][0]() + ' | ') + _`PawPool: fund the wait, together`;
  if (top) scrollTo(0, 0);
}
addEventListener('hashchange', () => { if (pages[location.hash.slice(1)] || !location.hash) draw(true); });
$('#reset').onclick = () => { S = fresh(); save(); location.hash = '#pool'; draw(true); toast(_`The demo is back at the start.`); };

// Changing the language redraws the page, so keep what the visitor has typed.
function switchTo(l) {
  if (l === getLang()) return;
  const kept = $$('#main form').flatMap(f => [...f.elements].filter(e => e.name).map(e => ({ f: f.id, n: e.name, v: e.value, on: e.checked, r: e.type === 'radio', b: e.type === 'checkbox', files: e.type === 'file' && e.files.length ? e.files : null, d: e.defaultValue })));
  setLang(l); _ = translator(l); fillPage(_); $('#toast').textContent = ''; $('#toast').classList.remove('on'); $('#dlg').innerHTML = ''; if (!M) return; draw();
  for (const k of kept) {
    const f = document.getElementById(k.f); if (!f) continue;
    const e = k.r ? $$(`input[name="${k.n}"]`, f).find(x => x.value === k.v) : f.elements[k.n]; if (!e) continue;
    if (k.r || k.b) e.checked = k.on; else if (k.files) { e.files = k.files; e.dispatchEvent(new Event('change')); } else if (e.type !== 'file' && k.v !== k.d) e.value = k.v;
  }
  $$('#main form').forEach(f => f.oninput?.({ target: f }));
}
$$('[data-lang]').forEach(b => b.onclick = () => switchTo(b.dataset.lang));
fillPage(_);

try {
  M = await (await fetch('data/model.json')).json();
  MX = await fetch('data/metrics.json').then(r => r.json()).catch(() => null);
  S = load(); draw();
} catch (e) { console.error(e); $('#main').innerHTML = `<h1>${_`The forecast model did not load.`}</h1><p>${_`Please check your connection and reload the page.`}</p>`; }
