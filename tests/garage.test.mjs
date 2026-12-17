import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalog,profile,preset,stats,capacity,change,rewards} from '../js/ashford/Build.js';
import {Race,step} from '../js/ashford/Race.js';
import {gearbox} from '../js/ashford/Sound.js';
import {Batch,car} from '../js/ashford/Models.js';
import {workshop,destroy,drawBlast} from '../js/ashford/Workshop.js';
import {Scene} from '../js/ashford/vendor/three.module.min.js';

test('Eight valid presets and all 24 pieces can reach level five, move or be stored',()=>{
 const w=profile(1e6);
 for(const b of [...w.cars,...w.cars.map(b=>preset(b.id,2))]){
  assert.ok(stats(b).mass<=stats(b).limit);
  assert.equal(new Set(Object.values(b.slots)).size,Object.keys(b.slots).length);
  for(const [k,s] of Object.entries(b.slots))assert.ok(catalog[k].ports.includes(s));
 }
 for(const k of Object.keys(w.cars[3].slots))assert.equal(change(w,3,k,'remove'),'');
 for(const [k,it] of Object.entries(catalog)){
  for(const port of it.ports){
   assert.equal(change(w,3,k,'fit',port),'');
   assert.equal(w.cars[3].slots[k],port);
  }
  for(let i=1;i<5;i++)assert.equal(change(w,3,k,'upgrade'),'');
  assert.equal(w.cars[3].levels[k],5);
  assert.ok(change(w,3,k,'upgrade'));
  assert.equal(change(w,3,k,'remove'),'');
 }
});
test('Mass affects speed, acceleration and agility. An invalid swap is atomic',()=>{
 const w=profile(2000),before=stats(w.cars[2]);
 assert.equal(change(w,2,'armor','fit','chassis'),'');
 const after=stats(w.cars[2]);
 for(const k of ['speed','grip','accel'])assert.ok(after[k]<before[k]);
 const original=structuredClone(w);
 assert.match(change(w,2,'plow','fit','nose'),/Excesso/);
 assert.deepEqual(w,original);
 assert.ok(change(w,2,'free','fit','chassis'));
 assert.deepEqual(w,original);
 w.cash=0;
 assert.ok(change(w,2,'front','upgrade'));
});
test('Independent actions, manual target, respawn, pickup, cooldown and paid refill',()=>{
 const w=profile(3000);
 assert.equal(change(w,0,'missile','fit','right'),'');
 assert.equal(change(w,0,'mine','fit','tail'),'');
 const b=w.cars[0],r=new Race(0,5,{build:b,trial:true});
 const [p,q]=r.cars;
 r.zeds=[];r.tick({missile:true});
 assert.equal(p.stock.missile,4);
 r.tick({missile:true,target:q,front:true,free:true,rear:true});
 assert.deepEqual(p.stock,{front:99,free:59,missile:3,mine:4});
 assert.equal(r.traps.length,1);
 for(let i=0;i<60;i++)r.tick({});
 assert.ok(q.hp<q.driver.hp);
 assert.equal(r.shots.length,0);
 r.damage(p,1e4,null,'test');r.tick({});
 assert.equal(r.fx.filter(e=>e.kind==='wreck').length,1);
 for(let i=0;i<184;i++)r.tick({});
 assert.equal(p.hp,p.driver.hp);
 assert.equal(p.stock.missile,3);
 assert.equal(b.ammo.missile,4);
 p.stock.front=0;
 r.items=[{kind:'ammo',delay:0,x:p.x,z:p.z}];
 r.tick({});assert.equal(p.stock.front,25);assert.equal(p.stock.missile,4);
 r.tick({});assert.equal(p.stock.front,25);
 for(let i=0;i<781;i++)r.tick({});
 assert.equal(p.stock.front,50);
 b.ammo.front=0;
 const balance=w.cash;
 assert.equal(change(w,0,'front','reload'),'');
 assert.ok(w.cash<balance);
 assert.equal(w.cars[0].ammo.front,capacity(b,'front'));
 assert.equal(r.ended,null);
});
test('Combos expire and a five-zombie horde adds a separate bonus',()=>{
 const r=new Race(),p=r.cars[0];
 for(let i=0;i<5;i++)r.splat({type:0,x:0,z:0},p);
 assert.equal(p.combo,5);assert.equal(p.bounty,120);
 assert.equal(rewards(p,1).Hordas,120);
 p.comboTime=0;r.splat({type:0,x:0,z:0},p);
 assert.equal(p.combo,1);
});
test('Six audio gears rise, settle at cruise without hunting, downshift and idle',()=>{
 const a={gear:0,shiftCooldown:0,rpm:0},seen=new Set();
 for(let i=0;i<240;i++){
  gearbox(a,step,Math.min(1,i/100),1);
  seen.add(a.gear);
  if(i>=160)assert.equal(a.gear,5);
 }
 assert.equal(seen.size,6);
 assert.ok(a.rpm<.7);
 for(let i=0;i<200;i++)gearbox(a,step,0,0);
 assert.equal(a.gear,0);assert.ok(a.rpm<.001);
});
test('Three.js builds finite transforms for all cars, shop and wreck animation',()=>{
 const batch=new Batch(new Scene());
 const view={blasts:[],marks:[],parts:[]};
 destroy(view,{x:0,z:0,h:0,vx:12,vz:3,a:1,color:'#fca332'});
 assert.equal(view.parts.filter(v=>v.tire).length,4);
 for(let i=0;i<8;i++){
  const p=new Race(i,1,{build:preset(i)}).cars[0];
  batch.begin();workshop(batch,i);car(batch,p,i,true);
  drawBlast(view,batch,{...view.blasts[0],age:i*.33});
  batch.end();
  for(const mesh of batch.meshes){
   assert.ok(mesh.instanceMatrix.array.subarray(0,mesh.count*16).every(Number.isFinite));
  }
 }
});

