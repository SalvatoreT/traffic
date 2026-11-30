//! Initial loading: agents already en route at time zero, the settle interval, and the results counting from zero.

use super::*;

/// Mean over seeds of the number of placed agents against rate x free-flow route time x `INITIAL_CONGESTION` on an uncontrolled line.
#[test]
fn the_placed_count_matches_rate_times_trip_time() {
    let (net, _f, dest) = line_net(13.4, 400.0);
    let rate = 600.0;
    let lambda = rate / 3600.0 * (800.0 / 13.4) * INITIAL_CONGESTION;
    let seeds = 60;
    let mut total = 0u64;
    for seed in 1..=seeds {
        let mut s = Simulation::from_parts(net.clone(), demand(&[(0, dest, rate)]), Config { initial_load: false, ..cfg(seed, 1.0) }).unwrap();
        s.test_prepopulate();
        let m = s.metrics();
        assert_eq!(m.initial_agents as usize, s.test_kind(0).len());
        total += m.initial_agents;
    }
    let expect = lambda * seeds as f64;
    assert!((total as f64 - expect).abs() < 4.0 * expect.sqrt(), "placed {total}, expected {expect:.0} (Poisson noise {:.0})", expect.sqrt());
}

/// Dense signalized corridor: nobody beyond a stop line, in a node, or closer to the leader than the leader's length plus the standstill gap.
#[test]
fn placement_keeps_gaps_and_stays_before_stop_lines() {
    let (net, c) = corridor(11.2, Control::Signal);
    let d = demand(&[(c.a[0], c.a[3], 1100.0), (c.a[3], c.a[0], 1000.0), (c.l[1], c.a[3], 300.0), (c.a[0], c.l[3], 300.0)]);
    for seed in 1..=4 {
        let mut s = Simulation::from_parts(net.clone(), d.clone(), Config { initial_load: false, ..cfg(seed, 1.0) }).unwrap();
        s.test_prepopulate();
        s.check_invariants().unwrap();
        let mut n = 0;
        for l in 0..net.links.len() as u32 {
            let stop = s.test_topo_stop(l);
            let veh = s.test_lane_vehicles(l);
            n += veh.len();
            for &(_, pos, v) in veh.iter() {
                assert!(pos <= stop + 1e-3 && pos >= s.test_topo().emerge_pos[l as usize] - 1e-3, "link {l}: position {pos} outside [emerge, stop {stop}]");
                assert!(v >= 0.0 && v <= 20.0);
            }
            // Vehicles of one lane come out in queue order, front first: consecutive positions are at least a car length plus s0 apart.
            let lanes = s.test_lanes_of(l);
            for w in veh.windows(2).zip(lanes.windows(2)) {
                if w.1[0].1 == w.1[1].1 {
                    assert!(w.0[0].1 - w.0[1].1 >= 4.4 + 1.5, "link {l}: front-to-front {} m", w.0[0].1 - w.0[1].1);
                }
            }
        }
        assert!(n > 50, "a loaded network: {n}");
    }
}

/// A link closed to them: nobody is placed on it, from construction on, including after `reset` carried the scenario.
#[test]
fn nobody_is_placed_on_a_closed_link() {
    let (net, c) = corridor(6.0, Control::Uncontrolled);
    let d = demand(&[(c.a[0], c.a[3], 500.0), (c.a[3], c.a[0], 400.0), (c.l[1], c.a[3], 200.0), (c.l[2], c.l[0], 200.0)]);
    let (f, r) = c.loc[1];
    let ivs: Vec<Intervention> = serde_json::from_str(&format!("[{{\"type\":\"modal_filter\",\"link\":{f}}}]")).unwrap();
    // Without the scenario the local row carries cars at time zero.
    let base = Simulation::from_parts(net.clone(), d.clone(), cfg(3, 1.0)).unwrap();
    assert!(!base.test_lane_vehicles(f).is_empty() || !base.test_lane_vehicles(r).is_empty());
    let mut with = Simulation::from_parts(net.clone(), d.clone(), Config { interventions: ivs, ..cfg(3, 1.0) }).unwrap();
    assert!(with.test_lane_vehicles(f).is_empty() && with.test_lane_vehicles(r).is_empty());
    run(&mut with, 300.0, |s| assert!(s.test_lane_vehicles(f).is_empty() && s.test_lane_vehicles(r).is_empty()));
    // Scenario set on a live run, then reset: the new initial state already respects it.
    let mut sim = Simulation::from_parts(net, d, cfg(3, 1.0)).unwrap();
    sim.set_interventions(&iv(&format!("[{{\"type\":\"modal_filter\",\"link\":{f}}}]"))).unwrap();
    sim.reset();
    assert!(sim.test_lane_vehicles(f).is_empty() && sim.test_lane_vehicles(r).is_empty());
}

