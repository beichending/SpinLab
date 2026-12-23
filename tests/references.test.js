import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import '../mechanics.js';
import '../references.js';
globalThis.THREE=THREE;
await import('../recognition.js');await import('../rig/humanoid.js');await import('../rig/hand.js');await import('../opponent.js');
const P=SpinPhysics;
test('49 + 11 references produce valid recognition and return feeds with a connected handle',()=>{
  assert.equal(SpinReferences.length,60);
  assert.equal(new Set(SpinReferences.map(r=>r.at)).size,60);
  for(const ref of SpinReferences)for(const receive of [false,true]){
    const {shot,path}=referenceQuestion(ref,receive,()=>.5);
    assert.ok(path.valid && (!receive || path.incoming),ref.at);
    assert.equal(shot.hit.spin,P.SPINS[ref.spin]);
    if(ref.length)assert.equal(shot.serveLength.key,ref.length);
    for(let i=-20;i<=10;i++){
      const t=shot.toss.duration*i/20;
      const m=SpinOpponent.motion(shot,t);
      assert.ok(m.rw.distanceTo(new THREE.Vector3().copy(m.center).addScaledVector(m.axes.y,-.117))<1e-7);
      assert.ok(Number.isFinite(m.re.x+m.le.y+m.legs[0].knee.z));
    }
    const h=1e-7;
    const velocity=P.scale(P.sub(P.pose(shot,h).center,P.pose(shot,-h).center),.5/h);
    assert.ok(P.len(P.sub(velocity,shot.racketVelocity))<.001,ref.at);
  }
});
test('wooden joints render during serve and return',()=>{
  const update=SpinOpponent.build(new THREE.Scene(),new THREE.Group());
  for(const ref of SpinReferences){
    const {shot,path}=referenceQuestion(ref,true,()=>.5);
    const ret=P.receiveBall(path.incoming,{...P.PRESETS['挡球']});
    for(const s of [shot,ret.shot]){
      const m=SpinOpponent.motion(s,0);
      update(m,s.position);
      assert.ok(Number.isFinite(m.head.y));
    }
  }
});


