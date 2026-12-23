// Perspective and projected marks share the 3D basis used by the contact solver.
(function(root){
  'use strict';
  const {V,add,sub,scale,len,dot,norm,cross,clamp,D,at,sample,sampleLeg,pose,ZERO_RPS}=root.SpinPhysics;
  const T=root.THREE, vec=p=>new T.Vector3(p.x,p.y,p.z);
  const teal='#35f6cc', gold='#ffbd53', white='#fbfbfc', lilac='#b2a2ff';
  const rad=Math.PI/180;
  function line(c,points,color,width=1,dash=[]) {
    c.beginPath(); c.setLineDash(dash);
    for (const p of points) c.lineTo(p.x,p.y);
    c.lineWidth=width; c.strokeStyle=color; c.stroke(); c.setLineDash([]);
  }
  function disk(c,p,r,color) {
    c.beginPath(); c.arc(p.x,p.y,r,0,2*Math.PI); c.fillStyle=color; c.fill();
  }
  function fill(c,points,color) {
    c.beginPath(); for (const p of points) c.lineTo(p.x,p.y);
    c.closePath(); c.fillStyle=color; c.fill();
  }
  function arrow(c,from,to,color,width=2,head=9) {
    const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy);
    if(d<3) return;
    const h=Math.min(head,d*.45),x=h*dx/d,y=h*dy/d;
    line(c,[from,{x:to.x-x*.72,y:to.y-y*.72}],color,width);
    fill(c,[to,{x:to.x-x-y*.48,y:to.y-y+x*.48},{x:to.x-x+y*.48,y:to.y-y-x*.48}],color);
  }
  function surface(c,p,r,glow=false) {
    const g=c.createRadialGradient(p.x-r*.35,p.y-r*.45,r*.05,p.x,p.y,r);
    g.addColorStop(0,glow?'#5289a1':'#ffffff');
    g.addColorStop(.68,glow?'#234459':'#ebf2f6');
    g.addColorStop(1,glow?'#122635':'#9fb2be');
    disk(c,p,r,g);
  }
  function size(canvas,w,h) {
    const d=Math.min(devicePixelRatio||1,2);
    const W=Math.round(w*d),H=Math.round(h*d);
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
    const c=canvas.getContext('2d');
    c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
    c.lineJoin='round';c.lineCap='round';
    return c;
  }

  // Orthographic cutaway. The equator is perpendicular to omega. Its derivative
  // at every point is parallel to omega cross r, including under view changes.
  function diagram(canvas,hit,view) {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h) return;
    const c=size(canvas,w,h),R=Math.min(w,h)*.29;
    const toward=norm([V(0,0,1),V(1,.14,.05),V(0,1,.001),V(.68,.45,1),V(0,0,1),V(0,0,1),V(1,0,0),V(0,0,-1)][view]);
    const right=norm(cross(V(0,1,0),toward)),up=cross(toward,right);
    const proj=v=>({x:w/2+R*dot(v,right),y:h/2-R*dot(v,up)});
    const center=proj(V());
    surface(c,center,R,true);
    c.strokeStyle='#86aebd';c.lineWidth=1;c.stroke();
    const loop=(a,b,k,alpha,bold)=>{
      const point=t=>scale(add(scale(a,Math.cos(t)),scale(b,Math.sin(t))),k);
      for(let i=0;i<96;i++){
        const t=i*Math.PI/48,p=point(t), back=dot(toward,p)<-1e-5;
        if(back && i%3===1) continue;
        line(c,[proj(p),proj(point(t+Math.PI/48))],back?alpha+'51':alpha,bold);
      }
      return point;
    };
    loop(V(1),V(0,0,1),1,'#89b6c7',.7);
    loop(V(0,1),V(0,0,1),1,'#89b6c7',.7);
    if(hit.parts.rps>=ZERO_RPS) {
      const axis=norm(hit.omega);
      let a=norm(sub(toward,scale(axis,dot(axis,toward))));
      if(!len(a)) a=right;
      const b=cross(axis,a);
      const ring=loop(a,b,1.16,gold,2.4);
      for (const t of [-.53,.65]) arrow(c,proj(ring(t-.34)),proj(ring(t)),gold,1.8,9);
      const ax=proj(scale(axis,1.55));
      if(Math.hypot(ax.x-center.x,ax.y-center.y)<10){
        disk(c,center,7,gold);disk(c,center,5,'#182a3a');
        if(dot(axis,toward)>0) disk(c,center,2.5,gold);
        else {for(const s of [-1,1])line(c,[{x:center.x-4,y:center.y+s*4},{x:center.x+4,y:center.y-s*4}],gold,1.7)}
      } else {
        line(c,[proj(scale(axis,-1.5)),center],gold,1.4,[4,4]);
        arrow(c,center,ax,gold,2,9);
      }
    }
    const r=scale(hit.r,1/D.radius),p=proj(r);
    line(c,[center,p],'#e0f5ff',1,[2,3]);
    if(len(hit.tangent)>.05 && hit.tangentImpulse>0){
      arrow(c,p,proj(add(r,scale(norm(hit.tangent),.92))),teal,2.7,9);
    }
    disk(c,p,4.4,'#06111a');disk(c,p,3,white);
  }

  function buildScene(scene) {
    const mat=(color,roughness=.64)=>new T.MeshStandardMaterial({color,roughness});
    const mesh=(parent,geo,material,x=0,y=0,z=0)=>{
      const m=new T.Mesh(geo,material);m.position.set(x,y,z);parent.add(m);return m;
    };
    const box=(parent,w,h,d,color,x,y,z)=>mesh(parent,new T.BoxGeometry(w,h,d),mat(color),x,y,z);
    scene.add(new T.HemisphereLight(0xf3faff,0x9aacb9,1.52));
    const key=new T.DirectionalLight(0xfff7e9,2.15);
    key.position.set(-2,4,2);scene.add(key);
    const rim=new T.DirectionalLight(0x90caff,1.5);
    rim.position.set(2,3,-3);scene.add(rim);
    const {surface:H,width:W,length:L,net:N}=D;
    box(scene,W,.04,L,0x12475c,0,H-.02,0);
    box(scene,W,.045,L,0x0d2633,0,H-.062,0);
    box(scene,W,.004,L,0x31bfa7,0,H-.044,0);
    for(const sign of [-1,1]){
      box(scene,.02,.0004,L,0xd5e8ed,sign*(W/2-.01),H,0);
      box(scene,W,.00035,.02,0xd5e8ed,0,H,sign*(L/2-.01));
      box(scene,.018,N+.07,.02,0x283b4b,sign*(W/2+N),H+N/2-.035,0);
      for(const x of [-.61,.61]) box(scene,.045,.68,.055,0x132531,x,.34,sign*1.08);
    }
    box(scene,.003,.00032,L,0xcfe2df,0,H,0);
    const strings=[],half=W/2+N;
    for(let i=0;i<=12;i++)strings.push(-half,H+i*N/12,0,half,H+i*N/12,0);
    for(let i=0;i<=140;i++)strings.push(-half+i*half/70,H,0,-half+i*half/70,H+N,0);
    const net=new T.BufferGeometry();
    net.setAttribute('position',new T.Float32BufferAttribute(strings,3));
    scene.add(new T.LineSegments(net,new T.LineBasicMaterial({color:0x09232e,transparent:true,opacity:.65})));
    box(scene,half*2,.011,.005,0xe0eeef,0,H+N-.0055,0);
    const ball=mesh(scene,new T.SphereGeometry(D.radius,56,40),mat(0xfffaf1,.45));
    const paddle=new T.Group();scene.add(paddle);
    function layer(radius,thickness,z,color) {
      const m=mesh(paddle,new T.CylinderGeometry(radius,radius,thickness,96),mat(color,.74),0,0,z);
      m.rotation.x=Math.PI/2;
    }
    layer(D.blade,.006,0,0xe7b57a);
    layer(D.blade,.003,.0045,0xd81b30);
    layer(D.blade,.003,-.0045,0x22262c);
    // The handle and blade share a long axis. Roll is a wrist rotation of the whole bat.
    const grip=mesh(paddle,new T.CylinderGeometry(.013,.017,.107,8),mat(0xa36c3b),0,-.121,0);
    grip.scale.z=.8;
    for(const z of [-1,1]) {
      box(paddle,.009,.101,.002,0x152b3c,0,-.122,z*.0115);
      box(paddle,.002,.101,.0021,0x49baa6,0,-.122,z*.0127);
    }
    box(paddle,.031,.005,.024,0x233541,0,-.174,0);
    const shade=document.createElement('canvas');shade.width=shade.height=96;
    const c=shade.getContext('2d'), grad=c.createRadialGradient(48,48,1,48,48,47);
    grad.addColorStop(0,'#000b');grad.addColorStop(1,'#0000');c.fillStyle=grad;c.fillRect(0,0,96,96);
    const shadow=mesh(scene,new T.PlaneGeometry(.09,.09),new T.MeshBasicMaterial({
      map:new T.CanvasTexture(shade),depthWrite:false,transparent:true}));
    shadow.rotation.x=-Math.PI/2;
    const receiver=paddle.clone();scene.add(receiver);
    const opponent=root.SpinOpponent.build(scene,paddle);
    return {receiver,ball,shadow,opponent};
  }

  // Select a single rear or side inspection angle for the entire contact window.
  // Keep all meshes visible. Penalize lines of sight through the trunk and arms.
  const viewpoints=new WeakMap();
  function inspectDirection(shot,view){
    if(view===5)return vec(V(0,0,1));
    if(!viewpoints.has(shot))viewpoints.set(shot,{});
    const saved=viewpoints.get(shot);
    if(saved[view])return saved[view];
    const poses=[-1,0,1].map(i=>root.SpinOpponent.motion(shot,i/shot.calibration.fps));
    const mix=(a,b,k)=>vec(a).lerp(b,k);
    const samples=poses.map(m=>({
      points:[m.center,m.grip,m.rw],
      obstacles:[[m.head,.145],[m.re,.061],[m.le,.061],[m.lw,.06],
        [mix(m.rs,m.re,.55),.093],[mix(m.re,m.rw,.55),.055],
        [mix(m.ls,m.le,.55),.085],[mix(m.lw,m.le,.5),.074],
        ...[.25,.5,.73,.92].map(k=>[mix(m.pelvis,m.neck,k),.201])]
    }));
    let best=Infinity;
    for(const side of [-1,1])for(const angle of [0,.32,.64,.94,1.18])for(const height of [.05,.46,.92,1.36]){
      const dir=vec(view===7?V(side*Math.sin(angle),height,-Math.cos(angle)):V(side,height,angle*.4)).normalize();
      let score=angle*angle+height*height*.7;
      for(const {points,obstacles} of samples)for(const p of points)for(const [c,r] of obstacles){
        const delta=vec(c).sub(p);
        const along=clamp(delta.dot(dir),0,.85);
        const distance=delta.addScaledVector(dir,-along).length();
        score+=1500*Math.max(0,r+.04-distance)**2;
      }
      if(score<best){best=score;saved[view]=dir}
    }
    return saved[view];
  }
  function create(container) {
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.008,24);
    let gl,models;
    const overlay=document.createElement('canvas');
    try {
      const canvas=document.createElement('canvas');
      const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
      if(context) {
        gl=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
        gl.setPixelRatio(Math.min(devicePixelRatio||1,2));
        models=buildScene(scene);container.append(canvas);
        canvas.addEventListener('webglcontextlost',()=>{gl=null;canvas.remove();container.dataset.renderer='canvas';draw()});
      }
    } catch(e){ gl=null;console.warn('使用投影画面',e.message) }
    container.dataset.renderer=gl?'webgl':'canvas';
    container.append(overlay);
    let w=0,h=0,frame,orbit=null,drag=null;
    const project=p=>{
      const q=vec(p).project(camera);
      return {x:(q.x+1)*w/2,y:(1-q.y)*h/2,z:q.z};
    };
    function setCamera(shot,view,time) {
      const receive=shot.frame.n.z<0;
      if(view>=5){
        const m=root.SpinOpponent.motion(shot,time);
        const target=vec(m.center).lerp(m.rw,.46);
        const dir=orbit||inspectDirection(shot,view);
        camera.position.copy(target).addScaledVector(vec(dir).normalize(),.71*Math.max(1,1/camera.aspect));
        camera.lookAt(target);camera.updateMatrixWorld();return;
      }
      const ease=clamp((time-.032)/.19,0,1);
      const wide=view===3 ? 1 : ease*ease*(3-2*ease);
      const lead=!receive && view===0 && !orbit ? clamp((-time-.018)/.063,0,1):0;
      const medium=lead*lead*(3-2*lead);
      const rise=shot.calibration?Math.max(0,shot.toss.releaseVelocity.y**2/(2*D.g)-.49)*medium:0;
      const target=vec(shot.position).add(new T.Vector3(receive?.03:-.04,.012+.126*medium+.46*rise,0));
      const dir=orbit || [receive?V(1,.5,-.6):V(.17,.18,1),V(1,.09,.025),V(0,1,.001),V(0,.3,1),V(0,0,1)][view];
      const close=vec(dir).normalize().multiplyScalar((2.25+.45*medium+1.7*rise)*Math.max(1,1.12/camera.aspect));
      const center=new T.Vector3(0,.85,view===1||view===2?-.32:0);
      const far=new T.Vector3(view===1?4.2:view===2?0:.77,view===2?6.85:2.28,view===1?.15:view===2?-.319:3.65);
      far.sub(center).multiplyScalar(Math.max(1,(view===1?1.58:1.06)/camera.aspect)).add(center);
      camera.position.copy(close.add(target)).lerp(far,wide);
      camera.lookAt(target.lerp(center,wide));camera.updateMatrixWorld();
    }
    function fallback(c,pose,ball,s) {
      const map=ps=>ps.map(project);
      const px=(p,r)=>h*r/(2*Math.tan(camera.fov*rad/2)*Math.max(.05,-vec(p).applyMatrix4(camera.matrixWorldInverse).z));
      const limb=(points,r,color)=>{
        const coords=map(points);
        if(coords.every(p=>p.z<1))line(c,coords,color,px(points[0],2*r));
      };
      const skin='#deb17e',jersey=s.calibrated?'#e5bd87':'#218987';
      for(const {hip,knee,ankle} of s.legs)limb([hip,knee,ankle],.064,s.calibrated?'#bb8557':'#243b51');
      limb([s.pelvis,s.neck],.145,jersey);
      limb([s.rs,s.ls],.079,jersey);
      limb([s.head,s.neck],.06,skin);
      if(project(s.head).z<1){
        disk(c,project(s.head),px(s.head,.11),skin);
        if(!s.calibrated)disk(c,project(add(s.head,V(0,.073,-.02))),px(s.head,.081),'#192331');
      }
      limb([s.ls,s.le],.054,jersey);limb([s.le,s.lw],.04,skin);
      limb([s.rs,s.re],.054,jersey);limb([s.re,s.rw,s.grip],.038,skin);
      if(s.calibrated){
        for(const j of [s.rs,s.ls,s.re,s.le,s.lw]){
          disk(c,project(j),px(j,.044),'#71432a');disk(c,project(j),px(j,.015),'#f1cd99');
        }
      }
      const {width:W,length:L,surface:Y,net:N}=D;
      const table=map([V(-W/2,Y,-L/2),V(W/2,Y,-L/2),V(W/2,Y,L/2),V(-W/2,Y,L/2)]);
      if(table.every(p=>p.z<1)) {
        fill(c,table,'#15566a');line(c,[...table,table[0]],'#cae4ea',2);
        line(c,map([V(0,Y,-L/2),V(0,Y,L/2)]),'#bed5db',1);
        const edge=W/2+N;
        fill(c,map([V(-edge,Y,0),V(edge,Y,0),V(edge,Y+N,0),V(-edge,Y+N,0)]),'#08151fc9');
        for(let i=0;i<=9;i++)line(c,map([V(-edge,Y+N*i/9,0),V(edge,Y+N*i/9,0)]),'#bed5db55',.5);
        line(c,map([V(-edge,Y+N,0),V(edge,Y+N,0)]),'#e0f0f4',2);
      }
      const local=(x,y,z=0)=>project(add(pose.center,add(scale(pose.axes.x,x),add(scale(pose.axes.y,y),scale(pose.axes.z,z)))));
      const diskAt=z=>Array.from({length:72},(_,i)=>local(D.blade*Math.cos(i*Math.PI/36),D.blade*Math.sin(i*Math.PI/36),z));
      const front=dot(sub(camera.position,pose.center),pose.axes.z)>0;
      const drawBall=()=>{
        const p=project(ball),radius=h*D.radius/(2*Math.tan(camera.fov*rad/2)*(-vec(ball).applyMatrix4(camera.matrixWorldInverse).z));
        surface(c,p,Math.max(1,radius));
      };
      const behind=dot(sub(camera.position,pose.center),sub(ball,pose.center))<0;
      if(behind) drawBall();
      fill(c,diskAt(front?-.006:.006),'#cf9f61');
      fill(c,diskAt(front?.006:-.006),front?'#dc2538':'#232c32');
      fill(c,[local(-.012,-.066),local(.012,-.066),local(.016,-.176),local(-.016,-.176)],'#cd935a');
      line(c,[local(0,-.07),local(0,-.173)],'#162b3f',4);
      if(s.calibrated){
        limb([s.re,s.rw],.032,'#dba774');
        disk(c,project(s.re),px(s.re,.041),'#97613b');
        limb([s.rw,s.grip],.027,'#dba774');
        disk(c,project(s.rw),px(s.rw,.031),'#9d6740');
      }
      if(s.calibrated||pose.axes.z.z>0)disk(c,project(s.grip),px(s.grip,.035),skin);
      if(!behind) drawBall();
    }
    
    let debugRig,lastStrip;
    function draw() {
      if(!frame) return;
      const {shot,path,time,view,guides,prepare,servePath,debug,strip,vectors=[true,true,true]}=frame;
      if(strip&&container.clientWidth&&container.clientHeight&&(lastStrip?.shot!==shot||lastStrip.view!==view||lastStrip.width!==container.clientWidth)){
        const ctx=strip.getContext('2d'),saved=frame,previous=orbit;
        orbit=null;
        for(let i=-1;i<=1;i++){
          frame={...saved,strip:null,debug:false,guides:false,time:i/shot.calibration.fps,view:view<5?5:view};
          draw();
          ctx.fillStyle='#142333';ctx.fillRect((i+1)*300,0,300,200);
          const src=gl?.domElement||overlay,ratio=Math.min(300/src.width,200/src.height);
          ctx.drawImage(src,300*(i+1.5)-ratio*src.width/2,100-ratio*src.height/2,src.width*ratio,src.height*ratio);
        }
        frame=saved;orbit=previous;lastStrip={shot,view,width:container.clientWidth};
      }
      if(w!==container.clientWidth||h!==container.clientHeight){
        w=container.clientWidth;h=container.clientHeight;
        if(!w||!h)return;
        camera.aspect=w/h;camera.updateProjectionMatrix();gl?.setSize(w,h,false);
      }
      if(!w||!h)return;
      const c=size(overlay,w,h), server=root.SpinOpponent.motion(shot,time);
      const receive=shot.frame.n.z<0;
      const bat=receive?pose(shot,time):{center:server.center,axes:{
        x:vec(V(1)).applyQuaternion(server.rotation),y:vec(V(0,1)).applyQuaternion(server.rotation),
        z:vec(V(0,0,1)).applyQuaternion(server.rotation)}};
      const ball=time>=0?sample(path,time):servePath?sample(servePath,servePath.duration+time):at(shot.position,shot.ballVelocity,time);
      setCamera(shot,view,time);
      if(gl) {
        const {receiver,shadow}=models;
        models.opponent(server,ball);receiver.visible=receive;
        if(receive){
          const {x,y,z}=bat.axes;
          receiver.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(vec(x),vec(y),vec(z)));
          receiver.position.copy(bat.center);
        }
        models.ball.position.copy(ball);
        shadow.visible=Math.abs(ball.z)<D.length/2 && Math.abs(ball.x)<D.width/2;
        shadow.position.set(ball.x,D.surface+.0006,ball.z);
        shadow.material.opacity=clamp(1.1-(ball.y-D.surface)*2.6,.2,1);
        gl.render(scene,camera);
      } else fallback(c,bat,ball,server);
      if(debug&&server.calibrated){
        const triad=(p,q,r)=>{
          for(const [dir,color] of [[V(1),'#fa7070'],[V(0,1),'#67efb0'],[V(0,0,1),'#69aafa']]){
            arrow(c,project(p),project(add(p,vec(dir).applyQuaternion(q).multiplyScalar(r))),color,1.6,5);
          }
        };
        triad(server.rs,server.upperQ,.11);triad(server.re,server.foreQ,.11);triad(server.rw,server.handQ,.09);
        const inspector=debugRig??=root.SpinRig.create(new T.Scene());
        inspector.apply(server);
        inspector.base.traverse(b=>{
          if(!b.parent?.isBone)return;
          line(c,[b,b.parent].map(n=>project(n.getWorldPosition(new T.Vector3()))),'#74ebef',1.2);
        });
        const ray=server.rw.clone().sub(server.rs).normalize(),pole=server.re.clone().sub(server.rs);
        pole.addScaledVector(ray,-pole.dot(ray)).normalize();
        arrow(c,project(server.re),project(server.re.clone().addScaledVector(pole,.14)),'#ffacde',2,6);
        for(const p of [[-.034,-.046,.016],[.006,-.061,-.017],[.007,-.102,-.024],[.007,-.124,-.024],[.007,-.146,-.024]]){
          disk(c,project(new T.Vector3(...p).applyMatrix4(inspector.bat.matrixWorld)),2,'#fff');
        }
        const v=root.SpinRecognition.velocity(shot,time);
        const residual=inspector.bat.getWorldPosition(new T.Vector3()).distanceTo(server.center);
        if(guides&&vectors[0])arrow(c,project(server.center),project(add(server.center,scale(server.axes.z,.18))),gold,2.5,8);
        const names={shoulder:'肩抬举',elbow:'肘夹角',twist:'前臂旋转',flex:'腕屈伸',radial:'桡偏＋ / 尺偏−'};
        const values=Object.keys(names).map(k=>names[k]+' '+server.angles[k].toFixed(1)+'°').join('　');
        const hard=Object.keys(names).filter(k=>{const range=root.SpinRecognition.limits[k];return server.angles[k]<range[2]-.001||server.angles[k]>range[3]+.001});
        const warning=hard.length?'超限 · '+hard.map(k=>names[k]).join('、'):server.warnings.length?'软限位 · '+server.warnings.map(k=>names[k]).join('、'):'范围内';
        document.querySelector('#anglesPanel').innerHTML='<b>'+server.servePhase+'</b>　'+values+'<br>局部轴 X 红 / Y 绿 / Z 蓝　粉色为肘方向 · 白点为指腹参考　<em>'+warning+'</em><br>IK 目标差 '+(server.ikResidual*1000).toFixed(1)+' mm · 骨架残差 '+(residual*1000).toFixed(4)+' mm · 碰撞偏差 '+(shot.measured.error*1000).toFixed(4)+' mm · '+v.linear.length().toFixed(2)+' m/s · '+v.angular.length().toFixed(2)+' rad/s';
      }
      if(time>.002) {
        let elapsed=0;
        for(const seg of path.legs){
          const stop=Math.min(seg.duration,time-elapsed);
          if(stop<0)break;
          const dots=Array.from({length:42},(_,i)=>project(sampleLeg(seg,stop*i/41)));
          line(c,dots,'#041d2ba6',4);
          line(c,dots,'#57f4d3',2,[6,4]);
          elapsed+=seg.duration;
          if(elapsed<=time+1e-7 && seg.onTable)disk(c,project(seg.end),3,teal);
        }
      }
      if(Math.abs(time)<.017 && (guides||prepare)){
        const hit=shot.hit, base=project(hit.point);
        const tip=(v,l)=>project(add(hit.point,scale(norm(v),l)));
        c.shadowColor='#06111c';c.shadowBlur=3;
        if(vectors[0])arrow(c,base,tip(hit.normal,.082),lilac,2.2);
        arrow(c,base,tip(hit.batContact,.117),white,2.4);
        if(guides && hit.parts.rps>=ZERO_RPS){
          const axis=norm(hit.omega),a=project(add(hit.position,scale(axis,-.108)));
          const b=project(add(hit.position,scale(axis,.108)));
          if(vectors[2])line(c,[a,project(hit.position)],gold,2,[4,3]);
          if(vectors[2])arrow(c,project(hit.position),b,gold,2.6,11);
          if(vectors[1]&&len(hit.tangent)>.05 && hit.tangentImpulse>0)arrow(c,base,tip(hit.tangent,.101),teal,3.2,12);
        }
        disk(c,base,5,'#0f1f2b');disk(c,base,3.2,white);c.shadowBlur=0;
      }
    }
    overlay.onpointerdown=e=>{
      if(!frame || frame.view===3)return;
      overlay.setPointerCapture(e.pointerId);
      const v=vec(sub(camera.position,frame.shot.position)).normalize();
      drag={x:e.clientX,y:e.clientY,yaw:Math.atan2(v.x,v.z),pitch:Math.asin(v.y)};
    };
    overlay.onpointermove=e=>{
      if(!drag)return;
      const a=drag.yaw-(e.clientX-drag.x)*.009,b=clamp(drag.pitch+(e.clientY-drag.y)*.009,-.8,1.56);
      orbit=V(Math.cos(b)*Math.sin(a),Math.sin(b),Math.cos(b)*Math.cos(a));
      container.dispatchEvent(new Event('orbit'));draw();
    };
    overlay.onlostpointercapture=()=>{drag=null};
    new ResizeObserver(draw).observe(container);
    return {draw(f){frame=f;draw()},reset(){orbit=null;drag=null}};
  }
  root.SpinView={create,diagram};
})(globalThis);
