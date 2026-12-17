import {clamp,dist} from './District.js';
import {local,shops} from './Outbreak.js';
import {zombie} from './Models.js';
import {fire} from './City.js';

function civilian(b,x,y,z,a,t,running){
 const put=b.local(x,y,z,a,1.18),swing=running?Math.sin(t*16)*.88:.05;
 put(0,1.04,0,.61,.8,.42,0x039fbb,.21);
 put(0,1.14,-.23,.5,.5,.27,0xd18c2d,.18);
 put(0,1.63,.19,.5,.52,.5,0xc98458);
 put(0,1.86,.18,.56,.18,.58,0x33231f);
 put(0,1.73,0,.56,.32,.19,0x33231f);
 put(0,1.27,.23,.57,.11,.08,0xffea99);
 for(const dir of [-1,1]){
  put(dir*.17,.42,.12,.23,.83,.26,0x1d394f,dir*swing);
  put(dir*.39,1.12,.07,.17,.69,.21,0x0dc1c0,-dir*swing);
  put(dir*.39,1.06,.36,.19,.46,.2,0xdf9c65,1.65-dir*swing);
 }
}
function shelter(view,b,s,t){
 const put=b.local(s.x,0,s.z,s.a);
 put(0,2.4,-1.7,10,4.8,3.8,0x814636);
 put(0,1.67,.24,7.7,3.34,.19,0x253138);
 put(0,1.7,.35,6.6,2.36,.1,0x885137);
 for(const j of [-3,0,3])put(j,1.62,.49,.15,3.2,.23,0x1c242c);
 const at=local(s,1.55,.59);
 civilian(b,at.x,.52,at.z,s.a,t,false);
 for(const dir of [-1,1])put(0,1.35+dir*.41,.96,7.6,.24,.14,0xb48758,0,dir*.14);
 for(let i=-5;i<=5;i++)put(i,3.46,.57,.97,.22,1.6,i%2?0xffead1:0xef5128,.21);
 put(0,4.55,.36,9.3,.24,.21,0xffc442);
 view.label(s.x,4.12,s.z,s.name,'#ffdea6','#492522',11);
}
function incident(view,b,o,t){
 const put=b.local(o.x,0,o.z,o.a);
 const side=o.side,u=o.age-1.25,warning=o.age>=0&&u<0;
 if(warning){
  const bus=o.kind==='bus';
  const red=Math.sin(t*17)>0?0xff4a23:0x912014;
  for(let i=0;i<6;i++)put(bus?0:6*side,.07,i*1.55-4, bus?23:10,.055,.59,red,0,0,0,.08);
  const title={wreck:'EXPLOSÃO',tower:'DESABAMENTO',bus:'ÔNIBUS',bridge:'PONTE CEDENDO'};
  view.label(o.x,3.9,o.z,title[o.kind],'#fff','#b7331d',12);
 }
 if(o.kind==='tower'){
  const f=clamp((u+.58)*1.62,0,1)**2;
  if(o.done){
   put(19*side,1.3,0,10,2.6,10,0x765648);
   for(let j=0;j<20;j++)put(side*(13+2*Math.sin(j)),.36,Math.cos(j*11)*4,1.8,1.4,2,0x67584f,j,j*.3,2);
   return;
  }
  for(let j=0;j<4;j++){
   const h=(j+.5)*3.2,shift=f*(j+1)*3.1;
   const a=side*f*.83,x=side*(20-shift),y=h*(1-f)+1.55;
   put(x,y,0,9.4,3.23,9.7,j%2?0x9e6852:0x986047,0,a);
   put(x,y+1.5,0,9.7,.22,10,0x523e36,0,a);
   for(let i=-3;i<=3;i+=2){
    put(x-side*4.74,y,i,.1,1.8,1.32,0x293339,0,a);
    put(x+i,y,4.92,1.3,1.8,.12,0x293339,0,a);
   }
  }
  if(f>0)for(let j=0;j<26;j++){
   const k=Math.sin(j*73);
   put(side*(15-9*f+4*k),.52+Math.abs(k)*.47,Math.cos(j*11)*4,1.8,1.7,2,j%2?0x8e715a:0x635658,j,j*.3,2);
   if(u<1.6)put(side*(14-8*f+k*4),1+f*(1+u*2),Math.cos(j*41)*4,2+f,2+f,2+f,0x927d6d,j,t,2);
  }

 }else if(o.kind==='wreck'){
  const x=side*9;
  put(x,.62,0,2.3,.96,4.86,o.fired?0x272326:0x98632d);
  put(x,1.31,-.27,2,.77,2.72,0x2d3132);
  for(const d of [-1,1])for(const w of [-1,1])put(x+w,.43,d*1.49,.78,.46,.78,0x18181b,0,1.57,1);
  if(warning||o.fired){
   const at=local(o,x,1.4);fire(b,at.x,at.z,t);
  }
 }else if(o.kind==='bus'&&o.age>=0){
  const x=o.offset??side*16;
  put(x,1.63,0,8.7,2.92,2.77,0xe99522);
  put(x,3.1,0,8.8,.22,2.9,0xede0c1);
  for(const d of [-1,1]){
   put(x,1,d*1.41,8.7,.17,.06,0x141619);
   for(let i=-3;i<=3;i++)put(x+i,2.25,d*1.41,.84,1.17,.09,0x2b3135);
   for(const w of [-1,1])put(x+2.96*w,.6,1.22*d,1.26,.59,1.26,0x171719,1.57,0,1);
  }
  put(x-side*4.39,2.17,0,.1,1.36,2.48,0x37454c);
 }else if(o.kind==='bridge'){
  for(const d of [-1,1])for(let i=-11;i<12;i+=2)put(d*11.7,.65,i,.52,1.27,1.98,i%4===1?0xe7942c:0x62615e);
  if(!o.done)for(let i=-4;i<=4;i++)put(7,.052,i,9,.045,.93,0x565152);
 }
}
export function streetLife(view,r,p,t){
 const b=view.batch;
 for(const s of shops)if(dist(p,s)<51)shelter(view,b,s,t);
 for(const s of r.runners)if(s.out&&dist(p,s.pos)<55) civilian(b,s.pos.x,0,s.pos.z,s.a+.765,t,true);
 for(const o of r.sites)if(dist(p,o)<60)incident(view,b,o,t);
 for(const o of r.supply){
  if(o.used.has(p.id+8*p.lap)||dist(p,o)>46)continue;
  const put=b.local(o.x,0,o.z,t*1.95),h=1.38+Math.sin(t*4)*.26;
  put(0,.1,0,3.3,.08,3.3,0x612880,0,0,1);
  put(0,h,0,1.56,1.56,1.56,0xb34bff,.48,.72);
  for(const d of [-1,1])put(0,h+d*.54,0,1.62,.14,1.62,0xffdcff,.48,.72);
  view.label(o.x,3.12,o.z,'?','#fff','#7126a9',16);
 }
 if(dist(p,{x:0,z:-100})<104){
  const put=b.local(0,0,-100,0);
  put(0,-.17,0,24,.29,100,0x38353a);
  for(let j=-47;j<48;j+=4){
   for(const d of [-1,1])put(d*11,.38,j,.73,.75,3.9,j%8===1?0xff932d:0x50443e);
   if(p.lap>=2)for(const d of [-1,1])put(d*1.1,.04,j,2.8,.05,.38,0xff6641,0,0,0,-d*.55);
  }
  if(p.lap<2){
   for(const end of [-1,1])for(let j=-10;j<=10;j+=2)put(j,1.64,end*37,2,3.28,3,j%4?0x514b47:0x856353);
  }else if(p.next===0&&p.z>-80)view.label(0,3.6,-62,'TÚNEL • −71 m','#fff','#a62b17',12);
 }
 for(const o of r.raids){
  if(dist(o,p)>58)continue;
  const f=clamp((o.age-.22)/.82,0,1);
  zombie(b,{...o.from,type:3,a:o.a,phase:0,throwing:clamp(o.age/.4,0,1)},t);
  for(const side of [-1,1]){
   const at={x:o.from.x+side*Math.cos(o.a)*1.6,z:o.from.z-side*Math.sin(o.a)*1.6};
   zombie(b,{...at,type:0,a:o.a,phase:side},t);
  }
  const put=b.local(o.x,0,o.z,o.a);
  const radius=2.8+(1-f)*1.7;
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8;
   put(radius*Math.sin(a),.12,radius*Math.cos(a),1,.08,.28,0xff3720,0,0,0,a);
  }
  const x=o.from.x+(o.x-o.from.x)*f,z=o.from.z+(o.z-o.from.z)*f;
  const y=3.45-2.55*f+4.4*Math.sin(f*Math.PI);
  b.put(x,y,z,1.44,1.78,1.44,0xe94c23,o.a,0,0,1);
  for(const d of [-1,1])b.put(x,y+d*.56,z,1.51,.19,1.51,0x352e30,o.a,0,0,1);
 }
}
