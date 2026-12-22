# SpinLab V2 Physics Model

## Status

The simulator is a training model. SI units and the table dimensions follow the ITTF table and ball specifications. Parameters marked as approximate are calibration choices for interactive training and have not been fitted to instrumented match data.

## Coordinate convention

`+X` is the receiver's right, `+Y` is up, and `+Z` points from the server toward the receiver. A receiver-relative left/right sidespin label is computed from the near ball surface and the flight direction. The same collision state drives the visual trajectory and the answer label.

## Contact

The contact solver evaluates racket translational velocity, racket angular velocity, the actual ball contact arm, incoming ball velocity and incoming angular velocity. Normal impulse uses a bounded restitution coefficient. Tangential impulse is limited by Coulomb friction and a rolling/sticking effective inertia. The standard inverted-rubber profile is configurable through `RUBBER`.

## Flight

The integrator uses midpoint stepping at 2 ms. Acceleration contains gravity, quadratic drag, and bounded Magnus lift.

```text
F_drag = -0.5 * rho * Cd * A * |v| * v
F_magnus = 0.5 * rho * A * Cl(spin ratio) * |v|^2 * normalize(omega x v)
```

The current assumptions are air density 1.225 kg/m³, drag coefficient 0.47, ball radius 20 mm, and a bounded lift curve. Angular velocity decays exponentially with travelled distance. The Magnus coefficient and spin-decay rate are engineering approximations and should be calibrated against high-speed camera data before any performance claim.

## Table and net

The table collision uses vertical restitution, tangential friction and a configurable spin-transfer factor. `trajectory()` continues through successive bounces until a net collision, an out-of-table event, a receive state, or a time limit. If a second bounce would be outside the table, the height crossing is retained as a projected second-bounce point for length classification.

## Serve length

Length is derived from simulated receiver-side second-bounce position. The training thresholds are `极短球 < 0.45 m`, `短球 < 0.78 m`, `半出台 < 1.16 m`, and `长球` beyond that region. `奔球` additionally requires a high exit speed and a projected deep crossing. These thresholds are training categories rather than official rules.

## Validation boundary

The model omits flexible rubber deformation, finite racket mass, air turbulence, detailed seam geometry, and measured player-specific biomechanics. It must be treated as an explanatory training simulator.
