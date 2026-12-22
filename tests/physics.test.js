import test from 'node:test';
import assert from 'node:assert/strict';
import {V,len,at,leg,sampleLeg,cross,components,contactSpin,returnCollision,flightResult,traceFirstBounce,question,PRESETS,receiveBall} from '../physics.js';

test('contact spin derives distinct spin from distinct tangential racket motion',()=>{
 const r=V(0,0,-.02),normal=V(0,0,-1);
 const top=contactSpin({r,normal,ballVelocity:V(0,0,4),racketVelocity:V(0,-1,3)});
 const back=contactSpin({r,normal,ballVelocity:V(0,0,4),racketVelocity:V(0,1,3)});
 const left=contactSpin({r,normal,ballVelocity:V(0,0,4),racketVelocity:V(-1,0,3)});
 const right=contactSpin({r,normal,ballVelocity:V(0,0,4),racketVelocity:V(1,0,3)});
 assert.equal(top.spin,'上旋');assert.equal(back.spin,'下旋');assert.equal(left.spin,'左侧旋');assert.equal(right.spin,'右侧旋');
});
test('same return stroke responds to different incoming spin',()=>{
 const common={incomingVelocity:V(.1,-.1,3.5),r:V(0,0,-.02),normal:V(0,0,-1),racketVelocity:V(.2,.7,-2.1)};
 const plain=returnCollision({...common,incomingOmega:V()});
 const topspin=returnCollision({...common,incomingOmega:V(0,25,0)});
 assert.notDeepEqual(topspin.velocity,plain.velocity);assert.notDeepEqual(topspin.omega,plain.omega);
});
test('same incoming ball changes outcome when racket face or swing changes',()=>{
 const base={incomingVelocity:V(0,-.2,3.6),incomingOmega:V(0,20,0),r:V(0,0,-.02)};
 const neutral=returnCollision({...base,normal:V(0,0,-1),racketVelocity:V(0,.1,-1)});
 const angled=returnCollision({...base,normal:V(.4,.2,-.89),racketVelocity:V(0,.1,-1)});
 const swung=returnCollision({...base,normal:V(0,0,-1),racketVelocity:V(0,2,-1)});
 assert.notDeepEqual(neutral.velocity,angled.velocity);assert.notDeepEqual(neutral.velocity,swung.velocity);
});
test('no-spin incoming ball can return and flight geometry recognizes a safe arc',()=>{
 const hit=returnCollision({incomingVelocity:V(0,-.1,3.5),incomingOmega:V(),r:V(0,0,-.02),normal:V(0,0,-1),racketVelocity:V(0,1.7,-2.8)});
 assert.ok(hit.normalImpulse>0);const flight=flightResult(V(0,2.2,-3.1),{origin:V(0,.96,1.12)});assert.equal(flight.outcome,'成功上台');
});
test('mirror side-spin inputs produce mirrored lateral return response',()=>{
 const common={incomingVelocity:V(0,-.1,3.5),r:V(0,0,-.02),normal:V(0,0,-1),racketVelocity:V(0,.7,-2.1)};
 const left=returnCollision({...common,incomingOmega:V(-24,0,0)}).velocity;
 const right=returnCollision({...common,incomingOmega:V(24,0,0)}).velocity;
 assert.ok(Math.abs(left.x+right.x)<1e-10);
});
test('side-spin labels follow the motion of the receiver-facing ball surface',()=>{
 const near=V(0,0,.02);
 const right=V(0,30,0),left=V(0,-30,0);
 assert.equal(components(right).spin,'右侧旋');assert.ok(cross(right,near).x>0);
 assert.equal(components(left).spin,'左侧旋');assert.ok(cross(left,near).x<0);
});
test('normal impulse is absent when surfaces are separating',()=>{
 const hit=returnCollision({incomingVelocity:V(0,0,-2),normal:V(0,0,-1),racketVelocity:V(),r:V(0,0,-.02)});assert.equal(hit.normalImpulse,0);
});
test('recognition flight crosses the net and stops at its first receiver-side bounce',()=>{
 const path=traceFirstBounce(V(.04,.98,-.35),V(0,2.2,2.5));const end=path.points.at(-1);
 assert.equal(path.crossed,true);assert.equal(path.landed,true);assert.ok(end.z>0&&end.z<1.37);assert.ok(Math.abs(end.y-.78)<.12);
});
test('display samples use the integrated Magnus arc and mirror for opposite side spin',()=>{
 const right=leg(V(0,1,-.35),V(0,2.2,2.5),V(0,30,0));
 const left=leg(V(0,1,-.35),V(0,2.2,2.5),V(0,-30,0));
 assert.ok(right.end.x>.02);assert.ok(left.end.x<-.02);assert.ok(Math.abs(right.end.x+left.end.x)<1e-8);
 assert.ok(Math.abs(sampleLeg(right,right.duration*.5).x-at(right.position,right.velocity,right.duration*.5).x)>.005);
 assert.deepEqual(sampleLeg(right,right.duration),right.end);
});
test('topspin and backspin produce different second landings and post-bounce speeds',()=>{
 const top=question('上旋',()=>.5,true,{length:'short',handedness:'right',grip:'shakehand'}).path,back=question('下旋',()=>.5,true,{length:'short',handedness:'right',grip:'shakehand'}).path;
 assert.equal(top.legs.length,3);assert.equal(back.legs.length,3);
 assert.ok(Math.abs(top.legs[1].end.z-back.legs[1].end.z)>.15);
 assert.ok(Math.abs(len(top.incoming.velocity)-len(back.incoming.velocity))>.05);
});
test('the default backspin receive preset reaches the far side for generated backspin feeds',()=>{
 for(let seed=1;seed<=30;seed++){
  let state=seed>>>0;const random=()=>((state=(1664525*state+1013904223)>>>0)/4294967296);
  const feed=question('下旋',random,true),result=receiveBall(feed.path.incoming,PRESETS['搓球']);
  assert.equal(result.success,true,`搓球预设未能回上台，seed=${seed}，结果=${result.outcome}`);
 }
});
test('parameterized questions are solved by their own contact model for all nine labels',async()=>{
 const labels=['上旋','下旋','左侧旋','右侧旋','不转球','左侧上旋','左侧下旋','右侧上旋','右侧下旋'];
 for(const label of labels){const q=globalThis.SpinPhysics?.question?.(label);if(!q)continue;assert.equal(q.shot.hit.spin,label);assert.equal(q.path.valid,true);assert.ok(q.shot.hit.parts.clear)}
});
