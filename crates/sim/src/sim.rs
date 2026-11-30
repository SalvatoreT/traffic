//! Simulation core: microscopic IDM traffic on directed links with node control, routing,
//! interventions and metrics. Pure Rust, deterministic, no I/O.

use crate::eff::Eff;
use crate::model::*;
use crate::params::*;
use crate::rng::{hash32, Rng};
use crate::route::{self, Goal, Router, INF, NO_NOISE};
use crate::topo::*;
use std::cmp::Reverse;
use std::collections::{BinaryHeap, VecDeque};
use std::sync::{Arc, OnceLock};

mod bits;
use bits::*;
mod curb;
use curb::Curbs;
mod corridor;
pub use corridor::{LinkDetector, PathObservation};
mod diag;
mod initial;
mod lanechange;
mod modes;
mod ped;
mod shared;
pub use shared::SharedStudy;
pub mod trace;
mod via_bypass;

use modes::*;
pub use modes::{injury_risk, injury_risk_bike};
use ped::PedWorld;
pub use ped::planned_pedestrian_crossings;

/// Minimum free room (m) between a link's entry point and the tail of its last vehicle before another
/// vehicle may be admitted. ASSUMPTION.
const ROOM_MIN: f32 = 4.0;
const NONE_UID: u32 = u32::MAX;

/// A vehicle about to cross a node: its crossing time (s) and the queue index of the lane it leaves. `NO_CROSS` for entries that cross no node.
#[derive(Clone, Copy)]
struct Cross {
    t: f32,
    src: u32,
}
const NO_CROSS: Cross = Cross { t: 0.0, src: u32::MAX };

#[derive(Clone, Copy, Debug)]
struct Drv {
    len: f32,
    fcomp: f32,
    a: f32,
    b: f32,
    /// Constant denominator of the IIDM closing-speed term, 2 sqrt(a b).
    braking_denom: f32,
    t_hw: f32,
    s0: f32,
    gap_f: f32,
}

impl Drv {
    /// Per-driver IDM parameters drawn from urban ranges.
    fn sample(rng: &mut Rng) -> Drv {
        // ASSUMPTION: passenger-car length 4.4-5.0 m.
        let len = rng.range(4.4, 5.0) as f32;
        // ASSUMPTION: desired speed = limit x compliance factor ~ N(1.0, 0.12) clipped [0.75, 1.4].
        let fcomp = (1.0 + 0.12 * rng.normal()).clamp(0.75, 1.4) as f32;
        // Mean 1.5 m/s^2: urban signal-discharge calibration of [Treiber2014] (a = 1.5); [Kesting2010] Table 1 a = 1.4;
        // [references.md 1.1] realistic 0.8-2.5. Width of the range is an ASSUMPTION.
        let a = rng.range(1.1, 1.9) as f32;
        // [Kesting2010] b=2.0; urban prior 1.5-2.0.
        let b = rng.range(1.5, 2.2) as f32;
        Drv {
            len, fcomp, a, b, braking_denom: 2.0 * (a * b).sqrt(),
            // Mean 1.2 s: urban signal-discharge calibration of [Treiber2014] (T = 1.2, IIDM); [Treiber2000] T = 1.6 and [Kesting2010] T = 1.5
            // are highway values. Width of the range is an ASSUMPTION.
            t_hw: rng.range(0.9, 1.5) as f32,
            // [Treiber2000] / [Kesting2010] s0 = 2 m.
            s0: rng.range(1.5, 2.5) as f32,
            gap_f: libm::exp(GAP_SIGMA * rng.normal()) as f32,
        }
    }
}

impl Drv {
    /// Cyclist IDM parameters; the desired speed is drawn separately (`bike_speed`). All ranges are ASSUMPTION.
    fn bike(rng: &mut Rng) -> Drv {
        let a = rng.range(BIKE_A_RANGE.0, BIKE_A_RANGE.1) as f32;
        let b = rng.range(BIKE_B_RANGE.0, BIKE_B_RANGE.1) as f32;
        Drv {
            len: BIKE_LEN,
            fcomp: 1.0,
            a, b, braking_denom: 2.0 * (a * b).sqrt(),
            t_hw: rng.range(BIKE_T_RANGE.0, BIKE_T_RANGE.1) as f32,
            s0: BIKE_S0,
            gap_f: libm::exp(GAP_SIGMA * rng.normal()) as f32,
        }
    }
}

/// Desired speed (m/s) of a cyclist: normal fit of [Twaddle2016] Table 2 (see `params::BIKE_V_MEAN`), clip bounds ASSUMPTION.
fn bike_speed(rng: &mut Rng) -> f32 {
    (BIKE_V_MEAN + BIKE_V_SD * rng.normal()).clamp(BIKE_V_MIN, BIKE_V_MAX) as f32
}

struct Trip {
    curbs: Curbs,
    v0_abs: f32,
    uid: u32,
    origin: u32,
    dest: u32,
    t_arr: f64,
    through: bool,
    intent: u16,
    noise_seed: u32,
    drv: Drv,
    /// Index into `Simulation::via_plans` (`NO_PLAN` when the trip has no assumed movement).
    vplan: u32,
}

/// One completed car trip (recorded when `Config::record_trips` is set): the links entered in order and the en-route route changes.
#[derive(Clone, Debug)]
pub struct TripRecord {
    pub uid: u32,
    pub origin: u32,
    pub dest: u32,
    pub trail: Vec<u32>,
    pub switches: u16,
    pub guided: bool,
}

/// Timing and extent of one completed car trip (recorded with `Config::record_trips`; trips placed by initial loading are left out).
#[derive(Clone, Debug, PartialEq)]
pub struct TripTiming {
    pub uid: u32,
    pub origin: u32,
    pub dest: u32,
    /// Requested arrival, entry into the network and completion (s).
    pub t_arr: f64,
    pub t_ins: f64,
    pub t_done: f64,
    pub entry_link: u32,
    pub entry_pos: f32,
    pub exit_link: u32,
    pub exit_pos: f32,
    /// Distance driven (m) and the free-flow reference time over the same path (s).
    pub dist_m: f32,
    pub ff_s: f32,
}

/// Which end of a trip a local position is for (`Simulation::mid_block_pos`).
const END_ORIGIN: u32 = 0;
const END_DEST: u32 = 1;

const NO_PLAN: u32 = u32::MAX;
/// Intent slot of a vehicle that is not a through car.
pub(crate) const NO_INTENT: u16 = u16::MAX;

/// How a demand intent matches a through car, in the order of the intents (the first match wins).
#[derive(Clone, Copy, Debug)]
enum IntentRule {
    /// The intent its flow carries (origin and destination groups, set by the builder).
    Od,
    OnRamp(u16),
    OnOther,
    OffRamp(u16),
    OffOther,
}

/// The assumed movements of one `via` flow (ASSUMPTION): the primary first, then the alternatives (same turn family on parallel streets), and the detour tolerance.
struct ViaPlan {
    moves: Vec<(u32, u32)>,
    max_detour: f32,
    /// Plan of the movement made after this one (`NO_PLAN` for none).
    next: u32,
}

#[derive(Clone, Copy)]
enum Start {
    Node(u32),
    Link(u32),
}

struct FlowRt {
    curbs: Curbs,
    /// Index of the flow in the demand period (runtime flows skip invalid ones).
    src: u32,
    mode: FlowMode,
    origin: u32,
    dest: u32,
    rate: f64, // veh/s
    rng: Rng,
    next_t: f64,
    through: bool,
    intent: u16,
    via: Option<(u32, u32)>,
    vplan: u32,
}

struct Veh {
    alive: bool,
    in_transit: bool,
    frozen: bool,
    uid: u32,
    link: u32,
    lane: u8,
    pos: f32,
    v: f32,
    acc: f32,
    drv: Drv,
    origin: u32,
    dest: u32,
    through: bool,
    /// Intent slot of a through car (`Simulation::n_intents` is "other"); `NO_INTENT` otherwise.
    intent: u16,
    /// Assumed movement not yet made: replans run through it first.
    via: Option<(u32, u32)>,
    vplan: u32,
    ct_counted: bool,
    /// Ramp (index + 1 in `Demand::ramps`) the car had planned when it was counted, and the off-ramp it has driven (0 for none).
    on_ramp: u16,
    off_ramp: u16,
    noise_seed: u32,
    route: Vec<u32>,
    ridx: u32,
    t_depart: f64,
    t_enter: f64,
    ff_sum: f32,
    go: bool,
    stop_t: f32,
    wait_t: f32,
    blocked_space: bool,
    /// The vehicle slowed to queue speed behind another one on this link (it joined a queue), so a stop sign needs no second full stop.
    queued: bool,
    registered: bool,
    ttc_leader: u32,
    replan: bool,
    /// Links entered on this trip, in order (cars): the no-backtracking rule and the wandering metrics read it.
    trail: Vec<u32>,
    /// Index in `trail` of the first link left at or after t = 0 (links left during the settle interval do not count in the per-intent link usage).
    trail_from: u32,
    /// En-route route changes so far, and when the last one (or the departure) happened.
    switches: u16,
    last_switch_t: f64,
    /// Follows live guidance (navigation app): re-evaluates its route at each epoch. Other drivers keep the departure route unless blocked.
    guided: bool,
    tr_mv: u32,
    tr_frac: f32,
    /// Select-link recording (empty unless enabled): distinct consecutive named streets visited
    /// (name id, direction bucket) and the nominated links traversed as (link, index into the street list).
    sl_streets: Vec<(u32, u8)>,
    sl_hits: Vec<(u32, u32)>,
    /// Agent kind: `KIND_CAR` or `KIND_BIKE`.
    kind: u8,
    /// Cyclist desired speed (m/s); unused for motor vehicles.
    v0_abs: f32,
    /// Uid of the cyclist this driver is currently passing, and whether the pass has been scored.
    passing: u32,
    /// The crosswalk where the driver stopped or slowed for a pedestrian, until it passes it (`ped::NONE_XW` for none): that pass is not
    /// scored as a conflict.
    ped_held: u32,
    pass_close: bool,
    pass_scored: bool,
    /// Placed by initial loading: its trip started before time zero, so its trip time and delay are partial.
    preplaced: bool,
    /// Entered its current link along the block (a local trip start) or leaves it there: its time on the link is not a traversal time.
    mid_start: bool,
    /// Recovery reasons (`REC_*`) the current permission to enter depends on.
    go_rec: u8,
    /// Position on the current link where the trip's driven path on it began (free-flow reference of `link_ff_part`).
    ff_from: f32,
    /// Fixed destination curb position in the direction of end_link (NaN for a junction destination).
    end_pos: f32,
    end_link: Option<u32>,
    /// Time the trip entered the network, its first position, and the distance it has driven (m).
    t_ins: f64,
    entry_pos: f32,
    dist_m: f32,
    /// Time of the last lane change along a link.
    lc_t: f64,
}

impl Veh {
    fn blank() -> Veh {
        Veh {
            alive: false,
            in_transit: false,
            frozen: false,
            uid: 0,
            link: 0,
            lane: 0,
            pos: 0.0,
            v: 0.0,
            acc: 0.0,
            drv: Drv { len: 4.5, fcomp: 1.0, a: 1.4, b: 2.0, braking_denom: 2.0 * (1.4_f32 * 2.0).sqrt(), t_hw: 1.3, s0: 2.0, gap_f: 1.0 },
            origin: 0,
            dest: 0,
            through: false,
            intent: NO_INTENT,
            via: None,
            vplan: NO_PLAN,
            ct_counted: false,
            on_ramp: 0,
            off_ramp: 0,
            noise_seed: 0,
            route: Vec::new(),
            ridx: 0,
            t_depart: 0.0,
            t_enter: 0.0,
            ff_sum: 0.0,
            go: true,
            stop_t: 0.0,
            wait_t: 0.0,
            blocked_space: false,
            queued: false,
            registered: false,
            ttc_leader: NONE_UID,
            replan: false,
            trail: Vec::new(),
            trail_from: 0,
            switches: 0,
            last_switch_t: 0.0,
            guided: false,
            tr_mv: 0,
            tr_frac: 0.0,
            sl_streets: Vec::new(),
            sl_hits: Vec::new(),
            kind: KIND_CAR,
            v0_abs: 0.0,
            passing: NONE_UID,
            ped_held: ped::NONE_XW,
            pass_close: false,
            pass_scored: false,
            preplaced: false,
            mid_start: false,
            go_rec: 0,
            ff_from: 0.0,
            end_pos: f32::NAN,
            end_link: None,
            t_ins: 0.0,
            entry_pos: 0.0,
            dist_m: 0.0,
            lc_t: f64::NEG_INFINITY,
        }
    }
    #[inline]
    fn next(&self) -> Option<u32> {
        self.route.get(self.ridx as usize).copied()
    }
}

#[derive(Clone, Copy)]
struct Transit {
    veh: u32,
    mv: u32,
    /// Queue index of the lane the vehicle left (`u32::MAX` when placed directly in the node).
    from_q: u32,
    to_link: u32,
    lane: u8,
    t_left: f32,
    t_total: f32,
    v_exit: f32,
}

/// Junction recovery reasons, as bits and as indices into `Stats::rec`.
const REC_COURTESY: u8 = 1;
const REC_YIELD: u8 = 2;
const REC_BYPASS: u8 = 4;
const REC_NAMES: [&str; 4] = ["courtesy", "yieldFallback", "conflictBypass", "heldRemoval"];

#[derive(Default, Clone, Copy)]
struct RecAcc {
    invoked_s: f64,
    blocked_s: f64,
    admissions: u64,
    init_admissions: u64,
}

/// One junction recovery event (`Simulation::recovery_events`): an entry that needed a recovery reason, or a vehicle removed from a node.
#[derive(Clone, Debug, PartialEq)]
pub struct RecoveryEvent {
    pub t: f64,
    pub node: u32,
    pub from_link: u32,
    pub to_link: u32,
    pub wait_s: f32,
    pub reason: &'static str,
}

/// Elapsed seconds for local-end car requests from the measurement window. A request
/// counts through completion or the common cutoff, including a request never served.
#[derive(Clone, Copy, Debug, Default, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct ResidentTime {
    pub requested: u64,
    pub completed: u64,
    pub seconds: f64,
    /// Signature of the ordered request IDs, OD endpoints and departure times.
    pub signature: u64,
}

impl ResidentTime {
    fn request(&mut self, trip: &Trip) {
        self.requested += 1;
        self.seconds -= trip.t_arr;
        for word in [trip.uid as u64, ((trip.origin as u64) << 32) | trip.dest as u64, trip.t_arr.to_bits()] {
            self.signature = (self.signature ^ word).wrapping_mul(0x100000001b3);
        }
    }

    pub fn mean(&self) -> Option<f64> {
        (self.requested > 0).then(|| self.seconds / self.requested as f64)
    }

    pub fn paired_delta(&self, scenario: &Self) -> Option<f64> {
        (self.requested > 0 && self.requested == scenario.requested && self.signature == scenario.signature)
            .then(|| (scenario.seconds - self.seconds) / self.requested as f64)
    }
}

#[derive(Default)]
struct Stats {
    resident: ResidentTime,
    spawned: u64,
    completed: u64,
    unroutable: u64,
    gridlock_removed: u64,
    trip_time_sum: f64,
    /// Completed car trips with an origin or destination node inside the study area, and their summed trip time (s).
    inside_n: u64,
    inside_tt_sum: f64,
    delay_sum: f64,
    veh_m: f64,
    ct_veh_m: f64,
    ct_vehicles: u64,
    /// Through vehicles per intent slot (demand intents, then "other"), and the links they used: slot * links + link. Sized on first use.
    intent_veh: Vec<u64>,
    intent_link: Vec<f32>,
    /// Through vehicles per (intent slot, origin node, destination node): where each reason's cars come from and go.
    intent_trips: std::collections::BTreeMap<(u16, u32, u32), f32>,
    /// Counted through cars whose planned on-ramp was checked at the end of their trip, and how many drove another one (or none).
    on_ramp_checked: u64,
    on_ramp_changed: u64,
    local_veh_m: f64,
    safety_t: f64,
    safety_vs: f64,
    above20: f64,
    above25: f64,
    hist: Vec<f64>,
    ttc: u64,
    art_t: f64,
    art_vs: f64,
    /// Debug counters (used by tests).
    red_entries: u64,
    clamps: u64,
    /// Per-mode results (multimodal-agents).
    car_completed: u64,
    car_tt_sum: f64,
    bike_completed: u64,
    bike_tt_sum: f64,
    /// Completed trips whose full trip time is known (all but those placed by initial loading); the divisors of the mean trip statistics.
    timed: u64,
    car_timed: u64,
    bike_timed: u64,
    /// Junction recovery, by reason bit (courtesy, yield fallback, conflict bypass).
    rec: [RecAcc; 3],
    crossings: u64,
    init_crossings: u64,
    held_removed: u64,
    init_held_removed: u64,
    rec_dropped: u64,
}

/// A street visited by a recorded trip (consecutive links with the same name collapse into one visit).
#[derive(Clone, Debug, PartialEq)]
pub struct StreetVisit {
    pub name: String,
    /// Travel direction on the first link of the visit: 'N', 'E', 'S' or 'W' (nearest compass axis).
    pub dir: char,
}

/// One trip that traversed at least one nominated link (select-link analysis).
#[derive(Clone, Debug)]
pub struct SelectLinkRecord {
    pub uid: u32,
    pub origin: u32,
    pub dest: u32,
    /// A motorway-class link is attached to the origin / destination node.
    pub origin_freeway: bool,
    pub dest_freeway: bool,
    /// Neither trip end is in the study area.
    pub through: bool,
    /// False for trips still in the network: their remaining planned route is appended to `streets`.
    pub completed: bool,
    /// Distinct consecutive named streets over the whole trip, in order (unnamed links are skipped).
    pub streets: Vec<StreetVisit>,
    /// Nominated links traversed in order, with the index in `streets` of the street each lies on.
    pub hits: Vec<(u32, usize)>,
}

struct SelectLinkState {
    is_sel: Vec<bool>,
    street_of: Vec<u32>, // per link: name id, or u32::MAX if unnamed
    dir_of: Vec<u8>,
    names: Vec<String>,
    node_fw: Vec<bool>,
    records: Vec<SelectLinkRecord>,
}

const DIRS: [char; 4] = ['N', 'E', 'S', 'W'];

/// Per-link and per-node diagnostics accumulated over the run (always on; a few adds per step).
pub struct Diagnostics<'a> {
    /// Veh-seconds spent below 1 m/s on each link.
    pub link_stopped_s: &'a [f32],
    /// Excess travel time (s) versus traveling at the effective limit, summed over vehicles.
    pub link_delay_s: &'a [f32],
    /// Cars that left each link, including trips that parked along the block.
    pub link_exits: &'a [u32],
    /// Cars that passed the downstream stop line or entered at the upstream end.
    pub stop_line_passages: &'a [u32],
    pub link_start_passages: &'a [u32],
    /// Seconds the head vehicle of some lane waited at the node stop line without permission.
    pub node_wait_s: &'a [f32],
    /// Subset of `node_wait_s` where the only obstacle was no space on the downstream link.
    pub node_space_s: &'a [f32],
    /// Cumulative arterial speed-time and time (s) behind `Metrics::arterial_mean_speed`.
    pub art_t: f64,
    pub art_vs: f64,
    /// Trips waiting to enter the network at each node (entry link full).
    pub node_backlog: Vec<u32>,
}

/// Measured baseline link and movement times with the probe's walking routes, and the flows' curb blocks. A study shares this cell
/// only for matching inputs and run settings (`LoadedCosts::probe_config`).
#[derive(Default)]
pub(crate) struct LoadedCosts {
    costs: OnceLock<Option<(Vec<f32>, Vec<f32>, Arc<ped::WalkRoutes>)>>,
    curbs: OnceLock<Vec<Curbs>>,
}

impl LoadedCosts {
    /// The settings of the baseline probe: the run's own without interventions and observers.
    pub(crate) fn probe_config(cfg: &Config) -> Config {
        let mut cfg = cfg.clone();
        cfg.interventions.clear();
        cfg.select_links.clear();
        cfg.trace = false;
        cfg
    }
}

pub struct Simulation {
    net: Network,
    demand: Demand,
    cfg: Config,
    topo: Topo,
    eff: Eff,
    ivs: Vec<Intervention>,
    flows: Vec<FlowRt>,
    /// Next eligible fixed step and flow index. Index order preserves simultaneous arrivals' UIDs.
    arrivals: BinaryHeap<Reverse<(i64, usize)>>,
    via_plans: Vec<ViaPlan>,
    t: f64,
    pending_s: f64,
    step_n: u64,
    vehs: Vec<Veh>,
    free: Vec<u32>,
    uid_next: u32,
    /// Next uid of an agent placed by initial loading, from `INITIAL_UID_BASE` on: placements differ by scenario, so they do not shift the uids of requested trips.
    uid_init: u32,
    n_alive: usize,
    lanes: Vec<VecDeque<u32>>,
    occupied_links: Vec<usize>,
    /// Superset bitsets of the links with a vehicle in a lane and the nodes with a vehicle crossing them.
    link_active: Vec<u64>,
    transit: Vec<Vec<Transit>>,
    node_active: Vec<u64>,
    backlog: Vec<VecDeque<Trip>>,
    pending_origins: Vec<usize>,
    awsc: Vec<Vec<u32>>,
    signal_nodes: Vec<usize>,
    /// Incoming links with at least one movement that has priority over each movement.
    yield_approaches: Vec<Vec<u32>>,
    sig_state: Vec<u8>,
    /// Seconds since the green of each signalized approach ended (0 while green).
    sig_since: Vec<f32>,
    /// Clearance interval (s) of the phase whose green each signalized approach shows or last showed (`SigPlan::clearance`).
    sig_clear: Vec<f32>,
    /// Permissive lefts that have used the yellow/all-red on each approach this cycle (reset when its green starts).
    sneak: Vec<u8>,
    router: Router,
    link_cost: Vec<f32>,
    ema: Vec<f32>,
    tt_sum: Vec<f32>,
    tt_n: Vec<u32>,
    /// Time on the link of the vehicles that left it by each movement: sum and count since the last epoch, and the smoothed value (0: never measured).
    mv_tt_sum: Vec<f32>,
    mv_tt_n: Vec<u32>,
    mv_ema: Vec<f32>,
    epoch: u32,
    next_epoch_t: f64,
    st: Stats,
    bin_flow: Vec<f32>,
    /// Per-link totals since t = 0 (not rolling): exits, cut-through exits, vehicle seconds, speed-weighted vehicle seconds.
    cum: Vec<[f32; 4]>,
    bin_ct: Vec<f32>,
    bin_vt: Vec<f32>,
    bin_vs: Vec<f32>,
    cur_bin: usize,
    scratch: Vec<u32>,
    gridlock_log: Vec<(u32, f64)>,
    trips: Vec<TripRecord>,
    node_stamp: Vec<u32>,
    stamp_gen: u32,
    sl: Option<SelectLinkState>,
    d_link_stopped: Vec<f32>,
    d_link_delay: Vec<f32>,
    d_link_exits: Vec<u32>,
    corridors: corridor::Corridors,
    d_stop_line: Vec<u32>,
    d_link_start: Vec<u32>,
    d_node_wait: Vec<f32>,
    d_node_space: Vec<f32>,
    /// Smoothed measured approach flow (veh/h) per link, used for the adaptive signal splits.
    adapt_flow: Vec<f32>,
    /// Stop-line crossings in the current adaptation window, per link.
    win_exit: Vec<u32>,
    /// Overflow queue per signalized approach: the standing queue when its green last ended (`overflow`), and that value as the
    /// current adaptation window began (`win_r0`).
    overflow: Vec<u32>,
    win_r0: Vec<u32>,
    next_adapt_t: f64,
    // ---- multimodal agents
    n_bike: usize,
    bike_on: bool,
    bike_router: Router,
    /// Free-flow tables for the detour check of assumed movements (ASSUMPTION: the tolerance is judged on free-flow costs, as the builder chose the flows, so congestion alone does not drop a counted movement).
    via_router: Router,
    perceived: route::Perceived,
    /// Route of each waiting trip (assumed movement, first link, links after it) on the costs in force; cleared when they change.
    spawn_cache: std::collections::HashMap<u32, (Option<(u32, u32)>, u32, Vec<u32>)>,
    bike_backlog: Vec<VecDeque<Trip>>,
    pending_bike_origins: Vec<usize>,
    node_log: Vec<Vec<LogEnt>>,
    vuln: Vuln,
    ped_on: bool,
    world: PedWorld,
    /// Agents placed by initial loading and the ones that found no room.
    init_agents: u64,
    init_skipped: u64,
    intent_rules: Vec<IntentRule>,
    link_on: Vec<u16>,
    link_off: Vec<u16>,
    on_listed: Vec<bool>,
    off_listed: Vec<bool>,
    /// Junction recovery events (bounded by `RECOVERY_LOG_MAX`) and, per node, measured admissions by reason and held removals.
    rec_log: Vec<RecoveryEvent>,
    rec_node: Vec<[u32; 4]>,
    timings: Vec<TripTiming>,
    /// Request and passage records (`Config::trace`); None when off.
    trace: Option<Box<trace::Trace>>,
    loaded: Arc<LoadedCosts>,
}

