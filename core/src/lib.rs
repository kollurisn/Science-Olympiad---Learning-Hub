//! quiz_core: a small quiz engine that knows nothing about machines.
//! A "bank" is a JSON array of questions, each with:
//!   id, kind ("identify" | "concept"), points, machine (identify only), handout,
//!   question, options (array), answer (index), why.
//! Every function is deterministic for a given seed, so the Rust version and the
//! JavaScript backup in web/engine_js.js give identical results (see tests/vectors.json).

use serde_json::Value;
use wasm_bindgen::prelude::*;

/// xorshift32 random numbers (same code in web/engine_js.js).
struct Rng(u32);

impl Rng {
    fn new(seed: u32) -> Self {
        Rng(if seed == 0 { 0x9E37_79B9 } else { seed })
    }
    fn next(&mut self) -> u32 {
        let mut x = self.0;
        x ^= x << 13;
        x ^= x >> 17;
        x ^= x << 5;
        self.0 = x;
        x
    }
    fn below(&mut self, n: usize) -> usize {
        (self.next() as usize) % n
    }
    /// Fisher-Yates shuffle.
    fn shuffle<T>(&mut self, v: &mut Vec<T>) {
        let mut i = v.len();
        while i > 1 {
            i -= 1;
            let j = self.below(i + 1);
            v.swap(i, j);
        }
    }
}

fn parse_bank(bank_json: &str) -> Vec<Value> {
    match serde_json::from_str::<Value>(bank_json) {
        Ok(Value::Array(a)) => a,
        _ => Vec::new(),
    }
}

fn text(q: &Value, key: &str) -> String {
    match q.get(key) {
        Some(Value::String(s)) => s.clone(),
        Some(other) => other.to_string(),
        None => String::new(),
    }
}

/// From an already shuffled list pick n items, using each key value once per pass
/// (so the result mixes machines or handouts as much as possible).
fn pick_balanced(shuffled: &[Value], key: &str, n: usize) -> Vec<Value> {
    let mut result: Vec<Value> = Vec::new();
    let mut remaining: Vec<Value> = shuffled.to_vec();
    while result.len() < n && !remaining.is_empty() {
        let mut seen: Vec<String> = Vec::new();
        let mut next_remaining: Vec<Value> = Vec::new();
        for q in remaining.into_iter() {
            let k = text(&q, key);
            if result.len() < n && !seen.contains(&k) {
                seen.push(k);
                result.push(q);
            } else {
                next_remaining.push(q);
            }
        }
        remaining = next_remaining;
    }
    result
}

fn ids_json(qs: &[Value]) -> String {
    let ids: Vec<Value> = qs.iter().map(|q| Value::String(text(q, "id"))).collect();
    Value::Array(ids).to_string()
}

fn of_kind(bank: &[Value], kind: &str) -> Vec<Value> {
    bank.iter().filter(|q| text(q, "kind") == kind).cloned().collect()
}

/// Pick the 10 questions of one station: 5 identify (different machines where possible),
/// then 5 concept (different handouts where possible). Returns a JSON array of ids.
#[wasm_bindgen]
pub fn pick_station(bank_json: &str, seed: u32) -> String {
    let bank = parse_bank(bank_json);
    let mut rng = Rng::new(seed);
    let mut identify = of_kind(&bank, "identify");
    rng.shuffle(&mut identify);
    let mut concept = of_kind(&bank, "concept");
    rng.shuffle(&mut concept);
    let mut picked = pick_balanced(&identify, "machine", 5);
    picked.extend(pick_balanced(&concept, "handout", 5));
    ids_json(&picked)
}

/// Pick n identify questions for the Machine Detective game, balanced across machines.
#[wasm_bindgen]
pub fn pick_identify(bank_json: &str, seed: u32, n: u32) -> String {
    let bank = parse_bank(bank_json);
    let mut rng = Rng::new(seed);
    let mut identify = of_kind(&bank, "identify");
    rng.shuffle(&mut identify);
    ids_json(&pick_balanced(&identify, "machine", n as usize))
}

/// Score a station. ids_json is the array from pick_station, answers_json is an array of
/// chosen option indexes (-1 means no answer). Returns {"identify":p,"concept":p,"total":p}.
#[wasm_bindgen]
pub fn score_station(bank_json: &str, ids_json: &str, answers_json: &str) -> String {
    let bank = parse_bank(bank_json);
    let ids: Vec<String> = match serde_json::from_str::<Value>(ids_json) {
        Ok(Value::Array(a)) => a.iter().map(|v| v.as_str().unwrap_or("").to_string()).collect(),
        _ => Vec::new(),
    };
    let answers: Vec<i64> = match serde_json::from_str::<Value>(answers_json) {
        Ok(Value::Array(a)) => a.iter().map(|v| v.as_i64().unwrap_or(-1)).collect(),
        _ => Vec::new(),
    };
    let (mut identify, mut concept) = (0u32, 0u32);
    for (i, id) in ids.iter().enumerate() {
        let given = answers.get(i).copied().unwrap_or(-1);
        if let Some(q) = bank.iter().find(|q| text(q, "id") == *id) {
            let right = q.get("answer").and_then(|a| a.as_i64()).unwrap_or(-2);
            let pts = q.get("points").and_then(|p| p.as_u64()).unwrap_or(0) as u32;
            if given == right {
                if text(q, "kind") == "identify" {
                    identify += pts;
                } else {
                    concept += pts;
                }
            }
        }
    }
    format!("{{\"identify\":{},\"concept\":{},\"total\":{}}}", identify, concept, identify + concept)
}

/// Stars: 3 for 90% or more, 2 for 70% or more, 1 for 40% or more, else 0.
#[wasm_bindgen]
pub fn stars_for(score: u32, max: u32) -> u8 {
    if max == 0 {
        return 0;
    }
    let pct = (score * 100) / max;
    if pct >= 90 {
        3
    } else if pct >= 70 {
        2
    } else if pct >= 40 {
        1
    } else {
        0
    }
}
