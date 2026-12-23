// Recognition only. Frame indices start at zero in the two source clips.
// flight = estimated frames from apex to impact (extrapolated above the crop).
// swing = projected offsets at -4/+4 frames (cm) and roll cues (degrees).
// bend/shift = smoothed silhouette cues, clamped to reject occlusions.
// These are animation guides, not measured 3D joint angles.
(function(root){
  const rows=[
    {"frame":518,"flight":10,"swing":[-6,4,13,9,-14,45],"bend":[2,0,1,3,4,3,2,2],"shift":[-4,-5,-5,-3,0,3,-7,-7]},
    {"frame":626,"flight":11,"swing":[0,26,8,-6,-55,28],"bend":[5,0,2,5,8,7,5,1],"shift":[1,1,1,-2,0,5,9,10]},
    {"frame":811,"flight":12,"swing":[3,24,-14,-7,-35,30],"bend":[4,0,3,10,12,10,5,2],"shift":[-1,0,1,-2,0,4,5,5]},
    {"frame":913,"flight":10,"swing":[-16,21,32,-9,-52,60],"bend":[8,2,0,2,12,15,14,10],"shift":[-6,-10,-11,-13,0,6,10,9]},
    {"frame":1046,"flight":12,"swing":[4,14,-22,-8,-30,-20],"bend":[4,0,4,14,16,15,10,5],"shift":[-3,-6,-8,-6,0,3,3,2]},
    {"frame":1134,"flight":12,"swing":[-14,21,27,-11,-26,41],"bend":[-2,1,0,6,15,19,17,10],"shift":[-8,-11,-13,-9,0,9,13,13]},
    {"frame":1226,"flight":12,"swing":[8,10,-26,-12,-40,-18],"bend":[4,0,6,13,19,19,15,8],"shift":[3,1,-1,-2,0,4,6,9]},
    {"frame":1330,"flight":12,"swing":[3,22,0,-13,-61,35],"bend":[8,0,5,13,19,19,18,14],"shift":[-13,-13,-8,-6,0,5,6,6]},
    {"frame":1455,"flight":10,"swing":[1,7,9,-19,38,56],"bend":[-2,0,8,17,26,30,28,20],"shift":[-13,-13,-6,-4,0,6,9,11]},
    {"frame":1554,"flight":11,"swing":[-8,-4,16,-19,35,55],"bend":[-2,0,5,15,24,26,22,11],"shift":[-13,-11,-9,-6,0,7,10,9]},
    {"frame":1658,"flight":12,"swing":[12,23,-6,4,92,-34],"bend":[3,0,3,8,9,11,5,2],"shift":[5,5,-3,-1,0,4,5,8]},
    {"frame":1727,"flight":13,"swing":[15,38,-28,-10,78,-52],"bend":[3,0,1,1,5,11,14,11],"shift":[-4,2,1,-3,0,4,13,13]},
    {"frame":1873,"flight":13,"swing":[7,7,-21,12,23,-42],"bend":[1,0,0,2,5,6,5,4],"shift":[-2,-2,-4,-2,0,1,1,-1]},
    {"frame":1945,"flight":13,"swing":[4,21,-29,-2,23,-24],"bend":[4,0,1,4,9,9,8,4],"shift":[-8,-4,-9,-2,0,2,3,2]},
    {"frame":2072,"flight":12,"swing":[9,20,-26,-6,15,-38],"bend":[2,1,2,0,4,6,5,3],"shift":[-8,-1,-2,-3,0,2,5,6]},
    {"frame":2235,"flight":12,"swing":[6,18,-31,-9,28,-28],"bend":[5,0,0,4,9,12,11,5],"shift":[-6,-4,-3,-4,0,5,9,11]},
    {"frame":2375,"flight":13,"swing":[14,20,-30,14,18,-63],"bend":[5,1,0,2,6,8,8,6],"shift":[-10,-2,-4,-3,0,4,8,9]},
    {"frame":2494,"flight":13,"swing":[-3,16,2,6,14,36],"bend":[5,0,2,7,11,12,10,6],"shift":[-6,-5,-5,-5,0,6,10,11]},
    {"frame":2626,"flight":13,"swing":[12,17,-29,22,27,-61],"bend":[5,0,0,2,5,4,3,2],"shift":[-13,-5,-6,-5,0,4,9,9]},
    {"frame":2726,"flight":15,"swing":[6,7,-31,-3,18,-19],"bend":[3,0,1,4,10,13,12,8],"shift":[-1,4,3,0,0,3,5,8]},
    {"frame":2861,"flight":12,"swing":[7,24,-26,5,38,-28],"bend":[3,0,1,4,6,9,8,4],"shift":[-3,-5,-4,-3,0,1,3,6]},
    {"frame":3016,"flight":16,"swing":[13,34,-24,-6,38,-31],"bend":[-2,0,5,5,11,15,15,11],"shift":[-2,-2,-2,-5,0,1,3,5]},
    {"frame":3161,"flight":17,"swing":[21,23,-32,25,28,-67],"bend":[-2,0,3,5,10,10,8,5],"shift":[-13,-5,-7,-7,0,4,8,10]},
    {"frame":3274,"flight":17,"swing":[4,24,-33,28,44,-68],"bend":[-2,0,1,2,2,4,-2,-1],"shift":[2,-2,-3,-3,0,2,9,9]},
    {"frame":3408,"flight":13,"swing":[8,18,-42,4,14,-28],"bend":[1,0,6,15,21,24,19,12],"shift":[1,-1,-3,-4,0,3,5,5]},
    {"frame":3556,"flight":12,"swing":[-25,24,34,17,-62,87],"bend":[5,0,4,14,16,12,10,8],"shift":[-4,-10,-8,-3,0,-2,-5,-6]},
    {"frame":3694,"flight":11,"swing":[11,16,12,-3,-37,29],"bend":[-2,0,17,22,25,24,22,18],"shift":[-1,4,-3,-3,0,1,1,-2]},
    {"frame":3807,"flight":14,"swing":[12,23,7,-5,-52,40],"bend":[3,0,2,16,24,22,19,16],"shift":[3,8,5,0,0,-1,-1,-1]},
    {"frame":3895,"flight":14,"swing":[7,16,17,-6,-37,29],"bend":[2,0,5,19,24,24,21,16],"shift":[2,4,-1,-3,0,2,2,-1]},
    {"frame":4054,"flight":13,"swing":[5,17,14,-6,-39,25],"bend":[4,0,0,14,18,21,22,15],"shift":[2,5,2,1,0,3,2,2]},
    {"frame":4172,"flight":14,"swing":[2,23,11,-6,-43,37],"bend":[3,0,2,9,19,22,22,16],"shift":[1,4,1,-3,0,1,-2,-5]},
    {"frame":4257,"flight":14,"swing":[14,16,-14,-7,26,39],"bend":[2,0,2,23,26,22,19,14],"shift":[5,11,8,1,0,-2,-2,-2]},
    {"frame":4396,"flight":14,"swing":[13,19,-24,-9,36,48],"bend":[0,0,9,20,25,22,17,10],"shift":[3,10,5,1,0,-3,-3,-3]},
    {"frame":4526,"flight":12,"swing":[12,22,-10,-4,34,-32],"bend":[-1,0,13,24,28,23,18,12],"shift":[6,13,9,5,0,-4,-5,-8]},
    {"frame":4636,"flight":13,"swing":[12,18,10,-8,-54,44],"bend":[3,0,0,17,24,25,22,16],"shift":[-1,6,4,-1,0,0,1,-1]},
    {"frame":4769,"flight":12,"swing":[11,5,-21,-8,57,-42],"bend":[-2,0,1,8,12,14,13,7],"shift":[-1,3,2,1,0,0,-2,-5]},
    {"frame":4912,"flight":13,"swing":[14,10,-21,-8,64,-58],"bend":[3,0,0,9,15,18,15,11],"shift":[-5,1,0,-1,0,0,-1,1]},
    {"frame":5025,"flight":12,"swing":[10,9,-27,-8,55,-47],"bend":[3,0,0,6,15,17,18,14],"shift":[3,7,4,1,0,-1,-4,-9]},
    {"frame":5144,"flight":12,"swing":[13,9,-26,-11,45,-35],"bend":[5,0,0,8,16,21,19,17],"shift":[-4,4,2,-1,0,1,1,1]},
    {"frame":5302,"flight":11,"swing":[7,19,9,-7,-49,26],"bend":[4,0,7,23,24,25,19,14],"shift":[-5,-2,-3,-1,0,4,4,2]},
    {"frame":5439,"flight":17,"swing":[3,11,4,7,-41,38],"bend":[1,0,10,21,24,23,21,17],"shift":[7,9,4,0,0,-2,-4,-7]},
    {"frame":5565,"flight":18,"swing":[-2,9,15,6,-63,40],"bend":[1,0,2,18,22,20,21,20],"shift":[1,4,1,-1,0,-4,-6,-9]},
    {"frame":5678,"flight":18,"swing":[5,13,14,-4,-49,28],"bend":[1,0,3,16,27,28,25,18],"shift":[-5,-6,-4,-3,0,3,4,5]},
    {"frame":5793,"flight":17,"swing":[-4,29,12,19,-47,54],"bend":[2,0,1,6,17,25,23,19],"shift":[11,12,9,2,0,-1,-4,-6]},
    {"frame":5883,"flight":10,"swing":[8,14,-24,-6,31,35],"bend":[0,0,8,18,25,25,21,15],"shift":[10,9,3,4,0,2,3,3]},
    {"frame":5982,"flight":13,"swing":[-10,10,-6,-9,-65,36],"bend":[3,0,1,16,22,23,22,18],"shift":[-3,5,3,1,0,-1,-2,-3]},
    {"frame":6085,"flight":16,"swing":[10,12,-26,-9,71,-47],"bend":[-2,0,1,7,16,23,21,16],"shift":[5,5,4,1,0,-1,-3,-4]},
    {"frame":6184,"flight":11,"swing":[8,12,-26,-8,49,-33],"bend":[3,0,1,8,21,26,26,22],"shift":[6,6,4,-1,0,-3,-6,-12]},
    {"frame":6315,"flight":20,"swing":[6,12,18,2,38,63],"bend":[-2,0,5,24,26,25,21,15],"shift":[1,0,-2,-1,0,1,3,4]},
    {"frame":483,"flight":15,"swing":[10,17,12,0,74,47],"bend":[6,0,1,9,18,30,30,26],"shift":[5,9,6,1,0,4,-3,-6]},
    {"frame":798,"flight":14,"swing":[-10,23,16,0,-45,49],"bend":[7,0,1,9,22,30,30,28],"shift":[-3,2,0,-3,0,1,2,-3]},
    {"frame":1153,"flight":14,"swing":[9,19,6,0,-36,41],"bend":[6,0,0,7,18,30,29,23],"shift":[4,9,7,0,0,0,-3,-12]},
    {"frame":1978,"flight":13,"swing":[9,10,18,15,53,-39],"bend":[2,0,2,15,23,24,27,23],"shift":[-13,-11,-11,-9,0,0,-5,-4]},
    {"frame":2702,"flight":13,"swing":[-8,8,21,8,-24,51],"bend":[6,0,2,12,22,30,27,28],"shift":[-1,1,0,-1,0,2,3,6]},
    {"frame":3063,"flight":16,"swing":[14,23,-29,-6,61,-47],"bend":[-2,0,4,11,19,16,12,3],"shift":[-3,-3,-4,-3,0,-13,-13,-13]},
    {"frame":3535,"flight":16,"swing":[3,18,-24,13,42,-43],"bend":[3,0,1,9,25,29,26,23],"shift":[3,5,1,-6,0,-11,-13,-13]},
    {"frame":3936,"flight":12,"swing":[-12,26,28,9,-39,57],"bend":[8,0,23,30,30,28,15,9],"shift":[-11,-1,-1,1,0,-4,-2,2]},
    {"frame":4321,"flight":15,"swing":[12,21,5,-9,115,37],"bend":[2,0,1,19,20,30,30,26],"shift":[4,5,3,5,0,1,-2,-5]},
    {"frame":4837,"flight":12,"swing":[18,11,-9,-3,55,-49],"bend":[5,0,1,6,13,18,22,16],"shift":[-4,3,1,-1,0,1,6,6]},
    {"frame":5236,"flight":14,"swing":[14,12,-12,-7,52,-69],"bend":[8,0,1,9,18,24,30,26],"shift":[10,13,11,4,0,-3,-2,-8]}
  ];
  // In-plane blade directions at -3, 0 and +3 frames, then forearm
  // pronation before and after contact (degrees). Positive 90 points left.
  // Estimated from the visible handle and rim. Hidden poses are inferred.
  const grips=[
    [74,94,63,-16,32],
    [56,96,119,-38,25],
    [45,76,59,-58,33],
    [28,78,133,15,64],
    [23,48,52,21,-16],
    [31,65,108,5,18],
    [46,72,79,-18,12],
    [38,87,104,12,38],
    [61,82,121,8,47],
    [83,52,95,28,59],
    [245,184,157,139,5],
    [224,169,103,145,-42],
    [-68,-103,-163,-7,137],
    [-75,-89,-129,-37,57],
    [-74,-97,-130,-22,36],
    [-62,-88,-127,-34,64],
    [-80,-114,-166,-6,47],
    [-47,-72,-37,-12,-34],
    [-66,-121,-182,6,31],
    [-59,-97,-138,-21,57],
    [-65,-99,-138,-18,35],
    [-66,-95,-132,-9,34],
    [-53,-128,-176,3,39],
    [-36,-146,-197,12,51],
    [-73,-112,-163,-24,67],
    [-242,-271,-323,134,-11],
    [128,101,143,39,58],
    [118,92,136,29,64],
    [119,104,146,36,49],
    [148,154,166,27,22],
    [135,164,188,34,9],
    [109,71,88,48,-24],
    [122,63,86,32,-18],
    [114,81,99,49,-21],
    [117,98,143,28,128],
    [226,235,269,-58,-26],
    [215,213,241,-43,-38],
    [217,228,267,-27,-126],
    [223,241,265,-22,-81],
    [126,110,140,41,49],
    [86,101,91,-18,46],
    [153,176,182,24,16],
    [125,107,131,25,61],
    [67,121,65,12,33],
    [106,79,85,46,-29],
    [109,166,231,34,-38],
    [204,222,262,-36,-128],
    [195,213,264,-19,-117],
    [133,158,187,35,52],
    [221,164,185,127,14],
    [137,173,205,8,16],
    [127,155,169,24,4],
    [-117,-79,-36,-64,23],
    [-128,-110,-69,7,-11],
    [118,84,78,51,-23],
    [190,210,250,-33,-65],
    [-310,-290,-320,-23,21],
    [151,118,131,63,37],
    [203,236,277,-37,-121],
    [217,254,271,-31,-110]
  ];
  const P=root.SpinPhysics,T=root.THREE;
  const {V,add,scale,clamp}=P;
  const vec=(...a)=>new T.Vector3(...a);
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
  const knots=[-20,-12,-8,-4,0,4,8,14];
  function curve(a,f){
    let k=1;
    while(k<7&&f>knots[k])k++;
    const u=clamp((f-knots[k-1])/(knots[k]-knots[k-1]),0,1);
    const p=a[Math.max(0,k-2)],q=a[k-1],r=a[k],s=a[Math.min(7,k+1)];
    return q+(r-q)*smooth(u)+.5*u*(1-u)*((r-p)*(1-u)-(s-q)*u);
  }
  function question(ref,random=Math.random,{handedness='right'}={}){
    const n=root.SpinReferences.indexOf(ref),row=rows[n],fps=n<49?30:30000/1001;
    const q=root.referenceQuestion(ref,false,random,2*row.flight/fps);
    const grip=grips[n];
    q.shot.calibration={...row,n:n+1,fps,grip};
    // A centered impact has zero in-plane lever arm. Its roll can vary
    // independently of the outward collision normal and ball trajectory.
    q.shot.roll=q.params.roll=grip[1];
    q.shot.grip=q.params.grip='shakehand';
    if(handedness==='left'){
      const p=q.params;
      const params={...p,handedness,position:mirror(p.position),yaw:-p.yaw,side:-p.side,
        contactSide:-p.contactSide,roll:-p.roll,turn:-p.turn};
      const shot=P.serve(params),path=P.trajectory(shot);
      Object.assign(shot,{calibration:q.shot.calibration,reference:ref,mirrorSource:q.shot,serveLength:path.length});
      return synchronize({shot,path,params,attempts:q.attempts});
    }
    return synchronize(q);
  }
  let sampler;
  function sample(s,t){
    sampler??=root.SpinRig.create(new T.Scene());
    const matrix=sampler.apply(root.SpinOpponent.motion(s,t)).matrixWorld;
    const center=vec().setFromMatrixPosition(matrix),sign=s.family==='backhand'?1:-1;
    const y=vec().setFromMatrixColumn(matrix,1),z=vec().setFromMatrixColumn(matrix,2).multiplyScalar(sign);
    return {center,x:y.clone().cross(z),y,z};
  }
  function velocity(s,t){
    const h=.000001,a=sample(s,t-h),b=sample(s,t+h),p=sample(s,t);
    const linear=b.center.clone().sub(a.center).multiplyScalar(.5/h);
    const angular=vec();
    for(const k of ['x','y','z'])angular.add(p[k].clone().cross(b[k].sub(a[k])).multiplyScalar(.25/h));
    const arm=p.y.clone().multiplyScalar(s.offset).addScaledVector(p.z,P.D.halfThickness);
    return {linear,angular,arm,normal:p.z,point:p.center.clone().add(arm)};
  }
  function synchronize(q){
    const s=q.shot,v=velocity(s,0);
    s.measured=v;
    s.hit=P.collide({position:s.position,ballVelocity:s.ballVelocity,omega:s.omega,ballArm:s.ballArm,
      normal:v.normal,racketVelocity:v.linear,racketOmega:v.angular,racketArm:v.arm});
    v.error=v.point.distanceTo(s.hit.point);
    q.path=P.trajectory(s);s.serveLength=q.path.length;
    return q;
  }
  function mirror(p){return vec(-p.x,p.y,p.z)}
  function reflect(q){return new T.Quaternion(q.x,-q.y,-q.z,q.w)}
  function leftPose(r){
    const m={...r,left:true};
    for(const k of ['center','pelvis','rs','ls','re','le','rw','lw','grip','head','neck'])m[k]=mirror(r[k]);
    for(const k of ['rotation','rot','handQ','foreQ','upperQ'])m[k]=reflect(r[k]);
    m.legs=r.legs.map(l=>({hip:mirror(l.hip),knee:mirror(l.knee),ankle:mirror(l.ankle)}));
    m.axes={x:mirror(r.axes.x).negate(),y:mirror(r.axes.y),z:mirror(r.axes.z)};
    return m;
  }
  function pose(shot,t){
    const {center,axes}=root.SpinOpponent.motion(shot,t);
    return {center,axes,mark:add(center,add(scale(axes.y,shot.offset),scale(axes.z,P.D.halfThickness)))};
  }
  function guide(shot,t){
    const {swing,fps,n}=shot.calibration, key=shot.reference.key;
    const [x,y,u,v]=swing, f=t*fps, back=shot.family==='backhand';
    const pre=f<0, circle=['绕臂','绕勾'].includes(key);
    const phase=clamp(1+t/shot.toss.duration,0,1);
    const load=smooth((phase-.04)/.52),unwind=smooth((-f-3)/9);
    const recovery=smooth((f-5)/11);
    const wind=circle?Math.sin(2*Math.PI*(phase-.21)):0;
    const high=circle||['高引','高砍','上挥'].includes(key);
    const lift=high?.59:key==='腋下'?.13:key==='高抛'?.20:patterns[style(shot)][3];
    let px=back?.14:n>=27?.06:-.16;
    if(['交叉','假反'].includes(key))px=.24;
    if(key==='假摆'||key==='内摆')px=-.24;
    if(key==='晃拍')px+=.09*Math.sin(phase*5*Math.PI);
    const prep=V(px*load-.20*wind,.09+(lift-.09)*load+.09*wind,-.19-.12*load);
    const strike=pre?V(x/100,y/100,-.15):V(u/100,v/100,.105);
    const target=pre?add(scale(strike,1-unwind),scale(prep,unwind)):
      add(scale(strike,1-recovery),scale(V(back?-.09:.08,.12,-.07),recovery));
    // Fade into the actual tangential and normal velocity on both sides of zero.
    const span=.115/Math.max(1,P.len(shot.racketVelocity));
    const dt=span*Math.tanh(t/span),mix=smooth(Math.abs(f)/4);
    const offset=add(scale(shot.racketVelocity,dt*(1-mix)),scale(target,mix));
    const center=add(shot.center,offset);
    return {center,dt};
  }
  // The palm heel sits below the grip. Local +Z is the red rubber.
  const X=vec(1,0,0),Y=vec(0,1,0),Z=vec(0,0,1),rad=Math.PI/180;
  function gripPose(heel,handle){
    const palm=handle.clone().sub(heel).normalize();
    const local=new T.Quaternion().setFromUnitVectors(Y,palm);
    return {heel,handle,palm,local,bind:local.clone().invert()};
  }
  const poses={
    shakehand:gripPose(vec(-.008,-.205,.025),vec(0,-.117,0))
  };
  // Animation comfort bands followed by safety stops (degrees).
  const limits={flex:[-45,45,-55,55],radial:[-35,20,-40,25],twist:[-80,80,-88,88],
    elbow:[40,150,32,157],shoulder:[0,140,0,158]};
  function limit(v,k){
    const [lo,hi,min,max]=limits[k];
    if(v>hi)return hi+(max-hi)*Math.tanh((v-hi)/(max-hi));
    if(v<lo)return lo-(lo-min)*Math.tanh((lo-v)/(lo-min));
    return v;
  }
  const axisQ=(axis,degrees)=>new T.Quaternion().setFromAxisAngle(axis,degrees*rad);
  // Local Y runs along the radius/ulna. Extract Y-X-Z then allow
  // only the last two axes at the wrist. Positive radial goes toward +X.
  function neutralFrame(upper,arm){
    const x=upper.clone().cross(arm).normalize();
    return quat().setFromRotationMatrix(new T.Matrix4().makeBasis(x,arm,x.clone().cross(arm))).multiply(axisQ(Y,65));
  }
  function solveHand(upper,arm,target,pose){
    const transport=neutralFrame(upper,arm);
    const rel=transport.clone().invert().multiply(target).multiply(pose.local);
    const e=new T.Matrix4().makeRotationFromQuaternion(rel).elements;
    const raw={twist:Math.atan2(e[8],e[10])/rad,flex:Math.asin(clamp(-e[9],-1,1))/rad,
      radial:-Math.atan2(e[1],e[5])/rad};
    const twist=limit(raw.twist,'twist'),flex=limit(raw.flex,'flex'),radial=limit(raw.radial,'radial');
    const foreQ=transport.multiply(axisQ(Y,twist));
    const handQ=foreQ.clone().multiply(axisQ(X,flex)).multiply(axisQ(Z,-radial));
    const rotation=handQ.clone().multiply(pose.bind);
    return {rotation,foreQ,handQ,angles:{twist,flex,radial},raw};
  }
  const anchors=new WeakMap();
  const quat=()=>new T.Quaternion();
  const along=dir=>quat().setFromUnitVectors(vec(0,0,1),dir);
  // Build a fixed separating plane in shoulder space. A shared plane
  // for elbow and wrist also protects the entire segment between them.
  function barrier(rs,re,rw,inv,origin,radii){
    const scale=vec(1/radii.x,1/radii.y,1/radii.z);
    const a=re.clone().sub(rs).applyQuaternion(inv).sub(origin).multiply(scale);
    const b=rw.clone().sub(rs).applyQuaternion(inv).sub(origin).multiply(scale);
    const e=b.sub(a);
    const closest=a.clone().addScaledVector(e,clamp(-a.dot(e)/e.lengthSq(),0,1));
    if(closest.length()<1.025)return null;
    const normal=closest.multiply(scale).normalize();
    const offset=origin.dot(normal)+normal.clone().multiply(radii).length();
    return {normal,offset};
  }
  function anchor(shot,bend){
    if(anchors.has(shot))return anchors.get(shot);
    const {heel,palm,local}=poses[shot.grip];
    const {rs:origin,rot:chest}=trunk(shot,0);
    const localize=chest.clone().invert();
    const inside=(p,rs)=>{
      const a=p.clone().sub(rs).applyQuaternion(localize);
      return Math.hypot((a.x-.195)/.241,(a.y+.141)/.24,a.z/.184)<1.03 ||
        Math.hypot(a.x-.195,a.y-.195,a.z-.082)<.17;
    };
    let best=Infinity,result;
    // Fit the stance and in-plane handle cue together, without changing
    // the collision normal. Prefer the annotated cue if the arm can reach.
    const initial=shot.roll;
    for(const delta of [0,-12,12,-24,24,-36,36,-48,48,-60,60,-72,72,-84,84,-96,96,-108,108,-120,120,-132,132,-144,144,-156,156,-168,168,180]){
    if(best<=.00032*delta**2)break;
    const roll=initial+delta;
    const axes=P.basis(shot.frame,roll);
    const rotation=quat().setFromRotationMatrix(new T.Matrix4().makeBasis(axes.x,axes.y,axes.z));
    if(shot.family!=='backhand')rotation.multiply(new T.Quaternion(0,1,0,0));
    const wrist=heel.clone().applyQuaternion(rotation).add(shot.center);
    for(let dx=-.32;dx<.72;dx+=.04)for(const dz of [0,.055,-.055,.11,-.11]){
    const rs=origin.clone().add(vec(dx,0,dz));
    const reach=rs.distanceTo(wrist);
    if(reach<.29||reach>.536||wrist.z-rs.z<.125)continue;
    const dir=wrist.clone().sub(rs).normalize();
    // Select an elbow on the two-link solution circle that points the forearm
    // toward the grip. Keep a small downward preference to resolve ambiguity.
    for(const swivel of [0,22,-22,45,-45,68,-68,90,-90,115,-115,145,-145,180]){
    const pole=palm.clone().applyQuaternion(rotation).negate();
    pole.addScaledVector(dir,-pole.dot(dir)).normalize();
    pole.y-=.26;pole.x-=.08;
    pole.applyAxisAngle(dir,swivel*rad);
    const re=bend(rs,wrist,pole.clone(),.322,.298);
    if(inside(re,rs)||inside(re.clone().lerp(wrist,.5),rs)||inside(wrist,rs))continue;
    if(re.clone().sub(rs).angleTo(vec(0,-1,0).applyQuaternion(chest))>135*rad)continue;
    const arm=wrist.clone().sub(re).normalize();
    const deflection=arm.angleTo(palm.clone().applyQuaternion(rotation));

    const {raw:{twist,radial}}=solveHand(re.clone().sub(rs).normalize(),arm,rotation,poses.shakehand);
    if(Math.abs(twist)>76)continue;
    if(radial>19||radial< -34||deflection>43*rad)continue;
    const cost=.00008*twist**2+4*deflection**2+140*Math.max(0,deflection-.41)**2+
      dx**2+dz**2*6+.00032*delta**2+4*(reach-.416)**2+60*Math.max(0,re.y-rs.y-.055)**2+600*Math.max(0,re.y-rs.y-.16)**2;
    if(cost<best){
      const barriers=[barrier(rs,re,wrist,localize,vec(.195,-.141,0),vec(.255,.244,.179)),
        barrier(rs,re,wrist,localize,vec(.195,.195,.082),vec(.168,.19,.168))];
      if(barriers.includes(null))continue;
      const localPole=pole.applyQuaternion(along(dir).invert());
      localPole.z=0;localPole.normalize();
      best=cost;
      result={barriers,rotation,arm,localPole,dx,dz,roll,
        ray:dir.clone().applyQuaternion(localize),
        plane:pole.clone().applyQuaternion(along(dir)).applyQuaternion(localize)};
    }
    }}}

    if(!result)throw new RangeError('No reachable grip for '+shot.reference.name);
    anchors.set(shot,result);
    return result;
  }
  // Preferred coil, extension, loading yaw, backswing height and early roll.
  const patterns={
    pendulum:[86,129,-.77,.29,-8],reverse:[80,124,-.91,.32,12],
    hook:[69,122,-.82,.47,16],backhand:[76,137,.18,.26,-6],
    tomahawk:[63,128,-.32,.60,14],fast:[94,149,-.48,.23,-4]
  };
  function style(s){
    if(s.reference.key==='高砍')return 'tomahawk';
    if(s.family==='fastLong')return 'fast';
    return patterns[s.family]?s.family:'pendulum';
  }
  function trunk(shot,t,fit){
    const m=shot.calibration,f=t*m.fps,key=shot.reference.key;
    const back=shot.family==='backhand',side=m.n>=27&&m.n!==57;
    const raised=['绕臂','高引','高砍','抬肘','绕勾','勾擦','假勾','上挥'].includes(key);
    const recover=smooth((f-5)/11),phase=clamp(1+t/shot.toss.duration,0,1);
    const hip=smooth((f+10)/13),shoulder=smooth((f+7)/11),release=smooth((f+4)/6);
    const drop=clamp(curve(m.bend,f)*.01,-.015,.26)*(1-recover);
    const slide=curve(m.shift,f)*.006;
    const yaw=patterns[style(shot)][2]*(1-shoulder)+.13*shoulder+
      (key==='换肩'?.27*Math.sin(phase*2*Math.PI):0);
    const setback=(back?0:clamp(.026+m.bend[4]*.008,.04,.215))-(fit?.dz||0);
    const stance=fit?.dx||0;
    const pelvis=vec((back?.03:-.13)+stance+slide+.04*hip,.81-.48*drop+.014*recover,-2.05+.115*hip-setback);
    const rot=new T.Quaternion().setFromEuler(new T.Euler(.22+drop*1.44-.07*recover,yaw,.06+.34*drop,'YXZ'));
    const torso=(x,y,z)=>vec(x,y,z).applyQuaternion(rot).add(pelvis);
    // Lean toward the tossing hand before release, then transfer into the stroke.
    const toward=vec().copy(shot.toss.releasePosition).sub(torso(.195,.505,0));
    const shift=toward.multiplyScalar(Math.max(0,1-.66/toward.length())*(1-smooth(phase*1.55)));
    pelvis.add(shift);
    const rs=torso(-.195,.505,0),ls=torso(.195,.505,0);
    return {m,f,key,back,side,raised,recover,phase,hip,shoulder,pelvis,rot,torso,rs,ls,setback,stance};
  }
  function separate(rs,re,rw,rot,inv,base){
    const a=re.clone().sub(rs).applyQuaternion(inv);
    const b=rw.clone().sub(rs).applyQuaternion(inv);
    for(let pass=0;pass<5;pass++){
      let changed=false;
      for(const {normal,offset} of base.barriers)for(const p of [a,b]){
        if(p.dot(normal)>=offset-1e-7)continue;
        const angle=p.angleTo(normal)-Math.acos(clamp(offset/p.length(),-1,1));
        const q=quat().setFromAxisAngle(p.clone().cross(normal).normalize(),angle);
        a.applyQuaternion(q);b.applyQuaternion(q);changed=true;
      }
      if(!changed)break;
    }
    re.copy(a).applyQuaternion(rot).add(rs);
    rw.copy(b).applyQuaternion(rot).add(rs);
  }
  function motion(shot,t,bend){
    if(shot.mirrorSource)return leftPose(motion(shot.mirrorSource,t,bend));
    const profile=poses[shot.grip],{heel,handle}=profile;
    const base=anchor(shot,bend);
    const {m,f,key,back,side,raised,recover,phase,hip,shoulder,pelvis,rot,torso,rs,ls,setback,stance}=trunk(shot,t,base);
    const {center,dt}=guide(shot,t),goal=vec().copy(center);
    // Preserve the actual instantaneous velocity at the contact point.
    const normal=vec().copy(shot.frame.n);
    const impactTurn=quat().setFromAxisAngle(normal,shot.turn*dt);
    const rw=heel.clone().applyQuaternion(base.rotation).applyQuaternion(impactTurn).add(center);
    const lw=vec().copy(shot.toss.releasePosition).lerp(torso(.18,.26,.22),smooth(phase*1.35));
    lw.y+=.26*Math.sin(Math.PI*Math.min(1,phase*1.25));
    // Drive the shoulder-wrist span using the elbow angle. The arm loads
    // before the wrist turns, extends through the stroke, then folds back.
    // Fade the radial constraint at impact with zero derivative.

    const [coil,extension,,,pronation]=patterns[style(shot)];
    const aim=curve([99,coil+9,coil,coil+6,108,extension,extension-8,95],f);
    const span=Math.sqrt(.322**2+.298**2-2*.322*.298*Math.cos(aim*Math.PI/180));
    const ray=rw.clone().sub(rs);
    ray.z=Math.max(.15*smooth(Math.abs(f)/3),ray.z);
    const inv=rot.clone().invert();
    const heading=ray.clone().applyQuaternion(inv).normalize();
    const arc=base.ray.angleTo(heading);
    if(arc>.43){
      const gain=.43+.31*Math.tanh((arc-.43)/.31);
      const q=quat().slerp(quat().setFromUnitVectors(base.ray,heading),gain/arc);
      ray.copy(base.ray).applyQuaternion(q).applyQuaternion(rot).multiplyScalar(rw.distanceTo(rs));
    }
    const weight=smooth(Math.abs(f)/4);
    const proposed=clamp(ray.length()*(1-weight)+span*weight,.025,.619);
    const requested=Math.acos(clamp((.322**2+.298**2-proposed**2)/(2*.322*.298),-1,1))/rad;
    const distance=Math.sqrt(.322**2+.298**2-2*.322*.298*Math.cos(limit(requested,'elbow')*rad));
    rw.copy(rs).add(ray.setLength(distance));
    const d=ls.distanceTo(lw);
    if(d>.60){ls.lerp(lw,Math.min(.07,d-.60)/d);if(ls.distanceTo(lw)>.60)lw.sub(ls).setLength(.60).add(ls)}
    const le=bend(ls,lw,vec(.93,-.8,-.13),.31,.295);
    let re,rotation,solved;
    for(let pass=0;pass<6;pass++){
    const localRay=ray.clone().normalize().applyQuaternion(inv);
    const pole=base.plane.clone().applyQuaternion(quat().setFromUnitVectors(base.ray,localRay)).applyQuaternion(rot);
    re=bend(rs,rw,pole,.322,.298);
    // Redirect the whole arm at the shoulder before solving distal joints.
    const downAxis=vec(0,-1,0).applyQuaternion(rot);
    const upperDir=re.clone().sub(rs).normalize();
    const lift=upperDir.angleTo(downAxis)/rad;
    if(lift>limits.shoulder[1]){
      const correction=axisQ(upperDir.cross(downAxis).normalize(),lift-limit(lift,'shoulder'));
      re.sub(rs).applyQuaternion(correction).add(rs);
      rw.sub(rs).applyQuaternion(correction).add(rs);
      ray.copy(rw).sub(rs);
    }
    separate(rs,re,rw,rot,inv,base);
    const arm=rw.clone().sub(re).normalize();
    const swing=quat().setFromUnitVectors(base.arm,arm);
    const [start,impact,end,windup,finish]=m.grip;
    const pre=f<0, ease=smooth(Math.abs(f)/6)*(1-.7*recover);
    // Signed video cues only. Axial rotation belongs to the forearm, not
    // the blade. The two small wrist deviations are local to the palm.
    const roll=clamp((pre?windup:finish)*.44+(pre?pronation:0),-32,32)*ease;
    const twist=quat().setFromAxisAngle(arm,roll*Math.PI/180);
    const deviation=clamp(((pre?start:end)-impact)*.20,-10,10)*ease;
    const coupled=twist.multiply(swing).multiply(base.rotation)
      .multiply(quat().setFromAxisAngle(vec(0,0,1),deviation*Math.PI/180));
    const target=impactTurn.clone().multiply(base.rotation).slerp(coupled,smooth(Math.abs(f)/1.65));
    solved=solveHand(re.clone().sub(rs).normalize(),arm,target,profile);
    rotation=solved.rotation;
    Object.assign(center,rw.clone().sub(heel.clone().applyQuaternion(rotation)));
    const deficit=(.855-center.y)*smooth((center.z+1.57)/.115);
    if(deficit<=.0001||pass===5)break;
    const newY=clamp(ray.y+deficit*1.1,-distance+.001,distance-.001);
    ray.y=0;ray.setLength(Math.sqrt(distance**2-newY**2));ray.y=newY;
    rw.copy(rs).add(ray);
    }
    const upper=re.clone().sub(rs).normalize(),upperQ=quat().setFromUnitVectors(Y,upper);
    const down=vec(0,-1,0).applyQuaternion(rot);
    const elbow=rs.clone().sub(re).angleTo(rw.clone().sub(re))/rad;
    const shoulderAngle=upper.angleTo(down)/rad;
    const angles={...solved.angles,elbow,shoulder:shoulderAngle};
    const warnings=Object.keys(angles).filter(k=>{
      const [lo,hi]=limits[k],v=solved.raw[k]??(k==='elbow'?requested:angles[k]);
      return v<lo||v>hi;
    });
    const grip=handle.clone().applyQuaternion(rotation).add(center);
    const sign=back?1:-1;
    const axes={x:vec(sign,0,0).applyQuaternion(rotation),y:vec(0,1,0).applyQuaternion(rotation),z:vec(0,0,sign).applyQuaternion(rotation)};
    const legs=[-1,1].map(s=>{
      const hipJoint=pelvis.clone().add(vec(.112*s,-.021,s*(side?.064:.025)*(1-hip)));
      const ankle=vec((back?.03:-.11)+stance+s*.292,.093,-2-setback+s*(side?.19:.094));
      return {hip:hipJoint,ankle,knee:bend(hipJoint,ankle,vec(s*.32,0,1),.41,.418)};
    });
    return {ikResidual:goal.distanceTo(center),calibrated:true,style:shot.grip,angles,warnings,foreQ:solved.foreQ,handQ:solved.handQ,upperQ,center,axes,rotation,pelvis,rot,rs,ls,re,le,rw,grip,lw,legs,recover,
      head:torso(0,.70,.082),neck:torso(0,.58,.005),
      relaxed:1-smooth(phase*1.8),template:style(shot),servePhase:phase<.05?'准备':phase<.26?'抛球':f<-5?'引拍':f<-.5?'加速':f<.5?'触球':f<8?'随挥':'还原'};
  }
  root.SpinRecognition={velocity,question,pose,motion,rows,limits,poses};
})(globalThis);


