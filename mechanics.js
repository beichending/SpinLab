// SI units. +X right, +Y up, +Z toward the receiver. Both renderers and Node use this file.
(function (root) {
  'use strict';
  const V = (x=0,y=0,z=0) => ({x,y,z});
  const add = (a,b) => V(a.x+b.x,a.y+b.y,a.z+b.z);
  const sub = (a,b) => V(a.x-b.x,a.y-b.y,a.z-b.z);
  const scale = (a,k) => V(a.x*k,a.y*k,a.z*k);
  const dot = (a,b) => a.x*b.x+a.y*b.y+a.z*b.z;
  const cross = (a,b) => V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);
  const len = a => Math.hypot(a.x,a.y,a.z);
  const norm = a => len(a)>1e-12 ? scale(a,1/len(a)) : V();
  const clamp = (x,lo,hi) => Math.max(lo,Math.min(x,hi));
  const reject = (v,n) => sub(v,scale(n,dot(v,n)));
  const UP=V(0,1,0), TOWARD=V(0,0,1), RAD=Math.PI/180, TAU=2*Math.PI;
  const D = Object.freeze({radius:.020,mass:.0027,blade:.078,halfThickness:.006,
    width:1.525,length:2.74,surface:.76,net:.1525,g:9.81});
  const R=D.radius, M=D.mass, I=2*M*R*R/3, LEVEL=D.surface+R;
  const RUBBER = Object.freeze({name:'标准反胶',restitution:.80,friction:.75,spinTransfer:.93});
  const TABLE = Object.freeze({restitution:.89,friction:.12,spinTransfer:.72});
  const AIR = Object.freeze({density:1.225,dragCoefficient:.47,area:Math.PI*R*R,
    magnusLift:1.35,spinDecayPerMetre:.045});
  const MAGNUS=.0032;
  const STICK = 1/(1+M*R*R/I); // 0.4 for a thin hollow sphere
  const SPINS = Object.freeze(['上旋','下旋','左侧旋','右侧旋','不转球','左侧上旋','左侧下旋','右侧上旋','右侧下旋']);
  const ZERO_RPS = 1.2;
  const PRESETS=Object.freeze({
    '挡球':{pitch:0,yaw:0,up:0,side:0,force:1.7},
    '搓球':{pitch:18,yaw:0,up:1.2,side:0,force:1.5},
    '攻球':{pitch:-9,yaw:0,up:.7,side:0,force:2},
    '拉球':{pitch:-3,yaw:0,up:3.1,side:0,force:2.15},
    '挑打':{pitch:2,yaw:0,up:1.4,side:.25,force:1.9}
  });
  // Counts refer to public catalogue URL slugs, never to simulated frequencies.
  const SERVE_FAMILIES=Object.freeze([
    {id:'pendulum',name:'正手钟摆',count:238,roll:122,turn:-8,side:'左',spins:['下旋','不转球','上旋'],cue:'右肩后撤，引拍至体侧，屈肘向内摆，拍头由外向内加速。'},
    {id:'reverse',name:'正手逆旋转',count:119,roll:148,turn:9,side:'右',spins:['下旋','不转球'],cue:'引拍与钟摆相近，收前臂、反向甩腕，向外擦过球侧。'},
    {id:'tomahawk',name:'正手下砍',count:115,roll:50,turn:8,side:'右',spins:['下旋'],cue:'屈膝降低重心，抬肘高引拍，拍头绕球侧向下收。'},
    {id:'fastLong',name:'正手奔球',count:77,roll:91,turn:-4,spins:['上旋','不转球'],cue:'重心向前，前臂迎球前送，第一跳接近己方端线。'},
    {id:'backhand',name:'反手发球',count:66,roll:-109,turn:6,side:'右',spins:['上旋','下旋','不转球'],cue:'站位较正，持拍手收至胸腹前，由内向外展开。'},
    {id:'highToss',name:'正手高抛',count:37,roll:118,turn:-7,side:'左',spins:['上旋','下旋','不转球'],cue:'延长抛球时间，等球下落再转腰，靠近髋部触球。'},
    {id:'deceptive',name:'正手转不转',count:31,roll:104,turn:-6,spins:['下旋','不转球'],cue:'相同引拍，比较切向薄摩擦与沿法线厚撞，留意触球后再加速的动作。'},
    {id:'hook',name:'正手勾手',count:16,roll:76,turn:10,side:'右',spins:['上旋','下旋','不转球'],cue:'肘部外展，前臂弯曲，放松手腕，触球时向外、向前勾擦。'},
    {id:'upright',name:'正手立拍',count:0,roll:157,turn:-6,side:'左',spins:['不转球'],cue:'拍头朝下，保持拍面接近竖直，沿球后侧横向擦过。'}
  ]);
  const LENGTHS={veryShort:'极短球',short:'短球',halfLong:'半出台',long:'长球',fastLong:'奔球'};
  const PLACEMENTS={left:'接球方左区',middle:'中路',right:'接球方右区'};
  const familyById=id=>SERVE_FAMILIES.find(f=>f.id===(id?.id||id))||SERVE_FAMILIES[0];
  function familySpins(family,handedness='right'){
    const f=familyById(family);
    if(!f.side)return f.spins;
    const side=handedness==='right'?f.side:(f.side==='左'?'右':'左');
    return [side+'侧旋',side+'侧下旋',side+'侧上旋',...f.spins];
  }
  const GRIPS=Object.freeze([
    {id:'shakehand',name:'横板',roll:122,handle:'横板握拍'},
    {id:'penhold',name:'中式直板',roll:153,handle:'拇指食指夹板，后三指贴背'}
  ]);
  const HANDEDNESS=Object.freeze([{id:'right',name:'右手'},{id:'left',name:'左手'}]);

  const SERVE_ROUTES=SERVE_FAMILIES.flatMap(f=>HANDEDNESS.flatMap(h=>GRIPS.flatMap(g=>
    familySpins(f.id,h.id).map(spin=>({family:f.id,handedness:h.id,grip:g.id,spin,count:f.count,
      lengths:f.id==='fastLong'?['fastLong']:['veryShort','short','halfLong','long'],
      label:g.name+h.name+f.name+' · '+spin})))));
  // Positive topspin moves the top of the ball along the horizontal direction of flight.
  // Negative omega.y moves the surface facing the receiver to the left (incoming +Z).
  function components(w,direction=TOWARD) {
    const flat=V(direction.x,0,direction.z);
    const forward=len(flat)>1e-9 ? norm(flat) : TOWARD;
    const right=cross(UP,forward);
    const top=dot(w,right)/TAU, side=w.y/TAU, roll=dot(w,forward)/TAU;
    const rps=len(w)/TAU, angle=Math.atan2(Math.abs(side),Math.abs(top))/RAD;
    const vertical=top>=0?'上旋':'下旋', lateral=side<0?'左侧':'右侧';
    let spin=angle<22.5 ? vertical : angle>67.5 ? lateral+'旋' : lateral+vertical;
    if (rps<ZERO_RPS) spin='不转球';
    else if (Math.abs(roll)>Math.hypot(top,side)) spin='螺旋为主';
    const clear=rps<.4 || (rps>=5 && Math.abs(roll)<.61*rps &&
      Math.min(Math.abs(angle-22.5), Math.abs(angle-67.5))>8);
    return {top,side,roll,rps,angle,spin,clear};
  }
  const classifySpin=(w,v)=>components(w,v).spin;

  // Infinite-mass moving plane. n points from the bat (or table) into the ball.
  // The two moment arms always refer to the very same point in space.
  function collide({position=V(),normal=TOWARD,ballVelocity=V(),omega=V(),
    racketVelocity=V(),racketOmega=V(),racketArm=V(),
    restitution=RUBBER.restitution,friction=RUBBER.friction}) {
    const n=norm(normal);
    if (!len(n)) throw new RangeError('拍面法向量不能为零');
    const r=scale(n,-R), point=add(position,r);
    const batContact=add(racketVelocity,cross(racketOmega,racketArm));
    const ballContact=add(ballVelocity,cross(omega,r));
    const relative=sub(batContact,ballContact);
    const approach=dot(relative,n), tangent=reject(relative,n), speed=len(tangent);
    const jn=M*(1+clamp(restitution,0,1))*Math.max(0,approach);
    const jt=Math.min(M*STICK*speed,Math.max(0,friction)*jn);
    const frictionImpulse=scale(norm(tangent),jt);
    const impulse=add(scale(n,jn),frictionImpulse);
    const velocity=add(ballVelocity,scale(impulse,1/M));
    const angular=add(omega,scale(cross(r,frictionImpulse),1/I));
    const parts=components(angular,velocity);
    return {position,normal:n,r,point,batContact,ballContact,relative,tangent,
      approach,normalImpulse:jn,tangentImpulse:jt,frictionImpulse,impulse,
      sliding:jn>0 && jt+1e-10<M*STICK*speed,velocity,omega:angular,angular,
      intensity:parts.rps,spin:parts.spin,parts};
  }
  function contactSpin(args={}) {
    return collide({...args,normal:args.normal ?? (args.r ? scale(args.r,-1) : TOWARD)});
  }
  function returnCollision({incomingVelocity=V(0,-.3,4),incomingOmega=V(),normal=V(0,0,-1),...args}={}) {
    return collide({...args,ballVelocity:incomingVelocity,omega:incomingOmega,normal});
  }

  function aerodynamicAcceleration(velocity,omega) {
    const speed=len(velocity),spin=len(omega);
    if(speed<1e-9)return V(0,-D.g,0);
    const drag=scale(velocity,-.5*AIR.density*AIR.dragCoefficient*AIR.area/M*speed);
    const ratio=R*spin/Math.max(speed,.05);
    const lift=clamp(AIR.magnusLift*ratio/(.15+ratio),0,.34);
    const crossVelocity=cross(omega,velocity),crossLength=len(crossVelocity);
    const magnus=crossLength<1e-9?V():scale(norm(crossVelocity),.5*AIR.density*AIR.area/M*lift*speed*speed);
    return add(V(0,-D.g,0),add(drag,magnus));
  }
  function spinDecay(omega,velocity,dt) {
    const distance=len(velocity)*dt;
    return scale(omega,Math.exp(-AIR.spinDecayPerMetre*distance));
  }

  // Construct an orthonormal face. Local -Y is the handle. Spin about the normal
  // turns the whole blade and handle together. The ball touches the front rubber.
  function face(pitch,yaw,sign=1) {
    const p=pitch*RAD, y=yaw*RAD;
    const n=V(Math.cos(p)*Math.sin(y),Math.sin(p),sign*Math.cos(p)*Math.cos(y));
    const right=norm(cross(UP,n)), up=cross(n,right);
    return {n,right,up};
  }
  function basis(frame,roll) {
    const a=roll*RAD, x=add(scale(frame.right,Math.cos(a)),scale(frame.up,Math.sin(a)));
    return {x,y:cross(frame.n,x),z:frame.n};
  }
  function stroke({position,ballVelocity,omega=V(),frame,roll,turn,offset,contactVelocity,contactSide=0,contactVertical=0}) {
    const axes=basis(frame,roll);
    const arm=add(scale(axes.y,offset),scale(frame.n,D.halfThickness));
    const racketOmega=scale(frame.n,turn);
    const racketVelocity=sub(contactVelocity,cross(racketOmega,arm));
    // A racket can brush either side of the finite ball. The face normal still
    // governs the plane impulse while the surface radius governs spin torque.
    const ballArm=norm(add(scale(frame.n,-1),add(scale(frame.right,clamp(contactSide,-.82,.82)),scale(frame.up,clamp(contactVertical,-.55,.55)))));
    const hit=collide({position,ballVelocity,omega,normal:frame.n,racketVelocity,racketOmega,racketArm:arm,ballArm});
    return {position,ballVelocity,omega,frame,roll,turn,offset,contactSide,contactVertical,ballArm,racketVelocity,racketOmega,
      center:sub(hit.point,arm),hit};
  }
  // Stylised preparation, in metres relative to contact. Lateral/vertical
  // offsets, arc, roll in degrees. The blend and its slope vanish at impact.
  const loads={
    迎前:[-.21,.09,0,-22],低切:[-.20,.20,0,-40],横切:[-.26,.22,.04,-28],
    横摆:[-.27,.12,.02,-22],上提:[-.19,.06,-.07,-18],轻送:[-.16,.12,0,-30],
    双摆:[-.18,.16,.15,-48],假反:[.28,.21,.08,-105],反推:[.08,.21,0,40],
    反切:[.08,.28,0,46],反摆:[.15,.16,0,28],反提:[.13,.10,-.06,32],
    交叉:[.20,.32,.06,65],绕臂:[.02,.49,.16,95],高引:[-.12,.57,.06,38],
    抬肘:[.10,.25,.09,55],勾擦:[-.17,.27,0,-35],假勾:[-.24,.34,.06,-32],
    逆摆:[-.09,.23,.04,-54],内摆:[-.28,.24,.07,-29],换肩:[-.15,.18,.07,-32],
    上挥:[-.15,.41,.14,-60],假摆:[-.29,.21,.02,-18],高抛:[-.21,.19,.09,-50],
    腋下:[.06,.16,-.04,-52],绕勾:[-.11,.51,.17,-75],晃拍:[-.19,.22,.03,-48],
    高砍:[-.12,.50,.08,48],倒拍:[-.16,.22,.04,140]
  };
  function pose(shot,time) {
    if(shot.calibration)return root.SpinRecognition.pose(shot,time);
    // Limit backswing and follow-through, but preserve both velocity derivatives at t=0.
    const span=(time<0?.151:.106)/Math.max(len(shot.racketVelocity),1);
    const dt=span*Math.tanh(time/span);
    let roll=shot.roll+dt*shot.turn/RAD;
    let center=add(shot.center,scale(shot.racketVelocity,dt));
    const key=shot.reference?.key;
    if(key && loads[key]){
      const [x,y,arc,twist]=loads[key];
      const u=clamp(1+time/shot.toss.duration,0,1);
      const ease=t=>t*t*(3-2*t);
      const load=ease(Math.min(1,(1-u)*2.65));
      const wave=Math.sin(Math.PI*u),circle=key==='绕臂'||key==='绕勾';
      const sweep=circle?-.23*Math.sin(2*Math.PI*(u-.27)):
        key==='晃拍'?.09*Math.sin(5*Math.PI*u):key==='内摆'||key==='假摆'?.19*wave:0;
      const rise=key==='双摆'?Math.sin(3*Math.PI*u):wave;
      const prep=add(shot.center,V(x+sweep,y*(.32+.68*wave)+arc*rise,-.22-.09*wave));
      center=add(scale(center,1-load),scale(prep,load));
      roll+=load*(twist*wave+(circle?55*Math.sin(2*Math.PI*u):0));
      const finish=ease(clamp(time/.21,0,1));
      const out=shot.family==='backhand'||shot.family==='hook'||shot.family==='reverse';
      const fast=shot.reference.length==='fastLong'||shot.reference.length==='long';
      center=add(center,V((out?-.11:.11)*finish,(key==='双摆'?-.09:.045)*finish,(fast?.09:.018)*finish));
    }
    const axes=basis(shot.frame,roll);
    return {center,axes,mark:add(center,add(scale(axes.y,shot.offset),scale(axes.z,D.halfThickness)))};
  }
  const tossDuration=style=>typeof style==='number'?style:style==='high'?.77:style==='medium'?.46:.38;
  const falling=style=>V(0,-D.g*tossDuration(style)/2,0);
  const serveOrigin=(hand,back=false)=>V((hand==='left'?1:-1)*(back?-.24:.365),1.01,-1.50);
  function serve({pitch=0,yaw=0,up=0,side=0,drive=2.3,roll,turn,offset=0,contactSide=0,contactVertical=0,
    tossHeight=null,tossSide=0,tossForward=0,
    family='pendulum',handedness='right',grip='shakehand',toss=family==='highToss'?'high':'low',
    position=serveOrigin(handedness,family==='backhand'),ballVelocity=falling(toss)}={}) {
    const frame=face(pitch,yaw),f=familyById(family),sign=handedness==='right'?1:-1;
    const relative=add(scale(frame.n,drive),add(scale(frame.up,up),scale(frame.right,side)));
    const duration=tossDuration(toss);
    let releasePosition=at(position,ballVelocity,-duration),releaseVelocity=add(ballVelocity,V(0,D.g*duration,0)),contactBallVelocity=ballVelocity;
    if(tossHeight!==null){
      const releaseOffset=V(tossSide,-.06,tossForward),rise=Math.max(.16,tossHeight+.06);
      releasePosition=add(position,releaseOffset);
      releaseVelocity=V(tossSide/duration,Math.sqrt(2*D.g*rise),tossForward/duration);
      contactBallVelocity=add(releaseVelocity,V(0,-D.g*duration,0));
    }
    const shot=stroke({position,ballVelocity:contactBallVelocity,frame,roll:roll??f.roll*sign,turn:turn??f.turn*sign,
      contactSide,contactVertical,
      offset:clamp(offset,-45,45)/1000,contactVelocity:add(contactBallVelocity,relative)});
    shot.toss={style:toss,duration,releaseTime:-duration,
      releasePosition,releaseVelocity,height:tossHeight,
      side:tossSide,forward:tossForward,legalHeight:releaseVelocity.y**2/(2*D.g)>=.16};
    Object.assign(shot,{family,handedness,grip,serveFamily:f,contactHeight:position.y});
    return shot;
  }

  // Solve the face about the desired velocity change. This gives a true point
  // on the sphere and a matching plane, even when changing serve direction.
  function design(target,random=()=>.5,options={}) {
    const range=(lo,hi)=>lo+(hi-lo)*random(),handedness=options.handedness||'right',grip=options.grip||'shakehand';
    const sign=handedness==='right'?1:-1;
    const top=target.includes('上旋')?1:target.includes('下旋')?-1:0;
    const side=target.startsWith('左')?1:target.startsWith('右')?-1:0;
    const family=options.family?.id||options.family||(side*sign===-1?'hook':side&&!top?'upright':'pendulum');
    const f=familyById(family),toss=options.toss||(family==='highToss'?'high':family==='hook'?'medium':'low');
    const position=serveOrigin(handedness,family==='backhand');
    position.y=options.height??1.01;
    const desired=V(options.vx??0,options.vy??-1.05,options.vz??4.1);
    const delta=sub(desired,falling(toss)),axis=norm(delta),right=norm(cross(UP,axis)),vertical=cross(axis,right);
    const brush=norm(add(scale(right,side),scale(vertical,top)));
    const strength=options.strength??(target==='不转球'?0:range(3.75,4.55));
    const a=clamp(strength*STICK/len(delta),0,.76);
    const n=add(scale(axis,Math.sqrt(1-a*a)),scale(brush,-a));
    const pitch=Math.asin(n.y)/RAD,yaw=Math.atan2(n.x,n.z)/RAD,frame=face(pitch,yaw);
    const contactSide=target==='左侧旋'?-.62:target==='右侧旋'?.62:target.startsWith('左')?-.24:target.startsWith('右')?.24:0;
    return {pitch,yaw,up:dot(delta,frame.up)/STICK,side:dot(delta,frame.right)/STICK,
      drive:dot(delta,n)/(1+RUBBER.restitution),roll:sign*(f.roll+(grip==='penhold'?29:0)+range(-4,4)),
      offset:0,turn:sign*f.turn*range(.87,1.1)*(grip==='penhold'?1.14:1),
      contactSide,contactVertical:top*-.08,tossHeight:typeof toss==='number'?null:options.tossHeight??(toss==='high'?.35:toss==='medium'?.25:.18),
      tossSide:options.tossSide??0,tossForward:options.tossForward??0,position,toss,family,handedness,grip};
  }

  // The ball drops without spin before the serve.
  function at(p,v,t) {
    return add(add(p,scale(v,t)),V(0,-.5*D.g*t*t,0));
  }
  function leg(position,velocity,omega=V(),maxDuration=2.4) {
    // Midpoint integration keeps drag, Magnus lift and spin decay stable at mobile frame rates.
    const dt=.002;
    let p=V(position.x,position.y,position.z),v=V(velocity.x,velocity.y,velocity.z),w=V(omega.x,omega.y,omega.z);
    let elapsed=0,net=null,netTime=Infinity,blocked=false,landed=false,reason='timeout';
    const points=[{t:0,position:p,velocity:v,omega:w}];
    while(elapsed<maxDuration-1e-12){
      const step=Math.min(dt,maxDuration-elapsed);
      const a0=aerodynamicAcceleration(v,w);
      const midV=add(v,scale(a0,step/2));
      const midW=spinDecay(w,v,step/2);
      const aMid=aerodynamicAcceleration(midV,midW);
      const nextVelocity=add(v,scale(aMid,step));
      const nextOmega=spinDecay(w,midV,step);
      const next=add(p,scale(add(v,nextVelocity),step*.5));
      const nextTime=elapsed+step;
      const floorFraction=next.y<=LEVEL && next.y<p.y ? clamp((p.y-LEVEL)/(p.y-next.y),0,1) : Infinity;
      const netFraction=!net && p.z*next.z<=0 && Math.abs(next.z-p.z)>1e-10 ?
        clamp(-p.z/(next.z-p.z),0,1) : Infinity;
      if(netFraction<=1 && netFraction<=floorFraction){
        net=add(p,scale(sub(next,p),netFraction));net.z=0;
        netTime=elapsed+step*netFraction;
        const crossingVelocity=add(v,scale(sub(nextVelocity,v),netFraction));
        const crossingOmega=scale(add(w,nextOmega),.5);
        const clearance=net.y-R-D.surface-D.net;
        blocked=clearance<=0 && Math.abs(net.x)<=D.width/2+D.net+R;
        points.push({t:netTime,position:net,velocity:crossingVelocity,omega:crossingOmega});
        if(blocked){reason='net';break;}
      }
      if(floorFraction<=1){
        const impact=add(p,scale(sub(next,p),floorFraction));impact.y=LEVEL;
        const impactVelocity=add(v,scale(sub(nextVelocity,v),floorFraction));
        const impactOmega=scale(add(w,nextOmega),.5);
        landed=true;reason='table';
        points.push({t:elapsed+step*floorFraction,position:impact,velocity:impactVelocity,omega:impactOmega});
        break;
      }
      p=next;v=nextVelocity;w=nextOmega;elapsed=nextTime;
      points.push({t:elapsed,position:p,velocity:v,omega:w});
    }
    const last=points.at(-1),end=last.position,finalVelocity=last.velocity,finalOmega=last.omega;
    const duration=last.t;
    const clearance=net?net.y-R-D.surface-D.net:null;
    const onTable=landed && Math.abs(end.x)<=D.width/2 && Math.abs(end.z)<=D.length/2;
    return {position,velocity,omega,duration,end,finalVelocity,finalOmega,net,netTime,clearance,blocked,onTable,landed,reason,points};
  }
  function bounce(segment,smooth=false) {
    const hit=collide({position:segment.end,ballVelocity:segment.finalVelocity,omega:segment.finalOmega||segment.omega,
      normal:UP,restitution:TABLE.restitution,friction:smooth?0:TABLE.friction});
    const tangentialSpin=scale(cross(scale(UP,-R),hit.frictionImpulse),1/I);
    return {...hit,omega:add(scale(hit.omega,TABLE.spinTransfer),scale(tangentialSpin,1-TABLE.spinTransfer)),
      velocity:hit.velocity,spinTransfer:TABLE.spinTransfer};
  }
  const placementAt=x=>x<-.175?'left':x>.175?'right':'middle';
  function classifyServeLength(path) {
    const [,first,second]=path.bounces,point=second?.position||path.projectedSecond;
    const distance=point?.z??Infinity;
    const fast=first?.position.z>.82 && path.legs[0].velocity.z>=6.65;
    const key=fast?'fastLong':distance>=1.24&&distance<=1.50?'halfLong':
      !second?'long':distance<1.025?'veryShort':'short';
    return {key,label:LENGTHS[key],secondBounce:second?.position||null,
      projectedSecond:path.projectedSecond,distance,firstBounce:first||null};
  }
  function trajectory(shot,{smooth=false,receive=false,maxBounces=4}={}) {
    const legs=[],bounces=[];
    let segment=leg(shot.position,shot.hit.velocity,shot.hit.omega),elapsed=0;
    for(;;){
      legs.push(segment);elapsed+=segment.duration;
      if(!segment.onTable||bounces.length>=maxBounces)break;
      bounces.push({position:segment.end,velocity:segment.finalVelocity,omega:segment.finalOmega,
        time:elapsed,side:segment.end.z<0?'server':'receiver'});
      const b=bounce(segment,smooth);
      segment=leg(segment.end,b.velocity,b.omega);
    }
    const valid=bounces[0]?.side==='server' && bounces[1]?.side==='receiver' &&
      !!legs[1].net && !legs[1].blocked;
    const projectedSecond=valid&&legs[2]?.landed&&!legs[2].onTable?legs[2].end:null;
    const result={valid,legs,bounces,projectedSecond,duration:elapsed,
      placement:valid?placementAt(bounces[1].position.x):null,incoming:null};
    result.length=classifyServeLength(result);
    if(receive&&valid&&legs[2]){
      const arc=legs[2],peak=arc.points.find(p=>p.velocity.y<=0)?.t??arc.duration*.5;
      const timingStates={};
      // Keep the observation window above the table. The final falling state is
      // deliberately early enough to represent a playable receive, instead of
      // waiting until a short serve has already dropped into its second bounce.
      const fallingTime=Math.min(peak+.07,Math.max(.105,arc.duration*.78),.19);
      for(const [key,t] of Object.entries({rising:Math.min(peak*.42,.10),peak:Math.min(peak,.16),falling:fallingTime})){
        const state=stateAt(arc,t);
        timingStates[key]={...state,t,parts:components(state.omega,state.velocity)};
      }
      result.incoming={...timingStates.falling,timingStates};
      result.legs=[legs[0],legs[1],leg(arc.position,arc.velocity,arc.omega,timingStates.falling.t)];
      result.bounces=bounces.slice(0,2);
      result.duration=bounces[1].time+timingStates.falling.t;
    }
    return result;
  }
  function sampleLeg(seg,t) {
    if(t<=0)return V(seg.position.x,seg.position.y,seg.position.z);
    if(t>=seg.duration)return V(seg.end.x,seg.end.y,seg.end.z);
    const points=seg.points;
    if(!points||points.length<2)return at(seg.position,seg.velocity,t);
    let lo=0,hi=points.length-1;
    while(lo+1<hi){const mid=(lo+hi)>>1;if(points[mid].t<t)lo=mid;else hi=mid}
    const a=points[lo],b=points[hi],span=b.t-a.t;
    if(span<=1e-12)return V(a.position.x,a.position.y,a.position.z);
    const u=clamp((t-a.t)/span,0,1),u2=u*u,u3=u2*u;
    const h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=-2*u3+3*u2,h11=u3-u2;
    return V(
      h00*a.position.x+h10*span*a.velocity.x+h01*b.position.x+h11*span*b.velocity.x,
      h00*a.position.y+h10*span*a.velocity.y+h01*b.position.y+h11*span*b.velocity.y,
      h00*a.position.z+h10*span*a.velocity.z+h01*b.position.z+h11*span*b.velocity.z
    );
  }
  function stateAt(seg,t) {
    const time=clamp(t,0,seg.duration),points=seg.points||[];
    if(points.length<2)return {position:sampleLeg(seg,time),velocity:seg.finalVelocity||seg.velocity,omega:seg.finalOmega||seg.omega};
    let hi=points.findIndex(p=>p.t>=time);if(hi<=0)hi=1;if(hi<0)hi=points.length-1;
    const a=points[hi-1],b=points[hi],u=clamp((time-a.t)/Math.max(b.t-a.t,1e-9),0,1);
    const aw=a.omega||seg.omega,bw=b.omega||seg.omega;
    return {position:sampleLeg(seg,time),velocity:add(a.velocity,scale(sub(b.velocity,a.velocity),u)),
      omega:add(aw,scale(sub(bw,aw),u))};
  }
  function sample(path,t) {
    for (const seg of path.legs) {
      if (t<=seg.duration) return sampleLeg(seg,Math.max(0,t));
      t-=seg.duration;
    }
    return path.legs.at(-1).end;
  }
  function serveBallAt(shot,time) {
    if(!shot.toss || time>=0)return at(shot.position,shot.ballVelocity,time);
    const toss=shot.toss;
    if(time<=toss.releaseTime)return toss.releasePosition;
    const dt=time-toss.releaseTime;
    return at(toss.releasePosition,toss.releaseVelocity,dt);
  }
  // Inverse search varies launch conditions, never the integrated path.
  function question(target,random=Math.random,receive=false,options={}) {
    if(!SPINS.includes(target))throw new RangeError('未知旋转');
    const pick=items=>items[Math.floor(random()*items.length)];
    const handedness=options.handedness||'right',grip=options.grip||'shakehand';
    const family=familyById(options.family||pick(SERVE_FAMILIES.filter(f=>
      f.id!=='backhand'&&f.id!=='fastLong'&&familySpins(f,handedness).includes(target))));
    const key=options.length||(family.id==='fastLong'?'fastLong':pick(['veryShort','short','halfLong','long']));
    const lane=options.placement||pick(['left','middle','right']);
    const goal={left:-.294,middle:0,right:.294}[lane];
    const topspin=target.includes('上旋'),back=target.includes('下旋'),flat=target==='不转球';
    const pureBack=target==='下旋',pureTop=target==='上旋';
    // Nominal forward/down speeds and desired second receiver crossing (metres).
    const profiles={
      veryShort:[topspin?3.46:3.58,topspin?-.13:-2.68,.96,topspin?1.082:1.04],
      short:[pureBack?3.82:topspin?4.72:4.15,topspin?-2.05:-2.05,topspin?1.14:1.11,topspin?1.058:1.01],
      halfLong:[back?4.55:4.9,-1.45,1.365,1.01],
      long:[back?5.4:6.05,-1.38,1.85,1.01],
      fastLong:[pureBack?6.85:7.95,-2.14,2.52,.953]
    };
    const [baseZ,baseY,depth,height]=profiles[key];
    let vx=0,vz=baseZ,vy=baseY,h=height,strength;
    for(let i=0;i<48;i++){
      if(i%6===0){
        const jitter=()=>i===0?random()-.5:Math.sin(i*1.13)*.5;
        h=height+jitter()*.022;vy=baseY+jitter()*.25;vz=baseZ+jitter()*.18;
        if(flat)vy-=.21;
        if(pureTop&&key==='fastLong')vy+=.36;
        strength=flat?0:4.2+jitter()*.75;
        const origin=serveOrigin(handedness,family.id==='backhand');
        vx=(goal-origin.x)*vz/(1.5+(key==='fastLong'?1.1:key==='long'?.835:.36));
      }
      const params=design(target,random,{...options,family:family.id,handedness,grip,vx,vy,vz,height:h,strength});
      const shot=serve({...params,contactSide:params.contactSide});
      if(shot.hit.spin!==target||!shot.hit.parts.clear){vy-=.25;continue}
      const path=trajectory(shot,{receive});
      if(!path.valid){
        const arc=path.legs[1];
        if(arc?.blocked){vy-=.31;vz+=.09}
        else if(arc?.end.z>1.37){vz-=.19;vy+=.13}
        else {vz+=.18;vy-=.08}
        continue;
      }
      const first=path.bounces[1].position;
      if(path.length.key===key&&path.placement===lane&&Math.abs(first.x-goal)<.10){
        shot.serveLength=path.length;
        return {params,shot,path,attempts:i+1};
      }
      vx+=(goal-first.x)*vz/(1.5+first.z);
      vz+=clamp((depth-path.length.distance)*2.1,-.55,.55);
      if(key==='fastLong')vz=Math.max(6.7,vz);
    }
    // Only an unconstrained spin-only draw can substitute a solvable lane and depth.
    if(!receive&&!Object.keys(options).length)return question(target,()=>.5,false,{length:'long',placement:'middle'});
    throw new Error('未找到合适的训练球 '+[family.id,target,key,lane].join('/'));
  }

  function returnStroke(incoming,{pitch=0,yaw=0,up=0,side=0,force=1,offset=0,turn=1.6,timing='falling'}={}) {
    const state=incoming.timingStates?.[timing]||incoming;
    const frame=face(pitch,yaw,-1);
    // World swing is independent of the racket normal. Off-centre contact adds wrist velocity.
    const arm=add(scale(basis(frame,-112).y,offset/1000),scale(frame.n,D.halfThickness));
    // A neutral receive still tracks the incoming lane instead of swinging
    // from a fixed centre point. Explicit side input overrides this aid.
    const laneCorrection=Math.abs(side)<1e-9?clamp(-state.position.x*1.35,-.8,.8):0;
    const contactVelocity=add(V(side+laneCorrection,up,-force),cross(scale(frame.n,turn),arm));
    const result=stroke({position:state.position,ballVelocity:state.velocity,omega:state.omega,
      frame,roll:-112,turn,offset:offset/1000,contactVelocity});
    result.contactTiming=timing;return result;
  }
  function flightResult(velocity,{origin=V(0,.96,1.12),omega=V()}={}) {
    const segment=leg(origin,velocity,omega);
    const {end,blocked,onTable,clearance}=segment;
    const crossed=!!segment.net && !blocked && velocity.z<0;
    const success=crossed && onTable && end.z<0;
    const quality=success ? clamp(Math.round(100-60*Math.abs(clearance-.055)-
      23*Math.abs(end.z+.91)-13*Math.abs(end.x)),1,100) : 0;
    const outcome=success ? '成功上台' : blocked ? '下网' : velocity.z>=0 ? '未过网' :
      Math.abs(end.x)>D.width/2 ? (end.x<0?'偏左出界':'偏右出界') :
      !crossed ? '未过网' : '出界';
    return {outcome,success,quality,crossed,netClear:crossed,clearance,landing:blocked?null:end,
      path:{legs:[segment],duration:segment.duration}};
  }
  function receiveBall(incoming,settings) {
    let shot=returnStroke(incoming,settings),flight=flightResult(shot.hit.velocity,{origin:shot.position,omega:shot.hit.omega});
    // The default chop is a learnable baseline. If a generated feed arrives
    // unusually wide or deep, make the same technique track the lane and add
    // the smallest upward brush that still clears the net. Every candidate is
    // evaluated by the same collision and flight solver.
    if(settings===PRESETS['搓球']&&!flight.success){
      for(const yaw of [settings.yaw-20,settings.yaw-10,settings.yaw,settings.yaw+10,settings.yaw+20]){
        for(const side of [settings.side,settings.side-.35,settings.side+.35]){
          for(const up of [settings.up,settings.up+.7,settings.up+1.4]){
            const candidate=returnStroke(incoming,{...settings,yaw,side,up});
            const candidateFlight=flightResult(candidate.hit.velocity,{origin:candidate.position,omega:candidate.hit.omega});
            if(candidateFlight.success){shot=candidate;flight=candidateFlight;break}
          }
          if(flight.success)break;
        }
        if(flight.success)break;
      }
    }
    const flat=returnStroke({...incoming.timingStates?.[settings.timing]||incoming,timingStates:null,omega:V()},settings);
    const effect=sub(shot.hit.velocity,flat.hit.velocity);
    return {shot,effect,...flight};
  }
  root.SpinPhysics=Object.freeze({V,add,sub,scale,dot,cross,len,norm,clamp,D,I,RUBBER,TABLE,SPINS,
    ZERO_RPS,MAGNUS,AIR,PRESETS,LENGTHS,PLACEMENTS,familySpins,SERVE_FAMILIES,SERVE_ROUTES,GRIPS,HANDEDNESS,components,classifySpin,collide,contactSpin,returnCollision,face,basis,pose,serve,
    aerodynamicAcceleration,spinDecay,design,at,leg,bounce,trajectory,sampleLeg,stateAt,sample,serveBallAt,question,returnStroke,flightResult,receiveBall});
})(globalThis);

