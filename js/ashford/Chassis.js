import {clamp,dist} from './District.js';

export const rescueTime=3;
export function resetChassis(p){
 Object.assign(p,{roll:0,rollRate:0,pitch:0,pitchRate:0,bounce:0,bounceRate:0,
  ditch:null,stuckTime:0,smallHole:null,spin:0});
}

// Fixed 60 Hz damped springs. Body +Z points forward and +X is driver's left.
// Use changes in world velocity so sliding sideways produces less roll than gripping.
export function suspension(p,dt,previousX,previousZ,landing){
 const dx=Math.sin(p.a),dz=Math.cos(p.a);
 const ax=(p.vx-previousX)/dt,az=(p.vz-previousZ)/dt;
 const level=p.driver.active.susp||0;
 const height=[1,1.08,1.06,1.28,.74,1.19,1.12,.91][p.id];
 const softness=height*(1+.18*p.driver.mass/p.driver.limit)/(1+.11*level);
 const corner=p.h?0:clamp((ax*dz-az*dx)*.005,-.169,.169)*softness;
 const dive=p.h?clamp(-p.vy*.014,-.12,.12):clamp(-(ax*dx+az*dz)*.0046,-.087,.114)*softness;
 const stiffness=96+level*14, damping=12+level*1.6;
 p.rollRate+=((corner-p.roll)*stiffness-damping*p.rollRate)*dt;
 p.pitchRate+=((dive-p.pitch)*stiffness-damping*p.pitchRate)*dt;
 p.bounceRate-=(p.bounce*184+p.bounceRate*(14+level))*dt;
 if(landing>1)p.bounceRate-=Math.min(3.6,landing*.47)*softness;
 p.roll=clamp(p.roll+p.rollRate*dt,-.245,.245);
 p.pitch=clamp(p.pitch+p.pitchRate*dt,-.16,.16);
 p.bounce=clamp(p.bounce+p.bounceRate*dt,-.19,.14);
 p.spin=(p.spin+(p.vx*dx+p.vz*dz)*dt*2.1)%(Math.PI*2);
}

export function roadContact(p,holes){
 if(p.h>.12)return;
 if(p.smallHole&&dist(p,p.smallHole)>p.smallHole.r+1)p.smallHole=null;
 for(const hole of holes){
  if(Math.abs(p.x-hole.x)>hole.r||dist(p,hole)>hole.r)continue;
  if(!hole.large){
   if(p.smallHole===hole)return;
   p.smallHole=hole;
   p.vx*=.58;p.vz*=.58;p.speed=Math.hypot(p.vx,p.vz);
   p.bounceRate=-2.7;
   return 'bump';
  }
  p.ditch=hole;p.stuckTime=rescueTime;
  p.vx=p.vz=p.speed=p.vy=p.h=p.stuck=p.skid=p.boosting=0;
  p.shake=0;
  return 'fall';
 }
}

// Pull onto the clear side of the same street without gifting progress or repairs.
export function rescue(p,cars,dt){
 const h=p.ditch;
 p.stuckTime=Math.max(0,p.stuckTime-dt);
 const t=Math.min(1,(rescueTime-p.stuckTime)*2.5);
 p.x+=(h.x-p.x)*dt*9;p.z+=(h.z-p.z)*dt*9;
 p.h=-1.05*t*t;p.pitch=.32*t;p.roll=.17*t*Math.sign(h.lane);
 if(p.stuckTime>1e-8)return;
 for(const back of [6,10,14,2]){
  const side=h.lane>0?-4:4;
  const x=h.x-h.dx*back-h.dz*(side-h.lane);
  const z=h.z-h.dz*back+h.dx*(side-h.lane);
  if(cars.some(q=>q!==p&&q.lives&&!q.wait&&dist(q,{x,z})<3.6))continue;
  resetChassis(p);
  Object.assign(p,{x,z,h:0,a:Math.atan2(h.dx,h.dz),shield:1,bounceRate:-1.7});
  return;
 }
 p.stuckTime=.1;
}
