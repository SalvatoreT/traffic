//! Lane changes near the stop line, stop-sign roll-up, all-way-stop order, movement costs of jammed turns and placed agents' link times.

use super::*;

#[test]
fn lone_left_turner_at_the_head_enters_the_pocket() {
    let (net, x) = sig_cross(2);
    let mut sim = empty_sim(net);
    let main = sim.test_topo().nmain[x.w_in as usize];
    assert!(sim.test_topo().pocket[x.w_in as usize]);
    let stop = sim.test_topo_stop(x.w_in);
    let id = sim.test_place(x.w_in, 0, stop - 45.0, 6.0, x.n, false);
    let uid = sim.test_veh_uid(id);
    let mut max_lane = 0usize;
    run(&mut sim, 200.0, |s| {
        if let Some(&(_, k)) = s.test_lanes_of(x.w_in).iter().find(|(u, _)| *u == uid) {
            max_lane = max_lane.max(k);
        }
    });
    assert!(!sim.test_veh(id).3, "left-turner finished its trip");
    assert_eq!(max_lane, main, "the lone left-turner moved into the pocket before turning");
}

#[test]
fn queued_driver_rolls_up_to_a_stop_sign_without_a_second_stop() {
    let (net, x) = cross4(Control::TwoWayStop, RoadClass::Residential, true);
    let mut sim = empty_sim(net);
    let stop = sim.test_topo_stop(x.s_in);
    sim.test_place(x.s_in, 0, stop - 0.5, 0.0, x.n, false);
    let foll = sim.test_place(x.s_in, 0, stop - 7.0, 0.0, x.n, false);
    let (mut peak, mut worst_drop) = (0.0f32, 0.0f32);
    run(&mut sim, 60.0, |s| {
        let (l, _, v, alive) = s.test_veh(foll);
        if !alive || l != x.s_in || s.test_in_transit(foll) {
            return;
        }
        if peak >= 3.0 {
            worst_drop = worst_drop.max(peak - v);
        }
        peak = peak.max(v);
    });
    assert!(peak >= 3.0, "follower reached roll-up speed, peak {peak}");
    assert!(worst_drop <= 0.5, "follower braked by {worst_drop} m/s after reaching 3 m/s");
}

#[test]
fn all_way_stop_does_not_wait_for_a_head_with_no_room_to_leave() {
    let (net, x) = cross4(Control::AllWayStop, RoadClass::Secondary, false);
    let mut sim = empty_sim(net);
    let (emerge, stop_out) = (sim.test_topo().emerge_pos[x.e_out as usize], sim.test_topo_stop(x.e_out));
    let mut p = stop_out;
    while p - 4.5 > emerge + 1.0 {
        sim.test_place(x.e_out, 0, p, 0.0, x.e, true);
        p -= 6.5;
    }
    let stop_w = sim.test_topo_stop(x.w_in);
    sim.test_place(x.w_in, 0, stop_w - 1.0, 0.0, x.e, false);
    let stop_s = sim.test_topo_stop(x.s_in);
    let s = sim.test_place(x.s_in, 0, stop_s - 40.0, 8.0, x.n, false);
    let mut entered = None;
    run(&mut sim, 120.0, |sm| {
        let (l, _, _, alive) = sm.test_veh(s);
        if entered.is_none() && (!alive || l != x.s_in || sm.test_in_transit(s)) {
            entered = Some(sm.time());
        }
    });
    let t = entered.expect("the S->N car entered the node");
    assert!(t < 20.0, "the S->N car entered at {t} s");
}

