import { bounce, lia, pingo, run, sweat } from './atores';
import { chapter, coast, desk, jar, lettering, page, sound, speech } from './cenario';
import { Plano, blue, cream, ice, ink, mint, pink, red, shade, white, yellow } from './plano';

function corrida(){
  const s=new Plano('10. Na pauta',7,'#fffefa','slide',6);
  const paper=s.group('Papel pautado');
  for(let y=10;y<620;y+=85)s.line('Pauta',[[0,y],[1280,y]],3,'#e0edfa',paper);
  for(let j=0;j<5;j++){
    const o=s.line('Margem',[[j*876,-50],[j*876,650]],4,'#ffe2df',paper);
    s.t(o,'x',[[0,j*876,'linear'],[167,j*876-2420]]);
  }
  s.rect('Pista',640,694,1690,161,'#fff0cd');s.line('Ch\u00e3o',[[-250,614],[1600,614]],9);
  const wind=s.group('Linhas de velocidade');
  for(let i=0;i<16;i++){
    const yy=61+(i*181)%536,x=181+(i*103)%1221;
    const streak=s.line('Vento',[[-i*4,0],[76+i*5,0]],i%3+4,i%5?ice:yellow,wind);streak.p.y=yy;
    s.t(streak,'x',[[0,x,'linear'],[36+(i%6),x-1920]]);s.sh.tracks[streak.id].x.cycle='loop';
  }
  const eraser=s.group('Obst\u00e1culo',2070,557);eraser.p.rotation=-2;
  s.rect('Goma',0,0,251,110,pink,eraser,9,18);
  s.rect('Embalagem',-36,0,161,119,blue,eraser,8,7);
  s.rect('Faixa',-36,0,115,50,white,eraser,6,6);s.text('OPS',-36,15,41,ink,eraser);
  s.t(eraser,'x',[[0,2070,'linear'],[167,-936]]);
  const spot=s.shade(900,615,82),shadow=s.shade(431,614,161);
  const girl=lia(s,-198,608,.78,[[0,'ops',13,20,16],[26,'brava',16,21,20],[59,'seca',19,14,24,14],[76,'ops',-1,21,11,14],[85,'brava',-7,15,0],[98,'ops',17,14,21,11],[115,'seca',21,19,5,1],[129,'brava',18,19,32],[147,'ops',12,18,13,-12]]);
  run(s,girl);sweat(s,girl,27);
  const path:[number,number,number][]=[[0,-192,617],[26,311,614],[48,408,607],[69,424,614],[76,445,622],[90,478,407],[107,521,614],[118,448,617],[132,476,614],[146,747,614],[167,1565,615]];
  s.move(girl.root,path);s.t(shadow,'x',path.map(([f,x])=>[f,x]));
  s.t(shadow,'scaleX',[[0,1],[76,1],[90,.5],[106,1],[167,1]]);
  s.scale(girl.root,[[0,.78],[71,.78],[76,.87,.67],[80,.71,.86],[86,.76,.75],[93,.73,.72],[103,.7,.83],[108,.91,.62],[114,.76,.79],[119,.78]]);
  s.spin(girl.root,[[0,1],[63,3],[75,-7],[89,7],[107,-4],[115,1],[149,4]]);
  const dot=pingo(s,-120,417,.71,[[0,'alegre',44,-1],[33,'olha',0,6],[58,'assobio',15,8],[77,'alegre',43,2],[94,'olha',0,6],[112,'alegre',49,-4]]);
  bounce(s,dot,[[0,39,525],[15,581,264,'linear','easeIn'],[32,785,573,'linear','easeOut'],[43,868,402,'linear','easeIn'],[53,884,573,'linear','easeOut'],[66,904,211,'linear','easeIn'],[82,970,569,'linear','easeOut'],[93,943,371,'linear','easeIn'],[106,912,570,'linear','easeOut'],[120,1143,276,'linear','easeIn'],[138,1494,517]],[32,53,82,106]);
  s.spin(dot.root,[[0,0],[51,14],[54,2],[80,360],[103,357],[106,368],[138,490]]);
  s.t(spot,'x',[[0,39],[15,581],[33,787],[54,883],[82,970],[104,918],[138,1494]]);
  s.loop(spot,'scaleX',26,[.6,1.11,.6]);
  speech(s,'Ei! Volta!',825,117,392,19,56,-1,57,yellow);
  s.marks(530,238,65,.73,25,red);sound(s,'UPA!',819,157,83,7,80,mint,22);
  const pencil=s.part('L\u00e1pis',1720,708,1.36).root;pencil.p.rotation=174;
  s.t(pencil,'x',[[0,2324,'linear'],[58,-314],[113,2310,'linear'],[162,-341]]);
  s.show(pencil,0,65);s.t(pencil,'opacity',[[112,1]],'hold');
  s.note(53,'Agachar e saltar');s.note(90,'Suspens\u00e3o');s.note(108,'Contato com o ch\u00e3o');return s.sh;
}

