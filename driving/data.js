import { store, today, add, dow, code } from '../core/core.js';
export const BIZ = 'Songa Driving School', TIMES = ['08:00', '09:30', '11:00', '13:30', '15:00', '16:30'];
const courses = () => [
  { id: 'man', name: 'Manual car', price: 14500, n: 15, about: 'Clutch, gears and hill starts. With this one you can drive both kinds of car.' },
  { id: 'auto', name: 'Automatic car', price: 16500, n: 15, about: 'Two pedals and no stalling. You can only drive automatics afterwards.' },
  { id: 'moto', name: 'Motorbike', price: 8500, n: 10, about: 'Balance, braking and riding safely in traffic. We lend you the helmet.' },
  { id: 'back', name: 'Refresher', price: 6000, n: 5, about: 'You have a licence but you are scared of the road. Five calm lessons.' }];
const inst = () => [{ id: 'k', name: 'Mr Karanja', car: 'White Axio, manual', does: ['man', 'back'], off: [] }, { id: 'a', name: 'Ms Achieng', car: 'Red Vitz, automatic', does: ['auto', 'back'], off: [] }, { id: 'h', name: 'Mr Hussein', car: 'Blue Probox and the Boxer', does: ['man', 'moto'], off: [] }];
export const work = d => dow(d) !== 0;
export const nextDays = (n, from = today()) => { const o = []; for (let d = from; o.length < n; d = add(d, 1)) if (work(d)) o.push(d); return o; };
const seed = () => {
  const C = courses(), days = nextDays(6), S = (t, name, course, part, done, score) => { const c = C.find(c => c.id === course), paid = Math.round(c.price * part / 3); return { ref: 'SG' + t, name, phone: 'Sample student', course, price: c.price, n: c.n, plan: part === 3 ? 'full' : 'three', paid, pays: [{ code: 'DEMO' + t, amount: paid, at: add(today(), -done - 2), how: 'M-Pesa' }], past: done, score, sample: true }; };
  const students = [S('201', 'Mercy Wambui', 'auto', 3, 9, 7), S('202', 'Ali Abdi', 'man', 1, 5, 6), S('203', 'Joan Chebet', 'man', 2, 7, 8), S('204', 'Peter Omondi', 'moto', 3, 4, 5), S('205', 'Zainab Noor', 'back', 1, 1, null), S('206', 'Collins Mwangi', 'man', 1, 2, 4)];
  const L = (ref, i, d, t, status = 'booked') => ({ id: ref + d + t, ref, inst: i, date: days[d], time: TIMES[t], status, sample: true });
  return { courses: C, inst: inst(), students, lessons: [L('SG201', 'a', 0, 0), L('SG202', 'k', 0, 1), L('SG203', 'k', 0, 3), L('SG204', 'h', 0, 2), L('SG205', 'a', 0, 4), L('SG206', 'h', 0, 5), L('SG201', 'a', 1, 0), L('SG203', 'k', 1, 1), L('SG204', 'h', 1, 2), L('SG206', 'k', 2, 0), L('SG205', 'a', 2, 3), L('SG201', 'a', 3, 1)] };
};
const keep = (o, n) => { const own = o.students.filter(s => !s.sample), ids = new Set(own.map(s => s.ref)), l = o.lessons.filter(x => ids.has(x.ref)); n.students = [...own, ...n.students]; n.lessons = [...l, ...n.lessons.filter(x => !l.some(y => y.inst === x.inst && y.date === x.date && y.time === x.time))]; n.courses.forEach(c => { const p = o.courses.find(x => x.id === c.id); if (p) c.price = p.price; }); n.inst.forEach(i => { i.off = (o.inst.find(x => x.id === i.id)?.off || []).filter(d => d >= today()); }); return n; };
export const db = store('driving', seed, keep);
export const course = (s, id) => s.courses.find(c => c.id === id), who = (s, r) => s.students.find(x => x.ref === r), teacher = (s, id) => s.inst.find(i => i.id === id), owes = x => Math.max(0, x.price - x.paid);
export const doneOf = (s, x) => (x.past || 0) + s.lessons.filter(l => l.ref === x.ref && l.status === 'done').length;
export const usedOf = (s, x) => (x.past || 0) + s.lessons.filter(l => l.ref === x.ref && l.status !== 'moved').length;
export const unlocked = x => Math.min(x.n, Math.floor(x.n * x.paid / x.price + 1e-6)); // lessons open up as fees are paid
export const nextPart = x => Math.min(owes(x), Math.ceil(x.price / 3));
const nowT = () => new Date().toTimeString().slice(0, 5);
export const freeSlots = (s, i, d) => !work(d) || teacher(s, i).off.includes(d) ? [] : TIMES.filter(t => (d > today() || t > nowT()) && !s.lessons.some(l => l.inst === i && l.date === d && l.time === t && l.status === 'booked'));
export const newRef = () => 'SG' + code(5);
export function admit(o) {
  if (!o || typeof o !== 'object') return null; const s = db.get(), str = (v, n) => String(v ?? '').slice(0, n), ref = str(o.r, 12), c = course(s, o.k); if (!/^SG[A-Z0-9]{3,8}$/.test(ref) || !c) return null; if (who(s, ref)) return ref; const price = Math.max(1, +o.t || c.price), paid = Math.min(price, Math.max(0, +o.p || 0));
  db.set(s => s.students.unshift({ ref, name: str(o.n, 60), phone: str(o.h, 20), course: c.id, price, n: c.n, plan: paid < price ? 'three' : 'full', paid, pays: [{ code: str(o.c, 14), amount: paid, at: today(), how: 'M-Pesa' }], past: 0, score: null })); return ref;
}
export const small = x => ({ r: x.ref, k: x.course, n: x.name, h: x.phone, t: x.price, p: x.paid, c: x.pays.at(-1)?.code });
