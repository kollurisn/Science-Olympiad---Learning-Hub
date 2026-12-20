use quiz_core::*;
use serde_json::Value;

const BANK: &str = include_str!("../../topics/simple-machines/bank/questions.json");
const VECTORS: &str = include_str!("../../tests/vectors.json");

fn ids(s: &str) -> Vec<String> {
    serde_json::from_str::<Vec<String>>(s).unwrap()
}

#[test]
fn rust_matches_javascript_vectors() {
    let v: Value = serde_json::from_str(VECTORS).unwrap();
    let cases = v["quiz"].as_array().unwrap();
    assert!(cases.len() >= 12);
    for c in cases {
        let seed = c["seed"].as_u64().unwrap() as u32;
        let want: Vec<String> = c["ids"].as_array().unwrap().iter().map(|x| x.as_str().unwrap().to_string()).collect();
        if c["kind"] == "station" {
            assert_eq!(ids(&pick_station(BANK, seed)), want, "pick_station seed {seed}");
            let answers = c["answers"].to_string();
            let got: Value = serde_json::from_str(&score_station(BANK, &c["ids"].to_string(), &answers)).unwrap();
            assert_eq!(got, c["score"], "score seed {seed}");
        } else {
            let n = c["n"].as_u64().unwrap() as u32;
            assert_eq!(ids(&pick_identify(BANK, seed, n)), want, "pick_identify seed {seed}");
        }
    }
}

#[test]
fn station_shape() {
    let bank: Value = serde_json::from_str(BANK).unwrap();
    let kind = |id: &str| {
        bank.as_array().unwrap().iter().find(|q| q["id"] == id).unwrap()["kind"].as_str().unwrap().to_string()
    };
    for seed in 1..=200u32 {
        let picked = ids(&pick_station(BANK, seed));
        assert_eq!(picked.len(), 10);
        let mut sorted = picked.clone();
        sorted.sort();
        sorted.dedup();
        assert_eq!(sorted.len(), 10);
        for id in &picked[..5] { assert_eq!(kind(id), "identify"); }
        for id in &picked[5..] { assert_eq!(kind(id), "concept"); }
    }
}

#[test]
fn perfect_and_empty_scores() {
    let bank: Value = serde_json::from_str(BANK).unwrap();
    let picked = pick_station(BANK, 5);
    let right: Vec<i64> = ids(&picked)
        .iter()
        .map(|id| bank.as_array().unwrap().iter().find(|q| q["id"] == id.as_str()).unwrap()["answer"].as_i64().unwrap())
        .collect();
    let perfect: Value = serde_json::from_str(&score_station(BANK, &picked, &serde_json::to_string(&right).unwrap())).unwrap();
    assert_eq!(perfect["total"], 15);
    assert_eq!(perfect["identify"], 5);
    assert_eq!(perfect["concept"], 10);
    let none: Value = serde_json::from_str(&score_station(BANK, &picked, "[-1,-1,-1,-1,-1,-1,-1,-1,-1,-1]")).unwrap();
    assert_eq!(none["total"], 0);
}

#[test]
fn stars() {
    assert_eq!(stars_for(15, 15), 3);
    assert_eq!(stars_for(11, 15), 2);
    assert_eq!(stars_for(7, 15), 1);
    assert_eq!(stars_for(2, 15), 0);
    assert_eq!(stars_for(0, 0), 0);
}
