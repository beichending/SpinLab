# SpinLab V2 Training Design

## Core loop

The player observes a continuous toss, forehand contact, flight, bounce and receive state. Spin, intensity and serve length are calculated from the generated contact and trajectory. Follow-through does not rewrite the already computed ball state.

## Difficulty

The interface provides five levels. Level 1 asks for clear spin categories. Level 2 adds length. Levels 3–5 expose random handedness, grip, serve family, composite spin and more subtle contact differences. Difficulty settings are stored locally.

## Serve library

The physics generator supports pendulum, reverse pendulum, hook, backhand, tomahawk, high-toss, fast-long and deceptive families. A family controls preparation and toss attributes, while the contact solver determines the resulting spin. This allows one family to produce multiple spin labels.

## Receive decisions

Receive controls combine racket pitch, yaw, vertical and lateral swing, forward speed and contact timing. The timing selector evaluates rising, near-peak and falling states from the simulated incoming ball. Technique presets use Chinese table-tennis terms and are intended as starting points rather than a single correct answer.

## Coaching

Feedback begins with practical guidance about the incoming spin and contact cue. The detailed mechanics diagram remains available after an answer. Return outcomes are reported from the actual net clearance and landing state.

## Personal records

`training.js` stores recent questions, category counts, serve families, grip, handedness and common errors in localStorage. No account or server is required. Records remain on the device and can be reset by clearing the site data.

## Wooden mannequin

The project uses the MIT-licensed `vendor/mannequin.glb` from `shlomorsh/desk-break`. The model exposes hips, spine, shoulders, elbows, hands, knees, feet and neck nodes. SpinLab drives those nodes for the forehand-first serve path and keeps the racket attached to the right gripping hand. A procedural fallback remains available if the GLB cannot load.