/// Time (s) for a conflicting vehicle `dx` m from the conflict area of a signal at speed `v` to arrive when it speeds up at `a` to `vmax`
/// (no reaction delay, ASSUMPTION). A car starting from a green line is about to come: the old estimate dx / max(v, 2 m/s) counted it as 4 to 6 s away,
/// so permissive left-turners went ahead of the opposing queue all through the green, while left turns use gaps only once the opposing
/// queue has cleared [Fambro1991].
fn approach_time(dx: f32, v: f32, a: f32, vmax: f32) -> f32 {
    let (a, vmax) = (a.max(0.1), vmax.max(MIN_APPROACH_SPEED));
    if v >= vmax {
        return dx / v;
    }
    let t1 = (vmax - v) / a;
    let d1 = v * t1 + 0.5 * a * t1 * t1;
    if dx <= d1 {
        (-v + (v * v + 2.0 * a * dx).sqrt()) / a
    } else {
        t1 + (dx - d1) / vmax
    }
}

/// Improved IDM [Treiber2014]: the IDM with `s1 = 0` and `delta = 4` whose steady-state time gap is exactly `t_hw` (the plain IDM
/// follows at a larger gap, which cut the queue discharge flow below the observed 1,800-1,900 veh/h/lane). For v <= v0 the
/// acceleration is a (1 - z^2) when z = s*/s >= 1 and a_free (1 - z^(2a/a_free)) otherwise ([Treiber2014] eq. 1-3). Above v0 the
/// branch is ASSUMPTION: the free-road deceleration plus the braking term a (1 - z^2) where z >= 1.
fn idm(v: f32, v0: f32, s: f32, dv: f32, drv: &Drv) -> f32 {
    let a = drv.a;
    if v == 0.0 {
        // At rest a_free = a, the closing term vanishes, and both branches have exponent 2.
        let z = drv.s0 / s.max(0.1);
        return (a * (1.0 - z * z)).max(-B_MAX);
    }
    let v0 = v0.max(0.5);
    let ratio = v / v0;
    let a_free = a * (1.0 - ratio * ratio * ratio * ratio); // IDM_DELTA = 4
    if s == f32::INFINITY {
        return a_free.max(-B_MAX);
    }
    let s_star = drv.s0 + (v * drv.t_hw + v * dv / drv.braking_denom).max(0.0);
    let s = s.max(0.1);
    let z = s_star / s;
    let acc = if a_free >= 0.0 {
        if z >= 1.0 {
            a * (1.0 - z * z)
        } else if a_free < 1e-4 {
            a_free
        } else {
            a_free * (1.0 - libm::powf(z, 2.0 * a / a_free))
        }
    } else if z >= 1.0 {
        a_free + a * (1.0 - z * z)
    } else {
        a_free
    };
    acc.max(-B_MAX)
}

/// Equilibrium (steady-state car-following) flow of the sim's driver population at `density` veh/km on a link with speed limit
/// `limit` m/s: mean over `n` sampled drivers, each at the speed where the acceleration is zero. Used by the validation suite.
pub fn equilibrium_flow(limit: f64, density: f64, n: usize, seed: u64) -> f64 {
    let mut rng = Rng::stream(seed, 77);
    let mut sum = 0.0;
    for _ in 0..n {
        let d = Drv::sample(&mut rng);
        let v0 = (limit as f32 * d.fcomp).max(1.0);
        let s = (1000.0 / density) as f32 - d.len;
        if s <= 0.1 {
            continue;
        }
        let (mut lo, mut hi) = (0.0f32, v0 * 1.5);
        for _ in 0..50 {
            let mid = 0.5 * (lo + hi);
            if idm(mid, v0, s, 0.0, &d) > 0.0 { lo = mid } else { hi = mid }
        }
        sum += density * 0.5 * (lo + hi) as f64 / 1000.0 * 3600.0;
    }
    sum / n as f64
}

/// Highest equilibrium flow (veh/h) over densities 1 to 200 veh/km and the density at which it occurs.
pub fn equilibrium_capacity(limit: f64, n: usize, seed: u64) -> (f64, f64) {
    let mut best = (0.0, 0.0);
    let mut k = 2.0;
    while k <= 200.0 {
        let q = equilibrium_flow(limit, k, n, seed);
        if q > best.0 {
            best = (q, k);
        }
        k += 2.0;
    }
    best
}

impl Simulation {
    // ------------------------------------------------------------------ construction

    pub fn new(network_json: &str, demand_json: &str, config_json: &str) -> Result<Simulation, String> {
        let net: Network = serde_json::from_str(network_json).map_err(|e| format!("network: {e}"))?;
        let demand: Demand = serde_json::from_str(demand_json).map_err(|e| format!("demand: {e}"))?;
        let cfg: Config = if config_json.trim().is_empty() {
            Config::default()
        } else {
            serde_json::from_str(config_json).map_err(|e| format!("config: {e}"))?
        };
        Simulation::from_parts(net, demand, cfg)
    }

    pub fn from_parts(net: Network, demand: Demand, cfg: Config) -> Result<Simulation, String> {
        Self::build(net, demand, cfg, Some(Arc::default()))
    }

    /// When supplied, the cell holds the baseline costs for placing initial traffic. The baseline probe itself uses free flow.
    pub(crate) fn build(net: Network, demand: Demand, cfg: Config, loaded_costs: Option<Arc<LoadedCosts>>) -> Result<Simulation, String> {
        let mut s = Self::prepare(net, demand, cfg, None, loaded_costs.as_deref())?;
        if s.cfg.initial_load {
            if let Some(costs) = &loaded_costs {
                s.adopt_loaded_costs(costs);
            }
            s.initial_load();
        }
        if let Some(costs) = loaded_costs {
            s.loaded = costs;
        }
        Ok(s)
    }

    /// Set up an empty simulation. Only the initial-loading probe reuses its parent's freshly prepared inputs.
    fn prepare(mut net: Network, demand: Demand, cfg: Config, probe_parent: Option<&Simulation>, shared: Option<&LoadedCosts>) -> Result<Simulation, String> {
        net.turn_bans.retain(|b| b.periods.is_empty() || b.periods.iter().any(|p| *p == cfg.period));
        net.turn_bans.retain(|b| (b.from as usize) < net.links.len() && (b.to as usize) < net.links.len());
        for (i, l) in net.links.iter().enumerate() {
            if l.id as usize != i || l.from as usize >= net.nodes.len() || l.to as usize >= net.nodes.len() {
                return Err(format!("link {i}: bad id or endpoint"));
            }
        }
        for (i, n) in net.nodes.iter().enumerate() {
            if n.id as usize != i {
                return Err(format!("node {i}: id must equal array index"));
            }
        }
        let topo = Topo::new(&net);
        let mut eff = Eff::derive(&topo, &net, &[]);
        if let Some(f) = cfg.local_cost_factor { eff.set_local_factor(&net, f.max(0.1) as f32); }
        let t0 = if cfg.initial_load { -INITIAL_SETTLE_S } else { 0.0 };
        let ivs = cfg.interventions.clone();
        let nl = topo.n_links;
        let nn = topo.n_nodes;
        let mut s = Simulation {
            demand,
            cfg,
            eff,
            ivs,
            flows: Vec::new(),
            arrivals: BinaryHeap::new(),
            via_plans: Vec::new(),
            t: t0,
            pending_s: 0.0,
            step_n: 0,
            vehs: Vec::new(),
            free: Vec::new(),
            uid_next: 0,
            uid_init: initial::INITIAL_UID_BASE,
            n_alive: 0,
            lanes: (0..topo.n_lanes + nl).map(|_| VecDeque::new()).collect(),
            occupied_links: Vec::new(),
            link_active: vec![0; nl.div_ceil(64)],
            transit: (0..nn).map(|_| Vec::new()).collect(),
            node_active: vec![0; nn.div_ceil(64)],
            backlog: (0..nn).map(|_| VecDeque::new()).collect(),
            pending_origins: Vec::new(),
            awsc: vec![Vec::new(); nn],
            signal_nodes: Vec::new(),
            yield_approaches: Vec::new(),
            sig_state: vec![0; nl],
            sig_since: vec![0.0; nl],
            sig_clear: vec![0.0; nl],
            sneak: vec![0; nl],
            router: Router::for_epoch(nn),
            link_cost: vec![0.0; nl],
            ema: vec![0.0; nl],
            tt_sum: vec![0.0; nl],
            tt_n: vec![0; nl],
            mv_tt_sum: vec![0.0; topo.mvs.len()],
            mv_tt_n: vec![0; topo.mvs.len()],
            mv_ema: vec![0.0; topo.mvs.len()],
            epoch: 0,
            next_epoch_t: EPOCH_S,
            st: Stats { hist: vec![0.0; HIST_BINS], ..Default::default() },
            bin_flow: vec![0.0; nl * NBINS],
            cum: vec![[0.0; 4]; nl],
            bin_ct: vec![0.0; nl * NBINS],
            bin_vt: vec![0.0; nl * NBINS],
            bin_vs: vec![0.0; nl * NBINS],
            cur_bin: 0,
            scratch: Vec::new(),
            gridlock_log: Vec::new(),
            trips: Vec::new(),
            node_stamp: Vec::new(),
            stamp_gen: 0,
            sl: None,
            d_link_stopped: vec![0.0; nl],
            d_link_delay: vec![0.0; nl],
            d_link_exits: vec![0; nl],
            corridors: corridor::Corridors::default(),
            d_stop_line: vec![0; nl],
            d_link_start: vec![0; nl],
            d_node_wait: vec![0.0; nn],
            d_node_space: vec![0.0; nn],
            adapt_flow: vec![0.0; nl],
            win_exit: vec![0; nl],
            overflow: vec![0; nl],
            win_r0: vec![0; nl],
            next_adapt_t: 0.0,
            n_bike: 0,
            bike_on: false,
            bike_router: Router::for_epoch(nn),
            via_router: Router::for_epoch(nn),
            perceived: route::Perceived::default(),
            spawn_cache: std::collections::HashMap::new(),
            bike_backlog: (0..nn).map(|_| VecDeque::new()).collect(),
            pending_bike_origins: Vec::new(),
            node_log: (0..nn).map(|_| Vec::new()).collect(),
            vuln: Vuln::default(),
            ped_on: false,
            world: PedWorld::default(),
            init_agents: 0,
            init_skipped: 0,
            intent_rules: Vec::new(),
            link_on: Vec::new(),
            link_off: Vec::new(),
            on_listed: Vec::new(),
            off_listed: Vec::new(),
            rec_log: Vec::new(),
            rec_node: vec![[0; 4]; nn],
            timings: Vec::new(),
            trace: None,
            loaded: Arc::default(),
            topo,
            net,
        };
        s.init_select_links();
        s.init_flows();
        if let Some(parent) = probe_parent {
            // The probe has the same demand, flow order and unmodified address blocks.
            debug_assert_eq!(s.flows.len(), parent.flows.len());
            for (flow, source) in s.flows.iter_mut().zip(&parent.flows) {
                flow.curbs = source.curbs;
            }
        } else if let Some(curbs) = shared.and_then(|c| c.curbs.get()) {
            debug_assert_eq!(s.flows.len(), curbs.len());
            for (flow, &c) in s.flows.iter_mut().zip(curbs) {
                flow.curbs = c;
            }
        } else {
            s.assign_curbs();
            if let Some(cell) = shared {
                let _ = cell.curbs.set(s.flows.iter().map(|f| f.curbs).collect());
            }
        }
        s.trace_init();
        s.init_intent_rules();
        s.init_modes();
        let baseline_approaches = probe_parent.filter(|parent| parent.ivs.is_empty()).map(|parent| parent.adapt_flow.as_slice());
        s.rebuild_effective(baseline_approaches);
        s.signal_check()?;
        Ok(s)
    }

    fn init_select_links(&mut self) {
        self.sl = None;
        if self.cfg.select_links.is_empty() {
            return;
        }
        let nl = self.net.links.len();
        let mut is_sel = vec![false; nl];
        for &l in &self.cfg.select_links {
            if (l as usize) < nl {
                is_sel[l as usize] = true;
            }
        }
        let mut names: Vec<String> = Vec::new();
        let mut street_of = Vec::with_capacity(nl);
        let mut dir_of = Vec::with_capacity(nl);
        for l in &self.net.links {
            if l.name.is_empty() {
                street_of.push(u32::MAX);
            } else {
                let id = names.iter().position(|n| *n == l.name).unwrap_or_else(|| {
                    names.push(l.name.clone());
                    names.len() - 1
                });
                street_of.push(id as u32);
            }
            let (a, b) = (l.geometry.first().copied().unwrap_or([0.0, 0.0]), l.geometry.last().copied().unwrap_or([0.0, 1.0]));
            let brg = libm::atan2(b[0] - a[0], b[1] - a[1]).to_degrees().rem_euclid(360.0);
            dir_of.push((((brg + 45.0) / 90.0) as usize % 4) as u8);
        }
        let mut node_fw = vec![false; self.net.nodes.len()];
        for l in &self.net.links {
            if l.class == RoadClass::Motorway {
                node_fw[l.from as usize] = true;
                node_fw[l.to as usize] = true;
            }
        }
        self.sl = Some(SelectLinkState { is_sel, street_of, dir_of, names, node_fw, records: Vec::new() });
    }

    /// Select-link hook: vehicle `vid` has just entered link `l`.
    fn sl_enter(&mut self, vid: u32, l: u32) {
        if self.vehs[vid as usize].kind != KIND_CAR {
            return;
        }
        self.vehs[vid as usize].trail.push(l);
        self.count_paths(vid, l, LinkDetector::Start);
        if let Some(&r) = self.link_off.get(l as usize).filter(|&&r| r != 0) {
            self.vehs[vid as usize].off_ramp = r;
        }
        let Some(sl) = &self.sl else { return };
        let sid = sl.street_of[l as usize];
        let is_sel = sl.is_sel[l as usize];
        let dir = sl.dir_of[l as usize];
        let v = &mut self.vehs[vid as usize];
        if sid != u32::MAX && v.sl_streets.last().map_or(true, |s| s.0 != sid) {
            v.sl_streets.push((sid, dir));
        }
        if is_sel {
            let idx = v.sl_streets.len().saturating_sub(1) as u32;
            v.sl_hits.push((l, idx));
        }
    }

    fn sl_record(&self, v: &Veh, completed: bool) -> Option<SelectLinkRecord> {
        let sl = self.sl.as_ref()?;
        if v.sl_hits.is_empty() {
            return None;
        }
        let mut streets: Vec<(u32, u8)> = v.sl_streets.clone();
        if !completed {
            let from = if v.in_transit { (v.ridx as usize).saturating_sub(1) } else { v.ridx as usize };
            for &l in v.route.iter().skip(from) {
                let sid = sl.street_of[l as usize];
                if sid != u32::MAX && streets.last().map_or(true, |s| s.0 != sid) {
                    streets.push((sid, sl.dir_of[l as usize]));
                }
            }
        }
        Some(SelectLinkRecord {
            uid: v.uid,
            origin: v.origin,
            dest: v.dest,
            origin_freeway: sl.node_fw[v.origin as usize],
            dest_freeway: sl.node_fw[v.dest as usize],
            through: v.through,
            completed,
            streets: streets
                .iter()
                .map(|&(id, d)| StreetVisit { name: sl.names[id as usize].clone(), dir: DIRS[d as usize] })
                .collect(),
            hits: v.sl_hits.iter().map(|&(l, i)| (l, i as usize)).collect(),
        })
    }

    /// Select-link analysis results: one record per trip that traversed a nominated link
    /// (`Config::select_links`), completed trips first (in completion order), then trips still in
    /// the network. Empty when recording is disabled.
    pub fn select_link_records(&self) -> Vec<SelectLinkRecord> {
        let Some(sl) = &self.sl else { return Vec::new() };
        let mut out = sl.records.clone();
        for v in self.vehs.iter().filter(|v| v.alive) {
            if let Some(r) = self.sl_record(v, false) {
                out.push(r);
            }
        }
        out
    }

    /// Completed car trips recorded so far (empty unless `Config::record_trips`).
    pub fn trip_records(&self) -> &[TripRecord] {
        &self.trips
    }

    /// Timing and extent of the completed car trips recorded so far (empty unless `Config::record_trips`).
    pub fn trip_timings(&self) -> &[TripTiming] {
        &self.timings
    }

    /// Per-trip wandering metrics of the recorded trips (detour ratio against the shortest network distance, loops, reversals).
    pub fn trip_metrics(&self) -> Vec<crate::wander::TripMetric> {
        crate::wander::analyze(&self.topo, &self.eff, &self.net, &self.trips)
    }

    /// Current signal plans: (node, cycle s, sum of critical flow ratios, green s per phase).
    pub fn signal_plans(&self) -> Vec<(u32, f32, f32, Vec<f32>)> {
        self.eff
            .sig
            .iter()
            .enumerate()
            .filter_map(|(n, p)| p.as_ref().map(|p| (n as u32, p.cycle, p.ysum, p.phases.iter().map(|x| x.1).collect())))
            .collect()
    }

    /// Approach links of each phase of the signal at `node` (empty when it has none), for calibration reports.
    pub fn signal_phase_links(&self, node: u32) -> Vec<Vec<u32>> {
        self.eff.sig.get(node as usize).and_then(|p| p.as_ref()).map(|p| p.links.clone()).unwrap_or_default()
    }

    /// Heading (rad) of an approach link at its stop line, as the phase grouping sees it.
    pub fn approach_heading(&self, link: u32) -> f64 {
        let l = link as usize;
        if self.topo.lm_cnt[l] > 0 {
            self.topo.mvs[self.topo.lm_start[l] as usize].h_in
        } else {
            self.topo.link_point(l, self.topo.length[l] as f64, 0.0).1
        }
    }

    /// Departure route (first link included) of a car with perception seed `seed` from node `origin` to node `dest` on the costs in force.
    pub fn departure_route(&mut self, origin: u32, dest: u32, seed: u32) -> Option<Vec<u32>> {
        let mut r = Vec::new();
        self.plan(Start::Node(origin), Goal::Dest(dest), seed, None, &mut r).then_some(r)
    }

    /// The route choice used until calibration round 31, kept only for the validation suite: walk the cost-to-go table and at every node
    /// scale each candidate's movement cost plus cost-to-go by a factor 1 +/- `noise` fixed per (driver, link) (uniform, ASSUMPTION).
    pub fn departure_route_per_node(&mut self, origin: u32, dest: u32, seed: u32, noise: f32) -> Option<Vec<u32>> {
        self.router.ensure(dest, &self.topo, &self.eff, &self.link_cost);
        let table = self.router.table(dest);
        let f = |b: u32| 1.0 + (2.0 * (hash32(seed, b) as f32 / u32::MAX as f32) - 1.0) * noise;
        let pick = |it: &mut dyn Iterator<Item = (f32, u32)>| it.filter(|x| x.0.is_finite()).fold(None, |best: Option<(f32, u32)>, x| if best.map_or(true, |b| x.0 < b.0) { Some(x) } else { best }).map(|x| x.1);
        let mut l = pick(&mut self.topo.outs[origin as usize].iter().filter(|&&b| !self.eff.closed[b as usize]).map(|&b| (table[b as usize] * f(b), b)))?;
        let mut r = vec![l];
        while self.topo.link_to[l as usize] != dest {
            let ms = self.topo.lm_start[l as usize];
            l = pick(&mut (ms..ms + self.topo.lm_cnt[l as usize]).filter(|&m| self.eff.mv_ok[m as usize]).map(|m| {
                let b = self.topo.mvs[m as usize].b;
                ((table[b as usize] + self.eff.mv_cost[m as usize]) * f(b), b)
            }))?;
            r.push(l);
            if r.len() > 4000 {
                return None;
            }
        }
        Some(r)
    }

    /// Router cost of a route from its origin node (first link included), without perception error.
    pub fn route_cost(&self, route: &[u32]) -> f32 {
        let Some((&first, rest)) = route.split_first() else { return INF };
        self.path_cost(first, rest, NO_NOISE)
    }

