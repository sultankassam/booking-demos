import { $, esc, ksh, fmt, span, near, today, add, gap, plural, sheet, toast, field, check, person, personRules, pay, qr, ownerLink, ics, wa, mine, strip, acts, pickRange, reveal, pill, phoneShow } from '../core/core.js';
import { db, BIZ, DEP, unit, open, taken, due, newRef, small, hits } from './data.js';
import { building } from './building.js';
strip('guest'); const q = { from: today(), to: add(today(), 2), g: 2 };
let B = null; try { B = building($('#c'), $('#tags'), db.get().units, id => show(id)); } catch (e) { console.warn('3D view off:', e); }
const list = $('#grid'); let picking = false;
list.innerHTML = db.get().units.map((u, i) => `<button class="flat ${i === 0 || i === 5 || i === 3 ? 'wide' : ''}" data-a="flat" data-u="${u.id}" data-r><div class="ph"><img src="../img/stays/${u.photos[0]}.jpg" alt="${u.name}, flat ${u.id}" loading="lazy"><span class="no"></span></div><div class="ln"><span>${u.id}, ${u.name}</span><span class="pr"></span></div><p>Sleeps ${u.sleeps}. ${u.has.join(', ')}.</p></button>`).join('');
function draw() {
  const s = db.get(), free = s.units.filter(u => u.sleeps >= q.g && open(s, u.id, q.from, q.to)), ids = new Set(free.map(u => u.id)), one = gap(q.from, q.to) === 1, when = q.from === today() ? 'tonight' : one ? fmt(q.from) : span(q.from, q.to);
  $('#head').textContent = free.length ? `Lit windows are free ${when}.` : `Every window is dark ${when}.`; $('#under').textContent = free.length ? 'Tap a window to look inside, then book it with M-Pesa.' : 'All the flats that fit are taken. Try other dates or fewer guests.';
  $('#d1').textContent = near(q.from); $('#d2').textContent = near(q.to); $('#gs').textContent = q.g; $('#fh').textContent = free.length ? `${plural(free.length, 'flat')} free, ${span(q.from, q.to)}` : 'Nothing free on those dates';
  s.units.forEach(u => { const e = $(`[data-u="${u.id}"]`, list), f = ids.has(u.id); e.classList.toggle('gone', !f); $('.no', e).textContent = f ? '' : u.sleeps < q.g ? `Sleeps ${u.sleeps}` : 'Taken on your dates'; $('.pr', e).textContent = ksh(u.price); B?.price(u.id, u.price); }); B?.free(ids);
}
const terms = (u, n) => { const total = u.price * n; return { total, dep: Math.ceil(total * DEP / 100) * 100 }; };
const sums = (u, n) => { const t = terms(u, n); return `<dl class="sum"><div><dt>${ksh(u.price)} for ${plural(n, 'night')}</dt><dd>${ksh(t.total)}</dd></div><div class="t"><dt>Deposit now</dt><dd>${ksh(t.dep)}</dd></div><div><dt>On arrival</dt><dd>${ksh(t.total - t.dep)}</dd></div></dl>`; };
async function dates(id) { const s = db.get(), r = await pickRange({ from: q.from, to: q.to, taken: d => id ? taken(s, id, d) : s.units.every(u => taken(s, u.id, d)) }); if (r) { Object.assign(q, r); draw(); } return r; }
async function show(id) {
  if (picking) return; picking = true; const inHero = scrollY < innerHeight * .5 && B; if (inHero) await B.focus(id); picking = false;
  const view = () => { const s = db.get(), u = unit(s, id), ok = open(s, id, q.from, q.to), fits = u.sleeps >= q.g; return `<div class="gal" tabindex="0" aria-label="Photos">${u.photos.map((p, i) => `<img src="../img/stays/${p}.jpg" alt="${u.name}, photo ${i + 1}">`).join('')}</div><h2>${u.id}, ${u.name}</h2><p>${u.about}</p><ul class="has"><li>Sleeps ${u.sleeps}</li>${u.has.map(h => `<li>${h}</li>`).join('')}<li>Wi-Fi</li><li>Parking</li></ul>
    <button class="opt" data-a="when"><span>${span(q.from, q.to)}<small>${plural(q.g, 'guest')}</small></span><b>Change</b></button>${ok && fits ? sums(u, gap(q.from, q.to)) + '<button class="btn full" data-a="book">Book this flat</button>' : `<p class="big">${fits ? 'Taken on these dates.' : `This one sleeps ${u.sleeps}.`}</p><button class="btn full" data-a="when">Pick other dates</button>`}`; };
  let next = false; const d = sheet(view(), { when: async () => { if (await dates(id)) d.draw(view()); }, book: () => { next = true; d.close(); book(id); } }, { onClose: () => { if (!next) B?.home(); } });
}
function book(id) {
  const n = gap(q.from, q.to), u = unit(db.get(), id), t = terms(u, n); let gone = false;
  const d = sheet(`<h2>Book ${u.id}, ${u.name}</h2><p>${span(q.from, q.to)}, ${plural(n, 'night')}, ${plural(q.g, 'guest')}</p><form novalidate class="opts">${person()}${field('eta', 'About what time will you arrive?', { type: 'time', value: '15:00' })}<fieldset class="opts"><legend>Pay now</legend><label class="opt"><input type="radio" name="amt" value="dep" checked><span>Deposit<small>${ksh(t.total - t.dep)} left to pay on arrival</small></span><b>${ksh(t.dep)}</b></label><label class="opt"><input type="radio" name="amt" value="all"><span>Everything<small>Nothing to pay on arrival</small></span><b>${ksh(t.total)}</b></label></fieldset><button class="btn full">Pay with M-Pesa</button></form>`, {}, { onClose: () => B?.home() });
  $('form', d).onsubmit = async e => {
    e.preventDefault(); if (gone) return; const v = check(d, { ...personRules, eta: [x => !!x, 'Pick a time'] }); if (!v) return; gone = true;
    const amount = $('[name=amt]:checked', d).value === 'all' ? t.total : t.dep, p = await pay({ to: BIZ, amount, phone: v.phone }); gone = false; if (!p) return;
    const ref = newRef(), ok = db.set(s => { if (!open(s, id, q.from, q.to)) return false; s.bookings.unshift({ ref, unit: id, in: q.from, out: q.to, guest: v.name, phone: v.phone, guests: q.g, eta: v.eta, total: t.total, paid: amount, pays: [{ ...p, how: 'M-Pesa' }], status: 'booked' }); return true; });
    d.close(); if (!ok) return sheet('<h2>Someone just took those dates</h2><p>In the real system your money is sent back straight away. Please pick other dates.</p>'); mine.set('stays', ref); pass(ref, true);
  };
}
function pass(ref, isNew) {
  const get = () => db.get().bookings.find(b => b.ref === ref);
  const view = () => { const b = get(), u = unit(db.get(), b.unit), link = ownerLink(small(b)); if (b.status === 'cancelled') return `<h2>Booking cancelled</h2><p>${b.refund ? `${ksh(b.refund)} goes back to ${esc(phoneShow(b.phone))}.` : 'It was too close to arrival for the deposit to come back.'}</p><button class="btn full" data-a="close">Look for other dates</button>`;
    return `<h2>${isNew ? `You're booked, ${esc(b.guest.split(' ')[0])}` : 'Your booking'}</h2><div class="pass"><p class="big">${b.unit}, ${u.name}<br>${span(b.in, b.out)}</p>${qr(link)}<p>Show this at the gate. The caretaker scans it to see your booking.</p><dl class="sum"><div><dt>Booking</dt><dd>${b.ref}</dd></div><div><dt>Paid</dt><dd>${ksh(b.paid)}</dd></div><div class="t"><dt>Left to pay</dt><dd>${ksh(due(b))}</dd></div></dl></div>
    ${due(b) ? `<button class="btn full" data-a="rest">Pay the remaining ${ksh(due(b))}</button>` : ''}<div class="row"><a class="btn alt small" target="_blank" rel="noopener" href="${esc(wa(`${BIZ}\nFlat ${b.unit}, ${span(b.in, b.out)}\nBooking ${b.ref}\nPaid ${ksh(b.paid)}, left to pay ${ksh(due(b))}\nArrive from 2pm, leave by 10am.`))}">Send to WhatsApp</a><button class="btn alt small" data-a="cal">Add to calendar</button>${b.status === 'booked' ? '<button class="btn alt small" data-a="move">Change dates</button><button class="btn alt small" data-a="stop">Cancel</button>' : ''}</div><p class="fine">Try it: scan the code with a second phone. The booking opens on the owner's side there.</p>`; };
  const d = sheet(view(), {
    rest: async () => { const b = get(), p = await pay({ to: BIZ, amount: due(b), phone: b.phone }); if (p) { db.set(s => { const b = s.bookings.find(b => b.ref === ref); b.paid += p.amount; b.pays.push({ ...p, how: 'M-Pesa' }); }); isNew = false; d.draw(view()); toast('All paid', 'Nothing left to pay on arrival'); } },
    cal: () => { const b = get(); ics({ title: `Stay at ${BIZ}, flat ${b.unit}`, start: b.in, end: b.out, where: 'South C, Nairobi', note: `Booking ${b.ref}. Left to pay: ${ksh(due(b))}` }); },
    move: async () => { const s = db.get(), b = get(), r = await pickRange({ from: b.in, to: b.out, taken: x => taken(s, b.unit, x, ref), title: 'Move your stay' }); if (!r) return; const total = unit(s, b.unit).price * gap(r.from, r.to); if (total < b.paid) return toast('That stay costs less than you paid', 'Message us and we will sort the difference'); if (db.set(s => { if (!open(s, b.unit, r.from, r.to, ref)) return false; Object.assign(s.bookings.find(b => b.ref === ref), { in: r.from, out: r.to, total }); return true; })) { isNew = false; d.draw(view()); toast('Dates changed', span(r.from, r.to)); } },
    stop: () => { const b = get(), back = gap(today(), b.in) >= 2; const c = sheet(`<h2>Cancel this booking?</h2><p>${back ? `You'll get your ${ksh(b.paid)} back.` : `You arrive in less than two days, so the ${ksh(b.paid)} you paid doesn't come back.`}</p><button class="btn bad full" data-a="yes">Cancel booking</button><button class="btn alt full" data-a="close">Keep it</button>`, { yes: () => { db.set(s => { const b = s.bookings.find(b => b.ref === ref); b.status = 'cancelled'; b.refund = back ? b.paid : 0; }); c.close(); d.draw(view()); } }); },
  }, { onClose: () => B?.home() });
}
acts(document.body, {
  dates: () => dates(), less: () => { q.g = Math.max(1, q.g - 1); draw(); }, more: () => { q.g = Math.min(4, q.g + 1); draw(); }, see: () => $('#flats').scrollIntoView(), flat: b => show(b.dataset.u),
  mine: () => { const r = mine.get('stays'), b = db.get().bookings.find(b => b.ref === r); b ? pass(r) : sheet('<h2>No booking yet</h2><p>Book a flat on this phone and it will show up here, with your QR code and what is left to pay.</p><button class="btn full" data-a="close">Find a flat</button>'); },
});
db.on(draw); draw(); reveal();