function rastro(){
  const s=new Plano('11. Um risco por conta pr\u00f3pria',6,white);
  const trail=s.line('Rastro',[[-80,376],[287,306,105,-126],[519,132,134,49],[486,404,-146,78],[365,360,2,-117],[735,373,181,202],[1115,407,89,-161],[900,200,-141,124],[943,499,194,167],[1241,531]],13,red);
  const dot=pingo(s,-80,376,.65,[[0,'alegre',39,0],[29,'dorme',18,3],[53,'alegre',46,0],[78,'assobio',7,0],[95,'alegre',39,7],[117,'olha',2,-9]]);
  s.trace(trail,0,104,dot.root);s.move(dot.root,[[114,1160,463],[120,1128,516],[126,1167,504],[143,1410,210]]);
  s.spin(dot.root,[[0,-24],[18,-13],[50,338],[61,374],[87,7],[105,26],[123,-5],[143,95]]);
  for (const [x,y,f] of [[259,250,10],[571,165,25],[483,444,40],[793,360,65],[1042,156,81],[936,530,91]]){
    const twinkle=s.spark(x,y,.85,yellow,undefined,f);s.show(twinkle,f,f+24);
  }
  const a=lia(s,211,908,1.08,[[0,'seca',-8,17,42],[84,'ops',4,17,31,-11],[102,'brava',14,21,12],[123,'seca',7,17,34],[138,'brava',0,9,4,10]],[114]);
  s.move(a.root,[[0,-488,906],[71,-488,913],[91,210,964],[97,189,996],[122,254,984],[143,262,956]]);
  speech(s,'Na minha folha?!',708,141,494,98,142,-1,46,cream);
  s.cam([[0,518,373,1.32,1],[38,563,329,1.19,-1],[72,677,366,1.11,3],[107,640,360,1],[143,640,360,1]]);
  s.note(27,'Primeira volta');s.note(73,'Linha de tinta acompanha a ponta');return s.sh;
}

