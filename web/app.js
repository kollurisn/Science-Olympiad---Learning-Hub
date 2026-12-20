// Shared helpers: player name and stars (saved in this browser only), header, bank loading.
export const $ = (s, r = document) => r.querySelector(s);
export const el = (tag, attrs = {}, html = '') => { const n = document.createElement(tag); Object.assign(n, attrs); n.innerHTML = html; return n; };

const safeGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } };
const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

export const getPlayer = () => safeGet('lh_player', '');
export const setPlayer = (n) => safeSet('lh_player', String(n).trim().slice(0, 20));
const allStars = () => { try { return JSON.parse(safeGet('lh_stars', '{}')); } catch { return {}; } };
export function getStars(game) { const p = getPlayer() || '(guest)'; return (allStars()[p] || {})[game] || 0; }
export function saveStars(game, n) {
  const a = allStars(); const p = getPlayer() || '(guest)';
  a[p] = a[p] || {};
  if ((a[p][game] || 0) < n) a[p][game] = n;
  safeSet('lh_stars', JSON.stringify(a));
}
export function totalStars() { const p = getPlayer() || '(guest)'; return Object.values(allStars()[p] || {}).reduce((s, x) => s + x, 0); }
export const starHtml = (n, of = 3) => '<span class="stars">' + '★'.repeat(n) + '<span class="off">' + '★'.repeat(Math.max(0, of - n)) + '</span></span>';

const GEAR = '<svg class="gear" viewBox="-20 -20 40 40" aria-hidden="true"><g fill="#fff"><circle r="11"/><rect x="-3" y="-17" width="6" height="8"/><rect x="-3" y="9" width="6" height="8"/><rect x="-17" y="-3" width="8" height="6"/><rect x="9" y="-3" width="8" height="6"/><g transform="rotate(45)"><rect x="-3" y="-17" width="6" height="8"/><rect x="-3" y="9" width="6" height="8"/><rect x="-17" y="-3" width="8" height="6"/><rect x="9" y="-3" width="8" height="6"/></g></g><circle r="5" fill="#1B7F8C"/><circle r="2.2" fill="#f2a900"/></svg>';

export function mountHeader({ title, backHref, backLabel = 'Back' }) {
  const h = el('header', { className: 'top' }, GEAR);
  if (backHref) h.append(el('a', { href: backHref }, '&larr; ' + backLabel));
  h.append(el('h1', {}, title));
  const who = el('div', { className: 'who' }, '<span>Name</span>');
  const input = el('input', { type: 'text', maxLength: 20, placeholder: 'first name', value: getPlayer(), ariaLabel: 'Your first name or nickname' });
  const tot = el('span', { className: 'stars' }, '');
  const refresh = () => { tot.innerHTML = '★ ' + totalStars(); };
  input.addEventListener('change', () => { setPlayer(input.value); refresh(); document.dispatchEvent(new Event('playerchange')); });
  who.append(input, tot); h.append(who); refresh();
  document.body.prepend(h);
  document.addEventListener('starschanged', refresh);
  return { refresh };
}
export function mountFooter(engine) {
  const f = el('footer', { className: 'foot' }, 'Stars are saved in this browser only. No accounts, no tracking. Use a first name or nickname.' + (engine ? ' Engine: ' + engine.kind + '.' : ''));
  document.body.append(f);
}
export async function loadBank(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('Could not load ' + url);
  const text = await r.text();
  return { text, list: JSON.parse(text) };
}
export const newSeed = () => (Math.random() * 4294967295) >>> 0;
export const fmt = (x) => (Number.isInteger(x) ? String(x) : String(Math.round(x * 100) / 100));
export function award(game, n) { saveStars(game, n); document.dispatchEvent(new Event('starschanged')); if (n >= 3) confetti(); }
// A short burst of confetti for a 3-star win. Skipped when the person prefers less motion.
export function confetti() {
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = el('canvas', { className: 'confetti' }); document.body.append(c);
    const x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
    const cols = ['#1B7F8C', '#F08A24', '#2B6CB0', '#F2B705', '#7B5CD6', '#E85D9A'];
    const ps = Array.from({ length: 110 }, () => ({ x: c.width / 2, y: c.height * 0.35, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 14 - 3, s: 5 + Math.random() * 7, r: Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)] }));
    let f = 0;
    const tick = () => { x.clearRect(0, 0, c.width, c.height); ps.forEach((p) => { p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.r += 0.2; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.6); x.restore(); }); if (++f < 120) requestAnimationFrame(tick); else c.remove(); };
    tick();
  } catch {}
}
