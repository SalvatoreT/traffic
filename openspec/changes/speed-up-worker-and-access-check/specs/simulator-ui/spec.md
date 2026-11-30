## ADDED Requirements

### Requirement: Baseline kept across restarts
The worker SHALL keep the baseline run of a period, demand scale and seed across scenario edits, resets and "Run again", and SHALL keep its stats for each whole second up to 600 simulated seconds. Every baseline figure shown SHALL equal that of a baseline built and stepped from zero to the same simulated time.

#### Scenario: Editing early in a run
- **WHEN** the user edits the scenario after 2 simulated minutes
- **THEN** only the scenario is rebuilt, the baseline is neither rebuilt nor stepped until the scenario passes 2 minutes, and its figures at each time equal those of a fresh baseline

#### Scenario: Editing late in a run
- **WHEN** the user edits the scenario after the baseline has passed 600 simulated seconds
- **THEN** the baseline is rebuilt from zero, and the kept stats still serve the first 600 seconds

#### Scenario: Another period
- **WHEN** the user picks another period or demand scale
- **THEN** the kept baseline is dropped and a new one is built

#### Scenario: Stats while replaying
- **WHEN** the scenario is behind the kept baseline
- **THEN** stats are reported at whole simulated seconds; a pause at a fraction of a second keeps the last reported stats until the run moves on
