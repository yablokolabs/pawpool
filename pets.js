// Made-up pets and rescuers for the demo, and the drawing used when a pet has no photo.
import { rng } from './engine.js';

const R = ['Rumah Ekor (demo)', 'Kak Ina, home rescuer (demo)', 'Subang Second Chance (demo)', 'Pak Din, feeder (demo)', 'Ipoh Paw Corner (demo)', 'Mei, foster home (demo)'];
// name, species, age in months, gender, size, vaccinated, dewormed, neutered, health, waited, rescuer, breed kind, photos, words
const T = [
  ['Milo','dog',36,1,2,1,1,1,1,41,0,0,4,40],['Kuih','cat',2,2,1,2,1,2,1,3,1,0,5,30],['Bruno','dog',72,1,3,1,1,1,1,83,0,0,2,55],
  ['Teh Tarik','cat',14,1,2,1,1,2,1,27,2,0,3,25],['Sambal','cat',8,2,2,2,2,2,2,12,1,0,2,18],['Ondeh','dog',2,2,1,2,1,2,1,5,3,0,6,60],
  ['Rocky','dog',60,1,3,2,2,2,1,66,3,0,1,12],['Putih','cat',24,2,2,1,1,1,1,35,2,0,4,48],['Belang','cat',5,1,1,2,1,2,1,8,4,0,3,22],
  ['Durian','dog',18,1,2,1,1,2,1,30,4,0,3,35],['Snowy','cat',10,2,2,1,1,1,1,4,5,2,7,80],['Kopi','dog',4,1,2,2,2,2,1,10,5,0,2,20],
  ['Manja','cat',48,2,2,1,1,1,3,74,0,0,2,44],['Chilli','dog',9,2,2,1,1,2,1,16,2,0,4,38],['Bola','cat',3,3,1,2,2,2,1,6,1,0,1,8],
  ['Lucky','dog',96,1,2,1,1,1,2,92,3,0,3,70],['Mochi','cat',6,2,2,1,1,2,1,14,5,1,5,41],['Tompok','cat',30,1,2,2,1,2,1,52,4,0,1,10],
  ['Biscuit','dog',3,1,1,2,1,2,1,2,2,0,6,52],['Hitam','dog',24,2,2,1,1,1,1,48,0,0,2,26],
];
const COAT = ['#c98f4e','#7a6a5c','#e3c08d','#4b4a4f','#b9b3ab','#d97f3e','#f0e6d8','#6f4a35'];

export function seedPets() {
  const r = rng(11);
  return T.map((t, i) => ({
    id: 'p' + (i + 1), name: t[0], species: t[1], age: t[2], gender: t[3], size: t[4], fur: 1 + Math.floor(r() * 2),
    vacc: t[5], deworm: t[6], neuter: t[7], health: t[8], waited: t[9], rescuer: R[t[10]], breed: t[11], photos: t[12],
    description: 'word '.repeat(t[13]).trim(), fee: 0, qty: 1, kl: t[10] < 4 ? 1 : 0, video: 0,
    coat: COAT[Math.floor(r() * COAT.length)], patch: r() < .45, paid: t[9] > 6 ? ['vaccine', 'deworm', 'neuter'] : [], status: 'waiting', checkin: true,
  }));
}
export const RESCUERS = R;
export const NEWCOMERS = ['Cendol', 'Pepper', 'Nasi', 'Coco', 'Roti', 'Ginger', 'Laksa', 'Bubbles', 'Satay', 'Oreo', 'Pandan', 'Shadow', 'Kaya', 'Sunny', 'Dodol', 'Smokey', 'Kelapa', 'Max', 'Murtabak', 'Luna', 'Keropok', 'Toby', 'Gula', 'Rusty', 'Serai', 'Bella', 'Cempedak', 'Simba', 'Jagung', 'Poppy'];
/** A made-up pet for the weekly arrivals in the demo. */
export function newcomer(name, seed) {
  const r = rng(seed + 77), age = [2, 2, 3, 5, 8, 12, 24, 48][Math.floor(r() * 8)], done = r() < .5;
  return {
    id: 'n' + name + seed, name, species: r() < .5 ? 'cat' : 'dog', age, gender: 1 + Math.floor(r() * 2), size: 1 + Math.floor(r() * 3), fur: 1 + Math.floor(r() * 2),
    vacc: done ? 1 : 2, deworm: done ? 1 : 2, neuter: age >= 12 && r() < .5 ? 1 : 2, health: 1, waited: 0, rescuer: R[Math.floor(r() * R.length)], breed: 0, photos: 1 + Math.floor(r() * 5),
    description: 'word '.repeat(10 + Math.floor(r() * 40)).trim(), fee: 0, qty: 1, kl: 0, video: 0, coat: COAT[Math.floor(r() * COAT.length)], patch: r() < .45, paid: [], status: 'waiting', checkin: true,
  };
}
export const pickCoat = seed => COAT[Math.floor(rng(seed)() * COAT.length)];

export function avatar(p, label = `Drawing of a ${p.species}`) {
  const c = p.coat || COAT[0], d = 'rgba(0,0,0,.22)', young = p.age < 6, e = young ? 5 : 4;
  const ears = p.species === 'cat'
    ? `<path d="M22 40 20 14 42 28Z M78 40 80 14 58 28Z" fill="${c}"/><path d="M26 34 25 21 37 29Z M74 34 75 21 63 29Z" fill="#f2b8ac"/>`
    : `<path d="M27 26C10 22 9 50 17 60c6 5 12-8 14-20Z M73 26c17-4 18 24 10 34-6 5-12-8-14-20Z" fill="${c}"/><path d="M27 26C10 22 9 50 17 60c6 5 12-8 14-20Z M73 26c17-4 18 24 10 34-6 5-12-8-14-20Z" fill="${d}"/>`;
  const patch = p.patch ? `<ellipse cx="64" cy="43" rx="13" ry="14" fill="${d}"/>` : '';
  const face = p.species === 'cat'
    ? `<path d="M46 60h8l-4 5Z" fill="#c96f64"/><path d="M50 65v4m0 0c-3 5-8 4-9 1m9-1c3 5 8 4 9 1" stroke="#33302e" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M34 62 18 59m16 8-15 3m47-8 16-3m-16 8 15 3" stroke="#33302e" stroke-width="1.3" opacity=".6"/>`
    : `<ellipse cx="50" cy="66" rx="15" ry="12" fill="#fff" opacity=".75"/><ellipse cx="50" cy="60" rx="6" ry="4.5" fill="#33302e"/><path d="M50 64v6m0 0c-3 4-7 3-8 1m8-1c3 4 7 3 8 1" stroke="#33302e" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${label}"><rect width="100" height="100" fill="#c7d2fe"/><ellipse cx="50" cy="104" rx="34" ry="22" fill="${c}"/>${ears}<ellipse cx="50" cy="51" rx="30" ry="27" fill="${c}"/>${patch}<circle cx="38" cy="48" r="${e}" fill="#2b2827"/><circle cx="62" cy="48" r="${e}" fill="#2b2827"/><circle cx="39.5" cy="46.5" r="1.4" fill="#fff"/><circle cx="63.5" cy="46.5" r="1.4" fill="#fff"/>${face}</svg>`;
}
