import { bounce, lia, pingo } from './atores';
import { chapter, coast, desk, jar, lettering, page, rays, sound, speech } from './cenario';
import { Plano, cream, ice, ink, mint, pink, red, shade, white, yellow } from './plano';

function soltar(){
  const s=new Plano('19. Liberdade',6,'#fffaf3','iris',9);
  s.oval('Luz',169,605,477,540,'#dcfaf3');
  const a=lia(s,310,1051,1.53,[[0,'triste',13,19,31,10],[16,'fala',12,16,22,9],[28,'ops',10,12,11,8],[44,'triste',5,17,3,9],[76,'sorri',-7,13,-17,1],[100,'sorri',9,18,6,12],[121,'riso',12,18,16,-2],[137,'sorri',7,10,7,-13]],[55,94]);
  s.t(a.root,'y',[[0,1051],[20,1060],[41,1028],[84,950],[111,1040],[143,981]]);
  s.rect('Mesa',640,684,1500,154,'#d4caff',undefined,8);s.shade(957,609,206);
  const dot=pingo(s,965,556,.83,[[0,'triste',7,15],[23,'olha',4,4],[53,'assobio',14,-8],[86,'olha',2,1],[101,'alegre',4,2],[125,'assobio',18,-1]],[28,77,114]);
  s.move(dot.root,[[0,943,562],[19,944,562],[37,944,532],[72,917,536],[85,922,532],[104,921,537],[112,908,556],[122,881,356],[128,855,326],[142,822,384]]);
  s.scale(dot.root,[[0,.92,.52],[22,.92,.54],[37,.78,.88],[46,.83],[102,.83],[112,1,.61],[119,.69,.98],[129,.83],[142,.81]]);
  const glass=jar(s,965,610,1.14);
  s.move(glass,[[0,965,610],[47,965,610],[58,980,580],[65,968,601,'easeIn'],[79,1019,311],[92,1031,-176]]);
  s.spin(glass,[[0,0],[47,0],[59,9],[66,-2],[83,13]]);
  speech(s,'Foi mal, Pingo.',897,125,475,8,53,-1,52,cream);
  s.marks(930,454,89,.45,0,red);s.ring(912,603,84,111,mint);
  s.show(s.spark(1012,344,.94,yellow),93);
  s.cam([[0,649,367,1.02],[50,650,362,1.02],[90,640,360,1],[143,640,360,1.03]]);
  s.note(58,'Balan\u00e7o antes da subida');s.note(112,'Recuperar a elasticidade');return s.sh;
}

function convite(){
  const s=new Plano('20. Dois autores',6,white);
  s.oval('Foco',1022,499,320,320,'#fff2c4');
  const a=lia(s,285,866,1.3,[[0,'sorri',-5,12,22],[15,'fala',3,10,20],[27,'ops',8,19,10],[40,'fala',4,12,2],[49,'riso',-6,17,-3],[67,'sorri',4,21,14,12],[86,'ops',-5,14,7,-11],[103,'riso',4,18,18,11],[119,'feliz',7,16,17],[133,'sorri',11,18,17,7]],[57]);
  s.t(a.root,'y',[[0,910],[15,859],[38,877],[52,852],[71,874],[95,855],[124,883],[143,855]]);
  const pencil=s.part('L\u00e1pis',1210,847,1.23).root;
  s.move(pencil,[[0,962,883],[25,962,883],[45,620,537],[53,636,582],[68,628,567],[90,639,563],[98,638,598],[104,652,566],[118,636,574],[132,756,490,'easeIn'],[143,1340,110]]);
  s.spin(pencil,[[0,-18],[37,-23],[50,-6],[66,-11],[93,-11],[98,-1],[107,-13],[120,-9],[134,-14],[143,-14]]);
  const dot=pingo(s,988,350,.91,[[0,'olha',0,4],[21,'assobio',4,-4],[41,'olha',17,13],[59,'alegre',11,5],[84,'dorme',17,0],[90,'alegre',5,0],[119,'alegre',0,6],[137,'assobio',51,-2]],[35,107]);
  bounce(s,dot,[[0,987,363],[23,1000,332],[44,984,366],[60,997,341],[72,994,389],[83,999,188,'easeIn'],[98,1009,505],[106,1009,374],[119,987,403],[130,1067,331],[143,1673,-104]],[98]);
  s.spin(dot.root,[[0,-10],[31,7],[59,-6],[81,-28],[98,21],[105,-10],[117,-5],[134,11]]);
  speech(s,'Desenha comigo?',822,134,552,6,65,-1,53);
  s.marks(1076,283,56,.44,51,red);sound(s,'SIM!',792,158,99,-7,98,mint,32);
  s.note(45,'Oferecer o l\u00e1pis');s.note(98,'Pouso com rea\u00e7\u00e3o');return s.sh;
}

