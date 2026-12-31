// Every English text in the page code has a Malay one with the same values in it.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { MS } from '../ms.js'; import { translator } from '../i18n.js'; import * as E from '../engine.js'; import { RESCUERS } from '../pets.js';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

function texts(src) {
  const out = new Set();
  // step over ${...}, which can hold more templates, and return where it ends
  const hole = j => { for (let d = 1; d; j++) { if (src[j] === '`') j = template(j + 1); else if (src[j] === "'") j = src.indexOf("'", j + 1); else if (src[j] === '{') d++; else if (src[j] === '}') d--; } return j; };
  const template = (i, keep) => { let k = '', n = 0; for (; src[i] !== '`'; i++) if (src[i] === '$' && src[i + 1] === '{') { i = hole(i + 2) - 1; k += `{${n++}}`; } else k += src[i]; keep?.(k); return i; };
  for (let i = 0; i < src.length; i++) if (src[i] === '_' && src[i + 1] === '`' && !/[\w$]/.test(src[i - 1])) template(i + 2, k => out.add(k));
  return out;
}
const keys = new Set(['app.js', 'widget.js', 'embed.html'].flatMap(f => [...texts(read(f))]));
for (const f of ['index.html', 'embed.html']) for (const m of read(f).matchAll(/<(\w+)[^>]*\sdata-t>([\s\S]*?)<\/\1>/g)) keys.add(m[2].trim());
E.WINDOWS.forEach(w => keys.add(w));
E.oneOffCare({ species: 'dog', age: 24, vacc: 2, deworm: 2, neuter: 2 }).forEach(i => { keys.add(i.label); keys.add(i.label + ' (clinic invoice)'); });
Object.keys(JSON.parse(read('data/metrics.json')).scores).filter(k => k !== 'PawPool').forEach(k => keys.add(k));
['Daily care', 'A friend', 'A sponsor', 'Safety reserve (demo grant)', 'Other givers (demo)', 'Year 5 Cempaka', ...RESCUERS.filter(r => /rescuer|feeder|foster/.test(r))].forEach(k => keys.add(k));

test('nothing is left in English', () => { assert.ok(keys.size > 280); assert.deepEqual([...keys].filter(k => !(k in MS)), []); });
test('no translation is unused', () => assert.deepEqual(Object.keys(MS).filter(k => !keys.has(k)), []));
test('values and tags survive translation', () => { const marks = s => (s.match(/\{\d\}|<\/?\w+[^>]*>/g) || []).sort().join(); for (const [k, v] of Object.entries(MS)) assert.equal(marks(v), marks(k), k); });
test('the sample description keeps its word count, which the forecast uses', () => { const k = Object.keys(MS).find(k => k.startsWith('Gentle boy')); assert.equal(MS[k].split(' ').length, k.split(' ').length); });
test('typed text is never read as a placeholder', () => { const _ = translator('ms'); assert.equal(_`${'{1}'} waited ${3}.`, '{1} menunggu selama 3.'); assert.equal(translator('en')`${'a'} waited ${3}.`, 'a waited 3.'); });
