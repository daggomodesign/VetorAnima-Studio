import {newObj} from '../engine/scene';
import {mkPath} from '../engine/geom';
import type {Obj,Shot,LibItem,TrackMap} from '../core/types';

const cream='#fff5d9', ink='#242442', red='#f44b43', gold='#ffbd39';
// Coordinates are local to each part, so the group origin doubles as a pivot.
function painter(objects:Obj[],tracks:TrackMap){
 function add(type:Obj['type'],name:string,parent:Obj|null,p:any,d={}){const o=newObj(type,name,{strokeWidth:0,...p},d,parent?.id);objects.push(o);return o}
 function group(name:string,parent:Obj|null=null,x=0,y=0){return add('group',name,parent,{x,y})}
 function oval(g:Obj,name:string,fill:string,x:number,y:number,rx:number,ry=rx){return add('ellipse',name,g,{x,y,rx,ry,fill})}
 function box(g:Obj,name:string,fill:string,x:number,y:number,w:number,h:number,r=0){return add('rect',name,g,{x,y,w,h,r,fill})}
 function path(g:Obj,name:string,fill:string,...pts:number[][]){
 const path=mkPath(pts.map(([x,y])=>[x,y]),true);
 pts.forEach(([, ,ix=0,iy=0,ox=0,oy=0],i)=>Object.assign(path.n[i],{ix,iy,ox,oy}));return add('path',name,g,{fill},{path})}
 function loop(o:Obj,key:string,period:number,...values:number[]){(tracks[o.id]??={})[key]={cycle:'loop',k:values.map((v,i)=>({v,f:Math.round(i*period/(values.length-1)),i:'easeInOut'}))}}
 function star(g:Obj,x:number,y:number,r:number,fill=cream){return add('star','Brilho',g,{x,y,radius:r,points:4,inner:.32,fill})}
 return {group,oval,box,path,loop,star};
}
const names=['Balão listrado','Nino, o gato','Foguete Aurora','Veleiro','Nuvem','Planeta com anéis','Pinheiro','Gaivota','Estrela de luz'];
function draw(i:number,p:ReturnType<typeof painter>){
 const {group,oval,box,path,loop,star}=p,g=group(names[i]);
 if(i===0){
 for(const x of [-40,40])box(g,'Corda',ink,x,163,7,90);
 box(g,'Cesto','#995034',0,224,99,68,14);box(g,'Borda','#663338',0,197,110,18,5);
 for(const [a,c] of [[185,'#d93635'],[142,cream],[76,'#ff5940']] as const)path(g,'Gomo',c,[0,-230, -a*.67,0,a*.67,0],[a,-61,0,-102,0,98],[a*.29,151],[ -a*.29,151],[-a,-61,0,98,0,-102]);
 box(g,'Base',ink,0,148,119,26,8);
 }else if(i===1){
 const tail=group('Cauda',g,117,134);path(tail,'Curva',ink,[0,21,0,0,172,67],[252,-134,12,130,-3,-57],[179,-123,-9,-59,0,101],[0,-33,129,21]);loop(tail,'rotation',48,-10,15,-10);
 oval(g,'Corpo',ink,0,80,164,152);oval(g,'Peito','#444362',0,115,89,103);
 for(const d of [-1,1]){
 const paw=group('Patinha',g,d*78,204);
 path(paw,'Perna',ink,[-43,-90],[43,-90],[46,16,0,-52,0,28],[-46,16,0,28]);
 path(paw,'Meia',cream,[-51,19,0,21,0,-48],[0,-20,-27,-15,31,-16],[51,19,0,-46,0,22],[0,36,32,0,-32,0]);
 for(const x of [-15,15])oval(paw,'Dedinho','#edb798',x,27,3,9);
 }
 const head=group('Cabeça',g,0,-55);loop(head,'rotation',96,-6,7,-6);
 for(const d of [-1,1]){path(head,'Orelha',ink,[d*195,-20],[d*172,-207,d*21,-21,-d*21,-11],[d*46,-106]);path(head,'Interior','#ee858b',[d*165,-62],[d*156,-170],[d*75,-90]);}
 oval(head,'Rosto',ink,0,0,202,154);
 for(const d of [-1,1]){
 const eye=group('Olho',head,d*85,-13);oval(eye,'Íris',gold,0,0,53,60);oval(eye,'Pupila',ink,6,0,25,46);oval(eye,'Reflexo','#ffffff',-3,-21,10);oval(eye,'Luz',cream,16,9,4);loop(eye,'scaleY',96,1,1,1,1,1,.03,1,1,1,1,1,1,1,1,1,1,1);
 for(const y of [43,69])box(head,'Bigode',ink,d*203,y,105,7,4).p.rotation=d*(y-60);
 oval(head,'Bochecha','#fa9181',d*125,57,25,11);
 path(head,'Sorriso',cream,[0,52,0,0,10*d,21],[42*d,57,-8*d,13,-5*d,28],[0,65,16*d,20]);}
 path(head,'Nariz','#fc9688',[-23,36],[23,36],[0,60]);
 }else if(i===2){
 const flame=group('Propulsão',g,0,147);loop(flame,'scaleY',12,1,.68,1);
 for(const [a,c] of [[55,'#ff762a'],[30,'#ffda48']] as const)path(flame,'Chama',c,[-a,0],[0,a*3,-a,-a,a,-a],[a,0]);
 for(const d of [-1,1])path(g,'Aleta',red,[d*54,10],[d*147,183,0,-99],[d*37,111]);
 box(g,'Motor','#8795c5',0,132,137,52,12);
 path(g,'Fuselagem','#f6f4ff',[-81,115],[0,-246,-120,90,120,90],[81,115]);
 path(g,'Nariz',red,[-76,-147],[0,-246,-34,25,34,25],[76,-147]);
 oval(g,'Aro','#525982',0,-42,67);oval(g,'Vigia','#6ee2fb',0,-42,50);oval(g,'Reflexo','#ffffff',-13,-58,17);
 box(g,'Faixa',red,0,98,172,28,6);
 }else if(i===3){
 box(g,'Mastro',ink,0,-130,10,384);path(g,'Vela principal',cream,[-16,-303],[-16,0],[-212,0,64,-109]);path(g,'Vela de proa','#fff0b6',[16,-229],[170,0],[16,0]);path(g,'Flâmula',red,[5,-319],[115,-287],[5,-259]);path(g,'Casco',ink,[-245,26],[231,26],[165,101],[-155,101]);box(g,'Friso',red,-6,35,473,19);
 }else if(i===4){box(g,'Base','#fff',0,0,290,49,24);oval(g,'Vapor','#fff',-33,-28,53);oval(g,'Vapor','#fff',39,-14,36)}
 else if(i===5){const globe=group('Órbita',g);globe.p.rotation=-21;
 const band=(side:number,r:number,h:number,c:string,w:number)=>{
 const arc=path(globe,'Anel','none',[-r,0,0,0,0,side*h*.56],[0,side*h,-r*.55,0,r*.55,0],[r,0,0,side*h*.56]);arc.d.path.closed=false;Object.assign(arc.p,{stroke:c,strokeWidth:w})};
 for(const side of [-1,1]){
 if(side===1){const orb=oval(globe,'Planeta','#ffb66c',0,0,99);orb.p.fill2='#a642a8';orb.d.paint={k:'linear',angle:65};
 path(globe,'Nuvens altas','#ffd391',[-85,-47],[85,-47,-64,22],[76,-61],[-76,-61,48,17]);
 path(globe,'Atmosfera','#f68b85',[-97,-14],[97,-14,-54,19],[97,9],[-97,9,72,17]);
 oval(globe,'Tempestade','#ffbf90',35,-4,21,7);oval(globe,'Luz',cream,-31,-75,19,4)}
 band(side,154,45,'#ffb875',14);band(side,154,45,'#fff0b9',6);band(side,169,53,'#ffcca1',3);
 }}
 else if(i===6){box(g,'Tronco',ink,0,86,13,65);for(let y=0;y<3;y++)path(g,'Copa',['#275766','#276676','#308283'][y],[-80+y*12,70-y*55],[0,-65-y*42],[80-y*12,70-y*55])}
 else if(i===7){for (const d of [-1,1]){const wing=path(g,'Asa',ink,[0,0],[d*90,-32,-d*46,-25],[0,19,d*34,-43]);loop(wing,'rotation',24,-d*15,d*24,-d*15)}}else star(g,0,0,75,gold);
 return g;
}
export const collection:LibItem[]=names.map((name,i)=>{
 const objects:Obj[]=[],tracks:TrackMap={};draw(i,painter(objects,tracks));const r=[260,360,320,330,150,180,155,94,80][i];
 return {id:'atelier-'+i,name,kind:i===1?'character':i===8?'effect':i===4||i===6?'scenery':'object',objects,tracks,ik:[],ext:[-r,-r,r,r],license:'Vetorano · CC0'};
});
export const featured=[['air','Viagem de balão','Cenários',6],['cat','Patinhas','Personagens',4],['rocket','Literalmente Espaço','Movimento',4],['sea','Velejantes','Cenários',6]] as const;
export function compose(s:Shot,i:number){
 const p=painter(s.objects,s.tracks),{group,oval,path,box,loop,star}=p;
 const place=(id:number,x:number,y:number,scale=1)=>{const o=draw(id,p);Object.assign(o.p,{x,y,scaleX:scale,scaleY:scale});return o};
 const bg=group('Cenário');s.bg=['#87dbdf','#ffbd79','#252568','#ff9575'][i];s.dur=featured[i][3]*24;
 if(i===0){
 oval(bg,'Sol','#ffedac',967,177,104);
 for(const [x,y,k] of [[223,198,1],[1092,278,.9],[434,100,.56]]){const c=place(4,x,y,k);loop(c,'x',144,x-40*k,x+40*k,x-40*k)}
 for(const [x,y] of [[257,302],[1030,336],[795,439]]){path(bg,'Montanha','#56b3b2',[x-490,720],[x,y],[x+510,720]);path(bg,'Neve','#eeffff',[x-111,y+95],[x,y],[x+120,y+92],[x+35,y+63],[x,y+96],[x-40,y+71])}
 path(bg,'Vale','#329596',[0,419],[858,720,-556,-42],[0,720]);path(bg,'Colina','#227881',[1280,399],[306,720,528,-72],[1280,720]);
 for(let j=0;j<12;j++)place(6,j<6?j*65:1280-(j-6)*63,607+((j%6)*24),1-(j%3)*.2);
 const a=place(0,618,314,1.08);loop(a,'y',144,345,276,345);loop(a,'rotation',72,4,-4,4);
 }else if(i===1){
 oval(bg,'Sombra','#e9915e',662,635,375,42);const cat=place(1,594,379,1.13);loop(cat,'scaleY',48,1.13,1.17,1.13);
 for(const [x,y,r] of [[210,248,37],[271,199,15],[921,135,42],[985,198,19],[1039,427,25]]){const a=star(bg,x,y,r);loop(a,'opacity',x%2?32:48,1,.35,1)}
 }else if(i===2){
 oval(bg,'Lua','#4946a4',1206,804,346);oval(bg,'Cratera','#383785',1127,614,65);oval(bg,'Cratera','#383785',973,695,30);
 for(let j=1;j<50;j++){const x=j*823%1280,y=j*317%720;if(j%6)oval(bg,'Estrela',cream,x,y,2+j%5);else loop(star(bg,x,y,25),'opacity',24,1,.24,1)}
 place(5,230,192,1.04);const ship=place(2,665,335,1.11);loop(ship,'rotation',48,39,47,39);loop(ship,'x',96,630,708,630);loop(ship,'y',96,367,282,367);
 }else{
 oval(bg,'Sol','#ffda82',775,339,247);path(bg,'Costa distante','#c15b76',[0,323],[281,408],[436,492],[830,492],[1178,351],[1280,394],[1280,526],[0,526]);box(bg,'Oceano','#584487',640,607,1280,265);
 for(const [j,[x,w]] of [[775,426],[800,339],[745,296],[812,255],[782,212],[721,127],[804,185],[755,130],[788,92],[743,66],[786,42]].entries()){
 const y=483+j*20,h=4+j*.24;
 const glint=path(bg,'Luz na água',j<4?'#ffb675':'#f28480',[-w/2,0],[0,-h,-w*.32,0,w*.28,0],[w/2,0],[0,h,w*.28,0,-w*.32,0]);
 Object.assign(glint.p,{x,y});loop(glint,'scaleX',j%2?48:72,1,.74,1);
 oval(bg,'Cintilação','#ffdb96',x+(j%2?-1:1)*(w/2+34),y,16+j%3*7,3);
 }
 const ship=place(3,604,413,1.15);loop(ship,'rotation',72,-4,5,-4);loop(ship,'y',48,422,401,422);
 for(const [x,y,k] of [[269,185,.57],[381,123,.39],[1036,246,.48]]){const bird=place(7,x,y,k);loop(bird,'x',144,x,x+120,x)}
 for(let j=0;j<13;j++){const x=j*179%1280;if(x>440&&x<1060)continue;loop(box(bg,'Onda','#9584c9',x,495+j*19,87,9,5),'x',48,x,x+42,x)}
 }
}

