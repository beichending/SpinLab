(function(root){
root.SpinHand=function({rig,socketFrame,group,mesh,oval,honey,light,walnut,v}){
 const T=root.THREE,up=v(0,1,0);
    const shape=group(socketFrame,'Playing hand');
    const free=group(rig,'Tossing hand');
    const boneGeo=new T.SphereGeometry(1,12,9);
    function digit(parent,name,points,r){
      let finger=group(parent,name),origin=v();
      points.slice(1).forEach((point,i)=>{
        const a=v(...points[i]),b=v(...point),mid=a.clone().lerp(b,.5);
        const node=root.SpinRig.bone(finger,name+i);node.position.copy(a).sub(origin);origin=a;finger=node;
        const segment=mesh(finger,boneGeo,i===0?honey:light);
        segment.position.copy(mid).sub(a);segment.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());
        segment.scale.set(r,a.distanceTo(b)*.5+.003,r*.95);
        if(i<points.length-2)oval(finger,walnut,b.x-a.x,b.y-a.y,b.z-a.z,r*.85);
        else {const tip=root.SpinRig.bone(finger,name+" tip");tip.position.copy(b).sub(a);oval(tip,light,0,0,0,r*.81)}
      });
    }
    oval(free,light,0,.039,0,.039,.055,.022);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.018,l=[.148,.158,.149,.13][i];
      digit(free,'Open finger',[[x,.074,0],[x*1.13,.109,.004],[x*1.21,(l+.109)/2,.007],[x*1.26,l,.012]],.0085);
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

 const fingers=['Middle','Ring','Little'].map(n=>shape.getObjectByName(n+'0'));
 return {free,shape,relax(u){fingers.forEach((f,i)=>f.quaternion.setFromAxisAngle(v(0,1,0),u*(i+1)*.018))}};
};
})(globalThis);