function pintar(){
  const s=new Plano('21. Mar de tinta',6,'#fffffc','slide',8);
  const {g,boat}=coast(s,false);
  // The colour pass animates fills rather than replacing the drawing with a still.
  const palette:Record<string,string>={'C\u00e9u':'#b8ebf8','Cost\u00f5es':'#91b5df','Morro':'#5393b9',Mar:mint,Ilha:shade,Listra:red,Sala:yellow,Casco:red,Bandeira:red,'Vela pequena':yellow};
  const delays:Record<string,number>={Mar:21,Ilha:39,Casco:59,Bandeira:65,'Vela pequena':69,Listra:87,Sala:93,'Cost\u00f5es':95,Morro:98,'C\u00e9u':109};
  const strokes=s.sh.objects.filter(o=>o.name==='Onda');
  for(const o of s.sh.objects){
    const color=palette[o.name];
    if(color){const f=delays[o.name];s.key(o,'fill',0,white,'hold');s.key(o,'fill',f,white,'easeOut');s.key(o,'fill',f+12,color)}
    if(o.name==='Onda'){s.key(o,'stroke',18,ink);s.key(o,'stroke',32,white)}
  }
  const pencil=s.part('L\u00e1pis',-210,525,1.1,g).root;
  const line=s.line('Linha de mar\u00e9',[[11,583],[207,530,107,0],[448,574,84,0],[679,527,116,-2],[862,581,103,0],[1104,527,114,0],[1291,569]],23,white,g);
  s.trace(line,15,67,pencil);
  s.show(line,15,101);
  s.move(pencil,[[0,-207,352],[9,93,470],[15,11,583],[77,1328,327],[91,1546,308]]);
  s.spin(pencil,[[0,-5],[17,-42],[36,-18],[57,-44],[72,-11]]);
  s.loop(boat,'rotation',41,[-2,4,-2]);s.loop(boat,'y',43,[542,553,542]);
  strokes.forEach((o,i)=>{s.loop(o,'scaleY',53+i,[o.p.scaleY,.51*o.p.scaleY,o.p.scaleY])});
  const dot=pingo(s,1411,412,.64,[[0,'alegre'],[79,'assobio',13,-4],[99,'alegre',39,-5],[123,'olha',25,-9]]);
  s.move(dot.root,[[0,1411,412],[52,1411,412],[63,945,384],[70,982,482],[85,339,320],[94,316,168],[103,406,144],[117,711,367],[123,794,421],[143,803,501]]);
  s.spin(dot.root,[[52,26],[72,-10],[87,-44],[97,42],[113,-5],[143,29]]);
  s.scale(dot.root,[[0,.64],[63,.64],[70,.79,.49],[84,.65],[106,.69],[124,.61],[143,.24]]);
  for(const [x,y,f] of [[181,605,22],[352,388,40],[791,451,47],[921,459,58],[262,211,88],[388,154,94],[764,241,112]]){
    const sparkle=s.spark(x,y,1.27,yellow,undefined,f);s.show(sparkle,f,f+22);s.ring(x,y,74,f,y<480?pink:white);
  }
  s.cam([[0,345,501,1.87],[32,403,490,1.56],[67,866,425,1.43],[94,494,296,1.46],[127,640,360,1],[143,640,360,1]]);
  s.note(15,'Ondas e ponta de grafite');s.note(69,'Cor nas velas');s.note(109,'Cor do c\u00e9u');return s.sh;
}

