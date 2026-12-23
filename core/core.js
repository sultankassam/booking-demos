// Shared engine for every demo: dates, storage, payments, passes and dialogs.
// Data lives in this browser only (localStorage). Swap `store` for an API client to go live.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ksh = n => 'KSh ' + Math.round(Number(n) || 0).toLocaleString('en-KE');
export const embedded = self !== top;
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- dates: always "YYYY-MM-DD" in local time ---------- */
const p2 = n => String(n).padStart(2, '0');
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const today = () => iso(new Date());
export const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const gap = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const dow = s => parse(s).getDay();
export const fmt = (s, o = { weekday: 'short', day: 'numeric', month: 'short' }) => parse(s).toLocaleDateString('en-GB', o);
export const near = s => { const g = gap(today(), s); return g === 0 ? 'Today' : g === 1 ? 'Tomorrow' : g === -1 ? 'Yesterday' : fmt(s); };
export const span = (a, b) => a.slice(0, 7) === b.slice(0, 7) ? `${+a.slice(8)} to ${fmt(b, { day: 'numeric', month: 'short' })}` : `${fmt(a, { day: 'numeric', month: 'short' })} to ${fmt(b, { day: 'numeric', month: 'short' })}`;
export const plural = (n, w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`;

/* ---------- ids and phone numbers ---------- */
const AZ = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const code = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => AZ[x % AZ.length]).join('');
export const phoneOk = p => /^(?:\+?254|0)[17]\d{8}$/.test(String(p).replace(/[\s-]/g, ''));
export const phone254 = p => String(p).replace(/\D/g, '').replace(/^0/, '254');
export const phoneShow = p => { const d = phone254(p).replace(/^254/, '0'); return d.length === 10 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : String(p); };
// Sample people have no usable number, so nobody real is ever messaged by accident.
export const wa = (text, p) => 'https://wa.me/' + (p && phoneOk(p) ? phone254(p) : '') + '?text=' + encodeURIComponent(text);

/* ---------- storage with live sync between tabs and frames ---------- */
export function store(key, make, keep) {
  const k = 'demo.' + key, ch = 'BroadcastChannel' in self ? new BroadcastChannel(k) : null, subs = new Set();
  const write = s => { try { localStorage.setItem(k, JSON.stringify(s)); } catch { /* private mode: memory only */ } mem = s; };
  const fresh = () => ({ ...make(), made: today() });
  let mem = null;
  const read = () => {
    let s = null; try { s = JSON.parse(localStorage.getItem(k)); } catch { /* corrupt */ }
    s ??= mem;
    if (!s) { s = fresh(); write(s); }
    else if (s.made !== today()) { s = keep(s, fresh()); write(s); } // sample data always starts from today
    return s;
  };
  const tell = () => subs.forEach(f => f(read()));
  ch?.addEventListener('message', tell); addEventListener('storage', e => e.key === k && tell());
  return {
    get: read,
    set(fn) { const s = read(), r = fn(s); write(s); tell(); ch?.postMessage(1); return r; },
    on(f) { subs.add(f); return () => subs.delete(f); },
    reset() { write(fresh()); tell(); ch?.postMessage(1); },
  };
}
export const mine = { get: k => { try { return localStorage.getItem('demo.mine.' + k); } catch { return null; } }, set: (k, v) => { try { v ? localStorage.setItem('demo.mine.' + k, v) : localStorage.removeItem('demo.mine.' + k); } catch { /* ignore */ } } };

/* ---------- actions: <button data-a="name"> ---------- */
export function acts(root, map) {
  root.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && root.contains(b) && map[b.dataset.a]) { if (b.tagName === 'A') e.preventDefault(); map[b.dataset.a](b, e); } });
}
export function sheet(html, map = {}, { wide = false, onClose } = {}) {
  const d = document.createElement('dialog'); d.className = 'sheet' + (wide ? ' wide' : '');
  const x = '<button class="x" data-a="close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  d.draw = h => { const t = d.scrollTop; d.innerHTML = x + `<div class="in">${h}</div>`; d.scrollTop = t; };
  d.draw(html); document.body.append(d);
  acts(d, { close: () => d.close(), ...map });
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => { d.remove(); onClose?.(); });
  d.showModal(); return d;
}
export function toast(msg, sub = '') {
  let h = $('.toasts'); if (!h) { h = document.createElement('div'); h.className = 'toasts'; h.setAttribute('role', 'status'); document.body.append(h); }
  if (h.showPopover) { h.popover = 'manual'; try { h.hidePopover(); } catch { /* not open */ } h.showPopover(); }
  h.replaceChildren(); // newest only, so messages never pile up over the page
  const t = document.createElement('div'); t.className = 'toast'; t.onclick = () => t.remove(); t.innerHTML = `<b>${esc(msg)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`; h.append(t);
  setTimeout(() => { t.classList.add('bye'); setTimeout(() => t.remove(), 300); }, 4200);
}
let ac; export function ding() {
  try {
    ac ??= new AudioContext(); if (ac.state !== 'running') return;
    [[1320, 0], [1760, .11]].forEach(([f, t]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.0001, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(.12, ac.currentTime + t + .01); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + t + .5); o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .55); });
  } catch { /* sound is a bonus */ }
}
addEventListener('pointerdown', () => { try { ac ??= new AudioContext(); ac.resume(); } catch { /* ignore */ } }, { once: true });

/* ---------- forms ---------- */
export const field = (id, label, { type = 'text', value = '', hint = '', attrs = '' } = {}) =>
  `<label class="f" for="${id}"><span>${label}</span><input id="${id}" name="${id}" type="${type}" value="${esc(value)}" ${attrs}>${hint ? `<small>${hint}</small>` : ''}<em class="err" aria-live="polite"></em></label>`;
export function check(root, rules) {
  let first; const out = {};
  for (const [id, [test, msg]] of Object.entries(rules)) {
    const i = $('#' + id, root), v = i.value.trim(), ok = test(v); out[id] = v;
    i.closest('.f').classList.toggle('bad', !ok); i.setAttribute('aria-invalid', !ok); $('.err', i.closest('.f')).textContent = ok ? '' : msg; if (!ok) first ??= i;
  }
  first?.focus(); return first ? null : out;
}
export const person = (v = {}) => field('name', 'Your name', { value: v.name, attrs: 'autocomplete="name"' }) + field('phone', 'M-Pesa number', { type: 'tel', value: v.phone, hint: 'Any number works here. Nothing is sent to it.', attrs: 'autocomplete="tel" placeholder="07XX XXX XXX"' });
export const personRules = { name: [v => v.length > 1, 'Enter your name'], phone: [phoneOk, 'Enter a number like 0712 345 678'] };

/* ---------- payment. Pretend only: never asks for a PIN, never moves money ---------- */
export function pay({ to, amount, phone }) {
  return new Promise(done => {
    let result = null, alive = true;
    const ask = () => `<h2>Check your phone</h2><p>We've asked ${esc(phoneShow(phone))} for <b>${ksh(amount)}</b>.</p>
      <div class="stk"><div class="stk-top">M-Pesa request</div><p>Pay ${ksh(amount)} to ${esc(to)}?</p><div class="row"><button class="btn alt" data-a="no">Cancel</button><button class="btn" data-a="yes">Approve</button></div></div>
      <p class="fine">This box stands in for the M-Pesa message. In the real system it appears on the customer's own phone, and they type their PIN there, never on the website.</p>`;
    const d = sheet(ask(), {
      yes: () => { d.draw(`<div class="wait"><i></i><h2>Confirming with M-Pesa</h2></div>`); setTimeout(() => { if (!alive) return; result = { code: 'DEMO' + code(6), amount, at: today() }; d.close(); }, 1300); },
      no: () => d.draw(`<h2>Payment cancelled</h2><p>Nothing was paid and nothing is booked yet.</p><button class="btn full" data-a="again">Try again</button>`),
      again: () => d.draw(ask()),
    }, { onClose: () => { alive = false; done(result); } });
  });
}

