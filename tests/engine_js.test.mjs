// Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as e from '../web/engine_js.js';
const bank = fs.readFileSync(new URL('../topics/simple-machines/bank/questions.json', import.meta.url), 'utf8');
const B = JSON.parse(bank);
const v = JSON.parse(fs.readFileSync(new URL('./vectors.json', import.meta.url), 'utf8'));

test('physics vectors', () => {
  for (const c of v.physics) {
    const got = e[c.fn](...c.args);
    assert.ok(Math.abs(got - c.want) < 1e-9, `${c.fn}(${c.args}) = ${got}, want ${c.want}`);
  }
});
test('quiz vectors', () => {
  for (const c of v.quiz) {
    if (c.kind === 'station') {
      assert.deepEqual(JSON.parse(e.pick_station(bank, c.seed)), c.ids);
      assert.deepEqual(JSON.parse(e.score_station(bank, JSON.stringify(c.ids), JSON.stringify(c.answers))), c.score);
    } else assert.deepEqual(JSON.parse(e.pick_identify(bank, c.seed, c.n)), c.ids);
  }
});
test('a station has 5 identify then 5 concept, no repeats', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const ids = JSON.parse(e.pick_station(bank, seed));
    assert.equal(ids.length, 10);
    assert.equal(new Set(ids).size, 10);
    ids.slice(0, 5).forEach((id) => assert.equal(B.find((q) => q.id === id).kind, 'identify'));
    ids.slice(5).forEach((id) => assert.equal(B.find((q) => q.id === id).kind, 'concept'));
    const machines = new Set(ids.slice(0, 5).map((id) => B.find((q) => q.id === id).machine));
    assert.equal(machines.size, 5);
  }
});
test('perfect score is 15, zero is 0', () => {
  const st = e.pick_station(bank, 5);
  const ids = JSON.parse(st);
  const right = ids.map((id) => B.find((q) => q.id === id).answer);
  assert.equal(JSON.parse(e.score_station(bank, st, JSON.stringify(right))).total, 15);
  assert.equal(JSON.parse(e.score_station(bank, st, JSON.stringify(ids.map(() => -1)))).total, 0);
});
test('stars', () => {
  assert.equal(e.stars_for(15, 15), 3);
  assert.equal(e.stars_for(11, 15), 2);
  assert.equal(e.stars_for(7, 15), 1);
  assert.equal(e.stars_for(2, 15), 0);
});
test('every bank answer index is valid', () => {
  for (const q of B) { assert.equal(q.options.length, 3); assert.ok(q.answer >= 0 && q.answer < 3); }
});