function amanhecer(){
  const s=new Plano('22. Um novo sol',6,ice,'fade',13);
  const {g}=coast(s,true,0,0,1,undefined,true);
  const aura=s.oval('Halo',800,176,205,205,'#fffae5',g);aura.p.opacity=.35;
  s.scale(aura,[[0,.01],[43,.01],[79,1.44],[95,.84],[143,1.13]]);
  const glow=rays(s,800,175,128,16,yellow,g);
  s.scale(glow,[[0,.01],[54,.01],[73,1.21],[82,.87],[97,1.01],[122,.95],[141,1]]);
  s.spin(glow,[[0,-26,'linear'],[143,56]]);
  const dot=pingo(s,798,508,.24,[[0,'olha',28,-9],[27,'dorme',30,2],[61,'alegre',25,-3],[92,'assobio',10,8],[117,'alegre',30,3]],[82,127],g);
  s.move(dot.root,[[0,803,501],[11,794,517],[19,795,477],[36,801,343],[61,800,132],[76,800,181],[92,800,167],[132,800,181],[143,800,175]]);
  s.scale(dot.root,[[0,.24],[11,.47,.15],[23,.44,.61],[52,1.02,1.23],[68,1.35,1.09],[82,1.18,1.27],[103,1.26],[143,1.26]]);
  s.spin(dot.root,[[0,12],[13,0],[54,372],[68,351],[90,369],[143,351]]);
  for(const [i,x] of [111,255,386,648,782,1194].entries()){
    const star=s.spark(x,466+(i*47)%161,.86,white,g,i);s.show(star,43+i*9);
  }
  for(const [x,y,sc] of [[468,210,.64],[401,161,.34]]){
    const bird=s.part('Gaivota',x,y,sc,g).root;
    s.loop(bird,'scaleY',23,[sc,-sc*.55,sc]);
    s.move(bird,[[0,-349,y,'linear'],[75,x-130,y+4],[101,x,y-35],[143,x+164,y-81]]);
  }
  s.ring(800,524,87,9,white);s.ring(800,169,164,61,yellow,g,24);
  s.cam([[0,640,360,1],[22,749,437,1.39],[61,750,244,1.53],[82,728,271,1.34],[126,640,360,1],[143,640,360,1]]);
  s.note(11,'Sa\u00edda do mar');s.note(61,'Fim do giro');s.note(82,'Assentar no c\u00e9u');return s.sh;
}

function quadrinho(){
  const s=new Plano('23. Fim ou come\u00e7o?',6,'#acc8ff','fade',6);
  desk(s);const {paper}=page(s,true,640,360,1,-3,true);
  const end=lettering(s,'FIM',-12,253,.8,ink,0,paper);
  s.move(end,[[0,-12,253],[63,-12,253],[84,-216,241],[90,-207,242]]);
  const pencil=s.part('L\u00e1pis',-625,553,1,paper).root;
  const line=s.line('Rasura',[[-141,280],[-18,244,53,-12],[110,213]],14,red,paper);
  s.move(pencil,[[0,-630,636],[35,-391,533],[47,-128,295]]);
  s.trace(line,48,61,pencil);
  s.move(line,[[63,line.p.x,line.p.y],[84,line.p.x-204,line.p.y-12],[90,line.p.x-195,line.p.y-11]]);
  s.move(pencil,[[67,221,138],[82,591,109],[103,604,309]]);s.spin(pencil,[[0,-54],[45,-44],[60,-27],[84,5]]);
  const stamp=s.group('Carimbo',140,241,1,paper);stamp.p.rotation=3;
  s.rect('Borda',0,0,402,111,cream,stamp,8,11,shade);
  s.text('COME\u00c7O',0,25,74,shade,stamp);s.show(stamp,88);
  s.scale(stamp,[[88,2.7],[93,.91],[98,1.08],[105,1]]);s.ring(140,243,185,92,red,paper);
  s.marks(318,232,94,.44,62,red,paper);s.marks(-30,205,96,.35,-48,red,paper);
  s.cam([[0,648,296,1.57,-3],[22,640,360,1],[42,643,442,1.28,-3],[69,640,446,1.31,-2],[93,674,463,1.39,-3],[100,641,425,1.25],[137,640,360,1]]);
  s.note(49,'Riscar sem apagar');s.note(93,'Carimbo');return s.sh;
}

