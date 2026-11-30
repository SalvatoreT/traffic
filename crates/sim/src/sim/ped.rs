//! Pedestrians (decision D4): sidewalk walking, crossings at nodes and marked mid-block crossings, driver yielding, signal
//! phases, and the vehicle-pedestrian safety surrogates (D5).
//!
//! Pedestrians do not interact with vehicles along a link; they meet them only at crosswalks. Each node has one crosswalk per
//! leg (street direction incident to the node) and each marked mid-block crossing is one crosswalk shared by both directions
//! of its street. A pedestrian's route is a shortest-walking-distance path over sidewalk waypoints, turned into a list of
//! walk and cross steps at spawn.

use super::*;
use crate::topo::bearing_heading;
use std::cmp::Reverse;
use std::collections::{BTreeMap, BinaryHeap};
use std::sync::Arc;

pub(super) type WalkRoutes = BTreeMap<(u32, u32), Option<Vec<Step>>>;

pub(super) const NONE_XW: u32 = u32::MAX;

/// A crosswalk a vehicle is on: its front has reached the crosswalk and its tail has not yet cleared the far edge.
#[derive(Clone, Copy)]
pub(super) struct XwOn {
    pub xw: u32,
    /// Distance (m) the front still travels until the tail clears the far edge.
    pub left: f32,
    /// Speed of the vehicle when its front reached the crosswalk, and when that was.
    pub v: f32,
    pub t_front: f64,
    /// Offset (m) of the center of the vehicle's lane from the crosswalk's reference curb (`Simulation::xw_lane_y`).
    pub y: f32,
    /// The crosswalk is where the vehicle stopped or slowed for a pedestrian.
    pub held: bool,
}

pub(super) const XW_OFF: XwOn = XwOn { xw: NONE_XW, left: 0.0, v: 0.0, t_front: 0.0, y: 0.0, held: false };

/// A car whose tail has cleared a crosswalk, for the post-encroachment time of pedestrians stepping off after it.
#[derive(Clone, Copy)]
struct CarPass {
    y: f32,
    t_front: f64,
    t_tail: f64,
    v: f32,
}

/// A pedestrian who stepped off a crosswalk at `t`, walking at `v`, from the reference curb or the other one.
#[derive(Clone, Copy)]
struct PedPass {
    t: f64,
    v: f32,
    from_ref: bool,
}

/// Post-encroachment time of a car and a pedestrian at the conflict point, where the pedestrian's path crosses the center of the car's lane
/// ([Hayward1972], [Mahmud2017]). The pedestrian steps off at `t_step` at `v` m/s and passes the point `d` m from its curb. The car's front
/// reaches the crosswalk at `t_front` and its tail clears it at `t_tail`. Car first: from the tail clearing to the pedestrian reaching the
/// point; pedestrian first: from the pedestrian passing the point to the car's front arriving. Passages that overlap give 0.
fn ped_pet(t_front: f64, t_tail: f64, t_step: f64, v: f32, d: f32) -> f32 {
    let at = t_step + (d / v) as f64;
    (at - t_tail).max(t_front - at).max(0.0) as f32
}

/// Walking speed (m/s) from the normal fit in `params::PED_V_MEAN` ([Fitzpatrick2006]); the clip bounds are ASSUMPTION.
pub(super) fn sample_speed(rng: &mut Rng) -> f32 {
    (PED_V_MEAN + PED_V_SD * rng.normal()).clamp(PED_V_MIN, PED_V_MAX) as f32
}

/// Lognormal multiplier on the 3 s start-up margin of the critical gap ([Fitzpatrick2006] Table 11); the spread is ASSUMPTION.
pub(super) fn sample_gap(rng: &mut Rng) -> f32 {
    libm::exp(PED_GAP_SIGMA * rng.normal()) as f32
}

pub(super) struct Xw {
    pub node: u32,
    /// Index of the crossed leg among the node's legs (0 for a mid-block crossing).
    pub leg: u32,
    pub width: f32,
    pub marked: bool,
    pub p_yield: f32,
    /// Links whose vehicles approach this crosswalk, and (nodes only) links whose vehicles leave over it.
    pub in_links: Vec<u32>,
    pub out_links: Vec<u32>,
    pub crossing: u32,
    completed_crossings: u64,
    walk_phase: Option<usize>,
    pub waiting: u32,
    /// Vehicles on the crosswalk (`XwOn`): nobody steps off while one is.
    pub on: u32,
    /// Recent car passes and pedestrian crossings that a later passage may still meet within `PET_ENCOUNTER_S`.
    cars: Vec<CarPass>,
    peds: Vec<PedPass>,
}

impl Xw {
    /// Does the driver of vehicle `uid`, `d` m from the stop line at speed `v`, yield to the waiting pedestrian? The yield draw
    /// is a fixed function of (driver, crosswalk) with probability `p_yield`; a driver who can no longer stop comfortably
    /// cannot yield and one who is too far away has not yet reacted.
    pub fn yields(&self, id: u32, uid: u32, v: f32, d: f32) -> bool {
        if self.waiting == 0 {
            return false;
        }
        let u = hash32(uid, id) as f32 / u32::MAX as f32;
        u < self.p_yield && d <= v * v / (2.0 * PED_B_COMF) + PED_MIN_DECIDE_M && d >= v * v / (2.0 * PED_EMERGENCY_B) - 0.5
    }
}

#[derive(Clone, Copy)]
pub(super) enum Step {
    Walk { link: u32, from: f32, to: f32 },
    Cross { xw: u32, a_link: u32, a_pos: f32, b_link: u32, b_pos: f32 },
}

const ST_WALK: u8 = 0;
const ST_WAIT: u8 = 1;
const ST_CROSS: u8 = 2;

pub(super) struct Ped {
    alive: bool,
    v: f32,
    gap_f: f32,
    steps: Vec<Step>,
    si: usize,
    pos: f32,
    state: u8,
    prog: f32,
    t_depart: f64,
    wait_t: f32,
    /// Placed by initial loading: its trip began before time zero, so trip time is partial and excluded from the means.
    partial: bool,
    /// Waiting at the crosswalk where initial loading placed it: that wait is partial and not scored.
    skip_delay: bool,
}

#[derive(Clone, Copy)]
enum Kind {
    Along,
    Mid(u32),
    Node(u32),
}

#[derive(Clone, Copy)]
struct Edge {
    to: u32,
    cost: f32,
    kind: Kind,
}

struct NodeEdge {
    xws: Vec<u32>,
}

struct Leg {
    links: Vec<u32>,
}

#[derive(Default)]
pub(super) struct PedWorld {
    pub xws: Vec<Xw>,
    /// Per link: marked mid-block crossings as (position along the link, crosswalk).
    pub mid: Vec<Vec<(f32, u32)>>,
    /// Per link: the node crosswalk its vehicles approach (in-link) / drive over when leaving a node (out-link).
    pub link_xw_in: Vec<u32>,
    pub link_xw_out: Vec<u32>,
    leg_in: Vec<u32>,
    leg_out: Vec<u32>,
    legs: Vec<Vec<Leg>>,
    // sidewalk graph
    state_link: Vec<u32>,
    state_pos: Vec<f32>,
    adj: Vec<Vec<Edge>>,
    node_edges: Vec<NodeEdge>,
    node_states: Vec<Vec<u32>>,
    // Walking distances depend only on the sidewalk graph. Keep paths for the configured demand,
    // and discard the graph-sized distance table after routing the origins for one destination.
    origins_by_dest: BTreeMap<u32, Vec<u32>>,
    routes: WalkRoutes,
    /// Routes of the baseline probe, shared by every run of its study and settings.
    shared_routes: Arc<WalkRoutes>,
    peds: Vec<Ped>,
    free: Vec<u32>,
    alive: usize,
    completed: u64,
    timed: u64,
    trip_time_sum: f64,
    cross_delay_sum: f64,
    crossings_done: u64,
    pub unroutable: u64,
}

