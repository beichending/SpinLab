import * as T from '../vendor/three.module.js';import fs from 'node:fs';
globalThis.THREE=T;
for(let f of ['mechanics','references','recognition','rig/humanoid','rig/hand','opponent'])await import('../'+f+'.js');
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})};
await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync(new URL('../scene.js',import.meta.url),'utf8').replace('root.SpinView={create,diagram}','root.SpinView={create,diagram,buildScene}')).toString('base64'));
const scene=new T.Scene(),model=SpinView.buildScene(scene),V=(...p)=>new T.Vector3(...p);
model.receiver.visible=false;model.shadow.visible=false;
const W=192,H=156,C=5,R=12,A=W*C,raw=Buffer.alloc(A*H*R*3,28);
let zbuf;
function render(m,view,c,r,s){
 const off=c*W+r*H*A;
 zbuf=new Float32Array(W*H).fill(10);
 const target=idx===3?V().copy(m.center).lerp(m.rw,.44):V().copy(s.position).add(V(0,.18,0)),cam=new T.PerspectiveCamera(34,W/H,.01,10);
 cam.position.copy(target).add(V(...view).normalize().multiplyScalar(idx===3?.72:2.55));cam.lookAt(target);cam.updateMatrixWorld();
 model.opponent(m,s.position);model.ball.position.copy(t>0?SpinPhysics.sample(path,t):SpinPhysics.serveBallAt(s,t));scene.updateMatrixWorld(true);
 scene.traverseVisible(o=>{
  if(!o.isMesh)return;
  const g=o.geometry,ii=g.index?.array,vertices=g.attributes.position,cl=o.material.color.clone().convertLinearToSRGB();
  const matrix=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(o.matrixWorld);
  const n=new T.Matrix3().getNormalMatrix(o.matrixWorld);
  let pts=[];
  for(let k=0;k<vertices.count;k++){
   let p=V().fromBufferAttribute(vertices,k).applyMatrix4(matrix);
   const normal=V().fromBufferAttribute(g.attributes.normal,k).applyMatrix3(n).normalize();
   p.x=(p.x+1)*W*.5;p.y=(1-p.y)*H*.5;p.l=115+Math.max(0,normal.dot(V(-.45,.7,.5)))*149;pts.push(p)
  }
  for(let i=0;i<(ii?.length||vertices.count);i+=3){
   let a=pts[ii?ii[i]:i],b=pts[ii?ii[i+1]:i+1],d=pts[ii?ii[i+2]:i+2];
   if(a.z>1||b.z>1||d.z>1)continue;
   let det=(b.y-d.y)*(a.x-d.x)+(d.x-b.x)*(a.y-d.y);
   if(Math.abs(det)<1e-6)continue;
   let y0=Math.max(0,Math.ceil(Math.min(a.y,b.y,d.y))),y1=Math.min(H-1,Math.max(a.y,b.y,d.y)),x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,d.x))),x1=Math.min(W-1,Math.max(a.x,b.x,d.x));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    let u=((b.y-d.y)*(x-d.x)+(d.x-b.x)*(y-d.y))/det,v=((d.y-a.y)*(x-d.x)+(a.x-d.x)*(y-d.y))/det,w=1-u-v;
    if(u<0||v<0||w<0)continue;
    let z=u*a.z+v*b.z+w*d.z,j=y*W+x;if(z>zbuf[j])continue;zbuf[j]=z;
    let l=u*a.l+v*b.l+w*d.l,k=3*(off+y*A+x);raw[k]=Math.min(255,l*cl.r);raw[k+1]=Math.min(255,l*cl.g);raw[k+2]=Math.min(255,l*cl.b);
   }
  }
 })
}

import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp');
let t,path;
for(var [idx,view] of [[.17,.18,1],[1,.09,.025],[0,1,.001],[.14,.07,1]].entries()){
 raw.fill(28);
 for(let row=0;row<12;row++){
  const id=[29,36,32,15,57,1][row>>1];
  const q=SpinRecognition.question(SpinReferences[id-1],()=>.5,{handedness:row%2?'left':'right'}),s=q.shot;
  path=q.path;
  for(const [col,time] of [-s.toss.duration,-.235,-.067,0,.135].entries()){
   t=time;render(SpinOpponent.motion(s,t),view,col,row,s);
  }
 }
 await sharp(raw,{raw:{width:A,height:H*R,channels:3}}).jpeg({quality:84}).toFile(process.argv[2]+idx+'.jpg');
}
