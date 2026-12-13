//! Headless calibration run: loads a study area, runs the baseline, and reports modeled versus observed
//! select-link shares plus network health. See data/calibration/README.md.
//!
//! cargo run --release -p traffic-sim --bin calibrate -- --area rockridge --period pm_peak --minutes 60 --scale 1.0 --seed 1

#[path = "calibrate/intent.rs"]
mod intent;
#[path = "calibrate/multi.rs"]
mod multi;
#[path = "calibrate/odcost.rs"]
mod odcost;
#[path = "calibrate/zone.rs"]
mod zone;
#[path = "support/report_manifest.rs"]
mod report_manifest;
#[path = "support/sha256.rs"]
mod sha256;

use serde_json::{json, Value};
use std::cmp::Ordering;
use std::collections::{BinaryHeap, HashMap};
use std::fmt::Write as _;
use std::path::{Path, PathBuf};
use traffic_sim::model::{Config, Control, JunctionRecovery, Demand, FlowMode, Network, RoadClass};
use traffic_sim::sim::{LinkDetector, PathObservation, SelectLinkRecord, Simulation, StreetVisit};
use traffic_sim::wander::{summarize, TripMetric, WanderStats};

struct Args {
    area: String,
    period: String,
    minutes: f64,
    scale: f64,
    seed: u64,
    warmup_min: f64,
    local_factor: Option<f64>,
    /// `--guided-share <x>`: share of drivers following live guidance, 0 to 1 (default `params::GUIDED_SHARE`; `--reroute-share` is the old name).
    guided_share: Option<f64>,
    /// `--switch-band <x>`: relative indifference band of route switching (default `params::SWITCH_BAND`).
    switch_band: Option<f64>,
    /// `--route-dispersion <s>`: variance of perceived arc cost per second of arc cost (default `params::ROUTE_DISPERSION_S`).
    route_dispersion: Option<f64>,
    adapt_min: Option<f64>,
    motorway_removal: bool,
    no_rtor: bool,
    out: Option<PathBuf>,
    write: bool,
    link_flows: bool,
    /// `--select-od PATH`: write the origin-destination pairs and trip counts of every headline select-link block to this JSON file.
    select_od: Option<PathBuf>,
    /// `--cars-only`: drop bicycle and pedestrian flows for an A/B comparison.
    cars_only: bool,
    /// `--drop bicycle,pedestrian`: drop the listed modes' flows.
    drop: Vec<String>,
    /// `--demand PATH` / `--network PATH`: read these files instead of `public/data/<area>.{demand,network}.json` (for A/B runs of variant demand).
    demand_path: Option<PathBuf>,
    network_path: Option<PathBuf>,
    /// `--no-initial-load`: start from an empty network (the default places agents already en route, then settles).
    no_initial_load: bool,
    /// `--seeds 1-10 --jobs N`: run these seeds as parallel child processes and write a summary across seeds plus the first seed in full.
    seeds: Option<Vec<u64>>,
    jobs: usize,
    /// `--keep-seeds DIR`: keep every seed's own report (with per-link flows) in DIR.
    keep_seeds: Option<PathBuf>,
    /// `--junction-recovery physical|no_behavioral|historical`: junction recovery policy (sensitivity checks; default `physical`).
    junction_recovery: Option<JunctionRecovery>,
    /// `--od-costs PATH`: write the router's costs of the driven and the arterial route of every through trip on the counted blocks (and on `--od-links`) to this JSON file.
    od_costs: Option<PathBuf>,
    od_links: Vec<u32>,
    /// `--node-report PATH` (round 32): per link after the warm-up, exits, standing vehicles, the share of 5 s samples with the link near jam density,
    /// gridlock removals, and the mean signal plan of every signal (sampled every 5 min), as JSON for locating capacity deficits.
    node_report: Option<PathBuf>,
    /// `--no-lane-changes`: keep every vehicle in the lane it entered by (A/B check of lane changes along a link).
    no_lane_changes: bool,
    /// `--coord-max-m M`: longest link joining coordinated signals (0 turns coordination off).
    coord_max_m: Option<f64>,
    /// Permissive left turns by the queue-first gap model (`Config::queue_first_left`, default on); `--no-queue-first-left` restores the
    /// earlier rule for A/B checks, `--queue-first-left` states the default.
    queue_first_left: Option<bool>,
    /// `--single-control-charge` / `--no-single-control-charge`: the router charges each junction's control delay once (`Config::single_control_charge`;
    /// the default is `params::SINGLE_CONTROL_CHARGE`, on from round 59).
    single_control_charge: Option<bool>,
}

fn parse_args() -> Args {
    let mut a = Args { area: "rockridge".into(), period: "pm_peak".into(), minutes: 60.0, scale: 1.0, seed: 1, warmup_min: 10.0, local_factor: None, guided_share: None, switch_band: None, route_dispersion: None, adapt_min: None, motorway_removal: false, no_rtor: false, out: None, write: true, link_flows: false, select_od: None, cars_only: false, drop: Vec::new(), demand_path: None, network_path: None, no_initial_load: false, seeds: None, jobs: 4, keep_seeds: None, junction_recovery: None, od_costs: None, od_links: Vec::new(), node_report: None, no_lane_changes: false, coord_max_m: None, queue_first_left: None, single_control_charge: None };
    let argv: Vec<String> = std::env::args().skip(1).collect();
    let mut i = 0;
    while i < argv.len() {
        let k = argv[i].as_str();
        let mut val = || {
            i += 1;
            argv.get(i).cloned().unwrap_or_else(|| usage(&format!("{k} needs a value")))
        };
        match k {
            "--area" => a.area = val(),
            "--period" => a.period = val(),
            "--minutes" => a.minutes = val().parse().unwrap_or_else(|_| usage("bad --minutes")),
            "--scale" => a.scale = val().parse().unwrap_or_else(|_| usage("bad --scale")),
            "--seed" => a.seed = val().parse().unwrap_or_else(|_| usage("bad --seed")),
            "--warmup" => a.warmup_min = val().parse().unwrap_or_else(|_| usage("bad --warmup")),
            "--guided-share" | "--reroute-share" => a.guided_share = Some(val().parse().unwrap_or_else(|_| usage("bad --guided-share"))),
            "--switch-band" => a.switch_band = Some(val().parse().unwrap_or_else(|_| usage("bad --switch-band"))),
            "--route-dispersion" => a.route_dispersion = Some(val().parse().unwrap_or_else(|_| usage("bad --route-dispersion"))),
            "--local-factor" => a.local_factor = Some(val().parse().unwrap_or_else(|_| usage("bad --local-factor"))),
            "--adapt-min" => a.adapt_min = Some(val().parse().unwrap_or_else(|_| usage("bad --adapt-min"))),
            "--motorway-removal" => a.motorway_removal = true,
            "--no-rtor" => a.no_rtor = true,
            "--no-initial-load" => a.no_initial_load = true,
            "--select-od" => a.select_od = Some(PathBuf::from(val())),
            "--out" => a.out = Some(PathBuf::from(val())),
            "--no-write" => a.write = false,
            "--link-flows" => a.link_flows = true,
            "--seeds" => a.seeds = Some(multi::parse_seeds(&val()).unwrap_or_else(|| usage("bad --seeds (use 1-10 or 1,2,5)"))),
            "--jobs" => a.jobs = val().parse().unwrap_or_else(|_| usage("bad --jobs")),
            "--keep-seeds" => a.keep_seeds = Some(PathBuf::from(val())),
            "--cars-only" => a.cars_only = true,
            "--demand" => a.demand_path = Some(PathBuf::from(val())),
            "--network" => a.network_path = Some(PathBuf::from(val())),
            "--junction-recovery" => a.junction_recovery = Some(serde_json::from_value(Value::String(val())).unwrap_or_else(|_| usage("bad --junction-recovery (physical, no_behavioral, historical)"))),
            "--od-costs" => a.od_costs = Some(PathBuf::from(val())),
            "--no-lane-changes" => a.no_lane_changes = true,
            "--queue-first-left" => a.queue_first_left = Some(true),
            "--no-queue-first-left" => a.queue_first_left = Some(false),
            "--single-control-charge" => a.single_control_charge = Some(true),
            "--no-single-control-charge" => a.single_control_charge = Some(false),
            "--coord-max-m" => a.coord_max_m = Some(val().parse().unwrap_or_else(|_| usage("bad --coord-max-m"))),
            "--node-report" => a.node_report = Some(PathBuf::from(val())),
            "--od-links" => a.od_links = val().split(',').filter_map(|x| x.parse().ok()).collect(),
            "--drop" => a.drop = val().split(',').map(String::from).collect(),
            "-h" | "--help" => usage(""),
            _ => usage(&format!("unknown argument {k}")),
        }
        i += 1;
    }
    if !a.minutes.is_finite() || a.minutes <= 0.0 || !a.warmup_min.is_finite() || a.warmup_min < 0.0 || (a.minutes >= 30.0 && a.warmup_min >= a.minutes) {
        usage("minutes must be positive and the warmup must leave a measurement window");
    }
    a
}

/// A dependency group of the split whose source observations are daily totals (tools/lib/lineage.ts `isDerivedGroup`).
fn is_derived_group(group: &Value) -> bool {
    group["observations"].as_array().into_iter().flatten().filter_map(Value::as_str).any(|o| o.starts_with("ov ") || o.starts_with("ramp-row "))
}

fn usage(msg: &str) -> ! {
    if !msg.is_empty() {
        eprintln!("error: {msg}");
    }
    eprintln!("usage: calibrate [--area rockridge] [--period pm_peak] [--minutes 60] [--scale 1.0] [--seed 1] [--warmup 10] [--adapt-min 5] [--motorway-removal] [--no-rtor] [--no-initial-load] [--single-control-charge|--no-single-control-charge] [--out DIR] [--no-write] [--link-flows] [--cars-only] [--junction-recovery physical]");
    std::process::exit(if msg.is_empty() { 0 } else { 2 });
}

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

fn bearing(net: &Network, l: usize) -> f64 {
    let g = &net.links[l].geometry;
    let (a, b) = (g.first().copied().unwrap_or([0.0, 0.0]), g.last().copied().unwrap_or([0.0, 1.0]));
    (b[0] - a[0]).atan2(b[1] - a[1]).to_degrees().rem_euclid(360.0)
}

fn ang_diff(a: f64, b: f64) -> f64 {
    let d = (a - b).abs() % 360.0;
    if d > 180.0 {
        360.0 - d
    } else {
        d
    }
}

fn dir_char(brg: f64) -> char {
    ['N', 'E', 'S', 'W'][(((brg + 45.0) / 90.0) as usize) % 4]
}

fn same(a: &str, b: &str) -> bool {
    a.eq_ignore_ascii_case(b)
}

/// Street name without trailing qualifiers such as "north of X".
fn base_street(s: &str) -> String {
    let low = s.to_lowercase();
    for q in [" north of ", " south of ", " east of ", " west of "] {
        if let Some(i) = low.find(q) {
            return s[..i].to_string();
        }
    }
    s.to_string()
}

enum Via {
    Freeway,
    Street(String, Option<char>),
}

/// "Telegraph Avenue north of Alcatraz Avenue" -> ('N', "Alcatraz Avenue"): the side of the cross street the visited part of the street lies on.
fn via_qualifier(s: &str) -> Option<(char, String)> {
    let low = s.to_lowercase();
    for (q, c) in [(" north of ", 'N'), (" south of ", 'S'), (" east of ", 'E'), (" west of ", 'W')] {
        if let Some(i) = low.find(q) {
            return Some((c, s[i + q.len()..].to_string()));
        }
    }
    None
}

/// Links of `street` lying on side `side` of its crossing with `cross` (link midpoint beyond the crossing node along that compass axis).
fn qualified_links(net: &Network, street: &str, side: char, cross: &str) -> Vec<u32> {
    let nn = net.nodes.len();
    let mut at: Vec<Vec<usize>> = vec![Vec::new(); nn];
    for (l, k) in net.links.iter().enumerate() {
        at[k.from as usize].push(l);
        at[k.to as usize].push(l);
    }
    let Some(n) = (0..nn).find(|&n| at[n].iter().any(|&l| same(&net.links[l].name, street)) && at[n].iter().any(|&l| same(&net.links[l].name, cross))) else { return Vec::new() };
    let (px, py) = (net.nodes[n].x, net.nodes[n].y);
    (0..net.links.len())
        .filter(|&l| {
            let k = &net.links[l];
            if !same(&k.name, street) || k.class == RoadClass::Motorway {
                return false;
            }
            let (a, b) = (&net.nodes[k.from as usize], &net.nodes[k.to as usize]);
            let (mx, my) = ((a.x + b.x) / 2.0, (a.y + b.y) / 2.0);
            match side {
                'N' => my > py,
                'S' => my < py,
                'E' => mx > px,
                _ => mx < px,
            }
        })
        .map(|l| l as u32)
        .collect()
}

