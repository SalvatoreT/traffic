//! Vehicle state split by access frequency: `Veh` holds what the per-step car-following, movement and head-of-lane passes read for every
//! vehicle (two cache lines), `VehCold` the rest, in a parallel vector.

use super::*;

#[repr(C, align(64))]
pub(super) struct Veh {
    pub(super) pos: f32,
    pub(super) v: f32,
    pub(super) acc: f32,
    pub(super) drv: Drv,
    pub(super) uid: u32,
    pub(super) link: u32,
    /// Uid of the cyclist this driver is currently passing.
    pub(super) passing: u32,
    pub(super) frozen: bool,
    /// Agent kind: `KIND_CAR` or `KIND_BIKE`.
    pub(super) kind: u8,
    pub(super) go: bool,
    /// The vehicle slowed to queue speed behind another one on this link (it joined a queue), so a stop sign needs no second full stop.
    pub(super) queued: bool,
    pub(super) lane: u8,
    pub(super) alive: bool,
    pub(super) in_transit: bool,
    pub(super) through: bool,
    pub(super) route: Vec<u32>,
    pub(super) ridx: u32,
    /// Fixed destination curb position in the direction of end_link (NaN for a junction destination).
    pub(super) end_pos: f32,
    pub(super) end_link: Option<u32>,
    /// Time of the last lane change along a link.
    pub(super) lc_t: f64,
    /// Distance driven on this trip (m).
    pub(super) dist_m: f32,
    pub(super) ttc_leader: u32,
    pub(super) stop_t: f32,
    pub(super) wait_t: f32,
}

#[repr(C, align(64))]
pub(super) struct VehCold {
    /// Crosswalks the vehicle is on (front reached, tail not yet clear), `ped::XW_OFF` for an empty slot. First, so the per-step check reads one line.
    pub(super) xw_on: [ped::XwOn; 2],
    pub(super) blocked_space: bool,
    pub(super) registered: bool,
    pub(super) replan: bool,
    /// Recovery reasons (`REC_*`) the current permission to enter depends on.
    pub(super) go_rec: u8,
    /// The pass of `Veh::passing` is a close one, and it has been scored.
    pub(super) pass_close: bool,
    pub(super) pass_scored: bool,
    /// Entered its current link along the block (a local trip start) or leaves it there: its time on the link is not a traversal time.
    pub(super) mid_start: bool,
    /// Placed by initial loading: its trip started before time zero, so its trip time and delay are partial.
    pub(super) preplaced: bool,
    /// The crosswalk where the driver stopped or slowed for a pedestrian, until it passes it (`ped::NONE_XW` for none): that pass is not
    /// scored as a conflict.
    pub(super) ped_held: u32,
    /// Cyclist desired speed (m/s); unused for motor vehicles.
    pub(super) v0_abs: f32,
    /// Position on the current link where the trip's driven path on it began (free-flow reference of `link_ff_part`).
    pub(super) ff_from: f32,
    pub(super) ff_sum: f32,
    pub(super) t_enter: f64,
    pub(super) origin: u32,
    pub(super) dest: u32,
    /// Intent slot of a through car (`Simulation::n_intents` is "other"); `NO_INTENT` otherwise.
    pub(super) intent: u16,
    /// Assumed movement not yet made: replans run through it first.
    pub(super) via: Option<(u32, u32)>,
    pub(super) vplan: u32,
    pub(super) ct_counted: bool,
    /// Ramp (index + 1 in `Demand::ramps`) the car had planned when it was counted, and the off-ramp it has driven (0 for none).
    pub(super) on_ramp: u16,
    pub(super) off_ramp: u16,
    pub(super) noise_seed: u32,
    pub(super) t_depart: f64,
    /// Links entered on this trip, in order (cars): the no-backtracking rule and the wandering metrics read it.
    pub(super) trail: Vec<u32>,
    /// Index in `trail` of the first link left at or after t = 0 (links left during the settle interval do not count in the per-intent link usage).
    pub(super) trail_from: u32,
    /// En-route route changes so far, and when the last one (or the departure) happened.
    pub(super) switches: u16,
    pub(super) last_switch_t: f64,
    /// Follows live guidance (navigation app): re-evaluates its route at each epoch. Other drivers keep the departure route unless blocked.
    pub(super) guided: bool,
    pub(super) tr_mv: u32,
    pub(super) tr_frac: f32,
    /// Select-link recording (empty unless enabled): distinct consecutive named streets visited
    /// (name id, direction bucket) and the nominated links traversed as (link, index into the street list).
    pub(super) sl_streets: Vec<(u32, u8)>,
    pub(super) sl_hits: Vec<(u32, u32)>,
    /// Time the trip entered the network and its first position.
    pub(super) t_ins: f64,
    pub(super) entry_pos: f32,
}

const _: () = assert!(std::mem::size_of::<Veh>() == 128);

impl Veh {
    pub(super) fn blank() -> Veh {
        Veh {
            pos: 0.0,
            v: 0.0,
            acc: 0.0,
            drv: Drv { len: 4.5, fcomp: 1.0, a: 1.4, b: 2.0, braking_denom: 2.0 * (1.4_f32 * 2.0).sqrt(), t_hw: 1.3, s0: 2.0, gap_f: 1.0 },
            uid: 0,
            link: 0,
            passing: NONE_UID,
            frozen: false,
            kind: KIND_CAR,
            go: true,
            queued: false,
            lane: 0,
            alive: false,
            in_transit: false,
            through: false,
            route: Vec::new(),
            ridx: 0,
            end_pos: f32::NAN,
            end_link: None,
            lc_t: f64::NEG_INFINITY,
            dist_m: 0.0,
            ttc_leader: NONE_UID,
            stop_t: 0.0,
            wait_t: 0.0,
        }
    }
    #[inline]
    pub(super) fn next(&self) -> Option<u32> {
        self.route.get(self.ridx as usize).copied()
    }
}

impl VehCold {
    pub(super) fn blank() -> VehCold {
        VehCold {
            xw_on: [ped::XW_OFF; 2],
            blocked_space: false,
            registered: false,
            replan: false,
            go_rec: 0,
            pass_close: false,
            pass_scored: false,
            mid_start: false,
            preplaced: false,
            ped_held: ped::NONE_XW,
            v0_abs: 0.0,
            ff_from: 0.0,
            ff_sum: 0.0,
            t_enter: 0.0,
            origin: 0,
            dest: 0,
            intent: NO_INTENT,
            via: None,
            vplan: NO_PLAN,
            ct_counted: false,
            on_ramp: 0,
            off_ramp: 0,
            noise_seed: 0,
            t_depart: 0.0,
            trail: Vec::new(),
            trail_from: 0,
            switches: 0,
            last_switch_t: 0.0,
            guided: false,
            tr_mv: 0,
            tr_frac: 0.0,
            sl_streets: Vec::new(),
            sl_hits: Vec::new(),
            t_ins: 0.0,
            entry_pos: 0.0,
        }
    }

    /// Replace the state of a reused slot, keeping the buffers of the vectors `new` leaves empty.
    pub(super) fn reset(&mut self, mut new: VehCold) {
        if new.trail.capacity() == 0 {
            self.trail.clear();
            std::mem::swap(&mut self.trail, &mut new.trail);
        }
        if new.sl_streets.capacity() == 0 {
            self.sl_streets.clear();
            std::mem::swap(&mut self.sl_streets, &mut new.sl_streets);
        }
        if new.sl_hits.capacity() == 0 {
            self.sl_hits.clear();
            std::mem::swap(&mut self.sl_hits, &mut new.sl_hits);
        }
        *self = new;
    }
}