/// Number of planned crosswalk traversals at a station per OD pair, or None when the sidewalk route is unavailable.
pub fn planned_pedestrian_crossings(net: &Network, station: Option<u32>, pairs: &[[u32; 2]]) -> Result<Vec<Option<u32>>, String> {
    let valid_node = |id: u32| (id as usize) < net.nodes.len();
    if station.is_some_and(|n| !valid_node(n)) || pairs.iter().flatten().any(|&n| !valid_node(n)) {
        return Err("pedestrian route query has an unknown node".into());
    }
    let world = PedWorld::build(net, &Topo::new(net));
    let mut results = vec![None; pairs.len()];
    // Reuse the production router's destination table for every origin bound for it.
    let mut order: Vec<usize> = (0..pairs.len()).collect();
    order.sort_unstable_by_key(|&i| pairs[i][1]);
    for group in order.chunk_by(|&a, &b| pairs[a][1] == pairs[b][1]) {
        let dist = world.distances_to(pairs[group[0]][1]);
        for &i in group {
            if let Some(steps) = world.walk(pairs[i][0], &dist) {
                let count = steps.iter().filter(|s| matches!(s, Step::Cross { xw, .. } if Some(world.xws[*xw as usize].node) == station)).count();
                results[i] = Some(count as u32);
            }
        }
    }
    Ok(results)
}

impl Simulation {
    /// Crosswalk traversals completed at this intersection since the simulation's measurement clock started.
    pub fn pedestrian_crossings_at(&self, node: u32) -> u64 {
        self.world.xws.iter().filter(|x| x.node == node).map(|x| x.completed_crossings).sum()
    }
}

impl PedWorld {
    pub fn n_alive(&self) -> usize {
        self.alive
    }

    /// Zero the results (time zero after initial loading); pedestrians still walking keep their state.
    pub fn reset_stats(&mut self) {
        self.completed = 0;
        self.timed = 0;
        self.trip_time_sum = 0.0;
        self.cross_delay_sum = 0.0;
        self.crossings_done = 0;
        self.unroutable = 0;
        for xw in &mut self.xws {
            xw.completed_crossings = 0;
        }
    }

    pub fn mode_metrics(&self) -> PedMode {
        PedMode {
            in_network: self.alive as u64,
            completed_trips: self.completed,
            mean_trip_time: if self.timed > 0 { self.trip_time_sum / self.timed as f64 } else { 0.0 },
            mean_crossing_delay: if self.crossings_done > 0 { self.cross_delay_sum / self.crossings_done as f64 } else { 0.0 },
        }
    }

