//! Parsed inputs and baseline caches shared by the runs built from one network and demand, such as a scenario and its baseline
//! and their restarts in the app.

use super::*;

/// Settings kept at most: each holds one probe's measured costs and walking routes.
const MAX_SETTINGS: usize = 4;

#[derive(Default)]
pub struct SharedStudy {
    network_json: String,
    demand_json: String,
    inputs: Option<(Network, Demand)>,
    loaded: VecDeque<(String, Arc<LoadedCosts>)>,
}

impl SharedStudy {
    /// The run `Simulation::new` builds. Runs with the same inputs and settings, whatever their interventions, select links or
    /// trace, share the parsed inputs, the baseline probe and the curb blocks.
    pub fn simulation(&mut self, network_json: &str, demand_json: &str, config_json: &str) -> Result<Simulation, String> {
        if self.inputs.is_none() || self.network_json != network_json || self.demand_json != demand_json {
            let net: Network = serde_json::from_str(network_json).map_err(|e| format!("network: {e}"))?;
            let demand: Demand = serde_json::from_str(demand_json).map_err(|e| format!("demand: {e}"))?;
            *self = SharedStudy { network_json: network_json.into(), demand_json: demand_json.into(), inputs: Some((net, demand)), loaded: VecDeque::new() };
        }
        let cfg: Config = if config_json.trim().is_empty() {
            Config::default()
        } else {
            serde_json::from_str(config_json).map_err(|e| format!("config: {e}"))?
        };
        let key = serde_json::to_string(&LoadedCosts::probe_config(&cfg)).map_err(|e| format!("config: {e}"))?;
        let costs = match self.loaded.iter().find(|(k, _)| *k == key) {
            Some((_, c)) => c.clone(),
            None => {
                if self.loaded.len() >= MAX_SETTINGS {
                    self.loaded.pop_front();
                }
                let c = Arc::new(LoadedCosts::default());
                self.loaded.push_back((key, c.clone()));
                c
            }
        };
        let (net, demand) = self.inputs.clone().expect("inputs parsed above");
        Simulation::build(net, demand, cfg, Some(costs))
    }
}
