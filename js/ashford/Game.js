import {Garage} from './Garage.js';
import {powerNames} from './Pack.js';
import {catalog,rewards,mission,advance} from './Build.js';
import {Sound} from './Sound.js';
import {drivers,clamp,dist,gates,wrap} from './District.js';
import {Race,step} from './Race.js';
import {View} from './View.js';
import {GameAudio} from '../Audio.js';
import {Group} from 'three';

document.head.insertAdjacentHTML('beforeend','<link rel="stylesheet" href="js/ashford/game.css">');
document.body.insertAdjacentHTML('beforeend',`
<canvas id="view"></canvas><canvas id="overlay"></canvas>
<section id="menu">
 <header><div><h1>Autorama<span>War</span></h1><span class="detail">Ashford &nbsp; / &nbsp; Distrito da Estação</span></div>
 <div class="options"><select aria-label="Assistência de mira" id="assist"><option value="0">Mira livre</option><option value="1" selected>Assistência leve</option><option value="2">Assistência forte</option></select>
 <button id="help">Controles</button><button id="sound">Som ligado</button></div></header>
 <div id="selection"><article id="bio"></article>
 <div id="format"><select id="mode" aria-label="Modo"><option value="quick">Corrida rápida</option><option value="career">Carreira</option></select>
 <select id="difficulty" aria-label="Dificuldade"><option value="0">Fácil</option><option value="1" selected>Normal</option><option value="2">Difícil</option></select>
 <select id="budget" aria-label="Orçamento"><option value="1200">1.200 cr</option><option value="2400" selected>2.400 cr</option><option value="5000">5.000 cr</option><option value="20000">20.000 cr</option></select>
 <button id="budgetReset" title="Restaurar todos os carros da corrida rápida">Repor presets</button>
 <button id="record" hidden title="Ver progresso da comunidade"></button></div></div>
 <footer><div><div class="eyebrow">Escolha seu piloto</div><div id="roster"></div></div>
 <div class="launch"><span class="detail">8 pilotos &nbsp; / &nbsp; 3 voltas &nbsp; / &nbsp; 3 vidas</span>
 <button id="custom">Garagem 3D &nbsp; +</button><button id="start" class="primary">Correr agora <span>❯❯</span></button></div></footer>
</section>
<section id="hud" hidden>
 <div id="hurt"></div>
 <div class="top"><div class="plate" id="position"></div><div class="plate" id="lap"></div></div>
 <div id="objective"></div><div id="radio" hidden></div><div id="chain"></div><div id="threat"></div><div id="message"></div><div id="count"></div>
 <div class="base"><div class="plate" id="status"></div><div class="plate" id="combat"></div></div>
</section>
<section id="dialog" hidden><div class="panel"></div></section>`);
const $=id=>document.getElementById(id);
const view=new View($('view'));
const keys=new Set(),mouse={x:0,y:0,moved:false};
let selected=0,mode='menu',race=new Race(),watch=0,muted=false,audio,ctx;
let countdown=0,notice='',expires=0,previous=performance.now(),lag=0,elapsed=0;
let radioUntil=0,rumbleUntil=0;
function radio(id,phrase){
 const box=$('radio'),driver=drivers[id];
 const line=document.createElement('span');
 line.textContent=driver.name.split(' ')[0]+' • '+phrase;
 box.replaceChildren(portrait(driver),line);
 radioUntil=race.time+2.7;
}
function vibrate(force,duration){
 const motor=pad()?.vibrationActuator;
 if(!motor?.playEffect||race.time<rumbleUntil||mode!=='play')return;
 rumbleUntil=race.time+duration/1000;
 try{motor.playEffect('dual-rumble',{duration,strongMagnitude:force,weakMagnitude:force*.66}).catch(()=>{});}catch{}
}
let sound,settled=true,finishDelay=0,summary='';
const mix={motor:.68,effects:.78,music:.21};
const garage=new Garage(()=>choose(selected),menu,start);
function openShop(){
 settle(false);state('garage');view.reset();choose(selected);garage.show();
}
$('custom').onclick=openShop;
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];