fn parse_via(s: &str) -> Via {
    if s.eq_ignore_ascii_case("freeway") {
        return Via::Freeway;
    }
    let base = base_street(s);
    for (suf, c) in [(" NB", 'N'), (" SB", 'S'), (" EB", 'E'), (" WB", 'W')] {
        if let Some(st) = base.strip_suffix(suf) {
            return Via::Street(st.to_string(), Some(c));
        }
    }
    Via::Street(base, None)
}

fn visit_matches(v: &StreetVisit, name: &str, dir: Option<char>) -> bool {
    same(&v.name, name) && dir.map_or(true, |d| v.dir == d)
}

/// Links of the named street between two cross streets, in the stated direction of travel.
/// Returns the link ids, whether they cover the full observed path, and a note describing how they were found.
fn resolve_block(net: &Network, street: &str, dir: &str, between: &[String]) -> (Vec<u32>, bool, String) {
    let want = match dir {
        "NB" => 0.0,
        "EB" => 90.0,
        "SB" => 180.0,
        _ => 270.0,
    };
    let street_links: Vec<usize> = (0..net.links.len())
        .filter(|&l| same(&net.links[l].name, street) && net.links[l].class != RoadClass::Motorway && ang_diff(bearing(net, l), want) <= 75.0)
        .collect();
    let nn = net.nodes.len();
    let mut inc: Vec<Vec<usize>> = vec![Vec::new(); nn];
    for (l, k) in net.links.iter().enumerate() {
        inc[k.from as usize].push(l);
        inc[k.to as usize].push(l);
    }
    let cross_nodes = |x: &str| -> Vec<usize> {
        (0..nn)
            .filter(|&n| inc[n].iter().any(|&l| same(&net.links[l].name, x)) && inc[n].iter().any(|&l| same(&net.links[l].name, street)))
            .collect()
    };
    let fallback = |why: &str| -> (Vec<u32>, bool, String) {
        let v: Vec<u32> = street_links.iter().filter(|&&l| net.links[l].in_study_area).map(|&l| l as u32).collect();
        (v, false, format!("FALLBACK ({why}): all study-area {street} {dir} links"))
    };
    if between.len() != 2 {
        return fallback("no between pair");
    }
    let mut out_adj: HashMap<usize, Vec<usize>> = HashMap::new();
    for &l in &street_links {
        out_adj.entry(net.links[l].from as usize).or_default().push(l);
    }
    for order in [[0usize, 1], [1, 0]] {
        let a = cross_nodes(&between[order[0]]);
        let b = cross_nodes(&between[order[1]]);
        if a.is_empty() || b.is_empty() {
            continue;
        }
        // Dijkstra over the street's own directed links.
        let mut dist: HashMap<usize, f64> = HashMap::new();
        let mut prev: HashMap<usize, usize> = HashMap::new();
        let mut heap = BinaryHeap::new();
        for &s in &a {
            dist.insert(s, 0.0);
            heap.push((std::cmp::Reverse((0.0f64 * 1000.0) as u64), s));
        }
        while let Some((std::cmp::Reverse(d1000), n)) = heap.pop() {
            let d = d1000 as f64 / 1000.0;
            if d > *dist.get(&n).unwrap_or(&f64::INFINITY) + 1e-9 {
                continue;
            }
            for &l in out_adj.get(&n).map(|v| v.as_slice()).unwrap_or(&[]) {
                let m = net.links[l].to as usize;
                let nd = d + net.links[l].length;
                if nd < *dist.get(&m).unwrap_or(&f64::INFINITY) {
                    dist.insert(m, nd);
                    prev.insert(m, l);
                    heap.push((std::cmp::Reverse((nd * 1000.0) as u64), m));
                }
            }
        }
        let best = b.iter().filter(|n| dist.contains_key(n) && !a.contains(n)).min_by(|x, y| dist[x].partial_cmp(&dist[y]).unwrap_or(Ordering::Equal));
        if let Some(&end) = best {
            let mut path = Vec::new();
            let mut n = end;
            while let Some(&l) = prev.get(&n) {
                path.push(l as u32);
                n = net.links[l].from as usize;
                if a.contains(&n) {
                    break;
                }
            }
            path.reverse();
            return (path, true, format!("path {} -> {} ({:.0} m)", between[order[0]], between[order[1]], dist[&end]));
        }
    }
    fallback("no path between the cross streets")
}

struct ShareRow {
    target: String,
    side: &'static str,
    via: String,
    observed: f64,
    observed_pm: Option<f64>,
    modeled: f64,
    n: usize,
    headline: bool,
}

fn pct1(x: f64) -> String {
    format!("{:.1}%", 100.0 * x)
}

fn pct(x: f64) -> String {
    format!("{:.0}%", 100.0 * x)
}

fn street_label(net: &Network, n: usize, inc: &[Vec<usize>]) -> String {
    let mut names: Vec<String> = Vec::new();
    for &l in &inc[n] {
        let nm = &net.links[l].name;
        if !nm.is_empty() && !names.contains(nm) {
            names.push(nm.clone());
        }
    }
    names.sort();
    if names.is_empty() {
        "(unnamed)".into()
    } else {
        names.into_iter().take(3).collect::<Vec<_>>().join(" / ")
    }
}

/// Modeled green (s) of an observed approach with these links: the greens of every phase that holds one of them, so an approach of a
/// lead-lag (in two phases with no clearance between them) gets its whole green.
fn approach_green(groups: &[Vec<u32>], greens: &[f32], links: &[u32]) -> Option<f32> {
    let mut phases = groups.iter().zip(greens).filter(|(gr, _)| gr.iter().any(|l| links.contains(l))).peekable();
    phases.peek()?;
    Some(phases.map(|(_, g)| g).sum())
}

fn ctrl_str(c: Control) -> &'static str {
    match c {
        Control::Signal => "signal",
        Control::AllWayStop => "all_way_stop",
        Control::TwoWayStop => "two_way_stop",
        Control::Uncontrolled => "uncontrolled",
        Control::TrafficCircle => "traffic_circle",
    }
}

/// What a report needs to say about itself so that an assessment can tell whether runs belong together (change protect-calibration-evidence, D3).
fn run_manifest(args: &Args, root: &Path, net_path: &Path, dem_path: &Path, dem_json: &str) -> Value {
    #[derive(serde::Deserialize)]
    struct Built {
        build: Option<Value>,
    }
    let build = serde_json::from_str::<Built>(dem_json).ok().and_then(|b| b.build);
    let a = &args.area;
    let config_rel = format!("data/demand/{a}.config.json");
    let config: Value = std::fs::read(root.join(&config_rel)).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or(Value::Null);
    let default_split = format!("data/demand/{a}.split.json");
    let split_rel = config["countFit"]["validation"]["splitFile"].as_str().unwrap_or(&default_split);
    let count_ref = if config["volunteerCount"]["enabled"] == true {
        config["volunteerCount"]["file"].as_str().map(|f| report_manifest::input(root, f))
    } else {
        None
    };
    let mut manifest = json!({
        "schema": report_manifest::SCHEMA,
        "simulator": report_manifest::simulator(root),
        "inputs": {
            "network": report_manifest::input_at(root, net_path),
            "demand": report_manifest::input_at(root, dem_path),
            "demandBuild": build,
            "targets": report_manifest::input(root, &format!("data/calibration/{a}.targets.json")),
            "stations": report_manifest::input(root, &format!("data/demand/{a}.stations.json")),
            "split": report_manifest::input(root, split_rel),
            "countFile": count_ref,
            "demandConfig": report_manifest::input(root, &config_rel),
            "areaConfig": report_manifest::input(root, &format!("data/areas/{a}.json")),
            "groups": report_manifest::input(root, &format!("data/demand/{a}.groups.json")),
        },
        "run": {
            "area": args.area, "period": args.period, "scale": args.scale, "seed": args.seed, "minutes": args.minutes,
            "warmupMin": args.warmup_min,
            "measurementWindow": {"fromMin": if args.minutes >= 30.0 { args.warmup_min } else { 0.0 }, "toMin": args.minutes},
            "initialLoad": !args.no_initial_load,
            "settings": {
                "localFactor": args.local_factor, "guidedShare": args.guided_share, "switchBand": args.switch_band, "routeDispersion": args.route_dispersion, "adaptMin": args.adapt_min,
                "motorwayRemoval": args.motorway_removal, "noRtor": args.no_rtor, "junctionRecovery": args.junction_recovery, "carsOnly": args.cars_only, "drop": args.drop, "noLaneChanges": args.no_lane_changes, "coordMaxM": args.coord_max_m, "queueFirstLeft": args.queue_first_left.unwrap_or(true),
            },
        },
    });
    if args.single_control_charge.unwrap_or(traffic_sim::params::SINGLE_CONTROL_CHARGE) {
        manifest["run"]["settings"]["singleControlCharge"] = json!(true);
    }
    manifest
}

