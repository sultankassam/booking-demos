import { $, esc, ksh, fmt, near, today, sheet, toast, field, check, person, personRules, pay, qr, ownerLink, ics, wa, mine, strip, acts, pill, phoneShow } from '../core/core.js';
import { db, BIZ, FEE, KINDS, DRS, ALL, tooth, days, slots, get, owes, doc, newRef, small, chart } from './data.js';
strip('guest');

let teeth = [];
const host = $('#tooth-ui');

// Anatomical interactive adult dental arch chart (FDI numbering)
function renderToothChart() {
  const cx = 190, cy = 205;
  const arch = [];
  for (const n of ALL) {
    const q = Math.floor(n / 10), i = n % 10; // i=1 front incisor .. 8 wisdom tooth
    const angle = (i - 0.52) / 8 * 1.44;
    const sx = (q === 1 || q === 4) ? -1 : 1; // viewer left = patient right
    const sy = q < 3 ? -1 : 1;
    const rx = 126, ry = 136;
    const x = cx + sx * Math.sin(angle) * rx;
    const y = cy + sy * (18 + Math.cos(angle) * ry);
    const w = i >= 6 ? 25 : i >= 4 ? 21 : i === 3 ? 19 : i === 1 ? 21 : 18;
    const h = i >= 6 ? 26 : i >= 4 ? 22 : i === 3 ? 23 : 21;
    const rot = sx * (sy < 0 ? 1 : -1) * (angle * 180 / Math.PI) * 0.85;
    const sel = teeth.includes(n);
    arch.push(`<g class="tooth-btn${sel ? ' sel' : ''}" data-t="${n}" role="button" tabindex="0" aria-pressed="${sel}" aria-label="${esc(tooth(n))}"><title>${esc(tooth(n))}</title><g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(1)})"><rect class="t-shape" x="${(-w / 2).toFixed(1)}" y="${(-h / 2).toFixed(1)}" width="${w}" height="${h}" rx="${i >= 6 ? 7 : 6}" fill="#fff" stroke="#3a1522" stroke-width="1.4"/><text y="3.5" text-anchor="middle" font-size="9.5" font-weight="600" fill="#6f525c" pointer-events="none">${n}</text></g></g>`);
  }
  host.innerHTML = `<svg viewBox="0 0 380 410" role="group" aria-label="Interactive adult tooth chart">
    <path d="M58 178 C58 46, 322 46, 322 178" fill="none" stroke="#f2e4e7" stroke-width="34" stroke-linecap="round"/>
    <path d="M58 232 C58 364, 322 364, 322 232" fill="none" stroke="#f2e4e7" stroke-width="34" stroke-linecap="round"/>
    <line x1="28" y1="205" x2="352" y2="205" stroke="rgba(58,21,34,.12)" stroke-dasharray="4 4"/>
    <line x1="190" y1="120" x2="190" y2="290" stroke="rgba(58,21,34,.1)" stroke-dasharray="4 4"/>
    <text x="190" y="138" text-anchor="middle" font-size="11" font-weight="700" letter-spacing="1.2" fill="#8b6b76">UPPER</text>
    <text x="190" y="280" text-anchor="middle" font-size="11" font-weight="700" letter-spacing="1.2" fill="#8b6b76">LOWER</text>
    <text x="32" y="198" font-size="10" font-weight="650" letter-spacing="0.8" fill="#8b6b76">RIGHT</text>
    <text x="348" y="198" text-anchor="end" font-size="10" font-weight="650" letter-spacing="0.8" fill="#8b6b76">LEFT</text>
    ${arch.join('')}
  </svg>`;
}

host.addEventListener('click', e => { const g = e.target.closest('[data-t]'); if (g) toggle(+g.dataset.t); });
host.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const g = e.target.closest('[data-t]'); if (g) { e.preventDefault(); toggle(+g.dataset.t); } } });

$('#sel').innerHTML = '<option value="">all 32 teeth</option>' + ALL.map(n => `<option value="${n}">${tooth(n)}</option>`).join('');
$('#sel').onchange = e => { if (e.target.value) { const n = +e.target.value; if (!teeth.includes(n)) toggle(n); e.target.value = ''; } };

function toggle(n) { teeth = teeth.includes(n) ? teeth.filter(x => x !== n) : teeth.length > 5 ? teeth : [...teeth, n]; draw(); }
function draw() {
  renderToothChart();
  $('#which').textContent = teeth.length === 0 ? 'Nothing marked yet' : teeth.length === 1 ? tooth(teeth[0]) : `${teeth.length} teeth marked`;
  $('#clr').hidden = !teeth.length;
  $('#go').textContent = teeth.length ? 'Book for marked teeth' : 'Book a check-up';
}
draw();

