import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.js';
globalThis.THREE=T;
for(const f of ['mechanics','references','recognition','rig/humanoid','opponent'])await import('../'+f+'.js');
test('independent skeleton reproduces both hands without changing segment lengths',()=>{
 const r=SpinRig.create(new T.Scene());
 for(const handedness of ['left','right'])for(const ref of SpinReferences){
  const {shot}=SpinRecognition.question(ref,()=>.5,{handedness});
  for(const t of [0,-shot.toss.duration,-.2,-.035,.15,.42,0]){
   const m=SpinOpponent.motion(shot,t);r.apply(m);
   for(const [b,p] of [[r.arm.upper,m.rs],[r.arm.hinge,m.re],[r.arm.end,m.rw],[r.bat,m.center],[r.free.end,m.lw]]){
    const d=b.getWorldPosition(new T.Vector3()).distanceTo(p);
    assert.ok(d<1e-6,ref.name+' '+b.name+' '+d);
   }
  }
 }
});
