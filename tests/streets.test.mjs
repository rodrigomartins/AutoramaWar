import {test} from 'node:test';
import assert from 'node:assert/strict';
import {holes,blocks,shortcuts,items,nearest,dist,routes,width,streets,trialRoad} from '../js/ashford/District.js';
import {Race,step} from '../js/ashford/Race.js';
import {roadContact,rescueTime} from '../js/ashford/Chassis.js';
import {pickup,pickupStyle,potholeArt,blockade} from '../js/ashford/StreetArt.js';
import {Batch,car} from '../js/ashford/Models.js';
import {Scene,Matrix4} from '../js/ashford/vendor/three.module.min.js';

function setup(){
 const r=new Race(0,7,{trial:true});
 r.items=[];r.zeds=[];r.props=[];
 r.cars.length=1;
 return [r,r.cars[0]];
}

test('Forks reconnect with real 100 m shortcuts, crowds and clear pickup locations',()=>{
 const r=new Race();
 assert.equal(shortcuts.length,3);
 for(const {section,horde,saving} of shortcuts){
  assert.equal(saving,100);
  assert.ok(r.zeds.filter(z=>dist(z,horde)<12).length>=16);
  const [a,b]=routes[section];
  assert.deepEqual(a.edges.at(-1).b,b.edges.at(-1).b);
 }
 assert.ok(blocks.length>10);
 assert.ok(blocks.every(b=>nearest(b).d>=width));
 assert.ok(streets.some(s=>s.dx&&s.dz));
 for(const item of items){
  assert.ok(nearest(item).d<width);
  assert.ok(holes.every(h=>dist(h,item)>h.r+2.7));
 }
});

test('A small hole slows exactly once, never harms the car and allows a second pass',()=>{
 const [r,p]=setup(),hole=r.holes[0];
 Object.assign(p,{x:hole.x,z:hole.z,vz:-18,speed:18});
 const hp=p.hp;
 assert.equal(roadContact(p,r.holes),'bump');
 const reduced=p.speed;
 assert.ok(reduced>0&&reduced<18);
 assert.ok(!roadContact(p,r.holes));
 assert.equal(p.speed,reduced);
 assert.equal(p.hp,hp);
 assert.equal(p.ditch,null);
 p.z-=6;roadContact(p,r.holes);
 p.z=hole.z;
 assert.equal(roadContact(p,r.holes),'bump');
});

test('Crater holds a submerged car for three seconds, then returns it safely without a reset',()=>{
 const [r,p]=setup(),h=r.holes[1];
 Object.assign(p,{x:h.x,z:h.z+1,vz:-15,hp:64,nitro:28});
 p.stock.front=11;
 r.tick({});
 assert.equal(p.ditch,h);
 for(let i=1;i<rescueTime/step;i++)r.tick({gas:1,boost:true,front:true,steer:1});
 assert.ok(p.h<-.8&&p.ditch);
 assert.equal(p.speed,0);
 assert.equal(p.vz,0);
 assert.equal(r.shots.length,0);
 r.tick({});
 assert.equal(p.ditch,null);
 assert.equal(p.h,0);
 assert.ok(nearest(p,trialRoad).d<width&&dist(p,h)>h.r);
 assert.deepEqual([p.hp,p.lives,p.nitro,p.stock.front],[64,3,28,11]);
 r.tick({gas:1});assert.ok(p.vz<0);
});

test('All circuit craters release onto asphalt, and airborne cars clear the hazard',()=>{
 const r=new Race(),p=r.cars[0];
 for(const h of holes.filter(h=>h.large)){
  Object.assign(p,{x:h.x,z:h.z,h:1});
  assert.equal(roadContact(p,[h]),undefined);
  p.h=0;
  assert.equal(roadContact(p,[h]),'fall');
  p.stuckTime=step;r.tick({});
  assert.equal(p.ditch,null);
  assert.ok(nearest(p).d<width-1.25);
  assert.ok(holes.every(o=>dist(o,p)>o.r));
 }
});

test('Body rolls out of the turn, dives on braking, squats on launch and settles',()=>{
 const [r,p]=setup();
 for(let i=0;i<20;i++)r.tick({gas:1});
 assert.ok(p.pitch<-.02);
 for(let i=0;i<13;i++)r.tick({gas:-1});
 assert.ok(p.pitch>.02);
 for(let i=0;i<90;i++)r.tick({});
 assert.ok(Math.abs(p.pitch)<.002);
 for(const sign of [-1,1]){
  const [sim,q]=setup();
  Object.assign(q,{vz:-15,speed:15});
  for(let i=0;i<17;i++)sim.tick({gas:1,steer:sign});
  assert.ok(sign*q.roll>.06);
  const batch=new Batch(new Scene()),matrix=new Matrix4();
  batch.begin();car(batch,q,0);batch.end();
  batch.meshes[0].getMatrixAt(0,matrix);
  assert.ok(matrix.elements[1]*sign>0);
  batch.meshes[1].getMatrixAt(0,matrix);
  assert.ok(Math.abs(matrix.elements[5])<.001);
 }
});

test('Pickups have distinct shapes and colors. All street meshes have finite transforms',()=>{
 const batch=new Batch(new Scene()),shapes=new Set();
 assert.equal(new Set(Object.values(pickupStyle).map(o=>o.color)).size,3);
 for(const kind of Object.keys(pickupStyle)){
  batch.begin();pickup(batch,{x:0,z:0,kind},1);batch.end();
  shapes.add(batch.meshes.map(m=>m.count).join(','));
 }
 assert.equal(shapes.size,3);
 batch.begin();
 for(const h of holes)potholeArt(batch,h);
 for(const o of blocks)blockade(batch,o,1);
 batch.end();
 for(const m of batch.meshes)assert.ok(m.instanceMatrix.array.subarray(0,m.count*16).every(Number.isFinite));
});
