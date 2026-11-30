//! Signal timing contracts: an explicit cycle wins over an observed one, and every plan's greens and clearance fit its cycle.

use super::*;

fn green(links: Vec<u32>, g: f32, own: bool) -> ApproachGreen {
    ApproachGreen { links, green_s: g, own_phase: own, runs_with: Vec::new(), clearance_s: None }
}

fn timing(cycle: f32, greens: Vec<ApproachGreen>, clearance: Option<f32>) -> SignalTiming {
    SignalTiming { periods: vec!["p".into()], cycle_s: cycle, greens, source: "fixture worksheet".into(), clearance_s: clearance }
}

fn flows(x: &Cross) -> Demand {
    demand(&[(x.w, x.e, 700.0), (x.e, x.w, 600.0), (x.s, x.n, 150.0), (x.n, x.s, 150.0)])
}

/// Every phase starts where the previous one's green and clearance end, and the last one's end closes the cycle.
fn assert_budget(sim: &Simulation, node: u32, clearance: f32) -> f32 {
    let p = sim.test_eff().sig[node as usize].as_ref().expect("signal plan");
    let mut t = 0.0;
    for &(start, g) in &p.phases {
        assert!((start - t).abs() < 1e-2 && g > 0.0, "{:?} in a {} s cycle", p.phases, p.cycle);
        t = start + g + clearance;
    }
    assert!((t - p.cycle).abs() < 1e-2, "phases end at {t}, cycle {}", p.cycle);
    p.cycle
}

fn green_of(sim: &Simulation, node: u32, link: u32) -> f32 {
    let p = sim.test_eff().sig[node as usize].as_ref().unwrap();
    p.phases[p.links.iter().position(|g| g.contains(&link)).unwrap()].1
}

