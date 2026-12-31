// PawPool engine: every calculation the site makes, with no page code in it.
// The same file runs in the browser and in the Node tests.

export const WINDOWS = ['Same day', '1 to 7 days', '8 to 30 days', '31 to 90 days', 'Over 100 days'];

export const DEFAULT_COSTS = {
  catDay: 80 / 30,        // Oyen guide, low end: RM50 food + RM30 litter a month
  dogDay: 80 / 30,        // Oyen guide, low end: RM80 food a month, medium dog
  small: 0.75, large: 1.5, // our assumption
  vaccine: 50, deworm: 5, neuterCat: 120, neuterDog: 180, // SPCA Selangor clinic prices
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const sum = a => a.reduce((x, y) => x + y, 0);

// ---- forecast -------------------------------------------------------------

/** Turn a listing form into the model's input row. Missing or odd values fall back to "not specified". */
export function toRow(pet) {
  const n = (v, d) => (Number.isFinite(+v) && v !== '' && v !== null ? +v : d);
  const words = String(pet.description || '').trim().split(/\s+/).filter(Boolean).length;
  return {
    cat: pet.species === 'cat' ? 1 : 0,
    age: clamp(n(pet.age, 3), 0, 180),
    gender: n(pet.gender, 3), size: n(pet.size, 0), fur: n(pet.fur, 0),
    vacc: n(pet.vacc, 3), deworm: n(pet.deworm, 3), neuter: n(pet.neuter, 3),
    health: n(pet.health, 1), qty: clamp(Math.round(n(pet.qty, 1)), 1, 20),
    fee: clamp(n(pet.fee, 0), 0, 1000), photos: clamp(n(pet.photos, 0), 0, 30),
    video: pet.video ? 1 : 0, words: clamp(words, 0, 400), named: String(pet.name || '').trim() ? 1 : 0,
    breed: n(pet.breed, 0), kl: pet.kl ? 1 : 0,
  };
}

function leaf(node, v) {
  while (Array.isArray(node)) node = v[node[0]] <= node[1] ? node[2] : node[3];
  return node;
}

/** Chance of going home in each of the five windows. */
export function forecast(model, row) {
  const v = model.features.map(f => (f === 'window' ? 0 : row[f]));
  const w = model.features.indexOf('window');
  const p = []; let alive = 1;
  for (let k = 0; k < 4; k++) {
    v[w] = k;
    const h = 1 / (1 + Math.exp(-sum(model.trees.map(t => leaf(t, v)))));
    p.push(alive * h); alive *= 1 - h;
  }
  p.push(alive);
  return p;
}

const START = [0, 1, 8, 31, 91], END = [0, 7, 30, 90, 100];
/** Chance that the pet is still waiting at the end of day d, spreading each window evenly over its days. */
export function survival(p, d) {
  let s = 1;
  for (let k = 0; k < 4; k++) {
    if (d >= END[k]) s -= p[k];
    else if (d >= START[k]) s -= p[k] * (d - START[k] + 1) / (END[k] - START[k] + 1);
  }
  return Math.max(s, 0);
}

/** Care days still to come in the first 100, for a pet that has already waited `waited` days. */
export function daysLeft(model, p, waited = 0) {
  if (waited <= 0) return sum(p.map((x, k) => x * model.mid[k]));
  if (waited >= 100) return 0;
  const s0 = survival(p, waited);
  if (s0 <= 1e-9) return 0;
  let t = 0;
  for (let d = waited; d < 100; d++) t += survival(p, d) / s0;
  return Math.min(t, 100 - waited);
}

// ---- money ----------------------------------------------------------------

export function dailyCost(pet, c = DEFAULT_COSTS) {
  const q = clamp(Math.round(+pet.qty || 1), 1, 20);
  if (pet.species === 'cat') return c.catDay * q;
  const s = +pet.size === 1 ? c.small : +pet.size >= 3 ? c.large : 1;
  return c.dogDay * s * q;
}

export function oneOffCare(pet, c = DEFAULT_COSTS) {
  const q = clamp(Math.round(+pet.qty || 1), 1, 20), items = [];
  if (+pet.vacc !== 1) items.push({ key: 'vaccine', label: 'Vaccination', rm: c.vaccine * q });
  if (+pet.deworm !== 1) items.push({ key: 'deworm', label: 'Deworming', rm: c.deworm * q });
  if (+pet.neuter === 2 && +pet.age >= 4) items.push({ key: 'neuter', label: 'Neutering', rm: (pet.species === 'cat' ? c.neuterCat : c.neuterDog) * q });
  return items;
}

export function careBill(model, pet, c = DEFAULT_COSTS) {
  const p = forecast(model, toRow(pet));
  const days = daysLeft(model, p), rate = dailyCost(pet, c), items = oneOffCare(pet, c);
  const fixed = sum(items.map(i => i.rm));
  return { p, days, rate, items, fixed, daily: days * rate, total: days * rate + fixed };
}

/** Extra share a pool of n pets needs so that 9 pools in 10 do not run dry: measured in the notebook, straight lines in between. */
export function buffer(model, n) {
  const T = model.buffer;
  if (n <= 0) return 0;
  if (n <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++) if (n <= T[i][0]) { const [a, x] = T[i - 1], [b, y] = T[i]; return x + (y - x) * (n - a) / (b - a); }
  return T[T.length - 1][1];
}

export function poolTarget(model, pets, c = DEFAULT_COSTS) {
  let daily = 0, fixed = 0, n = 0;
  for (const pet of pets) {
    const b = careBill(model, pet, c);
    daily += daysLeft(model, b.p, pet.waited || 0) * b.rate;
    fixed += sum(b.items.filter(i => !(pet.paid || []).includes(i.key)).map(i => i.rm));
    n += clamp(Math.round(+pet.qty || 1), 1, 20);
  }
  const buf = daily * buffer(model, n);
  return { daily, fixed, buffer: buf, total: daily + fixed + buf, pets: n };
}

// ---- ledger ---------------------------------------------------------------
// Money is held in sen so that nothing is lost to rounding.

export const sen = rm => Math.round(rm * 100);
export const newLedger = () => ({ gifts: [], payouts: [], matches: [] });

export function addGift(L, { id, name, rm, kind = 'gift', day = 0 }) {
  const amt = sen(rm);
  if (!Number.isFinite(amt) || amt < 100 || amt > 1000000) throw new Error('Please enter an amount from RM1 to RM10,000.');
  L.gifts.push({ id, name: name || 'A friend', amt, left: amt, kind, day, used: [] });
  return amt;
}

export const balance = L => sum(L.gifts.map(g => g.left));
export const raised = L => sum(L.gifts.map(g => g.amt));
export const paidOut = L => sum(L.payouts.map(p => p.amt));

/** Pay for care. Oldest gifts are used first and the safety reserve last. Each gift remembers whom it helped. Never overdraws. */
export function payOut(L, { petId, petName, rm, what, day = 0 }) {
  let need = sen(rm), paid = 0;
  for (const g of [...L.gifts.filter(g => g.kind !== 'reserve'), ...L.gifts.filter(g => g.kind === 'reserve')]) {
    if (!need) break;
    const x = Math.min(need, g.left);
    if (!x) continue;
    g.left -= x; need -= x; paid += x;
    const u = g.used.find(u => u.petId === petId && u.what === what);
    if (u) u.amt += x; else g.used.push({ petId, petName, what, amt: x });
  }
  if (paid) L.payouts.push({ petId, petName, what, amt: paid, day, short: need });
  return { paid, short: need };
}

// ---- photo check ----------------------------------------------------------

/** 64-bit difference hash from a 72 x 64 grey image (Array of 4608 numbers). Same steps as the notebook. */
export function dhash(grey) {
  const b = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) {
    let t = 0;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) t += grey[(r * 8 + y) * 72 + c * 8 + x];
    b.push(t / 64);
  }
  let bits = '';
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) bits += b[r * 9 + c + 1] > b[r * 9 + c] ? '1' : '0';
  return bits;
}
export function mirror(grey) {
  const o = new Array(grey.length);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 72; x++) o[y * 72 + x] = grey[y * 72 + 71 - x];
  return o;
}
export const hamming = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
/** A photo with almost no detail cannot be fingerprinted fairly. */
export const isFlat = grey => { const m = sum(grey) / grey.length; return Math.sqrt(sum(grey.map(v => (v - m) ** 2)) / grey.length) < 6; };

// ---- fundraising estimate -------------------------------------------------

export function economics(a) {
  const givers = a.users * a.openRate * a.convRate, once = givers * a.gift;
  const monthly = a.users * a.monthlyRate * a.monthlyGift;
  const forward = a.adoptions * a.forwardRate * a.forwardGift;
  const base = once + monthly + forward, match = Math.min(base * a.matchRate, a.matchCap);
  const txns = givers + a.users * a.monthlyRate + a.adoptions * a.forwardRate;
  const cost = a.hosting + txns * a.fee;
  return { once, monthly, forward, match, raised: base + match, cost, net: base + match - cost, perRinggit: cost ? (base + match) / cost : Infinity };
}

/** Small seeded random generator so the demo replays the same way. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
