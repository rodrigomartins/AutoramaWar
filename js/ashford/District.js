export const drivers = [
 // name, vehicle, paint, stripe, speed, armor, handling, driving style
 ['June Vega','Muscle car','#b52138','#ffdfab',21,100,1,'Guarda o nitro para as retas.'],
 ['Clay Boone','Pickup','#ee6723','#262b2c',19,118,.96,'Pressiona até a lataria ceder.'],
 ['Kit Park','Buggy','#f7bd19','#252728',20,88,1.22,'Arrisca nos saltos e atalhos.'],
 ['Mack Doyle','Caminhão','#376da6','#ede9d1',18,143,.85,'Abre caminho no meio da horda.'],
 ['Inez Cruz','Esportivo','#b2babc','#13d3cd',22,84,1.09,'Faz curvas limpas e evita contato.'],
 ['Dot Ellis','Van','#914aac','#efd59b',19,115,.99,'Caça recursos e protege a traseira.'],
 ['Sol Reed','Off-road','#659448','#e6cb57',19.8,110,1.07,'Troca a avenida pelas ruas laterais.'],
 ['Hank Bell','Pickup baixa','#303439','#d33427',20,108,1.02,'Sempre revida o último ataque.']
].map(([name,model,color,trim,speed,hp,grip,style],id)=>({name,model,color,trim,speed,hp,grip,style,id}));