/* ---------- passes: the QR carries the booking, so a second phone can open it ---------- */
export const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unpack = s => { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); } catch { return null; } };
export function qr(text) {
  const q = self.qrcode(0, 'L'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
  return `<svg class="qr" viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="QR code for this booking"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path fill="#000" d="${d}"/></svg>`;
}
export const ownerLink = o => new URL('owner.html#b=' + pack(o), location.href.split('#')[0]).href;
export function takeHash(key) { const m = location.hash.match(new RegExp('^#' + key + '=(.+)$')); if (!m) return null; history.replaceState(null, '', location.pathname + location.search); return m[1]; }
export function ics({ title, start, end, time, mins = 60, where, note }) {
  const z = s => s.replace(/-/g, ''), e = s => String(s).replace(/([\\,;])/g, '\\$1').replace(/\n/g, '\\n'); let a, b;
  if (time) { const d = parse(start); d.setHours(...time.split(':').map(Number)); const f = x => `${z(iso(x))}T${p2(x.getHours())}${p2(x.getMinutes())}00`; a = ':' + f(d); b = ':' + f(new Date(+d + mins * 6e4)); }
  else { a = ';VALUE=DATE:' + z(start); b = ';VALUE=DATE:' + z(end); }
  save(`${title}.ics`, ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Booking demo//EN', 'BEGIN:VEVENT', `UID:${code(12)}@demo`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, 'DTSTART' + a, 'DTEND' + b, 'SUMMARY:' + e(title), 'LOCATION:' + e(where), 'DESCRIPTION:' + e(note), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), 'text/calendar');
}
export function save(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }

/* ---------- calendars ---------- */
export function month(first, cell) {
  const d = parse(first), lead = (d.getDay() + 6) % 7, days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return `<div class="mon"><h3>${d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h3><div class="cal">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(x => `<b>${x}</b>`).join('')}${'<i></i>'.repeat(lead)}${Array.from({ length: days }, (_, i) => cell(first.slice(0, 8) + p2(i + 1), i + 1)).join('')}</div></div>`;
}
export function pickRange({ from, to, taken = () => false, title = 'When are you staying?' }) {
  return new Promise(done => {
    let a = from, b = to, res = null, m0 = (from || today()).slice(0, 8) + '01';
    const last = add(today(), 180), clash = (x, y) => { for (let t = x; t < y; t = add(t, 1)) if (taken(t)) return true; return false; };
    const view = () => {
      const m1 = iso(new Date(parse(m0).getFullYear(), parse(m0).getMonth() + 1, 1));
      const cell = (s, n) => { const end = a && !b && s > a && !clash(a, s), off = s < today() || s > last || (taken(s) && !end), inn = a && b && s >= a && s <= b;
        return `<button data-a="day" data-d="${s}" ${off ? 'disabled' : ''} aria-label="${fmt(s, { day: 'numeric', month: 'long' })}" class="${inn ? 'in' : ''} ${s === a ? 'a' : ''} ${s === b ? 'z' : ''}" aria-pressed="${s === a || s === b}">${n}</button>`; };
      return `<h2>${title}</h2><div class="row between"><button class="btn alt small" data-a="prev" ${m0 <= today().slice(0, 8) + '01' ? 'disabled' : ''}>Earlier</button><button class="btn alt small" data-a="next" ${m1 > last ? 'disabled' : ''}>Later</button></div><div class="mons">${month(m0, cell)}${month(m1, cell)}</div>
        <div class="foot"><span>${a && b ? `${span(a, b)}, ${plural(gap(a, b), 'night')}` : a ? `Arriving ${fmt(a)}. Now tap the day you leave.` : 'Tap the day you arrive.'}</span><button class="btn" data-a="ok" ${a && b ? '' : 'disabled'}>Use these dates</button></div>`;
    };
    const shift = n => { const d = parse(m0); m0 = iso(new Date(d.getFullYear(), d.getMonth() + n, 1)); d_.draw(view()); };
    const d_ = sheet(view(), {
      day: el => { const s = el.dataset.d; if (!a || b || s <= a || clash(a, s)) { a = s; b = null; } else b = s; d_.draw(view()); $(`[data-d="${s}"]`, d_)?.focus(); },
      prev: () => shift(-1), next: () => shift(1), ok: () => { res = { from: a, to: b }; d_.close(); },
    }, { wide: true, onClose: () => done(res) });
  });
}

/* ---------- page furniture ---------- */
export function strip(side) {
  const b = document.createElement('div'); b.className = 'strip';
  b.innerHTML = `<span>Demo, nothing here is real.</span>` + (embedded ? '' : side === 'owner' ? '<a href="./">Customer side</a>' : '<a href="owner.html">Owner side</a>');
  document.body.prepend(b);
}
export function owner({ name, tabs, db, start, extra = {} }) {
  addEventListener('hashchange', () => { if (/^#b=/.test(location.hash)) location.reload(); }); // a second pass scanned while this page is open
  strip('owner'); const root = $('#app'); let tab = tabs[start] ? start : Object.keys(tabs)[0];
  root.innerHTML = `<header class="ohead"><b>${esc(name)}</b><button class="link" data-a="reset">Reset demo</button></header><nav class="tabs" aria-label="Sections">${Object.entries(tabs).map(([k, t]) => `<button data-a="tab" data-t="${k}">${t.label}</button>`).join('')}</nav><main id="view"></main>`;
  const draw = () => { $$('.tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.t === tab ? 'page' : 'false')); $('#view').innerHTML = tabs[tab].view(db.get()); };
  acts(root, { tab: b => { tab = b.dataset.t; draw(); }, reset: () => { const d = sheet('<h2>Reset the demo?</h2><p>This clears everything you added on this device and puts the sample bookings back.</p><button class="btn full" data-a="go">Reset demo</button>', { go: () => { db.reset(); d.close(); toast('Demo reset'); } }); }, ...extra });
  db.on(draw); draw(); return { draw, go: t => { tab = t; draw(); } };
}
// Tell the owner when something new arrives from the customer side.
export function watch(db, list, say) { let seen = new Set(db.get()[list].map(x => x.ref)); db.on(s => { for (const x of s[list]) if (!seen.has(x.ref)) { seen.add(x.ref); if (!x.byOwner) { say(x); ding(); } } }); }
export const pill = (t, k = '') => `<span class="pill ${k}">${esc(t)}</span>`;
export const none = t => `<p class="none">${t}</p>`;
export const reveal = () => { if (calm || !('IntersectionObserver' in self)) return; const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); o.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }); $$('[data-r]').forEach(e => { e.classList.add('r'); o.observe(e); }); };