// Peças independentes da antiga rua de Tóquio, com a mesma paleta dos corredores.
export const streetKit:LibItem[]=['Torre de Tóquio','Máquina de bebidas','Poste de luz','Edifício néon','Cerejeira','Rua ao anoitecer'].map((name,i)=>{
 const objects:Obj[]=[],tracks:TrackMap={};const {group,path,box,oval,loop}=painter(objects,tracks),g=group(name);
 const purple='#514895',light='#74ece2',pink='#ff7390';
 if(i===0){
 box(g,'Antena',red,0,-140,6,70);box(g,'Faixa',cream,0,-145,7,17);
 for(const d of [-1,1])path(g,'Arco',red,[d*6,-124],[d*96,154,-d*69,-109],[d*56,154],[0,90,d*37,0]);
 for(const y of [-80,-12,59]){const w=80+y*.36;box(g,'Varanda',cream,0,y,w,18,3);box(g,'Vidro',purple,0,y-1,w-6,9,2)}
 for(let n=0;n<4;n++)box(g,'Treliça',red,0,6+n*21,7,52,2).p.rotation=n%2?60:-60;
 }else if(i===1){
 box(g,'Gabinete',red,0,0,195,310,18);box(g,'Vitrine',cream,0,-59,168,152,9);
 for(let n=0;n<10;n++){const x=n%5*31-62,y=n<5?-99:-29;box(g,'Lata',[light,pink,purple,gold,red][n%5],x,y,23,41,5);box(g,'Rótulo',cream,x,y,23,13);oval(g,'Botão',ink,x,y+28,6,3)}
 box(g,'Painel',ink,54,47,55,38,6);box(g,'Visor',light,54,44,39,10,3);box(g,'Retirada',ink,0,108,129,38,10);
 }else if(i===2){
 box(g,'Poste',ink,-45,16,10,288);box(g,'Base',purple,-45,137,22,52,6);box(g,'Braço',ink,1,-128,104,10,5);
 oval(g,'Luar',gold,47,-89,65).p.opacity=.16;oval(g,'Lâmpada',cream,47,-93,29,36);box(g,'Cúpula',purple,47,-119,81,18,8);
 }else if(i===3){
 box(g,'Fachada',purple,0,10,213,294,7);box(g,'Terraço',ink,-38,-146,98,19,4);
 for(let j=0;j<24;j++)box(g,'Janela',j%7<2?gold:ink,j%4*47-70,Math.floor(j/4)*46-100,32,28,3);
 box(g,'Letreiro',pink,97,-22,68,187,8);box(g,'Placa',ink,97,-22,57,176,5);
 for(let j=0;j<3;j++)loop(oval(g,'Néon',j===1?pink:light,97,-74+j*52,17),'opacity',48,1,.7,1);
 }else if(i===4){box(g,'Tronco',ink,0,66,24,176,9);for(const d of [-1,1])box(g,'Galho',ink,d*31,15,12,106,6).p.rotation=d*43;
 for(const [x,y,r] of [[-78,-37,65],[64,-54,83],[-25,-91,76],[0,-28,85]]){oval(g,'Copa',pink,x,y,r);oval(g,'Flor','#ffb3b1',x-12,y-22,r*.47)}
 for(let j=0;j<8;j++){const a=oval(g,'Pétala',pink,95+j*9,0,6,3);loop(a,'y',72+j*6,-38+j*9,117,-38+j*9);loop(a,'rotation',48,0,180,360)}
 }else{box(g,'Asfalto',ink,0,32,352,109);box(g,'Passeio',purple,0,-43,352,44);box(g,'Guia',light,0,-25,352,5);for(let j=-2;j<=2;j++)box(g,'Faixa',cream,j*72,34,47,6,2)}
 return {id:'rua-'+i,name,objects,tracks,ik:[],kind:'scenery',ext:[-180,-180,180,180],license:'Vetorano · CC0',tags:['Tóquio','rua']};
});
