# Test report

## Automated checks

Run `node --test` for Node's built-in test runner. Twelve checks cover contact spin, incoming-spin effects, changed returns from racket face and swing, no-spin returns, mirrored side-spin response, the receiver-facing-side naming convention, surface separation, integrated Magnus display curves, distinct topspin/backspin second-bounce distances and speeds, net/first-bounce geometry, the default backspin chop over 30 generated serves, and all nine generated spin labels.

## Manual review notes

- Three.js 0.160.0 is loaded from `vendor/three.min.js`. A Canvas 2D scene is available if WebGL initialization fails.
- Table, net, ball, and paddle geometry use approximate standard metric dimensions. Spin recognition shows the opposing model, racket, and ball without a receiver-side player or racket.
- The right-handed opponent is procedurally modelled from local geometry. Its hand, forearm, and racket remain connected during the backswing, contact, and follow-through.
- The mechanics engine is shared by the page and Node tests through `mechanics.js`. Answer feedback now derives from the generated contact state rather than trusting a preset label. The post-answer overlay shows the tangent direction, surface normal, and angular-momentum axis.
- Browser smoke checks opened `index.html` in an isolated Edge session. The page loaded the local Three.js library, initialized the three-dimensional scene, completed a judgment answer, showed the mechanics diagram, switched to Return Challenge, and produced a return result without page errors.
- Return flight includes approximate Magnus force, tabletop friction, net crossing, and first landing. Aerodynamic drag, flexible rubber, and racket mass are omitted.
- UI provides the requested core three-mode flow. Difficulty selection, durable history, and true free-orbit touch controls are not implemented in this prototype. The receiver racket is centred on the ball because no contact-offset control is shown.
- Headless Edge WebGL smoke checks covered the judgement, lab, return, and mobile layouts. No page errors occurred during the interaction checks.
