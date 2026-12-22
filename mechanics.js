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
  const RUBBER = Object.freeze({restitution:.80,friction:.75});
  const TABLE = Object.freeze({restitution:.89,friction:.12});
  // a_M = k (ω × v). This is an intentionally lightweight, visible training curve.
  const MAGNUS=.0032;
  const STICK = 1/(1+M*R*R/I); // 0.4 for a thin hollow sphere
  const SPINS = Object.freeze(['上旋','下旋','左侧旋','右侧旋','不转球','左侧上旋','左侧下旋','右侧上旋','右侧下旋']);
  const ZERO_RPS = 1.2;
  const PRESETS=Object.freeze({
    '挡球':{pitch:0,yaw:0,up:0,side:0,force:1.7},
    '搓球':{pitch:15,yaw:0,up:-1,side:0,force:2},
    '攻球':{pitch:-9,yaw:0,up:.7,side:0,force:2},
    '拉球':{pitch:-3,yaw:0,up:3.1,side:0,force:2.15},
    '挑打':{pitch:2,yaw:0,up:1.4,side:.25,force:1.9}
  });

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
    const clear=rps<.4 || (rps>=5 && Math.abs(roll)<.25*rps &&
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
  function stroke({position,ballVelocity,omega=V(),frame,roll,turn,offset,contactVelocity}) {
    const axes=basis(frame,roll);
    const arm=add(scale(axes.y,offset),scale(frame.n,D.halfThickness));
    const racketOmega=scale(frame.n,turn);
    const racketVelocity=sub(contactVelocity,cross(racketOmega,arm));
    const hit=collide({position,ballVelocity,omega,normal:frame.n,racketVelocity,racketOmega,racketArm:arm});
    return {position,ballVelocity,omega,frame,roll,turn,offset,racketVelocity,racketOmega,
      center:sub(hit.point,arm),hit};
  }
  function pose(shot,time) {
    // Limit backswing and follow-through, but preserve both velocity derivatives at t=0.
    const span=(time<0?.151:.106)/Math.max(len(shot.racketVelocity),1);
    const dt=span*Math.tanh(time/span);
    const axes=basis(shot.frame,shot.roll+dt*shot.turn/RAD);
    const center=add(shot.center,scale(shot.racketVelocity,dt));
    return {center,axes,mark:add(center,add(scale(axes.y,shot.offset),scale(axes.z,D.halfThickness)))};
  }
  const serveOrigin=()=>V(.035,1.055,-1.465);
  const falling=()=>V(0,-.85,0);
  function serve({pitch=0,yaw=0,up=0,side=0,drive=2.3,roll=-69,turn=2,offset=18,
    position=serveOrigin(),ballVelocity=falling()}={}) {
    const frame=face(pitch,yaw);
    const relative=add(scale(frame.n,drive),add(scale(frame.up,up),scale(frame.right,side)));
    return stroke({position,ballVelocity,frame,roll,turn,offset:clamp(offset,-45,45)/1000,
      contactVelocity:add(ballVelocity,relative)});
  }

  // Inverse design of a training stroke. Fix the exit velocity independent of the
  // requested axis, then resolve that velocity change along and across the face.
  // The forward solve (not the design label) has the last word on the answer.
  function design(target,random=()=>.5) {
    const range=(lo,hi)=>lo+(hi-lo)*random();
    const up=target.includes('上旋')?1:target.includes('下旋')?-1:0;
    const side=target.startsWith('左')?1:target.startsWith('右')?-1:0;
    const desired=V(range(-.18,.18),range(-1.12,-.92),range(3.95,4.18));
    const delta=sub(desired,falling());
    const pureSide=target==='左侧旋'||target==='右侧旋';
    const strength=target==='不转球'?range(0,.035):pureSide?range(5.25,6.15):range(3.2,4.65);
    const dir=norm(V(side+range(-.085,.085),up+range(-.085,.085),0));
    const n=norm(sub(delta,scale(dir,STICK*strength)));
    const pitch=Math.asin(n.y)/RAD, yaw=Math.atan2(n.x,n.z)/RAD;
    const f=face(pitch,yaw);
    return {pitch,yaw,up:dot(delta,f.up)/STICK,side:dot(delta,f.right)/STICK,
      drive:dot(delta,n)/(1+RUBBER.restitution),roll:range(-75,-63),
      offset:0,turn:range(-3.8,3.8)};
  }

  // The ball drops without spin before the serve.
  function at(p,v,t) {
    return add(add(p,scale(v,t)),V(0,-.5*D.g*t*t,0));
  }
  function leg(position,velocity,omega=V(),maxDuration=2.4) {
    // Integrate gravity and the Magnus term. Resolve both the net-plane crossing
    // and the first table impact from the same sampled arc used by the renderer.
    const dt=.002;let p=V(position.x,position.y,position.z),v=V(velocity.x,velocity.y,velocity.z);
    let elapsed=0,net=null,netTime=Infinity,blocked=false,landed=false;
    const points=[{t:0,position:p,velocity:v}];
    const acceleration=q=>add(V(0,-D.g,0),scale(cross(omega,q),MAGNUS));
    while(elapsed<maxDuration){
      const step=Math.min(dt,maxDuration-elapsed);
      const mid=add(v,scale(acceleration(v),step/2));
      const nextVelocity=add(v,scale(acceleration(mid),step));
      const next=add(p,scale(add(v,nextVelocity),step*.5));
      const nextTime=elapsed+step;
      // Resolve the earliest event, including a net and table crossing in one step.
      const floorFraction=next.y<=LEVEL && next.y<p.y ? Math.max(0,(p.y-LEVEL)/(p.y-next.y)) : Infinity;
      const netFraction=!net && p.z*next.z<=0 && Math.abs(next.z-p.z)>1e-10 ?
        -p.z/(next.z-p.z) : Infinity;
      if(netFraction<=1 && netFraction<=floorFraction){
        net=add(p,scale(sub(next,p),netFraction));
        net.z=0;
        netTime=elapsed+step*netFraction;
        const crossingVelocity=add(v,scale(sub(nextVelocity,v),netFraction));
        const clearance=net.y-R-D.surface-D.net;
        blocked=clearance<=0 && Math.abs(net.x)<=D.width/2+D.net+R;
        if(netFraction>0)points.push({t:netTime,position:net,velocity:crossingVelocity});
        if(blocked)break;
        if(blocked)break;
      }
      if(floorFraction<=1){
        const impact=add(p,scale(sub(next,p),floorFraction));
        impact.y=LEVEL;
        landed=true;
        points.push({t:elapsed+step*floorFraction,position:impact,velocity:add(v,scale(sub(nextVelocity,v),floorFraction))});
        break;
      }
      p=next;v=nextVelocity;elapsed=nextTime;
      if(elapsed>points.at(-1).t)points.push({t:elapsed,position:p,velocity:v});
    }
    const {t:duration,position:end,velocity:finalVelocity}=points.at(-1);
    const clearance=net?net.y-R-D.surface-D.net:null;
    const onTable=landed && Math.abs(end.x)<=D.width/2 && Math.abs(end.z)<=D.length/2;
    return {position,velocity,omega,duration,end,finalVelocity,net,netTime,clearance,blocked,onTable,points};
  }
  function bounce(segment,smooth=false) {
    return collide({position:segment.end,ballVelocity:segment.finalVelocity,omega:segment.omega,
      normal:UP,...TABLE,friction:smooth?0:TABLE.friction});
  }
  function trajectory(shot,{smooth=false,receive=false}={}) {
    const first=leg(shot.position,shot.hit.velocity,shot.hit.omega);
    const legs=[first];
    if (first.onTable && first.end.z<0 && first.velocity.z>0) {
      const b=bounce(first,smooth);
      legs.push(leg(first.end,b.velocity,b.omega));
    }
    const last=legs.at(-1);
    const valid=legs.length===2 && last.onTable && last.end.z>0 && last.clearance>0;
    let incoming=null;
    if (valid && receive) {
      const b=bounce(last);
      const dt=Math.min(.115,b.velocity.y*.65/D.g);
      const receiverLeg=leg(b.position,b.velocity,b.omega,dt);
      incoming={position:receiverLeg.end,velocity:receiverLeg.finalVelocity,omega:b.omega};
      incoming.parts=components(incoming.omega,incoming.velocity);
      legs.push(receiverLeg);
    }
    return {valid,legs,incoming,duration:legs.reduce((s,l)=>s+l.duration,0)};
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
  function sample(path,t) {
    for (const seg of path.legs) {
      if (t<=seg.duration) return sampleLeg(seg,Math.max(0,t));
      t-=seg.duration;
    }
    return path.legs.at(-1).end;
  }
  function question(target,random=Math.random,receive=false) {
    if (!SPINS.includes(target)) throw new RangeError('未知旋转');
    for (let i=0;i<80;i++) {
      const params=design(target,i===79?()=>.5:random);
      const shot=serve(params);
      if (shot.hit.spin!==target || !shot.hit.parts.clear) continue;
      const path=trajectory(shot,{receive});
      if (path.valid && (!receive || path.incoming.parts.spin!=='螺旋为主')) return {params,shot,path};
    }
    throw new Error('未找到合适的训练球');
  }

  function returnStroke(incoming,{pitch=0,yaw=0,up=0,side=0,force=1,offset=0,turn=1.6}={}) {
    const frame=face(pitch,yaw,-1);
    // World swing is independent of the racket normal. Off-centre contact adds wrist velocity.
    const arm=add(scale(basis(frame,-112).y,offset/1000),scale(frame.n,D.halfThickness));
    const contactVelocity=add(V(side,up,-force),cross(scale(frame.n,turn),arm));
    return stroke({position:incoming.position,ballVelocity:incoming.velocity,omega:incoming.omega,
      frame,roll:-112,turn,offset:offset/1000,contactVelocity});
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
    const shot=returnStroke(incoming,settings);
    const flat=returnStroke({...incoming,omega:V()},settings);
    const effect=sub(shot.hit.velocity,flat.hit.velocity);
    return {shot,effect,...flightResult(shot.hit.velocity,{origin:shot.position,omega:shot.hit.omega})};
  }
  root.SpinPhysics=Object.freeze({V,add,sub,scale,dot,cross,len,norm,clamp,D,I,RUBBER,TABLE,SPINS,
    ZERO_RPS,MAGNUS,PRESETS,components,classifySpin,collide,contactSpin,returnCollision,face,basis,pose,serve,
    design,at,leg,bounce,trajectory,sampleLeg,sample,question,returnStroke,flightResult,receiveBall});
})(globalThis);
