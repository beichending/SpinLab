import * as T from '../vendor/three.module.js';globalThis.THREE=T;
for(const f of ['mechanics','references','recognition','rig/humanoid','opponent'])await import('../'+f+'.js');
let seed=4013,error=0,count=0,d=0,leg=0,toss=0,peak=0;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let i=0;i<4;i++)for(const ref of SpinReferences)for(const handedness of ['right','left']){
try{
 const {shot:s,path}=SpinRecognition.question(ref,rnd,{handedness});count++;
 if(!path.valid||s.measured.error>1e-6||s.hit.spin!==(handedness==='left'?SpinPhysics.SPINS[ref.spin].replace(/[左右]/g,x=>x==='左'?'右':'左'):SpinPhysics.SPINS[ref.spin]))error++;
 let prev;
 for(let t=-s.toss.duration;t<.5;t+=1/60){
 let m=SpinOpponent.motion(s,t);
 if(prev)peak=Math.max(peak,prev.angleTo(m.rotation));prev=m.rotation;
 for(const {hip,knee,ankle} of m.legs)leg=Math.max(leg,Math.abs(knee.distanceTo(ankle)-.418));
 toss=Math.max(toss,Math.abs(m.le.distanceTo(m.lw)-.295));
 d=Math.max(d,m.ikResidual);
 }
}catch(e){if(error++<5)console.log(ref.name,e.message)}
}
console.log({count,error,peak,leg,toss,d});if(error||leg>1e-6||toss>1e-6||peak>.65)process.exitCode=1;