    pub fn build(net: &Network, topo: &Topo) -> PedWorld {
        let (nn, nl) = (topo.n_nodes, topo.n_links);
        let mut xbase = vec![0u32; nn];
        let mut w = PedWorld { mid: vec![Vec::new(); nl], link_xw_in: vec![NONE_XW; nl], link_xw_out: vec![NONE_XW; nl], leg_in: vec![0; nl], leg_out: vec![0; nl], ..Default::default() };

        // ---- legs of every node and their crosswalks
        for n in 0..nn {
            let mut inc: Vec<(f64, u32)> = Vec::new();
            for &l in topo.ins[n].iter().chain(topo.outs[n].iter()) {
                // Direction the street leaves the node (`Network::leg_bearing`), so a merged staggered junction's side streets sit on their own axis.
                let leaving = net.leg_bearing(l, topo.link_to[l as usize] as usize != n);
                inc.push((bearing_heading(leaving).rem_euclid(std::f64::consts::TAU), l));
            }
            inc.sort_by(|a, b| a.partial_cmp(b).unwrap());
            let mut legs: Vec<Leg> = Vec::new();
            if !inc.is_empty() {
                // Start after the largest angular gap so that a leg is never split across the wrap-around.
                let m = inc.len();
                let mut start = 0;
                let mut best = -1.0;
                for i in 0..m {
                    let gap = (inc[(i + 1) % m].0 - inc[i].0).rem_euclid(std::f64::consts::TAU);
                    let gap = if m == 1 { std::f64::consts::TAU } else { gap };
                    if gap > best {
                        best = gap;
                        start = (i + 1) % m;
                    }
                }
                let mut prev = f64::NAN;
                for i in 0..m {
                    let (a, l) = inc[(start + i) % m];
                    let new_leg = prev.is_nan() || (a - prev).rem_euclid(std::f64::consts::TAU) > LEG_GAP_RAD;
                    if new_leg {
                        legs.push(Leg { links: Vec::new() });
                    }
                    legs.last_mut().unwrap().links.push(l);
                    prev = a;
                }
            }
            let base = w.xws.len() as u32;
            xbase[n] = base;
            for (k, leg) in legs.iter().enumerate() {
                let lanes: u32 = leg.links.iter().map(|&l| net.links[l as usize].lanes.max(1)).sum();
                let (mut ins, mut outs) = (Vec::new(), Vec::new());
                for &l in &leg.links {
                    if topo.link_to[l as usize] as usize == n {
                        ins.push(l);
                        w.leg_in[l as usize] = k as u32;
                        w.link_xw_in[l as usize] = base + k as u32;
                    } else {
                        outs.push(l);
                        w.leg_out[l as usize] = k as u32;
                        w.link_xw_out[l as usize] = base + k as u32;
                    }
                }
                let marked = net.nodes[n].marked_crossing;
                w.xws.push(Xw {
                    node: n as u32,
                    leg: k as u32,
                    width: lanes as f32 * PED_LANE_W,
                    marked,
                    p_yield: 0.0,
                    in_links: ins,
                    out_links: outs,
                    crossing: 0,
                    completed_crossings: 0,
                    walk_phase: None,
                    waiting: 0,
                    on: 0,
                    cars: Vec::new(),
                    peds: Vec::new(),
                });
            }
            w.legs.push(legs);
        }

        // ---- mid-block crossings: one crosswalk per street, listed from the lower link id
        let mut wps: Vec<Vec<f32>> = (0..nl).map(|l| if net.links[l].has_sidewalk() { vec![0.0, topo.length[l]] } else { Vec::new() }).collect();
        let mut mids: Vec<(u32, f32)> = Vec::new();
        for l in 0..nl {
            let lk = &net.links[l];
            let Some(r) = lk.reverse else { continue };
            if !lk.has_sidewalk() || !net.links[r as usize].has_sidewalk() {
                continue;
            }
            for &p in &lk.crossings {
                let (len, lr) = (topo.length[l], topo.length[r as usize]);
                let p = (p as f32).clamp(MID_EDGE_M, (len - MID_EDGE_M).max(MID_EDGE_M));
                if (l as u32) < r {
                    mids.push((l as u32, p));
                } else {
                    mids.push((r, (lr - p * lr / len).clamp(0.0, lr)));
                }
            }
        }
        mids.sort_by(|a, b| a.partial_cmp(b).unwrap());
        mids.dedup_by(|a, b| a.0 == b.0 && (a.1 - b.1).abs() < 2.0);
        let mut mid_pairs: Vec<(u32, f32, u32, f32, u32)> = Vec::new(); // (link a, pos a, link b, pos b, xw)
        for &(l, p) in &mids {
            let r = net.links[l as usize].reverse.unwrap();
            let (len, lr) = (topo.length[l as usize], topo.length[r as usize]);
            let pr = (lr - p * lr / len).clamp(0.0, lr);
            let id = w.xws.len() as u32;
            w.xws.push(Xw {
                node: NONE_XW,
                leg: 0,
                width: (net.links[l as usize].lanes.max(1) + net.links[r as usize].lanes.max(1)) as f32 * PED_LANE_W,
                marked: true,
                p_yield: 0.0,
                in_links: vec![l, r],
                out_links: Vec::new(),
                crossing: 0,
                completed_crossings: 0,
                walk_phase: None,
                waiting: 0,
                on: 0,
                cars: Vec::new(),
                peds: Vec::new(),
            });
            w.mid[l as usize].push((p, id));
            w.mid[r as usize].push((pr, id));
            let (a, b) = (&mut wps[l as usize], pr);
            a.push(p);
            wps[r as usize].push(b);
            mid_pairs.push((l, p, r, pr, id));
        }
        for v in wps.iter_mut() {
            v.sort_by(|a, b| a.partial_cmp(b).unwrap());
        }
        for m in w.mid.iter_mut() {
            m.sort_by(|a, b| a.partial_cmp(b).unwrap());
        }

        // ---- sidewalk graph
        let mut sbase = vec![0u32; nl];
        for l in 0..nl {
            sbase[l] = w.state_link.len() as u32;
            for &p in &wps[l] {
                w.state_link.push(l as u32);
                w.state_pos.push(p);
            }
        }
        let ns = w.state_link.len();
        w.adj = vec![Vec::new(); ns];
        let find = |l: usize, p: f32| -> u32 {
            let k = wps[l].iter().position(|&x| (x - p).abs() < 1e-3).unwrap_or(0);
            sbase[l] + k as u32
        };
        for l in 0..nl {
            for k in 1..wps[l].len() {
                let (a, b) = (sbase[l] + k as u32 - 1, sbase[l] + k as u32);
                let c = wps[l][k] - wps[l][k - 1];
                w.adj[a as usize].push(Edge { to: b, cost: c, kind: Kind::Along });
                w.adj[b as usize].push(Edge { to: a, cost: c, kind: Kind::Along });
            }
        }
        for &(la, pa, lb, pb, id) in &mid_pairs {
            let (a, b) = (find(la as usize, pa), find(lb as usize, pb));
            let c = (w.xws[id as usize].width - PED_MIDBLOCK_BONUS_M).max(0.1);
            w.adj[a as usize].push(Edge { to: b, cost: c, kind: Kind::Mid(id) });
            w.adj[b as usize].push(Edge { to: a, cost: c, kind: Kind::Mid(id) });
        }
        w.node_states = vec![Vec::new(); nn];
        for n in 0..nn {
            let legs = &w.legs[n];
            let m = legs.len();
            // (state at this node, corner)
            let mut ends: Vec<(u32, u32, u32)> = Vec::new(); // (state, corner, leg)
            for (k, leg) in legs.iter().enumerate() {
                for &l in &leg.links {
                    if !net.links[l as usize].has_sidewalk() {
                        continue;
                    }
                    let inn = topo.link_to[l as usize] as usize == n;
                    let st = if inn { sbase[l as usize] + wps[l as usize].len() as u32 - 1 } else { sbase[l as usize] };
                    let corner = if inn { k } else { (k + m - 1) % m };
                    ends.push((st, corner as u32, k as u32));
                }
            }
            w.node_states[n] = ends.iter().map(|e| e.0).collect();
            let crossable = |k: usize| legs[k].links.iter().any(|&l| net.links[l as usize].class != RoadClass::Motorway);
            for &(sa, ca, _) in &ends {
                for &(sb, cb, _) in &ends {
                    if sa == sb || w.state_link[sa as usize] == w.state_link[sb as usize] {
                        continue;
                    }
                    let (ca, cb) = (ca as usize, cb as usize);
                    let d = (cb + m - ca) % m;
                    let ccw: Vec<usize> = (1..=d).map(|i| (ca + i) % m).collect();
                    let cw: Vec<usize> = (0..m - d).map(|i| (ca + m - i) % m).collect();
                    let ok = |v: &Vec<usize>| v.iter().all(|&k| crossable(k));
                    let pick = if ccw.len() <= cw.len() {
                        if ok(&ccw) { Some(ccw) } else if ok(&cw) { Some(cw) } else { None }
                    } else if ok(&cw) {
                        Some(cw)
                    } else if ok(&ccw) {
                        Some(ccw)
                    } else {
                        None
                    };
                    let Some(legs_crossed) = pick else { continue };
                    // A node with two legs is a point along one street (a way split or a bend), not an intersection, so it has no
                    // unmarked crosswalk ([CVC275]: sidewalk lines prolonged "at intersections"); pedestrians cross there only if it is marked.
                    if m == 2 && !legs_crossed.is_empty() && !net.nodes[n].marked_crossing {
                        continue;
                    }
                    let xws: Vec<u32> = legs_crossed.iter().map(|&k| xbase[n] + k as u32).collect();
                    let cost: f32 = xws.iter().map(|&x| w.xws[x as usize].width).sum::<f32>() + PED_CORNER_M;
                    let ei = w.node_edges.len() as u32;
                    w.node_edges.push(NodeEdge { xws });
                    w.adj[sa as usize].push(Edge { to: sb, cost, kind: Kind::Node(ei) });
                }
            }
        }
        w
    }

    /// Distance table (m) to the destination node over sidewalk states.
    fn distances_to(&self, dest: u32) -> Vec<f32> {
        let mut dist = vec![f32::INFINITY; self.adj.len()];
        let mut heap: BinaryHeap<Reverse<(u32, u32)>> = BinaryHeap::new();
        for &s in &self.node_states[dest as usize] {
            dist[s as usize] = 0.0;
            heap.push(Reverse((0f32.to_bits(), s)));
        }
        while let Some(Reverse((bits, s))) = heap.pop() {
            let d = f32::from_bits(bits);
            if d > dist[s as usize] {
                continue;
            }
            // Edges are symmetric in cost; reverse search uses the same adjacency.
            for e in &self.adj[s as usize] {
                let nd = d + e.cost;
                if nd < dist[e.to as usize] {
                    dist[e.to as usize] = nd;
                    heap.push(Reverse((nd.to_bits(), e.to)));
                }
            }
        }
        dist
    }

    pub(super) fn take_walk_routes(&mut self) -> WalkRoutes {
        std::mem::take(&mut self.routes)
    }