#[test]
fn the_initial_state_is_deterministic_and_reset_reproduces_it() {
    let make = |seed| {
        let (net, c) = corridor(11.2, Control::Signal);
        let d = demand(&[(c.a[0], c.a[3], 700.0), (c.a[3], c.a[0], 600.0), (c.l[1], c.a[3], 200.0)]);
        Simulation::from_parts(net, d, cfg(seed, 1.0)).unwrap()
    };
    let (mut a, b, c) = (make(5), make(5), make(6));
    assert_eq!(a.vehicles(), b.vehicles());
    assert_eq!(a.metrics_json(), b.metrics_json());
    assert_ne!(a.vehicles(), c.vehicles());
    let first = a.vehicles();
    run(&mut a, 120.0, |_| {});
    a.reset();
    assert_eq!(a.time(), 0.0);
    assert_eq!(first, a.vehicles());
}

#[test]
fn the_clock_and_every_result_start_at_zero() {
    let (net, c) = corridor(11.2, Control::Signal);
    let d = demand(&[(c.a[0], c.a[3], 900.0), (c.a[3], c.a[0], 800.0), (c.l[1], c.a[3], 200.0)]);
    let mut cf = cfg(2, 1.0);
    cf.select_links = vec![c.art[1].0];
    cf.record_trips = true;
    let s = Simulation::from_parts(net, d, cf).unwrap();
    let m = s.metrics();
    assert_eq!(s.time(), 0.0);
    assert!(m.initial_agents > 10 && m.vehicles_in_network > 10, "traffic on the streets at 0:00: {} placed, {} in network", m.initial_agents, m.vehicles_in_network);
    // The backlog at the gates is state, not a result: it carries over from the settle interval.
    assert_eq!((m.spawned, m.completed_trips, m.gridlock_removed, m.unroutable_trips), (0, 0, 0, 0));
    assert_eq!((m.veh_km, m.cut_through.veh_km, m.mean_trip_time, m.mean_trip_delay, m.arterial_mean_speed), (0.0, 0.0, 0.0, 0.0, 0.0));
    assert_eq!((m.safety.ttc_conflicts, m.safety.local_mean_speed), (0, 0.0));
    let d = s.diagnostics();
    assert!(d.link_exits.iter().all(|&x| x == 0) && d.link_stopped_s.iter().all(|&x| x == 0.0) && d.link_delay_s.iter().all(|&x| x == 0.0));
    assert!(s.link_stats().chunks(4).all(|c| c[0] == 0.0 && c[2] == 0.0));
    assert!(s.trip_records().is_empty() && s.trip_timings().is_empty() && s.debug_gridlock().is_empty());
    assert!(s.select_link_records().iter().all(|r| !r.completed));
    // Switched off: an empty network.
    let (net, c) = corridor(11.2, Control::Signal);
    let off = Simulation::from_parts(net, demand(&[(c.a[0], c.a[3], 900.0)]), Config { initial_load: false, ..cfg(2, 1.0) }).unwrap();
    assert_eq!((off.n_vehicles(), off.metrics().initial_agents, off.time()), (0, 0, 0.0));
}