#[test]
fn an_explicit_cycle_overrides_the_observed_one_and_keeps_its_phases() {
    let (mut net, x) = cross4(Control::Signal, RoadClass::Residential, false);
    net.nodes[x.c as usize].signal_timing = vec![timing(79.0, vec![green(vec![x.s_in], 4.0, false)], None)];
    let mut sim = Simulation::from_parts(net, flows(&x), cfg(2, 1.0)).unwrap();
    assert!((assert_budget(&sim, x.c, YELLOW + ALL_RED) - 79.0).abs() < 1e-2);
    assert!((green_of(&sim, x.c, x.s_in) - 4.0).abs() < 1e-2);
    assert!(sim.metrics().retimed_signals.is_empty());
    for cycle in [100.0, 150.0] {
        sim.set_interventions(&format!(r#"[{{"type":"signal_timing","node":{},"cycle":{cycle}}}]"#, x.c)).unwrap();
        assert!((assert_budget(&sim, x.c, YELLOW + ALL_RED) - cycle).abs() < 1e-2, "requested {cycle}");
        assert_eq!(sim.test_eff().sig[x.c as usize].as_ref().unwrap().phases.len(), 2, "the observed phase structure stays");
        assert!(green_of(&sim, x.c, x.s_in) > 4.0 + 1.0, "the observed green is released");
        assert_eq!(sim.metrics().retimed_signals, vec![x.c]);
    }
    // Adaptation keeps the requested cycle while the splits follow the flows.
    let before = green_of(&sim, x.c, x.s_in);
    let mut flow = vec![0.0f32; sim.n_links()];
    flow[x.s_in as usize] = 900.0;
    flow[x.w_in as usize] = 300.0;
    sim.test_adapt_with(&flow);
    run(&mut sim, 400.0, |_| {});
    assert!((assert_budget(&sim, x.c, YELLOW + ALL_RED) - 150.0).abs() < 1e-2);
    assert!((green_of(&sim, x.c, x.s_in) - before).abs() > 1.0, "splits adapt");
    // Removing the retiming restores the observation.
    sim.set_interventions("[]").unwrap();
    assert!((assert_budget(&sim, x.c, YELLOW + ALL_RED) - 79.0).abs() < 1e-2);
    assert!((green_of(&sim, x.c, x.s_in) - 4.0).abs() < 1e-2);
    assert!(sim.metrics().retimed_signals.is_empty());
}

/// The ramp signal of the audit: two phases of their own with 29 s and 13 s of green in a 50 s cycle.
fn ramp_like(clearance: Option<f32>, cycle: f32) -> Result<Simulation, String> {
    let (mut net, x) = cross4(Control::Signal, RoadClass::Residential, false);
    net.nodes[x.c as usize].signal_timing = vec![timing(cycle, vec![green(vec![x.w_in, x.e_in], 29.0, false), green(vec![x.s_in, x.n_in], 13.0, false)], clearance)];
    Simulation::from_parts(net, flows(&x), cfg(2, 1.0))
}

#[test]
fn an_observed_plan_that_does_not_add_up_is_rejected_with_its_budget_and_source() {
    let e = ramp_like(None, 50.0).err().expect("29 + 13 + 2 x 5 s is 52 s, not 50");
    assert!(e.contains("observed cycle of 50.0 s") && e.contains("need 52.0 s") && e.contains("fixture worksheet") && e.contains("(p)"), "{e}");
    // A declared cycle longer than its fixed greens and clearance does not add up either.
    assert!(ramp_like(None, 55.0).err().expect("52 s of phases in 55").contains("need 52.0 s"));
    // With the worksheet's 4 s clearance the plan fits and runs the declared cycle with the observed greens.
    let sim = ramp_like(Some(4.0), 50.0).unwrap();
    let c = sim.test_eff().sig.iter().flatten().next().unwrap().cycle;
    assert!((c - 50.0).abs() < 1e-2);
    let (_, x) = cross4(Control::Signal, RoadClass::Residential, false);
    assert!((assert_budget(&sim, x.c, 4.0) - 50.0).abs() < 1e-2);
    assert!((green_of(&sim, x.c, x.w_in) - 29.0).abs() < 1e-2 && (green_of(&sim, x.c, x.s_in) - 13.0).abs() < 1e-2);
    // A clearance shorter than the yellow is refused.
    assert!(ramp_like(Some(2.0), 50.0).err().unwrap().contains("clearance interval of 2 s"));
}

#[test]
fn an_infeasible_or_out_of_range_retiming_is_refused_and_the_scenario_stays() {
    let (mut net, x) = cross4(Control::Signal, RoadClass::Residential, false);
    // Four phases of their own: 4 x (5 s green + 5 s clearance) = 40 s at least.
    net.nodes[x.c as usize].signal_timing = vec![timing(100.0, [x.w_in, x.e_in, x.s_in, x.n_in].iter().map(|&l| green(vec![l], 10.0, true)).collect(), None)];
    net.nodes[x.c as usize].signal_timing[0].greens.truncate(3);
    let mut sim = Simulation::from_parts(net.clone(), flows(&x), cfg(2, 1.0)).unwrap();
    let phases = sim.test_eff().sig[x.c as usize].as_ref().unwrap().phases.len();
    assert_eq!(phases, 4);
    sim.set_interventions(&format!(r#"[{{"type":"signal_timing","node":{},"cycle":120}}]"#, x.c)).unwrap();
    let e = sim.set_interventions(&format!(r#"[{{"type":"signal_timing","node":{},"cycle":35}}]"#, x.c)).unwrap_err();
    assert!(e.contains("requested cycle of 35.0 s") && e.contains("need 40.0 s"), "{e}");
    assert!((assert_budget(&sim, x.c, YELLOW + ALL_RED) - 120.0).abs() < 1e-2, "the previous scenario stays");
    let e = sim.set_interventions(&format!(r#"[{{"type":"signal_timing","node":{},"cycle":240}}]"#, x.c)).unwrap_err();
    assert!(e.contains("outside the supported 30 to 180 s"), "{e}");
    // The same request at construction is an error, not a longer cycle.
    let iv: Vec<Intervention> = serde_json::from_str(&format!(r#"[{{"type":"signal_timing","node":{},"cycle":35}}]"#, x.c)).unwrap();
    assert!(Simulation::from_parts(net, flows(&x), Config { interventions: iv, ..cfg(2, 1.0) }).is_err());
    // A feasible request on the same signal runs as asked.
    sim.set_interventions(&format!(r#"[{{"type":"signal_timing","node":{},"cycle":40}}]"#, x.c)).unwrap();
    assert!((assert_budget(&sim, x.c, YELLOW + ALL_RED) - 40.0).abs() < 1e-2);
}

#[test]
fn generic_plans_always_fit_their_cycle() {
    for ys in [vec![0.1, 0.2], vec![0.3, 0.3, 0.3], vec![0.0; 6], vec![0.5, 0.6]] {
        let (cycle, phases, _) = crate::eff::webster(&ys, None);
        let end = phases.last().map_or(0.0, |&(s, g)| s + g + YELLOW + ALL_RED);
        assert!((end - cycle).abs() < 1e-2 && phases.iter().all(|p| p.1 >= 4.0), "{ys:?}: {phases:?} in {cycle}");
    }
}

#[test]
fn an_observed_phase_without_timing_keeps_the_structure_and_a_flow_based_plan() {
    let (mut net, x) = cross4(Control::Signal, RoadClass::Residential, false);
    net.nodes[x.c as usize].signal_timing = vec![timing(0.0, vec![green(vec![x.w_in], 0.0, true)], None)];
    let sim = Simulation::from_parts(net, flows(&x), cfg(2, 1.0)).unwrap();
    let p = sim.test_eff().sig[x.c as usize].as_ref().expect("signal plan");
    assert_eq!(p.phases.len(), 3, "the observed approach has a phase of its own: {:?}", p.links);
    assert!(p.links.iter().any(|g| g == &vec![x.w_in]));
    assert!(p.cycle >= CYCLE_MIN && p.cycle <= CYCLE_MAX + 1e-3, "Webster cycle, not the 0 s of the observation: {}", p.cycle);
    assert_budget(&sim, x.c, YELLOW + ALL_RED);
    assert!(sim.test_eff().issues.is_empty());
}

#[test]
fn allocating_a_minimum_green_preserves_every_previously_fixed_phase() {
    for (cycle, expected) in [(30.0, 5.0), (60.0, 15.0)] {
        let (actual, phases, _) = crate::eff::webster(&[0.01, 0.38, 0.61], Some(cycle));
        assert_eq!(actual, cycle);
        assert!(phases.iter().all(|&(_, green)| (green - expected).abs() < 0.001), "{phases:?}");
    }
    let (mut net, x) = cross4(Control::Signal, RoadClass::Residential, false);
    net.nodes[x.c as usize].signal_timing = vec![timing(69.0, vec![
        green(vec![x.w_in], 4.0, true), green(vec![x.n_in], 0.0, true),
    ], None)];
    let sim = Simulation::from_parts(net, demand(&[(x.e, x.w, 10.0), (x.s, x.n, 380.0), (x.n, x.s, 610.0)]), cfg_empty(1, 1.0)).unwrap();
    assert_eq!(green_of(&sim, x.c, x.w_in), 4.0);
    for l in [x.e_in, x.s_in, x.n_in] {
        assert!((green_of(&sim, x.c, l) - 15.0).abs() < 0.001);
    }
}

#[test]
fn curb_destinations_use_the_street_without_passing_the_signal() {
    let (net, x) = cross4(Control::Signal, RoadClass::Residential, false);
    for (origin, dest, parks) in [(x.w, x.c, true), (x.w, x.e, false), (x.c, x.e, false)] {
        let mut sim = Simulation::from_parts(net.clone(), demand(&[(origin, dest, 500.0)]), cfg_empty(1, 1.0)).unwrap();
        let crosses = origin != x.c && dest != x.c;
        let start_y = sim.signal_plans()[0].2;
        assert_eq!(start_y > 0.0, crosses);
        sim.step(1800.0);
        let d = sim.diagnostics();
        assert!(sim.metrics().completed_trips > 100);
        assert_eq!(sim.signal_plans()[0].2 > 0.0, crosses);
        assert_eq!(d.stop_line_passages[x.w_in as usize] > 100, crosses);
        if parks {
            assert!(d.link_exits[x.w_in as usize] > 100);
            assert_eq!(d.stop_line_passages[x.w_in as usize], 0);
        }
        assert_eq!(d.link_start_passages[x.e_out as usize] > 100, crosses);
        assert_eq!(d.stop_line_passages[x.e_out as usize] > 100, !parks);
        if origin == x.c {
            assert_eq!(d.link_start_passages[x.e_out as usize], 0);
        }
    }
}

#[test]
fn marked_left_lane_serves_its_turn_after_signal_removal() {
    let (mut net, x) = sig_cross(2);
    net.links[x.w_in as usize].left_lanes = 1;
    let d = demand(&[(x.w, x.n, 120.0)]);
    for control in ["all_way_stop", "traffic_circle", "uncontrolled"] {
        let ivs = format!(r#"[{{"type":"control","node":{},"control":"{control}"}}]"#, x.c);
        let cfg = Config { interventions: serde_json::from_str(&ivs).unwrap(), ..cfg_empty(1, 1.0) };
        let mut sim = Simulation::from_parts(net.clone(), d.clone(), cfg).unwrap();
        let marked = sim.test_topo().nmain[x.w_in as usize];
        let mut seen = false;
        run(&mut sim, 600.0, |s| {
            for (_, lane) in s.test_lanes_of(x.w_in) {
                seen = true;
                assert_eq!(lane, marked);
            }
        });
        assert!(seen && sim.metrics().completed_trips > 0);
        assert_eq!(sim.metrics().backlog, 0);
    }
}

// ---------------------------------------------------------------- signal timing audit (fix-signal-timing-audit)

/// Two signals 90 m apart on a secondary street, each with a residential cross street. Nodes: the two signals, then west, east,
/// north and south of the first, north and south of the second. Links: west approach to the first, first to second, second to
/// first, north and south approaches to the first.
fn signal_pair() -> (Network, [u32; 8], [u32; 5]) {
    let mut b = B::default();
    let s1 = b.node(0.0, 0.0, Control::Signal, false);
    let s2 = b.node(90.0, 0.0, Control::Signal, false);
    let w = b.node(-300.0, 0.0, Control::Uncontrolled, true);
    let e = b.node(390.0, 0.0, Control::Uncontrolled, true);
    let n1 = b.node(0.0, 300.0, Control::Uncontrolled, true);
    let g1 = b.node(0.0, -300.0, Control::Uncontrolled, true);
    let n2 = b.node(90.0, 300.0, Control::Uncontrolled, true);
    let g2 = b.node(90.0, -300.0, Control::Uncontrolled, true);
    let (w_in, _) = b.two_way(w, s1, RoadClass::Secondary, 1, 11.2);
    let (m12, m21) = b.two_way(s1, s2, RoadClass::Secondary, 1, 11.2);
    b.two_way(e, s2, RoadClass::Secondary, 1, 11.2);
    let (n1_in, _) = b.two_way(n1, s1, RoadClass::Residential, 1, 11.2);
    let (g1_in, _) = b.two_way(g1, s1, RoadClass::Residential, 1, 11.2);
    b.two_way(n2, s2, RoadClass::Residential, 1, 11.2);
    b.two_way(g2, s2, RoadClass::Residential, 1, 11.2);
    (b.net(), [s1, s2, w, e, n1, g1, n2, g2], [w_in, m12, m21, n1_in, g1_in])
}

fn pair_demand(n: &[u32; 8]) -> Demand {
    let [_, _, w, e, n1, g1, n2, g2] = *n;
    demand(&[(w, e, 600.0), (e, w, 500.0), (n1, g1, 150.0), (g1, n1, 150.0), (n2, g2, 150.0), (g2, n2, 150.0)])
}

#[test]
fn a_closely_spaced_neighbor_does_not_overwrite_an_observed_timing() {
    let (mut net, n, l) = signal_pair();
    let [s1, s2, ..] = n;
    let [w_in, _, m21, n1_in, g1_in] = l;
    net.nodes[s1 as usize].signal_timing = vec![timing(50.0, vec![green(vec![w_in, m21], 29.0, false), green(vec![n1_in, g1_in], 13.0, false)], Some(4.0))];
    let mut sim = Simulation::from_parts(net, pair_demand(&n), cfg_empty(1, 1.0)).unwrap();
    let check = |sim: &Simulation, when: &str| {
        let p = sim.test_eff().sig[s1 as usize].as_ref().unwrap();
        assert!((p.cycle - 50.0).abs() < 1e-3, "{when}: observed cycle, got {}", p.cycle);
        assert!((green_of(sim, s1, w_in) - 29.0).abs() < 1e-3 && (green_of(sim, s1, n1_in) - 13.0).abs() < 1e-3, "{when}: observed greens, got {:?}", p.phases);
    };
    check(&sim, "start-up");
    assert!(sim.test_eff().sig[s2 as usize].as_ref().unwrap().cycle >= CYCLE_MIN, "the neighbor runs its own Webster cycle");
    let mut flow = vec![0.0f32; sim.n_links()];
    flow[w_in as usize] = 900.0;
    flow[n1_in as usize] = 300.0;
    sim.test_adapt_with(&flow);
    run(&mut sim, 400.0, |_| {});
    check(&sim, "after adaptation");
}

#[test]
fn a_closely_spaced_neighbor_does_not_overwrite_a_requested_cycle() {
    let (net, n, l) = signal_pair();
    let [s1, s2, ..] = n;
    let [w_in, m12, ..] = l;
    let with = |cycles: &[(u32, f32)], coord: Option<f64>| {
        let ivs: Vec<String> = cycles.iter().map(|(node, c)| format!(r#"{{"type":"signal_timing","node":{node},"cycle":{c}}}"#)).collect();
        let cfg = Config { interventions: serde_json::from_str(&format!("[{}]", ivs.join(","))).unwrap(), coord_max_m: coord, ..cfg_empty(1, 1.0) };
        Simulation::from_parts(net.clone(), pair_demand(&n), cfg).unwrap()
    };
    // Retimed to 60 s next to a signal whose Webster cycle is 75 s or more: the request holds, at start-up and after adaptation.
    let mut sim = with(&[(s1, 60.0)], None);
    assert!((sim.test_eff().sig[s1 as usize].as_ref().unwrap().cycle - 60.0).abs() < 1e-3);
    run(&mut sim, 400.0, |_| {});
    assert!((sim.test_eff().sig[s1 as usize].as_ref().unwrap().cycle - 60.0).abs() < 1e-3, "after adaptation");
    // Equal requests on both still run one cycle with the second green offset by the travel time.
    let sim = with(&[(s1, 90.0), (s2, 90.0)], None);
    let (p1, p2) = (sim.test_eff().sig[s1 as usize].as_ref().unwrap(), sim.test_eff().sig[s2 as usize].as_ref().unwrap());
    let iu = p1.links.iter().position(|g| g.contains(&w_in)).unwrap();
    let id = p2.links.iter().position(|g| g.contains(&m12)).unwrap();
    let expected = p1.t0 + p1.phases[iu].0 as f64 + sim.test_eff().ff[m12 as usize] as f64 - p2.phases[id].0 as f64;
    assert!((p2.t0 - expected).abs() < 1e-6, "offset {} against {expected}", p2.t0);
    let alone = with(&[(s1, 90.0), (s2, 90.0)], Some(0.0));
    assert!((alone.test_eff().sig[s2 as usize].as_ref().unwrap().t0 - expected).abs() > 1.0, "the offset comes from coordination");
}

/// The observed lead-lag of the spec: the west approach 57.2 s, of which 27.6 s with the east approach, in a 110 s cycle.
fn lead_lag(net: &mut Network, x: &Cross) {
    net.nodes[x.c as usize].signal_timing = vec![timing(110.0, vec![ApproachGreen { links: vec![x.w_in], green_s: 57.2, own_phase: true, runs_with: vec![x.e_in], clearance_s: None }, green(vec![x.e_in], 27.6, true)], None)];
}

#[test]
fn a_lead_lag_approach_gets_at_most_two_late_left_turns_a_cycle() {
    let (mut net, x) = cross4(Control::Signal, RoadClass::Residential, false);
    lead_lag(&mut net, &x);
    let d = demand(&[(x.w, x.n, 400.0), (x.w, x.e, 100.0), (x.e, x.w, 800.0), (x.s, x.n, 100.0), (x.n, x.s, 100.0)]);
    let mut sim = Simulation::from_parts(net, d, cfg_empty(1, 1.0)).unwrap();
    let mut seen = std::collections::HashSet::new();
    let mut late: HashMap<u64, u32> = HashMap::new();
    for i in 0..(11.0 * 110.0 / DT) as usize {
        let t = i as f64 * DT;
        sim.step(DT);
        let state = sim.signals()[x.w_in as usize];
        for (uid, a, b) in sim.test_transit(x.c as usize) {
            if a == x.w_in && b == x.n_out && seen.insert(uid) && state >= 2 {
                *late.entry((t / 110.0) as u64).or_default() += 1;
            }
        }
    }
    let total: u32 = late.values().sum();
    assert!(total > 0, "left-turners do use the change interval");
    assert!(late.values().all(|&k| k <= SNEAKERS as u32), "late left turns per cycle: {late:?}");
}

#[test]
fn a_crosswalk_is_not_served_in_a_phase_of_the_crossed_approach() {
    // T junction: the west approach leads and then runs with the east one; the crosswalk over the west leg has the east leg beside it.
    let mut b = B::default();
    let c = b.node(0.0, 0.0, Control::Signal, false);
    let w = b.node(-200.0, 0.0, Control::Uncontrolled, true);
    let e = b.node(200.0, 0.0, Control::Uncontrolled, true);
    let s = b.node(0.0, -200.0, Control::Uncontrolled, true);
    let (w_in, _) = b.two_way(w, c, RoadClass::Secondary, 1, 11.2);
    let (e_in, _) = b.two_way(e, c, RoadClass::Secondary, 1, 11.2);
    b.two_way(s, c, RoadClass::Residential, 1, 11.2);
    let mut net = b.net();
    net.nodes[c as usize].signal_timing = vec![timing(110.0, vec![ApproachGreen { links: vec![w_in], green_s: 57.2, own_phase: true, runs_with: vec![e_in], clearance_s: None }, green(vec![e_in], 27.6, true)], None)];
    let mut sim = Simulation::from_parts(net, demand(&[(w, e, 300.0)]), cfg_empty(1, 1.0)).unwrap();
    sim.test_enable_peds();
    let links = sim.signal_phase_links(c);
    assert_eq!(links.len(), 3, "{links:?}");
    let xw = sim.test_xws().iter().position(|x| x.0 == c && sim.test_xw_in_links(x.1).contains(&w_in)).expect("crosswalk over the west leg");
    let ph = sim.test_walk_phase(xw).expect("a walk phase");
    assert!(!links[ph].contains(&w_in), "walk phase {ph} of {links:?} gives the crossed approach green");
}

#[test]
fn a_left_turner_uses_only_the_clearance_of_its_own_phase() {
    let (mut net, x) = cross4(Control::Signal, RoadClass::Residential, false);
    net.nodes[x.c as usize].signal_timing = vec![timing(50.0, vec![green(vec![x.w_in, x.e_in], 29.0, false), green(vec![x.s_in, x.n_in], 13.0, false)], Some(4.0))];
    let mut sim = Simulation::from_parts(net, demand(&[]), cfg_empty(1, 1.0)).unwrap();
    let stop = sim.test_topo_stop(x.w_in);
    let v = sim.test_place(x.w_in, 0, stop - 1.0, 0.0, x.n, true);
    assert_eq!(sim.test_route_of(v).first(), Some(&x.n_out), "a left turn");
    let (mut sneaks, mut after) = (0, 0);
    run(&mut sim, 100.0, |s| {
        let (state, since) = s.test_signal(x.w_in);
        if state >= 2 && since < 3.0 {
            assert!(s.test_permission(v).0, "sneaker in the change interval ({since} s)");
            sneaks += 1;
        }
        if state == 3 && since > 4.0 + 1e-3 && since < 5.0 {
            assert!(!s.test_permission(v).0, "{since} s after the green, past the 4 s clearance, the cross street has green");
            after += 1;
        }
    });
    assert!(sneaks > 0 && after > 0);
}

#[test]
fn a_late_left_turner_yields_to_a_conflicting_left_turn_on_green() {
    // Five legs: the west and south-west approaches both turn left onto the north leg.
    let mut b = B::default();
    let c = b.node(0.0, 0.0, Control::Signal, false);
    let ends = [(-200.0, 0.0), (200.0, 0.0), (0.0, 200.0), (-141.0, -141.0), (0.0, -200.0)].map(|(x, y)| b.node(x, y, Control::Uncontrolled, true));
    let legs: Vec<(u32, u32)> = ends.iter().map(|&n| b.two_way(n, c, RoadClass::Secondary, 1, 11.2)).collect();
    let (w_in, sw_in, n_out, n) = (legs[0].0, legs[3].0, legs[2].1, ends[2]);
    let mut sim = Simulation::from_parts(b.net(), demand(&[]), cfg_empty(1, 1.0)).unwrap();
    let topo = sim.test_topo();
    let (mine, theirs) = (topo.find_mv(w_in, n_out).unwrap(), topo.find_mv(sw_in, n_out).unwrap());
    let left = crate::topo::K_LEFT;
    assert!(topo.mvs[mine as usize].kind == left && topo.mvs[theirs as usize].kind == left && topo.conflicts(mine, theirs, false));
    let me = sim.test_place(w_in, 0, sim.test_topo_stop(w_in) - 1.0, 0.0, n, true);
    sim.test_set_signal(w_in, 3, 1.0, 4.0);
    sim.test_set_signal(sw_in, 1, 0.0, 4.0);
    assert!(sim.test_permission(me).0, "a sneaker with nothing coming");
    let other = sim.test_place(sw_in, 0, sim.test_topo_stop(sw_in) - 20.0, 8.0, n, true);
    assert_eq!(sim.test_route_of(other).first(), Some(&n_out));
    assert!(!sim.test_permission(me).0, "the red sneaker waits for the left turn on green");
}

#[test]
fn the_measured_demand_counts_the_overflow_queue_with_its_sign() {
    let (net, x) = cross4(Control::Signal, RoadClass::Residential, false);
    let mut sim = Simulation::from_parts(net, demand(&[]), cfg_empty(1, 1.0)).unwrap();
    let mut measure = |exits: u32, r0: u32, r1: u32| {
        let before = sim.test_adapt_flow(x.w_in);
        sim.test_set_window(x.w_in, exits, r0, r1);
        sim.test_adapt_over(300.0);
        (sim.test_adapt_flow(x.w_in) - (1.0 - ADAPT_SMOOTH) * before) / ADAPT_SMOOTH / 12.0
    };
    // 30 crossings while an overflow queue of 20 cleared: 10 arrived.
    let m = measure(30, 20, 0);
    assert!((m - 10.0).abs() < 1e-3, "{m}");
    // 30 crossings while the overflow queue grew from 0 to 20: 50 arrived and 20 are left over.
    let m = measure(30, 0, 20);
    assert!((m - 70.0).abs() < 1e-3, "{m}");
    // More cleared than crossed never counts below zero.
    let m = measure(5, 20, 0);
    assert!(m.abs() < 1e-3, "{m}");
}

#[test]
fn the_measured_demand_does_not_depend_on_where_the_window_meets_the_cycle() {
    let (mut net, x) = cross4(Control::Signal, RoadClass::Residential, false);
    net.nodes[x.c as usize].signal_timing = vec![timing(75.0, vec![green(vec![x.w_in, x.e_in], 32.5, false), green(vec![x.s_in, x.n_in], 32.5, false)], None)];
    let d = demand(&[(x.w, x.e, 500.0), (x.s, x.n, 500.0)]);
    // Mean measured demand (veh/h) of windows 3 to 12 and the stop-line rate over them, west and south.
    let measure = |shift: f64| -> ([f32; 2], [f32; 2]) {
        let mut sim = Simulation::from_parts(net.clone(), d.clone(), cfg_empty(4, 1.0)).unwrap();
        sim.test_shift_signal(x.c, shift);
        let ls = [x.w_in, x.s_in];
        let (mut sum, mut prev, mut exits0) = ([0.0f32; 2], [0.0f32; 2], [0u32; 2]);
        for k in 1..=12 {
            step_n(&mut sim, 300.0);
            for (i, &l) in ls.iter().enumerate() {
                let ema = sim.test_adapt_flow(l);
                if k >= 3 {
                    sum[i] += (ema - (1.0 - ADAPT_SMOOTH) * prev[i]) / ADAPT_SMOOTH;
                }
                if k == 2 {
                    exits0[i] = sim.diagnostics().stop_line_passages[l as usize];
                }
                prev[i] = ema;
            }
        }
        let exits = ls.map(|l| sim.diagnostics().stop_line_passages[l as usize]);
        (sum.map(|s| s / 10.0), [0, 1].map(|i| (exits[i] - exits0[i]) as f32 * 3600.0 / 3000.0))
    };
    let (a, ea) = measure(0.0);
    let (b, eb) = measure(37.5);
    eprintln!("window phase: measured {a:?} and {b:?}, stop-line {ea:?} and {eb:?}");
    for i in 0..2 {
        assert!((a[i] - b[i]).abs() < 0.05 * a[i], "approach {i}: {} against {} veh/h half a cycle later", a[i], b[i]);
        assert!((a[i] - ea[i]).abs() < 0.05 * ea[i] && (b[i] - eb[i]).abs() < 0.05 * eb[i], "approach {i}: measured {} and {} against stop-line rates {} and {}", a[i], b[i], ea[i], eb[i]);
    }
}