function parede(){
  const s=new Plano('12. Sem sa\u00edda',6,white);
  s.rect('Rodap\u00e9',640,675,1600,160,'#e6f6ff');s.line('Ch\u00e3o',[[0,594],[1280,594]],7);
  s.shade(1075,604,153);
  const a=lia(s,1082,596,.79,[[0,'ops',-2,16,18],[19,'fala',6,12,-12],[34,'brava',14,12,5],[55,'sorri',7,19,23],[68,'feliz',1,12,17],[84,'seca',0,9,31],[96,'ops',-6,16,13,-12],[109,'ops',-16,2,40,-18],[127,'seca',-14,-17,34,-14],[143,'brava',-3,-14,31]],[],true);
  s.spin(a.root,[[0,8],[27,1],[55,-4],[72,2],[104,13],[117,0]]);
  const wall=s.line('Parede',[[755,595],[754,500],[761,378],[755,234]],20,ink);
  const pencil=s.part('L\u00e1pis',1434,527,.72).root;
  s.move(pencil,[[0,1326,665],[17,762,541],[21,755,595]]);
  s.trace(wall,21,51,pencil);
  s.move(pencil,[[58,791,255],[70,1360,23]]);
  s.spin(pencil,[[0,-51],[19,-63],[42,-66],[54,-68],[65,-47]]);
  speech(s,'Sem sa\u00edda!',1035,95,397,8,68,1,51,cream);
  const dot=pingo(s,77,500,.75,[[0,'alegre',47,0],[46,'assobio',36,-6],[60,'olha',42,1],[82,'alegre',38,-12],[100,'dorme',10,13],[113,'alegre',36,10]]);
  bounce(s,dot,[[0,-54,521,'linear','easeOut'],[14,171,324,'linear','easeIn'],[31,392,550,'linear','easeOut'],[43,553,392,'linear','easeIn'],[55,658,548],[63,604,516],[71,625,533],[83,616,552,'linear','easeOut'],[98,778,123,'linear'],[108,989,60,'linear','easeIn'],[122,1312,278],[131,1412,455]],[31,55,83]);
  s.spin(dot.root,[[0,10],[31,26],[55,4],[64,-10],[84,12],[115,372]]);
  s.marks(766,245,51,.6,1,red);sound(s,'ZUP!',368,294,87,-11,91,yellow,32);
  const lines=s.group('Arrancada',646,399);
  for(let j=0;j<3;j++)s.line('Risco',[[j*21-15,90-j*22],[j*23+4,-76-j*29]],7,mint,lines);
  s.pop(lines,86,101);sweat(s,a,108);
  s.note(21,'In\u00edcio da barreira');s.note(83,'Preparar um salto maior');return s.sh;
}

function captura(){
  const s=new Plano('13. O pote',6,cream);
  s.oval('Luz',745,354,491,479,white);s.rect('Mesa',640,689,1800,158,'#d4caff');s.line('Ch\u00e3o',[[0,610],[1280,610]],7);
  const spot=s.shade(764,613,231);s.t(spot,'scaleX',[[0,.08],[52,.14],[79,.64],[85,1.2],[94,1.05]]);
  const dot=pingo(s,0,0,1.04,[[0,'alegre',39,0],[23,'assobio',42,4],[48,'alegre',26,8],[69,'olha',24,-9],[82,'assobio',24,-8],[104,'olha',-2,-4],[119,'triste',36,6]], [55,91]);
  bounce(s,dot,[[0,-107,112,'linear','easeIn'],[23,337,546,'linear','easeOut'],[35,519,330,'linear','easeIn'],[50,711,550],[60,778,481],[69,751,529],[79,730,516],[84,755,550],[97,818,426],[103,854,433],[112,760,546],[121,720,514],[137,716,524]],[23,50,69,84,112]);
  s.spin(dot.root,[[0,-125],[23,9],[34,20],[50,-15],[66,4],[78,-24],[94,15],[117,5],[139,-9]]);
  const glass=jar(s,744,600,1.39);
  s.move(glass,[[0,387,-251],[34,649,-161],[59,712,57],[71,733,132],[76,727,89,'easeIn'],[84,748,615],[88,747,573],[93,746,614],[101,746,608],[143,746,609]]);
  s.spin(glass,[[0,-15],[60,7],[82,-3],[84,0],[89,8],[95,-1],[101,0]]);
  s.scale(glass,[[0,1.39],[81,1.38,1.48],[84,1.53,1.24],[89,1.37,1.46],[97,1.39]]);
  sound(s,'TUM!',308,371,83,-16,106,red,29);
  s.marks(514,595,84,.58,-46,ink);s.marks(967,600,84,.62,67,ink);
  s.marks(947,440,102,.41,80,red);
  s.cam([[0,640,360,1],[65,696,375,1.12],[81,702,392,1.13],[84,696,419,1.18,1],[86,704,366,1.12,-2],[88,689,390,1.13,2],[94,706,375,1.13],[143,747,383,1.26]]);
  s.note(75,'Prepara a queda');s.note(84,'Impacto: escala e c\u00e2mera');s.note(102,'Bate no vidro');return s.sh;
}