function portrait(d){
 const canvas=document.createElement('canvas');
 canvas.width=32;canvas.height=28;
 const c=canvas.getContext('2d'),id=d.id;
 const box=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
 const skin=['#d39265','#c08355','#f0b37b','#e2a077','#a65433','#8b4937','#cf9059','#e19b70'][id];
 const hair=['#40252a','#462c24','#16191a','#8e4123','#211e21','#dfcead','#301e18','#33261e'][id];
 const black='#191b20';
 box(0,0,32,28,d.color);
 for(let j=0;j<28;j++)box(0,j,30-j,1,'#15141c55');
 box(6,4,19,15,hair);box(9,2,14,19,hair);
 box(4,24,24,4,d.trim);box(8,22,17,5,d.trim);box(13,17,7,7,skin);
 box(9,7,15,11,skin);box(11,17,11,4,skin);box(7,12,2,4,skin);
 box(19,8,5,10,'#64251d44');box(17,12,2,4,'#713c3177');
 box(12,9,4,2,hair);box(20,9,4,2,hair);
 for(const x of [13,20]){box(x,12,3,1,'#fff2d6');box(x+1,12,2,1,black);}
 box(16,17,5,1,black);
 if(id===0||id===5){box(6,7,5,15,hair);box(9,5,9,4,hair);}
 if(id===1||id===7){box(6,3,18,5,d.trim);box(8,1,12,4,d.trim);box(9,7,19,2,d.trim);}
 if(id===3||id===7){box(9,15,5,6,hair);box(12,18,11,5,hair);box(14,16,9,1,hair);}
 if(id===2||id===4){box(6,3,19,7,black);box(8,10,18,5,d.trim);box(11,11,9,1,'#a4eff2');box(6,11,4,8,black);}
 if(id===5){for(const x of [11,19]){box(x,10,6,5,black);box(x+1,11,4,3,'#77a3a4');}}
 if(id===6){box(9,15,15,5,d.trim);box(12,19,10,4,d.trim);box(6,7,19,2,d.trim);}
 return canvas;
}
for(const d of drivers){
 const button=document.createElement('button');
 button.style.setProperty('--paint',d.color);
 button.append(portrait(d));button.insertAdjacentHTML('beforeend','<b>'+d.name.split(' ')[0]+'</b>');
 button.onclick=()=>choose(d.id);$('roster').append(button);
}
function choose(id){
 selected=(id+8)%8;
 garage.id=selected;garage.sync();
 race=new Race(selected,1,{build:garage.build});
 const d=race.cars[0].driver;
 [...$('roster').children].forEach((el,i)=>el.classList.toggle('selected',i===selected));
 $('bio').innerHTML='<div class="eyebrow">Piloto &nbsp; 0'+(selected+1)+' / 08</div><h2>'+d.name+'</h2><h3>'+d.model+'</h3><p>'+d.style+'</p>'+
 [['Velocidade',d.speed-12],['Blindagem',d.hp/14.3],['Direção',d.grip*8]].map(([label,n])=>
 '<div class="stat">'+label+'<div><i style="width:'+clamp(Math.round(n)*10,0,100)+'%"></i></div></div>').join('');
}
choose(0);
const pad=()=>Array.from(navigator.getGamepads?.()||[]).find(Boolean);
function state(name){
 mode=name;keys.clear();lag=0;
 garage.root.hidden=name!=='garage';
 $('menu').hidden=name!=='menu';$('hud').hidden=!['play','watch'].includes(name);
 $('dialog').hidden=['play','watch','menu','garage'].includes(name);
 document.body.style.cursor=name==='play'?'crosshair':'default';
 if(audio)audio.listener.setMasterVolume(!muted&&['play','watch'].includes(name)?.62:0);
}
function start(trial=false){
 settle(false);
 settled=trial;finishDelay=0;summary='';
 document.activeElement?.blur();
 if(!audio&&window.AudioContext){
  try{
   audio=new GameAudio();
   const engine=new Group();
   engine.position.z=-12;
   view.camera.add(engine);
   audio.init(view.camera,engine);
   ctx=audio.listener.context;sound=new Sound(audio,mix);
   ctx.resume();audio.unlocked=true;audio.startSounds();
  }catch(e){console.warn(e);audio=null;}
 }
 if(audio){audio.rpm=0;audio.gear=0;audio.shiftCooldown=0;ctx.resume();}
 radioUntil=rumbleUntil=0;
 const job=garage.permanent&&!trial?mission(garage.wallet,selected):{};
 watch=0;race=new Race(selected,seed(),{build:garage.build,difficulty:+$('difficulty').value,trial,...job});
 if(job.cleared)race.cars[0].nitro+=5*job.cleared;
 if(job.rival!=null)radio(job.rival,job.boss?'Este bairro é meu!':'Nos vemos na chegada.');
 view.reset();countdown=trial?0:3;expires=0;mouse.moved=false;
 state('play');
}
function beep(frequency,seconds=.1,type='sine'){
 if(!ctx||muted)return;
 sound?.tone(frequency,frequency,seconds,.09,type);
}
function settle(finished){
 if(settled)return;
 settled=true;
 const p=race.cars[0],b=garage.build;
 b.ammo={...p.stock};
 b.marks+=p.kills;
 if(finished){
  const order=race.order(),rank=race.ended?.winner===p?1:order.indexOf(p)+1,receipt=rewards(p,rank);
  let report='';
  if(garage.permanent){
   const duel=p.lives>0&&rank<order.findIndex(q=>q.id===race.rival)+1;
   const result=advance(garage.wallet,p,rank,duel);
   Object.assign(receipt,result.receipt);report=result.report;
  }
  const total=Object.values(receipt).reduce((a,b)=>a+b,0);
  const w=garage.wallet;
  if(garage.permanent){
   w.cash+=total;w.rounds++;
   if(race.ended?.winner===p)w.wins++;
  }
  summary='<p class="payout"><b>'+(garage.permanent?'Recebido':'Pontuação')+' · '+total+' cr</b><br>'+
   Object.entries(receipt).filter(([,v])=>v).map(([k,v])=>k+' +'+v).join('  •  ')+'<br>Melhor sequência • '+p.bestCombo+(report?'<br>'+report:'')+'</p>';
 }
 garage.save();
}
function menu(){settle(false);state('menu');view.reset();choose(selected);}
$('start').onclick=()=>start();
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'Som desligado':'Som ligado';};
function panel(title,subtitle,body,buttons){
 const el=document.querySelector('.panel');
 el.innerHTML='<div class="eyebrow">'+subtitle+'</div><h2>'+title+'</h2>'+body+'<div class="row"></div>';
 buttons.forEach(([text,fn],i)=>{
  const b=document.createElement('button');b.textContent=text;b.onclick=fn;
  if(!i)b.className='primary';el.lastChild.append(b);
 });
}
let returnTo='menu';
function pause(){
 if(mode==='garage'){menu();return;}
 if(mode==='pause'){state(returnTo);return;}
 if(!['play','watch','menu'].includes(mode))return;
 returnTo=mode;state('pause');
 const help=returnTo==='menu';
 panel(help?'Controles':'Pausa',race.trial?'Ashford · Teste livre':garage.permanent?'Ashford · Carreira':'Ashford · Corrida rápida',`
 <p>Complete 3 voltas em primeiro ou seja o último com vidas. Cruze A, B, C e D em ordem. A seta âmbar sugere uma rota. Use atalhos e derrape para soltar zumbis.</p>
 <table><tr><th>Ação</th><th>Teclado e mouse</th><th>Xbox</th></tr>
 <tr><td>Dirigir</td><td>WASD ou setas</td><td>RT / LT e esquerdo</td></tr>
 <tr><td>Mirar e disparar</td><td>Mouse e esquerdo</td><td>Direito e RB</td></tr>
 <tr><td>Frontal / traseiro</td><td>Direito / Q</td><td>LB / B</td></tr>
 <tr><td>Míssil no alvo / Utilitário</td><td>Cursor + E / F</td><td>Direito + Y / ↑</td></tr>
 <tr><td>Derrapar / nitro</td><td>Espaço / Shift</td><td>X / A</td></tr>
 <tr><td>Bônus roxo</td><td>C</td><td>↓</td></tr>
 <tr><td>Pausar</td><td>Esc</td><td>Menu</td></tr></table>
 <p>Coletas &nbsp; <b style="color:#7fff94">✚ Reparo</b> &nbsp; <b style="color:#ffca43">III Munição</b> &nbsp; <b style="color:#57edff">» Nitro</b></p>
 <p>As vias laranja cortam 100 m e atravessam hordas. Buracos pequenos reduzem a velocidade. Nas crateras com marcas laranja o resgate leva 3 segundos.</p>
 <p>Caixas roxas dão um bônus por vez. Pulso afasta a horda, Socorro repara, Arrancada acelera, Fantasma protege e acelera, Tempestade também repara. Atacar encerra a proteção. Quem fica atrás tem mais chances de receber os bônus fortes.</p>
 <p>Pegue o vácuo, solte uma derrapagem ou raspe na borda dos buracos. Cada 5 zumbis em sequência rende nitro. Aos 10 há impulso. Fuja das marcações vermelhas. Na última volta o túnel abre após a largada.</p>
 <p>Aponte diretamente para o carro até ver o círculo vermelho. Objetivo secundário • elimine 10 zumbis.</p>
 <div class="levels">${Object.entries(mix).map(([k,v],i)=>'<label>'+['Motor','Efeitos','Música'][i]+' <input type="range" min="0" max="100" data-mix="'+k+'" value="'+Math.round(v*100)+'"></label>').join('')}</div>
 <div class="row"><label for="setting">Mira</label><select id="setting">${$('assist').innerHTML}</select></div>`,
 help?[['Voltar',pause]]:[['Continuar',pause],['Reiniciar',()=>start(race.trial)],['Garagem',openShop],['Menu',menu]]);
 for(const slider of document.querySelectorAll('[data-mix]'))slider.oninput=()=>mix[slider.dataset.mix]=slider.value/100;
 $('setting').value=$('assist').value;$('setting').onchange=()=>$('assist').value=$('setting').value;
}
$('help').onclick=pause;
$('record').onclick=()=>{
 const w=garage.wallet,job=mission(w,selected);
 returnTo='menu';state('pause');
 const rows=Array.from({length:4},(_,i)=>{
  const area=mission({districts:i},selected);
  const status=i<job.cleared?'Livre':i>job.cleared?'Bloqueado':job.boss?'Duelo':(w.influence||0)+'/2';
  return '<tr class="'+(i===job.cleared?'you':'')+'"><td>'+area.area+'</td><td>'+drivers[area.rival].name+'</td><td>'+status+'</td></tr>';
 }).join('');
 panel('Comunidade',job.cleared+'/4 bairros • '+(w.people||0)+' moradores • '+(75+5*job.cleared)+' nitro inicial',
  '<table><tr><th>Bairro</th><th>Chefe</th><th>Controle</th></tr>'+rows+'</table>'+
  '<p>Termine com pelo menos uma volta e uma vida. Fique no top 4 ou elimine 25 zumbis para ganhar influência. Com dois pontos, o chefe vem com o carro reforçado.</p>'+
  '<p>Suba ao pódio à frente do chefe para libertar o bairro. Cada conquista traz cinco moradores, 700 créditos e mais cinco pontos de nitro na largada.</p>',
  [['Voltar',menu],['Correr',()=>start()]]);
};
function results(){
 const {winner,reason}=race.ended;
 settle(true);state('result');
 const order=race.order();
 if(winner)order.unshift(...order.splice(order.indexOf(winner),1));
 panel(winner?winner===race.cars[0]?'Vitória!':winner.driver.name+' venceu':'Empate',reason+' · '+clock(race.time),
 '<table><tr><th>#</th><th>Piloto</th><th>Vidas</th><th>Abates</th><th>Zumbis</th></tr>'+
 order.map((p,i)=>'<tr class="'+(p===race.cars[0]?'you':'')+'"><td>'+(i+1)+'</td><td>'+p.driver.name+'</td><td>'+p.lives+'</td><td>'+p.kills+'</td><td>'+p.zombies+'</td></tr>').join('')+'</table>'+summary,
 [['Revanche',()=>start()],['Garagem',openShop],['Menu',menu]]);
}
function eliminated(){
 settle(true);state('out');
 const p=race.cars[0];
 panel('Fim das vidas','Eliminado · '+clock(race.time),'<p>Último dano por '+p.cause+'. Você eliminou '+p.kills+' carros e atropelou ou derrubou '+p.zombies+' zumbis.</p>'+summary,
 [['Revanche',()=>start()],['Garagem',openShop],['Assistir',()=>state('watch')],['Menu',menu]]);
}
window.addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(e.code==='Escape'){pause();return;}
 if(e.target.tagName==='SELECT'&&mode!=='play')return;
 if(mode==='menu'){
  if(e.code==='ArrowLeft'||e.code==='ArrowRight')choose(selected+(e.code==='ArrowLeft'?-1:1));
  if(e.code==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();start();}
 }
 if(mode==='play'){
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
  if(race.trial&&e.code==='KeyR'){
   const p=race.cars[0];p.shield=0;race.damage(p,10000,null,'Teste de impacto');
  }
  keys.add(e.code);
 }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();if(['play','watch'].includes(mode))pause();});
