import {drivers} from './District.js';

export const sockets={hood:'Capô',roof:'Teto',left:'Esquerda',right:'Direita',tail:'Traseira',nose:'Frente',sides:'Portas',glass:'Para-brisa',wheels:'Rodas',chassis:'Chassi',bay:'Motor',box:'Câmbio',rubber:'Pneus',disc:'Freios',spring:'Suspensão',tank:'Nitro',frame:'Estrutura'};
export const groups=['Combate','Zumbis','Proteção','Mecânica'];
export const catalog={};
function item(key,name,group,price,kg,ports,info,action='',stock=0,refill=0){
 catalog[key]={key,name,group,price,kg,ports:ports.split(' '),info,action,stock,refill};
}
item('front','Metralhadora',0,420,22,'hood roof left right','Botão direito · rajada frontal. Evolução aumenta o dano.','front',100,90);
item('free','Torreta',0,630,35,'roof hood','Botão esquerdo · mira livre. Evolução aumenta o dano.','free',60,110);
item('missile','Míssil guiado',0,810,29,'right left roof','Aponte para um rival e aperte E. Mais dano por nível.','missile',4,180);
item('mine','Minas',0,410,19,'tail','Q · deixa uma mina na pista. Mais dano por nível.','rear',5,105);
item('oil','Óleo',0,300,14,'tail','Q · faz o rival escorregar por mais tempo.','rear',6,80);
item('smoke','Fumaça',0,350,12,'tail','Q · interfere na mira dos rivais por mais tempo.','rear',6,75);
item('spike','Espetos',1,290,18,'nose','Amplia o contato, reduz danos e dificulta agarrões.');
item('blade','Lâminas laterais',1,340,23,'sides','Abre caminho nas hordas e evita agarrões.');
item('plow','Limpa-trilhos',1,520,45,'nose','Reduz impactos e perda de velocidade contra gigantes.');
item('grid','Grade de aço',1,220,12,'glass','Dificulta agarrões e reduz dano de saltadores.');
item('shock','Descarga elétrica',1,480,14,'left right roof','F · solta saltadores e elimina zumbis próximos. O raio cresce.','utility',5,90);
item('repel','Repelente',1,320,11,'left right roof','F · afasta a horda por mais tempo.','utility',5,75);
item('lure','Isca sonora',1,280,8,'left right tail','F · atrai a horda para o ponto de ativação por mais tempo.','utility',6,65);
item('armor','Blindagem',2,480,38,'chassis','Mais integridade máxima.');
item('guard','Protetores de pneus',2,220,14,'wheels','Preserva a direção do veículo avariado.');
item('repair','Kit de reparo',2,360,16,'left right tail','F · recupera mais integridade a cada nível e resolve panes.','utility',3,130);
item('barrier','Escudo',2,560,20,'left right roof','F · proteção temporária mais longa. Atacar encerra a proteção.','utility',3,145);
item('engine','Motor',3,520,12,'bay','Aumenta a velocidade máxima.');
item('gear','Transmissão',3,370,9,'box','Melhora a aceleração.');
item('tires','Pneus',3,300,6,'rubber','Mais agilidade nas curvas.');
item('brake','Freios',3,240,6,'disc','Reduz a distância de frenagem.');
item('susp','Suspensão',3,300,9,'spring','Amortece colisões e melhora a aderência.');
item('turbo','Nitro',3,360,10,'tank','Prolonga a duração de cada carga.');
item('cargo','Capacidade de carga',3,380,0,'frame','Adiciona 20 kg de capacidade por nível.');

