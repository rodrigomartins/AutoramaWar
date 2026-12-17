import {supply,updatePack,collectPower,activate,finesse,rejoin} from './Pack.js';
import {initCity,updateCity,startFinale,background} from './Outbreak.js';
import {resetChassis,suspension,roadContact,rescue} from './Chassis.js';
import {preset,stats,capacity} from './Build.js';
import {drivers,clamp,dist,wrap,random,gates,pathsFor,nearest,along,locate,crossed,width,ramp,events,items,props,streets,roads,trialRoad,holes,trialHoles,shortcuts} from './District.js';

export const step=1/60;
export const types=['Comum','Corredor','Saltador','Gigante','Explosivo','Gritador'];
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const active=p=>p.lives>0 && p.wait<=0 && !p.ditch;
const cooldowns={free:.16,front:.105,rear:.85,missile:1.2,utility:1.4};
const timerKeys=['missile','utility','slip','repel','comboTime','wait','shield','free','front','rear','jam','blood','hit','stun','revenge','boosting','skid','warning','surge','nearDelay'];

function restore(p,x,z,a){
 resetChassis(p);
 Object.assign(p,{x,z,a,vx:0,vz:0,h:0,vy:0,speed:0,hp:p.driver.hp,
  charge:0,surge:0,nearDelay:0,shake:0,shield:0,stuck:0,free:0,front:0,rear:0,jam:0,blood:0,hit:0,stun:0,
  revenge:0,boosting:0,skid:0,warning:0,missile:0,utility:0,slip:0,repel:0,comboTime:0,combo:0,nitro:75,aim:a,cling:0});
}
function entrant(build,i){
 const driver=stats(build);
 const stock={...build.ammo};

 const p={driver,build,stock,bounty:0,hordes:0,
  get ammo(){return Object.values(driver.actions).reduce((n,k)=>n+stock[k],0);},
  id:driver.id,lives:3,wait:0,next:0,lap:0,progress:-i*.001,
  assist:0,power:null,grudge:null,personal:0,bestCombo:0,kills:0,zombies:0,lane:(i%4-1.5)*3,choice:0,death:0};
 restore(p,p.lane,5+Math.floor(i/4)*7,Math.PI);
 return p;
}
export class Race {
 constructor(selected=0,seed=1,{build=preset(selected),difficulty=1,trial=false,rival=null,boss=false}={}){
  this.seed=seed;
  this.rand=random(seed);
  this.roads=trial?trialRoad:roads;
  this.holes=trial?trialHoles:holes;
  this.trial=trial;this.difficulty=difficulty;
  const opponents=drivers.filter(d=>d.id!==selected).map(d=>preset(d.id,difficulty));
  if(boss&&rival!=null&&rival!==selected){
   const slot=opponents.findIndex(b=>b.id===rival);
   if(slot>=0)opponents[slot]=preset(rival,2);
  }
  this.cars=[build,...opponents].map(entrant);
  this.rival=rival;this.boss=boss;
  this.supply=trial?[]:supply();this.raids=[];this.sites=[];this.runners=[];
  this.traps=[];
  this.time=0; this.ended=null; this.fx=[]; this.shots=[]; this.zeds=[];
  this.props=props.map(o=>({...o,broken:false}));
  this.items=items.map(o=>({...o,delay:0}));
  this.event=null; this.nextEvent=22+this.rand()*10;
  this.lastEvent=-1;
  if(trial){
   this.nextEvent=Infinity;
   const player=this.cars[0];
   for(const k of Object.keys(player.stock))player.stock[k]=capacity(build,k);
   this.cars=this.cars.slice(0,4);
   this.cars.forEach((p,i)=>{
    p.dummy=i>0;
    restore(p,[0,4,-5,4][i],[4,-23,-76,-150][i],Math.PI);
    p.home={x:p.x,z:p.z};
   });
   this.props=[-32,-55,-112,-132].map((z,i)=>({x:i%2?3:-3,z,kind:i%2?'fence':'bin',angle:0}));
   this.items=['ammo','boost','repair','ammo'].map((kind,i)=>({x:0,z:-10-i*48,kind,delay:0}));
   for(const z of [-46,-91,-174])this.horde({x:0,z},8);
   return;
  }
  for(const shortcut of shortcuts)this.horde(shortcut.horde,16);
  for(const s of streets){
   const lane=this.rand()<.5?7:-7;
   this.horde({x:s.x-lane*s.dz,z:s.z+lane*s.dx},3+Math.floor(this.rand()*4));
  }
  initCity(this);
 }
 horde(at,n){
  for(let i=0;i<n;i++){
   const k=this.rand();
   const type=k<.56?0:k<.72?1:k<.84?2:k<.9?3:k<.95?4:5;
   const near=nearest({x:at.x+this.rand()*12-6,z:at.z+this.rand()*12-6},this.roads);
   this.zeds.push({x:near.x+(at.x-near.x)*.65+this.rand()*5-2.5,
    z:near.z+(at.z-near.z)*.65+this.rand()*5-2.5,type,a:this.rand()*6,delay:0,dead:0,phase:this.rand()*6,homeX:near.x,homeZ:near.z});
  }
 }
 emit(kind,p,extra={}){
  this.fx.push({kind,x:p.x,z:p.z,...extra});
 }
 order(){
  return [...this.cars].sort((a,b)=>!a.lives||!b.lives ?
   Math.sign(b.lives)-Math.sign(a.lives)||b.death-a.death : b.progress-a.progress);
 }
 choose(p){
  if(pathsFor(p).length===1)return 0;
  if(p.next===0)return +(p.hp>38&&this.rand()<(p.rank===1?.46:.82));
  let chance=[.48,.55,.9,.42,.25,.35,.82,.6][p.id];
  if(this.event?.section===p.next)chance=p.next===1?.06:.97;
  if(p.gap>60&&p.hp>40)chance=Math.max(.82,chance);
  if(p.hp<40)chance=.05;
  return +(this.rand()<chance);
 }
 bot(p){
  const route=pathsFor(p)[p.choice];
  const here=nearest(p,route.edges);
  let lane=p.lane,nearestCar,target=Infinity;
  for(const q of this.cars){
   if(q===p||!active(q)||q.shield)continue;
   const d=dist(q,p)*(q===p.grudge?.48:p.id===7&&p.revenge&&q===p.attacker?.35:
     p.id===this.rival&&q===this.cars[0]?.72:1);
   if(d<target){target=d;nearestCar=q;}
   if(d<8 && Math.abs(wrap(angle(p,q)-p.a))<.55) lane+=p.id%2?3:-3;
  }
  if(p.id!==3){
   for(const z of this.zeds){
    if(z.dead||z.host||Math.abs(z.x-p.x)>16||Math.abs(z.z-p.z)>16)continue;
    const turn=wrap(angle(p,z)-p.a);
    if(Math.abs(turn)<.22)lane+=turn<0?1.7:-1.7;
   }
  }
  if(p.id===5||p.hp<50||p.ammo<6){
   for(const o of this.items){
    if(o.delay || dist(o,p)>25 || Math.abs(wrap(angle(p,o)-p.a))>.6)continue;
    if(p.id===5 || o.kind===(p.ammo<6?'ammo':'repair'))lane=(o.z-here.z)*here.edge.dx-(o.x-here.x)*here.edge.dz;
   }
  }
  // Read hazards along the chosen branch, including the street after a corner.
  const look=clamp(7+p.speed*.43,6,16);
  const ahead=along(route,here.s+look);
  for(const h of this.holes){
   if(Math.abs(h.x-ahead.x)>16||Math.abs(h.z-ahead.z)>16)continue;
   const gap=(h.x-p.x)*h.dx+(h.z-p.z)*h.dz;
   if(gap>-.5&&gap<look+14)lane=h.lane>0?-4.5:4.5;
  }
  for(const o of this.raids){
   if(dist(ahead,o)<14&&o.age<2.5)lane=(o.z-here.z)*here.edge.dx-(o.x-here.x)*here.edge.dz>0?-5:5;
  }
  for(const o of this.sites){
   if(o.age<0||o.done||o.kind==='bus'||dist(ahead,o)>15)continue;
   lane=5*o.side;
  }
  const to=along(route,here.s+look,clamp(lane,-6,6));
  const turn=wrap(angle(p,to)-p.a);
  const input={steer:clamp(turn*2.35,-1,1),gas:Math.abs(turn)>.47&&p.speed>10?-.55:1,
   boost:!p.surge&&Math.abs(turn)<.08&&p.speed>14&&
    here.edge.offset+here.edge.len-here.s>(p.id===0?54:31),
   drift:p.cling>0 || Math.abs(turn)>.65 && p.speed>12};
  input.power=p.power==='patch'?p.hp<p.driver.hp*.8:
   p.power==='pulse'?p.cling||this.zeds.some(z=>!z.dead&&dist(z,p)<9):
   !!p.power&&Math.abs(turn)<.18&&p.speed>8;
  if(nearestCar && target<34 && !p.shield && this.time>3){
   const a=angle(p,nearestCar), diff=Math.abs(wrap(a-p.a));
   input.aim=a+(this.rand()-.5)*(.35-.09*this.difficulty);
   if(p.hp<p.driver.hp*.6||p.cling)input.utility=true;
   if(diff<.65&&target>8&&this.rand()<.004){input.missile=true;input.target=nearestCar;}
   if(this.rand()<(p.id===1||p.id===7?.032:.019)*[.43,.66,this.finale?.92:.59][this.difficulty]){
    if(diff<.15&&p.stock.front)input.front=true;
    else if((diff>2.95||p.id===5&&diff>2.7)&&p.driver.actions.rear)input.rear=true;
    else input.free=true;
   }
  }
  return input;
 }
 damage(p,amount,source,reason){
  if(!active(p)||p.shield||p.hp<=0)return;
  if(reason==='Colisao'||reason==='Batida')amount*=1-.11*(p.driver.active.susp||0);
  p.hp=Math.max(0,p.hp-amount); p.hit=.22;
  if(source){p.attacker=source;p.revenge=5;}
  if(p.hp<36 && !p.jam && amount>=5)p.jam=1.6;
  if(p.hp===0){
   p.cause=reason;
   if(source){
    source.kills++;
    const revenge=source.grudge===p;
    if(revenge){source.personal++;source.grudge=null;}
    p.grudge=source;
    if(!this.trial)this.emit('duel',p,{attacker:source.id,victim:p.id,revenge});
   }
  }
 }
 shoot(p,mode,a,target){
  const k=p.driver.actions[mode];
  if(!k||p[mode]||(p.jam&&mode!=='utility')||!p.stock[k])return;
  if(mode==='missile'&&(!target||target===p||!active(target)||target.shield||dist(p,target)>45))return;
  const level=p.driver.active[k];
  if(k==='repair'&&p.hp===p.driver.hp&&!p.jam)return;
  p[mode]=cooldowns[mode];p.stock[k]--;
  if(mode!=='utility')p.shield=0;
  if(mode==='rear'||k==='lure'){
   this.traps.push({x:p.x+Math.sin(a)*3,z:p.z+Math.cos(a)*3,k,level,owner:p,ttl:k==='lure'?4+level:18});
  }else if(mode==='utility'){
   if(k==='repair'){p.hp=Math.min(p.driver.hp,p.hp+24+10*level);p.jam=0;}
   if(k==='barrier')p.shield=1.5+level*.7;
   if(k==='repel')p.repel=3+level;
   if(k==='shock'){
    for(const z of this.zeds)if(!z.dead&&(z.host===p||dist(z,p)<5+level))this.splat(z,p);
   }
  }else{
   this.shots.push({x:p.x,z:p.z,a,h:p.h+1,source:p,mode,level,target,ttl:mode==='missile'?2:.52});
  }
  this.emit('shot',p,{item:k});
 }
 hazards(dt){
  this.traps=this.traps.filter(o=>{
   o.ttl-=dt;
   if(o.ttl<=0)return false;
   if(o.k==='lure')return true;
   for(const q of this.cars){
    if(q===o.owner||!active(q)||q.shield||q.h>1||dist(q,o)>2.6)continue;
    if(o.k==='mine'){
     this.damage(q,22+o.level*5,o.owner,'Mina');
     this.emit('boom',o);
    }
    if(o.k==='oil')q.slip=.5+o.level*.23;
    if(o.k==='smoke')q.jam=1.5+o.level*.6;
    return false;
   }
   return true;
  });
 }
 drive(p,input,dt){
  const prev={x:p.x,z:p.z,vx:p.vx,vz:p.vz};
  const {gas=0,steer=0}=input;
  const mods=p.driver.active;
  if(p.slip)p.a+=dt*2.7;
  const ratio=p.hp/p.driver.hp;
  const speed=Math.hypot(p.vx,p.vz);
  const drift=input.drift&&speed>6;
  if(!this.trial){
   if(input.power&&!p.pressedPower)activate(this,p);
   p.pressedPower=!!input.power;
   finesse(this,p,drift,steer,dt);
  }
  const manual=input.boost&&p.nitro>0&&!p.surge;
  const boost=(p.surge||manual)&&gas>0&&p.h===0;
  if(boost){if(!p.surge)p.nitro=Math.max(0,p.nitro-27*dt/(1+.18*(mods.turbo||0)));p.boosting=.11;}
  if(drift)p.skid=.15;
  if(drift&&Math.abs(steer)>.3)p.shake=(p.shake||0)+dt;
  else p.shake=0;
  const facing=Math.sin(p.a)*p.vx+Math.cos(p.a)*p.vz;
  p.a=wrap(p.a+steer*dt*(drift?3.5:2.45)*p.driver.grip*(ratio<.45?.77+.045*(mods.guard||0):1)*
   (facing<-.6?-1:1)*clamp(speed/4,.23,1)*(p.h>0?.3:1));
  const dx=Math.sin(p.a),dz=Math.cos(p.a);
  const tow=(p.draft?.1:0)+p.assist*.21;
  const multiplier=boost?(manual?1.52:1.29):1;
  const limit=p.driver.speed*(ratio<.6?.86:1)*(multiplier+tow)/(1+p.cling*.19);
  const forward=p.vx*dx+p.vz*dz;
  const accel=gas*forward<0?29+5*(mods.brake||0):boost?p.driver.accel*2.3:gas?p.driver.accel*(1+tow):5;
  const v=forward+clamp(gas*(gas<0?8:limit)-forward,-accel*dt,accel*dt);
  const slide=(p.vx*dz-p.vz*dx)*Math.exp(-dt*(p.h>0?.25:p.slip?.45:drift?2.45:9+(mods.susp||0)));
  p.vx=v*dx+slide*dz; p.vz=v*dz-slide*dx;
  p.x+=p.vx*dt; p.z+=p.vz*dt;
  p.speed=speed;
  if(prev.x<ramp.x && p.x>=ramp.x && Math.abs(p.z-ramp.z)<4 && v>7)p.vy=10.4;
  p.vy-=19*dt; p.h=Math.max(0,p.h+p.vy*dt);
  const landing=p.h?0:-p.vy;
  if(!p.h)p.vy=0;
  if(landing>6)this.emit('land',p,{owner:p.id});
  const edge=nearest(p,this.finale&&p.lap<2?roads:this.roads);
  if(edge.d>width-1.25){
   const nx=(p.x-edge.x)/edge.d,nz=(p.z-edge.z)/edge.d;
   p.x=edge.x+nx*(width-1.25);p.z=edge.z+nz*(width-1.25);
   const dot=Math.max(0,p.vx*nx+p.vz*nz);
   p.vx-=nx*dot*1.27;p.vz-=nz*dot*1.27;
   if(dot>8&&!p.stun){this.damage(p,dot*.38,null,'Colisão');p.stun=.5;this.emit('impact',p);}
  }
  suspension(p,dt,prev.vx,prev.vz,landing);
  const contact=p.hp>0&&roadContact(p,this.holes);
  if(contact)this.emit(contact,p,{owner:p.id});
  if(p.ditch)return;
  for(const o of this.props){
   if(o.broken||p.h>1||Math.abs(o.x-p.x)>2||dist(o,p)>1.85)continue;
   o.broken=true;this.emit('break',o);
   p.vx*=.91;p.vz*=.91;
   if(o.kind==='gate')this.damage(p,4,null,'Portão');
  }
  for(const o of this.items){
   if(o.delay||dist(o,p)>2.7)continue;
   if(o.kind==='repair'){if(p.hp>=p.driver.hp)continue;p.hp=Math.min(p.driver.hp,p.hp+35);p.jam=0;}
   if(o.kind==='ammo'){
    const before=p.ammo;
    for(const k of Object.values(p.driver.actions)){
     const max=capacity(p.build,k);
     p.stock[k]=Math.min(max,p.stock[k]+Math.ceil(max*.25));
    }
    if(p.ammo===before)continue;
   }
   if(o.kind==='boost'){if(p.nitro>=100)continue;p.nitro=100;}
   o.delay=13;this.emit('collect',p,{item:o.kind,owner:p.id});
  }
  p.aim=input.aim??p.a;
  if(input.missile)this.shoot(p,'missile',p.a,input.target);
  if(input.utility)this.shoot(p,'utility',p.a+Math.PI);
  if(input.free)this.shoot(p,'free',p.aim);
  if(input.front)this.shoot(p,'front',p.a);
  if(input.rear)this.shoot(p,'rear',p.a+Math.PI);
  if(this.trial){
   if(p.z < -195||p.z>10||Math.abs(p.x)>12)this.respawn(p);
   return;
  }
  collectPower(this,p);
  if(crossed(prev,p,gates[p.next])){
   p.next++;
   if(p.next===5){p.lap++;p.next=0;
    if(p.lap===2){startFinale(this);this.emit('lastLap',p,{owner:p.id});}}
   p.choice=this.choose(p);p.stuck=0;
   this.emit('gate',p,{owner:p.id});
  }
  const on=locate(p);
  p.progress=p.lap*5+p.next+Math.min(.9999,on.s/on.route.length);
 }

