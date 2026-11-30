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