const limits=[155,205,100,275,130,210,190,175];
const presets=[
 'front free turbo','front mine armor spike','front oil tires','front plow blade armor grid',
 'free missile engine','free mine lure','front repair guard susp','front missile mine spike'
];
export function preset(id,difficulty=0){
 const d=drivers[id],levels={},slots={},ammo={};
 const look={color:d.color,trim:d.trim,stripes:2,decal:0,rim:0,lights:0,exhaust:0,extra:0,tally:true};
 const build={id,levels,slots,ammo,look,marks:0};
 const extras=['missile','free','missile','free','mine','missile','free','free'];
 const equipment=presets[id].split(' ');
 if(difficulty===2)equipment.push(extras[id]);
 for(const k of equipment){
  levels[k]=1+difficulty;
  slots[k]=catalog[k].ports.find(s=>!Object.values(slots).includes(s));
  if(catalog[k].stock)ammo[k]=capacity(build,k);
 }
 return build;
}
export function profile(cash=1800){
 return {cash,cars:drivers.map(d=>preset(d.id)),rounds:0,wins:0,districts:0,influence:0,people:0};
}
export function capacity(build,key){
 return Math.ceil(catalog[key].stock*(1+.1*((build.levels[key]||1)-1)));
}
export function stats(build){
 const {id,levels,slots,look}=build;
 const d=drivers[id],active={},actions={};
 let mass=0;
 for(const key of Object.keys(slots)){
  const it=catalog[key];
  active[key]=levels[key];mass+=it.kg;
  if(it.action)actions[it.action]=key;
 }
 const limit=limits[id]+20*(active.cargo||0);
 const load=mass/limits[id];
 const speed=d.speed*(1+.028*(active.engine||0)-.105*load);
 const grip=d.grip*(1+.042*(active.tires||0)-.14*load);
 const accel=13*(1+.073*(active.gear||0)-.22*load);
 const hp=d.hp+18*(active.armor||0);
 return {...d,color:look.color,trim:look.trim,speed,grip,hp,accel,mass,limit,actions,active};
}
export function price(build,k,op){
 const it=catalog[k],lv=build.levels[k]||0;
 if(op==='reload')return Math.ceil(it.refill*(capacity(build,k)-(build.ammo[k]||0))/it.stock);
 if(op==='upgrade')return Math.round(it.price*(.45+.2*lv));
 return lv||op==='remove'?0:it.price;
}
// Simulate the complete swap before charging, including loss of a cargo upgrade.
export function change(wallet,id,k,op,port){
 const b=structuredClone(wallet.cars[id]),it=catalog[k],lv=b.levels[k]||0;
 if(!it||(!lv&&op!=='fit'))return 'Equipamento indisponível';
 const cost=price(b,k,op);
 if(cost>wallet.cash)return 'Créditos insuficientes';
 if(op==='fit'){
  if(!it.ports.includes(port))return 'Ponto incompatível';
  for(const [key,s] of Object.entries(b.slots)){
   if(s===port||(it.action&&catalog[key].action===it.action))delete b.slots[key];
  }
  b.slots[k]=port;
  if(!lv){
   b.levels[k]=1;
   if(it.stock)b.ammo[k]=it.stock;
  }
 }else if(op==='remove')delete b.slots[k];
 else if(op==='reload'&&it.stock)b.ammo[k]=capacity(b,k);
 else if(op==='upgrade'&&lv<5)b.levels[k]++;
 else return 'Operação indisponível';
 const {mass,limit}=stats(b);
 if(mass>limit)return 'Excesso de '+(mass-limit)+' kg. Remova uma peça ou aumente a capacidade.';
 wallet.cash-=cost;wallet.cars[id]=b;
 return '';
}
export function rewards(p,rank){
 return {
  'Posição':[1750,1050,780,580,420,290,185,100][rank-1],
  'Eliminações':p.kills*185,
  'Zumbis e combos':p.bounty,
  'Hordas':Math.min(360,p.hordes*120),
  'Revanche':Math.min(3,p.personal||0)*100,
  'Objetivo · 10 zumbis':p.zombies>=10?200:0,
  'Bônus · sem perder vidas':p.lives===3&&p.lap>=1?250:0
 };
}

const districts=['Mercado','Hospital','Oficina','Estação'];
const bosses=[5,4,3,7];
export function mission(wallet,id){
 const cleared=wallet.districts||0;
 const index=cleared%4,chief=bosses[index];
 const rival=chief===id?6:chief;
 const boss=cleared<4&&wallet.influence>=2;
 const area=districts[index],name=drivers[rival].name.split(' ')[0];
 const goal=cleared===4?'Ashford livre • duelos com '+name:
  area+' • '+(boss?'Chefe '+name+' • pódio à frente do chefe':
   'Rival '+name+' • '+(wallet.influence||0)+'/2 • top 4 ou 25 zumbis');
 return {rival,boss,area,goal,cleared};
}
export function advance(wallet,p,rank,wonDuel){
 const m=mission(wallet,p.id);
 const receipt={};
 let report='';
 if(wonDuel)receipt['Duelo']=250;
 if(m.cleared===4)return {receipt,report:'Ashford livre'};
 if(m.boss&&wonDuel&&rank<=3){
  wallet.districts=m.cleared+1;wallet.influence=0;
  wallet.people=(wallet.people||0)+5;
  receipt['Território']=700;
  report='Bairro conquistado • '+m.area+' • +5 moradores • +5 nitro na largada';
  if(wallet.districts===4)report+=' • Ashford livre!';
 }else if(!m.boss&&p.lives&&p.lap>=1&&(rank<=4||p.zombies>=25)){
  wallet.influence=(wallet.influence||0)+1;
  report='Influência +1 • '+mission(wallet,p.id).goal;
 }else report=m.goal;
 return {receipt,report};
}