test('A mine can hit a pursuing rival once and never its owner',()=>{
 const r=new Race(1,7,{trial:true}),[p,q]=r.cars;
 r.shoot(p,'rear',0);
 const trap=r.traps[0];
 Object.assign(p,{x:trap.x,z:trap.z});
 r.hazards(step);
 assert.equal(p.hp,p.driver.hp);
 assert.equal(r.traps.length,1);
 Object.assign(q,{x:trap.x,z:trap.z});
 r.hazards(step);
 assert.ok(q.hp<q.driver.hp);
 assert.equal(r.traps.length,0);
 const hp=q.hp;r.hazards(step);assert.equal(q.hp,hp);
});
test('Passive protection reduces damage and prevents a seeded jumper from clinging',()=>{
 function contact(id,type){
  const r=new Race(id,1,{trial:true}),p=r.cars[0];
  r.rand=()=>.75;
  r.zeds=[{type,x:p.x,z:p.z-1,dead:0,delay:0,phase:0}];
  r.swarm(step);
  return {damage:p.driver.hp-p.hp,cling:p.cling,zombies:p.zombies};
 }
 assert.ok(contact(1,0).damage<contact(0,0).damage);
 assert.equal(contact(0,2).cling,1);
 assert.equal(contact(1,2).cling,0);
 assert.equal(contact(1,2).zombies,1);
});
test('Switching utility slots keeps the previous item, level and stock',()=>{
 const w=profile(5000);
 assert.equal(change(w,0,'repair','fit','left'),'');
 assert.equal(change(w,0,'repair','upgrade'),'');
 w.cars[0].ammo.repair=1;
 assert.equal(change(w,0,'repel','fit','right'),'');
 assert.equal(stats(w.cars[0]).actions.utility,'repel');
 assert.equal(w.cars[0].slots.repair,undefined);
 const balance=w.cash;
 assert.equal(change(w,0,'repair','fit','tail'),'');
 assert.equal(w.cash,balance);
 assert.equal(w.cars[0].levels.repair,2);
 assert.equal(w.cars[0].ammo.repair,1);
});
