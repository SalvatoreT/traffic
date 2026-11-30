## ADDED Requirements

### Requirement: Frames from before a restart are dropped
Every simulation report from the worker, frames included, SHALL carry the worker's restart count, and the client SHALL drop a report whose count differs from its own, except while a restart is pending.

#### Scenario: Frame after a reset
- **WHEN** a frame of the old run arrives after the client has sent a reset
- **THEN** the frame is dropped and the last accepted frame stays on screen

### Requirement: Leg filters close a leg in both directions in the route check
The through-route check SHALL treat a leg filter that names one direction of a leg as closing the leg in both directions, as the simulator does.

#### Scenario: One direction named
- **WHEN** a filter names only the link that enters the node on a leg
- **THEN** the check finds the same through routes as when it names both directions