$('#kinds').innerHTML = Object.entries(KINDS).map(([k, [n, m, p]]) => `<button data-a="kind" data-k="${k}"><b>${n}</b><span>${m} minutes</span><span>${k === 'white' ? '' : 'from '}${ksh(p)}</span></button>`).join('');
const when = (k, st) => { const s = db.get(), m = KINDS[k][1] + (st.nerv ? 15 : 0), D = days(12), fr = slots(s, st.dr, st.day, m, st.skip); return `<div><p class="lbl">Which day?</p><div class="days">${D.map(d => `<button type="button" data-a="day" data-d="${d}" aria-pressed="${d === st.day}" ${slots(s, st.dr, d, m, st.skip).length ? '' : 'disabled'}><small>${fmt(d, { weekday: 'short' })}</small>${fmt(d, { day: 'numeric', month: 'short' })}</button>`).join('')}</div></div><div><p class="lbl">What time?</p><div class="times">${fr.map(t => `<button type="button" data-a="time" data-t="${t}" aria-pressed="${t === st.time}">${t}</button>`).join('') || 'No times left that day.'}</div></div>`; };
const firstDay = (k, dr, nerv) => days(12).find(d => slots(db.get(), dr, d, KINDS[k][1] + (nerv ? 15 : 0)).length);
function book(kind) {
  const st = { k: kind, dr: 'm', nerv: false, time: null, name: '', phone: '', note: '' }; st.day = firstDay(kind, 'm'); let busy = false;
  const view = () => `<h2>Book your visit</h2>${teeth.length ? `<div class="marks">${chart(teeth)}<div><b>${teeth.map(tooth).join('<br>')}</b><p class="dim">Marked for the dentist</p></div></div>` : ''}<form novalidate class="opts"><label class="f"><span>What is it for?</span><select id="k">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${k === st.k ? 'selected' : ''}>${v[0]}, ${v[1]} minutes</option>`).join('')}</select></label><label class="f"><span>Dentist</span><select id="dr">${DRS.map(d => `<option value="${d.id}" ${d.id === st.dr ? 'selected' : ''}>${d.name}</option>`).join('')}</select></label><label class="opt"><input type="checkbox" id="nerv" ${st.nerv ? 'checked' : ''}><span>I get nervous<small>We add 15 minutes and take it slowly</small></span></label>${when(st.k, st)}${person(st)}${field('note', 'Anything we should know?', { value: st.note, hint: 'Allergies, medicine, or when it started. Optional.', attrs: 'maxlength="200"' })}<button class="btn full">${st.time ? `Pay ${ksh(FEE)} and book ${near(st.day)}, ${st.time}` : 'Pick a time first'}</button><p class="fine">The booking fee comes off your bill.</p></form>`;
  const hold = () => { ['name', 'phone', 'note'].forEach(i => { st[i] = $('#' + i, d).value; }); }, re = () => { hold(); const x = $('.days', d).scrollLeft; d.draw(view()); $('.days', d).scrollLeft = x; };
  const d = sheet(view(), { day: b => { st.day = b.dataset.d; st.time = null; re(); }, time: b => { st.time = b.dataset.t; re(); } });
  d.addEventListener('change', e => { if (['k', 'dr', 'nerv'].includes(e.target.id)) { st.k = $('#k', d).value; st.dr = $('#dr', d).value; st.nerv = $('#nerv', d).checked; if (!slots(db.get(), st.dr, st.day, KINDS[st.k][1] + (st.nerv ? 15 : 0)).includes(st.time)) st.time = null; if (!slots(db.get(), st.dr, st.day, KINDS[st.k][1] + (st.nerv ? 15 : 0)).length) st.day = firstDay(st.k, st.dr, st.nerv); re(); } });
  d.addEventListener('submit', async e => { e.preventDefault(); if (busy) return; if (!st.time) return toast('Pick a time first'); hold(); const v = check(d, personRules); if (!v) return; busy = true; const p = await pay({ to: BIZ, amount: FEE, phone: v.phone }); busy = false; if (!p) return; const ref = newRef(), mins = KINDS[st.k][1] + (st.nerv ? 15 : 0); if (!db.set(s => { if (!slots(s, st.dr, st.day, mins).includes(st.time)) return false; s.visits.unshift({ ref, name: v.name, phone: v.phone, kind: st.k, teeth: [...teeth], note: [st.nerv ? 'Gets nervous.' : '', st.note.trim()].filter(Boolean).join(' '), dr: st.dr, date: st.day, time: st.time, mins, paid: FEE, pays: [{ ...p, how: 'M-Pesa' }], bill: [], status: 'booked' }); return true; })) { st.time = null; re(); return toast('Someone just took that time', 'Pick another one'); } mine.set('dental', ref); teeth = []; draw(); d.close(); pass(ref, true); });
}
function pass(ref, isNew) {
  const view = () => { const v = get(db.get(), ref); if (v.status === 'cancelled') return `<h2>Visit cancelled</h2><p>${ksh(v.paid)} goes back to ${esc(phoneShow(v.phone))}.</p><button class="btn full" data-a="close">Close</button>`; const done = v.status === 'done'; return `<h2>${done ? 'Your bill' : isNew ? `Confirmed, ${esc(v.name.split(' ')[0])}` : 'Your visit'}</h2>${done ? `<dl class="sum">${v.bill.map(b => `<div><dt>${esc(b.item)}</dt><dd>${ksh(b.price)}</dd></div>`).join('')}<div><dt>Already paid</dt><dd>${ksh(v.paid)}</dd></div><div class="t"><dt>Left to pay</dt><dd>${ksh(owes(v))}</dd></div></dl>${owes(v) ? `<button class="btn full" data-a="pay">Pay ${ksh(owes(v))} with M-Pesa</button>` : pill('Fully paid', 'good')}` : `<div class="pass"><p class="big">${near(v.date)} at ${v.time}<br>${doc(v.dr).name}</p>${qr(ownerLink(small(v)))}<p class="dim">${KINDS[v.kind][0]}. Show this at the front desk.</p>${v.teeth.length ? `<p class="dim">Marked: ${v.teeth.map(tooth).join('; ')}</p>` : ''}</div>`}<div class="row"><a class="btn alt small" target="_blank" rel="noopener" href="${esc(wa(`${BIZ}\n${KINDS[v.kind][0]}\n${fmt(v.date)} at ${v.time} with ${doc(v.dr).name}\nBooking ${ref}`))}">Send to WhatsApp</a>${done ? '' : '<button class="btn alt small" data-a="cal">Add to calendar</button>'}${v.status === 'booked' && v.date > today() ? '<button class="btn alt small" data-a="move">Move</button><button class="btn alt small" data-a="stop">Cancel</button>' : ''}</div>`; };
  const re = () => d.open && d.draw(view()), d = sheet(view(), { cal: () => { const v = get(db.get(), ref); ics({ title: BIZ, start: v.date, time: v.time, mins: v.mins, where: 'South C, Nairobi', note: `${KINDS[v.kind][0]} with ${doc(v.dr).name}. Booking ${ref}` }); }, pay: async () => { const v = get(db.get(), ref), p = await pay({ to: BIZ, amount: owes(v), phone: v.phone }); if (p) { db.set(s => { const v = get(s, ref); v.paid += p.amount; v.pays.push({ ...p, how: 'M-Pesa' }); }); toast('Payment received', p.code); } }, stop: () => { const c = sheet(`<h2>Cancel this visit?</h2><p>Your ${ksh(FEE)} comes back to you.</p><button class="btn bad full" data-a="y">Cancel visit</button>`, { y: () => { db.set(s => { get(s, ref).status = 'cancelled'; }); c.close(); } }); }, move: () => move(ref) }, { onClose: () => off() }), off = db.on(re);
}
function move(ref) { const v = get(db.get(), ref), st = { dr: v.dr, day: v.date, time: null, skip: ref, nerv: v.mins > KINDS[v.kind][1] }, view = () => `<h2>Move your visit</h2>${when(v.kind, st)}<button class="btn full" data-a="ok" ${st.time ? '' : 'disabled'}>${st.time ? `Move to ${near(st.day)}, ${st.time}` : 'Pick a time'}</button>`, d = sheet(view(), { day: b => { st.day = b.dataset.d; st.time = null; d.draw(view()); }, time: b => { st.time = b.dataset.t; d.draw(view()); }, ok: () => { if (db.set(s => { if (!slots(s, st.dr, st.day, v.mins, ref).includes(st.time)) return false; Object.assign(get(s, ref), { date: st.day, time: st.time }); return true; })) { d.close(); toast('Visit moved', `${near(st.day)} at ${st.time}`); } } }); }
acts(document.body, { go: () => book(teeth.length ? 'pain' : 'clean'), kind: b => book(b.dataset.k), clean: () => book('clean'), clear: () => { teeth = []; draw(); }, mine: () => { const r = mine.get('dental'); r && get(db.get(), r) ? pass(r) : sheet('<h2>No visit booked yet</h2><p>Book on this phone and your visit, QR code and bill will show up here.</p><button class="btn full" data-a="close">Close</button>'); } });
