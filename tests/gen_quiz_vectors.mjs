// Writes the quiz part of tests/vectors.json from the JavaScript engine.
// Run: node tests/gen_quiz_vectors.mjs   (then `cargo test` checks that Rust gives the same answers)
import fs from 'node:fs';
import * as e from '../web/engine_js.js';
const bank = fs.readFileSync(new URL('../topics/simple-machines/bank/questions.json', import.meta.url), 'utf8');
const v = JSON.parse(fs.readFileSync(new URL('./vectors.json', import.meta.url), 'utf8'));
v.quiz = [];
for (const seed of [1, 2, 7, 42, 12345, 987654321]) {
  const st = e.pick_station(bank, seed);
  const ids = JSON.parse(st);
  const answers = ids.map((_, i) => i % 3);
  v.quiz.push({ kind: 'station', seed, ids: ids, answers, score: JSON.parse(e.score_station(bank, st, JSON.stringify(answers))) });
  v.quiz.push({ kind: 'identify', seed, n: 10, ids: JSON.parse(e.pick_identify(bank, seed, 10)) });
}
fs.writeFileSync(new URL('./vectors.json', import.meta.url), JSON.stringify(v, null, 1));
console.log('wrote', v.quiz.length, 'quiz vectors');
