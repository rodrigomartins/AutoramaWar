import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Race,step} from '../js/ashford/Race.js';
import {drawPower,collectPower,activate,updatePack,finesse,rejoin} from '../js/ashford/Pack.js';
import {dist,nearest,pathsFor,locate,roads} from '../js/ashford/District.js';
import {local,updateCity,startFinale} from '../js/ashford/Outbreak.js';
import {rewards,mission,advance,profile} from '../js/ashford/Build.js';
import {Batch} from '../js/ashford/Models.js';
import {Scene} from '../js/ashford/vendor/three.module.min.js';
import {streetLife} from '../js/ashford/StreetLife.js';

test('Weighted draws respect position and distance, boxes are personal and reset every lap',()=>{
 const r=new Race(),[p,q]=r.cars,box=r.supply[0];
 for(let i=0;i<100;i++){
  assert.ok(['patch','pulse'].includes(drawPower(1,8,0,i/100)));
  assert.ok(['storm','ghost','rush'].includes(drawPower(8,8,0,i/100)));
 }
 assert.equal(drawPower(2,8,95,.15),'storm');
 assert.equal(drawPower(2,8,20,.15),'rush');
 updatePack(r);
 for(const car of [p,q]){
  car.x=box.x;car.z=box.z;collectPower(r,car);
  assert.ok(car.power);
  activate(r,car);collectPower(r,car);assert.equal(car.power,null);
  car.lap++;collectPower(r,car);assert.ok(car.power);
 }
});
test('Recovery, drafting, drift release, near miss and mid-sector respawn require actual driving',()=>{
 const r=new Race(),[p,q]=r.cars;
 Object.assign(p,{x:0,z:-25,speed:18,progress:.1});
 Object.assign(q,{x:0,z:-10,speed:18,progress:.04});
 updatePack(r);assert.ok(q.draft&&!p.draft);
 q.a=0;updatePack(r);assert.ok(!q.draft);
 q.power='storm';q.hp=20;activate(r,q);
 assert.ok(q.hp===45&&q.shield&&q.surge);
 q.surge=0;
 for(let i=0;i<25;i++)finesse(r,q,true,1,step);
 finesse(r,q,false,0,step);assert.ok(q.surge);
 Object.assign(q,{x:0,z:-30,nitro:0});
 finesse(r,q,false,0,step);assert.equal(q.nitro,12);
 Object.assign(q,{x:50,z:-111});
 const pos=rejoin(r,q);
 assert.ok(pos&&locate({...q,...pos}).s<locate(q).s);
 assert.ok(r.holes.every(h=>dist(h,pos)>h.r));
});
test('Chains return nitro and impulse, but no amount of farming outpays first place',()=>{
 const r=new Race(),p=r.cars[0];p.nitro=0;
 for(let i=0;i<100;i++){
  r.splat({type:0,x:0,z:0},p);
  if(i===4)assert.equal(p.nitro,22);
  if(i===9)assert.ok(p.surge>0);
 }
 const pay=rewards(p,1);
 assert.ok(pay['Zumbis e combos']+pay.Hordas+200<pay['Posição']);
 assert.equal(p.bestCombo,100);
});
test('Shoppers flee without cars nearby, some zombies pursue while others besiege the store',()=>{
 const r=new Race(),s=r.runners[0],z=r.zeds.find(z=>z.shop===s&&z.slot===0);
 r.cars.length=0;
 const start={...z};
 for(let i=0;i<180;i++){r.time+=step;updateCity(r,step);r.swarm(step);}
 assert.ok(s.out&&dist(s.pos,s)>10);
 assert.ok(dist(z,start)>3&&dist(z,s.pos)<dist(start,s.pos));
 assert.ok(r.zeds.filter(z=>z.shop===s&&z.slot>=2).every(z=>dist(z,s)<6));
});
test('Raid telegraphs the leading car lane and leaves time to evade',()=>{
 const r=new Race(),p=r.cars[0];r.time=16;
 Object.assign(p,{rank:1,x:0,z:-5,speed:18});
 updateCity(r,step);
 assert.equal(r.raids.length,0,'avoid the pothole at the initial landing point');
 p.z=-17;updateCity(r,step);
 const o=r.raids[0];assert.equal(o.owner,p.id);
 Object.assign(p,{x:o.x,z:o.z,vz:-18});
 updateCity(r,.85);assert.equal(p.vz,-18);
 p.x+=5;updateCity(r,.3);assert.equal(p.vz,-18);
 p.x=o.x;updateCity(r,step);assert.ok(Math.abs(p.vz)<10);
 assert.equal(r.raids.length,0);
});
test('Warning precedes rubble, the other lane stays open and the bridge changes only at finale',()=>{
 const r=new Race(),[p,q]=r.cars,site=r.sites.find(o=>o.kind==='tower');
 p.rank=1;r.rand=()=>.8;
 Object.assign(p,local(site,0,-34));
 updateCity(r,step);assert.ok(site.age>=0&&!site.fired);
 Object.assign(p,local(site,6*site.side));Object.assign(q,local(site,-6*site.side));
 updateCity(r,1.26);assert.ok(site.fired&&p.hp<p.driver.hp&&q.hp===q.driver.hp);
 const bridge=r.sites.find(o=>o.kind==='bridge');
 Object.assign(p,local(bridge,0,-34));
 updateCity(r,step);assert.equal(bridge.age,-1);
 assert.equal(pathsFor(p).length,1);
 const count=r.holes.length;
 p.lap=2;startFinale(r);updateCity(r,1.3);
 assert.equal(pathsFor(p).length,2);
 assert.equal(r.holes.length,count+1);
 assert.ok(nearest({x:0,z:-100},roads).d>12);
 assert.equal(nearest({x:0,z:-100},r.roads).d,0);
 assert.equal(new Race().holes.length,count);
});
test('Old career saves can beat four bosses, without self-duels or repeated territory payments',()=>{
 const wallet=profile();delete wallet.influence;delete wallet.people;delete wallet.districts;
 const p={id:5,lives:2,lap:2,zombies:27};
 for(let i=0;i<4;i++){
  assert.notEqual(mission(wallet,p.id).rival,p.id);
  for(let n=0;n<2;n++)advance(wallet,p,5,false);
  assert.ok(mission(wallet,p.id).boss);
  advance(wallet,p,2,false);assert.equal(wallet.districts||0,i);
  assert.ok(advance(wallet,p,2,true).receipt['Território']);
 }
 assert.equal(wallet.people,20);
 assert.equal(advance(wallet,p,1,true).receipt['Território'],undefined);
});
test('A revenge survives respawn and pays only for the matching opponent',()=>{
 const r=new Race(),[p,q]=r.cars;
 r.damage(p,1000,q,'test');r.respawn(p);
 assert.equal(p.grudge,q);r.damage(q,1000,p,'test');
 assert.equal(p.personal,1);assert.equal(p.grudge,null);
});
test('Street scenes, collapsing floors, runners and airborne barrels have valid 3D transforms',()=>{
 const r=new Race(),batch=new Batch(new Scene());
 updateCity(r,step);
 const view={batch,label(){}};
 for(const site of [...r.sites,...r.runners]){
  for(const age of [.5,1.15,1.65,3]){
   site.age=age;
   r.raids=[{...local(site,0),from:local(site,10),age,a:site.a}];
   batch.begin();streetLife(view,r,{...site,lap:2,next:0,id:0},age);batch.end();
   for(const m of batch.meshes)assert.ok(m.instanceMatrix.array.subarray(0,m.count*16).every(Number.isFinite));
  }
 }
});
