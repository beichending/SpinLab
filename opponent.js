// Right-handed shakehand server. Metres, Y up, player facing +Z.
// The racket is the end effector. Every pose can be reconstructed when scrubbing.
(function(root){
  'use strict';
  const T=root.THREE, {clamp,pose,len}=root.SpinPhysics;
  const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const up=v(0,1,0);
  function smooth(t){
    t=clamp(t,0,1);
    return t*t*(3-2*t);
  }
  // Intersect the two limb spheres and choose the bend direction in their plane.
  function bend(a,b,pole,upper,lower){
    const d=a.distanceTo(b),dir=b.clone().sub(a).normalize();
    const along=clamp((upper*upper-lower*lower+d*d)/(2*d),0,upper);
    const outward=pole.addScaledVector(dir,-pole.dot(dir)).normalize();
    return a.clone().addScaledVector(dir,along).addScaledVector(outward,Math.sqrt(upper*upper-along*along));
  }
  const ready=new T.Quaternion().setFromEuler(new T.Euler(.15,-.18,-.95));
  function motion(shot,time){
    const receive=shot.frame.n.z<0;
    const recover=receive?1:smooth((time-.085)/.38);
    const swing=smooth((time+.09)/.174);
    const brush=shot.racketVelocity.x/Math.max(1,len(shot.racketVelocity));
    const load=(1-recover)*(1-swing),drive=swing*(1-recover);
    const center=v(-.012,1.136,-1.60),rotation=ready.clone();
    if(!receive){
      const bat=pose(shot,time),{x,y,z}=bat.axes;
      center.lerpVectors(bat.center,center.clone(),recover);
      rotation.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).slerp(ready,recover);
    }
    const local=(x,y,z)=>v(x,y,z).applyQuaternion(rotation).add(center);
    // Right and left refer to the athlete. Their right shoulder is on screen left.
    const pelvis=v(.115+.048*(drive-load)*brush-.07*recover,
      .82-.044*load+.014*drive,-2.005+.052*drive);
    const rot=new T.Quaternion().setFromEuler(new T.Euler(.27+.10*load,
      -.06-.25*load+.27*drive+.18*brush*(drive-load),.06+.035*load-.05*recover,'YXZ'));
    const torso=(x,y,z)=>v(x,y,z).applyQuaternion(rot).add(pelvis);
    const rs=torso(-.199,.502,0),ls=torso(.199,.502,0);
    const rw=local(-.015,-.158,-.045),grip=local(0,-.117,0);
    const lw=v(.325+.128*drive+.044*load,1.135+.057*load-.035*drive,-1.55-.138*drive);
    const re=bend(rs,rw,v(-1,-.68,-.25),.313,.267);
    const le=bend(ls,lw,v(.85,-1,-.32),.31,.265);
    const legs=[-1,1].map(sign=>{
      const hip=pelvis.clone().add(v(sign*.109,-.021,0));
      const ankle=v(.072+sign*.31,.093,-1.95+sign*.09);
      const knee=bend(hip,ankle,v(sign*.26,0,1),.41,.418);
      return {hip,knee,ankle};
    });
    return {pelvis,rot,rs,ls,rw,lw,grip,re,le,legs,center,rotation,
      neck:torso(0,.58,.005),head:torso(0,.715,.067),recover};
  }

  function build(scene,bat){
    const group=parent=>{const g=new T.Group();parent.add(g);return g};
    const player=group(scene);
    const material=color=>new T.MeshStandardMaterial({color,roughness:.79});
    const shirt=material(0x08757b),mint=material(0x4ad7b8),ice=material(0xd8f6f1);
    const navy=material(0x192e48),sole=material(0x142237),skin=material(0xc68660);
    const hair=material(0x17212d),brow=material(0x291e23),lip=material(0x8b4341);
    const sphere=new T.SphereGeometry(1,24,18);
    const mesh=(parent,geo,mat,x=0,y=0,z=0)=>{
      const m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);return m;
    };
    const oval=(parent,mat,x,y,z,w,h,d)=>{
      const m=mesh(parent,sphere,mat,x,y,z);m.scale.set(w,h,d);return m;
    };
    const band=(parent,mat,r1,r2,h,y,z=0,depth=1)=>{
      const m=mesh(parent,new T.CylinderGeometry(r1,r2,h,32),mat,0,y,z);
      m.scale.z=depth;return m;
    };
    // A lathed silhouette gives the jersey and limbs continuous tapered contours.
    function profile(parent,mat,rows,depth=1){
      const geo=new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),32);
      const m=mesh(parent,geo,mat);m.scale.z=depth;return m;
    }
    function limb(mat,rows,depth=1){
      const limb=group(player);
      profile(limb,mat,rows,depth);
      return {limb,align(a,b){
        const dir=b.clone().sub(a);
        limb.position.copy(a);limb.scale.y=dir.length();
        limb.quaternion.setFromUnitVectors(up,dir.normalize());
      }};
    }
    const body=group(player);
    profile(body,shirt,[[-.024,0],[-.02,.177],[.018,.186],[.12,.173],[.235,.17],[.39,.212],
      [.478,.228],[.516,.218],[.542,.18],[.565,.105],[.567,0]],.616);
    band(body,navy,.184,.18,.026,-.006,0,.62);
    band(body,mint,.185,.182,.009,.012,0,.62);
    band(body,skin,.06,.064,.139,.604,.012);
    band(body,navy,.083,.094,.032,.571,.007,.9);
    band(body,mint,.084,.086,.009,.584,.007,.9);
    // Two off-centre chest stripes and a stitched crest.
    for(let i=0;i<2;i++){
      const slash=mesh(body,new T.BoxGeometry(.014,.065,.009),i?ice:mint,.091+i*.022,.442,.126-i*.008);
      slash.rotation.z=-.44;slash.rotation.y=.3;
    }
    for(const side of [-1,1]){
      const seam=oval(body,mint,.177*side,.36,.064,.016,.14,.012);
      seam.rotation.z=-side*.262;
    }
    oval(player,navy,0,0,0,.181,.117,.124).name='hips';
    const hips=player.getObjectByName('hips');
    const head=group(player);
    oval(head,skin,0,.008,-.004,.099,.127,.102);
    oval(head,skin,0,-.041,.016,.085,.086,.087);
    oval(head,hair,0,.06,-.023,.108,.097,.106);
    oval(head,hair,-.015,.106,.03,.106,.053,.075).rotation.z=.24;
    oval(head,hair,.046,.101,.047,.067,.043,.056).rotation.z=-.4;
    for(const s of [-1,1]){
      oval(head,skin,s*.097,-.015,-.003,.018,.03,.018);
      oval(head,hair,s*.088,.042,0,.016,.049,.04);
      oval(head,brow,s*.037,-.006,.092,.007,.011,.005);
      oval(head,ice,s*.036,-.003,.096,.0023,.0023,.002);
      oval(head,brow,s*.037,.014,.091,.02,.004,.005).rotation.z=.19*s;
    }
    oval(head,skin,0,-.032,.099,.012,.017,.012);
    oval(head,lip,0,-.063,.096,.019,.003,.003);
    const arms=[-1,1].map(side=>{
      const upper=limb(skin,[[.25,.054],[.52,.05],[.8,.041],[1,.036]]);
      oval(upper.limb,shirt,0,.05,0,.077,.259,.077);
      band(upper.limb,shirt,.064,.078,.44,.262);
      band(upper.limb,navy,.062,.065,.104,.50);
      band(upper.limb,mint,.063,.064,.032,.486);
      const fore=limb(skin,[[0,.036],[.19,.046],[.34,.044],[.68,.033],[1,.026]]);
      if(side<0){
        band(fore.limb,navy,.033,.038,.18,.80);
        band(fore.limb,mint,.034,.035,.041,.84);
      }
      const elbow=oval(player,skin,0,0,0,.037,.037,.037);
      const wrist=oval(player,skin,0,0,0,.027,.027,.027);
      return (a,b,c)=>{upper.align(a,b);fore.align(b,c);elbow.position.copy(b);wrist.position.copy(c)};
    });
    const free=group(player);
    oval(free,skin,0,.032,0,.038,.053,.024);
    for(let i=0;i<4;i++)oval(free,skin,(i-1.5)*.017,.098-i*.004,.006,.009,.041-i*.002,.011).rotation.x=.28;
    oval(free,skin,-.04,.052,.012,.014,.032,.013).rotation.z=.56;
    // The palm, wrapped fingers, thumb and extended index are in racket space.
    oval(bat,skin,0,-.125,-.026,.04,.051,.026);
    oval(bat,skin,-.015,-.155,-.038,.031,.033,.026);
    for(let i=0;i<3;i++){
      oval(bat,skin,.015,-.098-i*.022,0,.017,.0115,.027);
      oval(bat,skin,-.002,-.098-i*.022,.017,.023,.011,.011).rotation.z=.1;
    }
    oval(bat,skin,-.024,-.092,.005,.017,.035,.016).rotation.z=-.28;
    oval(bat,skin,-.018,-.075,.014,.013,.032,.011).rotation.z=-.56;
    oval(bat,skin,.029,-.056,-.015,.012,.046,.012).rotation.z=-.48;
    const legs=[-1,1].map(s=>{
      const thigh=limb(skin,[[.28,.074],[.73,.065],[1,.053]]);
      band(thigh.limb,navy,.1,.098,.55,.24,0,.95);
      band(thigh.limb,shirt,.099,.1,.032,.503,0,.96);
      const shin=limb(skin,[[0,.052],[.28,.061],[.65,.043],[1,.034]]);
      band(shin.limb,ice,.035,.047,.41,.795);
      band(shin.limb,mint,.048,.049,.04,.644);
      const foot=group(player);foot.rotation.y=s*.24;
      oval(foot,ice,0,-.025,.041,.065,.056,.135);
      oval(foot,sole,0,-.072,.04,.069,.021,.147);
      oval(foot,mint,0,-.053,.085,.066,.021,.094);
      const joint=oval(player,skin,0,0,0,.054,.054,.054);
      return ({hip,knee,ankle})=>{
        thigh.align(hip,knee);shin.align(knee,ankle);
        joint.position.copy(knee);foot.position.copy(ankle);
      };
    });
    return (s,ball)=>{
      bat.position.copy(s.center);bat.quaternion.copy(s.rotation);
      body.position.copy(s.pelvis);body.quaternion.copy(s.rot);hips.position.copy(s.pelvis);
      head.position.copy(s.head);
      const look=v().subVectors(ball,s.head);
      head.rotation.set(clamp(Math.atan2(-look.y,Math.hypot(look.x,look.z)),0,.58),
        clamp(Math.atan2(look.x,look.z),-.46,.46),0,'YXZ');
      arms[0](s.rs,s.re,s.rw);arms[1](s.ls,s.le,s.lw);
      free.position.copy(s.lw);free.quaternion.setFromUnitVectors(up,s.lw.clone().sub(s.le).normalize());
      legs.forEach((update,i)=>update(s.legs[i]));
    };
  }
  root.SpinOpponent={build,motion};
})(globalThis);
