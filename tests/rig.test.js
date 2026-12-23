import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.js';
globalThis.THREE=T;
for(const file of ['mechanics','references','recognition','rig/humanoid','rig/hand','opponent'])await import('../'+file+'.js');
const V=(...p)=>new T.Vector3(...p);
test('bilingual catalogue and both shakehand rigs, release through recovery',()=>{
  const scene=new T.Scene(),bat=new T.Group(),update=SpinOpponent.build(scene,bat);
  const views=[[0,0,1],[1,.09,.025],[.17,.18,1]].map(dir=>{
    const camera=new T.PerspectiveCamera(34,1,.008,24);
    camera.position.copy(V(...dir).normalize().multiplyScalar(2.5));camera.lookAt(0,0,0);camera.updateMatrixWorld();
    return camera;
  });
  const limits=SpinRecognition.limits;
  assert.equal(new Set(SpinReferences.map(r=>r.english)).size,60);
  assert.ok(bat.parent.parent.parent.parent.name==='Wrist');
  const frozen=bat.parent.parent.matrix.clone();
  for(const ref of SpinReferences){
    assert.match(ref.name,/[一-龥]/);
    for(const handedness of ['right','left']){
      const {shot:s,path}=SpinRecognition.question(ref,()=>.5,{handedness});
      assert.ok(path.valid);
      const phases=new Set();
      let prev;
      for(let j=-Math.floor(s.toss.duration*s.calibration.fps*2);j<=32;j++){
        const t=j/(2*s.calibration.fps),m=SpinOpponent.motion(s,t);
        phases.add(m.servePhase);
        update(m,s.position);
        bat.updateWorldMatrix(true,false);
        if(!prev)frozen.copy(bat.parent.parent.matrix);
        assert.ok(bat.parent.parent.matrix.equals(frozen));
        assert.ok(bat.getWorldPosition(V()).distanceTo(m.center)<1e-6,ref.name);
        assert.ok(bat.localToWorld(V(0,-.117,0)).distanceTo(m.grip)<1e-6);
        assert.ok(V(0,1,0).applyQuaternion(m.foreQ).angleTo(m.rw.clone().sub(m.re))<1e-6);
        for(const [key,val] of Object.entries(m.angles)){
          assert.ok(val>=limits[key][2]-.01&&val<=limits[key][3]+.01,ref.name+' '+key);
        }
        if(prev)assert.ok(prev.angleTo(m.rotation)<.65,ref.name);
        prev=m.rotation;
        if(j===0)assert.ok(SpinPhysics.len(SpinPhysics.sub(SpinPhysics.pose(s,0).mark,s.hit.point))<1e-6);
        for(const camera of views)for(const p of [m.re,m.rw,m.grip,m.center]){
          const q=V().copy(p).sub(s.position).project(camera);
          assert.ok(Number.isFinite(q.x+q.y)&&q.z<1);
        }
      }
      assert.equal(phases.size,7);
    }
  }
});
test('finger pads clear both rubbers and the handle shaft',()=>{
  const scene=new T.Scene(),bat=new T.Group();
const update=SpinOpponent.build(scene,bat);
  for(const handedness of ["left","right"]){
  const {shot}=SpinRecognition.question(SpinReferences[0],()=>.5,{handedness});
  for(const relaxed of [0,.25,.5,.75,1]){
  update({...SpinOpponent.motion(shot,0),relaxed},shot.position);
  const hand=scene.getObjectByName('Playing hand');hand.parent.updateMatrixWorld(true);
  assert.equal(hand.children.filter(c=>c.isGroup).length,5);
  hand.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const a=mesh.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      const p=V().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).applyMatrix4(hand.matrixWorld.clone().invert());
      assert.ok(Math.hypot(p.x,p.y)>.078||Math.abs(p.z)>=.006-1e-5,'rubber '+mesh.parent.name);
      if(p.y<=-.067&&p.y>=-.175){
        const radius=.013+(-p.y-.067)*.004/.108;
        assert.ok(Math.hypot(p.x,p.z/.8)>=radius,'handle '+mesh.parent.name);
      }
    }
  });
  }}
});
