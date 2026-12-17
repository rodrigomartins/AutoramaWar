import {random} from './District.js';

// Fixed workshop, rotating vehicle on a steel turntable.
export function workshop(batch,t){
 const b=batch.local(0,0,0,0),rng=random(37);
 const black=0x181b1e,iron=0x424548,rust=0x853c25,gold=0xf5a323;
 b(0,-.52,0,42,.35,29,0x383435);
 for(let i=-16;i<=16;i++){
  b(i,2.4,-5,1,6,.22,i%5===0?0x403532:0x343338);
  for(let j=0;j<5;j++)b(i+j*.2-.4,2.3,-4.85,.075,6,.1,iron);
  b(i,.57,-4.73,.99,1.6,.12,i%3?rust:0x6a3728);
  if(i%4===0){
   b(i,2.3,-4.49,.21,6,.23,black);
   b(i,1.36,-4.34,.16,2.65,.17,gold);
   for(let j=0;j<5;j++)b(i,.36+j*.46,-4.24,.17,.19,.04,black,0,-.35);
  }
  for(let j=0;j<11;j++)b(i+rng(),-.32,rng()*11-4,.05+rng()*.33,.018,.12+rng()*.61,rng()<.5?0x282625:0x4c433c,0,0,0,rng()*3);
 }
 b(0,1.94,-4.5,6.6,4.7,.1,black);
 for(let j=0;j<22;j++)b(0,j*.18,-4.4,6.4,.15,.13,0x4c4442);
 for(const side of [-1,1]){
  b(side*3.48,2,-4.1,.36,5,.42,iron);
  b(side*2,3.8,-4,2.8,.12,.17,0xffdb94);
  for(let i=0;i<5;i++){
   b(side*4.45,.17+i*.38,-2.36,1.36,.37,1.36,black,0,0,1);
   b(side*4.45,.36+i*.38,-2.36,.77,.033,.77,0x423930,0,0,1);
  }
  b(side*5.61,.53,-1.24,1.07,1.67,1.07,rust,0,0,1);
  for(let j=0;j<3;j++)b(side*5.61,j*.57,-1.24,1.11,.07,1.11,iron,0,0,1);
  for(let j=0;j<16;j++)b(side*(4+rng()*2),-.19+rng()*.25,-1+rng()*2,.28+rng(),.13,.37,rng()<.5?iron:rust,rng(),rng(),0,rng()*3);
 }
 b(2.23,.54,-3.15,1.55,1.46,.86,0x9b3226);
 for(let j=0;j<5;j++)b(2.23,.03+j*.25,-2.7,1.32,.06,.05,black);
 b(-2.27,1.03,-3.3,1.92,.17,.76,0x855338);
 for(let i=0;i<7;i++)b(-3+i*.25,1.23,-3.39,.14,.35,.15,i%2?rust:iron,0,0,1);
 b(0,-.2,0,7.44,.37,7.44,black,0,0,1);
 b(0,-.086,0,7.16,.16,7.16,0x504e4c,0,0,1);
 for(let i=0;i<40;i++){
  const a=i*Math.PI/20;
  b(Math.sin(a)*3.3,.001,Math.cos(a)*3.3,.29,.012,.16,i%5?0x948977:gold,0,0,0,a);
 }
 for(let i=0;i<45;i++)b(Math.sin(i*31.7)*6,(t*.15+i*.43)%5,Math.cos(i)*4,.012,.018,.012,0xf5cca3);
}

export function destroy(view,e){
 const r=Math.random;
 view.blasts.push({...e,age:0});
 view.marks.push({...e,size:5.7,life:18,a:e.a,color:0x231e1f,scorch:true});
 // Four detached wheels, painted panels and bright fragments with separate inertia.
 for(let i=0;i<52;i++){
  const tire=i<4,panel=i<14;
  const a=e.a+(tire?i*Math.PI/2+.73:r()*6.28),speed=panel?3+r()*6:7+r()*13;
  view.parts.push({...e,y:e.h+1.1,vx:Math.sin(a)*speed+e.vx*.27,vz:Math.cos(a)*speed+e.vz*.27,
   vy:4+r()*(panel?8:13),size:tire?.91:panel?.7+r()*.6:.075,life:panel?3+r()*1.5:.48+r()*.46,
   tire,panel,spin:r()*15-7,color:tire?0x181719:panel?i%3?e.color:0x525052:0xffc14c});
 }
}
export function drawBlast(view,b,e){
 const a=e.age;
 const put=b.local(e.x,e.h,e.z,e.a);
 const rng=random(129);
 if(a<.34){
  const k=1-a/.34;
  for(let i=0;i<28;i++){
   const yaw=i*Math.PI/14,r=(1-k*k)*7;
   put(Math.sin(yaw)*r,.24,Math.cos(yaw)*r,1.26,k*.35,.19,0xffd669,0,0,0,yaw);
  }
 }
 if(a<2.35){
  put(0,.35,0,2,.56,4.1,0x241d1c,.05);
  put(.13,.74,-.32,1.79,.48,1.94,0x312c29,.16,-.09);
 }
 for(let i=0;i<34;i++){
  const yaw=rng()*6.28,r=rng()*2.2,delay=rng()*.3,s=1+rng()*1.9;
  const u=(a-delay)/(i<15?.84:2.4);
  if(u<0||u>=1)continue;
  const f=Math.sin(Math.PI*Math.sqrt(u)),d=s*f;
  const color=i<15?u<.21?0xffef97:u<.55?0xff9419:0xe23a13:u<.31?0x302725:u<.68?0x464044:0x635955;
  put(Math.sin(yaw)*r*(.5+u)+u*u*1.6,.65+u*(i<15?4:8),Math.cos(yaw)*r,d,d*1.23,d,color,a,yaw,2);
 }
}