    /// Per-link / per-node diagnostics for calibration reports.
    pub fn diagnostics(&self) -> Diagnostics<'_> {
        Diagnostics {
            link_stopped_s: &self.d_link_stopped,
            link_delay_s: &self.d_link_delay,
            link_exits: &self.d_link_exits,
            stop_line_passages: &self.d_stop_line,
            link_start_passages: &self.d_link_start,
            node_wait_s: &self.d_node_wait,
            node_space_s: &self.d_node_space,
            art_t: self.st.art_t,
            art_vs: self.st.art_vs,
            node_backlog: self.backlog.iter().map(|b| b.len() as u32).collect(),
        }
    }

    /// Ramps and matching rules of the demand's intents (`onRamp`, `offRamp`; an intent with neither takes the cars of its flows).
    fn init_intent_rules(&mut self) {
        let nl = self.topo.n_links;
        let (mut on, mut off) = (vec![0u16; nl], vec![0u16; nl]);
        let ids: std::collections::HashMap<&str, (u16, bool)> = self.demand.ramps.iter().enumerate().map(|(i, r)| (r.id.as_str(), (i as u16, r.kind == "on"))).collect();
        for (i, r) in self.demand.ramps.iter().enumerate() {
            for &l in r.links.iter().filter(|&&l| (l as usize) < nl) {
                if r.kind == "on" {
                    on[l as usize] = i as u16 + 1;
                } else {
                    off[l as usize] = i as u16 + 1;
                }
            }
        }
        let (mut on_listed, mut off_listed) = (vec![false; self.demand.ramps.len()], vec![false; self.demand.ramps.len()]);
        let mut rules = Vec::new();
        for d in &self.demand.intents {
            let rule = match (d.on_ramp.as_deref(), d.off_ramp.as_deref()) {
                (Some("other"), _) => IntentRule::OnOther,
                (Some(id), _) => ids.get(id).filter(|r| r.1).map_or(IntentRule::Od, |r| {
                    on_listed[r.0 as usize] = true;
                    IntentRule::OnRamp(r.0)
                }),
                (None, Some("other")) => IntentRule::OffOther,
                (None, Some(id)) => ids.get(id).filter(|r| !r.1).map_or(IntentRule::Od, |r| {
                    off_listed[r.0 as usize] = true;
                    IntentRule::OffRamp(r.0)
                }),
                (None, None) => IntentRule::Od,
            };
            rules.push(rule);
        }
        self.intent_rules = rules;
        self.link_on = on;
        self.link_off = off;
        self.on_listed = on_listed;
        self.off_listed = off_listed;
    }

    /// The intent slot of a through car at the moment it is counted: the first intent that matches the on-ramp on its planned route, the off-ramp it has driven, or its flow's intent.
    fn classify_intent(&self, vid: u32) -> (u16, u16) {
        let v = &self.vehs[vid as usize];
        // The link being left counts too: a car first counted as it leaves an on-ramp link is using that ramp.
        let ahead = v.route.get(v.ridx as usize..).unwrap_or(&[]);
        let on = std::iter::once(&v.link).chain(ahead).map(|&l| self.link_on[l as usize]).find(|&r| r != 0).unwrap_or(0);
        let off = v.off_ramp;
        for (k, r) in self.intent_rules.iter().enumerate() {
            let hit = match *r {
                IntentRule::Od => v.intent == k as u16,
                IntentRule::OnRamp(i) => on == i + 1,
                IntentRule::OnOther => on != 0 && !self.on_listed[on as usize - 1],
                IntentRule::OffRamp(i) => off == i + 1,
                IntentRule::OffOther => off != 0 && !self.off_listed[off as usize - 1],
            };
            if hit {
                return (k as u16, on);
            }
        }
        (self.intent_rules.len() as u16, on)
    }

    /// Plans of a flow's movement and the ones after it, last stage first so each knows its successor; a later stage the topology does not have is dropped.
    fn add_via_plan(&mut self, v: &Via, nl: u32) -> u32 {
        let ok = |t: &Topo, m: ViaMove| m.from < nl && m.to < nl && t.find_mv(m.from, m.to).is_some();
        let next = match v.then.as_deref() {
            Some(n) if ok(&self.topo, ViaMove { from: n.from, to: n.to }) => self.add_via_plan(n, nl),
            _ => NO_PLAN,
        };
        let moves: Vec<(u32, u32)> = std::iter::once((v.from, v.to)).chain(v.alternatives.iter().filter(|m| ok(&self.topo, **m)).map(|m| (m.from, m.to))).collect();
        self.via_plans.push(ViaPlan { moves, max_detour: v.max_detour.unwrap_or(VIA_MAX_DETOUR) as f32, next });
        self.via_plans.len() as u32 - 1
    }

    /// The first of `moves` the path `from`, `rest` makes (windows of two links), if any.
    fn first_move_in(moves: &[(u32, u32)], from: u32, rest: &[u32]) -> Option<(u32, u32)> {
        let mut prev = from;
        for &l in rest {
            if let Some(&m) = moves.iter().find(|m| m.0 == prev && m.1 == l) {
                return Some(m);
            }
            prev = l;
        }
        None
    }

    /// A car has just made its stage's movement: the next stage's movement, when the route holds one, becomes the pending one.
    fn advance_via(&mut self, vid: u32) {
        let (plan, link) = {
            let v = &self.vehs[vid as usize];
            (v.vplan, v.link)
        };
        if plan == NO_PLAN {
            return;
        }
        let next = self.via_plans[plan as usize].next;
        if next == NO_PLAN {
            return;
        }
        let v = &self.vehs[vid as usize];
        let found = Self::first_move_in(&self.via_plans[next as usize].moves, link, &v.route[(v.ridx as usize).min(v.route.len())..]);
        let veh = &mut self.vehs[vid as usize];
        veh.vplan = next;
        veh.via = found;
    }

    fn init_flows(&mut self) {
        self.flows.clear();
        self.arrivals.clear();
        self.via_plans.clear();
        let period = self
            .demand
            .periods
            .iter()
            .find(|p| p.id == self.cfg.period)
            .or_else(|| self.demand.periods.first())
            .cloned();
        let nn = self.net.nodes.len() as u32;
        let t0 = self.t;
        if let Some(p) = &period {
            for (k, f) in p.flows.iter().enumerate() {
                let rate = f.veh_per_hour * self.cfg.demand_scale / 3600.0;
                if f.origin >= nn || f.destination >= nn || f.origin == f.destination || rate <= 0.0 {
                    continue;
                }
                let mut rng = Rng::stream(self.cfg.seed, k as u64);
                let next_t = t0 + rng.exp(rate);
                let through = !self.net.nodes[f.origin as usize].in_study_area && !self.net.nodes[f.destination as usize].in_study_area;
                let nl = self.topo.n_links as u32;
                let ok = |m: ViaMove| m.from < nl && m.to < nl && self.topo.find_mv(m.from, m.to).is_some();
                let (mut via, mut vplan) = (None, NO_PLAN);
                if let Some(v) = f.via.as_ref().filter(|v| ok(ViaMove { from: v.from, to: v.to })) {
                    via = Some((v.from, v.to));
                    vplan = self.add_via_plan(v, nl);
                }
                let n_int = self.demand.intents.len();
                let intent = if through && n_int > 0 { f.intent.map_or(n_int, |i| (i as usize).min(n_int)) as u16 } else { NO_INTENT };
                self.flows.push(FlowRt { curbs: Curbs::default(), src: k as u32, mode: f.mode, origin: f.origin, dest: f.destination, rate, rng, next_t, through, intent, via, vplan });
                self.schedule_arrival(self.flows.len() - 1);
            }
        }
    }

    /// Discard all dynamic state and restart at t = 0, keeping inputs and the current scenario.
    pub fn reset(&mut self) {
        let net = self.net.clone();
        let demand = self.demand.clone();
        let mut cfg = self.cfg.clone();
        cfg.interventions = self.ivs.clone();
        if let Ok(mut s) = Simulation::build(net, demand, cfg, Some(self.loaded.clone())) {
            self.corridors.reset();
            s.corridors = std::mem::take(&mut self.corridors);
            *self = s;
        }
    }

    /// Replace the scenario with the given interventions JSON (array). A scenario whose signal timing cannot run (`eff::SignalIssue`)
    /// is refused and the previous one stays in force.
    pub fn set_interventions(&mut self, json: &str) -> Result<(), String> {
        let ivs: Vec<Intervention> = if json.trim().is_empty() {
            Vec::new()
        } else {
            serde_json::from_str(json).map_err(|e| format!("interventions: {e}"))?
        };
        let old = std::mem::replace(&mut self.ivs, ivs);
        self.rebuild_effective(None);
        if let Err(e) = self.signal_check() {
            self.ivs = old;
            self.rebuild_effective(None);
            return Err(e);
        }
        self.reroute_all();
        Ok(())
    }

    /// Signal plans that could not be built because their greens and clearance intervals do not fit their cycle.
    pub fn signal_issues(&self) -> &[crate::eff::SignalIssue] {
        &self.eff.issues
    }

    fn signal_check(&self) -> Result<(), String> {
        if self.eff.issues.is_empty() {
            return Ok(());
        }
        Err(format!("signal timing: {}", self.eff.issues.iter().map(|i| i.to_string()).collect::<Vec<_>>().join("; ")))
    }

    fn rebuild_effective(&mut self, baseline_approaches: Option<&[f32]>) {
        let mut eff = Eff::derive(&self.topo, &self.net, &self.ivs);
        eff.period = self.cfg.period.clone();
        eff.coord_max_m = self.cfg.coord_max_m.map_or(COORD_MAX_M, |x| x as f32);
        if let Some(f) = self.cfg.local_cost_factor {
            eff.set_local_factor(&self.net, f.max(0.1) as f32);
        }
        self.eff = eff;
        self.perceived.invalidate();
        self.yield_approaches = (0..self.topo.mvs.len()).map(|i| {
            let m = &self.topo.mvs[i];
            let ctrl = self.eff.ctrl[m.node as usize];
            self.topo.ins[m.node as usize].iter().copied().filter(|&l| {
                let start = self.topo.lm_start[l as usize];
                l != m.a && (start..start + self.topo.lm_cnt[l as usize]).any(|j| {
                    self.topo.conflicts(i as u32, j, false) && self.yields(i as u32, j, ctrl)
                })
            }).collect()
        }).collect();
        if self.eff.ctrl.contains(&Control::Signal) {
            self.link_cost.copy_from_slice(&self.eff.ff);
            self.router.invalidate();
            self.via_router.invalidate();
            let est = baseline_approaches.map_or_else(|| self.estimate_flows(), <[f32]>::to_vec);
            self.eff.plan_signals(&self.topo, &self.net, &est);
            self.adapt_flow = est;
        }
        self.cache_ped_phases();
        self.win_exit.iter_mut().for_each(|x| *x = 0);
        self.next_adapt_t = self.t + self.adapt_interval();
        for l in 0..self.topo.n_links {
            self.link_cost[l] = self.eff.ff[l].max(self.ema[l]);
        }
        self.apply_mv_times();
        self.router.invalidate();
        self.spawn_cache.clear();
        self.bike_router.invalidate();
        self.via_router.invalidate();
        for a in self.awsc.iter_mut() {
            a.clear();
        }
        for v in self.vehs.iter_mut() {
            v.registered = false;
            v.stop_t = 0.0;
        }
        // Links that lost their signal must not keep the old phase state.
        self.sig_state.iter_mut().for_each(|x| *x = 0);
        self.sig_since.iter_mut().for_each(|x| *x = 0.0);
        self.sig_clear.iter_mut().for_each(|x| *x = 0.0);
        self.sneak.iter_mut().for_each(|x| *x = 0);
        self.signal_nodes = (0..self.eff.sig.len()).filter(|&n| self.eff.sig[n].is_some()).collect();
        self.update_signals();
    }

    /// All-or-nothing assignment of the demand on free-flow costs, used only for Webster plans.
    fn estimate_flows(&mut self) -> Vec<f32> {
        let mut est = vec![0.0f32; self.topo.n_links];
        let mut order: Vec<_> = (0..self.flows.len()).filter(|&i| self.flows[i].mode == FlowMode::Car).collect();
        order.sort_by_key(|&i| self.flows[i].dest);
        let mut route = Vec::new();
        let mut prev = None;
        for i in order {
            let f = &self.flows[i];
            let (origin, dest, vplan, rate) = (f.origin, f.dest, f.vplan, f.rate);
            let curbs = self.live_curbs(f.curbs);
            if prev != Some(dest) {
                // Keep the goal tables for only one destination and its address blocks.
                self.router.clear_tables();
                self.via_router.clear_tables();
                prev = Some(dest);
            }
            route.clear();
            if self.car_path(origin, dest, curbs, NO_NOISE, vplan, &mut route).is_none() {
                continue;
            }
            if curbs.has_destination() {
                route.pop();
            }
            for &l in &route {
                est[l as usize] += (rate * 3600.0) as f32;
            }
        }
        est
    }

    // ------------------------------------------------------------------ accessors

    pub fn time(&self) -> f64 {
        self.t
    }

    pub fn n_links(&self) -> usize {
        self.topo.n_links
    }

    /// Agents currently drawn by `vehicles()` (motor vehicles, cyclists and pedestrians).
    pub fn n_vehicles(&self) -> usize {
        self.n_alive + self.n_bike + self.world.n_alive()
    }

    /// Per link: 0 n/a, 1 green, 2 yellow, 3 red (state at link end).
    pub fn signals(&self) -> Vec<u8> {
        self.sig_state.clone()
    }

    /// Stride 6: x, y, heading (rad, atan2(dy, dx)), speed (m/s), kind (0 car, 2 bicycle, 3 pedestrian; 1 is retired), flags (bit0 = through trip).
    pub fn vehicles(&self) -> Vec<f32> {
        let mut out = Vec::with_capacity(self.n_vehicles() * 6);
        for v in self.vehs.iter().filter(|v| v.alive) {
            let (p, h) = if v.in_transit {
                let m = &self.topo.mvs[v.tr_mv as usize];
                let u = v.tr_frac as f64;
                let w0 = (1.0 - u) * (1.0 - u);
                let w1 = 2.0 * u * (1.0 - u);
                let w2 = u * u;
                let x = w0 * m.p0[0] + w1 * m.x[0] + w2 * m.p1[0];
                let y = w0 * m.p0[1] + w1 * m.x[1] + w2 * m.p1[1];
                let dx = 2.0 * (1.0 - u) * (m.x[0] - m.p0[0]) + 2.0 * u * (m.p1[0] - m.x[0]);
                let dy = 2.0 * (1.0 - u) * (m.x[1] - m.p0[1]) + 2.0 * u * (m.p1[1] - m.x[1]);
                ([x, y], libm::atan2(dy, dx))
            } else {
                let nm = self.topo.nmain[v.link as usize];
                let off = if v.kind == KIND_BIKE {
                    // Right edge of the road: outside the last lane on a bike lane, at its right edge when shared.
                    let edge = LANE_OFFSET0 + LANE_WIDTH * (nm as f64 - 1.0);
                    if self.net.links[v.link as usize].bike_lane { edge + 2.4 } else { edge + 1.1 }
                } else if (v.lane as usize) >= nm {
                    LANE_OFFSET0 - 0.5 * LANE_WIDTH
                } else {
                    LANE_OFFSET0 + LANE_WIDTH * v.lane as f64
                };
                let s = (v.pos - 0.5 * v.drv.len).max(0.0) as f64;
                self.topo.link_point(v.link as usize, s, off)
            };
            out.extend_from_slice(&[p[0] as f32, p[1] as f32, h as f32, v.v, v.kind as f32, if v.through { 1.0 } else { 0.0 }]);
        }
        self.world.draw(&self.topo, &mut out);
        out
    }

    /// Stride 4 per link: flow veh/h, mean speed m/s, cut-through veh/h (rolling 5 min), density veh/km (instantaneous).
    /// An empty link reports its (effective) speed limit as mean speed.
    pub fn link_stats(&self) -> Vec<f32> {
        let nl = self.topo.n_links;
        let mut out = vec![0.0f32; nl * 4];
        let window = (self.t.min(BIN_S * (NBINS as f64 - 1.0) + (self.t % BIN_S))).max(1.0) as f32;
        for l in 0..nl {
            let (mut f, mut c, mut vt, mut vs) = (0.0, 0.0, 0.0, 0.0);
            for b in 0..NBINS {
                f += self.bin_flow[l * NBINS + b];
                c += self.bin_ct[l * NBINS + b];
                vt += self.bin_vt[l * NBINS + b];
                vs += self.bin_vs[l * NBINS + b];
            }
            let nlanes = self.topo.nlanes(l);
            let mut count = 0usize;
            for k in 0..nlanes {
                count += self.lanes[self.topo.lane_base[l] as usize + k].len();
            }
            out[l * 4] = f * 3600.0 / window;
            out[l * 4 + 1] = if vt > 0.0 { vs / vt } else { self.eff.limit[l] };
            out[l * 4 + 2] = c * 3600.0 / window;
            out[l * 4 + 3] = count as f32 / (self.topo.length[l] / 1000.0);
        }
        out
    }

    /// Same layout as `link_stats`, but averaged over the run so far (since t = 0) instead of the last 5 min, so a street's value
    /// moves slowly and steadily as evidence accumulates. Density stays instantaneous.
    pub fn run_link_stats(&self) -> Vec<f32> {
        let nl = self.topo.n_links;
        let mut out = vec![0.0f32; nl * 4];
        let elapsed = self.t.max(1.0) as f32;
        for l in 0..nl {
            let c = &self.cum[l];
            let nlanes = self.topo.nlanes(l);
            let mut count = 0usize;
            for k in 0..nlanes {
                count += self.lanes[self.topo.lane_base[l] as usize + k].len();
            }
            out[l * 4] = c[0] * 3600.0 / elapsed;
            out[l * 4 + 1] = if c[2] > 0.0 { c[3] / c[2] } else { self.eff.limit[l] };
            out[l * 4 + 2] = c[1] * 3600.0 / elapsed;
            out[l * 4 + 3] = count as f32 / (self.topo.length[l] / 1000.0);
        }
        out
    }

    /// Cumulative through-vehicle exits per link (cars and trucks on in-study local links): the counters behind `run_link_stats` index 2.
    pub fn cut_through_exits(&self) -> Vec<f32> {
        self.cum.iter().map(|c| c[1]).collect()
    }

    pub fn metrics(&self) -> Metrics {
        let st = &self.st;
        let backlog: usize = self.backlog.iter().map(|b| b.len()).sum();
        let mut m = Metrics {
            time: self.t,
            vehicles_in_network: self.n_alive as u64,
            spawned: st.spawned,
            completed_trips: st.completed,
            backlog: backlog as u64,
            unroutable_trips: st.unroutable,
            veh_km: st.veh_m / 1000.0,
            gridlock_removed: st.gridlock_removed,
            invalid_interventions: self.eff.invalid_ivs,
            initial_agents: self.init_agents,
            initial_skipped: self.init_skipped,
            ..Default::default()
        };
        if st.timed > 0 {
            m.mean_trip_time = st.trip_time_sum / st.timed as f64;
            m.mean_trip_delay = st.delay_sum / st.timed as f64;
        }
        m.cut_through.veh_km = st.ct_veh_m / 1000.0;
        m.cut_through.vehicles = st.ct_vehicles;
        m.cut_through.vehicles_per_hour = st.ct_vehicles as f64 * 3600.0 / self.t.max(1.0);
        m.cut_through.share_of_local_veh_km = if st.local_veh_m > 0.0 { st.ct_veh_m / st.local_veh_m } else { 0.0 };
        if !self.demand.intents.is_empty() {
            let hours = self.t.max(1.0) / 3600.0;
            for (k, d) in self.demand.intents.iter().map(|d| d.id.as_str()).chain(std::iter::once("other")).enumerate() {
                let n = st.intent_veh.get(k).copied().unwrap_or(0);
                m.cut_through.by_intent.push(IntentCount { id: d.to_string(), vehicles: n, vehicles_per_hour: n as f64 / hours });
            }
        }
        if st.safety_t > 0.0 {
            m.safety.local_mean_speed = st.safety_vs / st.safety_t;
            m.safety.share_above_20mph = st.above20 / st.safety_t;
            m.safety.share_above_25mph = st.above25 / st.safety_t;
            let target = 0.85 * st.safety_t;
            let mut acc = 0.0;
            for (i, h) in st.hist.iter().enumerate() {
                if acc + h >= target {
                    let frac = if *h > 0.0 { (target - acc) / h } else { 0.0 };
                    m.safety.local_p85_speed = (i as f64 + frac) * 0.25;
                    break;
                }
                acc += h;
            }
        }
        m.safety.ttc_conflicts = st.ttc;
        if st.art_t > 0.0 {
            m.arterial_mean_speed = st.art_vs / st.art_t;
        }
        self.fill_mode_metrics(&mut m);
        m.junction_recovery = self.recovery_stats();
        m.retimed_signals = (0..self.topo.n_nodes)
            .filter(|&n| self.eff.cycle_override[n].is_some() && self.eff.sig[n].is_some() && self.net.nodes[n].signal_timing.iter().any(|o| o.periods.iter().any(|p| *p == self.cfg.period)))
            .map(|n| n as u32)
            .collect();
        m
    }

    fn recovery_stats(&self) -> JunctionRecoveryStats {
        let st = &self.st;
        let r = |a: &RecAcc| RecoveryReason { invoked_s: a.invoked_s, blocked_s: a.blocked_s, admissions: a.admissions, init_admissions: a.init_admissions };
        JunctionRecoveryStats {
            policy: serde_json::to_value(self.cfg.junction_recovery).ok().and_then(|v| v.as_str().map(String::from)).unwrap_or_default(),
            crossings: st.crossings,
            init_crossings: st.init_crossings,
            courtesy: r(&st.rec[0]),
            yield_fallback: r(&st.rec[1]),
            conflict_bypass: r(&st.rec[2]),
            held_removals: st.held_removed,
            init_held_removals: st.init_held_removed,
            events_dropped: st.rec_dropped,
        }
    }

    /// Junction recovery events in time order, at most `RECOVERY_LOG_MAX` (see `JunctionRecoveryStats::events_dropped`).
    pub fn recovery_events(&self) -> &[RecoveryEvent] {
        &self.rec_log
    }

    /// Per node since t = 0: admissions by courtesy, yield fallback and conflict bypass, and vehicles removed while held in the node.
    pub fn recovery_by_node(&self) -> &[[u32; 4]] {
        &self.rec_node
    }

    fn log_recovery(&mut self, node: usize, from_link: u32, to_link: u32, wait_s: f32, reason: usize) {
        if self.t >= 0.0 {
            self.rec_node[node][reason] += 1;
        }
        if self.rec_log.len() < RECOVERY_LOG_MAX {
            self.rec_log.push(RecoveryEvent { t: self.t, node: node as u32, from_link, to_link, wait_s, reason: REC_NAMES[reason] });
        } else {
            self.st.rec_dropped += 1;
        }
    }

    /// (completed car trips, summed trip time in s) for trips with an origin or destination inside the study area (search tool).
    pub fn inside_trip_stats(&self) -> (u64, f64) {
        (self.st.inside_n, self.st.inside_tt_sum)
    }

    /// Right-censored time to service for car requests made from t=0 with at least one local endpoint.
    pub fn resident_time(&self) -> ResidentTime {
        let mut cohort = self.st.resident;
        cohort.seconds += (cohort.requested - cohort.completed) as f64 * self.t;
        cohort
    }

    pub fn metrics_json(&self) -> String {
        serde_json::to_string(&self.metrics()).unwrap_or_else(|_| "{}".into())
    }

    /// Per link: (cars on it, sum of their speeds in m/s, cars standing below 2 m/s). For calibration reports and the initial-load check.
    #[doc(hidden)]
    pub fn debug_link_load(&self) -> Vec<(u32, f32, u32)> {
        (0..self.topo.n_links)
            .map(|l| {
                let (mut n, mut vs, mut st) = (0u32, 0.0f32, 0u32);
                for k in 0..self.topo.nlanes(l) {
                    for &id in &self.lanes[self.topo.lane_base[l] as usize + k] {
                        let v = &self.vehs[id as usize];
                        n += 1;
                        vs += v.v;
                        st += (v.v < 2.0) as u32;
                    }
                }
                (n, vs, st)
            })
            .collect()
    }

    /// Diagnostics: one line per lane of each listed link (vehicles, standing, signal state, and the head's next link, flags and waits).
    #[doc(hidden)]
    pub fn debug_links(&self, links: &[u32]) -> Vec<String> {
        let mut out = Vec::new();
        for &l in links {
            let l = l as usize;
            for k in 0..self.topo.nlanes(l) {
                let q = &self.lanes[self.topo.lane_base[l] as usize + k];
                let standing = q.iter().filter(|&&v| self.vehs[v as usize].v < 2.0).count();
                let head = q.front().map(|&id| {
                    let v = &self.vehs[id as usize];
                    let kind = self.mv_kind(l as u32, v.next()).map_or('-', |k| match k {
                        K_LEFT => 'L',
                        K_RIGHT => 'R',
                        K_UTURN => 'U',
                        _ => 'T',
                    });
                    let ctrl = self.eff.ctrl[self.topo.link_to[l] as usize];
                    let ped = self.ped_on && self.ped_block_head(id, l, ctrl);
                    // The movement inside the node that holds this head, as "in link>out link".
                    let held = v.next().and_then(|b| self.topo.find_mv(l as u32, b)).and_then(|mv| {
                        let node = self.topo.mvs[mv as usize].node as usize;
                        let circle = ctrl == Control::TrafficCircle && !self.eff.ring_node[node];
                        let t_mine = self.cross_profile(v, l, mv, ctrl).2;
                        self.transit[node].iter().find(|tr| self.transit_blocks(mv, tr, circle, t_mine)).map(|tr| {
                            let m = &self.topo.mvs[tr.mv as usize];
                            format!(" held by {}>{}", m.a, m.b)
                        })
                    });
                    let rooms = v.next().map(|b| {
                        let hint = self.lane_hint(b, &v.route[(v.ridx as usize + 1).min(v.route.len())..]);
                        let r: Vec<String> = (0..self.topo.nmain[b as usize]).map(|k| format!("{:.1}", self.lane_room_ahead(b, k, NODE_CROSS_S))).collect();
                        format!(" hint {:?} rooms [{}] after {:?}", hint, r.join(" "), v.route.get(v.ridx as usize + 1))
                    });
                    format!("next {:?} {kind} d {:.0} v {:.1} go {} space {} wait {:.0} ped {ped}{}{}", v.next(), self.topo.stop_pos[l] - v.pos, v.v, v.go, v.blocked_space, v.wait_t, held.unwrap_or_default(), rooms.unwrap_or_default())
                });
                let xw = if self.ped_on { self.ped_debug_xw(l) } else { String::new() };
                out.push(format!("link {l} lane {k} sig {} n {} standing {} {xw} head {}", self.sig_state[l], q.len(), standing, head.unwrap_or_default()));
            }
        }
        out
    }

    /// Diagnostics: vehicles held at the end of a node crossing by a full exit for more than `min_s` s, as (node, from link, to link, held s).
    #[doc(hidden)]
    pub fn debug_held(&self, min_s: f32) -> Vec<(u32, u32, u32, f32)> {
        let mut out = Vec::new();
        for (n, trs) in self.transit.iter().enumerate() {
            for tr in trs.iter().filter(|tr| -tr.t_left > min_s) {
                out.push((n as u32, self.topo.mvs[tr.mv as usize].a, tr.to_link, -tr.t_left));
            }
        }
        out
    }

    #[doc(hidden)]
    pub fn debug_gridlock(&self) -> &[(u32, f64)] {
        &self.gridlock_log
    }

    /// Diagnostics: head vehicles that have waited longer than `min_wait` seconds.
    #[doc(hidden)]
    pub fn debug_stuck(&self, min_wait: f32) -> Vec<String> {
        let mut out = Vec::new();
        for l in 0..self.topo.n_links {
            for k in 0..self.topo.nlanes(l) {
                if let Some(&id) = self.lanes[self.topo.lane_base[l] as usize + k].front() {
                    let v = &self.vehs[id as usize];
                    if v.wait_t > min_wait {
                        let node = self.topo.link_to[l] as usize;
                        let nxt = v.next();
                        let nxt_room = nxt.map(|b| (0..self.topo.nmain[b as usize]).map(|k| self.lane_room(b, k)).fold(f32::MIN, f32::max));
                        out.push(format!(
                            "link {l} ({} -> {}) len {:.0} lanes {} ctrl {:?} sig {} wait {:.0} next {:?} room {:?} blocked_space {} go {} stop_t {:.1} nq {}",
                            self.topo.link_from[l], node, self.topo.length[l], self.net.links[l].lanes, self.eff.ctrl[node],
                            self.sig_state[l], v.wait_t, nxt, nxt_room, v.blocked_space, v.go, v.stop_t,
                            self.lanes[self.topo.lane_base[l] as usize + k].len()
                        ));
                    }
                }
            }
        }
        out
    }

    /// Check physical invariants: lanes ordered and non-overlapping; every live car and cyclist in exactly one lane or one node transit
    /// record that agrees with its state; and no two vehicles in a node at a shared conflict point at once.
    pub fn check_invariants(&self) -> Result<(), String> {
        let mut seen = vec![0u8; self.vehs.len()];
        for l in 0..self.topo.n_links {
            let nl = self.topo.nlanes(l);
            for k in 0..nl + self.bike_on as usize {
                let qi = self.topo.qidx(l, k);
                let q = &self.lanes[qi];
                let mut prev: Option<&Veh> = None;
                for &id in q {
                    let v = &self.vehs[id as usize];
                    if !v.alive || v.in_transit {
                        return Err(format!("link {l}: dead/transit vehicle {id} in lane"));
                    }
                    if v.link as usize != l || self.topo.qidx(l, v.lane as usize) != qi {
                        return Err(format!("link {l} lane {k}: vehicle {id} records link {} lane {}", v.link, v.lane));
                    }
                    seen[id as usize] += 1;
                    if v.pos > self.topo.stop_pos[l] + 0.01 {
                        return Err(format!("link {l}: vehicle {id} beyond stop line ({})", v.pos));
                    }
                    if let Some(p) = prev {
                        let gap = p.pos - p.drv.len - v.pos;
                        if gap < -0.01 {
                            return Err(format!("overlap on link {l} lane {k} at t={:.2}: gap {gap:.3}", self.t));
                        }
                    }
                    prev = Some(v);
                }
            }
        }
        for (n, trs) in self.transit.iter().enumerate() {
            for tr in trs {
                let v = &self.vehs[tr.veh as usize];
                let m = &self.topo.mvs[tr.mv as usize];
                if !v.alive || !v.in_transit {
                    return Err(format!("node {n}: transit record of vehicle {} that is not crossing (alive {}, in transit {})", tr.veh, v.alive, v.in_transit));
                }
                if m.node as usize != n || m.b != tr.to_link || m.a != v.link || v.tr_mv != tr.mv {
                    return Err(format!("node {n}: vehicle {} crosses movement {}>{} at node {} but records link {}, exit {}, movement {}", tr.veh, m.a, m.b, m.node, v.link, tr.to_link, v.tr_mv));
                }
                if !(tr.t_total > 0.0) || tr.t_left > tr.t_total {
                    return Err(format!("node {n}: vehicle {} has crossing time {} with {} left", tr.veh, tr.t_total, tr.t_left));
                }
                seen[tr.veh as usize] += 1;
            }
        }
        for (id, v) in self.vehs.iter().enumerate() {
            if v.alive && seen[id] != 1 {
                return Err(format!("vehicle {id} (in transit {}) is held in {} lanes or nodes", v.in_transit, seen[id]));
            }
        }
        self.check_node_occupancy()
    }

    /// Part of the path of the vehicle in `tr` that its body covers now, as fractions of its movement: the head moves at the planned
    /// crossing rate and stops at the end of the path while the exit is full.
    fn transit_extent(&self, tr: &Transit) -> (f32, f32) {
        let head = ((tr.t_total - tr.t_left) / tr.t_total).clamp(0.0, 1.0);
        let tail = self.vehs[tr.veh as usize].drv.len / self.topo.mvs[tr.mv as usize].len.max(4.0);
        (head - tail, head)
    }

    /// No two crossing vehicles cover their shared conflict point at the same time, and no two share a single-lane merge. Movements that
    /// cross geometrically but at different times are legal.
    fn check_node_occupancy(&self) -> Result<(), String> {
        for (n, trs) in self.transit.iter().enumerate() {
            let circle = self.eff.ctrl[n] == Control::TrafficCircle && !self.eff.ring_node[n];
            for (i, a) in trs.iter().enumerate() {
                for b in &trs[i + 1..] {
                    if !self.topo.conflicts(a.mv, b.mv, circle) && !self.topo.conflicts(b.mv, a.mv, circle) {
                        continue;
                    }
                    // Merging streams that take different lanes of a multilane exit never meet.
                    if a.to_link == b.to_link && self.topo.qidx(a.to_link as usize, a.lane as usize) != self.topo.qidx(b.to_link as usize, b.lane as usize) {
                        continue;
                    }
                    let (pa, pb) = (self.topo.conflict_pos(b.mv, a.mv, circle), self.topo.conflict_pos(a.mv, b.mv, circle));
                    let (ea, eb) = (self.transit_extent(a), self.transit_extent(b));
                    let covers = |p: f32, e: (f32, f32)| p >= e.0 && p <= e.1;
                    if (pa < 0.0 && pb < 0.0) || (pa >= 0.0 && pb >= 0.0 && covers(pa, ea) && covers(pb, eb)) {
                        return Err(format!(
                            "node {n} at t={:.2}: vehicles {} ({:.2}-{:.2} of movement {}) and {} ({:.2}-{:.2} of movement {}) share a conflict point at {:.2} / {:.2}",
                            self.t, a.veh, ea.0, ea.1, a.mv, b.veh, eb.0, eb.1, b.mv, pa, pb
                        ));
                    }
                }
            }
        }
        Ok(())
    }

    // ------------------------------------------------------------------ stepping

    pub fn step(&mut self, seconds: f64) {
        self.pending_s += seconds;
        while self.pending_s >= DT - 1e-9 {
            self.step_once();
            self.pending_s -= DT;
        }
    }

    fn step_once(&mut self) {
        self.update_signals();
        self.generate_arrivals();
        self.try_spawns();
        self.try_spawn_bikes();
        self.update_peds();
        // From lane changes through vehicle movement, cars can leave a link but enter
        // a different one only when update_transit runs. Preserve ordered link visits.
        let mut occupied = std::mem::take(&mut self.occupied_links);
        occupied.clear();
        let mut l = 0;
        while let Some(i) = next_bit(&self.link_active, l) {
            l = i + 1;
            let base = self.topo.lane_base[i] as usize;
            let bike = !self.lanes[self.topo.n_lanes + i].is_empty();
            if (self.bike_on && bike) || self.lanes[base..base + self.topo.nlanes(i)].iter().any(|q| !q.is_empty()) {
                occupied.push(i);
            } else if !bike {
                clear_bit(&mut self.link_active, i);
            }
        }
        self.change_lanes(&occupied);
        self.eval_heads(&occupied);
        self.compute_accels(&occupied);
        self.update_vehicles(&occupied);
        self.occupied_links = occupied;
        self.update_transit();
        self.t += DT;
        self.step_n += 1;
        let b = ((self.t / BIN_S) as usize) % NBINS;
        if b != self.cur_bin {
            self.cur_bin = b;
            for l in 0..self.topo.n_links {
                let i = l * NBINS + b;
                self.bin_flow[i] = 0.0;
                self.bin_ct[i] = 0.0;
                self.bin_vt[i] = 0.0;
                self.bin_vs[i] = 0.0;
            }
        }
        if self.t >= self.next_epoch_t {
            self.next_epoch_t += EPOCH_S;
            self.epoch_update();
        }
        if self.t >= self.next_adapt_t {
            self.adapt_signals();
        }
    }

    /// Seconds between signal adaptations (`Config::signal_adapt_min`, default `ADAPT_INTERVAL_S`); infinite when 0.
    fn adapt_interval(&self) -> f64 {
        match self.cfg.signal_adapt_min {
            Some(m) if m <= 0.0 => f64::INFINITY,
            Some(m) => m * 60.0,
            None => ADAPT_INTERVAL_S,
        }
    }

    fn standing_on(&self, l: usize) -> u32 {
        let base = self.topo.lane_base[l] as usize;
        (base..base + self.topo.nlanes(l))
            .map(|i| self.lanes[i].iter().filter(|&&id| {
                let veh = &self.vehs[id as usize];
                veh.v < 2.0 && (veh.next().is_some() || veh.end_link != Some(l as u32))
            }).count() as u32)
            .sum()
    }

    /// Standing vehicles waiting for the end of link `l`, including the queue that has spilled back onto the links feeding it (up to
    /// `ADAPT_SPILL_HOPS` links upstream). A queue that reaches the start of a link continues onto the link feeding it; at an unsignalized
    /// merge every feeding link counts, because their standing vehicles wait for the same downstream link (the queue on an off-ramp that
    /// merges with a street ahead of the signal is demand the signal has not served).
    fn standing_queue(&self, l: usize) -> u32 {
        let mut total = self.standing_on(l);
        let mut frontier = vec![l];
        for _ in 0..ADAPT_SPILL_HOPS {
            let mut next = Vec::new();
            for &cur in &frontier {
                let from = self.topo.link_from[cur] as usize;
                let tail = (0..self.topo.nlanes(cur)).map(|k| self.queue_extent(cur, k)).fold(0.0, f32::max);
                if tail < self.topo.stop_pos[cur] - 10.0 || self.topo.ins[from].is_empty() {
                    continue;
                }
                if self.topo.ins[from].len() != 1 && (self.eff.ctrl[from] == Control::Signal || self.topo.outs[from].len() != 1) {
                    continue;
                }
                for &i in &self.topo.ins[from] {
                    total += self.standing_on(i as usize);
                    next.push(i as usize);
                }
            }
            if next.is_empty() {
                break;
            }
            frontier = next;
        }
        total
    }

    /// Measure each signalized approach over the last window (stop-line crossings plus the change of its overflow queue, the vehicles
    /// still standing when its green ended, and that queue itself as demand the signal did not serve), smooth it, and let every signal
    /// recompute its Webster splits.
    fn adapt_signals(&mut self) {
        self.adapt_signals_over(self.adapt_interval());
    }

    /// `adapt_signals` for measurements gathered over `window` s. The overflow queue is the residual queue at the end of green, sampled
    /// at the same point of every cycle, so where the window ends in the cycle does not bias the measure (ASSUMPTION: no entry in
    /// docs/references.md gives the overflow-queue term; [Webster1958] is the cycle and split method it feeds). The measure stays a
    /// workload (record step M): the arrivals between the two samples that bracket the window, by conservation, plus the queue left
    /// over.
    fn adapt_signals_over(&mut self, window: f64) {
        self.next_adapt_t = self.t + self.adapt_interval();
        for l in 0..self.topo.n_links {
            let n = self.topo.link_to[l] as usize;
            if self.eff.ctrl[n] != Control::Signal {
                continue;
            }
            let (r0, r1) = (self.win_r0[l] as i64, self.overflow[l] as i64);
            let arrivals = (self.win_exit[l] as i64 + r1 - r0).max(0) + r1;
            let meas = arrivals as f32 * (3600.0 / window as f32);
            self.adapt_flow[l] = ADAPT_SMOOTH * meas + (1.0 - ADAPT_SMOOTH) * self.adapt_flow[l];
            self.win_r0[l] = self.overflow[l];
            self.win_exit[l] = 0;
        }
        let flow = std::mem::take(&mut self.adapt_flow);
        self.eff.adapt_signals(&self.topo, &self.net, &flow, self.t);
        self.adapt_flow = flow;
    }

    fn update_signals(&mut self) {
        for i in 0..self.signal_nodes.len() {
            let n = self.signal_nodes[i];
            self.eff.sig[n].as_mut().unwrap().roll(self.t);
            let p = self.eff.sig[n].as_ref().unwrap();
            let tc = p.cycle_time(self.t);
            for (ph, links) in p.links.iter().enumerate() {
                for &l in links {
                    if p.links[..ph].iter().any(|g| g.contains(&l)) {
                        continue;
                    }
                    // An approach in two phases (observed lead-lag) shows the better of the two states; seconds since green and
                    // clearance come from the phase whose green ended last.
                    let (mut st, mut since, mut clear) = (3u8, f32::MAX, 0.0f32);
                    for (q, g) in p.links.iter().enumerate().skip(ph) {
                        if g.contains(&l) {
                            let (s, x) = p.phase_status(q, tc);
                            if s < st || (s == st && x < since) {
                                (st, since, clear) = (s, x, p.clearance(q));
                            }
                        }
                    }
                    let l = l as usize;
                    let was = self.sig_state[l];
                    if st == 1 && was != 1 {
                        self.sneak[l] = 0;
                    }
                    if was == 1 && st != 1 {
                        let q = self.standing_queue(l);
                        self.overflow[l] = q;
                    }
                    self.sig_state[l] = st;
                    self.sig_since[l] = since;
                    self.sig_clear[l] = clear;
                }
            }
        }
    }

    // ------------------------------------------------------------------ demand and spawning

    fn schedule_arrival(&mut self, flow: usize) {
        let time = self.flows[flow].next_t;
        if time.is_finite() {
            self.arrivals.push(Reverse(((time / DT).ceil() as i64, flow)));
        }
    }

    /// Every event within a step [t, t + DT) is stamped t. A requested arrival becomes eligible to enter at the first step that starts at or
    /// after it, so arrival <= entry <= completion; the trip time counts from the requested arrival, so waiting to enter is included.
    fn generate_arrivals(&mut self) {
        let step = (self.t / DT) as i64;
        while let Some(&Reverse((due, fi))) = self.arrivals.peek() {
            if due > step {
                break;
            }
            self.arrivals.pop();
            while self.flows[fi].next_t <= self.t {
                let live = self.live_curbs(self.flows[fi].curbs);
                let f = &mut self.flows[fi];
                let t_arr = f.next_t;
                f.next_t += f.rng.exp(f.rate);
                if f.mode == FlowMode::Pedestrian {
                    let (o, d) = (f.origin, f.dest);
                    let (v, gap_f) = (ped::sample_speed(&mut f.rng), ped::sample_gap(&mut f.rng));
                    let uid = self.uid_next;
                    self.uid_next += 1;
                    self.spawn_ped(uid, o, d, t_arr, v, gap_f);
                    continue;
                }
                if f.mode == FlowMode::Bicycle {
                    let drv = Drv::bike(&mut f.rng);
                    let v0_abs = bike_speed(&mut f.rng);
                    let trip = Trip { curbs: Curbs::default(), v0_abs, uid: self.uid_next, origin: f.origin, dest: f.dest, t_arr, through: false, intent: NO_INTENT, noise_seed: NO_NOISE, drv, vplan: NO_PLAN };
                    self.uid_next += 1;
                    let origin = trip.origin as usize;
                    if self.bike_backlog[origin].is_empty() {
                        self.pending_bike_origins.push(origin);
                    }
                    self.bike_backlog[origin].push_back(trip);
                    continue;
                }
                let drv = Drv::sample(&mut f.rng);
                let noise_seed = f.rng.u32() & 0x7FFF_FFFF;
                let trip = Trip {
                    curbs: live,
                    v0_abs: 0.0,
                    uid: self.uid_next,
                    origin: f.origin,
                    dest: f.dest,
                    t_arr,
                    through: f.through,
                    intent: f.intent,
                    noise_seed,
                    drv,
                    vplan: f.vplan,
                };
                self.uid_next += 1;
                if !trip.through && trip.t_arr >= 0.0 {
                    self.st.resident.request(&trip);
                }
                self.trace_request(fi, &trip);
                let origin = trip.origin as usize;
                if self.backlog[origin].is_empty() {
                    self.pending_origins.push(origin);
                }
                self.backlog[origin].push_back(trip);
            }
            self.schedule_arrival(fi);
        }
    }

    /// Room at the start of a lane less the vehicles already crossing the upstream node toward it, each taking its length plus 2 m
    /// (s0 of [Treiber2014]): what a driver choosing among lanes sees. Used to rank lanes only; admission still needs `lane_room_ahead`.
    fn lane_rank_room(&self, l: u32, lane: usize, room: f32) -> f32 {
        if self.cfg.junction_recovery == JunctionRecovery::Historical {
            return room;
        }
        let idx = self.topo.qidx(l as usize, lane);
        room - self.transit[self.topo.link_from[l as usize] as usize]
            .iter()
            .filter(|tr| tr.to_link == l && self.topo.qidx(l as usize, tr.lane as usize) == idx)
            .map(|tr| self.vehs[tr.veh as usize].drv.len + 2.0)
            .sum::<f32>()
    }

    fn best_lane(&self, link: u32, lanes: std::ops::Range<usize>, need: f32, horizon: f32, crossing: Cross) -> Option<usize> {
        let mut best = None;
        for lane in lanes {
            let room = self.lane_room_cross(link, lane, horizon, crossing);
            if room >= need {
                let rank = self.lane_rank_room(link, lane, room);
                if best.map_or(true, |(prior, _)| rank > prior + 1e-4) {
                    best = Some((rank, lane));
                }
            }
        }
        best.map(|(_, lane)| lane)
    }

    /// `lane_room_ahead` for a vehicle about to cross the upstream node (`x`): a vehicle already crossing toward the lane from another
    /// approach lane counts as the lane's tail at the point it will have reached when this one emerges (its exit speed held from its own
    /// emergence), so two vehicles do not start toward one lane side by side; a lane drop passes them in turn, as a zipper merge (ASSUMPTION).
    /// Vehicles from the same approach lane are already spaced by their queue.
    fn lane_room_cross(&self, l: u32, lane: usize, horizon: f32, x: Cross) -> f32 {
        let r = self.lane_room_ahead(l, lane, horizon);
        if x.t <= 0.0 || self.cfg.junction_recovery == JunctionRecovery::Historical {
            return r;
        }
        let idx = self.topo.qidx(l as usize, lane);
        self.transit[self.topo.link_from[l as usize] as usize]
            .iter()
            .filter(|tr| tr.to_link == l && tr.t_left > 0.0 && tr.from_q != x.src && self.topo.qidx(l as usize, tr.lane as usize) == idx)
            .map(|tr| (x.t - tr.t_left) * tr.v_exit - self.vehs[tr.veh as usize].drv.len)
            .fold(r, f32::min)
    }

    fn lane_room(&self, l: u32, lane: usize) -> f32 {
        self.lane_room_ahead(l, lane, 0.0)
    }

    /// Room at the start of a lane, projecting the tail vehicle forward `horizon` s at its current speed (crossing a node takes
    /// a few seconds, during which a moving leader opens up the gap; a standing queue gains nothing).
    /// A vehicle that has finished crossing the upstream node toward this lane but is held at its entry by a full lane stands at the
    /// entry: the lane has no room until it moves on (not under `JunctionRecovery::Historical`, where any number of vehicles could cross
    /// toward a full lane and wait in the node).
    fn lane_room_ahead(&self, l: u32, lane: usize, horizon: f32) -> f32 {
        let idx = self.topo.qidx(l as usize, lane);
        let tail = match self.lanes[idx].back() {
            Some(&v) => {
                let v = &self.vehs[v as usize];
                v.pos - v.drv.len + v.v * horizon
            }
            None => self.topo.length[l as usize],
        };
        if self.cfg.junction_recovery != JunctionRecovery::Historical
            && self.transit[self.topo.link_from[l as usize] as usize].iter().any(|tr| tr.t_left <= 0.0 && tr.to_link == l && self.topo.qidx(l as usize, tr.lane as usize) == idx)
        {
            return 0.0;
        }
        tail - self.topo.emerge_pos[l as usize]
    }

    /// Room needed on a link before another vehicle may be admitted. Very short links (junction fragments) cannot offer
    /// ROOM_MIN; the requirement scales down to their usable length.
    fn room_need(&self, l: usize) -> f32 {
        ROOM_MIN.min(0.6 * (self.topo.length[l] - self.topo.emerge_pos[l]))
    }

    /// Length (m) of the standing queue at the tail of lane `k` of link `l`, measured back from the stop line.
    fn queue_extent(&self, l: usize, k: usize) -> f32 {
        match self.lanes[self.topo.lane_base[l] as usize + k].back() {
            Some(&v) => {
                let v = &self.vehs[v as usize];
                if v.v < 2.0 {
                    (self.topo.stop_pos[l] - (v.pos - v.drv.len)).max(0.0)
                } else {
                    0.0
                }
            }
            None => 0.0,
        }
    }

    /// A marked turn lane is part of the street. An assumed short pocket serves only a signal.
    fn pocket_active(&self, l: usize) -> bool {
        self.topo.left_marked[l] || (self.topo.pocket[l] && self.eff.ctrl[self.topo.link_to[l] as usize] == Control::Signal)
    }

    /// Can a left-turner enter the pocket of link `l` now? Storage is limited to POCKET_VEH vehicles, and a standing
    /// queue in the inner through lane longer than the pocket blocks its entrance (ASSUMPTION).
    fn pocket_open(&self, l: usize, need: f32, horizon: f32, x: Cross) -> bool {
        if !self.pocket_active(l) {
            return false;
        }
        let main = self.topo.nmain[l];
        if self.topo.left_marked[l] {
            return self.lane_room_cross(l as u32, main, horizon, x) >= need;
        }
        self.lanes[self.topo.lane_base[l] as usize + main].len() < POCKET_VEH
            && self.lane_room_cross(l as u32, main, horizon, x) >= need
            && self.queue_extent(l, 0) <= POCKET_LEN
    }

    /// The turn a driver entering link `l` sorts for, with `route` the links after `l`: the first left or right turn at a link end that
    /// offers a choice, within `LANE_LOOKAHEAD_M` beyond the end of `l`. A link end with one movement (a ramp joining a street, a bend) says
    /// nothing about lanes, so the search goes on past it. None when the next choice is to go straight on or lies further away.
    fn lane_hint(&self, l: u32, route: &[u32]) -> Option<u8> {
        let (mut cur, mut dist) = (l, 0.0f32);
        for &nx in route {
            let m = self.topo.find_mv(cur, nx)?;
            let kind = self.topo.mvs[m as usize].kind;
            let choice = self.topo.has_turn_choice[cur as usize];
            if choice || cur == l && LANE_LOOKAHEAD_M <= 0.0 {
                return if kind == K_LEFT || kind == K_RIGHT || cur == l { Some(kind) } else { None };
            }
            dist += self.topo.length[nx as usize];
            if dist > LANE_LOOKAHEAD_M {
                return if cur == l { Some(kind) } else { None };
            }
            cur = nx;
        }
        None
    }

    /// Lane choice on entering link `l` for a vehicle whose next movement at its far end has kind `kind` [None = unknown/through].
    /// Left-turners use the left lane (or the pocket), right-turners the right lane, through traffic the lane with most room.
    /// Falls back to any lane with room. None only if no lane has room.
    fn pick_lane(&self, l: u32, kind: Option<u8>, after: Option<u32>, horizon: f32, x: Cross) -> Option<usize> {
        let lu = l as usize;
        let main = self.topo.nmain[lu];
        let need = self.room_need(lu);
        if main == 1 && !self.topo.pocket[lu] {
            return (self.lane_room_cross(l, 0, horizon, x) >= need).then_some(0);
        }
        let movement = after.and_then(|b| self.topo.find_mv(l, b));
        if let Some(m) = movement {
            let (lo, hi) = self.topo.fork_band[m as usize];
            if hi != 255 {
                return self.best_lane(l, lo as usize..(hi as usize).min(main), need, horizon, x);
            }
        }
        if movement.is_some_and(|m| self.topo.mvs[m as usize].kind == K_LEFT) {
            if self.pocket_open(lu, need, horizon, x) {
                return Some(main);
            }
            if self.topo.left_marked[lu] {
                return None;
            }
        }
        if main >= 2 {
            let pref = match kind {
                Some(K_LEFT) => Some(0),
                Some(K_RIGHT) => Some(main - 1),
                _ => None,
            };
            if let Some(k) = pref {
                if self.lane_room_cross(l, k, horizon, x) >= need {
                    return Some(k);
                }
                // A driver sorting for a turn keeps to that side of the road: the left (right) half of the lanes, the middle lane of an odd
                // number included. With no room there the driver waits and the lanes of the other side stay open for the others.
                let half = (main + 1) / 2;
                let (lo, hi) = if kind == Some(K_LEFT) { (0, half) } else { (main - half, main) };
                return self.best_lane(l, lo..hi, need, horizon, x);
            }
        }
        self.best_lane(l, 0..main, need, horizon, x)
    }

    fn receiving_lane(&self, veh: &Veh, link: u32, crossing: Cross) -> Option<usize> {
        let route = &veh.route[(veh.ridx as usize + 1).min(veh.route.len())..];
        let hint = if veh.kind == KIND_CAR && self.topo.nmain[link as usize] > 1 { self.lane_hint(link, route) } else { None };
        self.pick_lane_for(veh.kind, link, hint, route.first().copied(), NODE_CROSS_S, crossing)
    }

    /// Kind of the movement from link `from` onto `to`, if the pair exists.
    fn mv_kind(&self, from: u32, to: Option<u32>) -> Option<u8> {
        let m = self.topo.find_mv(from, to?)?;
        Some(self.topo.mvs[m as usize].kind)
    }

    fn alloc_veh(&mut self) -> u32 {
        self.n_alive += 1;
        if let Some(id) = self.free.pop() {
            id
        } else {
            self.vehs.push(Veh::blank());
            (self.vehs.len() - 1) as u32
        }
    }

    fn remove_vehicle(&mut self, id: u32) {
        let node;
        let bike;
        let uid;
        {
            let v = &mut self.vehs[id as usize];
            if !v.alive {
                return;
            }
            bike = v.kind == KIND_BIKE;
            v.alive = false;
            uid = v.uid;
            v.route.clear();
            node = self.topo.link_to[v.link as usize] as usize;
        }
        if self.vehs[id as usize].registered {
            self.awsc[node].retain(|&x| x != id);
            self.vehs[id as usize].registered = false;
        }
        self.free.push(id);
        if bike {
            self.n_bike -= 1;
        } else {
            self.n_alive -= 1;
            if self.trace.is_some() {
                self.trace_removed(uid);
            }
        }
    }

    /// Speed at which a vehicle with parameters `drv` can be inserted at the start of lane `lane` of link `b`: the highest speed up to its
    /// desired speed whose IDM desired gap s*(v, v - leader speed) fits the free room, so a free link accepts up to its car-following
    /// capacity (a fixed entry speed capped every gate near 1,500 veh/h). None while even the slowest entry (1 m/s) does not fit.
    fn entry_speed(&self, b: u32, lane: usize, drv: &Drv) -> Option<f32> {
        let room = self.lane_room(b, lane);
        if room < self.room_need(b as usize) {
            return None;
        }
        let v0 = self.eff.limit[b as usize] * drv.fcomp;
        let vl = match self.lanes[self.topo.qidx(b as usize, lane)].back() {
            Some(&l) => self.vehs[l as usize].v,
            None => return Some(v0),
        };
        let root = drv.braking_denom;
        // Wait until the vehicle can enter at least as fast as its leader, so a slow leader does not make every follower enter slowly.
        let target = v0.min(vl).max(1.0);
        let mut v = v0;
        while v >= target {
            if drv.s0 + v * drv.t_hw + (v * (v - vl) / root).max(0.0) <= room {
                return Some(v);
            }
            v -= 0.5;
        }
        if target <= 1.0 {
            Some(1.0)
        } else {
            None
        }
    }

    /// Position along link `l` at which trip `uid` starts (`END_ORIGIN`) or ends (`END_DEST`) when that end is local (not a gate): between
    /// `MID_BLOCK_LO` and 1 - `MID_BLOCK_LO` of the room between the junctions, fixed per trip, link and end, so a reset or a paired
    /// scenario puts the trip at the same places. None on a block shorter than `MID_BLOCK_MIN_M`.
    fn mid_block_pos(&self, uid: u32, l: usize, end: u32) -> Option<f32> {
        let (emerge, stop) = (self.topo.emerge_pos[l], self.topo.stop_pos[l]);
        if stop - emerge < MID_BLOCK_MIN_M {
            return None;
        }
        let u = hash32(uid, l as u32 ^ 0x4D49_4442 ^ end.wrapping_mul(0x9E37_79B9)) as f32 / u32::MAX as f32;
        Some(emerge + (stop - emerge) * (MID_BLOCK_LO + (1.0 - 2.0 * MID_BLOCK_LO) * u))
    }

    /// Entry and exit positions of a local trip that starts and ends on link `l` (ASSUMPTION: the two drawn positions are used in driving
    /// order, the upstream one as the entry, so the exit is never behind the entry on the one-way direction of the link).
    fn one_link_ends(&self, uid: u32, l: usize) -> Option<(f32, f32)> {
        let (o, e) = (self.mid_block_pos(uid, l, END_ORIGIN)?, self.mid_block_pos(uid, l, END_DEST)?);
        Some((o.min(e), o.max(e)))
    }

    /// Free-flow reference time of the part of link `l` from `a` to `b` (the part between its junctions that the trip drives), at the
    /// driver's desired speed, plus the hump allowance of the humps in that part.
    fn link_ff_part(&self, l: usize, fcomp: f32, a: f32, b: f32) -> f32 {
        let (a, b) = (a.max(self.topo.emerge_pos[l]), b.min(self.topo.stop_pos[l]));
        if b <= a {
            return 0.0;
        }
        let humps = self.eff.humps[l].iter().filter(|&&h| h >= a && h < b).count();
        (b - a) / (self.eff.limit[l] * fcomp) + HUMP_FF_PENALTY * humps as f32
    }

    /// Free-flow reference time through movement `mv` at the driver's desired speed: the movement's free-flow time `mv_ff` is at the turn
    /// speed or the lower of the two links' limits; a driver whose desired speed is `fcomp` times the limit crosses no faster than the
    /// turn speed allows.
    fn mv_ff_for(&self, mv: u32, fcomp: f32) -> f32 {
        let m = &self.topo.mvs[mv as usize];
        let (vt, vlim) = (self.eff.mv_vturn[mv as usize], self.eff.limit[m.a as usize].min(self.eff.limit[m.b as usize]));
        let len = self.eff.mv_ff[mv as usize] * vt.min(vlim);
        len / vt.min(vlim * fcomp).max(0.1)
    }

    /// Motion statistics of motor vehicle `vid` on link `l` for a step part of `w` s in which it drove `dist` m and ended at speed `v`.
    fn account_motion(&mut self, vid: u32, l: usize, dist: f32, v: f32, w: f64) {
        self.vehs[vid as usize].dist_m += dist;
        if self.vehs[vid as usize].kind == KIND_BIKE {
            return;
        }
        let wf = w as f32;
        let bi = l * NBINS + self.cur_bin;
        if v < 1.0 {
            self.d_link_stopped[l] += wf;
        }
        self.d_link_delay[l] += wf * (1.0 - v / self.eff.limit[l]).max(0.0);
        self.bin_vt[bi] += wf;
        self.bin_vs[bi] += v * wf;
        if self.t >= 0.0 {
            self.cum[l][2] += wf;
            self.cum[l][3] += v * wf;
        }
        let st = &mut self.st;
        st.veh_m += dist as f64;
        let through = self.vehs[vid as usize].through;
        if self.topo.is_local[l] {
            st.local_veh_m += dist as f64;
            if through {
                st.ct_veh_m += dist as f64;
            }
        }
        if self.topo.is_res_study[l] {
            st.safety_t += w;
            st.safety_vs += v as f64 * w;
            if v > MPH20 {
                st.above20 += w;
            }
            if v > MPH25 {
                st.above25 += w;
            }
            let hb = ((v / 0.25) as usize).min(HIST_BINS - 1);
            st.hist[hb] += w;
        }
        if self.topo.is_arterial[l] {
            st.art_t += w;
            st.art_vs += v as f64 * w;
        }
    }

    /// Can a vehicle with parameters `drv` pull out from the curb into lane `lane` of link `b` at `pos`, from a standstill? The gap rule is
    /// the one of gate insertion (`entry_speed`), applied to both neighbors: the IDM desired gap [Treiber2000] of the entering vehicle to
    /// its leader and of the follower to the entering vehicle. Returns the index in the lane queue at which the vehicle goes.
    fn curb_gap(&self, b: u32, lane: usize, pos: f32, drv: &Drv) -> Option<usize> {
        let q = &self.lanes[self.topo.qidx(b as usize, lane)];
        let at = q.iter().position(|&x| self.vehs[x as usize].pos < pos).unwrap_or(q.len());
        if at > 0 {
            let lead = &self.vehs[q[at - 1] as usize];
            if lead.pos - lead.drv.len - pos < drv.s0 {
                return None;
            }
        }
        if let Some(&f) = q.get(at) {
            let fo = &self.vehs[f as usize];
            let need = fo.drv.s0 + fo.v * fo.drv.t_hw + fo.v * fo.v / fo.drv.braking_denom;
            if pos - drv.len - fo.pos < need {
                return None;
            }
        }
        Some(at)
    }

    /// Gate queue of a trip: its first link and, where that link forks into branches with lanes of their own, the lanes of its branch.
    fn spawn_key(&self, first: u32, next: Option<u32>) -> (u32, u32) {
        let band = next.and_then(|a| self.topo.find_mv(first, a)).map(|m| self.topo.fork_band[m as usize]).filter(|&(_, hi)| hi != 255);
        (first, band.map_or(u32::MAX, |(lo, hi)| (lo as u32) << 8 | hi as u32))
    }

    fn try_spawns(&mut self) {
        let mut origins = std::mem::take(&mut self.pending_origins);
        origins.sort_unstable();
        for &n in &origins {
            let (mut spawned, mut idx, mut examined) = (0, 0, 0);
            // Blocked (first link, fork branch) pairs: where the first link forks into straight-ahead branches with lanes of their own (`fork_band`),
            // a trip waits only behind trips bound for the same branch (`SPAWN_SCAN`). A planned trip behind a blocked pair is passed over without
            // counting toward the scan.
            let mut blocked: Vec<(u32, u32)> = Vec::new();
            // ASSUMPTION: at most 4 trips enter the network per node per step (a gate stands for a multilane road with side-by-side arrivals); no source.
            while spawned < 4 && examined < SPAWN_SCAN {
                let Some(trip) = self.backlog[n].get(idx) else { break };
                let (dest, seed, tuid) = (trip.dest, trip.noise_seed, trip.uid);
                let (vplan, curbs) = (trip.vplan, trip.curbs);
                if !blocked.is_empty() {
                    if let Some((_, first, r)) = self.spawn_cache.get(&tuid) {
                        if blocked.contains(&self.spawn_key(*first, r.first().copied())) {
                            idx += 1;
                            continue;
                        }
                    }
                }
                examined += 1;
                let mut route = std::mem::take(&mut self.scratch);
                route.clear();
                let planned = if let Some((via, first, r)) = self.spawn_cache.get(&tuid) {
                    route.extend_from_slice(r);
                    Some((*via, *first))
                } else {
                    self.car_path(n as u32, dest, curbs, seed, vplan, &mut route).map(|via| {
                        let first = route.remove(0);
                        self.spawn_cache.insert(tuid, (via, first, route.clone()));
                        (via, first)
                    })
                };
                let Some((via, b)) = planned else {
                    self.scratch = route;
                    if let Some(t) = self.backlog[n].remove(idx) {
                        self.trace_end(t.uid, trace::ST_UNROUTABLE);
                    }
                    self.st.unroutable += 1;
                    continue;
                };
                let key = self.spawn_key(b, route.first().copied());
                if blocked.contains(&key) {
                    self.scratch = route;
                    idx += 1;
                    continue;
                }
                let drv = self.backlog[n][idx].drv;
                // A trip that starts at a gate enters at the start of its first link. A local trip pulls out from the curb along the block.
                let uid = self.backlog[n][idx].uid;
                let last = route.last().copied().unwrap_or(b);
                let (mid, end) = self.curb_positions(uid, curbs, b, last);
                let entry = match mid {
                    Some(pos) => {
                        let lane = self.topo.nmain[b as usize] - 1;
                        self.curb_gap(b, lane, pos, &drv).map(|at| (lane, 0.0, pos, Some(at)))
                    }
                    None => self.pick_lane(b, self.lane_hint(b, &route), route.first().copied(), 0.0, NO_CROSS).and_then(|lane| self.entry_speed(b, lane, &drv).map(|v| (lane, v, self.topo.emerge_pos[b as usize], None))),
                };
                let Some((lane, v_ins, pos_ins, at)) = entry else {
                    self.scratch = route;
                    blocked.push(key);
                    idx += 1;
                    continue;
                };
                spawned += 1;
                let trip = self.backlog[n].remove(idx).unwrap();
                self.spawn_cache.remove(&trip.uid);
                let id = self.alloc_veh();
                let guided = self.is_guided(trip.noise_seed);
                let veh = &mut self.vehs[id as usize];
                let mut old = std::mem::replace(&mut veh.route, route);
                old.clear();
                self.scratch = old;
                let mut trail = std::mem::take(&mut veh.trail);
                trail.clear();
                *veh = Veh {
                    alive: true,
                    uid: trip.uid,
                    link: b,
                    lane: lane as u8,
                    pos: pos_ins,
                    v: v_ins,
                    mid_start: at.is_some(),
                    ff_from: pos_ins,
                    end_pos: end.unwrap_or(f32::NAN),
                    end_link: end.map(|_| last),
                    t_ins: self.t,
                    entry_pos: pos_ins,
                    drv: trip.drv,
                    origin: trip.origin,
                    dest: trip.dest,
                    through: trip.through,
                    intent: trip.intent,
                    via,
                    vplan,
                    noise_seed: trip.noise_seed,
                    route: std::mem::take(&mut veh.route),
                    trail,
                    guided,
                    last_switch_t: self.t,
                    t_depart: trip.t_arr,
                    t_enter: self.t,
                    ..Veh::blank()
                };
                let idx = self.topo.lane_base[b as usize] as usize + lane;
                match at {
                    Some(i) => self.lanes[idx].insert(i, id),
                    None => self.lanes[idx].push_back(id),
                }
                set_bit(&mut self.link_active, b as usize);
                self.st.spawned += 1;
                if at.is_none() {
                    self.record_link_start(id, b);
                }
                self.sl_enter(id, b);
                self.trace_enter(self.vehs[id as usize].uid, b);
            }
        }
        origins.retain(|&n| !self.backlog[n].is_empty());
        self.pending_origins = origins;
    }

    // ------------------------------------------------------------------ node permission

    fn eval_heads(&mut self, occupied: &[usize]) {
        let nl = occupied.len();
        let rev = self.step_n % 2 == 1;
        for i in 0..nl {
            let l = occupied[if rev { nl - 1 - i } else { i }];
            let nlanes = self.topo.nlanes(l);
            for k in 0..nlanes + self.bike_on as usize {
                let idx = self.topo.qidx(l, k);
                if let Some(&vid) = self.lanes[idx].front() {
                    self.eval_head(vid);
                }
            }
        }
    }

    fn eval_head(&mut self, vid: u32) {
        let (l, d, v) = {
            let veh = &self.vehs[vid as usize];
            (veh.link as usize, self.topo.stop_pos[veh.link as usize] - veh.pos, veh.v)
        };
        if d > DECISION_HORIZON {
            let veh = &mut self.vehs[vid as usize];
            veh.go = true;
            veh.go_rec = 0;
            veh.stop_t = 0.0;
            veh.wait_t = 0.0;
            veh.blocked_space = false;
            return;
        }
        let node = self.topo.link_to[l] as usize;
        let ctrl = self.eff.ctrl[node];
        // A driver who stopped in the queue rolls up to the line without a second full stop, so queued minor-street vehicles
        // depart at the HCM follow-up headway (3.3 to 4.0 s [HCM7]) instead of stopping again at the line.
        let rolling = self.vehs[vid as usize].queued && d < 8.0 && v < 3.0;
        let (stopped, waiting) = ((v < 0.2 && d < 5.0) || rolling, v < 0.2 && d < 8.0);
        let must_stop = self.eff.must_stop[l];
        {
            let veh = &mut self.vehs[vid as usize];
            // The completed stop holds while the driver rolls the last meters to the line.
            if stopped || (must_stop && veh.stop_t >= STOP_DWELL && d < 8.0) {
                veh.stop_t += DT as f32;
            } else {
                veh.stop_t = 0.0;
            }
            if waiting {
                veh.wait_t += DT as f32;
            } else {
                veh.wait_t = 0.0;
            }
        }
        if ctrl == Control::AllWayStop && stopped && !self.vehs[vid as usize].registered {
            self.vehs[vid as usize].registered = true;
            self.awsc[node].push(vid);
        }
        let (go, blocked, rec) = self.permission(vid, l, d, v, ctrl);
        self.vehs[vid as usize].go_rec = if go { rec } else { 0 };
        if rec != 0 && self.t >= 0.0 {
            for (i, a) in self.st.rec.iter_mut().enumerate() {
                if rec & (1 << i) != 0 {
                    a.invoked_s += DT;
                    if !go {
                        a.blocked_s += DT;
                    }
                }
            }
        }
        if self.ped_on && !go && self.vehs[vid as usize].ped_held == ped::NONE_XW {
            self.vehs[vid as usize].ped_held = self.ped_hold_xw(vid, l, ctrl);
        }
        if waiting && !go {
            self.d_node_wait[node] += DT as f32;
            if blocked {
                self.d_node_space[node] += DT as f32;
            }
        }
        let remove = {
            let veh = &mut self.vehs[vid as usize];
            veh.go = go;
            veh.blocked_space = blocked;
            blocked && veh.wait_t > GRIDLOCK_REMOVE_S
        } && !self.waits_on_motorway(vid, l);
        if remove {
            // Gridlock breaker: a vehicle waiting this long for downstream space is removed (counted).
            let idx = self.topo.qidx(l, self.vehs[vid as usize].lane as usize);
            self.lanes[idx].pop_front();
            let bike = self.vehs[vid as usize].kind == KIND_BIKE;
            self.remove_vehicle(vid);
            if !bike {
                self.st.gridlock_removed += 1;
                self.gridlock_log.push((l as u32, self.t));
            }
        }
    }

    /// Motorway-class link whose way forward is another motorway-class link (a ramp or the freeway stub feeding it): the
    /// vehicle waits instead of being removed, so the queue stays in the origin backlog and is metered at the ramp's discharge
    /// rate. `Config::motorway_gridlock_removal` turns this off.
    fn waits_on_motorway(&self, vid: u32, l: usize) -> bool {
        if self.cfg.motorway_gridlock_removal || self.net.links[l].class != RoadClass::Motorway {
            return false;
        }
        self.vehs[vid as usize].next().map_or(false, |b| self.net.links[b as usize].class == RoadClass::Motorway)
    }

    /// (may enter node now, blocked only by downstream space, recovery reasons invoked: see `conflict_free`)
    fn permission(&self, vid: u32, l: usize, d: f32, v: f32, ctrl: Control) -> (bool, bool, u8) {
        let veh = &self.vehs[vid as usize];
        let mut rtor = false;
        match ctrl {
            Control::Signal => {
                let st = self.sig_state[l];
                if st >= 2 && !self.sneaker(veh, l, d, v) {
                    // [Webster1958]-style dilemma rule: continue on yellow only if a comfortable stop is impossible.
                    if st == 3 || !(v * v / (2.0 * YELLOW_DECEL) > d) {
                        if st == 3 && self.rtor_candidate(veh, l) {
                            rtor = true;
                        } else {
                            return (false, false, 0);
                        }
                    }
                }
            }
            Control::AllWayStop | Control::TwoWayStop => {
                if self.eff.must_stop[l] && veh.stop_t < STOP_DWELL {
                    return (false, false, 0);
                }
            }
            _ => {}
        }
        let Some(b) = veh.next() else { return (true, false, 0) };
        let Some(mv) = self.topo.find_mv(l as u32, b) else { return (false, false, 0) };
        if !self.mv_allowed(veh.kind, mv) && !veh.replan {
            // Banned/closed after the plan was made; will be re-planned. Hold.
            return (false, false, 0);
        }
        let x = Cross { t: self.cross_profile(veh, l, mv, ctrl).2, src: self.topo.qidx(l, veh.lane as usize) as u32 };
        if self.receiving_lane(veh, b, x).is_none() {
            return (false, true, 0);
        }
        if self.ped_on && self.ped_block(veh, l as u32, b, ctrl) {
            return (false, false, 0);
        }
        let (ok, rec) = self.conflict_free(vid, mv, ctrl, rtor, x.t);
        (ok, false, rec)
    }

    /// Right turn on red after a stop (ASSUMPTION: permitted at every signal; the after-stop rule and yield duty are in CVC 21453 [CVC21453], only the 2010 text was read; see the validation
    /// notes of case b10): a car whose next movement is a right turn and that has stood at the line for `STOP_DWELL` may go on red
    /// when `conflict_free` finds a gap (it yields to every conflicting movement, critical gap `TC_MINOR_RIGHT`).
    fn rtor_candidate(&self, veh: &Veh, l: usize) -> bool {
        !self.cfg.no_right_turn_on_red
            && veh.kind == KIND_CAR
            && veh.stop_t >= STOP_DWELL
            && veh.next().and_then(|b| self.topo.find_mv(l as u32, b)).map_or(false, |m| self.topo.mvs[m as usize].kind == K_RIGHT)
    }

    /// Permissive-left "sneaker": a left-turner waiting at the stop line may clear in the clearance interval of the phase whose green
    /// it just lost (its yellow and all-red, `SigPlan::clearance`), up to SNEAKERS per cycle and approach [Fambro1991]. It waits at the
    /// line rather than inside the junction (ASSUMPTION; the count per cycle is what the capacity method uses). The in-node and
    /// opposing-flow conflict checks still apply, and `priority_free` makes it yield to every approach that has green.
    fn sneaker(&self, veh: &Veh, l: usize, d: f32, v: f32) -> bool {
        if self.sneak[l] >= SNEAKERS || self.sig_since[l] >= self.sig_clear[l] || d > 10.0 || v > 3.0 {
            return false;
        }
        veh.next().and_then(|b| self.topo.find_mv(l as u32, b)).map_or(false, |m| self.topo.mvs[m as usize].kind == K_LEFT)
    }

    /// Permissive lefts at signals by the queue-first gap model [Fambro1991] (`Config::queue_first_left`, default on).
    fn queue_first_left(&self) -> bool {
        self.cfg.queue_first_left != Some(false)
    }

    fn critical_gap(&self, mv: u32, ctrl: Control, gap_f: f32) -> f32 {
        let m = &self.topo.mvs[mv as usize];
        let base = match ctrl {
            Control::Signal => {
                if m.kind == K_LEFT {
                    if self.queue_first_left() { TC_PERMITTED_LEFT } else { TC_MAJOR_LEFT }
                } else {
                    TC_UNCONTROLLED
                }
            }
            Control::TwoWayStop => {
                if self.eff.minor[m.a as usize] {
                    match m.kind {
                        K_LEFT | K_UTURN => TC_MINOR_LEFT,
                        K_RIGHT => TC_MINOR_RIGHT,
                        _ => TC_MINOR_THROUGH,
                    }
                } else if m.kind == K_LEFT {
                    TC_MAJOR_LEFT
                } else {
                    TC_UNCONTROLLED
                }
            }
            _ => TC_UNCONTROLLED,
        };
        base * gap_f
    }

    /// Does movement `me` yield to movement `other` (given they conflict)?
    fn yields(&self, me: u32, other: u32, ctrl: Control) -> bool {
        let a = &self.topo.mvs[me as usize];
        let o = &self.topo.mvs[other as usize];
        match ctrl {
            Control::Signal => a.kind == K_LEFT && o.kind != K_LEFT,
            Control::TrafficCircle => self.eff.plevel[o.a as usize] < self.eff.plevel[a.a as usize],
            Control::TwoWayStop | Control::Uncontrolled => {
                let pm = self.eff.plevel[a.a as usize];
                let po = self.eff.plevel[o.a as usize];
                if po < pm {
                    return true;
                }
                if po > pm {
                    return false;
                }
                let rel = norm_angle(o.h_in - a.h_in);
                let opposite = rel.abs() > 2.4;
                if opposite {
                    if a.kind == K_LEFT && o.kind != K_LEFT {
                        return true;
                    }
                    if o.kind == K_LEFT && a.kind != K_LEFT {
                        return false;
                    }
                    return false;
                }
                // Right-before-left: yield to traffic approaching from the right.
                rel > 0.5 && rel < 2.6
            }
            _ => false,
        }
    }

    /// Does the vehicle crossing the node in `tr` still block movement `mv`, which would take `t_mine` s to cross? Crossing paths conflict
    /// only at a point: the entering vehicle may start once the crossing one will have cleared that point (tail included) by the time
    /// it gets there, `NODE_SAFE_S` to spare. A merge onto the same exit lane blocks until the vehicle has left the node. Holding every
    /// conflicting movement for the whole crossing (3 to 4 s from a standing start) cut stop-controlled and permissive-left capacity
    /// by a third. A vehicle held at the end of its path by a full exit stays where it is: it blocks every point its body still covers.
    fn transit_blocks(&self, mv: u32, tr: &Transit, circle: bool, t_mine: f32) -> bool {
        if !self.topo.conflicts(mv, tr.mv, circle) {
            return false;
        }
        let pos = self.topo.conflict_pos(mv, tr.mv, circle);
        if pos < 0.0 {
            return true;
        }
        let tail = self.vehs[tr.veh as usize].drv.len / self.topo.mvs[tr.mv as usize].len.max(4.0);
        let historical = self.cfg.junction_recovery == JunctionRecovery::Historical;
        if !historical && tr.t_left <= 0.0 && pos + tail > 1.0 {
            return true;
        }
        let elapsed = if historical { tr.t_total - tr.t_left } else { (tr.t_total - tr.t_left).min(tr.t_total) };
        let clear_in = (pos + tail) * tr.t_total - elapsed;
        if circle && !historical {
            // Gap acceptance at a circle entry: each circulating vehicle blocks the entry for t_c - t_f / 2 s, ending when its tail has
            // passed the entry, as in the Siegloch form of the single-lane entry model [Rodegerdts2007] (see `TC_CIRCLE`). One that will
            // pass later than that leaves room to enter ahead of it.
            return clear_in > 0.0 && clear_in < TC_CIRCLE - 0.5 * TF_CIRCLE;
        }
        let arrive = if circle { 0.0 } else { self.topo.conflict_pos(tr.mv, mv, false).max(0.0) * t_mine };
        clear_in > arrive - NODE_SAFE_S
    }

    /// Does any vehicle in the node block movement `mv` of vehicle `veh` (`transit_blocks`)?
    fn node_occupied(&self, mv: u32, ctrl: Control, t_mine: f32) -> bool {
        let node = self.topo.mvs[mv as usize].node as usize;
        let circle = ctrl == Control::TrafficCircle && !self.eff.ring_node[node];
        self.transit[node].iter().any(|tr| self.transit_blocks(mv, tr, circle, t_mine))
    }

    /// Physical, gap-acceptance, priority and FIFO check for movement `mv` of vehicle `vid`: (may enter, recovery reasons invoked).
    /// A reason (`REC_*`) is invoked when its wait threshold is reached and the ordinary rule refuses entry; when the result is true the
    /// entry depends on it. Courtesy and the yield fallback change priority only. Physical exclusion (`node_occupied`) holds whatever the
    /// wait, except under `JunctionRecovery::Historical`, which skips it after `CONFLICT_FALLBACK_S`.
    fn conflict_free(&self, vid: u32, mv: u32, ctrl: Control, rtor: bool, crossing_time: f32) -> (bool, u8) {
        let veh = &self.vehs[vid as usize];
        let node = self.topo.mvs[mv as usize].node as usize;
        let policy = self.cfg.junction_recovery;
        let mut rec = 0u8;
        if self.node_occupied(mv, ctrl, crossing_time) {
            if veh.wait_t < CONFLICT_FALLBACK_S {
                return (false, 0);
            }
            rec |= REC_BYPASS;
            if policy != JunctionRecovery::Historical {
                return (false, rec);
            }
        }
        if ctrl == Control::TrafficCircle && !self.eff.ring_node[node] {
            return (true, rec);
        }
        // Queue-first (`queue_first_left`, default): a permissive left at a signal gets no courtesy or yield fallback: its wait spans the red, and the opposing queue it would cut in
        // front of stands only because of it. Its way out is a gap after the opposing queue or the change interval, one or two vehicles
        // a cycle [FHWA-STM2008] 4.8.4, [Fambro1991].
        let permissive = self.queue_first_left() && ctrl == Control::Signal && !rtor && self.topo.mvs[mv as usize].kind == K_LEFT;
        let behavioral = policy != JunctionRecovery::NoBehavioral && !permissive;
        let courtesy = behavioral && veh.wait_t >= YIELD_COURTESY_S;
        if behavioral && veh.wait_t >= YIELD_FALLBACK_S {
            if !self.priority_free(vid, mv, ctrl, rtor, false).0 {
                rec |= if self.priority_free(vid, mv, ctrl, rtor, courtesy).0 { REC_COURTESY } else { REC_YIELD };
            }
            return (true, rec);
        }
        let (ok, used) = self.priority_free(vid, mv, ctrl, rtor, courtesy);
        if used {
            rec |= REC_COURTESY;
        }
        (ok, rec)
    }

    /// Approach-gap, priority and stop-order check of `conflict_free`: (may enter, entered only because `courtesy` let it pass a
    /// conflicting vehicle slower than `QUEUE_V`).
    fn priority_free(&self, vid: u32, mv: u32, ctrl: Control, rtor: bool, courtesy: bool) -> (bool, bool) {
        let veh = &self.vehs[vid as usize];
        let node = self.topo.mvs[mv as usize].node as usize;
        if ctrl == Control::AllWayStop {
            let mut used = false;
            for &w in &self.awsc[node] {
                if w == vid {
                    break;
                }
                let wv = &self.vehs[w as usize];
                if wv.blocked_space && wv.v < 0.2 {
                    continue;
                }
                if let Some(wb) = wv.next() {
                    if let Some(mw) = self.topo.find_mv(wv.link, wb) {
                        if self.topo.conflicts(mv, mw, false) {
                            if courtesy && wv.v < QUEUE_V {
                                used = true;
                                continue;
                            }
                            return (false, used);
                        }
                    }
                }
            }
            return (true, used);
        }
        // Turning on red yields to all conflicting approaches. For ordinary movements only
        // inspect approaches that can have priority under this node's effective control.
        // An entry on yellow or red (a sneaker, a car that cannot stop) yields to every conflicting movement of an approach that has green.
        let late = ctrl == Control::Signal && self.sig_state[self.topo.mvs[mv as usize].a as usize] >= 2;
        let approaches = if rtor || late { &self.topo.ins[node] } else { &self.yield_approaches[mv as usize] };
        let mut used = false;
        let tc = if rtor { TC_MINOR_RIGHT * veh.drv.gap_f } else { self.critical_gap(mv, ctrl, veh.drv.gap_f) };
        for &e in approaches {
            if e == veh.link {
                continue;
            }
            if ctrl == Control::Signal && self.sig_state[e as usize] == 3 {
                continue;
            }
            let nlanes = self.topo.nlanes(e as usize);
            for k in 0..nlanes + self.bike_on as usize {
                let q = &self.lanes[self.topo.qidx(e as usize, k)];
                // A lane whose head stands at the line with no room to leave is not coming: nobody waits for it.
                if q.front().map_or(false, |&h| self.vehs[h as usize].blocked_space && self.vehs[h as usize].v < 0.2) {
                    continue;
                }
                for &x in q.iter().take(4) {
                    let xv = &self.vehs[x as usize];
                    let dx = (self.topo.stop_pos[e as usize] - xv.pos).max(0.0) + (self.topo.length[e as usize] - self.topo.stop_pos[e as usize]).min(R_NODE as f32);
                    let tx = if ctrl == Control::Signal && self.queue_first_left() { approach_time(dx, xv.v, xv.drv.a, self.eff.limit[e as usize] * xv.drv.fcomp) } else { dx / xv.v.max(MIN_APPROACH_SPEED) };
                    if tx > tc {
                        break;
                    }
                    if ctrl == Control::Signal && self.sig_state[e as usize] == 2 && !(xv.v * xv.v / (2.0 * YELLOW_DECEL) > dx) {
                        continue; // opposing vehicle will stop for the yellow
                    }
                    let Some(xb) = xv.next() else { continue };
                    let Some(mx) = self.topo.find_mv(e, xb) else { continue };
                    if self.topo.conflicts(mv, mx, false) && (rtor || (late && self.sig_state[e as usize] == 1) || self.yields(mv, mx, ctrl)) {
                        // After `YIELD_COURTESY_S` a driver is let into a queue that crawls; a stream at speed still needs a real gap.
                        if courtesy && xv.v < QUEUE_V {
                            used = true;
                            continue;
                        }
                        return (false, used);
                    }
                }
            }
        }
        (true, used)
    }

    // ------------------------------------------------------------------ dynamics

    fn compute_accels(&mut self, occupied: &[usize]) {
        let lane_w = self.cfg.lane_width_m.unwrap_or(LANE_WIDTH_M) as f32;
        let Simulation { lanes, vehs, eff, topo, st, net, world, vuln, ped_on, bike_on, .. } = self;
        let mut ttc_new = 0u64;
        for &l in occupied {
            let nlanes = topo.nlanes(l);
            let stop_pos = topo.stop_pos[l];
            let limit = eff.limit[l];
            let humps = &eff.humps[l];
            let res = topo.is_res_study[l];
            let has_bikes = *bike_on && !lanes[topo.n_lanes + l].is_empty();
            let has_crossing = *ped_on && world.mid[l].iter().any(|&(_, id)| {
                let crossing = &world.xws[id as usize];
                crossing.waiting != 0 || crossing.crossing != 0
            });
            for k in 0..nlanes + *bike_on as usize {
                let q = &lanes[topo.qidx(l, k)];
                let mut leader = (f32::INFINITY, 0.0, NONE_UID);
                for (i, &vid) in q.iter().enumerate() {
                    let (lead_s, lead_v, lead_uid) = leader;
                    let ex = if has_bikes || has_crossing {
                        Ctx { topo, eff, net, lanes, vehs, world, ped_on: has_crossing, bike_on: has_bikes, lane_w }.extras(vid, l, k)
                    } else {
                        Extra { end_pass: vehs[vid as usize].passing != NONE_UID, ..Extra::default() }
                    };
                    let veh = &mut vehs[vid as usize];
                    if veh.frozen {
                        veh.acc = 0.0;
                        veh.v = 0.0;
                        leader = (veh.pos - veh.drv.len, 0.0, veh.uid);
                        continue;
                    }
                    leader = (veh.pos - veh.drv.len, veh.v, veh.uid);
                    if let (Some(xw), ped::NONE_XW) = (ex.ped_held, veh.ped_held) {
                        veh.ped_held = xw;
                    }
                    if let Some((uid, close)) = ex.begin_pass {
                        veh.passing = uid;
                        veh.pass_close = close;
                        veh.pass_scored = false;
                    }
                    if let Some((dv, speed)) = ex.score_pass {
                        veh.pass_scored = true;
                        // params::CLOSE_PASS_CLEAR_M is the 3 ft legal minimum [CVC21760]; the speed-difference threshold is an ASSUMPTION.
                        let close = veh.pass_close || dv > CLOSE_PASS_DV;
                        vuln.bike_pass(speed, close);
                    }
                    if ex.end_pass {
                        veh.passing = NONE_UID;
                    }
                    let kind = veh.kind;
                    let d = &veh.drv;
                    let mut v0 = if kind == KIND_BIKE { veh.v0_abs.min(limit.max(2.0)) } else { (limit * d.fcomp).max(1.0) };
                    let mut a_req = f32::INFINITY; // kinematic braking needed to meet a speed constraint ahead
                    // Speed humps slow cars, not cyclists.
                    let humps: &[f32] = if kind == KIND_BIKE { &[] } else { humps };
                    for &h in humps.iter() {
                        let dist = h - veh.pos;
                        if dist.abs() > HUMP_ZONE {
                            continue;
                        }
                        // Local desired-speed cap: decelerate at b to the crossing speed, accelerate at a after it.
                        let cap = if dist >= 0.0 {
                            (HUMP_V * HUMP_V + 2.0 * d.b * dist).sqrt()
                        } else {
                            (HUMP_V * HUMP_V + 2.0 * d.a * (-dist)).sqrt()
                        };
                        v0 = v0.min(cap);
                        if dist >= 0.0 && veh.v > HUMP_V {
                            let req = (veh.v * veh.v - HUMP_V * HUMP_V) / (2.0 * dist.max(0.5));
                            if req > 0.5 * d.b {
                                a_req = a_req.min(-req);
                            }
                        }
                    }
                    let (mut s, mut vl) = (f32::INFINITY, 0.0);
                    if i == 0 {
                        if let Some(b) = veh.next() {
                            if let Some(mv) = topo.find_mv(l as u32, b) {
                                let vt = if kind == KIND_BIKE { eff.bike_mv_vturn[mv as usize] } else { eff.mv_vturn[mv as usize] };
                                let dd = (stop_pos - veh.pos).max(0.0);
                                v0 = v0.min((vt * vt + 2.0 * d.b * dd).sqrt());
                                // Kinematic backstop only once the braking needed to reach the turn speed is noticeable. Applied at any
                                // distance it held every turning head vehicle to the turn speed for the whole link.
                                if veh.v > vt {
                                    let req = (veh.v * veh.v - vt * vt) / (2.0 * dd.max(0.5));
                                    if req > 0.5 * d.b {
                                        a_req = a_req.min(-req);
                                    }
                                }
                            }
                        }
                        if !veh.go {
                            s = stop_pos + d.s0 - veh.pos;
                        }
                    } else {
                        s = lead_s - veh.pos;
                        vl = lead_v;
                        let dv = veh.v - vl;
                        if dv > 0.0 && res && kind != KIND_BIKE {
                            let ttc = s / dv;
                            if ttc < TTC_THRESHOLD {
                                if veh.ttc_leader != lead_uid {
                                    veh.ttc_leader = lead_uid;
                                    ttc_new += 1;
                                }
                            } else if ttc >= TTC_CLEAR {
                                veh.ttc_leader = NONE_UID;
                            }
                        } else if dv <= 0.0 {
                            veh.ttc_leader = NONE_UID;
                        }
                    }
                    let mut acc = idm(veh.v, v0, s, veh.v - vl, d).min(a_req);
                    if let Some(so) = ex.obstacle {
                        acc = acc.min(idm(veh.v, v0, so, veh.v, d));
                    }
                    if let Some((gs, vb)) = ex.bike_lead {
                        acc = acc.min(idm(veh.v, v0, gs, veh.v - vb, d));
                    }
                    veh.acc = acc.max(-B_MAX);
                }
            }
        }
        st.ttc += ttc_new;
    }

    fn update_vehicles(&mut self, occupied: &[usize]) {
        let nl = occupied.len();
        let rev = self.step_n % 2 == 0;
        let dt = DT as f32;
        for i in 0..nl {
            let l = occupied[if rev { nl - 1 - i } else { i }];
            let nlanes = self.topo.nlanes(l);
            let stop_pos = self.topo.stop_pos[l];
            let has_midblock_crosswalk = self.ped_on && !self.world.mid[l].is_empty();
            for k in 0..nlanes + self.bike_on as usize {
                let qi = self.topo.qidx(l, k);
                let mut leader: Option<(f32, f32, f32)> = None; // pos, len, v
                let mut idx = 0usize;
                while idx < self.lanes[qi].len() {
                    let vid = self.lanes[qi][idx];
                    let (mut x, mut v, a) = {
                        let veh = &self.vehs[vid as usize];
                        (veh.pos, veh.v, veh.acc)
                    };
                    let x0 = x;
                    if !self.vehs[vid as usize].frozen {
                        // Ballistic update [Treiber2015] eq. 14-15.
                        if v + a * dt < 0.0 {
                            if a < 0.0 {
                                x += -v * v / (2.0 * a);
                            }
                            v = 0.0;
                        } else {
                            x += v * dt + 0.5 * a * dt * dt;
                            v += a * dt;
                        }
                    }
                    if let Some((lp, ll, lv)) = leader {
                        let maxx = lp - ll - MIN_GAP;
                        if x > maxx {
                            x = if maxx > x0 { maxx } else { x0 };
                            v = v.min(lv);
                            self.st.clamps += 1;
                        }
                    }
                    // The part of this step driven before reaching `end` (linear in time over the step), for a vehicle that leaves the link there.
                    let part = |end: f32| -> (f32, f64) {
                        let d = (end.min(x) - x0).max(0.0);
                        (d, if x > x0 { DT * (d / (x - x0)).min(1.0) as f64 } else { 0.0 })
                    };
                    {
                        // A trip whose destination is local leaves the road along its last block.
                        let veh = &self.vehs[vid as usize];
                        if veh.end_link == Some(l as u32) && x >= veh.end_pos && veh.kind == KIND_CAR && veh.next().is_none() {
                            let ex = veh.end_pos;
                            let (d, w) = part(ex);
                            self.account_motion(vid, l, d, v, w);
                            self.vehs[vid as usize].pos = ex;
                            self.vehs[vid as usize].v = v;
                            self.vehs[vid as usize].mid_start = true;
                            self.finish_trip(vid, qi, ex);
                            continue;
                        }
                    }
                    if idx == 0 {
                        if self.vehs[vid as usize].go && x >= stop_pos - 0.3 {
                            let (d, w) = part(stop_pos);
                            if self.vehs[vid as usize].next().is_none() {
                                self.account_motion(vid, l, d, v, w);
                                self.vehs[vid as usize].pos = x;
                                self.vehs[vid as usize].v = v;
                                if self.vehs[vid as usize].kind == KIND_CAR {
                                    self.record_stop_line(vid, l);
                                }
                                self.finish_trip(vid, qi, self.topo.length[l]);
                                leader = None;
                                continue;
                            }
                            self.vehs[vid as usize].pos = x;
                            self.vehs[vid as usize].v = v;
                            if self.begin_crossing(vid, l, qi) {
                                // Counted after the crossing starts, at the speed the vehicle reached the line with.
                                self.account_motion(vid, l, d, v, w);
                                leader = None;
                                continue;
                            }
                        }
                        if x > stop_pos {
                            x = stop_pos;
                            v = 0.0;
                        }
                    }
                    let dist = (x - x0).max(0.0);
                    {
                        let veh = &mut self.vehs[vid as usize];
                        veh.pos = x;
                        veh.v = v;
                        if idx > 0 && v < QUEUE_V {
                            veh.queued = true;
                        }
                    }
                    if has_midblock_crosswalk {
                        self.mid_block_passes(vid, l, x0, x, v);
                    }
                    self.account_motion(vid, l, dist, v, DT);
                    leader = Some((x, self.vehs[vid as usize].drv.len, v));
                    idx += 1;
                }
            }
        }
    }

    fn record_link_start(&mut self, vid: u32, l: u32) {
        self.d_link_start[l as usize] += 1;
        self.count_link_detector(vid, l, LinkDetector::Start);
    }

    fn record_stop_line(&mut self, vid: u32, l: usize) {
        self.count_link_detector(vid, l as u32, LinkDetector::Stop);
        self.count_paths(vid, l as u32, LinkDetector::Stop);
        self.d_stop_line[l] += 1;
        self.win_exit[l] += 1;
    }

    fn record_link_exit(&mut self, vid: u32, l: usize) {
        if self.vehs[vid as usize].kind == KIND_BIKE {
            return;
        }
        if self.trace.is_some() {
            self.trace_exit(self.vehs[vid as usize].uid, l);
        }
        let bi = l * NBINS + self.cur_bin;
        self.bin_flow[bi] += 1.0;
        if self.t >= 0.0 {
            self.cum[l][0] += 1.0;
        }
        self.d_link_exits[l] += 1;
        self.count_link_detector(vid, l as u32, LinkDetector::BlockUse);

        let veh = &mut self.vehs[vid as usize];
        let mut newly = false;
        if veh.through && self.topo.is_local[l] {
            self.bin_ct[bi] += 1.0;
            if self.t >= 0.0 {
                self.cum[l][1] += 1.0;
                if !veh.ct_counted {
                    veh.ct_counted = true;
                    newly = true;
                    self.st.ct_vehicles += 1;
                }
            }
        }
        if veh.mid_start {
            veh.mid_start = false;
        } else {
            self.tt_sum[l] += (self.t - veh.t_enter) as f32;
            self.tt_n[l] += 1;
        }
        if self.t >= 0.0 && self.vehs[vid as usize].ct_counted {
            self.tally_intent(vid, l, newly);
        }
    }

    /// Through car `vid` leaves link `l`. The first time it is counted (the moment `ct_vehicles` counts it) its intent gets one vehicle and
    /// every link it has entered so far; each later exit adds that link.
    fn tally_intent(&mut self, vid: u32, l: usize, newly: bool) {
        if self.vehs[vid as usize].intent == NO_INTENT {
            return;
        }
        if newly {
            let (slot, on) = self.classify_intent(vid);
            let veh = &mut self.vehs[vid as usize];
            veh.intent = slot;
            veh.on_ramp = on;
            *self.st.intent_trips.entry((slot, veh.origin, veh.dest)).or_insert(0.0) += 1.0;
        }
        let i = self.vehs[vid as usize].intent;
        let (slots, nl) = (self.demand.intents.len() + 1, self.topo.n_links);
        if self.st.intent_veh.is_empty() {
            self.st.intent_veh = vec![0; slots];
            self.st.intent_link = vec![0.0; slots * nl];
        }
        let base = i as usize * nl;
        if newly {
            self.st.intent_veh[i as usize] += 1;
            let trail = &self.vehs[vid as usize].trail;
            for &k in &trail[(self.vehs[vid as usize].trail_from as usize).min(trail.len())..] {
                self.st.intent_link[base + k as usize] += 1.0;
            }
            if trail.last() != Some(&(l as u32)) {
                self.st.intent_link[base + l] += 1.0;
            }
        } else {
            self.st.intent_link[base + l] += 1.0;
        }
    }

    /// Stride 4: intent slot, origin node, destination node, cumulative through vehicles counted since t = 0. Only nonzero entries.
    pub fn intent_trips(&self) -> Vec<f32> {
        self.st.intent_trips.iter().flat_map(|(&(s, o, d), &n)| [s as f32, o as f32, d as f32, n]).collect()
    }

    /// (counted through cars whose trip ended and that had planned an on-ramp, how many of them drove another route to the freeway or none).
    pub fn on_ramp_plan_check(&self) -> (u64, u64) {
        (self.st.on_ramp_checked, self.st.on_ramp_changed)
    }

    /// Stride 3: intent slot (the demand's intents in order, then "other"), link id, cumulative through vehicles that left the link since t = 0. Only nonzero entries.
    /// Divide by the elapsed hours (`metrics().time / 3600`) for vehicles an hour, the window the through-car figure uses.
    pub fn intent_links(&self) -> Vec<f32> {
        let nl = self.topo.n_links;
        let mut out = Vec::new();
        for (k, &c) in self.st.intent_link.iter().enumerate() {
            if c > 0.0 {
                out.extend_from_slice(&[(k / nl) as f32, (k % nl) as f32, c]);
            }
        }
        out
    }

    /// Trip `vid` ends at position `end` of its current link (the link's length for a trip that ends at a gate or junction).
    fn finish_trip(&mut self, vid: u32, qi: usize, end: f32) {
        let l = self.vehs[vid as usize].link as usize;
        if self.vehs[vid as usize].kind == KIND_BIKE {
            let tt = self.t - self.vehs[vid as usize].t_depart;
            self.st.bike_completed += 1;
            if !self.vehs[vid as usize].preplaced {
                self.st.bike_timed += 1;
                self.st.bike_tt_sum += tt;
            }
            self.lanes[qi].pop_front();
            self.remove_vehicle(vid);
            return;
        }
        self.record_link_exit(vid, l);
        let ff = {
            let v = &self.vehs[vid as usize];
            self.link_ff_part(l, v.drv.fcomp, v.ff_from, end)
        };
        let veh = &mut self.vehs[vid as usize];
        if veh.on_ramp != 0 {
            self.st.on_ramp_checked += 1;
            if !veh.trail.iter().any(|&k| self.link_on[k as usize] == veh.on_ramp) {
                self.st.on_ramp_changed += 1;
            }
        }
        veh.ff_sum += ff;
        let (origin, dest) = (veh.origin as usize, veh.dest as usize);
        let tt = self.t - veh.t_depart;
        let pre = veh.preplaced;
        let delay = tt - veh.ff_sum as f64;
        self.st.completed += 1;
        self.st.car_completed += 1;
        // A trip placed by initial loading began before time zero: its trip time and delay are partial, so only flows count it.
        if !pre {
            self.st.timed += 1;
            self.st.car_timed += 1;
            self.st.trip_time_sum += tt;
            self.st.delay_sum += delay;
            self.st.car_tt_sum += tt;
            if self.net.nodes[origin].in_study_area || self.net.nodes[dest].in_study_area {
                self.st.inside_n += 1;
                self.st.inside_tt_sum += tt;
                if veh.t_depart >= 0.0 {
                    self.st.resident.completed += 1;
                    self.st.resident.seconds += self.t;
                }
            }
        }
        if self.cfg.record_trips && !pre {
            let v = &self.vehs[vid as usize];
            self.trips.push(TripRecord { uid: v.uid, origin: v.origin, dest: v.dest, trail: v.trail.clone(), switches: v.switches, guided: v.guided });
            self.timings.push(TripTiming {
                uid: v.uid,
                origin: v.origin,
                dest: v.dest,
                t_arr: v.t_depart,
                t_ins: v.t_ins,
                t_done: self.t,
                entry_link: v.trail.first().copied().unwrap_or(v.link),
                entry_pos: v.entry_pos,
                exit_link: l as u32,
                exit_pos: end.min(self.topo.stop_pos[l]),
                dist_m: v.dist_m,
                ff_s: v.ff_sum,
            });
        }
        if self.sl.is_some() {
            if let Some(r) = self.sl_record(&self.vehs[vid as usize], true) {
                self.sl.as_mut().unwrap().records.push(r);
            }
        }
        if let Some(i) = self.lanes[qi].iter().position(|&x| x == vid) {
            self.lanes[qi].remove(i);
        }
        self.trace_reason(trace::ST_COMPLETED);
        self.remove_vehicle(vid);
    }

    /// (path length m, exit speed m/s, crossing time s) of vehicle `veh` taking movement `mv` from the end of link `l` at its current speed.
    fn cross_profile(&self, veh: &Veh, l: usize, mv: u32, ctrl: Control) -> (f32, f32, f32) {
        let m_len = if ctrl == Control::TrafficCircle {
            (self.eff.mv_ff[mv as usize] * self.eff.mv_vturn[mv as usize].min(self.eff.limit[l])).max(4.0)
        } else {
            self.topo.mvs[mv as usize].len
        };
        let vt = if veh.kind == KIND_BIKE { self.eff.bike_mv_vturn[mv as usize] } else { self.eff.mv_vturn[mv as usize] };
        let (v, a) = (veh.v, veh.drv.a);
        let v_exit = vt.min((v * v + 2.0 * a * m_len).sqrt()).max(0.5);
        let t_total = (m_len / (0.5 * (v + v_exit)).max(1.0)).clamp(0.5, 12.0);
        (m_len, v_exit, t_total)
    }

    /// Start crossing the node for the front vehicle of lane `qi` on link `l`. False if conflicts or no space.
    fn begin_crossing(&mut self, vid: u32, l: usize, qi: usize) -> bool {
        let veh = &self.vehs[vid as usize];
        let Some(b) = veh.next() else { return false };
        let Some(mv) = self.topo.find_mv(l as u32, b) else { return false };
        if !self.mv_allowed(veh.kind, mv) && !veh.replan {
            return false;
        }
        let kind = veh.kind;
        let node = self.topo.link_to[l] as usize;
        let ctrl = self.eff.ctrl[node];
        let mut rec = veh.go_rec;
        let (m_len, v_exit, t_total) = self.cross_profile(veh, l, mv, ctrl);
        if self.node_occupied(mv, ctrl, t_total) {
            if veh.wait_t < CONFLICT_FALLBACK_S || self.cfg.junction_recovery != JunctionRecovery::Historical {
                return false;
            }
            rec |= REC_BYPASS;
        }
        let wait = veh.wait_t;
        let x = Cross { t: t_total, src: qi as u32 };
        let Some(lane) = self.receiving_lane(veh, b, x) else { return false };
        if ctrl == Control::Signal && self.sig_state[l] >= 2 && self.topo.mvs[mv as usize].kind == K_LEFT {
            self.sneak[l] = self.sneak[l].saturating_add(1);
        }
        if ctrl == Control::Signal && self.sig_state[l] == 3 {
            self.st.red_entries += 1;
        }
        let (v, fcomp) = (veh.v, veh.drv.fcomp);
        let veh_t_enter = veh.t_enter;
        let mid_started = veh.mid_start;
        if kind == KIND_CAR {
            self.record_stop_line(vid, l);
        }
        self.record_link_exit(vid, l);
        if kind == KIND_CAR && !mid_started {
            self.mv_tt_sum[mv as usize] += (self.t - veh_t_enter) as f32;
            self.mv_tt_n[mv as usize] += 1;
        }
        let ff = self.link_ff_part(l, fcomp, self.vehs[vid as usize].ff_from, self.topo.length[l]) + self.mv_ff_for(mv, fcomp);
        self.lanes[qi].pop_front();
        {
            let veh = &mut self.vehs[vid as usize];
            veh.ff_sum += ff;
            veh.ridx += 1;
            veh.in_transit = true;
            veh.tr_mv = mv;
            veh.tr_frac = 0.0;
            veh.v = v_exit;
            veh.stop_t = 0.0;
            veh.wait_t = 0.0;
            veh.ttc_leader = NONE_UID;
        }
        if self.vehs[vid as usize].registered {
            self.awsc[node].retain(|&x| x != vid);
            self.vehs[vid as usize].registered = false;
        }
        if kind != KIND_BIKE {
            self.st.veh_m += m_len as f64;
        }
        self.vehs[vid as usize].dist_m += m_len;
        self.vehs[vid as usize].go_rec = 0;
        let measured = self.t >= 0.0;
        if measured {
            self.st.crossings += 1;
        } else {
            self.st.init_crossings += 1;
        }
        for i in 0..3 {
            if rec & (1 << i) != 0 {
                if measured {
                    self.st.rec[i].admissions += 1;
                } else {
                    self.st.rec[i].init_admissions += 1;
                }
                self.log_recovery(node, l as u32, b, wait, i);
            }
        }
        if self.ped_on || self.bike_on {
            self.on_node_cross(vid, node, mv, t_total, ctrl == Control::TrafficCircle && !self.eff.ring_node[node], v, v_exit);
        }
        self.transit[node].push(Transit { veh: vid, mv, from_q: qi as u32, to_link: b, lane: lane as u8, t_left: t_total, t_total, v_exit });
        set_bit(&mut self.node_active, node);
        true
    }

    /// A vehicle held at the end of its path by a full exit for `GRIDLOCK_REMOVE_S` is removed (not under `JunctionRecovery::Historical`;
    /// motorway-to-motorway movements wait, as in `waits_on_motorway`).
    fn held_too_long(&self, tr: &Transit) -> bool {
        if self.cfg.junction_recovery == JunctionRecovery::Historical || -tr.t_left <= GRIDLOCK_REMOVE_S {
            return false;
        }
        let a = self.topo.mvs[tr.mv as usize].a as usize;
        self.cfg.motorway_gridlock_removal || self.net.links[a].class != RoadClass::Motorway || self.net.links[tr.to_link as usize].class != RoadClass::Motorway
    }

    fn remove_held(&mut self, n: usize, tr: &Transit) {
        let vid = tr.veh;
        let (from, bike) = (self.topo.mvs[tr.mv as usize].a, self.vehs[vid as usize].kind == KIND_BIKE);
        self.vehs[vid as usize].in_transit = false;
        self.remove_vehicle(vid);
        if !bike {
            self.st.gridlock_removed += 1;
            self.gridlock_log.push((from, self.t));
        }
        if self.t >= 0.0 {
            self.st.held_removed += 1;
        } else {
            self.st.init_held_removed += 1;
        }
        self.log_recovery(n, from, tr.to_link, -tr.t_left, 3);
    }

    /// Would the vehicle of transit record `i` at node `n`, advanced to `t_left`, reach a conflict point that another vehicle in the node
    /// still covers (one held at its exit by a full lane after this one started)? Then it stands short of the point.
    fn stands_in_node(&self, n: usize, i: usize, t_left: f32) -> bool {
        let trs = &self.transit[n];
        let me = &trs[i];
        let circle = self.eff.ctrl[n] == Control::TrafficCircle && !self.eff.ring_node[n];
        let (p_old, p_new) = (1.0 - me.t_left / me.t_total, 1.0 - t_left / me.t_total);
        trs.iter().enumerate().any(|(j, o)| {
            if j == i || !(self.topo.conflicts(me.mv, o.mv, circle) || self.topo.conflicts(o.mv, me.mv, circle)) {
                return false;
            }
            if me.to_link == o.to_link && self.topo.qidx(me.to_link as usize, me.lane as usize) != self.topo.qidx(o.to_link as usize, o.lane as usize) {
                return false;
            }
            let (p_me, p_o) = (self.topo.conflict_pos(o.mv, me.mv, circle), self.topo.conflict_pos(me.mv, o.mv, circle));
            let e = self.transit_extent(o);
            p_me >= 0.0 && p_o >= 0.0 && p_old < p_me && p_new >= p_me && p_o >= e.0 && p_o <= e.1
        })
    }

    fn update_transit(&mut self) {
        let dt = DT as f32;
        let mut next = 0;
        while let Some(n) = next_bit(&self.node_active, next) {
            next = n + 1;
            if self.transit[n].is_empty() {
                clear_bit(&mut self.node_active, n);
                continue;
            }
            let mut i = 0;
            while i < self.transit[n].len() {
                let mut tr = self.transit[n][i];
                if tr.t_left > 0.0 && self.cfg.junction_recovery != JunctionRecovery::Historical && self.stands_in_node(n, i, tr.t_left - dt) {
                    i += 1;
                    continue;
                }
                tr.t_left -= dt;
                let vid = tr.veh;
                if tr.t_left > 0.0 {
                    self.vehs[vid as usize].tr_frac = 1.0 - tr.t_left / tr.t_total;
                    self.transit[n][i] = tr;
                    i += 1;
                    continue;
                }
                // Emerge onto the target lane if there is physical room.
                let qi = self.topo.qidx(tr.to_link as usize, tr.lane as usize);
                // Physical room, plus enough distance to brake at 4 m/s^2 (the safe deceleration b_safe of [Kesting2007]) if closing on the new
                // leader. Under `Historical` a vehicle without that distance waited at its planned exit speed, and a standing queue never freed the
                // braking room that speed needs. Otherwise, behind a leader that is moving (at least `QUEUE_V`) it waits for that room and enters at
                // its exit speed, since the gap opens within seconds; behind a standing or crawling leader it enters as soon as there is physical
                // room, no faster than lets it brake behind the leader at the same 4 m/s^2 (ASSUMPTION: it adjusted its speed while crossing).
                let historical = self.cfg.junction_recovery == JunctionRecovery::Historical;
                let (gap, need) = match self.lanes[qi].back() {
                    Some(&b) => {
                        let bv = &self.vehs[b as usize];
                        let gap = bv.pos - bv.drv.len - self.topo.emerge_pos[tr.to_link as usize];
                        let closing = (tr.v_exit - bv.v).max(0.0);
                        let moving = !historical && bv.v >= QUEUE_V && gap < 0.5 + closing * closing / 8.0;
                        if !historical && gap >= 0.5 && !moving {
                            let cap = (bv.v + (8.0 * (gap - 0.5)).sqrt()).max(0.5);
                            tr.v_exit = tr.v_exit.min(cap);
                        }
                        let need = if historical || moving { 0.5 + closing * closing / 8.0 } else { 0.5 };
                        (gap, need)
                    }
                    None => (1e9, 0.0),
                };
                if gap < need {
                    if self.held_too_long(&tr) {
                        self.transit[n].remove(i);
                        self.remove_held(n, &tr);
                        continue;
                    }
                    self.transit[n][i] = tr;
                    i += 1;
                    continue;
                }
                self.transit[n].remove(i);
                let made;
                {
                    let veh = &mut self.vehs[vid as usize];
                    veh.in_transit = false;
                    veh.link = tr.to_link;
                    made = veh.via.map_or(false, |(_, b)| b == tr.to_link);
                    if made {
                        veh.via = None;
                    }
                    veh.lane = tr.lane;
                    veh.pos = self.topo.emerge_pos[tr.to_link as usize];
                    veh.ff_from = veh.pos;
                    veh.v = tr.v_exit;
                    veh.t_enter = self.t;
                    veh.queued = false;
                    veh.go = true;
                }
                self.lanes[qi].push_back(vid);
                set_bit(&mut self.link_active, tr.to_link as usize);
                if self.ped_on {
                    self.on_node_exit(vid, tr.to_link, tr.v_exit);
                }
                if self.vehs[vid as usize].kind == KIND_CAR {
                    self.record_link_start(vid, tr.to_link);
                }
                if made {
                    self.advance_via(vid);
                }
                self.sl_enter(vid, tr.to_link);
                if self.vehs[vid as usize].replan {
                    self.vehs[vid as usize].replan = false;
                    if self.vehs[vid as usize].kind == KIND_BIKE || self.route_blocked(vid) {
                        self.replan_vehicle(vid, true);
                    }
                }
            }
        }
    }

    // ------------------------------------------------------------------ routing epochs

    /// The assumed movement of a trip when it can still be made: the movement exists and is open, and its exit link is open.
    fn usable_via(&self, via: Option<(u32, u32)>) -> Option<(u32, u32)> {
        let (a, b) = via?;
        let m = self.topo.find_mv(a, b)?;
        (self.eff.mv_ok[m as usize] && !self.eff.closed[a as usize] && !self.eff.closed[b as usize]).then_some((a, b))
    }

    /// Route from link `l` (not included) to `dest`. With an assumed movement (a, b) pending the route first runs to link `a`, takes the movement to `b`, then runs on to `dest`
    /// (ASSUMPTION: the trips that make a counted movement the router never picks, calibration round 20). Falls back to the plain route when `a` cannot be reached.
    fn walk_via(&mut self, l: u32, dest: Goal, seed: u32, via: Option<(u32, u32)>, route: &mut Vec<u32>) -> bool {
        if let Some((a, b)) = via {
            let mark = route.len();
            if self.plan(Start::Link(l), Goal::Link(a), seed, None, route) {
                route.push(b);
                if self.plan(Start::Link(b), dest, seed, None, route) {
                    return true;
                }
            }
            route.truncate(mark);
        }
        self.plan(Start::Link(l), dest, seed, None, route)
    }

    fn dispersion(&self) -> f32 {
        self.cfg.route_dispersion.map_or(ROUTE_DISPERSION_S, |b| b.max(0.0) as f32)
    }

    /// Route of driver `seed` from `start` to `goal`, appended to `out` (`Start::Node`: the first link included; `Start::Link(l)`: the links
    /// after `l`). A driver routes on its own perceived costs, drawn once for the trip (`route::Perceived`, [DaganzoSheffi1977], [Sheffi1985]);
    /// without perception error (`NO_NOISE`, or dispersion 0) it walks the router's cost-to-go table. `first_ok` filters the first link.
    fn plan(&mut self, start: Start, goal: Goal, seed: u32, first_ok: Option<&dyn Fn(u32) -> bool>, out: &mut Vec<u32>) -> bool {
        self.plan_below(start, goal, seed, first_ok, INF, out)
    }

    fn plan_below(&mut self, start: Start, goal: Goal, seed: u32, first_ok: Option<&dyn Fn(u32) -> bool>, limit: f32, out: &mut Vec<u32>) -> bool {
        self.plan_cost_below(start, goal, seed, first_ok, limit, out).is_some()
    }

    /// `plan_below`, also giving the perceived cost of the links appended when the driver's own search priced them (what `path_cost` returns for them).
    fn plan_cost_below(&mut self, start: Start, goal: Goal, seed: u32, first_ok: Option<&dyn Fn(u32) -> bool>, limit: f32, out: &mut Vec<u32>) -> Option<Option<f32>> {
        let beta = self.dispersion();
        if (seed == NO_NOISE || beta <= 0.0) && first_ok.is_none() {
            let table: &[f32] = match goal {
                Goal::Dest(d) => {
                    self.router.ensure(d, &self.topo, &self.eff, &self.link_cost);
                    self.router.table(d)
                }
                Goal::Link(t) => {
                    self.router.ensure_link(t, &self.topo, &self.eff, &self.link_cost);
                    &self.router.link_tables[&t]
                }
            };
            let from = match start {
                Start::Node(n) => {
                    let f = route::first_link(table, &self.topo, &self.eff, n)?;
                    out.push(f);
                    f
                }
                Start::Link(l) => l,
            };
            let ok = match goal {
                Goal::Dest(d) => route::walk(table, &self.topo, &self.eff, from, d, out),
                Goal::Link(t) => from == t || route::walk_to_link(table, &self.topo, &self.eff, from, t, out),
            };
            return ok.then_some(None);
        }
        let from = match start {
            Start::Node(n) => route::From::Node(n),
            Start::Link(l) => route::From::Link(l),
        };
        let any = |_: u32| true;
        let mark = out.len();
        let cost = self.perceived.search_cached(&self.topo, self.eff.car_modal(), &self.link_cost, beta, seed, from, goal, first_ok.unwrap_or(&any), limit, out)?;
        Some((matches!(from, route::From::Link(_)) && out.len() > mark).then_some(cost))
    }

    /// Cheapest cost-to-go over the first steps from `start` (the first link out of a node, or the movements out of a link) in cost table `tab`.
    fn start_cost(&self, start: Start, tab: &[f32], mvc: &[f32]) -> f32 {
        let mut best = INF;
        match start {
            Start::Node(n) => {
                for &b in &self.topo.outs[n as usize] {
                    if !self.eff.closed[b as usize] {
                        best = best.min(tab[b as usize]);
                    }
                }
            }
            Start::Link(l) => {
                let ms = self.topo.lm_start[l as usize];
                for m in ms..ms + self.topo.lm_cnt[l as usize] {
                    if self.eff.mv_ok[m as usize] {
                        best = best.min(mvc[m as usize] + tab[self.topo.mvs[m as usize].b as usize]);
                    }
                }
            }
        }
        best
    }

    /// Nodes that appear more than once in `nodes`.
    fn repeated(mut nodes: Vec<u32>) -> Vec<u32> {
        nodes.sort_unstable();
        let mut out: Vec<u32> = Vec::new();
        for w in nodes.windows(2) {
            if w[0] == w[1] && out.last() != Some(&w[0]) {
                out.push(w[0]);
            }
        }
        out
    }

    /// Nodes the plain route from `start` passes twice: a loop of the plain route is not blamed on an assumed movement.
    fn plain_repeats(&mut self, start: Start, dest: Goal, seed: u32) -> Vec<u32> {
        let mut r: Vec<u32> = Vec::new();
        let mut nodes: Vec<u32> = vec![match start {
            Start::Node(n) => n,
            Start::Link(l) => self.topo.link_to[l as usize],
        }];
        if !self.plan(start, dest, seed, None, &mut r) {
            return Vec::new();
        }
        nodes.extend(r.iter().map(|&l| self.topo.link_to[l as usize]));
        Self::repeated(nodes)
    }

    /// Choose the assumed movement a trip makes from `start` (ASSUMPTION). A movement counts only while the route through it costs at most the plan's detour
    /// tolerance times the plain route on free-flow costs in the current network and passes no node that the plain route does not pass twice. The primary movement is taken when it counts, else the cheapest
    /// alternative that counts, else none (the plain route). When the primary movement is cut, its alternatives and a local bypass that keeps its intent compete on cost instead (`pick_cut_via`). On success `route` holds the links after the first one (`Start::Node`: after the returned first link;
    /// `Start::Link`: after that link).
    fn pick_via(&mut self, start: Start, dest: Goal, seed: u32, plan: u32, route: &mut Vec<u32>) -> Option<((u32, u32), Option<u32>)> {
        if plan == NO_PLAN {
            return None;
        }
        let (moves, max) = {
            let p = &self.via_plans[plan as usize];
            (p.moves.clone(), p.max_detour)
        };
        self.via_router.ensure_goal(dest, &self.topo, self.eff.static_modal(), &self.eff.ff);
        let plain = self.start_cost(start, self.via_router.goal_table(dest), &self.eff.mv_static);
        let mut ranked: Vec<(f32, (u32, u32))> = Vec::new();
        for (k, &mv) in moves.iter().enumerate() {
            let Some((a, b)) = self.usable_via(Some(mv)) else { continue };
            self.via_router.ensure_link_m(a, &self.topo, self.eff.static_modal(), &self.eff.ff);
            let to_a = match start {
                Start::Link(l) if l == a => 0.0,
                _ => self.start_cost(start, &self.via_router.link_tables[&a], &self.eff.mv_static),
            };
            let mvc = self.eff.mv_static[self.topo.find_mv(a, b).unwrap() as usize];
            let cost = to_a + mvc + self.via_router.goal_table(dest)[b as usize];
            if cost.is_finite() && (!plain.is_finite() || cost <= max * plain) {
                ranked.push((if k == 0 { f32::NEG_INFINITY } else { cost }, (a, b)));
            }
        }
        ranked.sort_by(|x, y| x.0.total_cmp(&y.0));
        let mut plain_looped: Option<Vec<u32>> = None;
        // A cut primary movement: its alternatives and the local bypass compete on cost (`pick_cut_via`).
        if self.via_cut(start, dest, plan) {
            return self.pick_cut_via(start, dest, seed, plan, &ranked, route);
        }
        for (_, (a, b)) in ranked {
            if let Some(x) = self.try_via_move(start, dest, seed, plan, (a, b), route, &mut plain_looped) {
                return Some(x);
            }
            // Perception may make this particular route loop. Try the same observed
            // movement on mean costs before dropping it in favor of an alternative.
            if seed != NO_NOISE {
                if let Some(x) = self.try_via_move(start, dest, NO_NOISE, plan, (a, b), route, &mut None) {
                    return Some(x);
                }
            }
        }
        None
    }

    /// Build the route of `pick_via` through movement (a, b), or None when it cannot be walked, does not make the movement or loops
    /// where the plain route does not.
    fn try_via_move(&mut self, start: Start, dest: Goal, seed: u32, plan: u32, (a, b): (u32, u32), route: &mut Vec<u32>, plain_looped: &mut Option<Vec<u32>>) -> Option<((u32, u32), Option<u32>)> {
        let mut r: Vec<u32> = Vec::new();
        let first = match start {
            Start::Node(n) => {
                if !self.plan(Start::Node(n), Goal::Link(a), seed, None, &mut r) {
                    return None;
                }
                Some(r.remove(0))
            }
            Start::Link(_) => None,
        };
        let from = match (start, first) {
            (_, Some(f)) => f,
            (Start::Link(l), None) => l,
            _ => return None,
        };
        // From a node, `r` already holds the leg after the first link to `a`: the search from that link would return the same.
        let walked = if first.is_some() {
            r.push(b);
            self.plan(Start::Link(b), dest, seed, None, &mut r) || {
                r.clear();
                self.plan(Start::Link(from), dest, seed, None, &mut r)
            }
        } else {
            self.walk_via(from, dest, seed, Some((a, b)), &mut r)
        };
        if !walked {
            return None;
        }
        let mut seq = vec![from];
        seq.extend_from_slice(&r);
        if !seq.windows(2).any(|w| w[0] == a && w[1] == b) {
            return None;
        }
        let mut nodes: Vec<u32> = Vec::with_capacity(seq.len() + 1);
        nodes.push(match start {
            Start::Node(n) => n,
            Start::Link(l) => self.topo.link_to[l as usize],
        });
        if first.is_some() {
            nodes.push(self.topo.link_to[from as usize]);
        }
        nodes.extend(r.iter().map(|&l| self.topo.link_to[l as usize]));
        let looped = Self::repeated(nodes);
        if !looped.is_empty() {
            let plain_looped = plain_looped.get_or_insert_with(|| self.plain_repeats(start, dest, seed));
            if looped.iter().any(|n| !plain_looped.contains(n)) {
                return None;
            }
        }
        // A movement after this one: take the route on from the exit link through it, each stage with its own tolerance and fallback.
        let next = self.via_plans[plan as usize].next;
        if next != NO_PLAN {
            if let Some(k) = seq.windows(2).position(|w| w[0] == a && w[1] == b) {
                let mut tail: Vec<u32> = Vec::new();
                if self.pick_via(Start::Link(b), dest, seed, next, &mut tail).is_some() {
                    r.truncate(k);
                    r.push(b);
                    r.extend_from_slice(&tail);
                }
            }
        }
        route.extend_from_slice(&r);
        return Some(((a, b), first));
    }

    /// Re-plan the remaining route of an on-link vehicle. Returns false (and removes the vehicle) if unroutable and `drop_if_fail`.
    fn replan_vehicle(&mut self, vid: u32, drop_if_fail: bool) -> bool {
        match self.vehs[vid as usize].kind {
            KIND_BIKE => return self.replan_bike(vid),
            _ => {}
        }
        let (l, dest, seed, via, vplan) = {
            let v = &self.vehs[vid as usize];
            (v.link, v.end_link.map_or(Goal::Dest(v.dest), Goal::Link), v.noise_seed, v.via, v.vplan)
        };
        let mut route = std::mem::take(&mut self.scratch);
        route.clear();
        let mut ok = false;
        let mut chosen = None;
        if via.is_some() {
            for sd in [seed, NO_NOISE] {
                if let Some((v, _)) = self.pick_via(Start::Link(l), dest, sd, vplan, &mut route) {
                    (chosen, ok) = (Some(v), true);
                    break;
                }
            }
        }
        if !ok {
            ok = self.remaining_path(vid, dest, self.vehs[vid as usize].end_pos, seed, None, INF, &mut route);
        }
        if !ok {
            route.clear();
            ok = self.remaining_path(vid, dest, self.vehs[vid as usize].end_pos, NO_NOISE, None, INF, &mut route);
        }
        if !ok {
            if let Goal::Link(old) = dest {
                if let Some(rev) = self.net.links[old as usize].reverse.filter(|&r| !self.eff.closed[r as usize]) {
                    route.clear();
                    let end = (1.0 - self.vehs[vid as usize].end_pos / self.topo.length[old as usize]) * self.topo.length[rev as usize];
                    ok = self.remaining_path(vid, Goal::Link(rev), end, seed, None, INF, &mut route);
                    if ok {
                        let veh = &mut self.vehs[vid as usize];
                        veh.end_pos = end;
                        veh.end_link = Some(rev);
                    }
                }
            }
        }
        if ok {
            let veh = &mut self.vehs[vid as usize];
            veh.via = chosen;
            if veh.route.get(veh.ridx as usize..) != Some(route.as_slice()) {
                veh.switches = veh.switches.saturating_add(1);
                veh.last_switch_t = self.t;
            }
            let mut old = std::mem::replace(&mut veh.route, route);
            veh.ridx = 0;
            old.clear();
            self.scratch = old;
            true
        } else {
            self.scratch = route;
            if drop_if_fail {
                self.drop_vehicle_unroutable(vid);
            }
            false
        }
    }

    fn is_guided(&self, seed: u32) -> bool {
        let share = self.cfg.guided_share.map_or(GUIDED_SHARE, |r| (r.clamp(0.0, 1.0) * 1000.0).round() as u32);
        hash32(seed, 0x6D1D_ED01) % 1000 < share
    }

    /// A car whose next link has had no room for a long time takes the best route that starts with another link and does not return to the blocked junction.
    /// With no other way out it keeps its route and waits.
    fn replan_around_blocked(&mut self, vid: u32) {
        if self.vehs[vid as usize].kind != KIND_CAR {
            return;
        }
        let (l, dest, seed, blocked) = {
            let v = &self.vehs[vid as usize];
            let Some(nx) = v.next() else { return };
            (v.link, v.end_link.map_or(Goal::Dest(v.dest), Goal::Link), v.noise_seed, nx)
        };
        let driven: Vec<u32> = self.vehs[vid as usize].trail.iter().map(|&x| self.topo.link_to[x as usize]).collect();
        let back = self.topo.link_from[l as usize];
        let ms = self.topo.lm_start[l as usize];
        let banned: Vec<u32> = (ms..ms + self.topo.lm_cnt[l as usize]).map(|m| self.topo.mvs[m as usize].b).filter(|&b| b == blocked || self.topo.link_to[b as usize] == back).collect();
        let first_ok = |b: u32| !banned.contains(&b);
        let mut route = std::mem::take(&mut self.scratch);
        route.clear();
        // A way out that comes back to the blocked junction, or to a junction the car has driven through, only circles; the car keeps waiting.
        let here = self.topo.link_to[l as usize];
        if !self.remaining_path(vid, dest, self.vehs[vid as usize].end_pos, seed, Some(&first_ok), INF, &mut route) || route.iter().any(|&x| self.topo.link_to[x as usize] == here || driven.contains(&self.topo.link_to[x as usize])) {
            self.scratch = route;
            return;
        }
        let veh = &mut self.vehs[vid as usize];
        if let Some((a, m)) = veh.via {
            let makes = (l == a && route.first() == Some(&m)) || route.windows(2).any(|w| w[0] == a && w[1] == m);
            if !makes {
                veh.via = None;
            }
        }
        let mut old = std::mem::replace(&mut veh.route, route);
        veh.ridx = 0;
        veh.switches = veh.switches.saturating_add(1);
        veh.last_switch_t = self.t;
        old.clear();
        self.scratch = old;
    }

    fn drop_vehicle_unroutable(&mut self, vid: u32) {
        let (l, lane) = {
            let v = &self.vehs[vid as usize];
            (v.link as usize, v.lane as usize)
        };
        let qi = self.topo.qidx(l, lane);
        if let Some(p) = self.lanes[qi].iter().position(|&x| x == vid) {
            self.lanes[qi].remove(p);
        }
        self.trace_reason(trace::ST_UNROUTABLE);
        self.remove_vehicle(vid);
        self.st.unroutable += 1;
    }

    fn reroute_all(&mut self) {
        for vid in 0..self.vehs.len() as u32 {
            if !self.vehs[vid as usize].alive {
                continue;
            }
            self.reroute_if_blocked(vid);
        }
    }

    fn epoch_update(&mut self) {
        self.update_costs();
        for vid in 0..self.vehs.len() as u32 {
            let v = &self.vehs[vid as usize];
            if !v.alive || v.in_transit || v.kind != KIND_CAR {
                continue;
            }
            if v.blocked_space && v.wait_t > BLOCKED_REROUTE_S {
                self.replan_around_blocked(vid);
            } else if v.guided {
                self.consider_reroute(vid);
            }
        }
    }

    /// Fold the link times measured since the last update into the route costs and drop the cached routing tables.
    fn update_costs(&mut self) {
        for l in 0..self.topo.n_links {
            if self.tt_n[l] > 0 {
                let obs = self.tt_sum[l] / self.tt_n[l] as f32;
                self.ema[l] = if self.ema[l] <= 0.0 { obs } else { (1.0 - EMA_ALPHA) * self.ema[l] + EMA_ALPHA * obs };
            } else {
                // Nobody left the link this epoch: if vehicles are stuck, cost is at least their age.
                let nlanes = self.topo.nlanes(l);
                let mut age = 0.0f32;
                for k in 0..nlanes {
                    if let Some(&f) = self.lanes[self.topo.lane_base[l] as usize + k].front() {
                        age = age.max((self.t - self.vehs[f as usize].t_enter) as f32);
                    }
                }
                if age > self.ema[l] {
                    self.ema[l] = age;
                } else if self.ema[l] > 0.0 {
                    self.ema[l] = (1.0 - EMA_ALPHA) * self.ema[l] + EMA_ALPHA * self.eff.ff[l];
                }
            }
            self.tt_sum[l] = 0.0;
            self.tt_n[l] = 0;
            self.link_cost[l] = self.eff.ff[l].max(self.ema[l]);
        }
        // As for links: a movement nobody took costs at least the age of the oldest head waiting to make it.
        let mut head_age = vec![0.0f32; self.mv_ema.len()];
        for l in 0..self.topo.n_links {
            for k in 0..self.topo.nlanes(l) {
                let Some(&f) = self.lanes[self.topo.lane_base[l] as usize + k].front() else { continue };
                let veh = &self.vehs[f as usize];
                if let Some(m) = veh.next().and_then(|b| self.topo.find_mv(l as u32, b)) {
                    head_age[m as usize] = head_age[m as usize].max((self.t - veh.t_enter) as f32);
                }
            }
        }
        for m in 0..self.mv_ema.len() {
            let a = self.topo.mvs[m].a as usize;
            if self.mv_tt_n[m] > 0 {
                let obs = self.mv_tt_sum[m] / self.mv_tt_n[m] as f32;
                self.mv_ema[m] = if self.mv_ema[m] <= 0.0 { obs } else { (1.0 - EMA_ALPHA) * self.mv_ema[m] + EMA_ALPHA * obs };
            } else if head_age[m] > self.mv_ema[m] {
                self.mv_ema[m] = head_age[m];
            } else if self.mv_ema[m] > 0.0 {
                // Nobody took the movement this epoch: drift toward the time of the link as a whole.
                self.mv_ema[m] = (1.0 - EMA_ALPHA) * self.mv_ema[m] + EMA_ALPHA * self.link_cost[a];
            }
            self.mv_tt_sum[m] = 0.0;
            self.mv_tt_n[m] = 0;
        }
        self.apply_mv_times();
        self.router.invalidate();
        self.spawn_cache.clear();
        self.epoch += 1;
    }

    /// Route costs by turn: a link's measured time is the mean over everyone who left it, so a long wait in a left-turn lane made the
    /// link look slow to drivers going straight on (and a free left look fast behind a through queue). Each movement's cost takes the
    /// difference between the time of the vehicles that made that movement and the time of the link as a whole, where it was measured.
    pub(crate) fn apply_mv_times(&mut self) {
        self.perceived.invalidate();
        for m in 0..self.mv_ema.len() {
            let a = self.topo.mvs[m].a as usize;
            let extra = if self.mv_ema[m] > 0.0 { self.mv_ema[m].max(self.eff.ff[a]) - self.link_cost[a] } else { 0.0 };
            self.eff.mv_cost[m] = self.eff.mv_static[m] + extra * self.eff.route_w[a];
        }
    }

    /// Cost from the start of `from`: each approach and its outgoing turn, then the final link, with the
    /// driver's perception drawn once for the trip (`route::perceive_mv`). INF when a link or movement is closed.
    fn path_cost(&self, from: u32, route: &[u32], seed: u32) -> f32 {
        let beta = self.dispersion();
        let (mut prev, mut c) = (from, 0.0f32);
        for &b in route {
            let Some(mv) = self.topo.find_mv(prev, b) else { return INF };
            if !self.eff.mv_ok[mv as usize] || self.eff.closed[b as usize] {
                return INF;
            }
            c += route::perceive_mv(self.eff.mv_cost[mv as usize] + self.link_cost[prev as usize] * self.eff.route_w[prev as usize], beta, seed, mv);
            prev = b;
        }
        c + route::perceive_last(self.link_cost[prev as usize] * self.eff.route_w[prev as usize], beta, seed, prev)
    }

    /// True when the remaining route of `vid` uses a closed link or a banned movement.
    fn route_blocked(&self, vid: u32) -> bool {
        let v = &self.vehs[vid as usize];
        let from = if v.in_transit { v.route.get((v.ridx as usize).wrapping_sub(1)).copied().unwrap_or(v.link) } else { v.link };
        let rest = &v.route[(v.ridx as usize).min(v.route.len())..];
        self.path_cost(from, rest, NO_NOISE) == INF
    }

    /// After an intervention changes the network: a car whose route is no longer usable re-plans at once, whatever its class; the others
    /// keep their route. Cyclists always re-plan.
    fn reroute_if_blocked(&mut self, vid: u32) {
        if self.vehs[vid as usize].kind == KIND_BIKE || self.route_blocked(vid) {
            if self.vehs[vid as usize].in_transit {
                self.vehs[vid as usize].replan = true;
            } else {
                self.replan_vehicle(vid, true);
            }
        }
    }

    /// Voluntary route change of a driver following guidance. The new route must be cheaper than the current one by more than the
    /// indifference band, both costed with the driver's own noise on current link times; it must not backtrack (reverse onto the link
    /// just left, or return to a node already visited on this trip); and the driver is limited to `MAX_SWITCHES` changes, `MIN_SWITCH_GAP_S`
    /// apart. A blocked route is handled by `replan_vehicle` instead.
    fn consider_reroute(&mut self, vid: u32) {
        let (dest, seed, switches, last, route_len) = {
            let v = &self.vehs[vid as usize];
            (v.end_link.map_or(Goal::Dest(v.dest), Goal::Link), v.noise_seed, v.switches, v.last_switch_t, v.route.len())
        };
        if switches >= MAX_SWITCHES || self.t - last < MIN_SWITCH_GAP_S || (self.vehs[vid as usize].ridx as usize) >= route_len || self.vehs[vid as usize].via.is_some() {
            return;
        }
        let v = &self.vehs[vid as usize];
        let cur_cost = self.path_cost(v.link, &v.route[v.ridx as usize..], seed);
        let band = self.cfg.switch_band.map_or(SWITCH_BAND, |b| b.max(0.0) as f32);
        let required_gain = (band * (cur_cost - (self.t - v.t_enter) as f32).max(0.0)).max(SWITCH_MIN_GAIN_S);
        // No route with a higher perceived cost can meet this driver's switching threshold.
        let limit = if cur_cost.is_finite() { cur_cost - required_gain } else { INF };
        if limit <= 0.0 || (cur_cost.is_finite() && self.route_forced(vid, dest)) { return; }
        let mut alt = std::mem::take(&mut self.scratch);
        alt.clear();
        let found = self.remaining_path_cost(vid, dest, self.vehs[vid as usize].end_pos, seed, None, limit, &mut alt);
        let switch = found.is_some_and(|alt_cost| self.accept_switch(vid, &alt, cur_cost, required_gain, alt_cost));
        if switch {
            let veh = &mut self.vehs[vid as usize];
            let mut old = std::mem::replace(&mut veh.route, alt);
            veh.ridx = 0;
            veh.switches += 1;
            veh.last_switch_t = self.t;
            old.clear();
            self.scratch = old;
        } else {
            self.scratch = alt;
        }
    }

    /// True when the open remaining route of `vid` is the only way on: every link up to the last has a single open exit and only the
    /// last reaches `dest`, so any search from the current link returns this route again.
    fn route_forced(&self, vid: u32, dest: Goal) -> bool {
        let v = &self.vehs[vid as usize];
        let Some((&last, body)) = v.route[v.ridx as usize..].split_last() else { return false };
        if !dest.reached(&self.topo, last) || dest.reached(&self.topo, v.link) || body.iter().any(|&l| dest.reached(&self.topo, l)) {
            return false;
        }
        std::iter::once(v.link).chain(body.iter().copied()).all(|l| {
            let ms = self.topo.lm_start[l as usize];
            (ms..ms + self.topo.lm_cnt[l as usize]).filter(|&m| self.eff.mv_ok[m as usize] && !self.eff.closed[self.topo.mvs[m as usize].b as usize]).count() == 1
        })
    }

    fn accept_switch(&mut self, vid: u32, alt: &[u32], cur_cost: f32, required_gain: f32, alt_cost: Option<f32>) -> bool {
        let v = &self.vehs[vid as usize];
        let cur = &v.route[(v.ridx as usize).min(v.route.len())..];
        if cur == alt {
            return false;
        }
        let alt_cost = alt_cost.unwrap_or_else(|| self.path_cost(v.link, alt, v.noise_seed));
        if !alt_cost.is_finite() || (cur_cost.is_finite() && cur_cost - alt_cost <= required_gain) {
            return false;
        }
        // No backtracking: no node of the alternative may already be on this trip.
        let mut stamp = std::mem::take(&mut self.node_stamp);
        if stamp.len() < self.topo.n_nodes {
            stamp.resize(self.topo.n_nodes, 0);
        }
        self.stamp_gen = self.stamp_gen.wrapping_add(1).max(1);
        let g = self.stamp_gen;
        if let Some(&f) = v.trail.first() {
            stamp[self.topo.link_from[f as usize] as usize] = g;
        }
        for &t in &v.trail {
            stamp[self.topo.link_to[t as usize] as usize] = g;
        }
        let back = alt.iter().any(|&b| stamp[self.topo.link_to[b as usize] as usize] == g);
        self.node_stamp = stamp;
        !back
    }
}

