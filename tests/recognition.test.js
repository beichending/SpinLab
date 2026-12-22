import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
globalThis.THREE=THREE;
for(const mod of ['mechanics','references','recognition','opponent'])await import('../'+mod+'.js');
const P=SpinPhysics;
test('all 60 calibrated paths keep arms connected, meet the tossed ball and preserve the collision',()=>{
  const labels=new Set();
  assert.equal(SpinRecognition.rows.length,60);
  for(const ref of SpinReferences){
    const {shot:s,path}=SpinRecognition.question(ref,()=>.5);
    labels.add(s.hit.spin);
    assert.ok(path.valid);
    assert.equal(s.hit.spin,P.SPINS[ref.spin]);
    assert.ok(P.len(P.sub(P.pose(s,0).mark,s.hit.point))<1e-7,ref.name);
    assert.ok(P.len(P.sub(P.serveBallAt(s,-1e-8),s.position))<1e-6);
    const h=1e-7;
    const vel=P.scale(P.sub(P.pose(s,h).mark,P.pose(s,-h).mark),.5/h);
    assert.ok(P.len(P.sub(vel,s.hit.batContact))<.001,ref.name);
    for(let t=-s.toss.duration;t<.55;t+=1/120){
      const m=SpinOpponent.motion(s,t);
      assert.ok(Math.abs(m.rs.distanceTo(m.re)-.322)<.001,ref.name);
      assert.ok(Math.abs(m.re.distanceTo(m.rw)-.298)<.001,ref.name);
      assert.ok(m.rw.clone().addScaledVector(m.axes.y,.117).distanceTo(m.center)<1e-6);
      assert.ok(m.center.z< -1.45||m.center.y>.84,ref.name);
    }
  }
  assert.equal(labels.size,9);
});
test('return training retains the previous toss and animation',()=>{
  for(const r of SpinReferences){
    const {shot}=referenceQuestion(r,true,()=>.5);
    assert.equal(shot.calibration,undefined);
    assert.equal(typeof shot.toss.style,'string');
  }
});
