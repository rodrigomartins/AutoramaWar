import {streetLife} from './StreetLife.js';
import {workshop,destroy,drawBlast} from './Workshop.js';
import * as T from './vendor/three.module.min.js';
import {Batch,car,zombie} from './Models.js';
import {city,object,fire} from './City.js';
import {pickup,pickupStyle,potholeArt} from './StreetArt.js';
import {gates,dist,clamp,locate,along,roads,shortcuts} from './District.js';


export class View{
 constructor(canvas){
  this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  this.renderer.shadowMap.enabled=true;
  this.renderer.shadowMap.type=T.PCFShadowMap;
  const scene=this.scene=new T.Scene();
  scene.background=new T.Color(0x675953);
  scene.fog=new T.Fog(0x897363,85,147);
  this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,220);
  this.batch=new Batch(scene);
  scene.add(new T.HemisphereLight(0xfff0de,0xcac1d7,1.52));
  const sun=this.sun=new T.DirectionalLight(0xffd497,2.42);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.035;
  Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:.1,far:125});
  sun.shadow.camera.updateProjectionMatrix();scene.add(sun,sun.target);
  const rim=this.rim=new T.DirectionalLight(0xafddff,1.42);
  scene.add(rim,rim.target);
  this.flash=new T.PointLight(0xff982d,0,17);
  scene.add(this.flash);
  this.hud=document.querySelector('#overlay').getContext('2d');
  this.marks=[];this.parts=[];this.blasts=[];this.zoom=0;
  this.ray=new T.Raycaster();
  this.resize();
  window.addEventListener('resize',()=>this.resize());
 }
 resize(){
  this.renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
  this.renderer.setSize(innerWidth,innerHeight,false);
  this.hud.canvas.width=innerWidth;this.hud.canvas.height=innerHeight;
 }
 reset(){this.marks=[];this.parts=[];this.blasts=[];this.focus=null;this.zoom=0;this.kick=0;this.rush=0;}
 screen(x,y,z){
  const v=new T.Vector3(x,y,z).project(this.camera);
  return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2];
 }
 aim(p,mouse){
  this.ray.setFromCamera({x:mouse.x/innerWidth*2-1,y:1-mouse.y/innerHeight*2},this.camera);
  const hit=new T.Vector3();
  this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-p.h-1),hit);
  return Math.atan2(hit.x-p.x,hit.z-p.z);
 }
 effects(fx,p){
  for(const e of fx){
   if((e.kind==='land'||e.kind==='splat'&&e.contact||e.kind==='impact')&&e.owner===p.id||
      ['collapse','boom'].includes(e.kind)&&dist(p,e)<15)this.kick=Math.max(this.kick||0,e.kind==='splat'?.105:.29);
   if(e.kind==='wreck'){destroy(this,e);continue;}
   const blood=e.kind==='splat',blast=e.kind==='boom'||e.kind==='collapse';
   if(!blood&&!blast&&!['spark','impact','break'].includes(e.kind))continue;
   if(blood){
    this.marks.push({...e,size:1.55,life:19,a:Math.random()*5,color:0x651419});
    for(let i=0;i<5;i++){
     const push=e.contact?.5:0;
     this.parts.push({...e,y:1,vx:Math.random()*12-6+e.vx*push,vy:5+Math.random()*6,vz:Math.random()*12-6+e.vz*push,
      size:i?.22:.49,length:i?.74:.49,color:i<3?0x758559:0x333139,life:2.4});
    }
   }
   for(let j=0;j<(blast?30:blood?11:7);j++){
    const r=Math.random;
    this.parts.push({...e,y:.8,vx:r()*12-6,vy:r()*10,vz:r()*12-6,
     life:blast?1.32:.8,size:blast?r()*.97+.35:r()*.32+.11,
     color:blood?[0x92161c,0x651012,0x728151][j%3]:blast?[0xffab22,0xff511c,0x29272b][j%3]:0xd9ac68});
   }
  }
 }
 draw(race,p,menu,t,dt,shop=null){
  this.flash.intensity=0;
  if(!menu){
   this.blasts=this.blasts.filter(e=>(e.age+=dt)<2.8);
   for(const e of this.blasts){
    if(e.age>.55||dist(e,p)>42)continue;
    this.flash.position.set(e.x,e.h+3,e.z);
    this.flash.intensity=230*(1-e.age/.55)**2;
   }
  }
  const cam=this.camera,aspect=innerWidth/innerHeight;
  const smooth=1-Math.exp(-dt*4);
  this.rush=(this.rush||0)+((p.boosting?1:0)-(this.rush||0))*smooth;
  this.kick=Math.max(0,(this.kick||0)-dt*1.25);
  this.zoom+=(clamp(p.speed/26,0,1)-this.zoom)*smooth;
  const half=shop?Math.max(3.42,3.98*innerHeight/shop.width)/shop.zoom:menu?Math.max(3.92,6.1/aspect):Math.max(19,24/aspect)*(1+this.zoom*.47+this.rush*.085);
  cam.left=-half*aspect;cam.right=-cam.left;cam.top=half;cam.bottom=-half;cam.updateProjectionMatrix();
  const x=p.x+(menu?0:p.vx*.48),z=p.z+(menu?0:p.vz*.48);
  if(!this.focus||menu||dist(this.focus,p)>30)this.focus={x,z};
  this.focus.x+=(x-this.focus.x)*smooth;this.focus.z+=(z-this.focus.z)*smooth;
  const center=new T.Vector3(this.focus.x,menu?1:0,this.focus.z);
  if(!menu){
   const shake=this.kick+Math.max(0,p.speed/p.driver.speed-.84)*.083+this.flash.intensity*.00125;
   center.x+=shake*Math.sin(t*84);center.z+=shake*Math.cos(t*72);
  }
  const yaw=shop?0:menu?2.36+Math.sin(t*.32)*.17:.7854;
  cam.position.set(Math.sin(yaw)*65,shop?shop.height:menu?31:61,Math.cos(yaw)*65).add(center);
  cam.lookAt(center);
  if(shop){
   cam.setViewOffset(innerWidth,innerHeight,(innerWidth-shop.width)/2,(innerHeight-shop.areaHeight)/2,innerWidth,innerHeight);
  }else if(menu){
   cam.setViewOffset(innerWidth,innerHeight,innerWidth*(aspect>1.18?-.157:0),innerHeight*(aspect>1.18?.025:.075),innerWidth,innerHeight);
  }else if(cam.view?.enabled)cam.clearViewOffset();
  cam.updateMatrixWorld();
  this.sun.position.set(-29,46,-19).add(center);this.sun.target.position.copy(center);
  this.rim.position.set(6,7,9).add(center);this.rim.target.position.copy(center);
  const b=this.batch,put=b.put.bind(b);
  b.begin();
  if(shop)workshop(b,t);
  else city(b,p,t,menu,p.next,race.trial);
  const ctx=this.hud;
  ctx.clearRect(0,0,innerWidth,innerHeight);
  if(menu)car(b,p,t,true);
  else{
   const close=o=>dist(p,o)<65;
   if(!race.trial)streetLife(this,race,p,t);
   for(const o of race.props)if(!o.broken&&close(o))object(b,o);
   for(const h of race.holes)if(close(h))potholeArt(b,h);
   for(const o of race.items){
    if(o.delay||!close(o))continue;
    pickup(b,o,t);
    const style=pickupStyle[o.kind];
    this.label(o.x,o.kind==='ammo'?2.35:3.26,o.z,style.symbol,style.ink,style.light,13);
   }
   if(!race.trial)for(const s of shortcuts){
    if(s.section!==p.next||dist(p,s.edge.a)>40)continue;
    this.label(s.entry.x,3.8,s.entry.z,'HORDA • −'+s.saving+' m','#fff2dd','#992b18',12);
    this.label(s.detour.x,3.8,s.detour.z,'DESVIO','#191a20','#ffc43d',12);
   }
   for(const z of race.zeds)if(!z.dead&&close(z))zombie(b,z,t);
   this.labels=[];
   for(const q of race.cars){
    if(q.wait||!q.lives||!close(q))continue;
    car(b,q,t);
    if(q.draft||q.boosting){
     const trail=b.local(q.x,q.h+.32,q.z,q.a);
     for(const d of [-1,1])for(let j=0;j<4;j++)
      trail(d*(1.17+j*.1),.05,-2.5-j*1.48-(t*18)%1.48,.085,.075,1.1,q.surge?0xea83ff:0x68efff);
    }
    if(q!==p && dist(q,p)>5){
     const [u,v]=this.screen(q.x,3.8,q.z);
     if(!this.labels.some(([x,y])=>Math.abs(u-x)<62&&Math.abs(v-y)<23)){
      this.label(q.x,3.8,q.z,q.dummy?'ALVO':(q.id===race.rival?(race.boss?'CHEFE ':'RIVAL '):'')+q.driver.name.split(' ')[0]+'  '+q.lives,'#f9eee2',q.id===race.rival?'#a2381a':'#17191de0',11);
      this.labels.push([u,v]);
     }
    }
    if(q.hp/q.driver.hp<.6){
     for(let j=0;j<4;j++){
      const v=(t+j*.25)%1;
      put(q.x+Math.sin(q.a)*1.5-v*q.vx*.17,q.h+1.57+v*2,q.z+Math.cos(q.a)*1.5-v*q.vz*.17,
       .58+v,.7+v,.55+v,0x423e3d,j,v,0,2);
     }
     if(q.hp<20)fire(b,q.x,q.z,t);
    }
    if(!q.h&&q.speed>5&&(q.skid||q.blood)&&dt>0&&t-(q.lastMark||0)>.035){
     q.lastMark=t;
     if(q.skid)this.parts.push({x:q.x-Math.sin(q.a)*2,z:q.z-Math.cos(q.a)*2,y:.29,
      vx:0,vy:2,vz:0,life:.36,size:.61,color:0x968975});
     for(const s of [-1,1])this.marks.push({x:q.x+s*Math.cos(q.a)-Math.sin(q.a)*1.5,
      z:q.z-s*Math.sin(q.a)-Math.cos(q.a)*1.5,a:q.a,size:.29,color:q.blood?0x7d1819:0x222326,life:9});
    }
   }
   if(p.target&&!p.target.wait&&p.target.lives){
    const [x,y]=this.screen(p.target.x,1,p.target.z);
    ctx.beginPath();ctx.arc(x,y,28,0,Math.PI*2);ctx.strokeStyle='#ff5925';ctx.lineWidth=3;ctx.stroke();
    this.label(p.target.x,5.5,p.target.z,'E / Y','#fff','#ba341c',12);
   }
   for(const s of race.shots)if(close(s)){
    const guided=s.mode==='missile';
    put(s.x,s.h,s.z,guided?.44:.21,.25,1.35,guided?0xff5425:0xffdf59,s.a);
    if(guided)for(let i=1;i<=5;i++)put(s.x-Math.sin(s.a)*i*.68,s.h,s.z-Math.cos(s.a)*i*.68,.55,.44,.74,i<3?0xffb016:0x877b72,s.a,t,0,2);
   }
   for(const o of race.traps)if(close(o)){
    const {x,z,k}=o;
    if(k==='smoke')for(let j=0;j<8;j++)put(x+Math.sin(j)*1.3,1+(t+j*.37)%2,z+Math.cos(j),2.6,2.4,2.3,0x757075,j,t,0,2);
    else if(k==='oil')put(x,.067,z,4.7,.04,4.7,0x191724,0,0,0,1);
    else{
     put(x,.19,z,1.33,.33,1.33,0x222124,0,0,0,1);
     put(x,.38,z,.74,.12,.74,k==='lure'?0xff49ef:Math.sin(t*16)>0?0xff3610:0xffb31a,0,0,0,1);
    }
   }
   for(const e of this.blasts)if(close(e))drawBlast(this,b,e);
   this.marks=this.marks.slice(-600).filter(m=>(m.life-=dt)>0);
   for(const m of this.marks)if(close(m))put(m.x,.056,m.z,m.size,.02,m.scorch?5.7:1.76,m.color,m.a,0,0,m.scorch?1:0);
   this.parts=this.parts.slice(-430).filter(o=>(o.life-=dt)>0);
   for(const a of this.parts){
    a.x+=a.vx*dt;a.z+=a.vz*dt;a.vy-=20*dt;a.y=Math.max(.15,a.y+dt*a.vy);
    if(a.kind==='wreck'){
     if(a.y<=.15){a.vy*=-.39;a.vx*=.66;a.vz*=.66;a.spin*=.72;}
     const spin=a.life*a.spin;
     if(a.tire){
      put(a.x,Math.max(.43,a.y),a.z,.9,.42,.9,a.color,a.a,spin,1.57,1);
      put(a.x,Math.max(.43,a.y),a.z,.5,.46,.5,0x776a5d,a.a,spin,1.57,1);
     }else put(a.x,a.y,a.z,a.size,a.panel?.11:.08,a.panel?1.38:.64,a.color,a.a,spin,spin*.43);
     continue;
    }
    put(a.x,a.y,a.z,a.size,a.size*.8,a.length||a.size*1.52,a.color,a.vx,a.y>.15?a.life*9:0,0,a.length?0:2);
   }
   const e=race.event;
   if(e?.started&&e.section===2&&close(e)){
    for(let i=0;i<15;i++)put(e.x+Math.sin(i)*5,1+(i+t)%4,e.z+Math.cos(i)*8,4,4,5,0x6a6561,i,t,0,2);
   }
   for(const [i,g] of gates.entries())if(!race.trial&&close(g)){
    this.label(g.x,4,g.z,g.key+'  '+g.name.toUpperCase(),i===p.next?'#171619':'#fff',i===p.next?'#ffbf35':'#17191dcc',13);
   }
   if(!p.wait&&!p.ditch&&p.lives){
    const [sx,sy]=this.screen(p.x,p.h+1,p.z);
    const radius=innerHeight/half*1.6;
    ctx.beginPath();ctx.ellipse(sx,sy+innerHeight/half*.43,radius,radius*.7,0,0,Math.PI*2);
    ctx.strokeStyle='#121519';ctx.lineWidth=4;ctx.stroke();
    ctx.strokeStyle=p.shield?'#76fafa':'#ffce42';ctx.lineWidth=2;ctx.stroke();
    if(!race.trial){
    const loc=locate(p);
    const ahead=along(loc.route,loc.s+Math.max(10,p.speed*.95));
    const [gx,gy]=this.screen(ahead.x,1,ahead.z);
    const arrow=Math.atan2(gy-sy,gx-sx);
    ctx.save();ctx.translate(sx,sy);ctx.rotate(arrow);ctx.translate(radius+31,0);
    ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(-7,-11);ctx.lineTo(-3,0);ctx.lineTo(-7,11);ctx.closePath();
    ctx.fillStyle='#ffbf35';ctx.strokeStyle='#171719';ctx.lineWidth=4;ctx.stroke();ctx.fill();ctx.restore();
    }
    const [ax,ay]=this.screen(p.x+Math.sin(p.aim)*9,p.h+1,p.z+Math.cos(p.aim)*9);
    ctx.beginPath();ctx.arc(ax,ay,9,0,Math.PI*2);ctx.strokeStyle='#131416';ctx.lineWidth=4;ctx.stroke();
    ctx.strokeStyle=p.jam?'#ff6a42':'white';ctx.lineWidth=1.6;ctx.stroke();
   }
   if(!race.trial)this.map(race,p);
  }
  b.end();this.renderer.render(this.scene,cam);
 }
 label(x,y,z,msg,color,bg,size){
  const [u,v]=this.screen(x,y,z),c=this.hud;
  c.font='900 '+size+'px Arial';c.textAlign='center';
  const w=c.measureText(msg).width+11;
  c.fillStyle=bg;c.fillRect(u-w/2,v-size/2-4,w,size+8);
  c.fillStyle=color;c.fillText(msg,u,v+size*.35);
 }
 map(race,p){
  const c=this.hud,w=clamp(innerWidth*.15,135,205);
  c.save();c.translate(innerWidth-w-22,innerHeight-w-24);
  c.fillStyle='#101317d9';c.fillRect(0,0,w,w);
  c.translate(w*.5,w*.5);c.scale(w/820,w/820);c.rotate(-Math.PI/4);c.translate(-225,75);
  c.strokeStyle='#827f76';c.lineWidth=14;c.lineCap='round';
  for(const e of roads){c.beginPath();c.moveTo(e.a.x,e.a.z);c.lineTo(e.b.x,e.b.z);c.stroke();}
  c.lineWidth=10;c.strokeStyle='#ff6535';
  for(const {edge} of shortcuts){
   c.beginPath();c.moveTo(edge.a.x,edge.a.z);c.lineTo(edge.b.x,edge.b.z);c.stroke();
  }
  const dot=(o,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(o.x,o.z,r,0,Math.PI*2);c.fill();};
  if(p.lap>=2){c.beginPath();c.moveTo(0,-50);c.lineTo(0,-150);c.stroke();}
  for(const o of race.sites)if(o.age>=0&&!o.done)dot(o,14,'#ff4536');
  for(const h of race.holes)if(h.large)dot(h,8,'#08090b');
  if(race.event)dot(race.event,34,'#ff5539');
  for(const q of race.cars)if(q.lives)dot(q,12,q.id===race.rival?'#ff3e86':'#fc8264');
  dot(gates[p.next],25,'#ffc035');dot(p,21,'#111');dot(p,15,'#fff');c.restore();
 }
}