// ---------------------------------------------------------------------- test hooks

#[cfg(test)]
impl Simulation {
    /// Moves head vehicle `id` from its lane into its node crossing toward its next link (lane 0), with the given crossing time and time left.
    pub(crate) fn test_force_transit(&mut self, id: u32, t_total: f32, t_left: f32) -> u32 {
        let (l, lane, b, v) = {
            let x = &self.vehs[id as usize];
            (x.link, x.lane, x.next().unwrap(), x.v)
        };
        let mv = self.topo.find_mv(l, b).unwrap();
        let qi = self.topo.qidx(l as usize, lane as usize);
        self.lanes[qi].retain(|&x| x != id);
        let x = &mut self.vehs[id as usize];
        x.ridx += 1;
        x.in_transit = true;
        x.tr_mv = mv;
        let node = self.topo.link_to[l as usize] as usize;
        self.transit[node].push(Transit { veh: id, mv, from_q: u32::MAX, to_link: b, lane: 0, t_left, t_total, v_exit: v.max(0.5) });
        set_bit(&mut self.node_active, node);
        mv
    }

    pub(crate) fn test_set_transit_left(&mut self, id: u32, t_left: f32) {
        for trs in self.transit.iter_mut() {
            for tr in trs.iter_mut().filter(|t| t.veh == id) {
                tr.t_left = t_left;
            }
        }
    }

