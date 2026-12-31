// Run with: node --test
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as E from '../engine.js';
const M = JSON.parse(fs.readFileSync(new URL('../data/model.json', import.meta.url)));
const R = JSON.parse(fs.readFileSync(new URL('./reference.json', import.meta.url)));
const dog = { species: 'dog', age: 24, size: 2, vacc: 2, deworm: 1, neuter: 2, health: 1, qty: 1, photos: 3, name: 'A', description: 'a b c' };

test('forecasts match the notebook', () => {
  const F = M.features.filter(f => f !== 'window');
  R.x.forEach((x, i) => { const p = E.forecast(M, Object.fromEntries(F.map((f, j) => [f, x[j]]))); p.forEach((v, k) => assert.ok(Math.abs(v - R.p[i][k]) < 1e-5, `case ${i} window ${k}: ${v} vs ${R.p[i][k]}`)); });
});
test('chances add up to one, for odd input too', () => {
  for (const pet of [dog, {}, { species: 'cat', age: -5, qty: 999, fee: 'x', photos: null }, { ...dog, age: 1e9 }]) { const p = E.forecast(M, E.toRow(pet)); assert.ok(Math.abs(p.reduce((a, b) => a + b) - 1) < 1e-9); assert.ok(p.every(v => v >= 0 && v <= 1)); }
});
test('survival only falls and days left stays in range', () => {
  const p = E.forecast(M, E.toRow(dog)); let last = 1;
  for (let d = 0; d <= 100; d++) { const s = E.survival(p, d); assert.ok(s <= last + 1e-12); last = s; const l = E.daysLeft(M, p, d); assert.ok(l >= 0 && l <= 100 - d + 1e-9); }
  assert.ok(Math.abs(E.survival(p, 100) - p[4]) < 1e-9);
});
test('care bill uses the published prices', () => {
  const b = E.careBill(M, dog); assert.equal(b.fixed, 230); assert.ok(Math.abs(b.total - (b.days * 80 / 30 + 230)) < 1e-9);
  assert.equal(E.oneOffCare({ ...dog, age: 3 }).some(i => i.key === 'neuter'), false);
  assert.ok(Math.abs(E.dailyCost({ species: 'dog', size: 3, qty: 2 }) - 8) < 1e-9);
});
test('a bigger pool needs a smaller buffer', () => { let l = Infinity; for (const n of [1, 5, 20, 100, 400]) { const b = E.buffer(M, n); assert.ok(b < l && b >= 0); l = b; } });
test('the ledger never loses or invents a sen', () => {
  const L = E.newLedger(), r = E.rng(3); E.addGift(L, { id: 1, rm: 10.01 }); E.addGift(L, { id: 2, rm: 33.33 });
  for (let i = 0; i < 40; i++) E.payOut(L, { petId: 'p' + i % 3, petName: 'x', what: 'Daily care', rm: r() * 3 });
  assert.equal(E.raised(L), E.balance(L) + E.paidOut(L)); assert.ok(L.gifts.every(g => g.left >= 0));
  L.gifts.forEach(g => assert.equal(g.amt - g.left, g.used.reduce((a, u) => a + u.amt, 0)));
});
test('payments stop at zero and report the shortfall', () => { const L = E.newLedger(); E.addGift(L, { id: 1, rm: 5 }); const x = E.payOut(L, { petId: 'a', petName: 'A', what: 'w', rm: 8 }); assert.deepEqual(x, { paid: 500, short: 300 }); assert.equal(E.payOut(L, { petId: 'a', petName: 'A', what: 'w', rm: 1 }).paid, 0); });
test('bad amounts are refused', () => { for (const v of [0, -5, NaN, 0.5, 10001]) assert.throws(() => E.addGift(E.newLedger(), { id: 1, rm: v })); });
test('photo hash: same picture matches, mirrored copy is caught, others differ', () => {
  const mk = s => { const r = E.rng(s), c = Array.from({ length: 42 }, () => r() * 255); return Array.from({ length: 4608 }, (_, i) => { const x = (i % 72) / 12, y = Math.floor(i / 72) / 11, a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, q = (m, n) => c[Math.min(n, 5) * 7 + Math.min(m, 6)]; return (q(a, b) * (1 - u) + q(a + 1, b) * u) * (1 - v) + (q(a, b + 1) * (1 - u) + q(a + 1, b + 1) * u) * v; }); };
  const a = mk(1), b = mk(2), h = E.dhash(a);
  assert.equal(h.length, 64); assert.ok(E.hamming(h, E.dhash(a.map(v => v * .8 + 20))) <= 1); assert.ok(E.hamming(h, E.dhash(E.mirror(E.mirror(a)))) === 0);
  assert.ok(E.hamming(h, E.dhash(b)) > 14); assert.ok(E.hamming(h, E.dhash(E.mirror(a))) > 10); assert.equal(E.isFlat(new Array(4608).fill(9)), true);
});
test('fundraising estimate adds up', () => { const r = E.economics({ users: 1000, openRate: .1, convRate: .05, gift: 20, monthlyRate: .004, monthlyGift: 15, adoptions: 4, forwardRate: .15, forwardGift: 40, matchRate: .5, matchCap: 300, fee: 1.25, hosting: .5 }); assert.equal(r.once, 100); assert.equal(r.monthly, 60); assert.equal(Math.round(r.forward), 24); assert.equal(Math.round(r.match), 92); });

test('the safety reserve is spent last', () => { const L = E.newLedger(); E.addGift(L, { id: 'r', name: 'Reserve', rm: 100, kind: 'reserve' }); E.addGift(L, { id: 'a', name: 'A', rm: 10 });
  E.payOut(L, { petId: 'p', petName: 'P', rm: 15, what: 'Daily care' }); assert.equal(L.gifts[1].left, 0); assert.equal(L.gifts[0].left, 9500); assert.equal(E.balance(L), 9500); });
