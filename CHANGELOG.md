# Changelog

## V2 development build

- Added quadratic air drag, bounded Magnus lift and distance-based spin decay.
- Added successive table bounces, projected second-bounce length classification and serve-family metadata.
- Added local training records, difficulty, handedness and grip controls.
- Added rising, peak and falling receive timing states.
- Added offline PWA files and local GLTF loading support.
- Added MIT-licensed wooden mannequin GLB and a forehand-first articulated pose path.

## Known limitations

- The GLB has a compact mannequin skeleton rather than full production finger bones. Finger geometry remains in the lightweight procedural fallback and racket hand attachment is approximated at the wrist joint.
- `奔球` generation remains conservative and is not enabled for every spin/length combination.
- No measured player motion capture or real-device iPhone benchmark is claimed.
