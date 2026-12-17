import {mission,catalog,sockets,groups,stats,price,capacity,change,profile} from './Build.js';
const $=id=>document.getElementById(id);
const credit=n=>n.toLocaleString('pt-BR')+' cr';
const key='ashford.career.1';
const saved=()=>{
 try{
  const w=JSON.parse(localStorage.getItem(key));
  if(w?.cars?.length===8&&w.cars.every(b=>stats(b).limit))return w;
 }catch{}
 return profile();
};
const lookOptions={
 stripes:['Faixas','Sem','Única','Dupla'],decal:['Adesivo','Sem','Losango','Raio'],
 rim:['Rodas','Aço','Ouro','Carbono'],lights:['Faróis','Âmbar','Gelo','Rubi'],
 exhaust:['Escape','Original','Cromado','Cobre'],extra:['Acessório','Sem','Rack','Aletas']
};
export class Garage{
 constructor(refresh,back,start){
  this.career=saved();this.quick=profile(2400);
  this.refresh=refresh;this.back=back;this.start=start;
  this.id=0;this.group=0;this.angle=-.68;this.zoom=1;this.height=33;
  this.root=document.createElement('section');
  this.root.id='garage';this.root.hidden=true;
  document.body.append(this.root);
  this.root.innerHTML=`
  <div id="bench">
   <div class="worktitle"><button id="leave">‹ Pilotos</button><div><small id="workmode"></small><h2 id="driver"></h2></div></div>
   <div id="mounts"></div>
   <div id="spin" aria-label="Arraste para girar o carro"></div>
   <div class="camera"><button id="less">−</button><span>Arraste para girar • Roda para zoom</span><button id="more">+</button></div>
   <div id="performance"></div>
  </div>
  <aside id="store">
   <div class="balance"><h3>Oficina</h3><b id="money"></b></div>
   <nav id="categories"></nav>
   <div id="inventory"></div>
   <div id="report" role="status"></div>
   <div class="depart"><button id="test">Testar carro</button><button class="primary" id="race">Correr ›</button></div>
  </aside>`;
  $('leave').onclick=back;
  $('race').onclick=()=>start(false);
  $('test').onclick=()=>start(true);
  $('more').onclick=()=>this.scale(.12);$('less').onclick=()=>this.scale(-.12);
  const area=$('spin');
  area.onpointerdown=e=>area.setPointerCapture(e.pointerId);
  area.onpointermove=e=>{
   if(!area.hasPointerCapture(e.pointerId))return;
   this.angle+=e.movementX*.012;
   this.height=Math.min(82,Math.max(14,this.height+e.movementY*.35));
  };
  area.onwheel=e=>{e.preventDefault();this.scale(-Math.sign(e.deltaY)*.1);};
  $('mode').onchange=()=>{this.sync();refresh();};
  $('budget').onchange=()=>{this.quick=profile(+$('budget').value);refresh();};
  $('budgetReset').onclick=()=>{this.quick=profile(+$('budget').value);refresh();};
  this.sync();
 }
 scale(n){this.zoom=Math.min(1.7,Math.max(.7,this.zoom+n));}
 get permanent(){return $('mode').value==='career';}
 get wallet(){return this.permanent?this.career:this.quick;}
 get build(){return this.wallet.cars[this.id];}
 get width(){return $('bench').clientWidth;}
 get areaHeight(){return $('bench').clientHeight;}
 sync(){
  $('budget').hidden=$('budgetReset').hidden=this.permanent;
  $('record').hidden=!this.permanent;
  $('record').textContent=this.saveError?'Sem armazenamento local':this.career.wins+' vitórias • '+(this.career.districts||0)+'/4 bairros • '+(this.career.people||0)+' moradores\n'+mission(this.career,this.id).goal;
 }
 save(){
  if(!this.permanent)return;
  try{localStorage.setItem(key,JSON.stringify(this.career));this.saveError=false;}
  catch{this.saveError=true;}
  this.sync();
 }
 show(){
  this.root.hidden=false;
  this.render();
 }
 position(view,p){
  for(const btn of $('mounts').children){
   const [x,y]=view.screen(...p.mounts[btn.dataset.slot]);
   btn.style.left=x+'px';btn.style.top=y+'px';
  }
 }
 pick(card){
  const k=card.dataset.key,select=card.querySelector('select');
  const area=$('mounts');
  if(this.picking===k){area.replaceChildren();this.picking=null;return;}
  this.picking=k;
  area.innerHTML=catalog[k].ports.map(s=>`<button data-slot="${s}" class="${s===select.value?'on':''}">${sockets[s]}</button>`).join('');
  $('report').textContent='Selecione o ponto no carro e confirme na lista.';
  area.onclick=e=>{
   const port=e.target.dataset.slot;if(!port)return;
   select.value=port;
   for(const btn of area.children)btn.classList.toggle('on',btn===e.target);
   $('report').textContent=catalog[k].name+' • '+select.selectedOptions[0].textContent;
  };
 }
 render(message='',keep=false){
  $('mounts').replaceChildren();this.picking=null;
  const b=this.build,d=stats(b),list=$('inventory'),scroll=keep?list.scrollTop:0;
  $('driver').textContent=d.name;
  $('workmode').textContent=(this.permanent?'Carreira':'Corrida rápida')+' / '+d.model;
  $('money').textContent=credit(this.wallet.cash);
  $('performance').innerHTML=[['Carga',d.mass+' / '+d.limit+' kg'],['Máxima',Math.round(3.6*d.speed)+' km/h'],['Aceleração',d.accel.toFixed(1)],['Agilidade',Math.round(d.grip*100)],['Blindagem',d.hp+' HP']].map(([label,v])=>'<div><small>'+label+'</small>'+v+'</div>').join('');
  $('categories').innerHTML=[...groups,'Visual','Instalados'].map((name,i)=>`<button data-index="${i}" class="${i===this.group?'on':''}">${name}</button>`).join('');
  $('categories').onclick=e=>{
   if(e.target.dataset.index==null)return;
   this.group=+e.target.dataset.index;this.render();
  };
  $('report').textContent=this.saveError?'Salvamento indisponível neste navegador':message;
  if(this.group===4){
   list.innerHTML='<p>Visual livre • aplicado na hora</p>'+
    ['color','trim'].map(k=>`<label>${k==='color'?'Pintura':'Cor das faixas'}<input type="color" data-look="${k}" value="${b.look[k]}"></label>`).join('')+
    Object.entries(lookOptions).map(([k,[name,...options]])=>`<label>${name}<select data-look="${k}">${options.map((v,i)=>`<option value="${i}" ${b.look[k]===i?'selected':''}>${v}</option>`).join('')}</select></label>`).join('')+
    `<label>Marcas de eliminações (${b.marks})<input data-look="tally" type="checkbox" ${b.look.tally?'checked':''}></label>`;
   list.oninput=e=>{
    const f=e.target;
    b.look[f.dataset.look]=f.type==='checkbox'?f.checked:f.type==='color'?f.value:+f.value;
    this.save();this.refresh();
   };
   list.onclick=null;list.scrollTop=0;return;
  }
  list.oninput=null;
  list.innerHTML=Object.values(catalog).filter(it=>this.group===5?b.slots[it.key]:it.group===this.group).map(it=>{
   const k=it.key,lv=b.levels[k]||0,slot=b.slots[k],max=capacity(b,k);
   const defaultPort=slot||it.ports.find(s=>!Object.values(b.slots).includes(s))||it.ports[0];
   const button=(op,text)=>`<button data-op="${op}">${text}${price(b,k,op)?' · '+credit(price(b,k,op)):''}</button>`;
   return `<article data-key="${k}" class="${slot?'equipped':''}">
    <div><strong>${it.name}</strong><small>${lv?'NV '+lv+'/5 · ':''}${it.kg} KG</small></div>
    <p>${it.info}</p>
    <div><select aria-label="Posição de ${it.name}">${it.ports.map(s=>{
     const prior=Object.keys(b.slots).find(o=>b.slots[o]===s&&o!==k);
     return `<option value="${s}" ${defaultPort===s?'selected':''}>${sockets[s]}${prior?' · troca '+catalog[prior].name:''}</option>`;
    }).join('')}</select>
    ${it.ports.length>1?'<button data-op="pick">No carro</button>':''}
    ${slot?'<span>✓ '+sockets[slot]+'</span>':lv?'<span>Em estoque</span>':''}</div>
    <div>${!slot||it.ports.length>1?button('fit',!lv?'Comprar e instalar':slot?'Mover':'Instalar'):''}
    ${slot?button('remove','Retirar'):''}${lv&&lv<5?button('upgrade','Evoluir'):''}</div>
    ${it.stock&&lv?`<div><b>Cargas ${b.ammo[k]} / ${max}</b>${b.ammo[k]<max?button('reload','Repor'):''}</div>`:''}
   </article>`;
  }).join('')||'<p>Nenhuma peça instalada.</p>';
  list.scrollTop=scroll;
  list.onclick=e=>{
   const op=e.target.dataset.op;if(!op)return;
   const card=e.target.closest('article'),k=card.dataset.key,port=card.querySelector('select').value;
   if(op==='pick'){this.pick(card);return;}
   const error=change(this.wallet,this.id,k,op,port);
   if(error){$('report').textContent=error;return;}
   const removed=Object.keys(b.slots).filter(s=>!this.build.slots[s]);
   this.save();this.refresh();
   this.render(removed.length?'Em estoque · '+removed.map(s=>catalog[s].name).join(', '):catalog[k].name+' ✓',true);
  };
 }
}