    /// A route depends only on the sidewalk graph, which interventions leave alone, so the probe's routes serve every run.
    pub(super) fn share_walk_routes(&mut self, routes: Arc<WalkRoutes>) {
        self.shared_routes = routes;
    }

    pub(super) fn register_flow(&mut self, origin: u32, dest: u32) {
        self.origins_by_dest.entry(dest).or_default().push(origin);
    }

    fn route(&mut self, origin: u32, dest: u32) -> Option<Vec<Step>> {
        if let Some(steps) = self.shared_routes.get(&(origin, dest)).or_else(|| self.routes.get(&(origin, dest))) {
            return steps.clone();
        }
        let dist = self.distances_to(dest);
        if let Some(mut origins) = self.origins_by_dest.remove(&dest) {
            origins.sort_unstable();
            origins.dedup();
            for o in origins {
                let steps = self.walk(o, &dist);
                self.routes.insert((o, dest), steps);
            }
        }
        // Also allow a caller to request a walk outside the configured demand.
        self.routes.get(&(origin, dest)).cloned().unwrap_or_else(|| self.walk(origin, &dist))
    }

    /// Reconstruct the shortest walk in the original adjacency order, including ties.
    fn walk(&self, origin: u32, dist: &[f32]) -> Option<Vec<Step>> {
        let mut s = *self.node_states[origin as usize].iter().min_by(|&&a, &&b| dist[a as usize].partial_cmp(&dist[b as usize]).unwrap())?;
        if !dist[s as usize].is_finite() {
            return None;
        }
        let mut steps: Vec<Step> = Vec::new();
        let mut guard = 0;
        while dist[s as usize] > 0.0 {
            guard += 1;
            if guard > 20000 {
                return None;
            }
            let mut best: Option<(f32, Edge)> = None;
            for e in &self.adj[s as usize] {
                let c = e.cost + dist[e.to as usize];
                if c.is_finite() && best.map_or(true, |(bc, _)| c < bc - 1e-4) {
                    best = Some((c, *e));
                }
            }
            let (_, e) = best?;
            let (la, pa) = (self.state_link[s as usize], self.state_pos[s as usize]);
            let (lb, pb) = (self.state_link[e.to as usize], self.state_pos[e.to as usize]);
            match e.kind {
                Kind::Along => match steps.last_mut() {
                    Some(Step::Walk { link, to, .. }) if *link == la && (*to - pa).abs() < 1e-3 => *to = pb,
                    _ => steps.push(Step::Walk { link: la, from: pa, to: pb }),
                },
                Kind::Mid(x) => steps.push(Step::Cross { xw: x, a_link: la, a_pos: pa, b_link: lb, b_pos: pb }),
                Kind::Node(ei) => {
                    let ne = &self.node_edges[ei as usize];
                    for &x in &ne.xws {
                        steps.push(Step::Cross { xw: x, a_link: la, a_pos: pa, b_link: lb, b_pos: pb });
                    }
                }
            }
            s = e.to;
        }
        Some(steps)
    }

    pub fn draw(&self, topo: &Topo, out: &mut Vec<f32>) {
        let off = |l: u32| LANE_OFFSET0 + LANE_WIDTH * (topo.nmain[l as usize] as f64 - 1.0) + PED_OFFSET_M;
        for p in self.peds.iter().filter(|p| p.alive) {
            let (xy, h) = match p.steps.get(p.si) {
                Some(Step::Walk { link, from, to }) => {
                    let (pt, h) = topo.link_point(*link as usize, p.pos as f64, off(*link));
                    (pt, if to < from { h + std::f64::consts::PI } else { h })
                }
                Some(Step::Cross { a_link, a_pos, b_link, b_pos, .. }) => {
                    let (pa, _) = topo.link_point(*a_link as usize, *a_pos as f64, off(*a_link));
                    let (pb, _) = topo.link_point(*b_link as usize, *b_pos as f64, off(*b_link));
                    let u = if p.state == ST_CROSS { p.prog as f64 } else { 0.0 };
                    ([pa[0] + (pb[0] - pa[0]) * u, pa[1] + (pb[1] - pa[1]) * u], libm::atan2(pb[1] - pa[1], pb[0] - pa[0]))
                }
                None => continue,
            };
            let spd = if p.state == ST_WAIT { 0.0 } else { p.v };
            out.extend_from_slice(&[xy[0] as f32, xy[1] as f32, h as f32, spd, KIND_PED as f32, 0.0]);
        }
    }
}

/// Time (s) of each step at walking speed `v`: walking distance over `v`; a crossing is its width over `v` plus `INITIAL_PED_WAIT_S`.
fn ped_step_times(world: &PedWorld, steps: &[Step], v: f32) -> Vec<f64> {
    steps
        .iter()
        .map(|s| match *s {
            Step::Walk { from, to, .. } => ((to - from).abs() / v) as f64,
            Step::Cross { xw, .. } => (world.xws[xw as usize].width / v) as f64 + INITIAL_PED_WAIT_S,
        })
        .collect()
}

/// Angular gap (rad) between links that separates two legs of a node. ASSUMPTION: 25 degrees.
const LEG_GAP_RAD: f64 = 0.4363;
/// Keep mid-block crossings this far from the ends of a link (m). ASSUMPTION.
const MID_EDGE_M: f32 = 3.0;

impl Simulation {
    pub(super) fn spawn_ped(&mut self, origin: u32, dest: u32, t_arr: f64, v: f32, gap_f: f32) {
        let Some(steps) = self.world.route(origin, dest) else {
            self.world.unroutable += 1;
            return;
        };
        let id = match self.world.free.pop() {
            Some(i) => i as usize,
            None => {
                self.world.peds.push(Ped { alive: false, v: 0.0, gap_f: 1.0, steps: Vec::new(), si: 0, pos: 0.0, state: ST_WALK, prog: 0.0, t_depart: 0.0, wait_t: 0.0, partial: false, skip_delay: false });
                self.world.peds.len() - 1
            }
        };
        self.world.alive += 1;
        let p = &mut self.world.peds[id];
        *p = Ped { alive: true, v, gap_f, steps, si: 0, pos: 0.0, state: ST_WALK, prog: 0.0, t_depart: t_arr, wait_t: 0.0, partial: false, skip_delay: false };
        self.ped_begin_step(id);
    }