    pub(crate) fn test_in_transit(&self, id: u32) -> bool {
        self.vehs[id as usize].alive && self.vehs[id as usize].in_transit
    }

    /// Sets the head's waiting and stopped time.
    pub(crate) fn test_hold_head(&mut self, id: u32, wait: f32) {
        let x = &mut self.vehs[id as usize];
        x.wait_t = wait;
        x.stop_t = wait;
    }

    /// `permission` for vehicle `id` where it stands: (may enter, blocked by downstream space, recovery bits).
    pub(crate) fn test_permission(&self, id: u32) -> (bool, bool, u8) {
        let x = &self.vehs[id as usize];
        let l = x.link as usize;
        self.permission(id, l, self.topo.stop_pos[l] - x.pos, x.v, self.eff.ctrl[self.topo.link_to[l] as usize])
    }

    /// `begin_crossing` for head vehicle `id`, with its permission evaluated first as `eval_head` would.
    pub(crate) fn test_begin_crossing(&mut self, id: u32) -> bool {
        let (go, _, rec) = self.test_permission(id);
        self.vehs[id as usize].go_rec = if go { rec } else { 0 };
        let x = &self.vehs[id as usize];
        let l = x.link as usize;
        let qi = self.topo.qidx(l, x.lane as usize);
        self.begin_crossing(id, l, qi)
    }