function pronto(){
  const s=new Plano('14. Vit\u00f3ria?',5,'#fffaf3');
  s.oval('Mancha',152,660,485,582,'#dcfaf3');
  const a=lia(s,311,1017,1.54,[[0,'riso',-6,11,7],[14,'fala',5,3,0],[23,'feliz',-3,18,-9],[44,'sorri',-4,10,4],[67,'sorri',7,18,23,11],[74,'seca',5,18,29,11],[93,'ops',11,20,36,11],[109,'triste',15,18,38,12]],[57]);
  s.t(a.root,'y',[[0,1441],[12,936],[20,995],[40,993],[62,985],[104,1058],[119,1051]]);
  s.rect('Mesa',640,684,1500,154,'#d4caff',undefined,8);
  s.shade(961,608,203);
  const dot=pingo(s,965,526,.83,[[0,'triste',2,2],[34,'olha',8,0],[55,'triste',13,14],[88,'triste',12,17]],[32,48,82]);
  s.move(dot.root,[[0,965,532],[14,926,470],[22,921,551],[28,927,526],[39,940,538],[58,945,530],[73,943,562],[112,943,562]]);
  s.scale(dot.root,[[0,.83],[22,.99,.65],[30,.84],[54,.83],[73,.93,.54],[119,.89,.56]]);
  jar(s,965,610,1.14);
  speech(s,'Pronto!',888,140,345,8,57,-1,65,yellow);
  const q=s.part('D\u00favida',644,221,.48).root;q.p.stroke=ink;s.pop(q,79);
  s.pop(s.oval('Ponto',641,285,10,10,ink),79);
  s.cam([[0,640,360,1],[52,640,360,1],[77,661,395,1.11],[119,732,424,1.22]]);
  s.note(56,'Sil\u00eancio');s.note(74,'Ela percebe');return s.sh;
}

function lagrima(){
  const s=new Plano('15. Sil\u00eancio',6,'#c9cff4','fade',10);
  const bg=s.rect('Penumbra',640,360,1500,980,'#bbbceb');bg.p.fill2=white;bg.d.paint={k:'linear',angle:90};
  s.rect('Base',640,720,1400,122,'#b0b1e0');s.shade(659,640,326);
  const dot=pingo(s,632,418,3.19,[[0,'triste',22,4],[32,'triste',10,16],[57,'dorme',18,17],[75,'triste',22,12],[111,'triste',17,16],[134,'olha',11,-1]], [19,100]);
  s.scale(dot.root,[[0,3.3,2.6],[25,3.05,3.08],[48,3.14,2.87],[59,3.34,2.57],[81,3.14,2.84],[118,3.18,2.91],[143,3.07,3]]);
  s.t(dot.root,'y',[[0,445],[27,408],[56,442],[85,423],[119,430],[143,413]]);
  s.spin(dot.root,[[0,0],[39,-5],[67,4],[89,1],[120,-2],[143,-8]]);
  const tear=s.path('L\u00e1grima',[[725,438],[755,490,0,23],[723,523,-18,0],[695,493,-3,-17]],blue,7);
  s.oval('Brilho',-11,11,6,11,white,tear);
  s.show(tear,69,113);s.move(tear,[[69,708,445],[87,712,461],[92,711,471,'easeIn'],[106,708,628],[112,708,643]]);
  s.scale(tear,[[69,.03],[85,.73],[92,.7,1.1],[103,.77,1.28],[107,1.36,.24],[112,1.56,.06]]);
  const ripple=s.group('\u00c1gua',709,645);ripple.p.scaleY=.24;s.ring(0,0,114,107,shade,ripple,18);
  jar(s,640,744,3.79);
  s.cam([[0,641,401,1.12],[54,646,403,1.23],[88,650,418,1.28],[110,649,447,1.26],[143,640,411,1.15]]);
  s.note(56,'Segurar a pausa');s.note(92,'Acelerar a queda');return s.sh;
}

