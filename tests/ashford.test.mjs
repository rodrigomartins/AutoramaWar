import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Race, step } from '../js/ashford/Race.js';
import { gates, crossed, along, routes, dist } from '../js/ashford/District.js';

function setup() {
 const race = new Race(0, 7);
 race.zeds = [];
 race.props = [];
 race.items = [];
 return [race, ...race.cars];
}

test('Both branches accept a forward crossing only inside each gate', () => {
 for (const [i, variants] of routes.entries()) {
  for (const route of variants) {
   const a = along(route, route.length - 1);
   const b = along(route, route.length + 1);
   assert.ok(crossed(a,b,gates[i]));
   assert.ok(!crossed(b,a,gates[i]));
   assert.ok(!crossed(along(route,route.length-1,18),along(route,route.length+1,18),gates[i]));
  }
 }
});

test('Skipping a checkpoint cannot win a lap', () => {
 const [race,p] = setup();
 Object.assign(p,{lap:2,next:3,x:0,z:.02,vz:-11});
 race.tick({gas:1});
 assert.ok(p.z<0);
 assert.equal(p.lap,2);
 assert.equal(p.next,3);
 assert.equal(race.ended,null);
});

test('Two returns preserve checkpoint order. Only the third loss eliminates a car', () => {
 const [race,p,q] = setup();
 for(const rival of race.cars.slice(2)) rival.lives=0;
 Object.assign(p,{next:2,lap:1,x:320,z:-300,a:Math.PI/2});
 for (const expected of [2,1]) {
  race.damage(p,999,q,'impact');
  race.tick({});
  assert.equal(p.lives,expected);
  assert.equal(race.ended,null);
  for(let i=0;i<Math.ceil(3/step)+1;i++)race.tick({});
  assert.ok(p.shield>0);
  assert.equal(p.next,2);
  assert.equal(p.lap,1);
  assert.ok(p.x>300&&p.x<325);
  race.damage(p,999,q,'protected');
  assert.equal(p.hp,p.driver.hp);
  race.tick({front:true});
  assert.equal(p.shield,0);
 }
 race.damage(p,999,q,'impact');
 race.tick({});
 assert.equal(race.ended.winner,q);
 assert.equal(p.lives,0);
 assert.equal(q.kills,3);
});

test('Simultaneous final destruction is a tie, except for a valid finish', () => {
 for (const finish of [false,true]) {
  const [race,p] = setup();
  for(const car of race.cars){car.hp=0;car.lives=1;}
  if(finish)Object.assign(p,{x:0,z:.02,vz:-12,next:4,lap:2});
  race.tick({gas:1});
  assert.equal(race.ended.winner,finish?p:null);
 }
});

test('A resource disappears until cooldown, and a destroyed fence stays broken', () => {
 const [race,p] = setup();
 race.items.push({...p,kind:'repair',delay:0});
 race.props.push({...p,kind:'fence',broken:false});
 p.hp=42;race.tick({});
 assert.equal(p.hp,77);
 assert.ok(race.props[0].broken);
 race.tick({});
 assert.equal(p.hp,77);
});

test('Eight AI entrants finish via either route to victory within the target window', () => {
 // The tunnel and boosts vary the time per run. Keep the 4:30 pace target
 // across races, verify both win conditions and track third-lap encounters.
 let total=0,near=0,samples=0;
 const endings=new Set();
 const runs=[[1,1],[2,1],[3,1],[38,2]];
 for(const [seed,difficulty] of runs){
  const race=new Race(0,seed,{difficulty});
  while(!race.ended&&race.time<330){
   race.tick();
   race.fx.length=0;
   if(race.finale&&Math.round(race.time/step)%30===0){
    const active=race.cars.filter(p=>p.lives&&!p.wait&&!p.ditch);
    for(const p of active)if(p.lap===2){
     samples++;
     if(active.some(q=>q!==p&&dist(p,q)<34))near++;
    }
   }
  }
  assert.ok(race.ended?.winner);
  const {winner,reason}=race.ended;
  endings.add(reason);
  if(reason==='Chegada')assert.equal(winner.lap,3);
  else assert.deepEqual(race.cars.filter(p=>p.lives),[winner]);
  assert.ok(race.time>=240&&race.time<=330);
  total+=race.time;
  assert.ok(race.cars.every(p=>Number.isFinite(p.progress)));
 }
 assert.deepEqual(endings,new Set(['Chegada','Último sobrevivente']));
 assert.ok(total/runs.length>=270);
 assert.ok(near/samples>.30);
});
