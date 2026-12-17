import {routes,along,dist,clamp,locate,wrap,nearest} from './District.js';

// All variants of a sector share its reference length for gap estimates.
const marks=[0];
for(const [r] of routes)marks.push(marks.at(-1)+r.length);
function distance(p){
 const part=p.progress-p.lap*5-p.next;
 return p.lap*marks[5]+marks[p.next]+part*routes[p.next][0].length;
}
export const powerNames={pulse:'Pulso',patch:'Socorro',rush:'Arrancada',ghost:'Fantasma',storm:'Tempestade'};
export function drawPower(rank,count,gap,roll){
 const trailing=rank>1&&((rank-1)/Math.max(1,count-1)>.55||gap>85);
 if(rank===1)return roll<.72?'pulse':'patch';
 if(trailing)return roll<.45?'storm':roll<.8?'ghost':'rush';
 return roll<.4?'rush':roll<.65?'patch':roll<.9?'pulse':'ghost';
}
export function supply(){
 // Each pilot gets one draw per row per lap.
 return [[0,0,29],[1,0,30],[1,0,206],[1,1,160],[2,0,78],[3,0,113],[4,0,32]]
 .map(([i,j,s])=>({...along(routes[i][j],s),section:i,used:new Set()}));
}
export function updatePack(r){
 const order=r.order().filter(q=>q.lives);
 if(!order.length)return;
 const lead=distance(order[0]);
 for(const [i,p] of order.entries()){
  p.rank=i+1;p.field=order.length;
  p.gap=Math.max(0,lead-distance(p));
  p.assist=clamp((p.gap-26)/135,0,1);
  p.draft=false;
  if(p.speed<9||p.wait||p.ditch)continue;
  const dx=Math.sin(p.a),dz=Math.cos(p.a);
  for(const q of order){
   if(q===p||q.wait||q.ditch||q.speed<10||Math.abs(wrap(q.a-p.a))>.5)continue;
   const x=q.x-p.x,z=q.z-p.z,forward=x*dx+z*dz;
   if(forward>3&&forward<23&&Math.abs(x*dz-z*dx)<2.9){p.draft=true;break;}
  }
 }
}
export function collectPower(r,p){
 if(p.power)return;
 for(const box of r.supply){
  if(box.section!==p.next||box.used.has(p.id+8*p.lap)||dist(p,box)>5.6)continue;
  box.used.add(p.id+8*p.lap);
  p.power=drawPower(p.rank,p.field,p.gap,r.rand());
  r.emit('prize',p,{owner:p.id,text:powerNames[p.power]+'  •  C / ↓'});
  return;
 }
}
export function activate(r,p){
 const k=p.power;
 if(!k)return;
 p.power=null;
 if(k==='patch'){
  p.hp=Math.min(p.driver.hp,p.hp+28);p.jam=0;p.nitro=Math.min(100,p.nitro+25);
 }else if(k==='pulse'){
  p.repel=3;
  for(const z of r.zeds)if(!z.dead&&(z.host===p||dist(p,z)<8))r.splat(z,p);
 }else{
  p.surge=k==='storm'?5:k==='ghost'?3.5:2.6;
  if(k!=='rush')p.shield=Math.max(p.shield,p.surge);
  if(k==='storm'){p.hp=Math.min(p.driver.hp,p.hp+25);p.jam=0;}
 }
 r.emit('power',p,{owner:p.id,text:powerNames[k]+'!'});
}
export function finesse(r,p,drift,steer,dt){
 if(drift&&Math.abs(steer)>.3&&p.speed>10&&!p.h)p.charge+=dt;
 else if(!drift){
  if(p.charge>.36&&!p.h&&p.speed>6){
   p.surge=Math.max(p.surge,Math.min(1.25,p.charge*1.35));
   r.emit('skill',p,{owner:p.id,text:'Derrapagem • impulso'});
  }
  p.charge=0;
 }
 if(p.nearDelay||p.speed<16||p.h)return;
 for(const h of r.holes){
  const d=dist(p,h)-h.r;
  if(d>.15&&d<1.6&&Math.abs((h.x-p.x)*Math.sin(p.a)+(h.z-p.z)*Math.cos(p.a))<.4){
   p.nitro=Math.min(100,p.nitro+12);p.nearDelay=1;
   r.emit('skill',p,{owner:p.id,text:'Por um fio! +12 nitro'});break;
  }
 }
}
// Rejoin just behind the incident, never past a gate.
export function rejoin(r,p){
 const here=locate(p);
 if(here.d>11||here.s<50)return null;
 for(const back of [10,16,24]){
  const s=here.s-back,road=here.route;
  const edge=nearest(along(road,s),road.edges).edge;
  for(const lane of [0,5,-5]){
   const at=along(road,s,lane);
   if(r.holes.some(h=>dist(h,at)<h.r+2)||r.cars.some(q=>q!==p&&q.lives&&!q.wait&&dist(q,at)<4))continue;
   return {...at,a:Math.atan2(edge.dx,edge.dz)};
  }
 }
}