    /// Place the pedestrians of the flow `origin` to `dest` that are already walking at time zero: Poisson with mean rate x expected walking
    /// time at the mean speed (with the expected wait at each crosswalk), each at a position drawn uniformly by time along its own walk,
    /// on a sidewalk or waiting at the crosswalk of a crossing step. Returns how many were placed.
    pub(super) fn prepop_peds(&mut self, rng: &mut Rng, origin: u32, dest: u32, rate: f64) -> u64 {
        let Some(steps) = self.world.route(origin, dest) else { return 0 };
        let mean: f64 = ped_step_times(&self.world, &steps, PED_V_MEAN as f32).iter().sum();
        let n = rng.poisson(rate * mean);
        for _ in 0..n {
            let (v, gap_f) = (sample_speed(rng), sample_gap(rng));
            let times = ped_step_times(&self.world, &steps, v);
            let total: f64 = times.iter().sum();
            if total <= 0.0 {
                continue;
            }
            let mut r = rng.f64() * total;
            let mut si = steps.len() - 1;
            for (i, t) in times.iter().enumerate() {
                if r < *t {
                    si = i;
                    break;
                }
                r -= t;
            }
            // A pedestrian still takes a uid, so vehicle uids do not shift.
            self.uid_init += 1;
            let (state, pos) = match steps[si] {
                Step::Walk { from, to, .. } => (ST_WALK, from + (to - from) * (r / times[si].max(1e-9)).min(1.0) as f32),
                Step::Cross { xw, .. } => {
                    self.world.xws[xw as usize].waiting += 1;
                    (ST_WAIT, 0.0)
                }
            };
            let id = match self.world.free.pop() {
                Some(i) => i as usize,
                None => {
                    self.world.peds.push(Ped { alive: false, v: 0.0, gap_f: 1.0, steps: Vec::new(), si: 0, pos: 0.0, state: ST_WALK, prog: 0.0, t_depart: 0.0, wait_t: 0.0, partial: false, skip_delay: false });
                    self.world.peds.len() - 1
                }
            };
            self.world.alive += 1;
            self.world.peds[id] = Ped { alive: true, v, gap_f, steps: steps.clone(), si, pos, state, prog: 0.0, t_depart: self.t, wait_t: 0.0, partial: true, skip_delay: state == ST_WAIT };
        }
        n as u64
    }

    /// Set up the pedestrian's current step, or finish its trip.
    fn ped_begin_step(&mut self, id: usize) {
        let t = self.t;
        let p = &mut self.world.peds[id];
        match p.steps.get(p.si).copied() {
            None => {
                self.world.completed += 1;
                if !p.partial {
                    self.world.timed += 1;
                    self.world.trip_time_sum += t - p.t_depart;
                }
                p.alive = false;
                p.steps.clear();
                self.world.free.push(id as u32);
                self.world.alive -= 1;
            }
            Some(Step::Walk { from, .. }) => {
                p.state = ST_WALK;
                p.pos = from;
            }
            Some(Step::Cross { xw, .. }) => {
                p.state = ST_WAIT;
                p.wait_t = 0.0;
                p.prog = 0.0;
                self.world.xws[xw as usize].waiting += 1;
            }
        }
    }

    pub(super) fn update_peds(&mut self) {
        if !self.ped_on {
            return;
        }
        let dt = DT as f32;
        for id in 0..self.world.peds.len() {
            if !self.world.peds[id].alive {
                continue;
            }
            match self.world.peds[id].state {
                ST_WALK => {
                    let p = &mut self.world.peds[id];
                    let Step::Walk { from, to, .. } = p.steps[p.si] else { continue };
                    let dir = if to >= from { 1.0 } else { -1.0 };
                    p.pos += dir * p.v * dt;
                    if (p.pos - to) * dir >= 0.0 {
                        p.pos = to;
                        p.si += 1;
                        self.ped_begin_step(id);
                    }
                }
                ST_WAIT => {
                    self.world.peds[id].wait_t += dt;
                    self.ped_try_start(id);
                }
                _ => {
                    let p = &mut self.world.peds[id];
                    let Step::Cross { xw, .. } = p.steps[p.si] else { continue };
                    let width = self.world.xws[xw as usize].width;
                    p.prog += p.v * dt / width;
                    if p.prog >= 1.0 {
                        p.prog = 1.0;
                        p.si += 1;
                        let x = &mut self.world.xws[xw as usize];
                        x.crossing -= 1;
                        x.completed_crossings += 1;
                        self.ped_begin_step(id);
                    }
                }
            }
        }
    }

    pub(super) fn set_yield_probabilities(&mut self) {
        let (pm, pu) = (self.cfg.ped_yield_marked.unwrap_or(PED_YIELD_MARKED) as f32, self.cfg.ped_yield_unmarked.unwrap_or(PED_YIELD_UNMARKED) as f32);
        for x in self.world.xws.iter_mut() {
            x.p_yield = if x.marked { pm } else { pu };
        }
    }

    /// Check the first vehicle in each lane that has yet to reach this crosswalk.
    fn approach_gap_ok(&self, l: u32, xw: u32, t_crit: f32) -> bool {
        let lu = l as usize;
        let (target, limit, at_node) = match self.world.mid[lu].iter().find(|m| m.1 == xw) {
            Some(&(xp, _)) => {
                let target = xp - XW_STOP_M;
                (target, target + XW_STOP_M - 0.3, false)
            }
            None => (self.topo.stop_pos[lu], self.topo.stop_pos[lu] + 0.01, true),
        };
        for k in 0..self.topo.nlanes(lu) + self.bike_on as usize {
            for &v in &self.lanes[self.topo.qidx(lu, k)] {
                let veh = &self.vehs[v as usize];
                if veh.pos <= limit {
                    let d = target - veh.pos;
                    if !self.world.xws[xw as usize].yields(xw, veh.uid, veh.v, d)
                        && veh.v >= PED_STANDING_V
                        && d / veh.v < t_crit
                        && !(at_node && self.stops_first(lu, veh, d))
                    {
                        return false;
                    }
                    break;
                }
            }
        }
        true
    }

    /// Will vehicle `veh`, `d` m before the stop line of link `l`, stop there first? It will when the approach must stop, the vehicle has
    /// neither completed its stop nor been released, and it can still stop at the line. A pedestrian does not wait for such a vehicle
    /// (ASSUMPTION: drivers obey the stop sign and pedestrians expect them to; no source on pedestrian gap acceptance at stop signs was read).
    fn stops_first(&self, l: usize, veh: &Veh, d: f32) -> bool {
        self.eff.must_stop[l] && !veh.go && veh.stop_t < STOP_DWELL && veh.v * veh.v / (2.0 * PED_EMERGENCY_B) <= d.max(0.0) + 0.5
    }

    fn ped_try_start(&mut self, id: usize) {
        let (xw, v, gap_f, a, b) = {
            let p = &self.world.peds[id];
            let Step::Cross { xw, a_link, b_link, .. } = p.steps[p.si] else { return };
            (xw, p.v, p.gap_f, a_link, b_link)
        };
        let node = self.world.xws[xw as usize].node;
        let ok = if self.world.xws[xw as usize].on > 0 {
            false
        } else if let Some(ph) = self.world.xws[xw as usize].walk_phase {
            // At a signal: cross with the phase of the parallel street, in its walk interval, when no vehicle is in the crosswalk or bound over it.
            self.ped_walk_interval(node, xw, ph) && !self.transit_over_xw(node, xw)
        } else {
            let width = self.world.xws[xw as usize].width;
            let t_crit = width / v + PED_GAP_MARGIN_S * gap_f;
            self.ped_gap_ok(xw, t_crit)
        };
        if !ok {
            return;
        }
        let t = self.t;
        let wait = {
            let p = &mut self.world.peds[id];
            p.state = ST_CROSS;
            p.prog = 0.0;
            p.wait_t
        };
        let skip = std::mem::replace(&mut self.world.peds[id].skip_delay, false);
        if !skip {
            self.world.cross_delay_sum += wait as f64;
            self.world.crossings_done += 1;
        }
        let from_ref = self.xw_from_ref(xw, a, b);
        let x = &mut self.world.xws[xw as usize];
        x.waiting -= 1;
        x.crossing += 1;
        // Cars that have cleared the crosswalk: each met where this walk crosses its lane. None is on the crosswalk now (`Xw::on`).
        x.cars.retain(|c| t - c.t_tail < PET_ENCOUNTER_S as f64);
        for c in &x.cars {
            let d = if from_ref { c.y } else { x.width - c.y };
            self.vuln.ped_encounter(ped_pet(c.t_front, c.t_tail, t, v, d), c.v);
        }
        let width = x.width;
        x.peds.retain(|p| t < p.t + (width / p.v + PET_ENCOUNTER_S) as f64);
        x.peds.push(PedPass { t, v, from_ref });
    }