/// Trips placed at time zero are partial: they count as completed trips and flow, never in the means.
#[test]
fn placed_trips_are_left_out_of_the_trip_time_statistics() {
    let (net, _f, dest) = line_net(13.4, 400.0);
    let mut s = Simulation::from_parts(net, demand(&[(0, dest, 600.0)]), cfg(4, 1.0)).unwrap();
    let placed = s.metrics().initial_agents;
    assert!(placed >= 5, "{placed}");
    // Free-flow trip time is 59.7 s: a partial trip placed mid-route finishes sooner, so a mean at or above it holds only full trips.
    run(&mut s, 50.0, |_| {});
    let m = s.metrics();
    assert!(m.completed_trips >= placed / 2, "placed trips completing count as flow: {} of {placed}", m.completed_trips);
    run(&mut s, 400.0, |_| {});
    let m = s.metrics();
    assert!(m.completed_trips as f64 > 60.0);
    assert!(m.mean_trip_time >= 59.0, "mean trip time {} s includes a partial trip", m.mean_trip_time);
    assert!(m.modes.car.mean_trip_time >= 59.0);
    assert!(m.mean_trip_delay > -1.0 && m.mean_trip_delay < 15.0, "delay {}", m.mean_trip_delay);
}

#[test]
fn cyclists_and_pedestrians_are_placed_too() {
    let net = super::modes::street_net_for_initial();
    let flows = [(0, 2, 40.0, FlowMode::Car), (0, 2, 600.0, FlowMode::Bicycle), (0, 2, 600.0, FlowMode::Pedestrian)];
    let s = super::modes::sim_with(net, &flows, cfg(3, 1.0));
    let m = s.metrics();
    assert!(m.modes.bicycle.in_network > 5 && m.modes.pedestrian.in_network > 20, "{:?}", m.modes);
    assert!(m.initial_agents >= m.modes.bicycle.in_network + m.modes.pedestrian.in_network);
    assert_eq!((m.modes.bicycle.completed_trips, m.modes.pedestrian.completed_trips, m.modes.pedestrian.mean_crossing_delay), (0, 0, 0.0));
    let kinds: std::collections::BTreeSet<u32> = s.vehicles().chunks(6).map(|c| c[4] as u32).collect();
    assert!(kinds.contains(&2) && kinds.contains(&3), "{kinds:?}");
    s.check_invariants().unwrap();
}

/// Drivers move onto the side street as the signals on the arterial back up, so the placement routes on costs measured under load and
/// puts more cars on the side street than free-flow routes do.
#[test]
fn placement_routes_on_loaded_costs() {
    let (net, c) = corridor(11.2, Control::Signal);
    let d = demand(&[(c.a[0], c.a[3], 1500.0), (c.a[3], c.a[0], 1500.0), (c.l[1], c.a[3], 150.0)]);
    let local = |s: &Simulation| -> usize { c.loc.iter().flat_map(|&(f, r)| [f, r]).map(|l| s.test_lane_vehicles(l).len()).sum() };
    let (mut loaded, mut free) = (0, 0);
    for seed in 1..=12 {
        loaded += local(&Simulation::from_parts(net.clone(), d.clone(), cfg(seed, 1.0)).unwrap());
        free += local(&Simulation::test_build_free_flow(net.clone(), d.clone(), cfg(seed, 1.0)));
    }
    assert!(loaded > free + free / 10, "side-street cars at time zero: {loaded} with loaded costs, {free} with free-flow routes");
}

/// A flow with an assumed movement is placed with it: a car on the entry link of the movement has it pending and takes it.
#[test]
fn placed_agents_of_a_via_flow_make_the_movement() {
    let (net, c) = corridor(20.0, Control::Uncontrolled);
    let (entry, exit) = (c.art[0].0, c.conn[1].0);
    let plain = Simulation::test_build_free_flow(net.clone(), demand(&[(c.a[0], c.a[3], 1500.0)]), cfg(1, 1.0)).test_route_for(c.a[0], c.a[3], NO_NOISE).unwrap();
    assert!(!plain.contains(&exit), "the plain route stays on the arterial");
    let mut on_entry = 0;
    for seed in 1..=6 {
        let mut s = Simulation::from_parts(net.clone(), via_demand(c.a[0], c.a[3], 1500.0, entry, exit), cfg_empty(seed, 1.0)).unwrap();
        s.test_prepopulate();
        for (via, route) in s.test_via_state(entry) {
            on_entry += 1;
            assert_eq!(via, Some((entry, exit)));
            assert_eq!(route.first(), Some(&exit), "the car turns off at the end of its link");
        }
        for (via, _) in s.test_via_state(exit) {
            assert_eq!(via, None, "a car past the movement has made it");
        }
    }
    assert!(on_entry >= 5, "cars placed before the movement: {on_entry}");
}

