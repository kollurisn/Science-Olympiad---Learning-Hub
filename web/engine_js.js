// JavaScript backup of the Rust engines (core/ and topics/simple-machines/physics/).
// Same function names and same algorithms. Used only if the WebAssembly files cannot load.
// tests/vectors.json checks that Rust and this file agree.

class Rng {
  constructor(seed) { this.s = (seed >>> 0) || 0x9E3779B9; }
  next() {
    let x = this.s >>> 0;
    x ^= (x << 13) >>> 0; x >>>= 0;
    x ^= x >>> 17;
    x ^= (x << 5) >>> 0; x >>>= 0;
    this.s = x;
    return x;
  }
  below(n) { return this.next() % n; }
  shuffle(v) {
    for (let i = v.length - 1; i >= 1; i--) {
      const j = this.below(i + 1);
      [v[i], v[j]] = [v[j], v[i]];
    }
    return v;
  }
}

const parseBank = (s) => { try { const a = JSON.parse(s); return Array.isArray(a) ? a : []; } catch { return []; } };
const txt = (q, k) => (q[k] === undefined || q[k] === null ? '' : String(q[k]));

function pickBalanced(shuffled, key, n) {
  const result = [];
  let remaining = shuffled.slice();
  while (result.length < n && remaining.length > 0) {
    const seen = new Set();
    const next = [];
    for (const q of remaining) {
      const k = txt(q, key);
      if (result.length < n && !seen.has(k)) { seen.add(k); result.push(q); }
      else next.push(q);
    }
    remaining = next;
  }
  return result;
}
const idsOf = (qs) => JSON.stringify(qs.map((q) => txt(q, 'id')));
const ofKind = (bank, kind) => bank.filter((q) => txt(q, 'kind') === kind);

export function pick_station(bankJson, seed) {
  const bank = parseBank(bankJson);
  const rng = new Rng(seed);
  const identify = rng.shuffle(ofKind(bank, 'identify'));
  const concept = rng.shuffle(ofKind(bank, 'concept'));
  return idsOf(pickBalanced(identify, 'machine', 5).concat(pickBalanced(concept, 'handout', 5)));
}
export function pick_identify(bankJson, seed, n) {
  const bank = parseBank(bankJson);
  const rng = new Rng(seed);
  const identify = rng.shuffle(ofKind(bank, 'identify'));
  return idsOf(pickBalanced(identify, 'machine', n));
}
export function score_station(bankJson, idsJson, answersJson) {
  const bank = parseBank(bankJson);
  let ids = [], answers = [];
  try { ids = JSON.parse(idsJson); } catch {}
  try { answers = JSON.parse(answersJson); } catch {}
  let identify = 0, concept = 0;
  ids.forEach((id, i) => {
    const given = Number.isInteger(answers[i]) ? answers[i] : -1;
    const q = bank.find((x) => txt(x, 'id') === id);
    if (q && given === q.answer) {
      if (txt(q, 'kind') === 'identify') identify += q.points; else concept += q.points;
    }
  });
  return JSON.stringify({ identify, concept, total: identify + concept });
}
export function stars_for(score, max) {
  if (!max) return 0;
  const pct = Math.floor((score * 100) / max);
  return pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0;
}

// ---- physics (ideal machines) ----
const ok = (x) => Number.isFinite(x) && x > 0;
export const work = (f, d) => f * d;
export const mechanical_advantage = (out, inn) => (ok(inn) ? out / inn : NaN);
export const lever_ma = (ea, la) => (ok(la) ? ea / la : NaN);
export const lever_effort = (load, la, ea) => (ok(ea) ? (load * la) / ea : NaN);
export const lever_balances = (load, la, eff, ea) => Math.abs(load * la - eff * ea) < 1e-9;
export const lever_tilt = (load, la, eff, ea) => load * la - eff * ea;
export function lever_class(f, l, e) {
  if (f === l || f === e || l === e) return 0;
  const between = (m, a, b) => (m > a && m < b) || (m > b && m < a);
  if (between(f, l, e)) return 1;
  if (between(l, f, e)) return 2;
  return 3;
}
export const ramp_ma = (len, h) => (ok(h) ? len / h : NaN);
export const ramp_effort = (load, len, h) => (ok(len) ? (load * h) / len : NaN);
export const wedge_ma = (len, w) => (ok(w) ? len / w : NaN);
export const screw_turns = (depth, spacing) => (ok(spacing) ? depth / spacing : NaN);
export const wheel_axle_ma = (rw, ra) => (ok(ra) ? rw / ra : NaN);
export const pulley_effort = (load, strands) => (ok(strands) ? load / strands : NaN);
export const pulley_rope = (strands, rise) => strands * rise;