    /// Does a pedestrian crossing `xw` from the sidewalk of link `a` to that of link `b` start at the crosswalk's reference curb (`xw_lane_y`)?
    fn xw_from_ref(&self, xw: u32, a: u32, b: u32) -> bool {
        let x = &self.world.xws[xw as usize];
        if x.node == NONE_XW {
            return a == x.in_links[0];
        }
        let n = x.node as usize;
        let m = self.world.legs[n].len();
        // The corner of a sidewalk at the node, as in `PedWorld::build`: corner k lies counter-clockwise of leg k.
        let corner = |l: u32| {
            if self.topo.link_to[l as usize] as usize == n {
                self.world.leg_in[l as usize] as usize
            } else {
                (self.world.leg_out[l as usize] as usize + m - 1) % m
            }
        };
        let (ca, cb) = (corner(a), corner(b));
        // Walking counter-clockwise from corner ca to cb crosses legs ca + 1 ..= cb, each from its clockwise side; the other way round, the rest.
        let d = (cb + m - ca) % m;
        (1..=d).any(|i| (ca + i) % m == x.leg as usize)
    }

    /// Offset (m) of the center of lane `lane` of link `l` from the reference curb of crosswalk `xw`. The crossing is laid out lane by lane at
    /// `PED_LANE_W`, as its width is. At a node the reference curb is the one clockwise of the leg: traffic keeps right, so the lanes leaving the
    /// node come first, curb lane first, and then the lanes arriving, innermost first. At a mid-block crossing it is the curb on the right of its
    /// first link. ASSUMPTION: the lanes are straight across the crosswalk, and a left-turn pocket is the innermost lane.
    pub(super) fn xw_lane_y(&self, xw: u32, l: u32, lane: usize) -> f32 {
        let x = &self.world.xws[xw as usize];
        let (first, second): (&[u32], &[u32]) = if x.node == NONE_XW { (&x.in_links[..1], &x.in_links[1..]) } else { (&x.out_links, &x.in_links) };
        let n_of = |k: u32| self.net.links[k as usize].lanes.max(1) as usize;
        let inner = |k: u32| (if lane >= self.topo.nmain[k as usize] { 0 } else { lane }).min(n_of(k) - 1);
        let mut base = 0;
        for &k in first {
            if k == l {
                return (base + n_of(k) - 1 - inner(k)) as f32 * PED_LANE_W + 0.5 * PED_LANE_W;
            }
            base += n_of(k);
        }
        for &k in second {
            if k == l {
                return (base + inner(k)) as f32 * PED_LANE_W + 0.5 * PED_LANE_W;
            }
            base += n_of(k);
        }
        0.5 * PED_LANE_W
    }

    pub(super) fn cache_ped_phases(&mut self) {
        // Adaptive splits change phase durations, while approach membership changes only on a scenario rebuild.
        for i in 0..self.world.xws.len() {
            let node = self.world.xws[i].node;
            self.world.xws[i].walk_phase = if node != NONE_XW && self.eff.ctrl[node as usize] == Control::Signal {
                self.ped_phase(node, i as u32)
            } else {
                None
            };
        }
    }

    /// Phase of the signal at `node` in which pedestrians use crosswalk `xw`: the vehicular phase running parallel and adjacent
    /// to it [FHWA-STM2008] (section 4.2), which is a phase of a neighboring leg that gives no green to the crossed leg.
    /// None when every neighboring phase also serves the crossed leg; pedestrians then wait for a gap.
    fn ped_phase(&self, node: u32, xw: u32) -> Option<usize> {
        let plan = self.eff.sig[node as usize].as_ref()?;
        if plan.always_green {
            return None;
        }
        let n = node as usize;
        let x = &self.world.xws[xw as usize];
        let phase_of = |l: u32| plan.links.iter().position(|ls| ls.contains(&l));
        // Every phase that gives the crossed leg green (a lead-lag approach has two).
        let own: Vec<usize> = (0..plan.links.len()).filter(|&ph| x.in_links.iter().any(|l| plan.links[ph].contains(l))).collect();
        let legs = &self.world.legs[n];
        let m = legs.len();
        if m < 2 {
            return None;
        }
        let k = x.leg as usize;
        // Legs are in counter-clockwise order. Traffic keeps right, so the approach that runs beside this crosswalk arrives on the next leg
        // clockwise; where the two neighboring approaches have phases of their own (split phasing, a protected left) that one is tried first.
        for adj in [(k + m - 1) % m, (k + 1) % m] {
            for &l in &legs[adj].links {
                if self.topo.link_to[l as usize] as usize != n {
                    continue;
                }
                if let Some(ph) = phase_of(l) {
                    if !own.contains(&ph) {
                        return Some(ph);
                    }
                }
            }
        }
        None
    }

    /// The walk interval of phase `ph` for crosswalk `xw`: the phase is green and either enough green is left to clear the
    /// crossing at `PED_CLEAR_V` or the green began less than `PED_WALK_MIN_S` ago. Once the clearance interval has begun
    /// pedestrians do not enter [FHWA-STM2008] (section 5.3.3).
    fn ped_walk_interval(&self, node: u32, xw: u32, ph: usize) -> bool {
        let Some(plan) = self.eff.sig[node as usize].as_ref() else { return true };
        let tc = (self.t - plan.t0).rem_euclid(plan.cycle as f64) as f32;
        let (start, g) = plan.phases[ph];
        let rel = (tc - start).rem_euclid(plan.cycle);
        if rel >= g {
            return false;
        }
        rel < PED_WALK_MIN_S || g - rel >= self.world.xws[xw as usize].width / PED_CLEAR_V
    }

    /// A vehicle crossing the node is bound over this crosswalk: it leaves the node over it. One that entered the node over it is on it until
    /// its tail clears it (`Xw::on`).
    fn transit_over_xw(&self, node: u32, xw: u32) -> bool {
        let x = &self.world.xws[xw as usize];
        self.transit[node as usize].iter().any(|t| x.out_links.contains(&self.topo.mvs[t.mv as usize].b))
    }

    /// Can the pedestrian step off? Nobody is on the crosswalk, yielding drivers will stop, and the others must be at least `t_crit` s away.
    fn ped_gap_ok(&self, xw: u32, t_crit: f32) -> bool {
        let x = &self.world.xws[xw as usize];
        if x.on > 0 || x.in_links.iter().any(|&l| !self.approach_gap_ok(l, xw, t_crit)) {
            return false;
        }
        if x.node != NONE_XW {
            let node = x.node as usize;
            if self.transit_over_xw(x.node, xw) {
                return false;
            }
            // Turning vehicles about to leave over this crosswalk.
            for &e in &self.topo.ins[node] {
                if x.in_links.contains(&e) {
                    continue;
                }
                for k in 0..self.topo.nlanes(e as usize) + self.bike_on as usize {
                    if let Some(&f) = self.lanes[self.topo.qidx(e as usize, k)].front() {
                        let fv = &self.vehs[f as usize];
                        if fv.next().map_or(false, |b| x.out_links.contains(&b)) && fv.v >= PED_STANDING_V {
                            let d = (self.topo.stop_pos[e as usize] - fv.pos).max(0.0);
                            if d / fv.v < t_crit && !self.stops_first(e as usize, fv, d) {
                                return false;
                            }
                        }
                    }
                }
            }
        }
        true
    }

