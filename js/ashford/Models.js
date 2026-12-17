import * as T from './vendor/three.module.min.js';
import {random} from './District.js';

// All vehicles use local +Z as their nose. Batch parts by shape, not by pilot.
export class Batch {
 constructor(scene){
  this.temp=new T.Object3D();
  this.tint=new T.Color();
  this.meshes=[new T.BoxGeometry(),new T.CylinderGeometry(.5,.5,1,10),new T.DodecahedronGeometry(.54),new T.ConeGeometry(.5,1,6)]
   .map((geo,i)=>{
    const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({flatShading:true,roughness:.88}),i?3200:18000);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
    mesh.count=0;scene.add(mesh);return mesh;
   });
 }
 begin(){for(const m of this.meshes)m.count=0;}
 put(x,y,z,w,h,d,color,angle=0,pitch=0,roll=0,shape=0,parent=null){
  const m=this.meshes[shape],o=this.temp;
  if(m.count>=m.instanceMatrix.count)return;
  o.position.set(x,y,z);o.rotation.set(pitch,angle,roll,'YXZ');o.scale.set(w,h,d);
  o.updateMatrix();if(parent)o.matrix.premultiply(parent);
  m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count++,this.tint.set(color));
 }
 local(x,y,z,a,scale=1){
  const c=Math.cos(a)*scale,s=Math.sin(a)*scale;
  return (u,v,r,w,h,d,color,pitch=0,roll=0,shape=0,yaw=0)=>
   this.put(x+c*u+s*r,y+v*scale,z+c*r-s*u,w*scale,h*scale,d*scale,color,a+yaw,pitch,roll,shape);
 }
 // Rotate the sprung body about the axle line. The wheels use the ground frame.
 chassis(p,scale){
  const pivot=.52;
  const body=new T.Matrix4().makeRotationFromEuler(new T.Euler(p.pitch,p.a,p.roll,'YXZ'));
  body.scale(new T.Vector3(scale,scale,scale));
  body.setPosition(p.x,p.h+(pivot+p.bounce)*scale,p.z);
  return (u,v,r,w,h,d,color,pitch=0,roll=0,shape=0,yaw=0)=>
   this.put(u,v-pivot,r,w,h,d,color,yaw,pitch,roll,shape,body);
 }
 end(){
  for(const m of this.meshes){
   for(const a of [m.instanceMatrix,m.instanceColor]){
    if(!a||!m.count)continue;
    a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true;
   }
  }
 }
}
const ink=0x191b21,steel=0x62656a,chrome=0xbbad97,glass=0x243b43;
export function car(batch,p,time,showcase=false){
 const {id,color,trim,active}=p.driver;
 const look=p.build.look;
 const van=id===5,truck=id===3,bug=id===2,jeep=id===6,low=id===4||id===7;
 const base=truck?.36:jeep||bug?.17:low?-.09:0;
 const cab=truck?1.05:van?.25:bug?0:-.29;
 const length=truck?5.25:bug?3.6:4.65;
 const end=length/2;
 const roof=van||truck?2.36:jeep?2.07:low?1.42:1.65;
 const cw=bug?1.62:truck?2.44:2.08;
 const wheels=batch.local(p.x,p.h,p.z,p.a,showcase?1:1.13);
 const b=showcase?wheels:batch.chassis(p,1.13);
 const paint=p.shield&&Math.sin(time*22)>0?'#99ffee':p.hit>.13?'#fff1c0':color;
 const hp=p.hp/p.driver.hp;
 const tire=truck?1.22:jeep||bug?1.07:.89;
 b(0,base+.5,0,cw,.3,length-.22,ink);
 b(0,base+.81,0,cw,.55,length,paint);
 b(0,base+1.12,cab,cw*.88,.45,van?3.82:2,paint);
 b(0,base+(roof+1.08)/2,cab,cw*.85,roof-1.08,van?3.8:1.91,glass);
 b(0,base+roof,cab,cw*.9,.12,van?3.97:1.95,paint);
 for(const side of [-1,1]){
  const wheelX=side*cw*.5;
  for(const dir of [-1,1]){
   const zz=dir*(end-.81);
   wheels(wheelX,tire/2,zz,tire,.5,tire,ink,0,1.571,1);
   wheels(wheelX+side*.26,tire/2,zz,tire*(look.rim===2?.75:.59),.05,tire*(look.rim===2?.75:.59),[steel,0xe7bd68,ink][look.rim],0,1.571,1);
   wheels(wheelX+side*.3,tire/2,zz,tire*.33,.07,tire*.33,trim,0,1.571,1);
   wheels(wheelX+side*.34,tire/2,zz,.04,tire*.37,.07,ink,p.spin,0);
   b(wheelX,base+1.01,zz,.42,.15,1.21,paint);
   b(wheelX*.83,base+(roof+1.08)/2,cab+dir*(van?1.85:.91),.11,roof-1,.12,paint);
   if(p.blood)wheels(wheelX+side*.28,.24,zz,.1,.25,.5,0x821b1d);
  }
  b(wheelX,base+.76,-.07,.075,.41,1.37,id===7?trim:steel);
  for(let k=0;k<4;k++)b(wheelX+side*.06,base+.8,k*.27-.55,.06,.24,.093,ink,-.3);
  b(wheelX*.84,base+(roof+1.08)/2,cab,.11,roof-1,.12,paint);
  b(wheelX*.92,base+1.32,cab+.65,.32,.13,.2,ink);
  b(wheelX*.76,base+.87,end,.46,.24,.14,hp<.38&&side===1?ink:[0xffe6a3,0x6ceeff,0xff5237][look.lights]);
  b(wheelX*.7,base+.86,-end,.55,.18,.1,0xf33b1e);
  if(look.stripes===2||look.stripes===1&&side===1){
   const u=look.stripes===2?side*.28:0,w=look.stripes===2?.24:.56;
   b(u,base+1.1,end-.66,w,.045,1.34,trim);
   b(u,base+roof+.068,cab,w,.018,van?3.8:1.9,trim);
  }
  if(look.decal){
   b(wheelX+side*.09,base+.8,0,.03,.44,.49,look.decal===1?0xffbe28:trim,look.decal===1?.79:0);
   b(wheelX+side*.12,base+.8,0,.04,.32,.11,ink,look.decal===1?0:.6);
  }
  if(look.tally)for(let i=0;i<Math.min(p.build.marks+p.kills,12);i++)
   b(wheelX+side*.14,base+1.015,-.61+i*.1,.04,.16,.037,0xffe2aa,.25);
  if(look.exhaust)b(side*.74,base+.48,-end-.22,.32,.65,.32,look.exhaust===1?chrome:0xa95836,Math.PI/2,0,1);
  if(look.extra===1)b(wheelX,base+roof+.22,cab,.1,.1,1.9,ink);
  if(look.extra===2)b(wheelX,base+1.43,-end,.17,.16,.65,trim,-.46);
  if(active.armor)for(let i=-1;i<2;i++)b(wheelX+side*.035,base+.72,i*.96,.14,.53,.87,0x474951,.13);
  if(active.guard)for(const dir of [-1,1])wheels(wheelX+side*.39,tire/2,dir*(end-.81),tire*.7,.1,tire*.7,chrome,0,1.57,1);
  if(active.blade)for(let i=-1;i<=1;i++)b(wheelX+side*.42,base+.64,i*.48,.32,.81,.32,chrome,0,-side*1.57,3);
  b(side*.74,base+.46,-end,.23,.21,.4,steel);
  if(p.boosting)b(side*.74,base+.46,-end-.44,.19,.2,.76+Math.sin(time*60)*.3,0x45e9fa);
 }
 b(0,base+.88,end+.04,1.08,.32,.08,ink);
 for(let i=-3;i<=3;i++)b(i*.135,base+.86,end+.091,.055,.23,.035,chrome);
 for(const dir of [-1,1]){
  b(0,base+.54,dir*(end+.045),cw+.1,.19,.19,steel);
  for(const s of [-1,1])b(s*.6,base+.62,dir*(end+.16),.14,.59,.22,ink);
 }
 if(id===1||id===7||truck){
  b(0,base+1.09,-end+.74,cw-.2,.13,1.41,ink);
  for(const s of [-1,1])b(s*(cw/2-.06),base+1.21,-end+.74,.12,.32,1.54,paint);
  b(0,base+1.2,-end,cw,.29,.12,paint);
 }
 if(truck||van||jeep){
  for(const s of [-1,1]){
   b(s*.75,base+roof+.18,cab,.07,.17,1.56,ink);
   b(s*.68,base+roof+.2,cab+.8,.23,.19,.16,0xffcf73);
  }
 }
 if(id===4||id===0||id===7){
  b(0,base+1.32,-end+.17,cw,.09,.43,ink);
  for(const s of [-1,1])b(s*.64,base+1.17,-end+.2,.09,.27,.12,steel);
 }
 if(jeep||bug)b(0,base+1.32,-end,1.09,.39,1.09,ink,1.57,0,1);
 if(bug)for(const s of [-1,1])b(s*.8,1.5,-1.23,.12,1.39,.12,trim,.7);
 if(van)b(.72,3,-.88,.055,1.95,.055,chrome,.15);
 if(active.grid)for(let i=-4;i<=4;i++)b(i*.18,base+(roof+1.08)/2,cab+(van?1.95:1.02),.06,roof-1,.08,steel);
 if(active.plow){
  for(const s of [-1,1]){
   b(s*cw*.29,base+.65,end+.32,cw*.65,1.05,.17,0x9b4728,-.25,0,0,s*.31);
   b(s*cw*.29,base+.23,end+.47,cw*.65,.18,.21,chrome,0,0,0,s*.31);
  }
 }
 if(active.spike)for(let j=-3;j<=3;j++)b(j*.31,base+.65,end+.51,.27,.87,.27,chrome,1.57,0,3);
 if(active.turbo)for(const side of [-1,1])b(side*.43,base+1.26,-end+.54,.31,.83,.31,0x24adbd,1.57,0,1);
 if(active.engine){
  b(0,base+1.21,end-.84,.93,.24,.68,0x32353a);
  for(let i=-1;i<=1;i++)b(i*.24,base+1.32,end-.84,.1,.13,.63,chrome);
 }
 if(active.gear)b(0,base+.44,-end+.24,.73,.32,.54,0x6f6556);
 if(active.cargo)b(0,base+1.27,-end+.24,cw*.83,.18,.24,0x7b502f);
 for(const side of [-1,1]){
  const x=side*cw*.5;
  for(const z of [-end+.81,end-.81]){
   if(active.tires)for(let i=0;i<12;i++){
    const a=i*Math.PI/6+p.spin;
    wheels(x,tire*(.5+.49*Math.sin(a)),z+.49*tire*Math.cos(a),.51,.06,.12,0x292831,-a);
   }
   if(active.brake)wheels(x+side*.31,tire*.54,z-.18,.06,.24,.09,0xec4529);
   if(active.susp)for(let j=0;j<3;j++)b(x+side*.04,tire*.88+j*.07,z+.34,.23,.04,.16,0xffac20);
  }
 }
 const points={roof:[0,base+roof+.2,cab],hood:[0,base+1.27,end-.43],left:[cw*.5+.17,base+1.18,.1],right:[-cw*.5-.17,base+1.18,.1],tail:[0,base+.99,-end-.24]};
 if(showcase){
  p.mounts={};
  for(const [key,[x,y,z]] of Object.entries(points)){
   p.mounts[key]=[p.x+x*Math.cos(p.a)+z*Math.sin(p.a),p.h+y+.5,p.z+z*Math.cos(p.a)-x*Math.sin(p.a)];
  }
 }
 for(const [k,slot] of Object.entries(p.build.slots)){
  if(!points[slot])continue;
  const [u,v,r]=points[slot],yaw=k==='free'?p.aim-p.a:0;
  b(u,v,r,.68,.19,.68,ink,0,0,1);
  if(k==='free'||k==='front'){
   b(u,v+.2,r,.57,.3,.76,k==='free'?steel:0x66392b,0,0,0,yaw);
   for(const side of k==='front'?[-.15,.15]:[0]){
    const x=u+Math.cos(yaw)*side,z=r-Math.sin(yaw)*side;
    b(x+.72*Math.sin(yaw),v+.21,z+.72*Math.cos(yaw),.15,.15,1.05,ink,0,0,0,yaw);
    b(x+1.21*Math.sin(yaw),v+.21,z+1.21*Math.cos(yaw),.19,.19,.21,p.jam?0xf56b23:trim,0,0,0,yaw);
   }
  }else if(k==='missile'){
   for(const off of [-.16,.16]){
    b(u+off,v+.21,r,.28,1.21,.28,chrome,1.57,0,1);
    b(u+off,v+.21,r+.76,.28,.36,.28,0xff4029,1.57,0,3);
   }
  }else{
   const colors={mine:0xe65721,oil:0x221f23,smoke:0x808594,lure:0xeb48aa,shock:0x36deee,repel:0xffca4e,repair:0x61d083,barrier:0x628cff};
   b(u,v+.17,r,.64,.41,.69,steel);
   b(u,v+.21,r,.68,.19,.74,colors[k]);
   b(u,v+.43,r,.42,.13,.42,ink,0,0,1);
  }
 }
 if(p.blood||hp<.7){
  const r=random(id+22);
  for(let j=0;j<12;j++)b(r()*1.8-.9,base+1.13,end-r()*.95,.18*r()+.05,.03,.19*r()+.07,p.blood?0x77161d:ink);
 }
}
export function zombie(batch,z,t){
 const b=batch.local(z.x,z.host?.91:0,z.z,z.a,z.type===3?1.7:1.12);
 const skin=[0x92ac79,0xbcc479,0x89bb9f,0x91a375,0xe76530,0xc0ad8e][z.type];
 const shirt=[0x585956,0xbb5530,0x445076,0x473b32,0xad2517,0xb1873b][z.type];
 const swing=Math.sin(t*(z.type===1?17:8)+z.phase)*.55;
 b(0,1,0,.58,.75,.38,shirt,.18);
 b(0,1.61,.14,.53,.53,.51,skin,.13,.18);
 b(0,1.82,.1,.54,.16,.53,0x38322d,.13,.18);
 b(0,1.61,.41,.41,.083,.05,0xff652f);
 b(-.08,1.44,.41,.21,.09,.04,0x6a201a);
 for(const s of [-1,1]){
  b(s*.17,.41,0,.21,.77,.24,0x32353a,s*swing);
  const lift=z.throwing==null?0:1-z.throwing;
   b(s*.36,1.18+lift*.46,.32,.18,.81,.2,skin,1.2+s*swing*.4+1.55*lift);
 }
 if(z.type===4)b(0,1,-.28,.58+.13*Math.sin(t*10),.65,.53,0xff9f22,0,0,2);
 if(z.type===5)b(0,2,.07,.32,.32,.26,0xfa481f);
}
