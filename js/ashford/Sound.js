import {clamp,dist} from './District.js';
const shiftAt=[.24,.42,.60,.77,.93];
const engines=[
 ['V8',.72,2450],['V8',.72,2450],['Buggy',.96,3900],['Diesel',.52,1500],
 ['Esportivo',1,4600],['Diesel',.52,1500],['V8',.72,2450],['V8',.72,2450]
];
export function gearbox(a,dt,v,load){
 a.shiftCooldown=Math.max(0,a.shiftCooldown-dt);
 const before=a.gear;
 if(!a.shiftCooldown){
  if(v>shiftAt[a.gear]&&load>.05)a.gear++;
  else if(a.gear&&v<shiftAt[a.gear-1]-.095)a.gear--;
 }
 if(before!==a.gear){
  a.shiftCooldown=.32;
  a.rpm=before<a.gear?.36:.75;
 }
 const start=a.gear?shiftAt[a.gear-1]:0;
 const ratio=clamp((v-start)/((shiftAt[a.gear]||1.18)-start),0,1);
 const rpm=(a.gear?.32:0)+ratio*(a.gear===5?.29:a.gear?.45:.76)+load*.105;
 if(a.shiftCooldown<.235)a.rpm+=(rpm-a.rpm)*(1-Math.exp(-dt*12));
}
const voices={
 land:[136,25,.32],collapse:[100,24,.82],alarm:[670,315,.4],warning:[800,520,.36],
 power:[290,1220,.44],prize:[420,820,.24],skill:[490,900,.16],
 front:[143,36,.09],free:[215,48,.15],missile:[95,750,.44],mine:[310,63,.22],
 oil:[510,130,.26],smoke:[900,230,.38],shock:[1150,80,.34],repel:[435,965,.4],lure:[1020,760,.42],
 repair:[460,880,.33],barrier:[200,420,.38],wreck:[132,23,1.05],boom:[94,32,.46],
 splat:[140,43,.13],scream:[360,138,.63],cling:[248,74,.34],impact:[295,64,.18]
};
export class Sound{
 constructor(audio,mix){
  this.a=audio;this.mix=mix;
  audio.gearbox=gearbox;
  const c=this.c=audio.listener.context;
  this.out=audio.listener.getInput();
  this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);
  const data=this.noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  this.wind=this.loop('noise',730);
  this.whistle=this.loop('sine',1480);
  this.pass=this.loop('triangle',420);
  this.rumble=this.loop('triangle',260);
  this.lastDist=25;this.note=0;this.next=0;
 }
 loop(type,hz){
  const c=this.c,source=type==='noise'?c.createBufferSource():c.createOscillator();
  if(type==='noise'){source.buffer=this.noise;source.loop=true;}
  else source.type=type;
  const filter=c.createBiquadFilter(),gain=c.createGain();
  filter.frequency.value=hz;gain.gain.value=0;
  source.connect(filter).connect(gain).connect(this.out);source.start();
  return (v,f)=>{
   gain.gain.setTargetAtTime(v,c.currentTime,.11);
   if(f)source.frequency.setTargetAtTime(f,c.currentTime,.09);
  };
 }
 tone(hz,end,len,vol=.09,type='triangle',music=false){
  const c=this.c,t=c.currentTime,g=c.createGain(),o=c.createOscillator();
  o.type=type;o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(end,t+len);
  g.gain.value=0;g.gain.linearRampToValueAtTime(vol*(music?this.mix.music:this.mix.effects),t+.009);
  g.gain.exponentialRampToValueAtTime(.00001,t+len);
  o.connect(g).connect(this.out);o.start();o.stop(t+len);
 }
 burst(seconds,volume,freq){
  const c=this.c,t=c.currentTime,n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
  n.buffer=this.noise;f.frequency.value=freq;g.gain.value=volume*this.mix.effects;
  g.gain.exponentialRampToValueAtTime(.0001,t+seconds);
  n.connect(f).connect(g).connect(this.out);n.start();n.stop(t+seconds);
 }
 event(e,d){
  const k=e.item||e.kind,voice=voices[k];if(!voice)return;
  const vol=1/(1+d*.14);
  if(k==='splat'&&e.combo>1){
   const f=220*2**(Math.min(15,e.combo)/12);
   this.tone(f,f*1.5,.15,vol*.18);
   if(e.horde)this.tone(f*2,f*4,.48,vol*.25);
  }
  this.tone(...voice,vol*(k==='wreck'?.64:.23),k==='scream'?'sawtooth':'triangle');
  if(['wreck','boom','collapse','land','splat','front','free','missile','smoke'].includes(k))
   this.burst(voice[2],vol*(k==='wreck'?1.1:.38),k==='wreck'?1200:2450);
 }
 update(dt,p,gas,race){
  const a=this.a,m=this.mix,t=this.c.currentTime;
  const [family,pitch,cutoff]=engines[p.id],v=p.wait||!p.lives?0:p.speed/p.driver.speed;
  a.pitch=pitch;a.effectsVolume=m.effects;a.motorVolume=p.wait||!p.lives?0:m.motor;
  a.engineTone?.frequency.setTargetAtTime(cutoff,t,.1);
  const before=a.gear;
  a.update(dt,v,p.wait||!p.lives?0:gas,p.skid?1:0);
  const low=family==='Diesel'||family==='V8';
  const base=low?38:61;
  const pulse=family==='Diesel'?1+.12*Math.sin(t*35):1;
  this.rumble(a.motorVolume*(low?.063:.022)*pulse*(a.shiftCooldown>.22?.22:.6+Math.max(0,gas)*.4),base*(1+2.35*a.rpm*pitch));
  if(before!==a.gear&&v>.08)this.burst(.19,.21,before>a.gear?800:1900);
  if(this.gas>0&&gas<=0&&v>.45)this.tone(169,45,.15,.13);
  this.gas=gas;
  this.whistle(p.boosting?.032*m.motor:0,700+v*710);
  this.wind(Math.min(v*v*.13,.26)*m.effects);
  let nearest=25,rival;
  for(const q of race.cars){
   if(q===p||q.wait||!q.lives||q.dummy)continue;
   const d=dist(q,p);if(d<nearest){nearest=d;rival=q;}
  }
  this.pass(rival?.1*m.effects*(1-nearest/25)**2:0,rival?62+rival.speed*4+clamp((this.lastDist-nearest)/Math.max(.001,dt),-25,25):100);
  this.lastDist=nearest;
  if(t>this.next){
   const bass=[55,55,82,55,65,65,98,73,55,55,82,110,49,49,73,65][this.note++%16];
   this.tone(bass,bass,.39,.2,'triangle',true);
   if(this.note%4===1)this.tone(bass*4,bass*4,.94,.06,'sine',true);
   if(race.finale){
    this.tone(bass*2,bass,.15,.25,'sawtooth',true);
    if(this.note%16===1)this.tone(370,740,.94,.085,'sine',true);
   }
   this.next=t+(race.finale?.19:.27);
  }
 }
}
