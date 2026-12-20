//! sm_physics: the rules of ideal simple machines, as used at the event.
//! No friction. Work in equals work out. Invalid inputs (zero or negative divisors) give NaN.

use wasm_bindgen::prelude::*;

fn ok(x: f64) -> bool {
    x.is_finite() && x > 0.0
}

/// Work = Force x Distance.
#[wasm_bindgen]
pub fn work(force: f64, distance: f64) -> f64 {
    force * distance
}

/// Mechanical advantage = Force Out / Force In.
#[wasm_bindgen]
pub fn mechanical_advantage(force_out: f64, force_in: f64) -> f64 {
    if ok(force_in) { force_out / force_in } else { f64::NAN }
}

/// Lever: MA = effort arm / load arm.
#[wasm_bindgen]
pub fn lever_ma(effort_arm: f64, load_arm: f64) -> f64 {
    if ok(load_arm) { effort_arm / load_arm } else { f64::NAN }
}

/// Lever: effort needed to balance a load. load x load arm = effort x effort arm.
#[wasm_bindgen]
pub fn lever_effort(load: f64, load_arm: f64, effort_arm: f64) -> f64 {
    if ok(effort_arm) { load * load_arm / effort_arm } else { f64::NAN }
}

/// Lever: true when load x load arm equals effort x effort arm.
#[wasm_bindgen]
pub fn lever_balances(load: f64, load_arm: f64, effort: f64, effort_arm: f64) -> bool {
    (load * load_arm - effort * effort_arm).abs() < 1e-9
}

/// Turning force on the load side minus turning force on the effort side.
/// Positive: load side goes down. Negative: effort side goes down. Zero: balanced.
#[wasm_bindgen]
pub fn lever_tilt(load: f64, load_arm: f64, effort: f64, effort_arm: f64) -> f64 {
    load * load_arm - effort * effort_arm
}

/// Class of a lever from positions along the bar (any units, same direction).
/// 1 = fulcrum in the middle, 2 = load in the middle, 3 = effort in the middle, 0 = not a lever.
#[wasm_bindgen]
pub fn lever_class(fulcrum: f64, load: f64, effort: f64) -> u8 {
    let (f, l, e) = (fulcrum, load, effort);
    if f == l || f == e || l == e {
        return 0;
    }
    let between = |m: f64, a: f64, b: f64| (m > a && m < b) || (m > b && m < a);
    if between(f, l, e) {
        1
    } else if between(l, f, e) {
        2
    } else {
        3
    }
}

/// Inclined plane: MA = length / height.
#[wasm_bindgen]
pub fn ramp_ma(length: f64, height: f64) -> f64 {
    if ok(height) { length / height } else { f64::NAN }
}

/// Inclined plane: push needed. load x height = push x length.
#[wasm_bindgen]
pub fn ramp_effort(load: f64, length: f64, height: f64) -> f64 {
    if ok(length) { load * height / length } else { f64::NAN }
}

/// Wedge: MA = length / width at the thick end.
#[wasm_bindgen]
pub fn wedge_ma(length: f64, width: f64) -> f64 {
    if ok(width) { length / width } else { f64::NAN }
}

/// Screw: turns needed to go a depth when threads are `spacing` apart.
#[wasm_bindgen]
pub fn screw_turns(depth: f64, spacing: f64) -> f64 {
    if ok(spacing) { depth / spacing } else { f64::NAN }
}

/// Wheel and axle: MA = wheel radius / axle radius (diameters give the same ratio).
#[wasm_bindgen]
pub fn wheel_axle_ma(wheel_radius: f64, axle_radius: f64) -> f64 {
    if ok(axle_radius) { wheel_radius / axle_radius } else { f64::NAN }
}

/// Pulley: pull needed. MA equals the number of strands holding the load.
#[wasm_bindgen]
pub fn pulley_effort(load: f64, strands: f64) -> f64 {
    if ok(strands) { load / strands } else { f64::NAN }
}

