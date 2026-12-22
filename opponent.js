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
    if(shot.calibration)return root.SpinRecognition.motion(shot,time,bend);
    const receive=shot.frame.n.z<0;
    if(receive){
      const recover=1,swing=smooth((time+.09)/.174),center=v(-.012,1.136,-1.60);
      const local=(x,y,z)=>v(x,y,z).applyQuaternion(ready).add(center);
      const pelvis=v(.115,.76,-2.005),rot=new T.Quaternion().setFromEuler(new T.Euler(.27,-.06,.06,'YXZ'));
      const torso=(x,y,z)=>v(x,y,z).applyQuaternion(rot).add(pelvis);
      const rs=torso(-.199,.502,0),ls=torso(.199,.502,0),rw=local(-.015,-.158,-.045),grip=local(0,-.117,0);
      const lw=v(.325,1.135,-1.55),re=bend(rs,rw,v(-1,-.68,-.25),.313,.267),le=bend(ls,lw,v(.85,-1,-.32),.31,.265);
      const legs=[-1,1].map(sign=>{const hip=pelvis.clone().add(v(sign*.109,-.021,0)),ankle=v(.072+sign*.31,.093,-1.95+sign*.09),knee=bend(hip,ankle,v(sign*.26,0,1),.41,.418);return {hip,knee,ankle}});
      return {pelvis,rot,rs,ls,rw,lw,grip,re,le,legs,center,rotation:ready,head:torso(0,.715,.067),neck:torso(0,.58,.005),recover,servePhase:'receive'};
    }
    // Forehand-first server pose. +Z points to the receiver, so the right
    // shoulder and right foot stay behind the left side during the load.
    const bat=pose(shot,time),{x,y,z}=bat.axes;
    const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
    const contactGrip=v(bat.center.x,bat.center.y,bat.center.z).add(v(y.x,y.y,y.z).multiplyScalar(-.117));
    const pre=smooth((time+.30)/.30),post=smooth((time+.015)/.26);
    const load=1-pre,drive=smooth((time+.075)/.19),recover=smooth((time-.05)/.34);
    const hook=shot.family==='hook';
    const back=shot.family==='backhand',key=shot.reference?.key;
    const lift=hook||['绕臂','高引','抬肘','高砍','假勾','绕勾'].includes(key);
    const turn=back?.13:hook?.56:shot.family==='reverse'?.62:.43;
    const phase=clamp(1+time/shot.toss.duration,0,1);
    const bodyYaw=-turn+(turn+.09)*drive+.14*recover+(key==='换肩'?.28*Math.sin(phase*2*Math.PI):0);
    const sink=key==='高砍'?.10:key==='腋下'?.055:.025;
    const pelvis=v((back?.075:-.12)+.055*drive,.80-sink*(1-recover)+.025*recover,-2.08+.12*drive+.10*recover);
    const rot=new T.Quaternion().setFromEuler(new T.Euler(.25+.10*load-.04*recover,bodyYaw,.055-.035*drive,'YXZ'));
    const torso=(a,b,c)=>v(a,b,c).applyQuaternion(rot).add(pelvis);
    const rs=torso(-.205,.505,0),ls=torso(.205,.505,0);
    const rw=contactGrip;
    // The free left hand tracks the physical ball until release, then opens.
    const held=shot.toss&&time<=shot.toss.releaseTime;
    const lw=ballPosition(shot,shot.toss.releaseTime).lerp(v(.23,1.12,-1.68),smooth(phase*1.8));
    lw.y+=.19*Math.sin(Math.PI*phase);
    const re=bend(rs,rw,lift?v(-1,-.10,-.40):v(-1,-.70,-.22),.313,.267);
    const le=bend(ls,lw,v(.85,-1,-.32),.31,.265);
    const legs=[-1,1].map(sign=>{
      const hip=pelvis.clone().add(v(sign*.109,-.021,0));
      // Athlete right foot (sign -1) is the rear foot in the forehand stance.
      const ankle=v(sign<0?-.29:.27,.093,sign<0?-2.18:-1.84);
      const knee=bend(hip,ankle,v(sign*.26,0,1),.41,.418);
      return {hip,knee,ankle};
    });
    return {pelvis,rot,rs,ls,rw,lw,grip:rw,re,le,legs,center:bat.center,rotation,
      axes:bat.axes,neck:torso(0,.58,.005),head:torso(0,.715,.067),recover,
      servePhase:time<shot.toss?.releaseTime?'hold':time<0?'load':time<.05?'contact':'follow'};
  }
  function ballPosition(shot,time){
    if(root.SpinPhysics?.serveBallAt){const p=root.SpinPhysics.serveBallAt(shot,time);return v(p.x,p.y,p.z)}
    return v(shot.position.x,shot.position.y,shot.position.z);
  }

  // Wood surfaces use a deterministic tile, generated once for offline use.
  function maple(){
    const w=256,h=128,data=new Uint8Array(w*h*4);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=2*Math.PI*x/w,t=y/h;
      const wave=u*15+1.2*Math.sin(5*t+u*3)+.55*Math.sin(11*t+u*2);
      const value=239+6*Math.sin(wave)+5*Math.sin(2.1*t+u*53)-24*Math.pow(.5+.5*Math.cos(wave),12);
      data.set([value,value-2,value-6,255],4*(y*w+x));
    }
    const tile=new T.DataTexture(data,w,h);
    tile.wrapS=T.RepeatWrapping;tile.magFilter=T.LinearFilter;
    tile.minFilter=T.LinearMipmapLinearFilter;tile.generateMipmaps=true;tile.needsUpdate=true;
    return tile;
  }
  function build(scene,bat){
    const rig=new T.Group();scene.add(rig);rig.name='SpinLab • Maple';
    const group=(parent,name)=>{const g=new T.Group();g.name=name;parent.add(g);return g};
    const tile=maple();
    const finish=(color,wood=true)=>new T.MeshStandardMaterial({color,map:wood?tile:null,roughness:wood?.52:.68});
    const light=finish(0xe4b881),honey=finish(0xc68d55),walnut=finish(0x79452c);
    const recess=finish(0x40281d,false),pin=finish(0xe7be87,false);
    const sphere=new T.SphereGeometry(1,22,15);
    const mesh=(p,geo,mat,x=0,y=0,z=0)=>{
      const m=new T.Mesh(geo,mat);p.add(m);m.position.set(x,y,z);return m;
    };
    function oval(p,mat,x,y,z,a,b=a,c=a){
      const o=mesh(p,sphere,mat,x,y,z);o.scale.set(a,b,c);return o;
    }
    function turned(p,mat,points,depth=1){
      const o=mesh(p,new T.LatheGeometry(points.map(([y,r])=>new T.Vector2(r,y)),28),mat);
      o.scale.z=depth;return o;
    }
    function socket(p,y,r,mat=walnut){
      const o=mesh(p,new T.TorusGeometry(r,r*.064,8,32),mat,0,y,0);
      o.rotation.x=Math.PI/2;return o;
    }
    const trunk=group(rig,'Carved torso');
    turned(trunk,honey,[[-.10,0],[-.09,.116],[-.05,.164],[.022,.178],[.085,.153],[.106,.107],[.109,0]],.68);
    oval(trunk,walnut,0,.147,0,.122,.093,.089);
    turned(trunk,light,[[.181,0],[.184,.114],[.202,.145],[.252,.152],[.376,.197],[.436,.205],[.481,.186],[.531,.113],[.545,.078],[.545,0]],.66);
    socket(trunk,.197,.139,honey).scale.y=.66;
    oval(trunk,walnut,0,.556,0,.064);
    turned(trunk,honey,[[.554,.04],[.583,.052],[.646,.052],[.658,.035]]);
    const head=group(rig,'Turned maple head');
    turned(head,light,[[-.129,0],[-.127,.039],[-.114,.062],[-.077,.082],[-.012,.097],[.055,.099],[.094,.086],[.122,.055],[.132,.028],[.134,0]],1.08);
    oval(head,honey,0,-.032,.098,.011,.017,.011);
    for(const side of [-1,1])oval(head,honey,.094*side,-.011,0,.011,.024,.016);
    function joint(label,r){
      const pivot=group(rig,label);
      oval(pivot,walnut,0,0,0,r);
      for(const side of [-1,1]){
        oval(pivot,recess,side*r*.95,0,0,r*.085,r*.39,r*.39);
        oval(pivot,pin,side*r,0,0,r*.09,r*.25,r*.25);
      }
      return pivot;
    }
    function link(label,r0,r1,mat,twisting=false){
      const g=group(rig,label);
      turned(g,mat,[[.088,0],[.088,r0*.76],[.11,r0*.95],[.16,r0],[.3,r0*1.02],[.66,r1*1.09],[.86,r1],[.91,r1*.85],[.91,0]],twisting?.88:.96);
      socket(g,.14,r0*.98,honey);socket(g,.869,r1*.96,walnut);
      if(twisting){
        // Longitudinal maple inlay follows axial rotation of the forearm.
        const inlay=oval(g,walnut,.5*(r0+r1)*.99,.50,0,.0026,.32,.004);
        inlay.rotation.z=r0-r1;
      }
      return (a,b,q)=>{
        const dir=b.clone().sub(a);
        g.position.copy(a);g.scale.y=dir.length();
        if(q)g.quaternion.copy(q);else g.quaternion.setFromUnitVectors(up,dir.normalize());
      };
    }
    function arm(name){
      const shoulder=joint(name+' shoulder',.065),elbow=joint(name+' elbow',.044),wrist=joint(name+' wrist',.029);
      const upper=link(name+' upper arm',.055,.04,light);
      const lower=link(name+' forearm',.044,.026,light,true);
      return (a,b,c,q,uq)=>{
        shoulder.position.copy(a);elbow.position.copy(b);wrist.position.copy(c);
        upper(a,b,uq);lower(b,c,q);
        if(q)wrist.quaternion.copy(q);
        const axis=b.clone().sub(a).cross(c.clone().sub(b)).normalize();
        if(axis.lengthSq()>.1)elbow.quaternion.setFromUnitVectors(v(1),axis);
      };
    }
    const swing=arm('Playing'),toss=arm('Free');
    const legs=[-1,1].map(side=>{
      const thigh=link('Thigh',.081,.054,light),shin=link('Shin',.054,.033,honey);
      const knee=joint('Knee',.057),foot=group(rig,'Foot');
      oval(foot,walnut,0,0,0,.039);
      oval(foot,honey,0,-.047,.058,.059,.048,.127);
      oval(foot,walnut,0,-.077,.057,.056,.014,.125);
      foot.rotation.y=side*.21;
      return ({hip,knee:k,ankle})=>{thigh(hip,k);shin(k,ankle);knee.position.copy(k);foot.position.copy(ankle)};
    });
    // Bone origin at the wrist. The grip and the bat are siblings under
    // a fixed palm socket. Finger nodes are never driven by blade targets.
    const palm=group(rig,'Wrist • shakehand'),socketFrame=group(palm,'Fixed grip');
    const shape=group(socketFrame,'Playing hand');
    const free=group(rig,'Tossing hand');
    const boneGeo=new T.SphereGeometry(1,12,9);
    function digit(parent,name,points,r){
      const finger=group(parent,name);
      points.slice(1).forEach((point,i)=>{
        const a=v(...points[i]),b=v(...point),mid=a.clone().lerp(b,.5);
        const segment=mesh(finger,boneGeo,i===0?honey:light);
        segment.position.copy(mid);segment.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());
        segment.scale.set(r,a.distanceTo(b)*.5+.003,r*.95);
        if(i<points.length-2)oval(finger,walnut,b.x,b.y,b.z,r*.82);
      });
    }
    oval(free,light,0,.039,0,.039,.055,.022);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.018,l=[.148,.158,.149,.13][i];
      digit(free,'Open finger',[[x,.074,0],[x*1.13,.109,.004],[x*1.26,l,.012]],.0085);
    }
    digit(free,'Thumb',[[-.024,.03,0],[-.051,.063,.012],[-.061,.086,.028]],.011);
    oval(shape,light,.002,-.127,.041,.038,.054,.022);
    oval(shape,honey,-.007,-.161,.036,.031,.030,.018);
    // Red side carries the extended index. Thumb pad rests on the black side.
    digit(shape,'Index',[[.021,-.101,.035],[.031,-.072,.022],[.008,-.054,.016],[-.034,-.046,.016]],.009);
    digit(shape,'Thumb',[[.029,-.121,.028],[.036,-.098,-.004],[.025,-.075,-.019],[.006,-.061,-.017]],.011);
    for(let i=0;i<3;i++){
      const y=-.102-i*.022;
      digit(shape,['Middle','Ring','Little'][i],[[-.017,y,.04],[-.032,y,.014],[-.029,y,-.019],[.007,y,-.024]],.0098-i*.0005);
    }
    const binding=root.SpinRecognition?.poses.shakehand;
    const original=bat.clone();
    const legacy=group(scene,'Other modes');
    legacy.visible=false;legacy.add(original);
    let oldUpdate;
    socketFrame.add(bat);
    if(binding){
      socketFrame.quaternion.copy(binding.bind);
      socketFrame.position.copy(binding.heel).negate().applyQuaternion(binding.bind);
    }
    return (s,ball)=>{
      rig.visible=!!s.calibrated;legacy.visible=!rig.visible;
      if(!s.calibrated){
        oldUpdate??=buildLegacy(legacy,original);
        oldUpdate(s,ball);return;
      }
      palm.position.copy(s.rw);palm.quaternion.copy(s.handQ);
      palm.scale.x=s.left?-1:1;
      trunk.position.copy(s.pelvis);trunk.quaternion.copy(s.rot);
      head.position.copy(s.head);
      const look=v().subVectors(ball,s.head);
      head.rotation.set(clamp(Math.atan2(-look.y,Math.hypot(look.x,look.z)),-.28,.54),
        clamp(Math.atan2(look.x,look.z),-.73,.73),0,'YXZ');
      swing(s.rs,s.re,s.rw,s.foreQ,s.upperQ);toss(s.ls,s.le,s.lw);
      free.position.copy(s.lw);free.quaternion.setFromUnitVectors(up,s.lw.clone().sub(s.le).normalize());
      free.scale.x=s.left?-1:1;
      legs.forEach((update,i)=>update(s.legs[i]));
    };
  }

  function buildLegacy(scene,bat){
    const group=parent=>{const g=new T.Group();parent.add(g);return g};
    const player=group(scene);
    const directHolder=group(scene);directHolder.visible=false;directHolder.name='MIT wooden mannequin asset';
    const directFingerDetails=group(scene);directFingerDetails.visible=false;directFingerDetails.name='wooden grip detail';
    let directRoot=null,directBones=null;
    function loadDirectMannequin(){
      // Use the fully articulated wooden rig for training. Original asset for comparison.
      if(!new URLSearchParams(location.search).has('glb')||!root.GLTFLoader||directRoot)return;
      const loader=new root.GLTFLoader();
      loader.load('vendor/mannequin.glb',gltf=>{
        directRoot=gltf.scene;directRoot.name='wooden-mannequin';
        directRoot.traverse(object=>{
          if(object.isMesh){object.castShadow=true;object.receiveShadow=true;
            if(object.material){object.material=new T.MeshStandardMaterial({color:0xc9935d,roughness:.62,metalness:0})}}
        });
        const box=new T.Box3().setFromObject(directRoot),height=Math.max(box.max.y-box.min.y,.1);
        directRoot.scale.setScalar(1.72/height);
        directHolder.add(directRoot);directHolder.visible=true;player.visible=false;
        directBones={};directRoot.traverse(object=>{if(object.isBone||/^(hips|spine|arm[LR]|elbow[LR]|hand[LR]|leg[LR]|knee[LR]|foot[LR]|neck)$/.test(object.name))directBones[object.name]=object});
        directRoot.updateMatrixWorld(true);
      },undefined,error=>console.warn('木质人偶 GLB 加载失败，使用程序关节模型',error.message));
    }
    if(root.GLTFLoader)loadDirectMannequin();
    else if(typeof window!=='undefined')window.addEventListener('spinlab-gltf-ready',loadDirectMannequin,{once:true});
    const material=color=>new T.MeshStandardMaterial({color,roughness:.79});
    const wood=material(0xb77b45),woodLight=material(0xd3a26a),woodHighlight=material(0xf0c887);
    const woodDark=material(0x6b3f24),woodJoint=material(0x8b572f),woodShadow=material(0x482c20);
    // The fallback is deliberately monochrome wood. Joint contrast comes from
    // geometry and shading rather than clothing, hair, eyes, or skin colors.
    const shirt=woodLight,mint=woodLight,ice=woodLight,navy=wood,sole=wood,skin=woodLight;
    const hair=wood,brow=woodLight,lip=woodLight;
    const sphere=new T.SphereGeometry(1,24,18);
    const mesh=(parent,geo,mat,x=0,y=0,z=0)=>{
      const m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);return m;
    };
    const oval=(parent,mat,x,y,z,w,h,d)=>{
      const m=mesh(parent,sphere,mat,x,y,z);m.scale.set(w,h,d);return m;
    };
    // The source mannequin has no finger bones, so add a clear wooden palm,
    // thumb, index and three curled finger segments to the gripping hand.
    oval(directFingerDetails,woodLight,0,0,0,.034,.048,.027);
    const finger=(x,y,z,length,roll=0)=>{
      const g=group(directFingerDetails);g.position.set(x,y,z);g.rotation.z=roll;
      mesh(g,new T.CylinderGeometry(.006,.007,length,12),woodLight,0,-length/2,0);
    };
    finger(-.017,-.032,.011,.052,.16);
    finger(.015,-.048,.006,.055,-.10);
    finger(.022,.006,-.004,.045,-.04);
    finger(.010,.018,-.006,.043,-.05);
    finger(-.004,.028,-.005,.040,-.08);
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
    oval(player,woodJoint,0,0,0,.181,.117,.124).name='hips';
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
      const shoulder=oval(player,woodJoint,0,0,0,.078,.078,.078);
      return (a,b,c)=>{upper.align(a,b);fore.align(b,c);shoulder.position.copy(a);elbow.position.copy(b);wrist.position.copy(c)};
    });
    const free=group(player);
    oval(free,skin,0,.032,0,.038,.053,.024);
    for(let i=0;i<4;i++)oval(free,skin,(i-1.5)*.017,.098-i*.004,.006,.009,.041-i*.002,.011).rotation.x=.28;
    oval(free,skin,-.04,.052,.012,.014,.032,.013).rotation.z=.56;
    // The palm, wrapped fingers, thumb and extended index are in racket space.
    const hand=group(bat);
    // Bridge the wrist pivot to the base of the fixed shakehand grip.
    const heelLink=limb(woodLight,[[0,.026],[.55,.032],[1,.031]]);
    heelLink.limb.visible=false;
    oval(hand,skin,0,-.125,-.026,.04,.051,.026);
    oval(hand,skin,-.015,-.155,-.038,.031,.033,.026);
    for(let i=0;i<3;i++){
      oval(hand,skin,.015,-.098-i*.022,0,.017,.0115,.027);
      oval(hand,skin,-.002,-.098-i*.022,.017,.023,.011,.011).rotation.z=.1;
    }
    oval(hand,skin,-.024,-.092,.005,.017,.035,.016).rotation.z=-.28;
    oval(hand,skin,-.018,-.075,.014,.013,.032,.011).rotation.z=-.56;
    oval(hand,skin,.029,-.056,-.015,.012,.046,.012).rotation.z=-.48;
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
    const updateDirect=(s,ball)=>{
      if(!directRoot||!directBones)return;
      const assetBase=v(0,-.96,0);directHolder.position.copy(s.pelvis).add(assetBase);directHolder.quaternion.copy(s.rot);
      const drive=s.servePhase==='hold'?0:s.servePhase==='load'?.25:s.servePhase==='contact'?1:.78;
      const q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'XYZ'));
      if(directBones.hips)directBones.hips.rotation.copy(new T.Euler(.03*drive,.10*drive,0));
      if(directBones.spine)directBones.spine.rotation.copy(new T.Euler(.04+.14*drive,-.12*drive,.05*drive));
      // The GLB's default bone axis runs from each joint down its local -Y.
      // Convert the same world-space IK chain used by the fallback mannequin
      // into local bone quaternions so the red forehand rubber stays on the
      // receiver-facing side of the blade.
      const point=(p)=>new T.Vector3(p.x,p.y,p.z);
      const orient=(name,a,b)=>{
        const bone=directBones[name];if(!bone)return;
        const dir=point(b).sub(point(a)).normalize();
        const world=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),dir);
        if(bone.parent){const parent=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();bone.quaternion.copy(parent.multiply(world));}
        else bone.quaternion.copy(world);
        directRoot.updateMatrixWorld(true);
      };
      orient('armR',s.rs,s.re);orient('elbowR',s.re,s.rw);
      if(directBones.handR){
        const handleEnd=point(s.rw).add(point(s.axes?.y||v(0,-1,0)).multiplyScalar(-.10));
        orient('handR',s.rw,handleEnd);
      }
      orient('armL',s.ls,s.le);orient('elbowL',s.le,s.lw);
      if(directBones.handL)orient('handL',s.lw,s.lw.clone().add(new T.Vector3(0,-.08,0)));
      directRoot.updateMatrixWorld(true);
      // The scene racket is driven from the solved blade pose, so its red face
      // is unambiguous even while the skinned hand is being updated.
      bat.position.copy(s.center);bat.quaternion.copy(s.rotation);
      const handPosition=directBones.handR.getWorldPosition(new T.Vector3());
      const handQuaternion=directBones.handR.getWorldQuaternion(new T.Quaternion());
      directFingerDetails.position.copy(handPosition);directFingerDetails.quaternion.copy(handQuaternion);
      directFingerDetails.visible=true;
    };
    return (s,ball)=>{
      bat.position.copy(s.center);bat.quaternion.copy(s.rotation);
      heelLink.limb.visible=!!s.calibrated;
      if(s.calibrated)heelLink.align(s.rw,s.grip);
      hand.rotation.y=s.calibrated?Math.PI:0;
      if(directRoot){
        directHolder.visible=directFingerDetails.visible=!s.calibrated;
        player.visible=!!s.calibrated;
        if(!s.calibrated){updateDirect(s,ball);return}
      }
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