    pub(crate) fn test_ff_part(&self, l: usize, fcomp: f32, a: f32, b: f32) -> f32 {
        self.link_ff_part(l, fcomp, a, b)
    }

    pub(crate) fn test_ends(&self, uid: u32, l: usize) -> (Option<f32>, Option<f32>, Option<(f32, f32)>) {
        (self.mid_block_pos(uid, l, END_ORIGIN), self.mid_block_pos(uid, l, END_DEST), self.one_link_ends(uid, l))
    }

    pub(crate) fn test_set_recovery(&mut self, p: JunctionRecovery) {
        self.cfg.junction_recovery = p;
    }

    /// Pushes a raw transit record (for invariant tests).
    pub(crate) fn test_push_transit(&mut self, node: usize, id: u32, mv: u32, to_link: u32) {
        self.transit[node].push(Transit { veh: id, mv, from_q: u32::MAX, to_link, lane: 0, t_left: 1.0, t_total: 2.0, v_exit: 1.0 });
        set_bit(&mut self.node_active, node);
    }

    pub(crate) fn test_set_in_transit_flag(&mut self, id: u32, on: bool) {
        self.vehs[id as usize].in_transit = on;
    }

    pub(crate) fn test_lane_room(&self, link: u32, lane: usize) -> f32 {
        self.lane_room(link, lane)
    }

