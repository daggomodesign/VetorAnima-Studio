// Lettering e objetos desenhados na segunda prancha do Vetorano.
import { studio,ink,white,ice,blue,mint,shade,red,yellow,pink } from './palco.mjs';
import { mkdirSync } from 'node:fs';
const d=await studio('Ponto de fuga | Oficina de letras');
const {path:p,ellipse:e,brush:b,group:g}=d;
const out=process.env.OUT || 'docs/atelier';
mkdirSync(out,{recursive:true});
const letters={
  P:[[[7,117],[2,5],[53,0,29,0],[94,39,0,25],[50,82,-14,0],[43,82],[44,117]],[[40,28],[56,36,2,10],[40,55]]],
  O:[[[4,57,1,-32],[55,0,34,0],[102,61,0,41],[54,122,-32,0]],[[39,64,0,-21],[55,30,12,0],[69,61,-1,20],[53,91,-9,1]]],
  N:[[[4,118],[6,4],[38,0],[69,51],[66,2],[99,1],[100,116],[70,119],[37,70],[39,118]]],
  T:[[[2,5],[99,0],[98,35],[69,34],[71,118],[32,120],[31,37],[4,39]]],
  D:[[[4,118],[3,4],[39,0,34,0],[96,59,0,46],[52,117,-18,2]],[[39,32],[59,57,1,16],[40,87]]],
  E:[[[6,120],[4,4],[89,1],[88,32],[40,34],[41,47],[77,46],[76,71],[42,73],[42,88],[90,85],[94,114]]],
  F:[[[7,118],[3,3],[94,0],[92,35],[42,35],[42,49],[78,49],[78,80],[43,79],[44,118]]],
  U:[[[2,4],[40,1],[41,74],[54,87,11,0],[67,70],[65,3],[102,4],[102,69,-2,32],[52,122,-31,0],[5,78,-2,-25]]],
  G:[[[92,13],[78,40],[60,32,-15,0],[39,59,0,19],[64,91,13,0],[73,80],[56,80],[55,55],[101,52],[102,108],[55,122,-31,0],[4,63,0,-44],[56,0,16,0]]],
  A:[[[0,119],[31,3],[75,0],[106,116],[67,119],[64,103],[39,103],[35,119]],[[45,76],[53,43],[60,75]]],
  I:[[[5,120],[3,2],[45,2],[45,117]]],
  M:[[[1,118],[4,1],[39,0],[61,46],[83,2],[116,4],[120,119],[83,118],[83,68],[61,103],[37,67],[38,117]]],
};
try{
  await d.pane(640,360,1.1);
  let i=0;
  for(const [char,parts] of Object.entries(letters)){
    const x=55+(i%6)*148,y=i<6?63:248;
    const ids=[];
    for(const [j,part] of parts.entries())ids.push(await p(char+(j?' miolo':' corpo'),part.map(([a,h,...z])=>[a+x,h+y,...z]),j?ink:i<6?mint:yellow,j?3:8));
    await g(char,ids,x+50,y+60);i++;
  }
  const nr=[[[21,29],[53,0],[81,4],[81,99],[99,99],[98,129],[21,130],[20,102],[43,102],[43,53],[33,63],[11,40]],
    [[3,17],[55,0,26,2],[98,44,0,22],[62,101],[102,98],[99,130],[10,131],[6,103],[60,48,0,-17],[26,44,-10,6],[18,50]],
    [[6,11],[50,1,31,0],[90,33,0,17],[74,57],[99,92,0,26],[50,133,-20,2],[4,124],[10,93],[48,102,15,-4],[29,80,-10,0],[30,54],[52,40,0,-12],[19,38]]];
  for(const [j,ns] of nr.entries()){
    const x=67+150*j,y=463;
    const digit=await p('N\u00famero',ns.map(([a,h,...z])=>[a+x,h+y,...z]),[mint,red,yellow][j],8);
    await g(''+(j+1),[digit],x+50,y+66);
  }
  const point=await p('Madeira',[[473,525],[557,491],[557,555]],'#ffdfa2',7);
  const lead=await p('Grafite',[[476,525],[505,513],[502,535]],ink,6);
  const body=await p('Corpo amarelo',[[550,491],[791,490],[793,556],[551,555],[559,540],[549,523],[560,508]],yellow,7);
  const fold=await b('Vinco',[[564,539],[778,539]],14,'#f69739');
  const reflection=await b('Luz de madeira',[[574,506],[731,506]],6,white);
  const eraser=await p('Borracha',[[811,491],[874,492,19,4],[891,542,-10,11],[811,555]],red);
  const metal=await p('Anel',[[784,490],[824,490],[825,556],[784,555]],ice,7);
  const m1=await b('Friso',[[798,503],[798,542]],4,shade);
  const pencil=await g('L\u00e1pis',[point,lead,body,fold,reflection,eraser,metal,m1],475,524);
  const glass=await p('Vidro',[[950,388],[955,140,0,-42],[1076,89,80,0],[1196,145,1,70],[1199,388]],ice,9);
  const ray=await b('Reflexo do vidro',[[981,285],[982,180],[992,140],[1035,121]],17,white);
  const small=await b('Risco',[[1008,226],[1008,192]],9,white);
  const bottom=await p('Borda',[[942,405,-12,-16],[959,380,31,-2],[1199,380,36,4],[1205,411,-26,0]],blue,8);
  const jar=await g('Pote',[glass,ray,small,bottom],1072,406);
  const heart=await p('Cora\u00e7\u00e3o',[[1071,626],[989,528,0,-31],[1030,482,25,-4],[1071,512],[1118,480,31,0],[1156,525,0,34]],red,8);
  const hl=await b('Reflexo de cora\u00e7\u00e3o',[[1011,530],[1017,512],[1032,504]],12,pink);
  const gift=await g('Afeto',[heart,hl],1071,543);
  await d.select([]);await d.snap('08-objetos');
  await d.animate(glass,'Opacidade',['opacity'],[[0,62],[32,22],[66,48],[119,62]]);
  await d.animate(jar,'Mover',['x','y'],[[0,1072,406],[29,1079,369],[55,1072,417],[61,1072,394],[69,1072,406]]);
  await d.animate(pencil,'Girar',['rotation'],[[0,0],[20,-7],[34,4],[52,-4],[74,0]]);
  await d.animate(gift,'Escala',['scaleX','scaleY'],[[0,100,100],[14,116,114],[21,100,100],[29,111,110],[37,100,100]]);
  await d.save(out+'/Letreiro');
}catch(err){console.error(err);await d.snap('erro-letreiro');process.exitCode=1}finally{await d.browser.close()}