#[test]
fn a_jammed_turn_keeps_its_cost_while_through_traffic_flows() {
    let mut b = B::default();
    let c = b.node(0.0, 0.0, Control::Uncontrolled, false);
    let w = b.node(-300.0, 0.0, Control::Uncontrolled, true);
    let e = b.node(300.0, 0.0, Control::Uncontrolled, true);
    let s = b.node(0.0, -300.0, Control::Uncontrolled, true);
    let (w_in, _) = b.two_way(w, c, RoadClass::Secondary, 2, 11.2);
    b.two_way(e, c, RoadClass::Secondary, 1, 11.2);
    let (_, s_out) = b.two_way(s, c, RoadClass::Secondary, 1, 11.2);
    let mut sim = empty_sim(b.net());
    let right = sim.test_topo().find_mv(w_in, s_out).unwrap() as usize;
    let stop = sim.test_topo_stop(w_in);
    let t0 = sim.time();
    sim.test_place(w_in, 1, stop - 0.5, 0.0, s, true);
    let mut checked = 0;
    for i in 0..30 {
        if i % 2 == 0 {
            sim.test_place(w_in, 0, 20.0, 8.0, e, false);
        }
        step_n(&mut sim, 10.0);
        let age = (sim.time() - t0) as f32;
        if age >= 2.0 * EPOCH_S as f32 {
            let ema = sim.test_mv_ema(right);
            assert!(ema >= age - EPOCH_S as f32 - 1.0, "right-turn cost {ema} s with the head waiting {age} s");
            checked += 1;
        }
    }
    assert!(checked > 0);
}

#[test]
fn placed_agents_first_link_times_stay_out_of_the_measured_times() {
    let (net, f, dest) = line_net(13.4, 1000.0);
    let origin = net.links[f as usize].from;
    let mut sim = Simulation::from_parts(net, demand(&[(origin, dest, 600.0)]), cfg_empty(2, 1.0)).unwrap();
    sim.test_prepopulate();
    let placed: Vec<u32> = sim.test_lane_vehicles(f).iter().map(|v| v.0).collect();
    assert!(!placed.is_empty(), "agents were placed on the first link");
    for _ in 0..(50.0 / DT) as usize {
        sim.step(DT);
        let on: Vec<u32> = sim.test_lane_vehicles(f).iter().map(|v| v.0).collect();
        if placed.iter().any(|u| !on.contains(u)) {
            assert_eq!(sim.test_tt_counts(f as usize), (0, 0), "a placed agent's partial first-link time was measured");
            return;
        }
    }
    panic!("no placed agent left the first link");
}

#[test]
fn placed_left_turners_near_a_signal_use_the_pocket() {
    let (net, x) = sig_cross(2);
    let d = demand(&[(x.w, x.n, 900.0), (x.w, x.e, 300.0)]);
    let mut found = false;
    for seed in 1..6 {
        let mut sim = Simulation::from_parts(net.clone(), d.clone(), cfg_empty(seed, 1.0)).unwrap();
        sim.test_prepopulate();
        let main = sim.test_topo().nmain[x.w_in as usize];
        let in_pocket = sim.test_lanes_of(x.w_in).iter().filter(|(_, k)| *k == main).count();
        assert!(in_pocket <= POCKET_VEH, "{in_pocket} placed in a pocket of {POCKET_VEH}");
        found |= in_pocket > 0;
    }
    assert!(found, "no left-turner was placed in the pocket");
}

#[test]
fn a_driver_changes_lanes_near_an_uncontrolled_node_without_braking() {
    let mut b = B::default();
    let c = b.node(0.0, 0.0, Control::Uncontrolled, false);
    let w = b.node(-300.0, 0.0, Control::Uncontrolled, true);
    let e = b.node(300.0, 0.0, Control::Uncontrolled, true);
    let (w_in, _) = b.two_way(w, c, RoadClass::Secondary, 2, 11.2);
    b.two_way(e, c, RoadClass::Secondary, 2, 11.2);
    let mut sim = empty_sim(b.net());
    let stop = sim.test_topo_stop(w_in);
    sim.test_place(w_in, 0, stop - 0.5, 0.0, e, true);
    let id = sim.test_place(w_in, 0, stop - 22.0, 10.5, e, false);
    sim.test_set_drv(id, 1.0);
    let uid = sim.test_veh_uid(id);
    let mut min_v = f32::MAX;
    let mut changed = false;
    run(&mut sim, 10.0, |s| {
        let (l, _, v, alive) = s.test_veh(id);
        if alive && l == w_in && !s.test_in_transit(id) {
            min_v = min_v.min(v);
        }
        changed |= s.test_lanes_of(w_in).iter().any(|&(u, k)| u == uid && k == 1);
    });
    assert!(changed, "the driver moved around the standing car");
    assert!(min_v > 9.5, "the driver braked to {min_v} m/s before changing lanes");
}