    pub(crate) fn test_place(&mut self, link: u32, lane: usize, pos: f32, v: f32, dest: u32, frozen: bool) -> u32 {
        let id = self.alloc_veh();
        let uid = self.uid_next;
        self.uid_next += 1;
        let mut route = Vec::new();
        self.router.ensure(dest, &self.topo, &self.eff, &self.link_cost);
        let table = self.router.table(dest);
        route::walk(table, &self.topo, &self.eff, link, dest, &mut route);
        self.vehs[id as usize] = Veh {
            alive: true,
            uid,
            link,
            lane: lane as u8,
            pos,
            v,
            frozen,
            dest,
            origin: self.topo.link_from[link as usize],
            route,
            t_depart: self.t,
            t_enter: self.t,
            ..Veh::blank()
        };
        let qi = self.topo.lane_base[link as usize] as usize + lane;
        self.lanes[qi].push_back(id);
        set_bit(&mut self.link_active, link as usize);
        self.st.spawned += 1;
        id
    }

    /// Build with initial loading routed on free-flow costs (the placement before `adopt_loaded_costs`), for comparison in tests.
    pub(crate) fn test_build_free_flow(net: Network, demand: Demand, cfg: Config) -> Simulation {
        Self::build(net, demand, cfg, None).unwrap()
    }