/// Pulley: rope you must pull to raise the load by `rise`.
#[wasm_bindgen]
pub fn pulley_rope(strands: f64, rise: f64) -> f64 {
    strands * rise
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::Value;

    fn close(a: f64, b: f64) -> bool {
        (a - b).abs() < 1e-9
    }

    #[test]
    fn handout_examples() {
        assert!(close(work(5.0, 3.0), 15.0)); // 5-pound book up 3 feet
        assert!(close(lever_ma(6.0, 2.0), 3.0)); // effort arm 6, load arm 2
        assert!(close(lever_effort(6.0, 2.0, 3.0), 4.0)); // example 1 in handout 01
        assert!(lever_balances(60.0, 2.0, 30.0, 4.0)); // guess-first seesaw
        assert!(close(ramp_ma(12.0, 3.0), 4.0));
        assert!(close(ramp_effort(20.0, 12.0, 3.0), 5.0));
        assert!(close(wedge_ma(6.0, 2.0), 3.0));
        assert!(close(screw_turns(8.0, 2.0), 4.0));
        assert!(close(wheel_axle_ma(6.0, 2.0), 3.0));
        assert!(close(pulley_effort(12.0, 4.0), 3.0));
        assert!(close(pulley_rope(3.0, 2.0), 6.0));
        assert!(close(mechanical_advantage(15.0, 5.0), 3.0));
    }

    #[test]
    fn work_in_equals_work_out_on_a_ramp() {
        // ideal ramp: push x length equals load x height
        for (load, length, height) in [(12.0, 6.0, 2.0), (30.0, 10.0, 2.0), (20.0, 12.0, 3.0)] {
            let push = ramp_effort(load, length, height);
            assert!(close(work(push, length), work(load, height)));
        }
    }

    #[test]
    fn lever_tilt_direction() {
        assert!(lever_tilt(6.0, 2.0, 1.0, 2.0) > 0.0); // load side heavier
        assert!(lever_tilt(2.0, 2.0, 3.0, 2.0) < 0.0);
        assert!(close(lever_tilt(6.0, 2.0, 2.0, 6.0), 0.0));
    }

    #[test]
    fn classes_of_levers() {
        assert_eq!(lever_class(5.0, 0.0, 10.0), 1); // seesaw
        assert_eq!(lever_class(0.0, 5.0, 10.0), 2); // wheelbarrow
        assert_eq!(lever_class(0.0, 10.0, 5.0), 3); // tweezers
        assert_eq!(lever_class(3.0, 3.0, 10.0), 0);
    }

    #[test]
    fn invalid_inputs_are_nan() {
        assert!(lever_ma(6.0, 0.0).is_nan());
        assert!(ramp_ma(6.0, -1.0).is_nan());
        assert!(pulley_effort(10.0, 0.0).is_nan());
        assert!(mechanical_advantage(10.0, 0.0).is_nan());
    }

    #[test]
    fn matches_shared_vectors() {
        let v: Value = serde_json::from_str(include_str!("../../../../tests/vectors.json")).unwrap();
        for c in v["physics"].as_array().unwrap() {
            let f = c["fn"].as_str().unwrap();
            let a: Vec<f64> = c["args"].as_array().unwrap().iter().map(|x| x.as_f64().unwrap()).collect();
            let want = c["want"].as_f64().unwrap();
            let got = match f {
                "work" => work(a[0], a[1]),
                "mechanical_advantage" => mechanical_advantage(a[0], a[1]),
                "lever_ma" => lever_ma(a[0], a[1]),
                "lever_effort" => lever_effort(a[0], a[1], a[2]),
                "lever_tilt" => lever_tilt(a[0], a[1], a[2], a[3]),
                "lever_class" => lever_class(a[0], a[1], a[2]) as f64,
                "ramp_ma" => ramp_ma(a[0], a[1]),
                "ramp_effort" => ramp_effort(a[0], a[1], a[2]),
                "wedge_ma" => wedge_ma(a[0], a[1]),
                "screw_turns" => screw_turns(a[0], a[1]),
                "wheel_axle_ma" => wheel_axle_ma(a[0], a[1]),
                "pulley_effort" => pulley_effort(a[0], a[1]),
                "pulley_rope" => pulley_rope(a[0], a[1]),
                other => panic!("unknown function {other}"),
            };
            assert!(close(got, want), "{f}({a:?}) = {got}, expected {want}");
        }
    }
}
