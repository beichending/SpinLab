// Public ES module entry. file:// pages load the same engine as a classic script.
import './mechanics.js';
export const {V,add,sub,scale,dot,cross,len,norm,clamp,D,I,RUBBER,TABLE,AIR,SPINS,
  ZERO_RPS,MAGNUS,PRESETS,SERVE_FAMILIES,GRIPS,HANDEDNESS,components,classifySpin,collide,contactSpin,returnCollision,face,basis,pose,serve,
  design,at,leg,bounce,trajectory,sampleLeg,stateAt,sample,serveBallAt,question,returnStroke,flightResult,receiveBall}=globalThis.SpinPhysics;

export function traceFirstBounce(position,velocity) {
  const seg=leg(position,velocity);
  const count=Math.max(1,Math.ceil(seg.duration/.01));
  return {points:Array.from({length:count+1},(_,i)=>sampleLeg(seg,i*seg.duration/count)),
    duration:seg.duration,crossed:!!seg.net&&!seg.blocked,landed:seg.onTable};
}