 collide(){
  for(const [i,p] of this.cars.entries()){
   if(!active(p)||p.shield)continue;
   for(let j=i+1;j<this.cars.length;j++){
    const q=this.cars[j],d=dist(p,q);
    if(!active(q)||q.shield||d>=3.3||Math.abs(q.h-p.h)>1.3)continue;
    const nx=d?(q.x-p.x)/d:1,nz=d?(q.z-p.z)/d:0;
    const u=Math.max(0,(p.vx-q.vx)*nx+(p.vz-q.vz)*nz);
    for(const [car,sign] of [[p,-1],[q,1]]){
     car.x+=sign*(3.3-d)*nx*.5;car.z+=sign*(3.3-d)*nz*.5;
     car.vx+=sign*u*nx*.62;car.vz+=sign*u*nz*.62;
     if(u>9&&!car.stun){
      this.damage(car,u*.42,car===p?q:p,'Batida');car.stun=.5;this.emit('impact',car);
     }
    }
   }
  }
 }
 splat(z,p){
  z.dead=34;z.host=null;p.zombies++;
  p.combo=p.comboTime?p.combo+1:1;
  p.comboTime=2.6;p.bestCombo=Math.max(p.bestCombo,p.combo);
  p.bounty=Math.min(450,p.bounty+8*Math.min(5,p.combo));
  if(p.combo%5===0){
   p.hordes++;p.nitro=Math.min(100,p.nitro+22);
   if(p.combo%10===0)p.surge=Math.max(p.surge,1.3);
  }
  this.emit('splat',z,{owner:p.id,combo:p.combo,vx:p.vx,vz:p.vz,contact:dist(p,z)<4,horde:!this.trial&&p.combo%5===0});
  if(z.type===4){
   this.emit('boom',z);
   for(const q of this.cars)if(dist(q,z)<7)this.damage(q,16,null,'Explosivo');
  }
 }
 swarm(dt){
  for(const z of this.zeds){
   if(z.dead>0){z.dead-=dt;if(z.dead<=0){z.dead=0;z.delay=1;}continue;}
   z.delay=Math.max(0,z.delay-dt);
   if(z.host){
    const p=z.host;
    z.x=p.x+Math.cos(p.a);z.z=p.z-Math.sin(p.a);
    if(p.ditch){z.host=null;z.delay=1;continue;}
    if(!active(p)||p.shake>.32||!z.delay){this.splat(z,p);continue;}
    p.cling++;this.damage(p,dt*3/(1+(p.driver.active.grid||0)),null,'Saltador');continue;
   }
   let target=null,best=z.call>0?42:z.shop?(z.slot<2&&z.shop.out?5:9):19;
   for(const p of this.cars){
    if(p.dummy||!active(p)||Math.abs(z.x-p.x)>best||Math.abs(z.z-p.z)>best)continue;
    const d=dist(z,p);
    if(d<best){best=d;target=p;}
   }
   const bait=this.traps.find(o=>o.k==='lure'&&dist(z,o)<28);
   if(bait){target=bait;best=dist(z,bait);}
   if(!target){if(!this.trial)background(this,z,dt);continue;}
   z.call=Math.max(0,(z.call||0)-dt);
   z.a=angle(z,target)+(target.repel?Math.PI:0);
   if(z.type===5&&!z.delay){
    for(const near of this.zeds)if(dist(z,near)<39)near.call=5;
    z.delay=8;this.emit('scream',z);
   }
   const speed=[1.6,7,3,1.3,2,2][z.type]*(z.type===2&&best<6?3:1);
   z.x+=Math.sin(z.a)*speed*dt;z.z+=Math.cos(z.a)*speed*dt;
   const near=nearest(z,this.roads);
   if(near.d>width){z.x+=(near.x-z.x)*.04;z.z+=(near.z-z.z)*.04;}
   if(bait||target.dummy||target.repel||target.h>1.3||target.shield)continue;
   const m=target.driver.active;
   const teeth=(m.spike||0)+(m.blade||0)+(m.plow||0)*1.5;
   if(best>(z.type===3?2.75:2)+(teeth?.55+.065*teeth:0))continue;
   if(z.type===2&&!target.cling&&!z.delay&&this.rand()<1/(1+teeth+(m.grid||0))){
    z.host=target;z.delay=5;target.cling++;this.emit('cling',target);continue;
   }
   const giant=z.type===3;
   target.blood=3;
   const slow=1-(giant?.65:.05)/(1+teeth);
   target.vx*=slow;target.vz*=slow;
   if(giant){target.vx+=5*Math.cos(target.a);target.vz-=5*Math.sin(target.a);}
   // Heavy zombies can survive a slow, unprotected bump.
   if(giant&&target.speed+teeth*7<9&&!z.delay){
    this.damage(target,8/(1+teeth),null,types[z.type]);
    z.x-=Math.sin(z.a)*3;z.z-=Math.cos(z.a)*3;z.delay=2;
    continue;
   }
   this.damage(target,(giant?12:target.speed<5?5:1.45)/(1+teeth),null,types[z.type]);
   this.splat(z,target);
  }
 }
 projectiles(dt){
  this.shots=this.shots.filter(s=>{
   const guided=s.mode==='missile';
   if(guided){
    if(!active(s.target)||s.target.shield)return false;
    s.a=angle(s,s.target);s.h=s.target.h+1;
   }
   const speed=guided?39:76;
   s.ttl-=dt;s.x+=Math.sin(s.a)*dt*speed;s.z+=Math.cos(s.a)*dt*speed;
   if(s.ttl<=0||nearest(s,this.roads).d>width)return false;
   for(const p of this.cars){
    if((guided&&s.target!==p)||p===s.source||!active(p)||p.shield||dist(s,p)>1.8||Math.abs(s.h-1-p.h)>1.6)continue;
    this.damage(p,{free:7,front:5,missile:33}[s.mode]*(1+.15*(s.level-1)),s.source,s.source.driver.name);
    this.emit(guided?'boom':'spark',s);return false;
   }
   if(guided)return true;
   for(const z of this.zeds){
    if(z.dead||z.host||Math.abs(z.x-s.x)>1.4||dist(z,s)>1.25)continue;
    this.splat(z,s.source);return false;
   }
   return true;
  });
 }
 respawn(p){
  if(this.trial){
   restore(p,p.home.x,p.home.z,Math.PI);p.shield=1;
   return;
  }
  if(p.hp<=0){
   const at=rejoin(this,p);
   if(at){restore(p,at.x,at.z,at.a);p.shield=2;return;}
  }
  const g=gates[(p.next+4)%5];
  for(let offset=2;offset<22;offset+=5){
   for(const lane of [0,5,-5,9,-9]){
    const x=g.x+offset*g.dx-lane*g.dz,z=g.z+offset*g.dz+lane*g.dx;
    if(this.cars.some(q=>q!==p&&active(q)&&dist(q,{x,z})<4))continue;
    restore(p,x,z,Math.atan2(g.dx,g.dz));p.shield=2;
    return;
   }
  }
  p.wait=.1;
 }
 tick(input){
  if(this.ended)return;
  const dt=step;
  this.time+=dt;
  if(!this.trial){updatePack(this);updateCity(this,dt);}
  for(const item of this.items)item.delay=Math.max(0,item.delay-dt);
  if(this.event&&this.time>=this.event.end){
   if(this.event.section===3)for(const o of this.props)if(o.kind==='gate')o.broken=false;
   this.event=null;
  }
  if(this.time>=this.nextEvent){
   const index=(this.lastEvent+1+Math.floor(this.rand()*(this.lastEvent<0?3:2)))%3;
   this.lastEvent=index;
   this.event={...events[index],start:this.time+4,end:this.time+26};
   this.nextEvent=this.time+39+this.rand()*16;
   this.emit('alert',this.event);
  }
  const ev=this.event;
  if(ev&&!ev.started&&this.time>=ev.start){
   ev.started=true;
   if(ev.section===1){
    this.zeds=this.zeds.filter(z=>!z.extra||z.host);
    this.horde(ev,22);
    for(const z of this.zeds.slice(-22))z.extra=true;
   }
   if(ev.section===3)for(const o of this.props)if(o.kind==='gate')o.broken=true;
  }
  for(const [i,p] of this.cars.entries()){
   if(!p.lives)continue;
   const waiting=p.wait>0;
   for(const k of timerKeys)p[k]=Math.max(0,p[k]-dt);
   if(waiting){if(!p.wait)this.respawn(p);continue;}
   if(p.ditch){rescue(p,this.cars,dt);continue;}
   if(p.dummy)continue;
   const prior=p.progress;
   this.drive(p,i===0&&input?input:this.bot(p),dt);
   p.cling=0;
   if(!p.ditch&&(i!==0||!input)){
    p.stuck=p.progress>prior+.00001?0:p.stuck+dt;
    if(p.stuck>3)this.respawn(p);
   }
  }
  this.collide();this.hazards(dt);this.projectiles(dt);this.swarm(dt);
  const finish=this.cars.filter(p=>p.lap>=3);
  for(const p of this.cars){
   if(!active(p)||p.hp>0)continue;
   this.emit('wreck',p,{color:p.driver.color,a:p.a,h:p.h,vx:p.vx,vz:p.vz});if(!this.trial)p.lives--;p.death=this.time;
   if(p.lives)p.wait=3;
  }
  const alive=this.cars.filter(p=>p.lives);
  if(!this.trial&&(finish.length||alive.length<2)){
   const winners=finish.length?finish:alive;
   this.ended={winner:winners.length===1?winners[0]:null,
    reason:winners.length!==1?'Empate':finish.length?'Chegada':'Último sobrevivente'};
  }
 }
}