    /// Diagnostics: pedestrians crossing and waiting at the crosswalk at the end of link `l`.
    pub(super) fn ped_debug_xw(&self, l: usize) -> String {
        match self.world.link_xw_in[l] {
            NONE_XW => String::new(),
            xw => {
                let x = &self.world.xws[xw as usize];
                format!("xw {} crossing {} waiting {} vehicle in the way {}", xw, x.crossing, x.waiting, x.node != NONE_XW && self.transit_over_xw(x.node, xw))
            }
        }
    }

    pub(super) fn ped_block_head(&self, vid: u32, l: usize, ctrl: Control) -> bool {
        self.ped_hold_xw(vid, l, ctrl) != NONE_XW
    }

    /// The crosswalk that holds the head vehicle `vid` of link `l` (`ped_block`), or `NONE_XW`.
    pub(super) fn ped_hold_xw(&self, vid: u32, l: usize, ctrl: Control) -> u32 {
        let veh = &self.vehs[vid as usize];
        veh.next().map_or(NONE_XW, |b| self.ped_block_xw(veh, l as u32, b, ctrl))
    }

    /// Must the head vehicle of link `l`, bound for link `b`, hold for a crosswalk? A pedestrian in the crosswalk always stops
    /// it; a waiting pedestrian stops it when the driver yields (not at signals, where pedestrians wait for their phase).
    pub(super) fn ped_block(&self, veh: &Veh, l: u32, b: u32, ctrl: Control) -> bool {
        self.ped_block_xw(veh, l, b, ctrl) != NONE_XW
    }

    fn ped_block_xw(&self, veh: &Veh, l: u32, b: u32, ctrl: Control) -> u32 {
        let d = (self.topo.stop_pos[l as usize] - veh.pos).max(0.0);
        for xw in [self.world.link_xw_in[l as usize], self.world.link_xw_out[b as usize]] {
            if xw == NONE_XW {
                continue;
            }
            let x = &self.world.xws[xw as usize];
            if x.crossing > 0 {
                return xw;
            }
            // A driver who has stood at the line for `YIELD_COURTESY_S` while nobody stepped off stops yielding (bounded wait, ASSUMPTION).
            if ctrl != Control::Signal && veh.wait_t < YIELD_COURTESY_S && x.yields(xw, veh.uid, veh.v, d) {
                return xw;
            }
        }
        NONE_XW
    }

    /// The front of vehicle `vid` reached crosswalk `xw` at `speed` and has since moved `beyond` m: the vehicle is on the crosswalk until its tail
    /// clears the far edge, `XW_DEPTH_M` beyond where the front reached it (ASSUMPTION: the crosswalk's place along the street is not mapped).
    /// `held` when the crosswalk is where a car stopped or slowed for a pedestrian: exposure at its low speed, never a conflict.
    pub(super) fn xw_enter(&mut self, vid: u32, xw: u32, speed: f32, beyond: f32, held: bool) {
        let slots = self.cold[vid as usize].xw_on;
        if slots.iter().all(|s| s.xw != NONE_XW) {
            // On a third crosswalk at once (very short blocks): the one it reached first counts as cleared now.
            self.xw_leave(vid, if slots[0].left <= slots[1].left { 0 } else { 1 });
        }
        let (link, lane, car) = {
            let v = &self.vehs[vid as usize];
            (v.link, v.lane as usize, v.kind != KIND_BIKE)
        };
        if held && car {
            self.vuln.ped_exposure(speed);
        }
        let y = self.xw_lane_y(xw, link, lane);
        let (t, len, c) = (self.t, self.vehs[vid as usize].drv.len, &mut self.cold[vid as usize]);
        let i = if c.xw_on[0].xw == NONE_XW { 0 } else { 1 };
        let left = XW_DEPTH_M + len - beyond;
        c.xw_on[i] = XwOn { xw, left, v: speed, t_front: t, y, held };
        self.world.xws[xw as usize].on += 1;
        if left <= 0.0 {
            self.xw_leave(vid, i);
        }
    }

    /// The front of vehicle `vid` moved `d` m: a tail that clears a crosswalk ends the vehicle's pass of it.
    pub(super) fn xw_advance(&mut self, vid: u32, d: f32) {
        for i in 0..2 {
            let s = &mut self.cold[vid as usize].xw_on[i];
            if s.xw != NONE_XW {
                s.left -= d;
                if s.left <= 0.0 {
                    self.xw_leave(vid, i);
                }
            }
        }
    }

    /// The tail of vehicle `vid` cleared the crosswalk of slot `i`. A car's pass is scored against the pedestrians who stepped off before this
    /// moment, each where its walk crosses the car's lane (`ped_pet`), and kept for those who step off later.
    fn xw_leave(&mut self, vid: u32, i: usize) {
        let t = self.t;
        let s = std::mem::replace(&mut self.cold[vid as usize].xw_on[i], XW_OFF);
        let car = self.vehs[vid as usize].kind != KIND_BIKE;
        let x = &mut self.world.xws[s.xw as usize];
        x.on -= 1;
        if !car {
            return;
        }
        let width = x.width;
        x.peds.retain(|p| t < p.t + (width / p.v + PET_ENCOUNTER_S) as f64);
        if !s.held {
            for p in &x.peds {
                let d = if p.from_ref { s.y } else { width - s.y };
                self.vuln.ped_encounter(ped_pet(s.t_front, t, p.t, p.v, d), s.v);
            }
        }
        x.cars.retain(|c| t - c.t_tail < PET_ENCOUNTER_S as f64);
        x.cars.push(CarPass { y: s.y, t_front: s.t_front, t_tail: t, v: s.v });
    }

    /// Every crosswalk counts the live vehicles on it.
    pub(super) fn check_crosswalk_occupancy(&self) -> Result<(), String> {
        let mut on = vec![0u32; self.world.xws.len()];
        for (_, c) in self.vehs.iter().zip(&self.cold).filter(|(v, _)| v.alive) {
            for s in c.xw_on.iter().filter(|s| s.xw != NONE_XW) {
                on[s.xw as usize] += 1;
            }
        }
        match self.world.xws.iter().zip(&on).position(|(x, &n)| x.on != n) {
            Some(i) => Err(format!("crosswalk {i}: {} vehicles counted on it, {} on it", self.world.xws[i].on, on[i])),
            None => Ok(()),
        }
    }

    /// Vehicle `vid` leaves the simulation: it is off every crosswalk (not a pass).
    pub(super) fn xw_drop(&mut self, vid: u32) {
        for i in 0..2 {
            let s = std::mem::replace(&mut self.cold[vid as usize].xw_on[i], XW_OFF);
            if s.xw != NONE_XW {
                self.world.xws[s.xw as usize].on -= 1;
            }
        }
    }