#[test]
fn shared_loaded_costs_reproduce_independent_scenario_runs() {
    let (net, c) = corridor(11.2, Control::Signal);
    let d = demand(&[(c.a[0], c.a[3], 900.0), (c.a[3], c.a[0], 800.0), (c.l[1], c.a[3], 300.0)]);
    let costs = std::sync::Arc::new(crate::sim::LoadedCosts::default());
    let ivs: Vec<Intervention> = serde_json::from_value(serde_json::json!([{"type":"modal_filter", "link": c.loc[1].0}])).unwrap();
    // The first observer and package to initialize the cell must have no influence on later runs.
    for changes in [ivs, Vec::new()] {
        let config = Config { interventions: changes, select_links: vec![c.art[1].0], ..cfg(3, 1.0) };
        let mut shared = Simulation::build(net.clone(), d.clone(), config.clone(), Some(costs.clone())).unwrap();
        let mut fresh = Simulation::from_parts(net.clone(), d.clone(), config).unwrap();
        for dt in [0.0, 180.0] {
            shared.step(dt);
            fresh.step(dt);
            assert_eq!(shared.vehicles(), fresh.vehicles());
            assert_eq!(shared.link_stats(), fresh.link_stats());
            assert_eq!(shared.metrics_json(), fresh.metrics_json());
            assert_eq!(shared.diagnostics().link_exits, fresh.diagnostics().link_exits);
        }
    }
}

/// Runs built through one `SharedStudy` (a scenario, then its baseline, then a traced baseline) and a reset run are the runs built alone.
#[test]
fn shared_study_and_reset_reproduce_independent_runs() {
    let (net, c) = corridor(11.2, Control::Signal);
    let mut d = demand(&[(c.a[0], c.a[3], 900.0), (c.a[3], c.a[0], 800.0), (c.l[1], c.a[3], 300.0), (c.a[0], c.a[3], 200.0), (c.l[1], c.a[0], 150.0)]);
    for f in d.periods[0].flows.iter_mut().skip(3) {
        f.mode = FlowMode::Pedestrian;
    }
    let (nj, dj) = (serde_json::to_string(&net).unwrap(), serde_json::to_string(&d).unwrap());
    let ivs = format!(r#"[{{"type":"modal_filter","link":{}}}]"#, c.loc[1].0);
    let configs = [format!(r#"{{"seed":3,"period":"p","interventions":{ivs}}}"#), r#"{"seed":3,"period":"p"}"#.into(), r#"{"seed":3,"period":"p","trace":true}"#.into()];
    let mut study = crate::sim::SharedStudy::default();
    let same = |a: &mut Simulation, b: &mut Simulation| {
        for dt in [0.0, 180.0] {
            a.step(dt);
            b.step(dt);
            assert_eq!(a.vehicles(), b.vehicles());
            assert_eq!(a.link_stats(), b.link_stats());
            assert_eq!(a.metrics_json(), b.metrics_json());
        }
    };
    for config in &configs {
        same(&mut study.simulation(&nj, &dj, config).unwrap(), &mut Simulation::new(&nj, &dj, config).unwrap());
    }
    let mut reset = Simulation::new(&nj, &dj, &configs[1]).unwrap();
    reset.step(60.0);
    reset.set_interventions(&ivs).unwrap();
    reset.reset();
    same(&mut reset, &mut Simulation::new(&nj, &dj, &configs[0]).unwrap());
}
