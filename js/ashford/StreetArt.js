import {random} from './District.js';

export const pickupStyle={
 ammo:{ink:'#241702',light:'#ffca43',symbol:'III',color:0xffae17},
 boost:{ink:'#001931',light:'#57edff',symbol:'»',color:0x00c5ff},
 repair:{ink:'#123123',light:'#7fff94',symbol:'✚',color:0x23ed72}
};

export function pickup(batch,o,t){
 const style=pickupStyle[o.kind],c=style.color;
 const y=.17+.12*Math.sin(3*t+o.x);
 const b=batch.local(o.x,y,o.z,Math.PI/4+.22*Math.sin(t*1.6));
 const steel=0x303139,white=0xfffaeb;
 const ring=batch.local(o.x,.052,o.z,t*.5);
 for(let j=0;j<8;j++){
  const a=j*Math.PI/4;
  ring(Math.sin(a)*1.51,0,Math.cos(a)*1.51,.85,.025,.14,c,0,0,0,a);
 }
 if(o.kind==='ammo'){
  // Wide olive chest with corner guards and three raised gold bars.
  b(0,.5,0,2.24,.88,1.42,0x555329);
  b(0,1,0,2.38,.22,1.51,0x797645);
  for(const s of [-1,1])b(s*.89,.61,0,.19,1.14,1.58,steel);
  for(let i=-1;i<=1;i++){
   b(i*.44,.61,.74,.24,.68,.09,c);
   b(i*.44,1.15,0,.26,.12,1.04,c);
  }
 }else if(o.kind==='boost'){
  // Twin cyan bottles, narrow necks and a white band.
  for(const s of [-1,1]){
   const u=s*.4;
   b(u,.89,0,.76,1.57,.76,0x0463c8,0,0,1);
   b(u,1.64,0,.72,.54,.72,c,0,0,2);
   b(u,1.99,0,.38,.32,.38,steel,0,0,1);
   for(const h of [.22,.88,1.46])b(u,h,0,.82,.16,.82,h===.88?white:c,0,0,1);
  }
  b(0,2.14,0,1.27,.1,.24,c);
 }else{
  // A solid cross is legible even with the overhead label disabled.
  b(0,.29,0,1.4,.36,.83,0x155c3a);
  for(const [w,h] of [[1.94,.76],[.76,1.94]]){
   b(0,1.18,0,w,h,.7,0x138848);
   b(0,1.18,.37,w-.18,h-.18,.13,white);
   b(0,1.18,.46,w-.34,h-.34,.1,c);
  }
 }
}

// Concentric shelves fake depth on the unbroken asphalt mesh. The car
// physically sinks below that surface while awaiting recovery.
export function potholeArt(batch,h){
 const b=batch.local(h.x,0,h.z,0);
 const rng=random(h.x*79+h.z*13),r=h.r,large=h.large;
 const layers=large?[0x85745f,0x4c3f37,0x241e20,0x09090d]:[0x71675c,0x393336,0x221f21];
 layers.forEach((col,i)=>{
  const size=r*(2.14-i*.24);
  b(0,.063+i*.019,0,size,.016,size,col,0,0,1);
 });
 const n=large?23:12;
 for(let j=0;j<n;j++){
  const a=j*Math.PI*2/n,s=Math.sin(a),c=Math.cos(a);
  const rad=r*(.97+rng()*.16);
  b(s*rad,.086,c*rad,large?.86:.56,.11+rng()*(large?.42:.15),.3+rng()*.47,
   j%3?0x595353:0x91806b,rng()*.42,rng()*.14,0,a);
  if(j%3===0){
   b(s*(r+.62),.041,c*(r+.62),.12,.025,1.38,0x211e21,0,0,0,a+.27);
   if(large)b(s*(r+1.24),.052,c*(r+1.24),.88,.03,.24,0xff6826,0,0,0,a);
  }
 }
 if(large){
  // Broken utility pipes jut out of the lip.
  for(const s of [-1,1]){
   b(s*2.94,.2,.91,.24,1.5,.24,0x86412d,.19,s*1.26,1);
   b(s*2.94,.23,1.39,.14,1.18,.14,0x7d736d,.22,s*1.31,1);
  }
 }
}

export function blockade(batch,o,t){
 const b=batch.local(o.x,0,o.z,o.a);
 const rng=random(o.x*3+o.z);
 const rust=0x99492c,black=0x222226,metal=0x56545a;
 // Three silhouettes: a burned bus, a collapsed building and a cargo pile.
 if(o.style===0){
  b(0,1.57,1.4,12.7,2.6,2.82,0xb05e22,0,.05);
  b(0,2.88,1.4,12.92,.26,2.96,metal,0,.05);
  for(let j=-5;j<=5;j++)b(j,2+j*.05,-.04,.83,1.05,.11,black);
  for(const s of [-1,1])b(s*4.4,.61,.04,1.46,.65,1.46,black,1.57,0,1);
  for(let i=0;i<5;i++){
   const k=(i*.2+t*.58)%1;
   b(-3+k,3+k*3,1,1+k,1+k,1+k,0x423e3e,k,t,2);
  }
 }else if(o.style===1){
  for(let i=0;i<32;i++){
   const x=rng()*16-8;
   b(x,.45+rng()*(3-Math.abs(x)*.27),1+rng()*3,1+rng()*3,1+rng()*2,1.8,
    [0x807064,0x665c56,0x554d49][i%3],rng(),rng(),2);
  }
  b(-2,2.1,1,11,1.15,2.3,0x999084,0,-.34);
  b(3,2.6,.6,9,.3,.44,rust,0,.41);
 }else{
  for(const s of [-1,1]){
   const x=s*5;
   b(x,1.42,1.7,9.82,2.8,3,s===1?rust:0x35565c);
   for(let j=-6;j<=6;j++)b(x+j*.72,1.4,.13,.11,2.67,.2,metal);
  }
  b(1,3.54,2.1,10.6,1.48,2.2,0x71442d,0,.13);
 }
 for(let i=0;i<22;i++)b(rng()*23-11.5,.34,rng()*2.2,1+rng(),.58+rng(),1.14,metal,rng(),rng(),2);
 for(const side of [-1,1]){
  b(side*8,.58,-.38,6.6,1.17,.92,0x85817c);
  for(let i=-2;i<=2;i++)b(side*8+i*1.17,.69,-.88,.45,.81,.1,black,0,o.direction*.4);
 }
 // High-contrast direction chevrons face the approaching car.
 b(0,1.04,-.76,9,1.72,.22,black);
 for(let i=-2;i<=2;i++)for(const s of [-1,1])
  b(i*1.76,1.04+s*.33,-.91,1.02,.29,.12,0xffb211,0,-s*o.direction*.79);
}