    /// The front of vehicle `vid` moved from `x0` to `x` on link `l`: score any mid-block crosswalk it reached.
    pub(super) fn mid_block_passes(&mut self, vid: u32, l: usize, x0: f32, x: f32, v: f32) {
        let car = self.vehs[vid as usize].kind != KIND_BIKE;
        for i in 0..self.world.mid[l].len() {
            let (xp, xw) = self.world.mid[l][i];
            if x0 < xp && x >= xp {
                let held = car && self.cold[vid as usize].ped_held == xw;
                if held {
                    self.cold[vid as usize].ped_held = NONE_XW;
                }
                self.xw_enter(vid, xw, v, x - xp, held);
            }
        }
    }
}

#[cfg(test)]
impl Simulation {
    /// The node crosswalks vehicles on link `l` approach and leave over: (in, out), `NONE_XW` for none.
    pub(crate) fn test_link_xws(&self, l: u32) -> (u32, u32) {
        (self.world.link_xw_in[l as usize], self.world.link_xw_out[l as usize])
    }

    /// A pedestrian walking at 1.3 m/s from the reference curb (`xw_lane_y`) or the other one has just cleared crosswalk `xw`.
    pub(crate) fn test_xw_cleared(&mut self, xw: u32, from_ref: bool) {
        let x = &mut self.world.xws[xw as usize];
        x.peds.push(PedPass { t: self.t - (x.width / 1.3) as f64, v: 1.3, from_ref });
    }

    /// (vehicles on crosswalk `xw`, when the last car's tail cleared it).
    pub(crate) fn test_xw_on(&self, xw: u32) -> (u32, f64) {
        let x = &self.world.xws[xw as usize];
        (x.on, x.cars.last().map_or(f64::NEG_INFINITY, |c| c.t_tail))
    }

    /// (width, offset of the center of lane `lane` of link `l` from the reference curb) of crosswalk `xw`.
    pub(crate) fn test_xw_lane_y(&self, xw: u32, l: u32, lane: usize) -> (f32, f32) {
        (self.world.xws[xw as usize].width, self.xw_lane_y(xw, l, lane))
    }

    /// A pedestrian at walking speed `v` waiting to cross the node crosswalk `xw` from its reference curb (`xw_lane_y`) or from the other one,
    /// whose walk ends on the far side.
    pub(crate) fn test_ped_waiting_at(&mut self, xw: u32, v: f32, from_ref: bool) {
        // The sidewalk of the leg's leaving link is at the reference corner, that of its arriving link at the other.
        let x = &self.world.xws[xw as usize];
        let (o, i) = (x.out_links[0], x.in_links[0]);
        let (a, b) = if from_ref { (o, i) } else { (i, o) };
        let steps = vec![Step::Cross { xw, a_link: a, a_pos: 0.0, b_link: b, b_pos: 0.0 }];
        let id = self.world.peds.len();
        self.world.peds.push(Ped { alive: true, v, gap_f: 1.0, steps, si: 0, pos: 0.0, state: ST_WALK, prog: 0.0, t_depart: self.t, wait_t: 0.0, partial: false, skip_delay: false });
        self.world.alive += 1;
        self.ped_begin_step(id);
    }

    pub(super) fn spawn_ped_mid(&mut self, xw: u32, v: f32) {
        let (l, p) = self.world.mid.iter().enumerate().find_map(|(l, m)| m.iter().find(|e| e.1 == xw).map(|e| (l as u32, e.0))).unwrap();
        let r = self.net.links[l as usize].reverse.unwrap();
        let pr = self.world.mid[r as usize].iter().find(|e| e.1 == xw).unwrap().0;
        let steps = vec![
            Step::Walk { link: l, from: 0.0, to: p },
            Step::Cross { xw, a_link: l, a_pos: p, b_link: r, b_pos: pr },
            Step::Walk { link: r, from: pr, to: self.topo.length[r as usize] },
        ];
        let id = self.world.peds.len();
        self.world.peds.push(Ped { alive: true, v, gap_f: 1.0, steps, si: 0, pos: 0.0, state: ST_WALK, prog: 0.0, t_depart: self.t, wait_t: 0.0, partial: false, skip_delay: false });
        self.world.alive += 1;
        self.ped_begin_step(id);
    }

    /// Phase in which pedestrians use crosswalk `i`.
    pub(crate) fn test_walk_phase(&self, i: usize) -> Option<usize> {
        self.world.xws[i].walk_phase
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ped_pet_is_taken_where_the_walk_crosses_the_lane() {
        // The car's front reaches the crosswalk at 0 s and its tail clears it at 1.0 s. A pedestrian stepping off at 1.25 s at 1.5 m/s reaches
        // the center of the car's lane, 1.65 m out, 1.1 s later; from the far curb the lane is 4.95 m out.
        assert!((ped_pet(0.0, 1.0, 1.25, 1.5, 1.65) - 1.35).abs() < 1e-5);
        assert!((ped_pet(0.0, 1.0, 1.25, 1.5, 4.95) - 3.55).abs() < 1e-5);
        // A pedestrian who stepped off at -3.0 s passed the lane's center at -1.9 s: the car came second, 1.9 s later.
        assert!((ped_pet(0.0, 1.0, -3.0, 1.5, 1.65) - 1.9).abs() < 1e-5);
        // At the lane's center (0.1 s) while the car is on the crosswalk.
        assert_eq!(ped_pet(0.0, 1.0, -1.0, 1.5, 1.65), 0.0);
    }
}

/// Pedestrian test hooks.
#[cfg(test)]
impl Simulation {
    pub(crate) fn test_enable_peds(&mut self) {
        self.ped_on = true;
        self.world = PedWorld::build(&self.net, &self.topo);
        self.set_yield_probabilities();
        self.cache_ped_phases();
    }

    /// (node, leg index, crossing, waiting, width) per crosswalk.
    pub(crate) fn test_xws(&self) -> Vec<(u32, usize, u32, u32, f32)> {
        self.world.xws.iter().enumerate().map(|(i, x)| (x.node, i, x.crossing, x.waiting, x.width)).collect()
    }

    /// Links whose vehicles approach crosswalk `i`.
    pub(crate) fn test_xw_in_links(&self, i: usize) -> Vec<u32> {
        self.world.xws[i].in_links.clone()
    }

    pub(crate) fn test_xw_out_links(&self, i: usize) -> Vec<u32> {
        self.world.xws[i].out_links.clone()
    }

    pub(crate) fn test_mid_xws(&self) -> Vec<(u32, u32, f32)> {
        let mut out = Vec::new();
        for (l, m) in self.world.mid.iter().enumerate() {
            for &(p, x) in m {
                out.push((l as u32, x, p));
            }
        }
        out
    }

    pub(crate) fn test_spawn_ped(&mut self, origin: u32, dest: u32, v: f32) {
        self.uid_next += 1;
        self.spawn_ped(origin, dest, self.t, v, 1.0);
    }

    /// Pedestrian walking toward the mid-block crosswalk `xw` on its first link, crossing it and walking on.
    pub(crate) fn test_spawn_ped_mid(&mut self, xw: u32, v: f32) {
        self.uid_next += 1;
        self.spawn_ped_mid(xw, v);
    }
}
