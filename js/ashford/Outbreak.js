import {clamp,dist,locate,along,lastRoads} from './District.js';

export const shops=[
 {x:-14,z:-226,a:Math.PI/2,name:'MERCADO'},
 {x:386,z:-163,a:Math.PI/2,name:'FARMÁCIA'},
 {x:306,z:136,a:0,name:'OFICINA'},
 {x:81,z:-364,a:0,name:'ARMAZÉM'}
];
export const incidents=[
 // center of the road, facing direction, event, side (positive = local +X)
 [50,-108,Math.PI,'wreck',1],[0,-284,Math.PI,'tower',1],
 [177,-300,Math.PI/2,'bus',-1],[350,-288,0,'wreck',1],
 [400,-128,0,'tower',-1],[450,-151,0,'bridge',1],
 [400,-24,0,'bus',-1],[350,75,0,'tower',-1],
 [275,200,-Math.PI/2,'wreck',1],[188,150,-Math.PI/2,'bus',1],
 [50,70,Math.PI,'wreck',-1]
].map(([x,z,a,kind,side])=>({x,z,a,kind,side}));
export function local(o,u,v=0){
 return {x:o.x+Math.cos(o.a)*u+Math.sin(o.a)*v,z:o.z-Math.sin(o.a)*u+Math.cos(o.a)*v};
}
export function initCity(r){
 r.sites=incidents.map(o=>({...o,age:-1,done:false,hit:new Set(),lap:-1}));
 r.nextRaid=12;r.raids=[];r.finale=false;
 r.runners=shops.map((s,i)=>({...s,phase:3*i}));
 for(const runner of r.runners){
  r.horde(local(runner,0,9),6);
  r.zeds.slice(-6).forEach((z,i)=>{
   z.type=i<2?1:0;z.shop=runner;z.slot=i;
   Object.assign(z,local(runner,i-3,4));
  });
 }
}
export function background(r,z,dt){
 const shop=z.shop;
 if(!shop){
  // Wander around the original block instead of waiting for an engine.
  const a=r.time*.53+z.phase;
  const dx=z.homeX+4*Math.sin(a)-z.x,dz=z.homeZ+3*Math.cos(a*.81)-z.z;
  if(!Number.isFinite(dx))return;
  z.a=Math.atan2(dx,dz);
  const f=Math.min(1,dt*1.35/Math.max(.1,Math.hypot(dx,dz)));
  z.x+=dx*f;z.z+=dz*f;
  return;
 }
 const chase=z.slot<2&&shop.out;
 const target=chase?shop.pos:local(shop,(z.slot-2.5)*1.12+Math.sin(r.time+z.phase)*.4,2.1+z.slot%2);
 const d=dist(z,target);
 if(d<.4){z.a=shop.a+Math.PI;return;}
 z.a=Math.atan2(target.x-z.x,target.z-z.z);
 const v=Math.min(d,dt*(chase?5.5:3.3));
 z.x+=Math.sin(z.a)*v;z.z+=Math.cos(z.a)*v;
}
export function startFinale(r){
 if(r.finale)return;
 r.finale=true;r.roads=lastRoads;
 for(const at of [{x:0,z:-100},{x:109,z:-300},{x:400,z:-177},{x:277,z:150}]){
  r.horde(at,at.x===0?32:12);
 }
 r.emit('finale',r.order()[0]);
}
function raid(r,lead){
 const here=locate(lead),e=here.edge;
 const range=clamp(lead.speed*1.38,21,35);
 if(lead.speed<11||lead.wait||lead.ditch||here.s+range+3>e.offset+e.len)return;
 const lane=clamp((lead.z-here.z)*e.dx-(lead.x-here.x)*e.dz,-6,6);
 const at=along(here.route,here.s+range,lane);
 if(r.holes.some(h=>dist(at,h)<7)||r.sites.some(o=>!o.done&&dist(at,o)<15))return;
 const from=along(here.route,here.s+range, lane>0?10:-10);
 r.raids.push({...at,from,age:0,owner:lead.id,a:Math.atan2(at.x-from.x,at.z-from.z)});
 r.emit('warning',lead,{owner:lead.id,text:'Barril! Saia da faixa vermelha'});
 r.nextRaid=r.time+(r.finale?7:12)+r.rand()*5;
}
export function updateCity(r,dt){
 for(const s of r.runners){
  const u=(r.time+s.phase)%12;
  s.out=u<7;
  // Exit one doorway and dash diagonally across to shelter.
  s.pos=local(s,-12+u*3.5,1+u*3.65);
  if(!s.out)continue;
  // Sidestep the car body, even if it is stopped in front of the store.
  for(const p of r.cars){
   if(!p.lives||p.wait||p.ditch||dist(p,s.pos)>4)continue;
   const side=(s.pos.x-p.x)*Math.cos(p.a)-(s.pos.z-p.z)*Math.sin(p.a);
   const shift=(side<0?-1:1)*Math.max(0,2.2-Math.abs(side));
   s.pos.x+=Math.cos(p.a)*shift;s.pos.z-=Math.sin(p.a)*shift;
  }
 }
 const lead=r.cars.find(p=>p.rank===1&&p.lives);
 if(!lead)return;
 if(r.time>=r.nextRaid)raid(r,lead);
 r.raids=r.raids.filter(o=>{
  o.age+=dt;
  if(o.age<1.04)return true;
  if(o.age>2.65)return false;
  for(const p of r.cars){
   if(!p.lives||p.wait||p.ditch||p.shield||p.h>.8||dist(o,p)>2.8)continue;
   p.vx*=.43;p.vz*=.43;p.bounceRate=2;
   r.emit('impact',p,{owner:p.id});return false;
  }
  return true;
 });
 for(const o of r.sites){
  const tower=o.kind==='tower',bridge=o.kind==='bridge',bus=o.kind==='bus';
  if(o.done||bridge&&!r.finale)continue;
  if(o.age<0){
   if(o.lap===lead.lap||lead.wait||lead.ditch||dist(o,lead)>38||dist(o,lead)<12)continue;
   if((o.x-lead.x)*Math.sin(o.a)+(o.z-lead.z)*Math.cos(o.a)<6)continue;
   o.lap=lead.lap;
   if(!r.finale&&r.rand()<.3)continue;
   o.age=0;o.offset=undefined;
   r.emit('alarm',o);
  }
  o.age+=dt;
  if(o.age<1.25)continue;
  if(!o.fired){
   o.fired=true;
   const at=local(o,o.side*7);
   if(!bus)r.emit(tower||bridge?'collapse':'boom',at);
   if(bridge){
    r.holes=[...r.holes,{...at,r:4.7,large:true,lane:-7,dx:0,dz:1}];
    o.done=true;continue;
   }
  }
  const u=o.age-1.25;
  if(bus)o.offset=o.side*(16-u*12);
  for(const p of r.cars){
   if(!p.lives||p.wait||p.ditch||p.shield||p.h>1||o.hit.has(p.id))continue;
   const x=(p.x-o.x)*Math.cos(o.a)-(p.z-o.z)*Math.sin(o.a);
   const z=(p.x-o.x)*Math.sin(o.a)+(p.z-o.z)*Math.cos(o.a);
   const hit=bus?Math.abs(x-o.offset)<5.4&&Math.abs(z)<2.7:
    tower?x*o.side>1&&x*o.side<12&&Math.abs(z)<5.3:u<.55&&Math.hypot(x-o.side*9,z)<8;
   if(!hit)continue;
   o.hit.add(p.id);p.vx*=.39;p.vz*=.39;p.bounceRate=-2.8;
   r.damage(p,bus?9:6,null,bus?'Ônibus':tower?'Desabamento':'Explosão');
   r.emit('impact',p,{owner:p.id});
  }
  if(bus&&u>2.75){o.age=-1;o.fired=false;o.hit.clear();}
  if(!bus&&u>(tower?16:2))o.done=true;
 }
}

export function reserved(o){
 return (Math.abs(o.x)<18&&o.z<-50&&o.z>-150)||
  shops.some(s=>dist(s,o)<10)||
  incidents.some(s=>s.kind==='tower'&&dist(local(s,20*s.side),o)<10);
}
