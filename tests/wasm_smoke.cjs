// Runs in GitHub Actions after wasm-pack builds the Node versions.
// Checks that the compiled WebAssembly gives the same answers as tests/vectors.json.
const fs = require('fs');
const assert = require('assert');
const quiz = require('../target/node-quiz/quiz_core.js');
const phys = require('../target/node-physics/sm_physics.js');
const bank = fs.readFileSync(__dirname + '/../topics/simple-machines/bank/questions.json', 'utf8');
const v = JSON.parse(fs.readFileSync(__dirname + '/vectors.json', 'utf8'));
for (const c of v.physics) {
  const got = phys[c.fn](...c.args);
  assert.ok(Math.abs(got - c.want) < 1e-9, `${c.fn}(${c.args}) = ${got}, want ${c.want}`);
}
for (const c of v.quiz) {
  if (c.kind === 'station') {
    assert.deepStrictEqual(JSON.parse(quiz.pick_station(bank, c.seed)), c.ids);
    assert.deepStrictEqual(JSON.parse(quiz.score_station(bank, JSON.stringify(c.ids), JSON.stringify(c.answers))), c.score);
  } else assert.deepStrictEqual(JSON.parse(quiz.pick_identify(bank, c.seed, c.n)), c.ids);
}
console.log('WebAssembly smoke test passed:', v.physics.length, 'physics and', v.quiz.length, 'quiz vectors');