window.addEventListener('pointermove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;mouse.moved=true;});
window.addEventListener('pointerdown',e=>{if(mode==='play')keys.add('mouse'+e.button);});
window.addEventListener('pointerup',e=>keys.delete('mouse'+e.button));
window.addEventListener('contextmenu',e=>{if(mode==='play')e.preventDefault();});
const down=(...codes)=>codes.some(k=>keys.has(k));
let pressed=[];
function controller(g){
 const next=g?g.buttons.map(b=>b.pressed):[];
 const tap=i=>next[i]&&!pressed[i];
 if(mode==='menu'){
  if(tap(14)||tap(15))choose(selected+(tap(14)?-1:1));
  if(tap(0))start();
  else if(tap(9))pause();
 }else if(mode==='result'||mode==='out'||mode==='pause'){
  const buttons=document.querySelectorAll('.panel button');
  if(tap(12)||tap(13)||tap(14)||tap(15)){
   const i=Array.from(buttons).indexOf(document.activeElement);
   buttons[(i+(tap(12)||tap(14)?-1:1)+buttons.length)%buttons.length].focus();
  }
  if(tap(0))(document.activeElement.closest('.panel button')||buttons[0]).click();
  else if(tap(1)||tap(9)){if(mode==='pause')pause();else menu();}
 }else if(tap(9))pause();
 pressed=next;
}
function input(g,p){
 const axis=i=>Math.abs(g?.axes[i]||0)>.16?g.axes[i]:0;
 const stick=axis(2)||axis(3);
 if(stick)mouse.moved=false;
 let aim=stick?Math.atan2(axis(2)+axis(3),axis(3)-axis(2)):mouse.moved?view.aim(p,mouse):p.a;
 const assist=Number($('assist').value);
 p.target=null;
 if(p.driver.actions.missile){
  let best=stick?.26:Math.max(28,innerHeight*.047);
  for(const q of race.cars){
   if(q===p||q.ditch||q.wait||!q.lives||q.shield||dist(p,q)>45)continue;
   const [x,y]=view.screen(q.x,q.h+1,q.z);
   const delta=stick?Math.abs(wrap(Math.atan2(q.x-p.x,q.z-p.z)-aim)):mouse.moved?Math.hypot(x-mouse.x,y-mouse.y):Infinity;
   if(delta<best){best=delta;p.target=q;}
  }
 }
 if(assist){
  let best=assist===1?.18:.44,lock=aim;
  for(const q of [...race.cars,...race.zeds]){
   if(q===p||q.ditch||q.dead||q.host||q.wait||q.lives===0||q.shield||dist(p,q)>38)continue;
   const a=Math.atan2(q.x-p.x,q.z-p.z),diff=Math.abs(wrap(a-aim));
   if(diff<best){best=diff;lock=a;}
  }
  aim+=wrap(lock-aim)*(assist===1?.65:1);
 }
 return {aim,gas:clamp(down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+(g?.buttons[7]?.value||0)-(g?.buttons[6]?.value||0),-1,1),
  steer:down('KeyA','ArrowLeft')-down('KeyD','ArrowRight')-axis(0),
  power:down('KeyC')||pressed[13],drift:down('Space')||pressed[2],boost:down('ShiftLeft','ShiftRight')||pressed[0],
  missile:down('KeyE')||pressed[3],target:p.target,utility:down('KeyF')||pressed[12],
  free:down('mouse0')||pressed[5],front:down('mouse2')||pressed[4],rear:down('KeyQ')||pressed[1]};
}

function hud(p){
 const rank=race.order().indexOf(p)+1,gate=gates[p.next];
 $('radio').hidden=radioUntil<=race.time||countdown>0||p.wait>0;
 $('hud').classList.toggle('finale',!!race.finale);
 const danger=race.raids.find(o=>o.owner===p.id&&o.age<1.12&&dist(o,p)<40);
 $('threat').textContent=danger?'BARRIL • DESVIE':p.lap===2&&p.next===0&&p.z>-48?'ÚLTIMA VOLTA • TÚNEL ABERTO':'';
 const chain=$('chain');
 chain.hidden=!p.comboTime||p.combo<2;
 if(!chain.hidden){
  chain.textContent=(p.combo>=10?'FÚRIA ':p.combo>=5?'HORDA ':'COMBO ')+p.combo;
  chain.style.setProperty('--remaining',p.comboTime/2.6*100+'%');
 }
 const meter=(v,color)=>'<div class="meter"><i style="width:'+clamp(v,0,100)+'%;background:'+color+'"></i></div>';
 const update=(id,html)=>{if($(id).innerHTML!==html)$(id).innerHTML=html;};
 if(race.trial){
  update('position','<b>TESTE LIVRE</b> • Esc para voltar à oficina');
  update('lap','Alvos '+p.kills+' • Zumbis '+p.zombies);
 }else{
 update('position','<div><small>Posição</small><span class="big">'+rank+'º / 8</span></div><div><small>Volta</small><span class="big">'+Math.min(3,p.lap+1)+'/3</span></div><div><small>Tempo</small>'+clock(race.time)+'</div>');
 update('lap','<div><small>Próximo &nbsp; '+Math.ceil(dist(p,gate))+' m</small><b class="gold">'+gate.key+' • '+gate.name+'</b></div><div><small>Vidas</small><span class="gold">'+'◆'.repeat(p.lives)+'◇'.repeat(3-p.lives)+'</span></div>');
 }
 update('status','<small>'+p.driver.name+'</small><span class="big">'+Math.round(p.speed*3.6)+'</span> km/h &nbsp; • &nbsp; '+Math.ceil(p.hp)+' HP · '+((audio?.gear||0)+1)+'ª'+meter(Math.round(100*p.hp/p.driver.hp),p.hp<40?'#fa5336':'#fabe3b')+'NITRO'+meter(Math.round(p.nitro),'#65eada'));
 const hotkeys={front:'Dir',free:'Esq',missile:'E',rear:'Q',utility:'F'};
 update('combat','<small>'+(p.jam?'Pane • busque reparo':'Munição • caixas III')+'</small>'+
  Object.entries(p.driver.actions).map(([mode,k])=>'<div class="stock"><em>'+hotkeys[mode]+'</em>'+catalog[k].name+' <b class="'+(!p.stock[k]?'empty':'')+'">'+p.stock[k]+'</b></div>').join(''));
 if(!race.trial)update('objective',(race.finale?'ALERTA FINAL • ':'')+'Zumbis '+p.zombies+(p.zombies<10?'/10':' ✓')+'  •  '+(p.bounty+Math.min(360,120*p.hordes))+' cr'+
   (p.draft?' • VÁCUO':'')+(p.surge?' • IMPULSO':p.charge>.36?' • SOLTE A DERRAPAGEM':'')+
   (p.power?'<div class="prize">C / ↓ &nbsp; '+powerNames[p.power]+'</div>':''));
 else update('objective','Munição sem custo • R para testar a explosão');
 $('hurt').style.opacity=p.hit*3;
 const ev=race.event;
 $('message').textContent=p.ditch?'Preso na cratera • Resgate em '+Math.ceil(p.stuckTime)+' s':mode==='watch'?'Assistindo • '+p.driver.name:p.cling?'Zumbi preso! Derrape na curva':expires>race.time?notice:
  ev&&race.time<ev.start+3?ev.name:p.hp/p.driver.hp<.45?'Direção e motor avariados • Busque +':p.hp/p.driver.hp<.60?'Motor avariado • Busque +':'';
 update('count',race.trial&&!p.wait?'':countdown>0?Math.ceil(countdown)+'<small>3 voltas ou último sobrevivente</small>':race.time<.8?'VAI!':
  p.wait>0&&p.wait<1.9?'Volta em '+Math.ceil(p.wait)+'<small>'+p.cause+' • '+p.lives+' vida(s)</small>':'');
}
function feedback(p){
 view.effects(race.fx,p);
 for(const e of race.fx){
  if(e.kind==='duel'){
   if(e.victim===p.id)radio(e.attacker,e.revenge?'Agora estamos quites.':'Tenta me alcançar!');
   if(e.attacker===p.id)radio(e.victim,e.revenge?'Você levou essa.':'Eu vou te pegar!');
  }
  if(e.kind==='finale'){beep(740,.9);notice='Alerta • Túnel aberto na volta 3';expires=race.time+3;}
  if(e.kind==='lastLap'&&e.owner===p.id)beep(890,.6);
  if(e.owner===p.id){
   if(e.text&&e.kind!=='warning'){notice=e.text;expires=race.time+1.5;}
   if(e.kind==='land'||e.kind==='impact'||e.kind==='fall')vibrate(.8,170);
   if(e.kind==='power'||e.horde)vibrate(.48,115);
   if(e.kind==='splat'&&e.contact)vibrate(.22,58);
  }
  if(e.kind==='bump'&&e.owner===p.id){
   notice='Buraco • Velocidade reduzida';expires=race.time+.85;
  }
  if(e.kind==='alert')beep(540,.5,'triangle');
  if(e.kind==='splat'&&e.owner===p.id&&e.horde){
   notice=e.combo%10===0?'Fúria! Impulso + nitro':'Horda! +22 nitro';expires=race.time+1.25;
  }
  if(dist(e,p)>24)continue;
  sound?.event(e,dist(e,p));
  if(['wreck','boom','impact','break','bump','fall'].includes(e.kind))audio?.playImpact(['wreck','boom'].includes(e.kind)?9:3);

  if((e.kind==='gate'&&p.next!==0||e.kind==='collect')&&e.owner===p.id){
   beep(e.kind==='gate'?910:700,.2);
   notice=e.kind==='gate'?'Checkpoint • '+gates[(p.next+4)%5].key:{ammo:'Munição +',boost:'Nitro cheio',repair:'Reparo +'}[e.item];
   expires=race.time+1.25;
  }
 }
 race.fx.length=0;
}
function frame(now){
 const dt=Math.min(.2,(now-previous)/1000);
 previous=now;elapsed+=dt;
 const g=pad();controller(g);
 if(mode==='menu'||mode==='garage'){
  const p=race.cars[0];p.x=0;p.z=0;
  if(mode==='garage')p.a=p.aim=garage.angle;
  view.draw(race,p,true,elapsed,dt,mode==='garage'?garage:null);
  if(mode==='garage')garage.position(view,p);
 }else if(mode==='play'||mode==='watch'){
  const commands=input(g,race.cars[0]);
  if(countdown>0){
   const before=Math.ceil(countdown);countdown=Math.max(0,countdown-dt);
   if(before!==Math.ceil(countdown))beep(countdown?400:800,.17);
  }else{
   lag+=dt;
   while(lag>=step&&!race.ended){race.tick(commands);lag-=step;}
  }
  if(mode==='watch'&&!race.cars[watch].lives)watch=race.cars.findIndex(q=>q.lives);
  const p=race.cars[watch]||race.cars[0];
  feedback(p);
  sound?.update(dt,p,countdown||p.ditch?0:mode==='watch'?1:commands.gas,race);
  view.draw(race,p,false,elapsed,dt);
  hud(p);
  if(race.ended||mode==='play'&&!p.lives){
   finishDelay+=dt;
   if(finishDelay>(!p.lives||view.blasts.some(e=>e.age<1.3)?1.35:.25)){
    finishDelay=0;
    if(race.ended)results();else eliminated();
   }
  }
 }
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);


window.addEventListener('pagehide',()=>settle(false));
