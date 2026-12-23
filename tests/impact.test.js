import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.js';
globalThis.THREE=T;
for(const f of ['mechanics','references','recognition','rig/humanoid','rig/hand','opponent'])await import('../'+f+'.js');
test('visible rubber and contact point derivative reproduce impulse inputs',()=>{
 const bat=new T.Group(),update=SpinOpponent.build(new T.Scene(),bat),P=SpinPhysics;
 let error=0,speed=0,peak=0;
 const styles=new Set();
 for(const ref of SpinReferences)for(const handedness of ['right','left']){
  const {shot:s}=SpinRecognition.question(ref,()=>.5,{handedness});
  const sample=t=>{
   const m=SpinOpponent.motion(s,t);
   styles.add(m.template);
   update(m,s.position);
   return bat.localToWorld(new T.Vector3(0,s.offset,(s.family==='backhand'?1:-1)*P.D.halfThickness));
  };
  const h=.000002;
  error=Math.max(error,sample(0).distanceTo(s.hit.point));
  speed=Math.max(speed,sample(h).sub(sample(-h)).multiplyScalar(.5/h).distanceTo(s.hit.batContact));
  let last;
  for(let t=-s.toss.duration;t<.45;t+=1/120){
    const m=SpinOpponent.motion(s,t);
    if(last)peak=Math.max(peak,m.rotation.angleTo(last));
    last=m.rotation;
  }
 }
 console.log({error,speed,peak,styles});
 assert.equal(styles.size,6);assert.ok(error<1e-6&&speed<.001&&peak<.65);
});
