// Draws graph specs (bar, line, pie, pictograph, Venn) as SVG. The same specs are drawn
// as TikZ by gag/graphs.py for the PDFs, so the site and the handouts look alike.
export const COL = ['#1B7F8C', '#D9822B', '#2B6CB0', '#F2B705', '#8E6BBE', '#C0392B'];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const T = (x, y, txt, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size || 12}" text-anchor="${o.anchor || 'middle'}"${o.bold ? ' font-weight="700"' : ''}${o.rot ? ` transform="rotate(${o.rot} ${x} ${y})"` : ''} fill="#1E2328">${esc(txt)}</text>`;

function frame(spec, W, H, L, R, Tp, B) {
  let s = '';
  if (spec.title) s += T((L + W - R) / 2, 20, spec.title, { size: 15, bold: true });
  if (spec.xlabel) s += T((L + W - R) / 2, H - 8, spec.xlabel, { size: 12 });
  if (spec.ylabel) s += T(16, (Tp + H - B) / 2, spec.ylabel, { size: 12, rot: -90 });
  return s;
}
function grid(spec, L, Tp, pw, ph) {
  let s = '';
  for (let v = 0; v <= spec.ymax + 1e-9; v += spec.step) {
    const y = Tp + ph - (v / spec.ymax) * ph;
    s += `<line x1="${L}" y1="${y}" x2="${L + pw}" y2="${y}" stroke="${v === 0 ? '#777' : '#ddd'}" stroke-width="${v === 0 ? 1.5 : 1}"/>`;
    s += T(L - 6, y + 4, v, { anchor: 'end', size: 11 });
  }
  s += `<line x1="${L}" y1="${Tp}" x2="${L}" y2="${Tp + ph}" stroke="#777" stroke-width="1.5"/>`;
  return s;
}
function legend(spec, x, y, kind) {
  if (spec.series.length < 2 || spec.nokey) return '';
  let s = T(x, y, 'Key', { anchor: 'start', size: 11, bold: true });
  spec.series.forEach((se, j) => {
    const yy = y + 16 + j * 20;
    s += kind === 'line'
      ? (j === 0 ? `<circle cx="${x + 7}" cy="${yy - 4}" r="5" fill="${COL[j]}"/>` : `<rect x="${x + 2}" y="${yy - 9}" width="10" height="10" fill="${COL[j]}"/>`)
      : `<rect x="${x}" y="${yy - 11}" width="13" height="13" fill="${COL[j]}"/>`;
    s += T(x + 20, yy, se.name, { anchor: 'start', size: 11 });
  });
  return s;
}
function catLabels(spec, L, Tp, pw, ph) {
  const n = spec.cats.length, sx = pw / n; let s = '';
  spec.cats.forEach((c, i) => {
    const long = String(c).length > Math.max(5, sx / 7);
    s += long ? T(L + (i + 0.5) * sx, Tp + ph + 14, c, { size: 10.5, rot: -25, anchor: 'end' }) : T(L + (i + 0.5) * sx, Tp + ph + 16, c, { size: 11 });
  });
  return s;
}
function sizeOf(spec, o) {
  const W = o.w || 520, H = o.h || 300;
  const multi = spec.series && spec.series.length > 1;
  return { W, H, L: 62, R: multi ? 110 : 20, Tp: spec.title ? 34 : 14, B: spec.xlabel ? 58 : 36 };
}
function bar(spec, o) {
  const { W, H, L, R, Tp, B } = sizeOf(spec, o); const pw = W - L - R, ph = H - Tp - B;
  const n = spec.cats.length, k = spec.series.length, sx = pw / n, bw = (sx * 0.74) / k;
  let s = grid(spec, L, Tp, pw, ph);
  for (let i = 0; i < n; i++) spec.series.forEach((se, j) => {
    const v = se.values[i], x = L + i * sx + sx * 0.13 + j * bw, h = (v / spec.ymax) * ph;
    s += `<rect x="${x}" y="${Tp + ph - h}" width="${bw}" height="${h}" fill="${COL[j]}"/>`;
    if (o.values) s += T(x + bw / 2, Tp + ph - h - 3, v, { size: 10 });
  });
  s += catLabels(spec, L, Tp, pw, ph) + frame(spec, W, H, L, R, Tp, B) + legend(spec, L + pw + 16, Tp + 6, 'box');
  return { W, H, s };
}
function line(spec, o) {
  const { W, H, L, R, Tp, B } = sizeOf(spec, o); const pw = W - L - R, ph = H - Tp - B;
  const n = spec.cats.length, sx = pw / n;
  let s = grid(spec, L, Tp, pw, ph);
  spec.series.forEach((se, j) => {
    const pts = se.values.map((v, i) => `${L + (i + 0.5) * sx},${Tp + ph - (v / spec.ymax) * ph}`).join(' ');
    s += `<polyline points="${pts}" fill="none" stroke="${COL[j]}" stroke-width="3" stroke-linejoin="round"/>`;
    se.values.forEach((v, i) => {
      const x = L + (i + 0.5) * sx, y = Tp + ph - (v / spec.ymax) * ph;
      s += j === 0 ? `<circle cx="${x}" cy="${y}" r="5" fill="${COL[j]}"/>` : `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="${COL[j]}"/>`;
      if (o.values) s += T(x, y - 9, v, { size: 10 });
    });
  });
  for (let i = 0; i < n; i++) s += `<line x1="${L + (i + 0.5) * sx}" y1="${Tp + ph}" x2="${L + (i + 0.5) * sx}" y2="${Tp + ph + 4}" stroke="#777"/>`;
  s += catLabels(spec, L, Tp, pw, ph) + frame(spec, W, H, L, R, Tp, B) + legend(spec, L + pw + 16, Tp + 6, 'line');
  return { W, H, s };
}
function pie(spec, o) {
  const W = o.w || 520, H = o.h || 300, cx = W / 2, cy = H / 2 + 14, r = 84;
  const tot = spec.slices.reduce((a, b) => a + b.value, 0);
  let s = spec.title ? T(W / 2, 22, spec.title, { size: 15, bold: true }) : '';
  let a = -Math.PI / 2;
  spec.slices.forEach((sl, i) => {
    const ang = (2 * Math.PI * sl.value) / tot, a2 = a + ang;
    const x1 = cx + r * Math.cos(a), y1 = cy + r * Math.sin(a), x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
    s += spec.slices.length === 1 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${COL[0]}"/>`
      : `<path d="M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${ang > Math.PI ? 1 : 0} 1 ${x2},${y2} Z" fill="${COL[i % 6]}" stroke="#fff" stroke-width="2"/>`;
    const m = (a + a2) / 2, lx = cx + (r + 12) * Math.cos(m), ly = cy + (r + 12) * Math.sin(m), c = Math.cos(m);
    const anchor = c > 0.35 ? 'start' : c < -0.35 ? 'end' : 'middle';
    const u = spec.unit || '', vt = u === '%' ? sl.value + '%' : sl.value + (u ? ' ' + u : '');
    s += T(lx, ly - 2, sl.label, { anchor, size: 12, bold: true }) + T(lx, ly + 12, vt, { anchor, size: 11 });
    a = a2;
  });
  return { W, H, s };
}
function symbol(kind, x, y, sz, col, half) {
  const id = 'c' + Math.random().toString(36).slice(2, 8);
  let body;
  if (kind === 'square') body = `<rect x="${x - sz / 2}" y="${y - sz / 2}" width="${sz}" height="${sz}" fill="${col}"/>`;
  else if (kind === 'star') {
    const pts = []; for (let i = 0; i < 10; i++) { const rr = i % 2 ? sz * 0.22 : sz * 0.55, an = -Math.PI / 2 + (i * Math.PI) / 5; pts.push(`${x + rr * Math.cos(an)},${y + rr * Math.sin(an) + 1}`); }
    body = `<polygon points="${pts.join(' ')}" fill="${col}"/>`;
  } else body = `<circle cx="${x}" cy="${y}" r="${sz / 2}" fill="${col}"/>`;
  if (!half) return body;
  return `<clipPath id="${id}"><rect x="${x - sz}" y="${y - sz}" width="${sz}" height="${sz * 2}"/></clipPath><g clip-path="url(#${id})">${body}</g>` +
    (kind === 'square' ? `<rect x="${x - sz / 2}" y="${y - sz / 2}" width="${sz}" height="${sz}" fill="none" stroke="${col}" stroke-opacity=".5"/>` : kind === 'circle' || !kind ? `<circle cx="${x}" cy="${y}" r="${sz / 2}" fill="none" stroke="${col}" stroke-opacity=".5"/>` : '');
}
function pict(spec, o) {
  const rowH = 36, n = spec.cats.length, W = o.w || 520, H = (spec.title ? 38 : 12) + n * rowH + 40, L = 110, top = spec.title ? 36 : 10;
  let s = spec.title ? T(W / 2, 22, spec.title, { size: 15, bold: true }) : '';
  spec.cats.forEach((c, i) => {
    const y = top + i * rowH + rowH / 2, v = spec.values[i];
    s += T(L - 10, y + 4, c, { anchor: 'end', size: 12 }) + `<line x1="${L}" y1="${y + rowH / 2}" x2="${W - 20}" y2="${y + rowH / 2}" stroke="#eee"/>`;
    const full = Math.floor(v / spec.each + 1e-9), rem = v - full * spec.each;
    for (let k = 0; k < full; k++) s += symbol(spec.symbol || 'circle', L + 20 + k * 32, y, 24, COL[spec.color || 0]);
    if (rem > 1e-9) s += symbol(spec.symbol || 'circle', L + 20 + full * 32, y, 24, COL[spec.color || 0], true);
  });
  s += `<line x1="${L}" y1="${top}" x2="${L}" y2="${top + n * rowH}" stroke="#777" stroke-width="1.5"/>`;
  const ky = top + n * rowH + 24;
  s += T(L, ky, 'Key:', { anchor: 'start', size: 12, bold: true }) + symbol(spec.symbol || 'circle', L + 56, ky - 4, 20, COL[spec.color || 0]) + T(L + 74, ky, `= ${spec.each} ${spec.unit || ''}`, { anchor: 'start', size: 12 });
  return { W, H, s };
}
function venn(spec, o) {
  const W = o.w || 520, H = o.h || 260, cx = W / 2, cy = 140, r = 78, dx = 54;
  let s = spec.title ? T(W / 2, 20, spec.title, { size: 15, bold: true }) : '';
  s += `<rect x="${cx - 190}" y="32" width="380" height="${H - 40}" rx="8" fill="none" stroke="#777" stroke-width="2"/>`;
  s += `<circle cx="${cx - dx}" cy="${cy}" r="${r}" fill="${COL[0]}" fill-opacity=".28" stroke="${COL[0]}" stroke-width="3"/>`;
  s += `<circle cx="${cx + dx}" cy="${cy}" r="${r}" fill="${COL[1]}" fill-opacity=".28" stroke="${COL[1]}" stroke-width="3"/>`;
  s += T(cx - dx - 10, cy - r - 8, spec.a, { size: 12, bold: true }) + T(cx + dx + 10, cy - r - 8, spec.b, { size: 12, bold: true });
  s += T(cx - dx - 42, cy + 7, spec.only_a, { size: 22, bold: true }) + T(cx, cy + 7, spec.both, { size: 22, bold: true }) + T(cx + dx + 42, cy + 7, spec.only_b, { size: 22, bold: true });
  if (spec.outside != null) s += T(cx + 178, H - 14, spec.outside, { anchor: 'end', size: 16, bold: true });
  return { W, H, s };
}
export function renderGraph(spec, o = {}) {
  const f = { bar, line, pie, pict, venn }[spec.type];
  const { W, H, s } = f(spec, o);
  return `<svg class="graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(spec.title || 'graph')}" font-family="system-ui,Arial,sans-serif">${s}</svg>`;
}