function sonho(){
  const s=new Plano('16. O que falta?',6,'#f6f6ff');
  const a=lia(s,256,1111,1.6,[[0,'triste',5,17,31,15],[19,'ops',14,19,18,8],[31,'triste',16,13,21,14],[57,'seca',9,16,29,-9],[74,'ops',0,21,12,-14],[97,'triste',-4,10,20,-16],[124,'sorri',-5,14,8,-10]],[48,106]);
  s.t(a.root,'y',[[0,1111],[28,1071],[46,1091],[93,1064],[143,1049]]);
  const dot=pingo(s,994,617,.82,[[0,'triste',13,1],[36,'triste',11,-7],[63,'assobio',4,-7],[97,'olha',7,-7],[139,'triste',12,10]],[43,104]);
  s.loop(dot.root,'y',86,[615,606,615]);jar(s,995,683,.9);
  speech(s,'Que foi?',758,204,334,5,42,-1,57);
  const bubble=s.group('Pensamento',853,225);
  for(const [x,y,r,f] of [[956,504,15,38],[913,451,26,46],[864,395,33,53]])s.pop(s.oval('Bolha',x,y,r,r,white,undefined,6),f);
  s.rect('Ideia',0,0,698,377,white,bubble,7,64);
  const dream=coast(s,true,-284,-160,.445,bubble,true);
  const sun=s.part('Pingo',800,159,1.46,dream.g).root;
  s.loop(sun,'rotation',54,[-9,12,-9]);
  for(let j=0;j<8;j++){
    const x=Math.sin(j*Math.PI/4),y=Math.cos(j*Math.PI/4);
    s.line('Raio',[[800+x*133,161+y*133],[800+x*156,161+y*156]],13,yellow,dream.g);
  }
  s.pop(bubble,58);s.spin(bubble,[[58,8],[65,-6],[82,1],[143,-2]]);
  s.spark(-312,-152,1.17,yellow,bubble,2);s.spark(317,84,.92,mint,bubble);
  s.note(58,'Uma ideia em tr\u00eas tempos');s.note(121,'Decis\u00e3o');return s.sh;
}

function lugar(){
  const s=new Plano('17. Um c\u00e9u sem sol',5,cream,'fade',9);
  desk(s);const {paper,view}=page(s);lettering(s,'FIM',-16,250,.82,ink,0,paper);
  const circle=s.oval('Lugar do sol',800,178,129,129,'',view.g,11,red);circle.d.stroke.dash='23 16';
  s.pop(circle,27,undefined,19);s.spin(circle,[[27,-32,'linear'],[119,56]]);
  s.t(circle,'opacity',[[27,1],[43,.47],[64,1],[85,.47],[106,1]]);
  const sun=s.part('Pingo',800,178,1.27,view.g).root;
  s.t(sun,'opacity',[[0,0],[44,0],[67,.71],[80,.48],[97,0]]);
  const tip=s.part('L\u00e1pis',720,-90,1,paper).root;tip.p.rotation=18;
  s.move(tip,[[0,720,70],[26,223,-99],[45,205,-111],[61,230,-82],[89,275,-135],[119,710,47]]);
  s.cam([[0,640,384,1.07,0],[25,701,275,1.45,-2],[67,736,207,1.85,-3],[95,746,214,1.86,-3],[119,640,360,1]]);
  s.note(27,'C\u00edrculo tracejado');s.note(67,'Sobreposi\u00e7\u00e3o do sonho');return s.sh;
}

export function ato2(){
  return [chapter(2,'09. A fuga','A FUGA','#ff9396'),corrida(),rastro(),parede(),captura(),pronto(),lagrima(),sonho(),lugar()];
}