function amigos(){
  const s=new Plano('24. A quatro m\u00e3os',5,white,'iris',8);
  s.oval('Luz',631,384,441,405,'#fff5d0');
  s.shade(417,658,226);s.shade(910,657,107);
  const a=lia(s,418,652,.98,[[0,'riso',-6,6,-15],[11,'sorri',-8,14,-6],[25,'riso',6,15,10],[42,'sorri',9,20,14],[60,'feliz',10,19,3],[77,'sorri',-6,11,-14],[89,'riso',-6,0,7],[107,'feliz',2,8,-4]],[34,94]);
  s.t(a.root,'y',[[0,667],[19,650],[47,661],[61,624],[69,655],[95,645],[119,655]]);
  const dot=pingo(s,916,417,.99,[[0,'alegre',7,5],[16,'assobio',7,2],[47,'alegre',1,-1],[60,'dorme',0,10],[83,'alegre',19,5],[101,'alegre',31,-5]]);
  s.move(dot.root,[[0,943,429],[20,917,376],[40,809,397],[56,725,341],[62,705,326],[71,808,342],[89,924,312],[99,976,346],[105,953,374,'easeIn'],[119,1409,110]]);
  s.spin(dot.root,[[0,-9],[27,14],[53,-6],[62,16],[85,-12],[99,10],[119,120]]);
  const heart=s.part('Afeto',754,150,.72).root;s.show(heart,41,93);
  s.scale(heart,[[41,.04],[50,.79],[55,.61],[62,1.03],[68,.79],[74,.95],[80,.8],[89,.54],[92,.02]]);
  s.spin(heart,[[41,-11],[53,6],[62,-7],[79,6],[90,-10]]);
  s.marks(742,294,57,.5,-65,red);s.show(s.spark(1096,289,1.16,mint),0,98);s.spark(149,404,1.24,yellow);
  speech(s,'Nosso gibi!',927,167,426,4,39,-1,55);
  sound(s,'TCHAU!',977,124,91,9,81,red,29);
  s.note(56,'Quase um toque');s.note(62,'Primeiro pulso');s.note(74,'Segundo pulso');return s.sh;
}

function interrogacao(){
  const s=new Plano('25. Ponto final?',4,'#fff1b1','wipe',7);
  const logo=lettering(s,'FIM',503,363,1.89,mint,-5,undefined,2);
  s.t(logo,'y',[[0,361],[22,333],[41,352],[75,342],[95,354]]);
  const dot=pingo(s,944,34,.63,[[0,'neutro'],[34,'olha',0,-5],[55,'assobio',8,1],[62,'alegre',20,3],[84,'alegre',18,-6]],[43,76]);
  bounce(s,dot,[[0,845,-88],[20,858,387],[27,858,324],[35,858,388],[44,858,394],[53,861,343],[61,871,428],[70,865,404],[95,871,419]],[20,35,61]);
  const q=s.part('D\u00favida',883,255,.85).root;q.p.stroke=ink;
  s.show(q,46);s.trace(q,46,63);
  s.marks(931,246,62,.66,57,red);s.spark(296,148,1.16,white);s.spark(786,560,1.08,red,undefined,3);
  const sign=s.line('Assinatura',[[312,549],[503,511,161,-23],[912,481]],11,ink);
  s.trace(sign,9,29);
  s.cam([[0,640,360,1],[40,640,360,1.03],[55,665,351,1.16],[64,640,360,1],[95,640,360,1.03]]);
  s.note(46,'O gancho transforma o sentido');s.note(76,'Piscada');return s.sh;
}

export function ato3(){
  return [chapter(3,'18. Outro fim','OUTRO FIM',yellow),soltar(),convite(),pintar(),amanhecer(),quadrinho(),amigos(),interrogacao()];
}