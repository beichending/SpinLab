(function(root){
const T=root.THREE,V=(...p)=>new T.Vector3(...p),Y=V(0,1,0);
function bone(parent,name,y=0){
 const b=new T.Bone();b.name=name;b.position.y=y;parent.add(b);return b;
}
function basis(x,y){
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)));
}
function chain(parent,name,a,b){
 const upper=bone(parent,name),hinge=bone(upper,'Hinge',a),distal=bone(hinge,'Twist'),end=bone(distal,'End',b);
 return {upper,hinge,distal,end,drive(p,e,w,parentQ,twist){
  const u=e.clone().sub(p).normalize(),f=w.clone().sub(e).normalize(),x=u.clone().cross(f).normalize();
  const q=basis(x,u),r=basis(x,f);
  upper.quaternion.copy(parentQ).invert().multiply(q);
  hinge.quaternion.setFromAxisAngle(V(1),u.angleTo(f));
  distal.quaternion.identity();
  if(twist)distal.quaternion.copy(r).invert().multiply(twist);
  return r;
 }};
}
function create(scene){
 const base=bone(scene,'Root'),hips=bone(base,'Pelvis'),spine=bone(hips,'Spine',.22),chest=bone(spine,'Chest',.285);
 const collar=bone(chest,'Clavicle'),shoulder=bone(collar,'Shoulder'),arm=chain(shoulder,'Upper Arm',.322,.298);
 arm.hinge.name='Elbow';arm.distal.name='Forearm Twist';arm.end.name='Wrist';
 const palm=bone(arm.end,'Palm'),socket=bone(palm,'Fixed grip'),bat=bone(socket,'Racket');
 const free=chain(chest,'Free arm',.31,.295),legs=[0,1].map(i=>chain(hips,'Leg '+i,.41,.418));
 bone(bone(chest,'Neck',.075),'Head',.12).position.z=.082;
 const grip=root.SpinRecognition.poses.shakehand;
 socket.quaternion.copy(grip.bind);socket.position.copy(grip.heel).negate().applyQuaternion(grip.bind);
 function apply(s){
  const sign=s.left?-1:1;
  hips.position.copy(s.pelvis);hips.quaternion.copy(s.rot);
  shoulder.position.x=-.195*sign;
  arm.drive(s.rs,s.re,s.rw,s.rot,s.foreQ);
  arm.end.quaternion.copy(s.foreQ).invert().multiply(s.handQ);
  palm.scale.x=sign;
  free.upper.position.copy(s.ls).sub(s.pelvis).applyQuaternion(s.rot.clone().invert()).y-=.505;
  free.drive(s.ls,s.le,s.lw,s.rot);
  s.legs.forEach(({hip,knee,ankle},i)=>{
    legs[i].upper.position.copy(hip).sub(s.pelvis).applyQuaternion(s.rot.clone().invert());
    legs[i].drive(hip,knee,ankle,hips.quaternion);
  });
  base.updateMatrixWorld(true);
  return bat;
 }
 return {base,hips,arm,free,legs,palm,socket,bat,apply};
}
root.SpinRig={create,bone};
})(globalThis);

