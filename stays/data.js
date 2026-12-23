import { store, today, add, gap, dow, code } from '../core/core.js';
export const BIZ = 'Taa Apartments', DEP = .3, IN = '14:00', OUT = '10:00';
const U = [
  ['1A', 'Studio', 4500, 2, ['1a-bed', '1a-bath'], ['Double bed', 'Kitchenette', 'Desk by the window'], 'Small, bright and quiet. Good for one person working, or a couple passing through.'],
  ['1B', 'One bedroom', 5500, 2, ['1b-bed', '1b-living', '1b-bath'], ['Double bed', 'Separate sitting room', 'Washing machine'], 'A proper sitting room with an armchair by the window, and a washing machine for longer stays.'],
  ['2A', 'One bedroom', 6000, 3, ['2a-bed', '2a-living', '2a-bath'], ['King bed', 'Sofa bed', 'Smart TV'], 'Wide bedroom with a work table, plus a sofa that opens into a second bed.'],
  ['2B', 'One bedroom', 6500, 2, ['2b-bed', '2b-living'], ['King bed', 'Balcony', 'Smart TV'], 'The afternoon sun lands on the balcony at about five. Bring tea.'],
  ['3A', 'Two bedrooms', 9000, 4, ['3a-living', '3a-bed', '3a-bed2'], ['Two double beds', 'Full kitchen', 'Dining for four'], 'Room for a family: two bedrooms, a full kitchen and a table everyone fits around.'],
  ['3B', 'Top floor loft', 14000, 4, ['3b-living', '3b-view', '3b-bed'], ['King bed', 'City view', 'Large sofas'], 'The whole city in the window. People book this one for birthdays.'],
];
const units = () => U.map(([id, name, price, sleeps, photos, has, about]) => ({ id, name, price, sleeps, photos, has, about, off: false, blocked: [] }));
const seed = () => {
  const t = today(), B = (unit, s, n, guest, tail, pct, status = 'booked') => { const u = U.find(u => u[0] === unit), total = u[2] * n, paid = Math.round(total * pct / 100) * 100 / 1; return { ref: 'TA' + unit + tail, unit, in: add(t, s), out: add(t, s + n), guest, phone: 'Sample guest', guests: 2, eta: '15:00', total, paid: Math.round(total * pct), pays: [{ code: 'DEMO' + tail + unit, amount: Math.round(total * pct), at: add(t, Math.min(0, s - 4)), how: 'M-Pesa' }], status, sample: true }; };
  return { units: units(), bookings: [B('1A', -2, 2, 'Brian Otieno', '041', 1, 'in'), B('1A', 0, 3, 'Wanjiku Maina', '058', .3), B('2A', -1, 4, 'Halima Yusuf', '063', 1, 'in'), B('3A', 0, 2, 'The Kiptoo family', '077', .3), B('3B', 2, 2, 'Faith Achieng', '082', .3), B('1B', 4, 3, 'Daniel Mutua', '090', 1), B('2B', 6, 5, 'Priya Shah', '094', .3), B('3B', 8, 3, 'Kevin Njoroge', '101', .3), B('2A', 5, 3, 'Amina Hassan', '107', .3)] };
};
export const hits = (b, a, z) => b.status !== 'cancelled' && b.status !== 'left' && b.in < z && b.out > a;
const keep = (o, n) => { const own = o.bookings.filter(b => !b.sample && b.out >= add(today(), -30)); n.bookings = [...own, ...n.bookings.filter(s => !own.some(b => b.unit === s.unit && hits(b, s.in, s.out)))]; n.units.forEach(u => { const p = o.units.find(x => x.id === u.id); if (p) { u.price = p.price; u.off = p.off; u.blocked = p.blocked.filter(d => d >= today()); } }); return n; };
export const db = store('stays', seed, keep);
export const unit = (s, id) => s.units.find(u => u.id === id);
export const taken = (s, id, d, skip) => unit(s, id).off || unit(s, id).blocked.includes(d) || s.bookings.some(b => b.ref !== skip && b.unit === id && hits(b, d, add(d, 1)));
export const open = (s, id, a, z, skip) => { for (let d = a; d < z; d = add(d, 1)) if (taken(s, id, d, skip)) return false; return true; };
export const due = b => Math.max(0, b.total - b.paid);
export const newRef = () => 'TA' + code(5);
// Bookings that arrive by QR from another phone: copy only the fields we know, in the types we expect.
export function admit(o) {
  if (!o || typeof o !== 'object') return null; const s = db.get(), str = (v, n) => String(v ?? '').slice(0, n), day = v => /^\d{4}-\d\d-\d\d$/.test(v), ref = str(o.r, 12);
  if (!/^TA[A-Z0-9]{3,8}$/.test(ref) || !unit(s, o.u) || !day(o.a) || !day(o.z) || !(gap(o.a, o.z) > 0 && gap(o.a, o.z) < 181)) return null; if (s.bookings.some(b => b.ref === ref)) return ref;
  if (!open(s, o.u, o.a, o.z)) return 'clash'; const total = Math.max(0, +o.t || 0), paid = Math.min(total, Math.max(0, +o.p || 0));
  db.set(s => s.bookings.unshift({ ref, unit: o.u, in: o.a, out: o.z, guest: str(o.n, 60), phone: str(o.h, 20), guests: Math.min(9, +o.g || 1), eta: str(o.e, 5), total, paid, pays: [{ code: str(o.c, 14), amount: paid, at: today(), how: 'M-Pesa' }], status: 'booked' })); return ref;
}
export const small = b => ({ r: b.ref, u: b.unit, a: b.in, z: b.out, n: b.guest, h: b.phone, g: b.guests, e: b.eta, t: b.total, p: b.paid, c: b.pays.at(-1)?.code });
