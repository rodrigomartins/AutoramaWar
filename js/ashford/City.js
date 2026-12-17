import {reserved} from './Outbreak.js';
import {blockade} from './StreetArt.js';
import {nearest,streets,trialStreets,trialRoad,corners,blocks,shortcuts,gates,random,ramp} from './District.js';

const houses=[],wrecks=[];
const r=random(8411);
const walls=[0x915443,0xaa8870,0x806253,0x827969,0x635654,0x776b56,0x666961];
for(let x=-60;x<=510;x+=10)for(let z=-410;z<=260;z+=10){
 const p={x,z},d=nearest(p).d;
 if(d<18||d>64||reserved(p))continue;
 if(r()<.18){wrecks.push({...p,a:r()*6});continue;}
 const district=z<-250?(x>260?'hospital':'market'):z>100&&x>190?'shop':'station';
 const palette={hospital:[0xa2a298,0x829398],market:[0x954926,0x9c663a],shop:[0x606d68,0x655a49],station:walls};
 const colors=palette[district];
 houses.push({...p,district,h:4+Math.floor(r()*(district==='shop'?2:4))*3,c:colors[Math.floor(r()*colors.length)],damage:r(),seed:r()*4000});
}
const ash=0x323336,tar=0x45454a;
export function city(batch,p,time,showcase,next,trial=false){
 const put=batch.put.bind(batch);
 const near=(o,d=64)=>Math.abs(o.x-p.x)<d&&Math.abs(o.z-p.z)<d;
 put(p.x,-.42,p.z,210,.32,210,0x716659);
 if(!trial&&!showcase){
  for(const corner of corners)if(near(corner))put(corner.x,-.19,corner.z,24,.29,24,tar);
  for(const o of blocks)if(near(o)){
   put(o.x,-.21,o.z,24,.3,11,tar,o.a);
   blockade(batch,o,time);
  }
  for(const {edge} of shortcuts)if(near(edge.a)){
   const b=batch.local(edge.a.x,0,edge.a.z,Math.atan2(edge.dx,edge.dz));
   for(const side of [-1,1]){
    for(let i=0;i<5;i++)b(side*8,.042,12+i*2,2.1,.035,.94,0xec5627,0,0,0,-side*.5);
    b(side*10,1.3,14,.2,2.6,.2,ash);
    b(side*10,2.72,14,.68,.68,.68,0xff531e,0,0,2);
   }
  }
 }
 for(const s of trial?trialStreets:streets){
  if(!near(s,90))continue;
  const b=batch.local(s.x,0,s.z,Math.atan2(s.dx,s.dz));
  const rng=random(s.x*23+s.z*41);
  const len=s.length||50;
  b(0,-.17,0,24,.29,len,tar);
  for(const sign of [-1,1]){
   b(sign*5,-.006,0,.065,.016,len,ash);
   b(sign*.19,.01,0,.12,.02,len,0xc7994e);
   b(sign*9.9,.005,0,.13,.02,len,0xd1c2a3);
   for(let j=1-len/2;j<len/2;j+=4){
    b(sign*5,.01,j,.125,.02,1.92,0xb7b2a1);
    const x=s.x+s.dx*j+s.dz*sign*13,z=s.z+s.dz*j-s.dx*sign*13;
    if(trial||nearest({x,z}).d>11.8){
     b(sign*13,.035,j,2.4,.21,3.94,0x8b8175);
     b(sign*11.77,.04,j,.22,.24,3.92,Math.floor(j/4)%2?0x726459:0xafa494);
    }
   }
  }
  if(s.dx&&s.dz){
   for(const side of [-1,1])for(let i=-Math.floor((len/2-11)/4);i*4<=len/2-11;i++){
    b(side*11.85,.44,i*4,1,.85,3.8,0x514b47);
    b(side*11.85,.91,i*4,1.05,.14,3.8,i%2?0xf9cb44:0x19191c);
   }
  }
  for(let i=0;i<94;i++){
   const x=rng()*22-11,z=(rng()-.5)*len;
   b(x,.012,z,rng()*.28+.04,.015,.15+rng()*.65,rng()<.5?0x545356:0x393a3c,0,0,0,rng()*3);
  }
  for(let j=-1;j<=1;j++){
   b(j*5,.008,2-len/2,3.2,.015,.4,0xb6ab95);
   for(const sign of [-1,1])b(j*5+sign*.21,.02,4-len/2,.15,.02,1,0xbaa98c,0,0,0,sign*.55);
  }
  // Fractured asphalt and rubble along both shoulders.
  for(let i=0;i<7;i++){
   const sx=(rng()<.5?1:-1)*(8+rng()*3),sz=(rng()-.5)*(len-10);
   b(sx,.019,sz,.093,.025,2.4,0x2d3034,0,0,0,.68);
   b(sx+.51,.019,sz+1.6,.083,.025,1.52,0x2d3034,0,0,0,-.38);
   b(Math.sign(sx)*11.24,.15,sz,.4+rng(),.2+rng()*.49,.72,0x63544a,.12,rng(),2);
  }
 }
 for(const h of houses){
  if(showcase||!near(h)||trial&&nearest(h,trialRoad).d<18)continue;
  // Cut away walls in the strip between the player and the camera.
  const u=h.x-p.x,v=h.z-p.z;
  const cut=u+v>0&&Math.abs(u-v)<23&&u+v<39;
  const height=cut?1:h.h;
  const b=batch.local(h.x,0,h.z,0);
  const rand=random(h.seed);
  b(0,height/2,0,9.8,height,9.8,h.c);
  b(0,height,0,10,.37,10,0x534d48);
  if(cut)continue;
  for(let floor=1.8;floor<height;floor+=3){
   for(let j=-3;j<=3;j+=2){
    const dark=rand()<.84?0x242c32:0xae6936;
    b(j,floor,4.92,1.23,1.54,.12,dark);
    b(4.92,floor,j,.12,1.54,1.23,dark);
    b(j,floor-.79,4.96,1.52,.13,.18,0x594a44);
    b(4.96,floor-.79,j,.18,.13,1.52,0x594a44);
   }
  }
  if(h.damage>.43){
   for(let j=0;j<7;j++){
    const y=rand()*2;
    b(rand()*8-4,height+y*.5,4.6,1,y,.6,h.c,0,.2*rand());
    b(rand()*8-4,height+.4,rand()*8-4,2,rand()*2,1.4,0x524a42,rand(),rand(),2);
   }
  }else{
   b(1,height+.56,-2,3,1.2,2,0x6a685f);
   b(1,height+1.23,-2,1.4,.17,1.4,ash,0,0,1);
   b(-3,height+1,2,.61,2,.62,0x733e29);
  }
  if(h.district==='hospital'&&h.damage<.42){
   for(const [w,d] of [[.82,3],[3,.82]]){
    b(0,3.2,5.08,w,d,.18,0xcd3120);
    b(5.08,3.2,0,.18,d,w,0xcd3120);
   }
  }else if(h.district==='shop'){
   for(let j=0;j<7;j++){
    b(0,.27+j*.46,5.03,7.8,.42,.3,0x3d4746);
    b(5.03,.27+j*.46,0,.3,.42,7.8,0x3d4746);
   }
   b(0,3.41,5.07,8.5,.27,.39,0xde8b2e);
  }else if(h.damage<.28||h.district==='market'){
   b(0,3.13,5.32,9,.27,1.7,0x9c3826,-.17);
   b(5.32,3.13,0,1.7,.27,9,0x9c3826,0,.17);
   if(h.district==='market')for(let j=-4;j<5;j+=2){
    b(j,3.18,5.32,.81,.26,1.75,0xeacf97,-.17);
    b(5.32,3.18,j,1.75,.26,.81,0xeacf97,0,.17);
   }
  }
 }
 for(const w of wrecks){
  if(showcase||!near(w)||trial&&nearest(w,trialRoad).d<16)continue;
  const b=batch.local(w.x,0,w.z,w.a);
  b(0,.59,0,2.2,1,4.8,0x863e26);b(0,1.3,-.23,1.87,.74,2.48,0x282528);
  b(0,1.68,-.23,1.98,.11,2.5,0x673526);
  for(const s of [-1,1])for(const d of [-1,1])b(s,.4,d*1.52,.78,.4,.78,ash,0,1.57,1);
  if(w.a>3)fire(batch,w.x,w.z,time);
 }
 for(const [i,g] of gates.entries()){
  if(trial||!near(g,86))continue;
  const b=batch.local(g.x,0,g.z,Math.atan2(g.dx,g.dz));
  for(let j=-11;j<=11;j++)for(let row=0;row<2;row++)
   b(j,.039,row-.5,1,.04,1,(j+row)%2?ash:i===4?0xe9e0ca:0xd19a39);
  for(const s of [-1,1]){
   b(s*11,3,0,.52,6,.52,ash);
   for(let k=0;k<5;k++)b(s*11,.38+k,0,.58,.45,.58,0xffac20);
   b(s*11,5.9,0,.93,.9,.93,next===i?0xffdb4d:0xc85321);
   for(let k=0;k<3;k++)b(s*10,.07,-3-k*1.8,1.75,.05,.79,0xffaf26,0,0,0,-s*.44);
  }
 }
 if(near(ramp)){
  const b=batch.local(ramp.x,0,ramp.z,Math.PI/2);
  b(0,.42,-3,8,.35,6.1,ash,-.17);
  for(const s of [-1,1])for(let i=0;i<3;i++)b(s*1.2,1-i*.27,-1-i*1.5,2.9,.12,.5,0xffb019,-.17,0,0,-s*.44);
 }
 if(!showcase&&near({x:-17,z:-10})){
  const b=batch.local(-17,0,-10,0);
  for(const s of [-1,1])for(const j of [-1,1])b(s*2.7,6,j*2.7,.32,12,.32,ash);
  b(0,14,0,8,6,8,0xaa6440,0,0,1);
  for(const y of [11,14,17])b(0,y,0,8.3,.32,8.3,ash,0,0,1);
 }
 if(showcase){
  for(const s of [-1,1]){
   fire(batch,3*s,4,time);
   put(s*3,.54,4,1.17,1.09,1.17,0x7d3528,0,0,1);
  }
 }
}
export function fire(batch,x,z,time){
 for(let j=0;j<6;j++){
  const t=(time*1.6+j/6)%1;
  batch.put(x+Math.sin(j*3+t)*.46,.92+t*2,z+Math.cos(j*2)*.34,1-t*.58,1.7-t,1-t*.56,
   j%2?0xff711a:0xffb128,t,t,0,2);
 }
}
export function object(batch,o){
 const b=batch.local(o.x,0,o.z,o.angle);
 switch(o.kind){
  case 'lamp':
   b(0,2.34,0,.14,4.68,.14,ash);b(.48,4.68,0,1.14,.2,.3,ash);b(.84,4.54,0,.57,.13,.29,0xffdc83);break;
  case 'bin':
   b(0,.56,0,1.49,1.12,1,0x3c574a);b(0,1.17,0,1.62,.16,1.11,ash);break;
  case 'glass':
   b(0,1.1,0,2,2.2,.15,0x759698);b(0,2.2,0,2.24,.35,.37,0x95432b);break;
  default:
   for(const s of [-1,1])b(.84*s,.72,0,.12,1.44,.15,ash);
   for(const y of [.5,1.1])b(0,y,0,2,.33,.23,o.kind==='gate'?0xffa623:0xb08654);
 }
}
