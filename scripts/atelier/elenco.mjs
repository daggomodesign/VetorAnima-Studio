// Estudo de poses usado como matriz do curta. Run: node scripts/atelier/elenco.mjs
import {studio,ink,white,ice,blue,mint,shade,red,yellow,pink} from './palco.mjs';
import {mkdirSync} from 'node:fs';

const d=await studio('Ponto de fuga | Estudo de poses');
const {page,ellipse:e,path:p,brush:b,group:g,animate}=d;
const rotate=(id,keys)=>animate(id,'Girar',['rotation'],keys);
const travel=(id,keys)=>animate(id,'Mover',['x','y'],keys);
const stretch=(id,keys)=>animate(id,'Escala',['scaleX','scaleY'],keys);
const opacity=(id,keys)=>animate(id,'Opacidade',['opacity'],keys);
const out=process.env.OUT || 'docs/atelier';
mkdirSync(out,{recursive:true});
try{
  await d.pane(640,360,1.14);
  // Tenis, pernas e bermuda.
  async function leg(side,x){
    const shift=side==='E'?-1:1;
    const v=ps=>ps.map(([dx,y,tx,ty])=>[x+shift*dx,y,shift*(tx||0),ty||0]);
    const sock=await p('Meia '+side,v([[-17,532],[16,532],[20,621],[-17,626]]));
    const band=await b('Listra '+side,v([[-12,588],[15,585]]),7,mint);
    const sneaker=await p('T\u00eanis '+side,v([[-29,613],[-23,602],[16,597,17,5],[25,610],[57,630,0,15],[24,647,-21,0],[-27,644,-5,-10]]),red);
    const sole=await b('Sola '+side,v([[-22,635],[13,637],[45,635]]),7,white);
    const lace=await b('Cadar\u00e7o '+side,v([[12,619],[19,611]]),6,white);
    return g('Perna '+side,[sock,band,sneaker,sole,lace],x,532);
  }
  const left=await leg('E',449),right=await leg('D',552);
  const shorts=await p('Bermuda',[[424,490],[581,483],[601,562],[519,570],[505,550],[495,573],[403,566]],ink);
  const arm=await p('Manga D',[[551,416,21,-16],[605,420,28,13],[665,444,20,2],[664,488,-22,1],[586,477,-26,-10]],shade);
  const fore=await p('Antebra\u00e7o D',[[645,485,-25,-18],[661,441,24,-18],[702,392],[742,424],[700,471,-22,16]],mint);
  const cuff=await p('Punho D',[[684,411],[702,390],[743,421],[726,441]],white,7);
  const hand=await p('M\u00e3o aberta',[[704,392],[694,368,-1,-15],[689,339,13,-9],[718,357],[729,333,10,-11],[750,341,0,15],[739,369],[766,360,13,13],[756,392,-12,8],[737,420]],white,8);
  const detail=await b('Palma',[[713,373],[724,378],[729,388]],5);
  const wristD=await g('M\u00e3o D',[hand,detail],718,406);
  const foreD=await g('Cotovelo D',[fore,cuff,wristD],654,464);
  const armD=await g('Ombro D',[arm,foreD],569,431);
  const hood=await p('Capuz',[[452,440,-56,-9],[355,391,-10,-44],[408,350,81,-4],[609,368,31,22],[567,437,-28,5]],shade);
  const sweatshirt=await p('Moletom',[[410,420,31,-34],[482,392,67,-1],[568,396,34,17],[592,503,3,20],[562,535,-60,10],[399,530,-10,-34]],mint,9);
  const hem=await p('Barra',[[405,509],[505,517,41,-1],[595,504],[592,530],[491,544,-66,0],[403,536]],shade,7);
  const pocket=await p('Bolso',[[472,469],[558,469],[574,504],[454,504]],'#9bf4e6',5);
  const string1=await b('Cord\u00e3o E',[[484,397],[488,421],[485,439],[484,454]],6);
  const string2=await b('Cord\u00e3o D',[[523,401],[527,431],[526,447]],6);
  const tie1=await e('N\u00f3 E',484,454,6,8,white,4),tie2=await e('N\u00f3 D',526,447,6,8,white,4);
  const jersey=await g('Roupa',[hood,sweatshirt,hem,pocket,string1,string2,tie1,tie2],500,500);
  const sleeve=await p('Manga E',[[416,396,37,6],[430,450,-14,17],[375,486,-35,10],[330,471,11,-28],[365,426,33,-22]],mint,8);
  const elb=await p('Antebra\u00e7o E',[[333,455,14,-13],[381,463,7,19],[383,533],[329,532],[319,478,4,-14]],mint,8);
  const glint=await b('Luz da manga',[[335,486],[337,498],[340,505]],7,white);
  const band=await p('Punho E',[[324,513],[382,509],[384,532],[326,536]],white,7);
  const fist=await p('M\u00e3o fechada',[[333,537],[378,533],[397,557,0,18],[372,564],[362,585,-13,2],[326,573,-9,-10]],white,8);
  const thumb=await b('Polegar',[[372,564],[359,555],[364,546]],5);
  const wristE=await g('M\u00e3o E',[fist,thumb],357,533);
  const foreE=await g('Cotovelo E',[elb,glint,band,wristE],350,466);
  const armE=await g('Ombro E',[sleeve,foreE],415,429);
  const body=await g('Tronco',[shorts,armD,jersey,armE],500,531);
  await d.select([]);await d.snap('01-corpo');
  console.log('Corpo',await d.info());

  // Coque preso com laco, franja, face em tres quartos.
  const plum='#454069';
  const bun0=await p('Coque',[[375,157,-29,29],[286,173,-35,-17],[254,108,0,-35],[311,49,44,-12],[388,66,23,32]],ink,8);
  const bun1=await b('Reflexo do coque',[[275,103],[284,84],[299,76],[320,70]],13,plum);
  const bun2=await b('Volta do coque',[[299,125],[300,108],[311,99],[323,97],[331,108]],6,plum);
  const bow=await p('El\u00e1stico',[[337,167,-8,-17],[371,105,20,-11],[402,125],[354,181]],red,7);
  const bun=await g('Coque e la\u00e7o',[bun0,bun1,bun2,bow],367,153);
  const back=await p('Cabelo',[[373,133,61,-48],[487,96,76,-3],[600,132,58,43],[662,261,-6,58],[674,341],[636,331],[647,371],[575,366,-52,6],[435,406,-61,-5],[340,375],[356,357],[278,354],[306,326],[262,315],[301,270,4,-65]],ink,10);
  const ear=await e('Orelha',363,303,36,34,white,9);
  const ear0=await b('Dobra',[[345,305],[352,294],[361,295],[366,306]],5);
  const jewel=await e('Brinco',352,334,12,12,yellow,6);
  const face=await p('Rosto',[[372,296,3,-70],[501,158,65,-6],[617,210,23,43],[653,308,-2,41],[547,393,-90,8],[392,361,-24,-18]],white,9);
  const faceShade=await p('Luz azul',[[378,300],[389,276],[419,336,17,25],[502,389],[423,373,-20,-9],[381,340,-4,-12]],ice,1,ice);
  const bangs=await p('Franja',[[342,222,10,-61],[482,112,87,-4],[615,164,28,19],[663,210],[614,191],[633,224],[574,209,-34,-18],[551,179],[503,223,-57,13],[520,195],[459,231,-42,9],[405,242],[396,301],[374,277],[351,278]],ink,7);
  const stray=await p('Topete',[[499,132],[568,72,40,2],[613,98],[562,101,-30,13],[537,135]],ink,5);
  const glint0=await p('Mecha',[[349,204],[401,143,29,-15],[478,120],[400,166,-28,18]],plum,1,plum);
  const glint1=await b('Tra\u00e7o lil\u00e1s',[[435,157],[455,148],[465,145]],10,'#736b9f');
  const curl=await b('Fio rebelde',[[345,191],[317,166],[291,162],[264,183],[269,204],[285,202]],8);
  const pin=await p('Presilha',[[347,184],[365,204],[391,197],[379,221],[395,242],[367,240],[352,260],[347,234],[322,224],[345,211]],yellow,7);
  const shine=await b('Luz na estrela',[[355,209],[363,218]],6,white);
  const hair=await g('Franja e estrela',[bangs,stray,glint0,glint1,curl,pin],489,151);
  const cheekL=await e('Corar E',414,339,25,12,pink,0);
  const cheekR=await e('Corar D',629,322,15,9,pink,0);
  const freckles=[];
  for(const [x,y] of [[405,336],[415,343],[424,335],[628,324],[635,317]])freckles.push(await e('Sarda',x,y,3,3,ink,0));
  const blush=await g('Sardas',[cheekL,cheekR,...freckles],514,328);
  await d.select([]);await d.snap('02-cabelo');

  // Olhos separados, pupilas com pontos de luz, sobrancelhas e bocas intercambiaveis.
  async function eye(side,x,y,rx,ry){
    const upper=await e('Olho '+side,x,y,rx,ry,ice,9);
    const lower=await e('Luz '+side,x,y+10,rx-5,ry-14,white,0);
    const pupil=await e('Tinta '+side,x+8,y+4,side==='E'?30:24,34,ink,0);
    const light=await e('Brilho '+side,x-2,y-10,8,10,white,0);
    const speck=await e('Reflexo '+side,x+18,y+15,5,5,blue,0);
    const iris=await g('Pupila '+side,[pupil,light,speck],x+8,y+4);
    const lash=side==='E'?await b('C\u00edlios E',[[411,247],[400,243],[389,235]],9):await b('C\u00edlios D',[[633,232],[654,217]],9);
    return [await g('Olho aberto '+side,[upper,lower,iris,lash],x,y),iris];
  }
  const [eyeD,irisD]=await eye('D',589,261,57,60);
  const [eyeE,irisE]=await eye('E',472,271,69,65);
  const eyes=await g('Olhos',[eyeD,eyeE],530,268);
  const browE=await b('Sobrancelha E',[[413,199],[434,188],[451,184],[469,187]],10,white);
  const browD=await b('Sobrancelha D',[[565,171],[581,167],[600,170],[614,179]],9,white);
  const nose=await b('Nariz',[[548,309],[557,315],[550,320]],5);
  const mouth0=await b('Sorriso',[[498,343],[509,352],[527,356],[549,354],[562,350],[574,342]],8);
  const inner=await p('Boca aberta',[[494,339],[580,336],[565,364,-15,10],[520,368,-18,-8]],ink,7);
  const tongue=await p('L\u00edngua',[[519,362],[537,355,17,0],[562,363],[542,369,-14,1]],red,1,red);
  const teeth=await p('Dentes',[[502,342],[573,340],[566,347],[510,348]],white,1,white);
  const mouth1=await g('Riso',[inner,tongue,teeth],537,346);
  const mouth2=await e('Espanto',543,355,16,18,ink,0);
  const mouth3=await b('S\u00e9ria',[[501,354],[516,351],[539,352],[555,355]],8);
  const mouth4=await p('Careta',[[497,342],[567,338],[577,359],[508,365]],white,6);
  const mouths=await g('Bocas',[mouth0,mouth1,mouth2,mouth3,mouth4],538,351);
  const head=await g('Cabe\u00e7a',[bun,back,ear,ear0,jewel,face,faceShade,hair,shine,blush,eyes,browE,browD,nose,mouths],500,380);
  const lia=await g('Lia',[left,right,body,head],500,648);
  console.log('Lia',await d.info());

  // Pingo.
  const dot0=await e('Gota',948,314,79,79,red,9);
  const dot1=await p('Contraluz',[[881,338],[942,364,44,-3],[1020,310],[994,370,-19,17],[922,384,-22,-8]],'#d72a4c',1,'#d72a4c');
  const dot2=await b('Reflexo',[[966,258],[980,263],[993,278]],10,white);
  const dot3=await e('Pinta',999,291,5,5,white,0);
  const dot4=await e('Olho de Pingo E',903,309,8,14,ink,0);
  const dot5=await e('Olho de Pingo D',951,309,9,14,ink,0);
  const dot6=await b('Risinho',[[917,327],[922,331],[930,332],[936,328]],6);
  const dot7=await e('Rubor E',892,325,9,5,pink,0);
  const dot8=await e('Rubor D',961,325,10,5,pink,0);
  const dotFace=await g('Carinha',[dot4,dot5,dot6,dot7,dot8],927,315);
  const dot=await g('Pingo',[dot0,dot1,dot2,dot3,dotFace],948,314);
  await d.snap('03-pingo');
  const switchInterp=interp=>page.evaluate(interp=>state().setSettings({interp}),interp);
  await switchInterp('hold');
  const poses=[[0,1],[18,0],[36,2],[55,4],[73,3],[88,2],[98,0],[111,1]];
  for(const [i,id] of [mouth0,mouth1,mouth2,mouth3,mouth4].entries()){
    const ks=poses.map(([f,v])=>[f,v===i?100:0]).filter(([,v],j,a)=>!j||a[j-1][1]!==v);
    await opacity(id,ks);
  }
  await switchInterp('easeInOut');
  await d.select([]);await d.snap('04-personagens');
  await stretch(eyes,[[0,100,100],[17,100,100],[19,103,4],[21,100,100],[50,100,100],[59,103,74],[77,103,74],[80,104,5],[83,100,100]]);
  await d.frame(19);await d.snap('05-piscada');await d.frame(0);
  for(const [id,x,y] of [[irisE,472,271],[irisD,589,261]])await travel(id,[[0,x,y+2],[22,x,y+2],[25,x+19,y-7],[50,x+15,y-11],[61,x+18,y],[77,x+15,y+8],[84,x+16,y+4],[95,x+9,y-15],[107,x,y+1]]);
  await rotate(browE,[[0,3],[27,-9],[54,32],[78,28],[86,-10],[117,0]]);
  await rotate(browD,[[0,-4],[24,5],[53,-22],[72,-14],[85,8],[117,0]]);
  await rotate(head,[[0,-4],[15,4],[22,0],[33,-10],[44,-6],[59,6],[81,9],[90,-8],[98,-4],[113,7],[119,4]]);
  await rotate(bun,[[0,1],[16,-11],[29,18],[48,-12],[80,-2],[87,13],[99,-18],[107,12],[119,0]]);
  await rotate(foreD,[[0,-15],[7,-38],[15,4],[22,-32],[34,8],[53,-18],[67,24],[86,33],[97,-21],[119,-5]]);
  await rotate(armE,[[0,3],[28,11],[61,-10],[80,-13],[98,18],[119,4]]);
  await rotate(armD,[[0,-7],[18,-10],[36,12],[68,21],[88,22],[94,-21],[112,-4],[119,0]]);
  await travel(dot,[[0,959,312],[17,941,274],[26,905,301],[33,853,217],[49,864,199],[64,954,335],[77,987,409],[87,944,377],[98,931,177],[112,902,299],[119,899,311]]);
  await stretch(dot,[[0,100,100],[24,98,103],[32,86,118],[45,104,96],[67,92,107],[76,113,85],[86,105,91],[93,73,126],[101,107,93],[119,100,100]]);
  await d.frame(55);await d.snap('06-careta');await d.frame(0);
  await d.select([lia]);await d.key('Space');await page.waitForTimeout(1500);await d.key('Space');
  console.log('Reproduziu ate',await page.evaluate(()=>state().frame));
  await d.snap('07-animacao');await d.select([]);await d.frame(0);
  await d.save(out+'/Estudo');
}catch(err){console.error(err);await d.snap('erro-elenco');process.exitCode=1}finally{await d.browser.close()}