fn main() {
    let args = parse_args();
    let root = root();
    if let Some(seeds) = args.seeds.clone() {
        let targets: Value = serde_json::from_str(&std::fs::read_to_string(root.join(format!("data/calibration/{}.targets.json", args.area))).expect("targets")).expect("targets json");
        let raw: Vec<String> = std::env::args().skip(1).collect();
        let mut base = Vec::new();
        let mut i = 0;
        while i < raw.len() {
            match raw[i].as_str() {
                "--seeds" | "--jobs" | "--keep-seeds" | "--seed" | "--out" => i += 1,
                "--link-flows" | "--no-write" => {}
                _ => base.push(raw[i].clone()),
            }
            i += 1;
        }
        let out = args.out.clone().unwrap_or_else(|| root.join("data/calibration/reports"));
        let prefix = format!("{}-{}-s{}", args.area, args.period, args.scale);
        let groups: Option<Value> = std::fs::read_to_string(root.join(format!("data/demand/{}.groups.json", args.area))).ok().and_then(|t| serde_json::from_str(&t).ok());
        multi::run(multi::Multi { exe: std::env::current_exe().expect("exe"), base_args: base, seeds, jobs: args.jobs, out, keep: args.keep_seeds.clone(), write: args.write, stem_prefix: prefix, targets: &targets, groups });
        return;
    }
    let read = |p: PathBuf| std::fs::read_to_string(&p).unwrap_or_else(|e| usage(&format!("cannot read {}: {e}", p.display())));
    let net_path = args.network_path.clone().unwrap_or_else(|| root.join(format!("public/data/{}.network.json", args.area)));
    let dem_path = args.demand_path.clone().unwrap_or_else(|| root.join(format!("public/data/{}.demand.json", args.area)));
    let net_json = read(net_path.clone());
    let dem_json = read(dem_path.clone());
    let manifest = run_manifest(&args, &root, &net_path, &dem_path, &dem_json);
    // The stations file describes both fit views. A training build withholds the frozen
    // groups and overlapping aggregate stations; the shipped fit uses them.
    let inputs = &manifest["inputs"];
    let build = &inputs["demandBuild"];
    let fitted_view = build["view"].as_str().filter(|_| build["split"].is_string() && build["split"] == inputs["split"]["sha256"]
        && build["network"].is_string() && build["network"] == inputs["network"]["sha256"]
        && build["config"].is_string() && build["config"] == inputs["demandConfig"]["sha256"]
        && build.get("countFile").is_some() && (inputs["countFile"].is_null() || inputs["countFile"]["sha256"].is_string())
        && build["countFile"] == inputs["countFile"]["sha256"]);
    let mut withheld = std::collections::HashSet::new();
    if fitted_view == Some("training") {
        let split: Value = serde_json::from_str(&read(root.join(inputs["split"]["path"].as_str().expect("split file")))).expect("split json");
        // Derived targets (a daily total times assumed factors: Caltrans AADT records `ov ...`, ramp ADT rows `ramp-row ...`) are never held out; tools/lib/lineage.ts `isHeldGroup`.
        for group in split["groups"].as_array().into_iter().flatten().filter(|g| g["held"] == true && !is_derived_group(g)) {
            withheld.extend(group["stations"].as_array().into_iter().flatten().filter_map(Value::as_str).map(str::to_owned));
        }
        withheld.extend(split["withheldAggregates"].as_array().into_iter().flatten().filter_map(|r| r["station"].as_str().map(str::to_owned)));
    }
    let targets: Value = serde_json::from_str(&read(root.join(format!("data/calibration/{}.targets.json", args.area)))).expect("targets json");
    let net: Network = serde_json::from_str(&net_json).expect("network");
    let mut demand: Demand = serde_json::from_str(&dem_json).expect("demand");
    #[derive(serde::Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct PedestrianCount { node: u32, period: String, observed_per_hour: f64, planned_per_hour: Option<f64> }
    #[derive(serde::Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct CountMetadata { pedestrian_count: Option<PedestrianCount> }
    let count_metadata: CountMetadata = serde_json::from_str(&dem_json).expect("pedestrian count metadata");
    let ped_count = count_metadata.pedestrian_count.filter(|c| c.period == args.period && (c.node as usize) < net.nodes.len());
    if args.cars_only {
        for p in demand.periods.iter_mut() {
            p.flows.retain(|f| f.mode == FlowMode::Car);
        }
    }
    for p in demand.periods.iter_mut() {
        p.flows.retain(|f| !args.drop.iter().any(|d| (d == "bicycle" && f.mode == FlowMode::Bicycle) || (d == "pedestrian" && f.mode == FlowMode::Pedestrian)));
    }
    let nn = net.nodes.len();
    let mut inc: Vec<Vec<usize>> = vec![Vec::new(); nn];
    for (l, k) in net.links.iter().enumerate() {
        inc[k.from as usize].push(l);
        inc[k.to as usize].push(l);
    }

    // ---- resolve targets
    struct Target {
        label: String,
        links: Vec<u32>,
        full_path: bool,
        note: String,
        from: Vec<(String, f64, Option<f64>)>,
        to: Vec<(String, f64, Option<f64>)>,
        observed_vph: Option<f64>,
        whole_street: Option<f64>,
        counter: Option<usize>,
    }
    let shares = |v: &Value| -> Vec<(String, f64, Option<f64>)> {
        v.as_array()
            .map(|a| a.iter().map(|e| (e["via"].as_str().unwrap_or("").to_string(), e["share"].as_f64().unwrap_or(0.0), e["pmPeakShare"].as_f64())).collect())
            .unwrap_or_default()
    };
    let mut tgts: Vec<Target> = Vec::new();
    for t in targets["selectLink"].as_array().map(|v| v.as_slice()).unwrap_or(&[]) {
        let street = t["street"].as_str().unwrap_or("");
        let dir = t["direction"].as_str().unwrap_or("NB");
        let between: Vec<String> = t["between"].as_array().map(|a| a.iter().filter_map(|x| x.as_str().map(String::from)).collect()).unwrap_or_default();
        let (links, full_path, note) = resolve_block(&net, street, dir, &between);
        tgts.push(Target { label: format!("{street} {dir}"), links, full_path, note, from: shares(&t["from"]), to: shares(&t["to"]), observed_vph: t["observedVehPerHour"][&args.period].as_f64(), whole_street: t["wholeStreetVehPerHour"][&args.period].as_f64(), counter: None });
    }

    // ---- freeway ramps: surface nodes touched by motorway-class and surface links
    struct Ramp {
        node: usize,
        on: bool,
        links: Vec<u32>,
    }
    let mut ramps: Vec<Ramp> = Vec::new();
    for n in 0..nn {
        let fw: Vec<usize> = inc[n].iter().copied().filter(|&l| net.links[l].class == RoadClass::Motorway).collect();
        let surf = inc[n].iter().any(|&l| net.links[l].class != RoadClass::Motorway);
        if fw.is_empty() || !surf {
            continue;
        }
        let on: Vec<u32> = fw.iter().filter(|&&l| net.links[l].from as usize == n).map(|&l| l as u32).collect();
        let off: Vec<u32> = fw.iter().filter(|&&l| net.links[l].to as usize == n).map(|&l| l as u32).collect();
        if !on.is_empty() {
            ramps.push(Ramp { node: n, on: true, links: on });
        }
        if !off.is_empty() {
            ramps.push(Ramp { node: n, on: false, links: off });
        }
    }

    let mut sel: Vec<u32> = tgts.iter().flat_map(|t| t.links.iter().copied()).collect();
    sel.extend(ramps.iter().flat_map(|r| r.links.iter().copied()));
    // Qualified ramp via-streets ("Telegraph Avenue north of Alcatraz Avenue"): the street's links on that side are select links too.
    let mut qual: HashMap<String, Vec<u32>> = HashMap::new();
    for key in ["ontoFreewayFromNorth", "fromFreewayGoingNorth"] {
        for e in targets["freewayRamp"][key].as_array().map(|v| v.as_slice()).unwrap_or(&[]) {
            let via = e["via"].as_str().unwrap_or("");
            if let Some((side, cross)) = via_qualifier(via) {
                if let Via::Street(name, _) = parse_via(via) {
                    let ls = qualified_links(&net, &name, side, &cross);
                    sel.extend(ls.iter().copied());
                    qual.insert(via.to_string(), ls);
                }
            }
        }
    }
    // Route features and physical screenlines come from the stations file produced by the demand build.
    struct Feat {
        id: String,
        label: String,
        path: PathObservation,
        od_counter: Option<usize>,
        counter: Option<usize>,
        fitted_target: Option<f64>,
    }
    let mut feats: Vec<Feat> = Vec::new();
    // Link stations (round 42): with --select-od their pairs are written too, each trip counted once per station link it used.
    let mut link_st: Vec<(String, Vec<(u32, LinkDetector)>)> = Vec::new();
    if let Ok(txt) = std::fs::read_to_string(root.join(format!("data/demand/{}.stations.json", args.area))) {
        if let Ok(v) = serde_json::from_str::<Value>(&txt) {
            for st in v["stations"].as_array().map(|a| a.as_slice()).unwrap_or(&[]) {
                let ls: Vec<u32> = st["links"].as_array().map(|a| a.iter().filter_map(|x| x.as_u64().map(|x| x as u32)).collect()).unwrap_or_default();
                if args.select_od.is_some() && !ls.is_empty() {
                    let detectors = if let Some(ends) = st["detectors"].as_array() {
                        assert_eq!(ends.len(), ls.len(), "one detector per link for station {}", st["id"]);
                        ls.iter().zip(ends).map(|(&l, d)| (l, match d.as_str() {
                            Some("start") => LinkDetector::Start,
                            Some("stop") => LinkDetector::Stop,
                            _ => panic!("unknown detector {d} for station {}", st["id"]),
                        })).collect()
                    } else if st["kind"] == "ramp" || st["kind"] == "tmc" {
                        Vec::new()
                    } else {
                        ls.iter().map(|&l| (l, LinkDetector::BlockUse)).collect()
                    };
                    if !detectors.is_empty() {
                        link_st.push((st["id"].as_str().unwrap_or("").to_string(), detectors));
                    }
                }
                let f = &st["feature"];
                let (kind, a, b) = (f["kind"].as_str().unwrap_or(""), f["a"].as_u64().or(f["first"].as_u64()), f["b"].as_u64().or(f["last"].as_u64()));
                if let (true, Some(a), Some(b)) = (kind == "move" || kind == "path", a, b) {
                    let (first, last) = (a as u32, b as u32);
                    let path = if let Some(links) = f["links"].as_array() {
                        let path: Vec<u32> = links.iter().map(|v| v.as_u64().and_then(|n| u32::try_from(n).ok()).expect("invalid corridor link id")).collect();
                        assert!(path.first() == Some(&first) && path.last() == Some(&last), "corridor endpoints disagree with station {}", st["id"]);
                        if f["junction"] == true { PathObservation::SplitJunction(path) } else { PathObservation::WholeStreet(path) }
                    } else if kind == "path" && st["source"] == "volunteer-count" {
                        // Older station files contain only the endpoints of a whole-street observation.
                        let Some(t) = tgts.iter().find(|t| t.full_path && t.links.first() == Some(&first) && t.links.last() == Some(&last)) else {
                            eprintln!("skipping whole-street station {}: cannot resolve its complete corridor", st["id"]);
                            continue;
                        };
                        PathObservation::WholeStreet(t.links.clone())
                    } else if kind == "move" {
                        PathObservation::Movement(first, last)
                    } else {
                        eprintln!("skipping split-junction station {}: no interior path supplied", st["id"]);
                        continue;
                    };
                    feats.push(Feat { id: st["id"].as_str().unwrap_or("").to_string(), label: st["label"].as_str().unwrap_or("").to_string(), path, counter: None, od_counter: None, fitted_target: st["target"][&args.period].as_f64().filter(|v| *v > 0. && !withheld.contains(st["id"].as_str().unwrap_or(""))) });
                }
            }
        }
    }
    // Residential and service links inside the study area: a through trip that uses one is cut-through (intent map, round 21).
    let study_local: Vec<u32> = (0..net.links.len()).filter(|&l| net.links[l].in_study_area && matches!(net.links[l].class, RoadClass::Residential | RoadClass::Service)).map(|l| l as u32).collect();
    sel.extend(study_local.iter().copied());
    sel.sort_unstable();
    sel.dedup();

    // ---- run
    let cfg = Config { seed: args.seed, period: args.period.clone(), demand_scale: args.scale, select_links: sel, local_cost_factor: args.local_factor, guided_share: args.guided_share, switch_band: args.switch_band, route_dispersion: args.route_dispersion, record_trips: true, signal_adapt_min: args.adapt_min, motorway_gridlock_removal: args.motorway_removal, no_right_turn_on_red: args.no_rtor, initial_load: !args.no_initial_load, junction_recovery: args.junction_recovery.unwrap_or_default(), lane_changes: if args.no_lane_changes { Some(false) } else { None }, coord_max_m: args.coord_max_m, queue_first_left: args.queue_first_left, single_control_charge: args.single_control_charge, ..Default::default() };
    let mut sim = Simulation::from_parts(net.clone(), demand.clone(), cfg).expect("sim");
    let total_s = args.minutes * 60.0;
    let warm_s = if total_s >= 1800.0 { args.warmup_min * 60.0 } else { 0.0 };
    let elapsed_h = (total_s - warm_s) / 3600.0;
    for t in &mut tgts {
        if t.full_path {
            t.counter = Some(sim.observe_corridor(&t.links, warm_s).expect("resolved directed corridor"));
        }
    }
    for f in &mut feats {
        f.counter = Some(sim.observe_path(f.path.clone(), warm_s).expect("station observation path"));
        if args.select_od.is_some() {
            f.od_counter = Some(sim.observe_path(f.path.clone(), 0.0).expect("station observation path"));
        }
    }
    for (_, detectors) in &link_st {
        for &(l, end) in detectors {
            sim.observe_link_detector(l, end);
        }
    }
    let t0 = std::time::Instant::now();
    #[derive(Clone)]
    struct Sample {
        t: f64,
        veh: u64,
        backlog: u64,
        completed: u64,
        removed: u64,
        art_speed: f64,
    }
    let mut series: Vec<Sample> = Vec::new();
    let (mut last_t, mut last_vs) = (0.0, 0.0);
    let mut exits0: Vec<u32> = vec![0; net.links.len()];
    let mut stop0 = vec![0; net.links.len()];
    let mut start0 = vec![0; net.links.len()];
    let mut delay0: Vec<f32> = vec![0.0; net.links.len()];
    let mut t = 0.0;
    // Events carry the start time of their fixed simulation step. Snapshot just before
    // the first step whose events fall in the measurement window.
    let warm_boundary = (warm_s / traffic_sim::params::DT).ceil() * traffic_sim::params::DT;
    let mut warmed = warm_s == 0.0;
    let mut ped_crossings_start = 0;
    let mut ped_window_start = 0.0;
    let mut snaps = odcost::Snaps::new();
    let mut nr_full: Vec<u32> = vec![0; net.links.len()];
    let mut nr_samples = 0u32;
    let mut nr_stop0: Vec<f32> = vec![0.0; net.links.len()];
    let mut nr_plans: std::collections::BTreeMap<u32, (f64, Vec<f64>, u32)> = std::collections::BTreeMap::new();
    if args.od_costs.is_some() {
        snaps.take(0.0, &sim);
    }
    // CAL_TRACE="<every s>:<from min>:<to min>:<link,link,...>" prints the lanes of the listed links to stderr.
    let trace: Option<(f64, f64, f64, Vec<u32>)> = std::env::var("CAL_TRACE").ok().and_then(|v| {
        let p: Vec<&str> = v.split(':').collect();
        Some((p.first()?.parse().ok()?, p.get(1)?.parse::<f64>().ok()? * 60.0, p.get(2)?.parse::<f64>().ok()? * 60.0, p.get(3)?.split(',').filter_map(|x| x.parse().ok()).collect()))
    });
    // Judged zone of the stability rule (round 37): observed between steps only, so the run is unchanged.
    let zone_cfg: Value = std::fs::read_to_string(root.join(format!("data/areas/{}.json", args.area))).ok().and_then(|t| serde_json::from_str(&t).ok()).unwrap_or(Value::Null);
    let judged_zone = zone::buffer_from_area(&zone_cfg).map(|b| zone::Zone::new(&net, b));
    let bounding = zone::bounding_streets(&net, &zone_cfg, judged_zone.as_ref());
    let mut queues = vec![zone::QueueTrack::default(); bounding.len()];
    let mut snap = zone::Snapshot::default();
    let mut clearings: Vec<zone::Clearing> = Vec::new();
    let mut glog_n = 0usize;
    while t < total_s - 1e-9 {
        let dt = if trace.as_ref().map_or(false, |x| x.0 < 5.0 && t + 5.0 >= x.1 && t <= x.2) { 1.0f64 } else { 5.0f64 }.min(total_s - t);
        let dt = if warmed { dt } else { dt.min(warm_boundary - t) };
        sim.step(dt);
        t += dt;
        if judged_zone.is_some() {
            let glog = sim.debug_gridlock();
            for &(l, tt) in &glog[glog_n..] {
                clearings.push(zone::Clearing { link: l, t: tt, chain: snap.component(l) });
            }
            glog_n = glog.len();
            snap = zone::Snapshot::from_parts(&sim.debug_stuck(zone::CHAIN_MIN_WAIT_S), &sim.debug_held(zone::CHAIN_MIN_WAIT_S));
            if warmed {
                zone::track_queues(&net, &bounding, &sim.debug_link_load(), t, &mut queues);
            }
        }
        if let Some((every, from, to, links)) = &trace {
            if t >= *from && t <= *to && (t % every).abs() < 1e-6 {
                eprintln!("t {:.0} ({:.1} min)", t, t / 60.0);
                for line in sim.debug_links(links) {
                    eprintln!("  {line}");
                }
            }
        }
        if args.od_costs.is_some() && (t % 60.0).abs() < 1e-6 {
            snaps.take(t, &sim);
        }
        if args.node_report.is_some() && warmed {
            let ls = sim.link_stats();
            for (l, k) in net.links.iter().enumerate() {
                let count = ls[l * 4 + 3] as f64 * k.length / 1000.0;
                if count >= 0.8 * k.lanes.max(1) as f64 * k.length / 6.5 {
                    nr_full[l] += 1;
                }
            }
            nr_samples += 1;
            if (t % 300.0).abs() < 1e-6 {
                for (n, cyc, _, greens) in sim.signal_plans() {
                    let e = nr_plans.entry(n).or_insert((0.0, vec![0.0; greens.len()], 0));
                    if e.1.len() == greens.len() {
                        e.0 += cyc as f64;
                        for (a, g) in e.1.iter_mut().zip(&greens) {
                            *a += *g as f64;
                        }
                        e.2 += 1;
                    }
                }
            }
        }
        if !warmed && t >= warm_boundary - 1e-9 {
            if let Some(c) = &ped_count {
                ped_crossings_start = sim.pedestrian_crossings_at(c.node);
                ped_window_start = t;
            }
            let d = sim.diagnostics();
            exits0.copy_from_slice(d.link_exits);
            stop0.copy_from_slice(d.stop_line_passages);
            start0.copy_from_slice(d.link_start_passages);
            delay0 = sim.diagnostics().link_delay_s.to_vec();
            nr_stop0 = sim.diagnostics().link_stopped_s.to_vec();
            warmed = true;
        }
        if (t % 300.0).abs() < 1e-6 || (t - total_s).abs() < 1e-9 {
            let m = sim.metrics();
            let d = sim.diagnostics();
            let art = if d.art_t > last_t { (d.art_vs - last_vs) / (d.art_t - last_t) } else { 0.0 };
            last_t = d.art_t;
            last_vs = d.art_vs;
            if series.last().map_or(true, |s| (s.t - t).abs() > 1e-6) {
                series.push(Sample { t, veh: m.vehicles_in_network, backlog: m.backlog, completed: m.completed_trips, removed: m.gridlock_removed, art_speed: art });
            }
        }
    }
    let wall = t0.elapsed().as_secs_f64();
    if args.junction_recovery != Some(JunctionRecovery::Historical) {
        sim.check_invariants().expect("invariants");
    }
    let m = sim.metrics();
    let d = sim.diagnostics();
    let recs: Vec<SelectLinkRecord> = sim.select_link_records();

    if let Some(path) = &args.select_od {
        let blocks: Vec<Value> = tgts
            .iter()
            .map(|t| {
                let set: std::collections::HashSet<u32> = t.links.iter().copied().collect();
                let mut od: HashMap<(u32, u32), u32> = HashMap::new();
                for r in recs.iter().filter(|r| r.hits.iter().any(|h| set.contains(&h.0))) {
                    *od.entry((r.origin, r.dest)).or_insert(0) += 1;
                }
                let mut v: Vec<(u32, u32, u32)> = od.into_iter().map(|((o, d), n)| (o, d, n)).collect();
                v.sort_unstable();
                json!({"label": t.label, "links": t.links, "trips": v})
            })
            .collect();
        // Movement and route stations of the station file: the pairs of the trips that made them (round 41).
        let features: Vec<Value> = feats
            .iter()
            .map(|f| {
                let trips: Vec<_> = sim.corridor_trips(f.od_counter.unwrap()).iter().map(|(&(o, d), &n)| (o, d, n)).collect();
                json!({"id": f.id, "trips": trips})
            })
            .collect();
        let links: Vec<Value> = link_st
            .iter()
            .map(|(id, ls)| {
                let mut od: HashMap<(u32, u32), u32> = HashMap::new();
                for &(l, end) in ls {
                    for (&pair, &n) in sim.link_detector_trips(l, end) {
                        *od.entry(pair).or_default() += n;
                    }
                }
                let mut v: Vec<(u32, u32, u32)> = od.into_iter().map(|((o, d), n)| (o, d, n)).collect();
                v.sort_unstable();
                json!({"id": id, "trips": v})
            })
            .collect();
        std::fs::write(path, serde_json::to_string(&json!({"stationCountVersion": 2, "manifest": manifest, "period": args.period, "seed": args.seed, "minutes": args.minutes, "blocks": blocks, "features": features, "links": links})).unwrap()).expect("write select-od");
    }

    if let Some(path) = &args.od_costs {
        let mut sets: Vec<(String, Vec<u32>)> = tgts.iter().map(|t| (t.label.clone(), t.links.clone())).collect();
        sets.extend(args.od_links.iter().map(|&l| (format!("link {l}"), vec![l])));
        let gv: Option<Value> = std::fs::read_to_string(root.join(format!("data/demand/{}.groups.json", args.area))).ok().and_then(|t| serde_json::from_str(&t).ok());
        let groups = gv.as_ref().map(|v| intent::Groups::from_json(v, Some(&net)));
        odcost::write(path, &sim, &net, &snaps, &sets, groups.as_ref(), sim.trip_records(), sim.trip_timings());
    }

    if let Some(path) = &args.node_report {
        let d = sim.diagnostics();
        let span = (total_s - warm_s).max(1.0);
        let links: Vec<Value> = (0..net.links.len())
            .map(|l| json!([d.link_exits[l] - exits0[l], ((d.link_stopped_s[l] - nr_stop0[l]) as f64).round(), nr_full[l]]))
            .collect();
        let plans: Vec<Value> = nr_plans
            .iter()
            .map(|(&n, (c, g, k))| json!({"node": n, "cycle": c / *k as f64, "greens": g.iter().map(|x| x / *k as f64).collect::<Vec<_>>(), "phases": sim.signal_phase_links(n)}))
            .collect();
        let rem: Vec<Value> = sim.debug_gridlock().iter().map(|&(l, tt)| json!([l, tt])).collect();
        std::fs::write(path, serde_json::to_string(&json!({"seed": args.seed, "spanS": span, "samples": nr_samples, "links": links, "plans": plans, "removals": rem})).unwrap()).expect("write node report");
    }

    // ---- select-link shares
    let pm = args.period == "pm_peak";
    let pm_period = pm;
    let mut rows: Vec<ShareRow> = Vec::new();
    let mut notes: Vec<String> = Vec::new();
    for t in &tgts {
        let set: std::collections::HashSet<u32> = t.links.iter().copied().collect();
        let mine: Vec<(&SelectLinkRecord, usize, usize)> = recs
            .iter()
            .filter_map(|r| {
                let idx: Vec<usize> = r.hits.iter().filter(|h| set.contains(&h.0)).map(|h| h.1).collect();
                Some((r, *idx.iter().min()?, *idx.iter().max()?))
            })
            .collect();
        let n = mine.len();
        notes.push(format!("{}: {} links ({}), {} trips ({} completed)", t.label, t.links.len(), t.note, n, mine.iter().filter(|x| x.0.completed).count()));
        for (side, list) in [("from", &t.from), ("to", &t.to)] {
            for (via, share, pmshare) in list {
                let v = parse_via(via);
                let hit = mine
                    .iter()
                    .filter(|(r, f, l)| match &v {
                        Via::Freeway => {
                            if side == "from" {
                                r.origin_freeway
                            } else {
                                r.dest_freeway
                            }
                        }
                        Via::Street(name, dir) => {
                            let part = if side == "from" { &r.streets[..*f] } else { &r.streets[(*l + 1).min(r.streets.len())..] };
                            part.iter().any(|s| visit_matches(s, name, *dir))
                        }
                    })
                    .count();
                rows.push(ShareRow {
                    target: t.label.clone(),
                    side: if side == "from" { "from" } else { "to" },
                    via: via.clone(),
                    observed: *share,
                    observed_pm: *pmshare,
                    modeled: if n > 0 { hit as f64 / n as f64 } else { f64::NAN },
                    n,
                    headline: matches!(v, Via::Freeway),
                });
            }
        }
    }

    #[derive(serde::Serialize)]
    #[serde(rename_all = "camelCase")]
    struct CorridorRow {
        block: String,
        observed_whole_street: Option<f64>,
        modeled_whole_street: Option<f64>,
        observed_veh_per_hour: Option<f64>,
        freeway_share: Option<f64>,
        observed_freeway_end: Option<f64>,
        modeled_through: f64,
        modeled_freeway_trips: f64,
        #[serde(skip_serializing_if = "Option::is_none")]
        fitted: Option<bool>,
    }
    let mut through_rows = Vec::new();
    for t in &tgts {
        let share = t.from.iter().chain(t.to.iter()).find(|(via, _, _)| matches!(parse_via(via), Via::Freeway))
            .map(|(_, share, pm)| if pm_period { pm.unwrap_or(*share) } else { *share });
        let set: std::collections::HashSet<u32> = t.links.iter().copied().collect();
        let on: Vec<&SelectLinkRecord> = recs.iter().filter(|r| r.hits.iter().any(|h| set.contains(&h.0))).collect();
        let per_h = 60.0 / args.minutes;
        through_rows.push(CorridorRow {
            block: t.label.clone(), observed_whole_street: t.whole_street,
            modeled_whole_street: t.counter.map(|i| sim.corridor_trips(i).values().sum::<u32>() as f64 / elapsed_h),
            observed_veh_per_hour: t.observed_vph, freeway_share: share,
            observed_freeway_end: t.observed_vph.zip(share).map(|(v, s)| v * s),
            modeled_through: on.iter().filter(|r| r.through).count() as f64 * per_h,
            modeled_freeway_trips: on.iter().filter(|r| r.origin_freeway || r.dest_freeway).count() as f64 * per_h,
            fitted: match (fitted_view, t.counter, t.whole_street) {
                (Some("training" | "shipped"), Some(i), Some(observed)) => Some(feats.iter().any(|f| f.fitted_target == Some(observed) && f.counter == Some(i))),
                _ => None,
            },
        });
    }
    // ---- intent map (round 21): through cars by origin group and destination group
    let groups_v: Option<Value> = std::fs::read_to_string(root.join(format!("data/demand/{}.groups.json", args.area))).ok().and_then(|t| serde_json::from_str(&t).ok());
    let mut intent_rows: Vec<intent::Row> = Vec::new();
    let mut intent_groups: Option<intent::Groups> = None;
    if let Some(gv) = &groups_v {
        let groups = intent::Groups::from_json(gv, Some(&net));
        let area_cfg: Value = std::fs::read_to_string(root.join(format!("data/areas/{}.json", args.area))).ok().and_then(|t| serde_json::from_str(&t).ok()).unwrap_or(Value::Null);
        let near_m = targets["intentMap"]["arterialNearM"].as_f64().unwrap_or(400.0);
        let mut alt = intent::Alt::new(&net, &intent::arterials_from_boundary(&area_cfg), near_m);
        let per_h = 60.0 / args.minutes;
        let mut sets: Vec<(String, std::collections::HashSet<u32>)> = tgts.iter().map(|t| (t.label.clone(), t.links.iter().copied().collect())).collect();
        sets.push(("Study area, all residential and service streets".to_string(), study_local.iter().copied().collect()));
        for (label, set) in &sets {
            let trips: Vec<(u32, u32)> = recs.iter().filter(|r| r.through && r.hits.iter().any(|h| set.contains(&h.0))).map(|r| (r.origin, r.dest)).collect();
            intent_rows.extend(intent::tally(label, &trips, per_h, &groups, &mut alt));
        }
        intent_groups = Some(groups);
    } else {
        eprintln!("no data/demand/{}.groups.json: intent map skipped (run npm run data)", args.area);
    }

    // ---- ramp shares
    let loc = targets["freewayRamp"]["location"].as_str().unwrap_or("").to_lowercase();
    let ramp_sets: Vec<(&Ramp, std::collections::HashSet<u32>)> = ramps
        .iter()
        .filter(|r| inc[r.node].iter().any(|&l| !net.links[l].name.is_empty() && loc.contains(&net.links[l].name.to_lowercase())))
        .map(|r| (r, r.links.iter().copied().collect()))
        .collect();
    // Rows: direction, via, observed, modeled over all trips on the ramps, trips on the ramps, modeled over the trips from (to) the stated side with qualified streets, those trips.
    let side_key = targets["freewayRamp"]["side"].as_str().and_then(|x| x.chars().next()).map(|c| c.to_ascii_uppercase());
    let mut ramp_rows: Vec<(&'static str, String, f64, f64, usize, f64, usize)> = Vec::new();
    for (key, on) in [("ontoFreewayFromNorth", true), ("fromFreewayGoingNorth", false)] {
        let mine: Vec<(&SelectLinkRecord, usize, usize)> = recs
            .iter()
            .filter_map(|r| {
                let idx: Vec<usize> = r.hits.iter().filter(|h| ramp_sets.iter().any(|(rp, s)| rp.on == on && s.contains(&h.0))).map(|h| h.1).collect();
                Some((r, *idx.iter().min()?, *idx.iter().max()?))
            })
            .collect();
        for e in targets["freewayRamp"][key].as_array().map(|v| v.as_slice()).unwrap_or(&[]) {
            let via = e["via"].as_str().unwrap_or("");
            let Via::Street(name, dir) = parse_via(via) else { continue };
            let hit = mine
                .iter()
                .filter(|(r, f, l)| {
                    let part = if on { &r.streets[..(*f + 1).min(r.streets.len())] } else { &r.streets[(*l).min(r.streets.len())..] };
                    part.iter().any(|s| visit_matches(s, &name, dir))
                })
                .count();
            // Refined: only trips whose surface end (origin for the on-ramp, destination for the off-ramp) lies on the stated side of the ramp,
            // and a qualified street ("north of X") counts only on its links on that side, visited before the ramp (after it for the off-ramp).
            let ql = qual.get(via);
            let side_ok = |r: &SelectLinkRecord| -> bool {
                let Some(sd) = side_key else { return true };
                let ramp_node = r.hits.iter().find_map(|h| ramp_sets.iter().find(|(rp, s)| rp.on == on && s.contains(&h.0)).map(|(rp, _)| rp.node));
                let Some(rn) = ramp_node else { return false };
                let end = if on { r.origin } else { r.dest } as usize;
                let (e, q) = (&net.nodes[end], &net.nodes[rn]);
                match sd {
                    'N' => e.y > q.y,
                    'S' => e.y < q.y,
                    'E' => e.x > q.x,
                    _ => e.x < q.x,
                }
            };
            let mine2: Vec<&(&SelectLinkRecord, usize, usize)> = mine.iter().filter(|(r, _, _)| side_ok(r)).collect();
            let hit2 = mine2
                .iter()
                .filter(|(r, f, l)| {
                    if let Some(ls) = ql {
                        let is_ramp = |h: &(u32, usize)| ramp_sets.iter().any(|(rp, st)| rp.on == on && st.contains(&h.0));
                        let first_ramp = r.hits.iter().position(is_ramp);
                        let last_ramp = r.hits.iter().rposition(is_ramp);
                        return if on { r.hits.iter().take(first_ramp.unwrap_or(0)).any(|h| ls.contains(&h.0)) } else { r.hits.iter().skip(last_ramp.map_or(r.hits.len(), |i| i + 1)).any(|h| ls.contains(&h.0)) };
                    }
                    let part = if on { &r.streets[..(*f + 1).min(r.streets.len())] } else { &r.streets[(*l).min(r.streets.len())..] };
                    part.iter().any(|s| visit_matches(s, &name, dir))
                })
                .count();
            ramp_rows.push((if on { "onto freeway" } else { "from freeway" }, via.to_string(), e["share"].as_f64().unwrap_or(0.0), if mine.is_empty() { f64::NAN } else { hit as f64 / mine.len() as f64 }, mine.len(), if mine2.is_empty() { f64::NAN } else { hit2 as f64 / mine2.len() as f64 }, mine2.len()));
        }
    }


    // ---- wandering metrics and the two user-reported patterns
    let tm: Vec<TripMetric> = sim.trip_metrics();
    let trip_by_uid: HashMap<u32, &traffic_sim::sim::TripRecord> = sim.trip_records().iter().map(|r| (r.uid, r)).collect();
    let is_gate = |n: u32| net.nodes[n as usize].gate;
    if let Ok(path) = std::env::var("CAL_DUMP_TRIPS") {
        // Debug: trips with a reversal or a detour above 1.3, with their link names.
        let mut o = String::new();
        for t in tm.iter().filter(|t| t.reversal || t.detour_ff > 1.3).take(6000) {
            if let Some(r) = trip_by_uid.get(&t.uid) {
                let names: Vec<String> = r.trail.iter().map(|&l| format!("{}:{}", l, net.links[l as usize].name)).collect();
                let _ = writeln!(o, "uid {} o {} (gate {}) d {} (gate {}) detour {:.2} ff {:.2} study {:.0} driven {:.0} shortest {:.0} rev {} sw {} :: {}", t.uid, t.origin, is_gate(t.origin), t.dest, is_gate(t.dest), t.detour, t.detour_ff, t.study_m, t.driven_m, t.shortest_m, t.reversal, t.switches, names.join(" > "));
            }
        }
        std::fs::write(path, o).ok();
    }
    if let Ok(path) = std::env::var("CAL_DUMP_RAMP_TRIPS") {
        // Debug: one line per completed trip that used a link of CAL_RAMP_LINKS (comma separated): origin, destination, the ramp link, guided or not.
        let ramps: Vec<u32> = std::env::var("CAL_RAMP_LINKS").unwrap_or_default().split(',').filter_map(|x| x.trim().parse().ok()).collect();
        let mut o = String::new();
        for t in tm.iter() {
            if let Some(r) = trip_by_uid.get(&t.uid) {
                if let Some(l) = r.trail.iter().find(|l| ramps.contains(l)) {
                    let _ = writeln!(o, "{} {} {} {} {}", t.origin, t.dest, l, t.guided as u8, r.switches);
                }
            }
        }
        std::fs::write(path, o).ok();
    }
    if let Ok(path) = std::env::var("CAL_DUMP_PATH_TRIPS") {
        // Debug: one line per completed trip that used any link of CAL_PATH_LINKS: uid, origin, destination, guided, then the whole trail.
        let wanted: std::collections::HashSet<u32> = std::env::var("CAL_PATH_LINKS").unwrap_or_default().split(',').filter_map(|x| x.trim().parse().ok()).collect();
        let mut o = String::new();
        for t in tm.iter() {
            if let Some(r) = trip_by_uid.get(&t.uid) {
                if r.trail.iter().any(|l| wanted.contains(l)) {
                    let trail: Vec<String> = r.trail.iter().map(|l| l.to_string()).collect();
                    let _ = writeln!(o, "{} {} {} {} {}", t.uid, t.origin, t.dest, t.guided as u8, trail.join(","));
                }
            }
        }
        std::fs::write(path, o).ok();
    }
    let wander_rows: Vec<(&str, WanderStats)> = vec![
        ("all trips", summarize(tm.iter())),
        ("gate to gate", summarize(tm.iter().filter(|t| is_gate(t.origin) && is_gate(t.dest)))),
        ("with a local end", summarize(tm.iter().filter(|t| !is_gate(t.origin) || !is_gate(t.dest)))),
        ("guided drivers", summarize(tm.iter().filter(|t| t.guided))),
        ("other drivers", summarize(tm.iter().filter(|t| !t.guided))),
    ];
    let mut fw_node = vec![false; nn];
    for lk in &net.links {
        if lk.class == RoadClass::Motorway {
            fw_node[lk.from as usize] = true;
            fw_node[lk.to as usize] = true;
        }
    }
    let local_miles = |uid: u32| -> f64 {
        trip_by_uid.get(&uid).map_or(0.0, |r| r.trail.iter().map(|&l| &net.links[l as usize]).filter(|lk| lk.in_study_area && matches!(lk.class, RoadClass::Residential | RoadClass::Service)).map(|lk| lk.length).sum::<f64>()) / 1609.344
    };
    let all_local: f64 = tm.iter().map(|t| local_miles(t.uid)).sum();
    // (a) trips between the surface gates on one side of the ramps and the freeway mainline gates.
    let pat_a = &targets["patterns"]["freewayThrough"];
    let mut pat_a_rows: Vec<(&str, usize, f64, f64)> = Vec::new();
    if let (Some(side), false) = (pat_a["surfaceSide"].as_str().and_then(|x| x.chars().next()).map(|c| c.to_ascii_uppercase()), ramp_sets.is_empty()) {
        let (rx, ry) = (ramp_sets.iter().map(|(r, _)| net.nodes[r.node].x).sum::<f64>() / ramp_sets.len() as f64, ramp_sets.iter().map(|(r, _)| net.nodes[r.node].y).sum::<f64>() / ramp_sets.len() as f64);
        let surface = |n: u32| {
            let nd = &net.nodes[n as usize];
            nd.gate && !fw_node[n as usize] && match side { 'N' => nd.y > ry, 'S' => nd.y < ry, 'E' => nd.x > rx, _ => nd.x < rx }
        };
        let mainline = |n: u32| net.nodes[n as usize].gate && fw_node[n as usize];
        for (label, to_fw) in [("surface gates to the freeway", true), ("freeway to the surface gates", false)] {
            let sel: Vec<&TripMetric> = tm.iter().filter(|t| if to_fw { surface(t.origin) && mainline(t.dest) } else { mainline(t.origin) && surface(t.dest) }).collect();
            let miles: f64 = sel.iter().map(|t| local_miles(t.uid)).sum();
            pat_a_rows.push((label, sel.len(), miles, if all_local > 0.0 { miles / all_local } else { 0.0 }));
        }
    }
    // (b) corridor trips between the two ends of a bypass street and the arterial it parallels.
    struct BypassRow {
        bypass: String,
        arterial: String,
        min_blocks: usize,
        dir: char,
        trips: usize,
        by_bypass: usize,
        by_arterial: usize,
        by_other: usize,
        mean_bypass_blocks: f64,
    }
    let mut bypass_rows: Vec<BypassRow> = Vec::new();
    for e in targets["patterns"]["bypass"].as_array().map(|v| v.as_slice()).unwrap_or(&[]) {
        let (bn, an) = (e["bypass"].as_str().unwrap_or("").to_string(), e["arterial"].as_str().unwrap_or("").to_string());
        let min_blocks = e["minBlocks"].as_u64().unwrap_or(3) as usize;
        let lateral = e["lateralM"].as_f64().unwrap_or(1200.0);
        let ns = e["axis"].as_str().unwrap_or("NS") != "EW";
        let coord = |n: u32| if ns { net.nodes[n as usize].y } else { net.nodes[n as usize].x };
        let side = |n: u32| if ns { net.nodes[n as usize].x } else { net.nodes[n as usize].y };
        let on_street = |l: u32, name: &str| same(&net.links[l as usize].name, name);
        let corridor: Vec<usize> = (0..net.links.len()).filter(|&l| net.links[l].in_study_area && (on_street(l as u32, &bn) || on_street(l as u32, &an))).collect();
        if corridor.is_empty() {
            continue;
        }
        let lo = corridor.iter().flat_map(|&l| [coord(net.links[l].from), coord(net.links[l].to)]).fold(f64::INFINITY, f64::min);
        let hi = corridor.iter().flat_map(|&l| [coord(net.links[l].from), coord(net.links[l].to)]).fold(f64::NEG_INFINITY, f64::max);
        let mid = corridor.iter().map(|&l| side(net.links[l].from)).sum::<f64>() / corridor.len() as f64;
        let in_c: std::collections::HashSet<u32> = corridor.iter().map(|&l| l as u32).collect();
        let dirs: [char; 2] = if ns { ['N', 'S'] } else { ['E', 'W'] };
        let mut acc: [(usize, usize, usize, usize, usize); 2] = [(0, 0, 0, 0, 0); 2];
        for r in sim.trip_records() {
            // The trip runs from beyond one end of the corridor's study-area extent to beyond the other, within `lateral` m of the corridor.
            let (co, cd) = (coord(r.origin), coord(r.dest));
            if (side(r.origin) - mid).abs() > lateral || (side(r.dest) - mid).abs() > lateral {
                continue;
            }
            let k = if co <= lo && cd >= hi { 0 } else if co >= hi && cd <= lo { 1 } else { continue };
            let nb = r.trail.iter().filter(|&&l| in_c.contains(&l) && on_street(l, &bn)).count();
            let na = r.trail.iter().filter(|&&l| in_c.contains(&l) && on_street(l, &an)).count();
            let a = &mut acc[k];
            a.0 += 1;
            a.4 += nb;
            if nb >= min_blocks {
                a.1 += 1;
            } else if na >= min_blocks {
                a.2 += 1;
            } else {
                a.3 += 1;
            }
        }
        for (k, a) in acc.iter().enumerate() {
            bypass_rows.push(BypassRow { bypass: bn.clone(), arterial: an.clone(), min_blocks, dir: dirs[k], trips: a.0, by_bypass: a.1, by_arterial: a.2, by_other: a.3, mean_bypass_blocks: if a.0 > 0 { a.4 as f64 / a.0 as f64 } else { 0.0 } });
        }
    }

    // ---- health
    let spawned = m.spawned.max(1) as f64;
    let backlog_pct = 100.0 * m.backlog as f64 / spawned;
    let tail: Vec<&Sample> = series.iter().filter(|s| s.t > total_s - 900.0).collect();
    let art_tail = if tail.is_empty() { 0.0 } else { tail.iter().map(|s| s.art_speed).sum::<f64>() / tail.len() as f64 };
    let stable = m.gridlock_removed == 0 && backlog_pct < 2.0 && m.arterial_mean_speed > 4.0;


    // ---- top links / nodes
    let mut link_idx: Vec<usize> = (0..net.links.len()).collect();
    link_idx.sort_by(|&a, &b| d.link_delay_s[b].partial_cmp(&d.link_delay_s[a]).unwrap_or(Ordering::Equal));
    let mut node_idx: Vec<usize> = (0..nn).collect();
    node_idx.sort_by(|&a, &b| d.node_wait_s[b].partial_cmp(&d.node_wait_s[a]).unwrap_or(Ordering::Equal));

    // ---- key street flows (mid-block, per direction)
    let keys = ["Telegraph", "College", "Claremont", "Alcatraz", "Hillegass", "Colby", "Benvenue", "Martin"];
    let mut flow_rows: Vec<(String, char, usize, f64, f64)> = Vec::new();
    for k in keys {
        for dch in ['N', 'E', 'S', 'W'] {
            let mut fl: Vec<f64> = (0..net.links.len())
                .filter(|&l| {
                    let lk = &net.links[l];
                    lk.name.to_lowercase().starts_with(&k.to_lowercase()) && lk.in_study_area && lk.length >= 40.0 && lk.class != RoadClass::Motorway && dir_char(bearing(&net, l)) == dch
                })
                .map(|l| (d.link_exits[l] - exits0[l]) as f64 / elapsed_h)
                .collect();
            if fl.is_empty() {
                continue;
            }
            fl.sort_by(|a, b| a.partial_cmp(b).unwrap());
            flow_rows.push((k.to_string(), dch, fl.len(), fl[fl.len() / 2], *fl.last().unwrap()));
        }
    }

    // ---- demand summary
    let period = demand.periods.iter().find(|p| p.id == args.period).or(demand.periods.first());
    let total_demand: f64 = period.map(|p| p.flows.iter().filter(|f| f.mode == FlowMode::Car).map(|f| f.veh_per_hour).sum()).unwrap_or(0.0);
    let mode_demand = |md: FlowMode| -> (usize, f64) {
        period.map_or((0, 0.0), |p| p.flows.iter().filter(|f| f.mode == md).fold((0, 0.0), |a, f| (a.0 + 1, a.1 + f.veh_per_hour)))
    };
    let (bike_flows, bike_vph) = mode_demand(FlowMode::Bicycle);
    let (ped_flows, ped_vph) = mode_demand(FlowMode::Pedestrian);
    let pedestrian_comparison = ped_count.as_ref().filter(|_| warmed && t > ped_window_start).map(|c| {
        let completed = sim.pedestrian_crossings_at(c.node) - ped_crossings_start;
        let rate = completed as f64 * 3600.0 / (t - ped_window_start);
        json!({"node": c.node, "fromMin": ped_window_start / 60.0, "toMin": t / 60.0, "completedCrossings": completed,
            "simulatedPerHour": rate, "observedPerHour": c.observed_per_hour, "plannedPerHourAtScale1": c.planned_per_hour})
    });
    let mut by_origin: HashMap<u32, f64> = HashMap::new();
    if let Some(p) = period {
        for f in &p.flows {
            if f.mode == FlowMode::Car {
                *by_origin.entry(f.origin).or_default() += f.veh_per_hour;
            }
        }
    }
    let mut top_origins: Vec<(u32, f64)> = by_origin.into_iter().collect();
    top_origins.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap());

    // ---- markdown
    let mut md = String::new();
    let _ = writeln!(md, "# Calibration report: {} {} scale {} seed {} ({} min)\n", args.area, args.period, args.scale, args.seed, args.minutes);
    let _ = writeln!(md, "Offered demand {:.0} veh/h x scale {} = {:.0} veh/h. Run took {:.1} s wall clock. Flow tables use the window after a {:.0} min warm-up; select-link and health figures cover the whole run from an empty network.\n", total_demand, args.scale, total_demand * args.scale, wall, warm_s / 60.0);
    let _ = writeln!(md, "## Stability (design D4)\n");
    let _ = writeln!(md, "| Criterion | Threshold | Value | Result |\n| --- | --- | --- | --- |");
    let _ = writeln!(md, "| Gridlock removals | 0 | {} | {} |", m.gridlock_removed, if m.gridlock_removed == 0 { "pass" } else { "FAIL" });
    let _ = writeln!(md, "| Backlog / spawned | < 2% | {:.1}% ({} of {}) | {} |", backlog_pct, m.backlog, m.spawned, if backlog_pct < 2.0 { "pass" } else { "FAIL" });
    let _ = writeln!(md, "| Arterial mean speed (run) | > 4 m/s | {:.2} m/s (last 15 min {:.2}) | {} |", m.arterial_mean_speed, art_tail, if m.arterial_mean_speed > 4.0 { "pass" } else { "FAIL" });
    let _ = writeln!(md, "\nOverall: **{}**. Mean trip delay {:.0} s, mean trip time {:.0} s, completed {}, unroutable {}.\n", if stable { "STABLE" } else { "NOT STABLE" }, m.mean_trip_delay, m.mean_trip_time, m.completed_trips, m.unroutable_trips);
    let _ = writeln!(md, "| t (min) | vehicles in network | backlog | completed | removals | arterial speed in interval (m/s) |\n| --- | --- | --- | --- | --- | --- |");
    for s in &series {
        let _ = writeln!(md, "| {:.0} | {} | {} | {} | {} | {:.2} |", s.t / 60.0, s.veh, s.backlog, s.completed, s.removed, s.art_speed);
    }
    let _ = writeln!(md, "## Wandering (completed car trips)\n");
    let _ = writeln!(md, "Detour ratio = distance driven (link and movement lengths) over the shortest network distance from the trip's origin to its destination. Detour against the free-flow route uses the time-shortest route with no congestion and no noise, which is what a purposeful driver without live information would follow (it differs from the shortest distance when a faster, longer road exists). A switch is a change of the remaining route while en route. Loops: the same link twice or the same node three or more times. Reversals: a link followed by its reverse within 200 m. 'Study-area vehicle-miles' are miles driven on links inside the study area; the last column is the share of them driven by trips with a detour ratio above 1.3. Guided drivers re-evaluate their route every epoch; the others keep their departure route unless it is blocked.\n");
    let _ = writeln!(md, "| Trips | n | Switches per trip | With a switch | Mean detour | Median detour | Detour > 1.3 | Detour > 2 | Mean detour vs free-flow route | Vs free-flow route > 1.3 | Loops | Reversals | Study veh-miles | Of them by detour > 1.3 |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
    for (lab, w) in &wander_rows {
        let _ = writeln!(md, "| {lab} | {} | {:.2} | {} | {:.3} | {:.3} | {} | {} | {:.3} | {} | {} | {} | {:.0} | {} |", w.trips, w.mean_switches, pct1(w.share_switched), w.mean_detour, w.median_detour, pct1(w.share_detour_high), pct1(w.share_detour_very_high), w.mean_detour_ff, pct1(w.share_detour_ff_high), pct1(w.share_loops), pct1(w.share_reversal), w.study_miles, pct1(w.study_share_detour_high));
    }
    let _ = writeln!(md, "\n## Reported patterns (diagnostics; configured in the targets file under `patterns`)\n");
    if !pat_a_rows.is_empty() {
        let _ = writeln!(md, "(a) Trips between the surface gates on the {} side of the ramps and the freeway mainline gates, and the local-street (residential and service links in the study area) vehicle-miles they drive. Share = of all completed trips' local-street vehicle-miles ({:.0} miles). No observed counterpart exists for this quantity (the targets file has only the select-link shares above).\n", pat_a["surfaceSide"].as_str().unwrap_or("?"), all_local);
        let _ = writeln!(md, "| Trips | n trips | Local-street veh-miles | Share of all local-street veh-miles |\n| --- | --- | --- | --- |");
        for (lab, n, mi, sh) in &pat_a_rows {
            let _ = writeln!(md, "| {lab} | {n} | {mi:.1} | {} |", pct(*sh));
        }
        md.push('\n');
    }
    if !bypass_rows.is_empty() {
        let _ = writeln!(md, "(b) Corridor trips: completed trips from beyond one end of the corridor's study-area extent (the bypass street and its arterial together) to beyond the other end, within a lateral limit of the corridor, by direction. 'Bypass' = at least N blocks (links) on the bypass street; 'arterial' = fewer bypass blocks and at least N on the arterial; 'other' = neither (another street, the freeway or a short use); blocks are counted on the corridor's study-area links. No observed counterpart exists for these shares. The related observed values are in the select-link table above: northbound Hillegass Ave traffic rarely ends on College Ave (6%), 21 to 33% jogs to Benvenue Ave, and southbound freeway-bound drivers on College Ave commonly arrive via Ashby Ave and Benvenue Ave and jog to Hillegass Ave.\n");
        let _ = writeln!(md, "| Bypass | Arterial | N | Direction | Corridor trips | Bypass | Arterial | Other | Mean bypass blocks |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |");
        for b in &bypass_rows {
            let f = |x: usize| if b.trips > 0 { pct(x as f64 / b.trips as f64) } else { "n/a".into() };
            let _ = writeln!(md, "| {} | {} | {} | {} | {} | {} | {} | {} | {:.1} |", b.bypass, b.arterial, b.min_blocks, b.dir, b.trips, f(b.by_bypass), f(b.by_arterial), f(b.by_other), b.mean_bypass_blocks);
        }
        md.push('\n');
    }
    let _ = writeln!(md, "## Per-mode results\n");
    let _ = writeln!(md, "Offered: {:.0} car veh/h; {} bicycle flows ({:.0}/h); {} pedestrian flows ({:.0}/h). Bicycle and pedestrian volumes are assumptions, not counts.\n", total_demand, bike_flows, bike_vph * args.scale, ped_flows, ped_vph * args.scale);
    let _ = writeln!(md, "| Mode | In network | Completed | Mean time (s) | Other |\n| --- | --- | --- | --- | --- |");
    let _ = writeln!(md, "| Car | {} | {} | {:.0} | |", m.modes.car.in_network, m.modes.car.completed_trips, m.modes.car.mean_trip_time);
    let _ = writeln!(md, "| Bicycle | {} | {} | {:.0} | |", m.modes.bicycle.in_network, m.modes.bicycle.completed_trips, m.modes.bicycle.mean_trip_time);
    let _ = writeln!(md, "| Pedestrian | {} | {} | {:.0} | mean crossing delay {:.1} s |", m.modes.pedestrian.in_network, m.modes.pedestrian.completed_trips, m.modes.pedestrian.mean_trip_time, m.modes.pedestrian.mean_crossing_delay);
    if let Some(q) = &pedestrian_comparison {
        let _ = writeln!(md, "\nPedestrian crosswalks at node {}: {} completed in minutes {:.1} to {:.1}, {:.1} per hour against {:.1} observed.",
            q["node"], q["completedCrossings"], q["fromMin"].as_f64().unwrap(), q["toMin"].as_f64().unwrap(), q["simulatedPerHour"].as_f64().unwrap(), q["observedPerHour"].as_f64().unwrap());
    }
    let v = &m.vulnerable;
    let _ = writeln!(md, "\nVulnerable road users (surrogate indicators): pedestrian conflicts {}, bicycle conflicts {}, close passes {}, pedestrian injury severity {}, cyclist injury severity {} (separate endpoints, never summed), mean vehicle speed at pedestrian encounters {}.\n", v.ped_conflicts, v.bike_conflicts, v.close_passes, v.pedestrian.describe(), v.cyclist.severity.describe(), v.mean_vehicle_speed_at_ped_encounter.map_or("unavailable".to_string(), |x| format!("{x:.2} m/s")));
    let _ = writeln!(md, "\n## Volunteer whole-street counts\n");
    let _ = writeln!(md, "Each car counts once when it passes the last stop line after driving the full directed corridor in order. The measurement window is {:.1} minutes. The last two columns describe trips that visited any corridor link during the full run.\n", elapsed_h * 60.0);
    let _ = writeln!(md, "| Corridor | Counted whole street (veh/h) | Modeled whole street (veh/h) | Used in fit | Through trips on any link (veh/h) | Freeway trips on any link (veh/h) |\n| --- | --- | --- | --- | --- | --- |");
    for r in &through_rows {
        let fmt = |v: Option<f64>| v.map_or_else(|| "n/a".into(), |v| format!("{v:.0}"));
        let _ = writeln!(md, "| {} | {} | {} | {} | {:.0} | {:.0} |", r.block, fmt(r.observed_whole_street), fmt(r.modeled_whole_street), match r.fitted { Some(true) => "yes", Some(false) => "no", None => "n/a" }, r.modeled_through, r.modeled_freeway_trips);
    }
    if let Some(g) = &intent_groups {
        md.push_str(&intent::report(&intent_rows, g, &targets, 1, pm));
    }
    if !m.cut_through.by_intent.is_empty() {
        let area_cfg: Value = std::fs::read_to_string(root.join(format!("data/areas/{}.json", args.area))).ok().and_then(|t| serde_json::from_str(&t).ok()).unwrap_or(Value::Null);
        md.push_str(&intent::by_intent_section(&m.cut_through, &area_cfg["throughIntents"]["intents"]));
    }
    let _ = writeln!(md, "\n## Select-link shares: modeled vs observed (design D5: headline = freeway shares, tolerance +/-10 pp)\n");
    for n in &notes {
        let _ = writeln!(md, "- {n}");
    }
    let _ = writeln!(md, "\n| Block | Side | Via | Observed | Modeled | Diff (pp) | n trips | Headline |\n| --- | --- | --- | --- | --- | --- | --- | --- |");
    let mut head_ok = 0;
    let mut head_n = 0;
    for r in &rows {
        let obs = if pm { r.observed_pm.unwrap_or(r.observed) } else { r.observed };
        let diff = 100.0 * (r.modeled - obs);
        let ok = diff.abs() <= 10.0;
        if r.headline {
            head_n += 1;
            if ok {
                head_ok += 1;
            }
        }
        let o = match r.observed_pm {
            Some(p) => format!("{} (PM {})", pct(r.observed), pct(p)),
            None => pct(r.observed),
        };
        let _ = writeln!(md, "| {} | {} | {} | {} | {} | {:+.0} | {} | {} |", r.target, r.side, r.via, o, if r.modeled.is_nan() { "n/a".into() } else { pct(r.modeled) }, if diff.is_nan() { 0.0 } else { diff }, r.n, if r.headline { if ok { "within" } else { "OUTSIDE" } } else { "" });
    }
    let _ = writeln!(md, "\nHeadline shares within tolerance: {head_ok} of {head_n}. Observed column uses the PM-peak share where one is given and the period is pm_peak. 'Via' shares are the fraction of select-link trips using that street before (from) or after (to) the block; freeway = origin / destination gate with a motorway-class link attached.\n");
    if !ramp_rows.is_empty() {
        let _ = writeln!(md, "## Claremont ramps: streets used before the on-ramp / after the off-ramp\n");
        let _ = writeln!(md, "Observed shares are for traffic from/to the north only. 'Modeled' is over all trips on the ramps and any visit to the street (an upper bound for streets that serve both sides). 'Modeled, side' counts only trips whose surface end lies on the side of the ramp stated in the targets file (`freewayRamp.side`), and for a street with a qualifier (\"north of X\") only its links on that side of X.\n");
        let _ = writeln!(md, "| Direction | Via | Observed | Modeled | n ramp trips | Modeled, side | n side trips |\n| --- | --- | --- | --- | --- | --- | --- |");
        for (k, v, o, mo, n, m2, n2) in &ramp_rows {
            let _ = writeln!(md, "| {k} | {v} | {} | {} | {n} | {} | {n2} |", pct(*o), if mo.is_nan() { "n/a".into() } else { pct(*mo) }, if m2.is_nan() { "n/a".into() } else { pct(*m2) });
        }
        md.push('\n');
    }
    let _ = writeln!(md, "## Top 15 links by delay\n");
    let _ = writeln!(md, "| Link | Street | Class | Lanes | Len (m) | End node control | Delay (veh-h) | Stopped (veh-h) | Mean stopped veh | Flow (veh/h) |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
    for &l in link_idx.iter().take(15) {
        let lk = &net.links[l];
        let _ = writeln!(md, "| {} | {} | {:?} | {} | {:.0} | {} | {:.2} | {:.2} | {:.1} | {:.0} |", l, if lk.name.is_empty() { "(unnamed)" } else { &lk.name }, lk.class, lk.lanes, lk.length, ctrl_str(net.nodes[lk.to as usize].control), d.link_delay_s[l] / 3600.0, d.link_stopped_s[l] / 3600.0, d.link_stopped_s[l] / total_s as f32, (d.link_exits[l] - exits0[l]) as f64 / elapsed_h);
    }
    let _ = writeln!(md, "\n## Top 15 nodes by blocked time\n");
    let _ = writeln!(md, "Blocked time = lane-head seconds waiting at the stop line without permission (signal red, conflict, stop sign or no downstream space).\n");
    let plans: HashMap<u32, String> = sim
        .signal_plans()
        .into_iter()
        .map(|(n, c, _, g)| (n, format!("{:.0} s: {}", c, g.iter().map(|x| format!("{:.0}", x)).collect::<Vec<_>>().join("/"))))
        .collect();
    let _ = writeln!(md, "| Node | Streets | Control | Gate | Blocked (lane-h) | of which no downstream space | Signal plan at end (cycle: greens) |\n| --- | --- | --- | --- | --- | --- | --- |");
    for &n in node_idx.iter().take(15) {
        let _ = writeln!(md, "| {} | {} | {} | {} | {:.2} | {:.2} | {} |", n, street_label(&net, n, &inc), ctrl_str(net.nodes[n].control), if net.nodes[n].gate { "yes" } else { "" }, d.node_wait_s[n] / 3600.0, d.node_space_s[n] / 3600.0, plans.get(&(n as u32)).cloned().unwrap_or_default());
    }
    let _ = writeln!(md, "\nPhases of the five most blocked signals (green s: approach links with their lanes, link ids in brackets):\n");
    for &n in node_idx.iter().filter(|&&n| net.nodes[n].control == Control::Signal).take(5) {
        let plan = sim.signal_plans().into_iter().find(|p| p.0 as usize == n);
        let links = sim.signal_phase_links(n as u32);
        if let Some((_, _, _, greens)) = plan {
            let ph: Vec<String> = links
                .iter()
                .zip(greens.iter())
                .map(|(ls, g)| format!("{:.0} s: {}", g, ls.iter().map(|&l| format!("{} {}L [{}]", net.links[l as usize].name, net.links[l as usize].lanes, l)).collect::<Vec<_>>().join(", ")))
                .collect();
            let _ = writeln!(md, "- node {}: {}", n, ph.join("; "));
        }
    }
    let mut rem: HashMap<u32, (usize, f64)> = HashMap::new();
    for &(l, t) in sim.debug_gridlock() {
        let e = rem.entry(l).or_insert((0, t));
        e.0 += 1;
    }
    let mut rem: Vec<(u32, (usize, f64))> = rem.into_iter().collect();
    rem.sort_by(|a, b| b.1 .0.cmp(&a.1 .0).then(a.1 .1.partial_cmp(&b.1 .1).unwrap_or(Ordering::Equal)));
    if !rem.is_empty() {
        let _ = writeln!(md, "\n## Gridlock removals by link (top 10)\n");
        let _ = writeln!(md, "| Link | Street | End node | Control | Removals | First at (min) |\n| --- | --- | --- | --- | --- | --- |");
        for (l, (n, t)) in rem.iter().take(10) {
            let lk = &net.links[*l as usize];
            let _ = writeln!(md, "| {} | {} | {} | {} | {} | {:.1} |", l, if lk.name.is_empty() { "(unnamed)" } else { &lk.name }, street_label(&net, lk.to as usize, &inc), ctrl_str(net.nodes[lk.to as usize].control), n, t / 60.0);
        }
    }
    let zone_json = judged_zone.as_ref().map(|z| zone::report_json(&net, z, &clearings, &|n| street_label(&net, n, &inc), &d.node_backlog, &bounding, &queues)).unwrap_or(Value::Null);
    if let Some(z) = &judged_zone {
        let zj = &zone_json;
        let _ = writeln!(md, "\n## Cars cleared from gridlock near and far (judged zone)\n");
        let _ = writeln!(md, "Judged zone: the study area, its bounding streets and the junctions on them, plus nodes within {:.0} m of it along the network ({} nodes, {} links). A far clearing counts against the stability rule when its blocking chain (vehicles held at least {:.0} s by a full exit, at the 5 s snapshot before it) reaches a link in the zone.\n", z.buffer_m, zj["zoneNodes"], zj["zoneLinks"], zone::CHAIN_MIN_WAIT_S);
        let _ = writeln!(md, "| Buffer (m) | Near | Far | Far, chain reaches the zone | Judged |\n| --- | --- | --- | --- | --- |");
        for r in zj["sensitivity"].as_array().unwrap() {
            let _ = writeln!(md, "| {} | {} | {} | {} | {} |", r["bufferM"], r["near"], r["far"], r["farLinked"], r["judged"]);
        }
        if let Some(fs) = zj["farSites"].as_array().filter(|a| !a.is_empty()) {
            let _ = writeln!(md, "\n| Far node | Streets | Distance from the study area (m) | Cleared | Chain reaches the zone |\n| --- | --- | --- | --- | --- |");
            for r in fs.iter().take(10) {
                let _ = writeln!(md, "| {} | {} | {} | {} | {} |", r["node"], r["streets"].as_str().unwrap_or(""), r["distM"], r["cleared"], r["linked"]);
            }
        }
        let _ = writeln!(md, "\nEntry backlog at the end of the run: {} trips waiting at origins in the zone, of {} in all.\n", zj["backlog"]["zoneTrips"], zj["backlog"]["allTrips"]);
        let _ = writeln!(md, "| Bounding street | Links | Longest standing queue on one link (m) | Link (length m) | At (min) | Share of samples with a link full |\n| --- | --- | --- | --- | --- | --- |");
        for r in zj["boundingStreets"].as_array().unwrap() {
            let _ = writeln!(md, "| {} | {} | {} | {} ({}) | {} | {} |", r["street"].as_str().unwrap_or(""), r["links"], r["maxQueueM"], r["link"], r["linkLengthM"], r["tMin"], r["fullShare"]);
        }
    }
    let jr = &m.junction_recovery;
    let per_h = 60.0 / args.minutes.max(1.0);
    let _ = writeln!(md, "\n## Junction recovery\n");
    let _ = writeln!(md, "Policy `{}`. Node entries by cars and cyclists in the run: {} (settle interval {}). An admission is an entry the ordinary rule would have refused; head-seconds count the time a waiting head vehicle had the reason invoked, and the part of it in which it still could not enter. Courtesy and the yield fallback change priority only; under `physical` the conflict bypass never admits.\n", jr.policy, jr.crossings, jr.init_crossings);
    let _ = writeln!(md, "| Reason | Admissions per hour | Per 1,000 entries | Head-s invoked | Head-s blocked |\n| --- | --- | --- | --- | --- |");
    for (name, r) in [("courtesy", &jr.courtesy), ("yield fallback", &jr.yield_fallback), ("conflict bypass", &jr.conflict_bypass)] {
        let _ = writeln!(md, "| {name} | {:.1} | {:.3} | {:.0} | {:.0} |", r.admissions as f64 * per_h, 1000.0 * r.admissions as f64 / (jr.crossings.max(1) as f64), r.invoked_s, r.blocked_s);
    }
    let _ = writeln!(md, "\nVehicles removed while held in a node by a full exit: {} ({:.1} per hour, included in the gridlock removals).", jr.held_removals, jr.held_removals as f64 * per_h);
    let mut by_node: Vec<(usize, [u32; 4])> = sim.recovery_by_node().iter().enumerate().filter(|(_, r)| r.iter().any(|&x| x > 0)).map(|(n, r)| (n, *r)).collect();
    by_node.sort_by(|a, b| b.1.iter().sum::<u32>().cmp(&a.1.iter().sum::<u32>()).then(a.0.cmp(&b.0)));
    if !by_node.is_empty() {
        let _ = writeln!(md, "\n| Node | Streets | Control | Courtesy | Yield fallback | Conflict bypass | Held removals |\n| --- | --- | --- | --- | --- | --- | --- |");
        for (n, r) in by_node.iter().take(10) {
            let _ = writeln!(md, "| {} | {} | {} | {} | {} | {} | {} |", n, street_label(&net, *n, &inc), ctrl_str(net.nodes[*n].control), r[0], r[1], r[2], r[3]);
        }
    }
    let mut bl: Vec<(usize, u32)> = d.node_backlog.iter().enumerate().filter(|x| *x.1 > 0).map(|(n, &b)| (n, b)).collect();
    bl.sort_by(|a, b| b.1.cmp(&a.1));
    if !bl.is_empty() {
        let _ = writeln!(md, "\n## Entry backlog by origin node at end of run (top 10)\n");
        let _ = writeln!(md, "| Node | Streets | Trips waiting | Offered veh/h (before scale) |\n| --- | --- | --- | --- |");
        for (n, b) in bl.iter().take(10) {
            let off = top_origins.iter().find(|x| x.0 as usize == *n).map_or(0.0, |x| x.1);
            let _ = writeln!(md, "| {} | {} | {} | {:.0} |", n, street_label(&net, *n, &inc), b, off);
        }
    }
    let _ = writeln!(md, "\n## Flow on key streets (veh/h per direction, study-area links of 40 m or more)\n");
    let _ = writeln!(md, "| Street | Direction of travel | Links | Median flow | Max flow |\n| --- | --- | --- | --- | --- |");
    for (k, dch, n, med, max) in &flow_rows {
        let _ = writeln!(md, "| {k} | {dch} | {n} | {med:.0} | {max:.0} |");
    }
    let _ = writeln!(md, "\n## Largest demand origins (offered, before scale)\n");
    let _ = writeln!(md, "| Node | Streets | Veh/h |\n| --- | --- | --- |");
    for (n, v) in top_origins.iter().take(10) {
        let _ = writeln!(md, "| {} | {} | {:.0} |", n, street_label(&net, *n as usize, &inc), v);
    }
    print!("{md}");

    if args.write {
        let dir = args.out.clone().unwrap_or_else(|| root.join("data/calibration/reports"));
        std::fs::create_dir_all(&dir).expect("mkdir reports");
        let stem = format!("{}-{}-s{}-seed{}", args.area, args.period, args.scale, args.seed);
        std::fs::write(dir.join(format!("{stem}.md")), &md).expect("write md");
        let js = json!({
            "area": args.area, "period": args.period, "scale": args.scale, "seed": args.seed, "minutes": args.minutes,
            "manifest": manifest,
            "offeredVehPerHour": total_demand * args.scale,
            "stable": stable,
            "health": {
                "gridlockRemoved": m.gridlock_removed, "backlog": m.backlog, "spawned": m.spawned, "backlogPct": backlog_pct,
                "arterialMeanSpeed": m.arterial_mean_speed, "arterialMeanSpeedLast15min": art_tail,
                "meanTripDelay": m.mean_trip_delay, "meanTripTime": m.mean_trip_time, "completed": m.completed_trips, "unroutable": m.unroutable_trips,
            },
            "wander": wander_rows.iter().map(|(lab, w)| json!({"set": lab, "trips": w.trips, "meanSwitches": w.mean_switches, "shareSwitched": w.share_switched, "meanDetour": w.mean_detour, "medianDetour": w.median_detour, "meanDetourFreeFlow": w.mean_detour_ff, "shareDetourFreeFlowOver1.3": w.share_detour_ff_high, "shareDetourOver1.3": w.share_detour_high, "shareDetourOver2": w.share_detour_very_high, "shareLoops": w.share_loops, "shareReversals": w.share_reversal, "studyMiles": w.study_miles, "studyMilesShareDetourOver1.3": w.study_share_detour_high})).collect::<Vec<_>>(),
            "patternFreewayThrough": pat_a_rows.iter().map(|(l, n, mi, sh)| json!({"trips": l, "n": n, "localMiles": mi, "shareOfLocalMiles": sh})).collect::<Vec<_>>(),
            "patternBypass": bypass_rows.iter().map(|b| json!({"bypass": b.bypass, "arterial": b.arterial, "minBlocks": b.min_blocks, "dir": b.dir.to_string(), "corridorTrips": b.trips, "viaBypass": b.by_bypass, "arterialOnly": b.by_arterial, "other": b.by_other, "meanBypassBlocks": b.mean_bypass_blocks})).collect::<Vec<_>>(),
            "junctionRecovery": serde_json::to_value(&m.junction_recovery).unwrap_or(Value::Null),
            "gridlockZone": zone_json,
            "pedestrianCount": pedestrian_comparison,
            "modes": serde_json::to_value(&m.modes).unwrap_or(Value::Null),
            "vulnerable": serde_json::to_value(&m.vulnerable).unwrap_or(Value::Null),
            "series": series.iter().map(|s| json!({"tMin": s.t / 60.0, "vehicles": s.veh, "backlog": s.backlog, "completed": s.completed, "removed": s.removed, "arterialSpeed": s.art_speed})).collect::<Vec<_>>(),
            "intentRows": intent::rows_json(&intent_rows),
            "throughCheck": through_rows,
            "shares": rows.iter().map(|r| json!({
                "block": r.target, "side": r.side, "via": r.via, "observed": r.observed, "observedPm": r.observed_pm,
                "modelled": if r.modeled.is_nan() { Value::Null } else { json!(r.modeled) }, "n": r.n, "headline": r.headline,
            })).collect::<Vec<_>>(),
            "rampShares": ramp_rows.iter().map(|(k, v, o, mo, n, m2, n2)| json!({"direction": k, "via": v, "observed": o, "modelled": if mo.is_nan() { Value::Null } else { json!(mo) }, "n": n, "modelledSide": if m2.is_nan() { Value::Null } else { json!(m2) }, "nSide": n2})).collect::<Vec<_>>(),
            "topLinks": link_idx.iter().take(15).map(|&l| json!({"link": l, "street": net.links[l].name, "delayVehH": d.link_delay_s[l] / 3600.0, "stoppedVehH": d.link_stopped_s[l] / 3600.0})).collect::<Vec<_>>(),
            "topNodes": node_idx.iter().take(15).map(|&n| json!({"node": n, "streets": street_label(&net, n, &inc), "control": ctrl_str(net.nodes[n].control), "blockedLaneH": d.node_wait_s[n] / 3600.0, "noSpaceLaneH": d.node_space_s[n] / 3600.0})).collect::<Vec<_>>(),
            "features": feats.iter().map(|f| {
                let n: u32 = sim.corridor_trips(f.counter.unwrap()).values().sum();
                let kind = if matches!(f.path, PathObservation::Movement(_, _)) { "move" } else { "path" };
                json!({"id": f.id, "label": f.label, "kind": kind, "trips": n, "vehPerHour": n as f64 / elapsed_h})
            }).collect::<Vec<_>>(),
            "observedSignals": sim.signal_plans().into_iter().filter(|p| !net.nodes[p.0 as usize].signal_timing.is_empty()).map(|(n, cycle, ysum, greens)| {
                let applies = net.nodes[n as usize].signal_timing.iter().any(|o| o.periods.iter().any(|q| *q == args.period));
                let obs = net.nodes[n as usize].signal_timing.iter().find(|o| o.periods.iter().any(|q| *q == args.period)).unwrap_or(&net.nodes[n as usize].signal_timing[0]);
                let groups = sim.signal_phase_links(n);
                json!({"node": n, "streets": street_label(&net, n as usize, &inc), "applies": applies, "cycleS": cycle, "greenS": greens, "observedCycleS": obs.cycle_s, "approaches": obs.greens.iter().map(|g| json!({
                    "links": g.links, "observedGreenS": g.green_s,
                    "modeledGreenS": approach_green(&groups, &greens, &g.links),
                    "exitsPerHour": g.links.iter().map(|&l| (d.stop_line_passages[l as usize] - stop0[l as usize]) as f64 / elapsed_h).sum::<f64>(),
                })).collect::<Vec<_>>(), "ysum": ysum})
            }).collect::<Vec<_>>(),
            "linkMeanDelayS": if args.link_flows { json!((0..net.links.len()).map(|l| { let n = d.link_exits[l] - exits0[l]; if n == 0 { 0.0 } else { (((d.link_delay_s[l] - delay0[l]) as f64 / n as f64) * 10.0).round() / 10.0 } }).collect::<Vec<_>>()) } else { Value::Null },
            "linkStopLineVehPerHour": if args.link_flows { json!((0..net.links.len()).map(|l| ((d.stop_line_passages[l] - stop0[l]) as f64 / elapsed_h).round()).collect::<Vec<_>>()) } else { Value::Null },
            "linkStartVehPerHour": if args.link_flows { json!((0..net.links.len()).map(|l| ((d.link_start_passages[l] - start0[l]) as f64 / elapsed_h).round()).collect::<Vec<_>>()) } else { Value::Null },
            "linkFlowVehPerHour": if args.link_flows { json!((0..net.links.len()).map(|l| ((d.link_exits[l] - exits0[l]) as f64 / elapsed_h).round()).collect::<Vec<_>>()) } else { Value::Null },
            "streetFlows": flow_rows.iter().map(|(k, dch, n, med, max)| json!({"street": k, "dir": dch.to_string(), "links": n, "medianVehPerHour": med, "maxVehPerHour": max})).collect::<Vec<_>>(),
        });
        std::fs::write(dir.join(format!("{stem}.json")), serde_json::to_string_pretty(&js).unwrap()).expect("write json");
        eprintln!("wrote {}/{stem}.md and .json", dir.display());
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn groups_of_daily_totals_are_derived() {
        let g = |o: &[&str]| json!({ "observations": o, "held": true });
        assert!(is_derived_group(&g(&["ov SR-13 at Claremont Ave"])));
        assert!(is_derived_group(&g(&["ramp-row 04-ALA-024 PM R3.250 \"EB ON FR TELEGRAPH\""])));
        assert!(!is_derived_group(&g(&["tmc A|N", "ix B"])));
        assert!(!is_derived_group(&g(&["count block 12"])));
        assert!(!is_derived_group(&json!({ "held": true })));
    }

    #[test]
    fn a_lead_lag_approach_reports_the_green_of_both_its_phases() {
        // Phases: west alone, east with west, the cross street.
        let groups = vec![vec![1], vec![2, 1], vec![3, 4]];
        let greens = [29.6, 27.6, 42.8];
        assert!((approach_green(&groups, &greens, &[1]).unwrap() - 57.2).abs() < 1e-4);
        assert!((approach_green(&groups, &greens, &[2]).unwrap() - 27.6).abs() < 1e-4);
        assert_eq!(approach_green(&groups, &greens, &[9]), None);
    }
}