    /// Place the initial agents without the settle interval (the clock stays where it is).
    pub(crate) fn test_prepopulate(&mut self) {
        self.prepopulate();
    }

    pub(crate) fn test_set_via(&mut self, id: u32, via: Option<(u32, u32)>) {
        self.vehs[id as usize].via = via;
    }

    pub(crate) fn test_via_of(&self, id: u32) -> Option<(u32, u32)> {
        self.vehs[id as usize].via
    }

    pub(crate) fn test_replan_around_blocked(&mut self, id: u32) {
        self.replan_around_blocked(id);
    }

    pub(crate) fn test_set_guided(&mut self, id: u32, guided: bool) {
        self.vehs[id as usize].guided = guided;
    }

    pub(crate) fn test_set_trail(&mut self, id: u32, trail: &[u32]) {
        self.vehs[id as usize].trail = trail.to_vec();
    }

    pub(crate) fn test_route_of(&self, id: u32) -> Vec<u32> {
        let v = &self.vehs[id as usize];
        v.route[(v.ridx as usize).min(v.route.len())..].to_vec()
    }

    pub(crate) fn test_switches(&self, id: u32) -> u16 {
        self.vehs[id as usize].switches
    }

    pub(crate) fn test_consider(&mut self, id: u32) {
        self.consider_reroute(id);
    }

    pub(crate) fn test_advance_clock(&mut self, secs: f64) {
        self.t += secs;
    }

    pub(crate) fn test_metrics(&self, recs: &[TripRecord]) -> Vec<crate::wander::TripMetric> {
        crate::wander::analyze(&self.topo, &self.eff, &self.net, recs)
    }

    pub(crate) fn test_veh(&self, id: u32) -> (u32, f32, f32, bool) {
        let v = &self.vehs[id as usize];
        (v.link, v.pos, v.v, v.alive)
    }

    /// Feed measured approach flows (veh/h per link) to the signal adaptation at the current time.
    pub(crate) fn test_adapt_with(&mut self, flow: &[f32]) {
        self.eff.adapt_signals(&self.topo, &self.net, flow, self.t);
    }

    /// (signal state, seconds since green ended) of approach `l`.
    pub(crate) fn test_signal(&self, l: u32) -> (u8, f32) {
        (self.sig_state[l as usize], self.sig_since[l as usize])
    }

    /// Force the signal state of approach `l` until the next step: state, seconds since its green ended, clearance of that phase.
    pub(crate) fn test_set_signal(&mut self, l: u32, state: u8, since: f32, clear: f32) {
        self.sig_state[l as usize] = state;
        self.sig_since[l as usize] = since;
        self.sig_clear[l as usize] = clear;
    }

    /// Shift the cycle of the signal at `node` by `dt` s.
    pub(crate) fn test_shift_signal(&mut self, node: u32, dt: f64) {
        let p = self.eff.sig[node as usize].as_mut().unwrap();
        p.t0 += dt;
    }

    pub(crate) fn test_adapt_flow(&self, l: u32) -> f32 {
        self.adapt_flow[l as usize]
    }

    /// Set the adaptation window of approach `l`: stop-line crossings, overflow queue at its start and at its end.
    pub(crate) fn test_set_window(&mut self, l: u32, exits: u32, r0: u32, r1: u32) {
        self.win_exit[l as usize] = exits;
        self.win_r0[l as usize] = r0;
        self.overflow[l as usize] = r1;
    }

    pub(crate) fn test_adapt_over(&mut self, window: f64) {
        self.adapt_signals_over(window);
    }

    pub(crate) fn test_veh_uid(&self, id: u32) -> u32 {
        self.vehs[id as usize].uid
    }

    pub(crate) fn test_set_drv(&mut self, id: u32, fcomp: f32) {
        self.vehs[id as usize].drv.fcomp = fcomp;
    }

    pub(crate) fn test_transit(&self, node: usize) -> Vec<(u32, u32, u32)> {
        self.transit[node]
            .iter()
            .map(|t| (self.vehs[t.veh as usize].uid, self.topo.mvs[t.mv as usize].a, self.topo.mvs[t.mv as usize].b))
            .collect()
    }

    /// (uid, from link, to link, progress 0..1, vehicle length) of each vehicle crossing `node`.
    pub(crate) fn test_transit_progress(&self, node: usize) -> Vec<(u32, u32, u32, f32, f32)> {
        self.transit[node]
            .iter()
            .map(|t| {
                let v = &self.vehs[t.veh as usize];
                (v.uid, self.topo.mvs[t.mv as usize].a, self.topo.mvs[t.mv as usize].b, 1.0 - t.t_left / t.t_total, v.drv.len)
            })
            .collect()
    }

    pub(crate) fn test_transit_speeds(&self, node: usize) -> Vec<f32> {
        self.transit[node].iter().map(|t| self.vehs[t.veh as usize].v.max(t.v_exit)).collect()
    }

    pub(crate) fn test_lane_vehicles(&self, link: u32) -> Vec<(u32, f32, f32)> {
        let nl = self.topo.nlanes(link as usize);
        let mut out = Vec::new();
        for k in 0..nl {
            for &id in &self.lanes[self.topo.lane_base[link as usize] as usize + k] {
                let v = &self.vehs[id as usize];
                out.push((v.uid, v.pos, v.v));
            }
        }
        out
    }

    /// For each vehicle on `link`: its pending assumed movement and the rest of its route.
    pub(crate) fn test_via_state(&self, link: u32) -> Vec<(Option<(u32, u32)>, Vec<u32>)> {
        let mut out = Vec::new();
        for k in 0..self.topo.nlanes(link as usize) {
            for &id in &self.lanes[self.topo.lane_base[link as usize] as usize + k] {
                out.push((self.vehs[id as usize].via, self.test_route_of(id)));
            }
        }
        out
    }

    pub(crate) fn test_lanes_of(&self, link: u32) -> Vec<(u32, usize)> {
        let mut out = Vec::new();
        for k in 0..self.topo.nlanes(link as usize) {
            for &id in &self.lanes[self.topo.lane_base[link as usize] as usize + k] {
                out.push((self.vehs[id as usize].uid, k));
            }
        }
        out
    }

    pub(crate) fn test_dest_of_uid(&self, uid: u32) -> Option<u32> {
        self.vehs.iter().find(|v| v.alive && v.uid == uid).map(|v| v.dest)
    }

    pub(crate) fn test_stats(&self) -> (u64, u64) {
        (self.st.red_entries, self.st.clamps)
    }

    pub(crate) fn test_mv_ema(&self, mv: usize) -> f32 {
        self.mv_ema[mv]
    }

    /// Link exits and movement entries from link `l` measured since the last cost update.
    pub(crate) fn test_tt_counts(&self, l: usize) -> (u32, u32) {
        let mv: u32 = (0..self.topo.mvs.len()).filter(|&m| self.topo.mvs[m].a as usize == l).map(|m| self.mv_tt_n[m]).sum();
        (self.tt_n[l], mv)
    }

    pub(crate) fn test_set_ema(&mut self, link: usize, v: f32) {
        self.ema[link] = v;
        self.link_cost[link] = self.eff.ff[link].max(v);
        self.perceived.invalidate();
        self.router.invalidate();
        self.spawn_cache.clear();
    }

    pub(crate) fn test_route_for(&mut self, origin: u32, dest: u32, seed: u32) -> Option<Vec<u32>> {
        let mut r = Vec::new();
        self.plan(Start::Node(origin), Goal::Dest(dest), seed, None, &mut r).then_some(r)
    }

    pub(crate) fn test_topo_stop(&self, l: u32) -> f32 {
        self.topo.stop_pos[l as usize]
    }

    pub(crate) fn test_topo_reverse(&self, l: u32) -> u32 {
        self.net.links[l as usize].reverse.unwrap()
    }

    pub(crate) fn test_topo(&self) -> &Topo {
        &self.topo
    }

    pub(crate) fn test_eff(&self) -> &Eff {
        &self.eff
    }

    /// Place a cyclist (desired speed 4.5 m/s) on `link`.
    pub(crate) fn test_place_bike(&mut self, link: u32, pos: f32, v: f32, dest: u32) -> u32 {
        self.bike_on = true;
        let id = self.alloc_veh();
        self.n_alive -= 1;
        self.n_bike += 1;
        let uid = self.uid_next;
        self.uid_next += 1;
        let mut route = Vec::new();
        self.bike_router.ensure_m(dest, &self.topo, self.eff.bike_modal(), &self.eff.bike_link_cost);
        let table = self.bike_router.table(dest);
        route::walk_m(table, &self.topo, self.eff.bike_modal(), link, dest, &mut route);
        let drv = Drv::bike(&mut Rng::stream(1, uid as u64));
        self.vehs[id as usize] = Veh {
            alive: true,
            kind: KIND_BIKE,
            v0_abs: 4.5,
            uid,
            link,
            lane: self.topo.nlanes(link as usize) as u8,
            pos,
            v,
            drv,
            dest,
            origin: self.topo.link_from[link as usize],
            route,
            t_depart: self.t,
            t_enter: self.t,
            ..Veh::blank()
        };
        let qi = self.topo.qidx(link as usize, self.topo.nlanes(link as usize));
        self.lanes[qi].push_back(id);
        set_bit(&mut self.link_active, link as usize);
        id
    }

    /// (uid, link, pos, v, lane) of every live agent of `kind` (0 car, 2 bicycle).
    pub(crate) fn test_kind(&self, kind: u8) -> Vec<(u32, u32, f32, f32, u8)> {
        self.vehs.iter().filter(|v| v.alive && v.kind == kind).map(|v| (v.uid, v.link, v.pos, v.v, v.lane)).collect()
    }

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
        let uid = self.uid_next;
        self.uid_next += 1;
        self.spawn_ped(uid, origin, dest, self.t, v, 1.0);
    }

    /// Pedestrian walking toward the mid-block crosswalk `xw` on its first link, crossing it and walking on.
    pub(crate) fn test_spawn_ped_mid(&mut self, xw: u32, v: f32) {
        let uid = self.uid_next;
        self.uid_next += 1;
        self.spawn_ped_mid(uid, xw, v);
    }
}