export const clamp = (n,l,h)=>Math.max(l,Math.min(h,n));
export const dist = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const wrap = a=>Math.atan2(Math.sin(a),Math.cos(a));
export function random(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
export const point = (x,z)=>({x:x*50,z:z*50});
export const gates = [[0,-4,0,-1,'A','Mercado'],[6,-6,1,0,'B','Hospital'],[8,0,0,1,'C','Oficina'],[3,3,-1,0,'D','Estação'],[0,0,0,-1,'★','Chegada']]
 .map(([x,z,dx,dz,key,name])=>({...point(x,z),dx,dz,key,name}));
export const width = 12;
export const roads = [];
function path(nodes){
 let length=0;
 const edges=nodes.slice(1).map((b,i)=>{
  const a=nodes[i], len=dist(a,b);
  const e={a,b,len,offset:length,dx:(b.x-a.x)/len,dz:(b.z-a.z)/len};
  length+=len;
  if(!roads.some(r=>dist(r.a,a)+dist(r.b,b)===0)) roads.push(e);
  return e;
 });
 return {edges,length};
}
// Keep each fork's entrance and exit as explicit nodes on both routes.
// Variant 0 follows the detour. Variant 1 cuts through an infested street.
export const routes = [
 [[[0,-1],[1,-2],[1,-3],[0,-3]]],
 [
  [[0,-6],[0,-7],[3,-7],[3,-6],[4,-6],[4.75,-5.25],[5.5,-6]],
  [[0,-6],[3,-6],[4,-6],[4.75,-5.25],[5.5,-6]]
 ],
 [
  [[7,-6],[7,-5],[8,-5],[9,-5],[9,-2],[8,-2]],
  [[7,-6],[7,-5],[8,-5],[8,-2]]
 ],
 [
  [[8,1],[7,1],[7,3],[7,4],[5,4],[5,3]],
  [[8,1],[7,1],[7,3],[5,3]]
 ],
 [[[2,3],[1,2],[1,1],[0,1]]]
].map((variants,i)=>variants.map(nodes=>path([gates[(i+4)%5],...nodes.map(n=>point(...n)),gates[i]])));

// The service tunnel is available only on the last lap.
const tunnel={a:point(0,-1),b:point(0,-3),len:100,dx:0,dz:-1,offset:50};
export const lastRoads=[...roads,tunnel];
export const lastRoutes=[routes[0][0],{length:200,edges:[
 routes[0][0].edges[0],tunnel,{...routes[0][0].edges.at(-1),offset:150}
]}];
export const pathsFor=p=>p.lap>=2&&p.next===0?lastRoutes:routes[p.next];

export const shortcuts=routes.flatMap((variants,section)=>{
 if(variants.length===1)return [];
 const safe=variants[0],risk=variants[1];
 const edge=risk.edges.find((e,i)=>dist(e.b,safe.edges[i].b)>0);
 return [{section,edge,entry:along(risk,edge.offset+16),horde:along(risk,edge.offset+edge.len*.72),
  detour:along(safe,edge.offset+16),saving:safe.length-risk.length}];
});

// A street ends where there is no straight continuation, even on a fork.
// The wall sits just beyond the driveable edge, across the old avenue.
export const blocks=[],corners=[];
for(const e of roads){
 const exits=roads.filter(r=>dist(e.b,r.a)===0);
 const turn=exits.find(r=>e.dx*r.dx+e.dz*r.dz<.99);
 if(!turn)continue;
 corners.push(e.b);
 if(exits.length===1&&turn.dx*e.dx+turn.dz*e.dz===0)blocks.push({
  x:e.b.x+e.dx*13.8,z:e.b.z+e.dz*13.8,a:Math.atan2(e.dx,e.dz),
  direction:turn.dx*e.dz-turn.dz*e.dx,style:blocks.length%3
 });
}

export const trialRoad=[{a:{x:0,z:15},b:{x:0,z:-200},dx:0,dz:-1,len:215,offset:0}];
export const trialStreets=Array.from({length:5},(_,i)=>({x:0,z:25-50*i,dx:0,dz:-1}));
export function nearest(p,edges=roads){
 let best=Infinity, x,z,edge,t;
 for(const e of edges){
  const u=clamp((p.x-e.a.x)*e.dx+(p.z-e.a.z)*e.dz,0,e.len);
  const px=e.a.x+u*e.dx,pz=e.a.z+u*e.dz;
  const d=(p.x-px)**2+(p.z-pz)**2;
  if(d<best){best=d;x=px;z=pz;edge=e;t=u;}
 }
 return {x,z,edge,d:Math.sqrt(best),s:edge.offset+t};
}
export function along(route,s,lane=0){
 const e=route.edges.find(e=>e.offset+e.len>s)||route.edges.at(-1);
 return {x:e.a.x+(s-e.offset)*e.dx-lane*e.dz,z:e.a.z+(s-e.offset)*e.dz+lane*e.dx};
}
export function locate(p){
 const variants=pathsFor(p);
 let best;
 for(const route of variants){
  const near=nearest(p,route.edges);
  if(!best||near.d<best.d)best={...near,route};
 }
 return best;
}
export function crossed(prev,p,g){
 const u=(prev.x-g.x)*g.dx+(prev.z-g.z)*g.dz;
 const v=(p.x-g.x)*g.dx+(p.z-g.z)*g.dz;
 if(u>=0||v<0)return false;
 const t=-u/(v-u);
 return Math.abs((prev.x+(p.x-prev.x)*t-g.x)*g.dz-(prev.z+(p.z-prev.z)*t-g.z)*g.dx)<=width;
}
// The road tangent gives recovery and AI avoidance the same frame of reference.
function pothole(x,z,large,edges=roads){
 const {edge}=nearest({x,z},edges);
 const {dx,dz}=edge;
 const lane=(z-edge.a.z)*dx-(x-edge.a.x)*dz;
 return {x,z,large,r:large?3.9:1.75,dx,dz,lane};
}
export const holes=[
 [3,-30], [29,-71,1], [46,-126], [-5,-180],
 [-3,-260,1], [55,-347], [126,-354,1], [130,-295], [217,-277],
 [311,-296], [346,-274,1], [396,-202,1], [403,-143], [455,-175,1],
 [422,-103], [404,-58], [396,24,1], [355,99], [273,154,1],
 [302,196], [205,146,1], [78,122], [54,75,1], [23,46]
].map(([x,z,big])=>pothole(x,z,!!big));
export const trialHoles=[pothole(-3,-34,false,trialRoad),pothole(4,-106,true,trialRoad)];

export const ramp={x:83,z:-300};
export const events=[
 {name:'Sirene · horda no mercado',x:110,z:-300,section:1},
 {name:'Fumaça na avenida do hospital',x:450,z:-204,section:2},
 {name:'Portão aberto na oficina',x:320,z:150,section:3}
];
export const items=[],props=[];
const rand=random(805);
const used=new Set();
export const streets=[];
for(const e of roads){
 const count=Math.max(1,Math.round(e.len/50)),length=e.len/count;
 for(let i=0;i<count;i++){
  const mid=(i+.5)*length;
  const x=e.a.x+e.dx*mid,z=e.a.z+e.dz*mid;
  if(used.has(x+','+z))continue;
  used.add(x+','+z);
  streets.push({x,z,dx:e.dx,dz:e.dz,length});
  const at=(lane,t)=>({x:x+e.dx*t-e.dz*lane,z:z+e.dz*t+e.dx*lane});
  const item=at((rand()-.5)*12,0);
  // Put resources on the clear side of a crater.
  if(holes.some(h=>dist(h,item)<h.r+3))Object.assign(item,at(0,12));
  items.push({...item,kind:['repair','boost','ammo'][items.length%3]});
  for(const sign of [-1,1]){
   const kind=['lamp','bin','fence','glass'][Math.floor(rand()*4)];
   props.push({...at(sign*9,rand()*20-10),kind,angle:Math.atan2(e.dx,e.dz)});
  }
 }
}
for(let z=-308;z<=-292;z+=2)props.push({x:62,z,kind:'fence',angle:Math.PI/2});
for(let z=142;z<=158;z+=2)props.push({x:320,z,kind:'gate',angle:Math.PI/2});
items.push({x:96,z:-350,kind:'repair'},{x:350,z:178,kind:'ammo'});
