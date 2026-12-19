import { lia, pingo, bounce } from './atores';
import { chapter, desk, lettering, page, sound, speech } from './cenario';
import { Plano, cream, ice, ink, mint, red, white, yellow } from './plano';

export function abertura(){
  const s=new Plano('01. Ponto de fuga',4,'#fff1b1');
  const dots=s.oval('Ret\u00edcula',1107,380,431,420,'#ffbd4a');
  dots.p.fill2='#ffd35e';dots.d.paint={k:'pattern',pat:'dots',scale:22,angle:13};
  s.loop(dots,'scaleX',84,[1,.96,1]);
  s.spark(87,122,1.22,white);s.spark(527,99,.88,red);s.spark(165,613,.89,mint);
  s.spark(687,584,1.5,white);s.spark(999,72,1.34,white,undefined,1);
  const logo=s.group('Letreiro',370,355);logo.p.rotation=-5;
  const a=lettering(s,'PONTO',0,-99,1.1,mint,1,logo);
  const link=s.oval('Fundo de DE',-248,76,73,57,ink,logo);link.p.rotation=-5;
  lettering(s,'DE',-248,75,.47,white,-5,logo);
  const b=lettering(s,'FUGA',70,79,1.12,red,-1,logo);
  const stroke=s.line('Sublinhado',[[-191,202],[14,179,124,-2],[298,187]],15,ink,logo);
  const shine=s.line('Eco',[[-142,226],[14,214,94,-2],[151,215]],6,ink,logo);
  s.trace(stroke,0,22);s.trace(shine,9,23);
  s.t(a,'y',[[0,-104],[6,-117],[12,-90],[20,-99],[71,-99],[79,-119],[93,-98]]);
  s.t(b,'y',[[0,80],[12,80],[17,94],[25,73],[31,79],[76,79],[83,88]]);
  s.spin(logo,[[0,-6],[12,-3],[29,-6],[67,-4],[87,-7],[95,-6]]);
  const girl=lia(s,1044,809,1.18,[[0,'riso',5,11,-17,-8],[26,'riso',-4,18,-7,-11],[45,'feliz',6,18,-13],[55,'riso',7,10,6],[79,'ops',-3,19,-18,-12],[94,'riso',-7,12,18]],[17],true);
  s.t(girl.root,'y',[[0,827],[13,802],[23,814],[46,823],[53,783],[69,812],[81,816],[95,844]]);
  const dot=pingo(s,741,132,.97,[[0,'alegre',32,4],[38,'assobio',41,6],[52,'alegre',33,9],[79,'alegre',6,3]],[22]);
  s.move(dot.root,[[0,753,178],[18,711,104],[35,752,164],[55,726,98],[72,747,147],[83,757,116],[95,661,294]]);
  s.spin(dot.root,[[0,-13],[18,9],[43,-12],[70,12],[95,-9]]);
  s.scale(dot.root,[[0,.99],[20,.94,.99],[48,1.03,.91],[72,.99],[84,1.06,.9],[95,.85,1.2]]);
  s.marks(753,115,6,.39,53,red);s.marks(804,120,58,.42,54,ink);
  s.cam([[0,640,360,1],[72,640,360,1.03],[87,640,360,1.01],[95,651,352,1.12,-2]]);
  s.note(10,'Tra\u00e7o e rebote');s.note(45,'Riso de olhos fechados');return s.sh;
}

function gibi(){
  const s=new Plano('02. Meu primeiro gibi',6,white,'iris',8);
  const stage=s.oval('Mancha de luz',308,615,471,427,'#dcf6ff');stage.p.rotation=-11;
  const book=page(s,false,932,454,.595,6);
  s.move(book.paper,[[0,1520,545],[22,1520,545],[39,899,416],[48,944,448],[68,932,437],[131,932,416]]);
  s.spin(book.paper,[[0,24],[42,2],[51,9],[83,5],[143,8]]);
  s.spark(334,225,1.14,yellow,book.paper);s.spark(-298,240,1.35,mint,book.paper,2);
  const a=lia(s,307,992,1.48,[[0,'sorri',-3,2,15],[13,'riso',7,0,-15],[21,'fala',6,7,-11],[30,'ops',2,19,8],[44,'riso',-4,16,4],[66,'feliz',-9,12,0],[81,'sorri',3,18,20],[94,'fala',8,15,10],[106,'ops',8,6,11,11],[118,'fala',4,9,4],[134,'sorri',3,16,12,9]],[88]);
  s.t(a.root,'y',[[0,1603],[12,924],[19,1002],[30,981],[58,962],[76,976],[94,1000],[143,976]]);
  speech(s,'Meu primeiro gibi!',833,123,565,8,74,-1,48);
  speech(s,'Falta s\u00f3 um detalhe...',838,123,623,80,141,-1,46,cream);
  s.marks(1148,334,41,.69,49);s.marks(745,376,99,.55,-53,ink);
  s.note(39,'Entrada com ultrapassagem');s.note(95,'Olhe para a margem vazia');
  s.cam([[0,640,360,1],[55,640,360,1],[126,649,368,1.04],[143,774,406,1.31,-2]]);
  return s.sh;
}

function desenho(){
  const s=new Plano('04. A gota de tinta',6,'#acc8ff');
  desk(s);const {paper}=page(s,false,640,360,1,-2);
  lettering(s,'FIM',-16,250,.82,ink,0,paper,19);
  const dot=pingo(s,153,282,.29,[[0,'neutro'],[87,'olha',8,-7],[108,'assobio',35,-9],[120,'alegre',16,8]], [99],paper);
  const pencil=s.part('L\u00e1pis',-161,440,.99,paper).root;
  s.move(pencil,[[0,-122,684],[16,-121,253],[22,-104,280],[29,-16,259],[33,45,282],[43,162,165],[57,151,207],[66,151,280],[78,151,280],[88,254,136],[115,338,162],[127,437,50],[143,590,-52]]);
  s.spin(pencil,[[0,-13],[16,-42],[32,-26],[57,-39],[67,-27],[83,-29],[88,-46],[113,-23],[124,-49]]);
  s.show(dot.root,65);s.scale(dot.root,[[65,.03],[71,.38,.19],[76,.31,.28],[85,.255],[109,.29],[116,.36,.21],[122,.24,.32],[139,.4,.43]]);
  s.move(dot.root,[[65,151,282],[115,151,282],[122,147,243],[142,104,97]]);
  s.ring(151,282,61,66,red,paper);s.marks(154,246,87,.21,-11,red,paper);
  sound(s,'Plic!',605,460,67,-11,52,red,17);
  s.cam([[0,640,360,1],[16,640,360,1.03],[45,691,521,1.67,1],[78,723,549,1.85,0],[89,785,595,2.85,-2],[113,793,605,2.92,-2],[143,761,478,2.28,-4]]);
  s.note(66,'Tinta toca o papel');s.note(87,'Pingo abre os olhos');return s.sh;
}

function poses(){
  const s=new Plano('05. Oi? (estudo de poses)',5,white);
  s.shade(509,651,189);const shadow=s.shade(923,643,85);
  s.t(shadow,'scaleX',[[0,.8],[42,.5],[76,1.15],[101,.4],[119,.7]]);
  // The editor performance is kept here, including the original 161 keys.
  const a=s.part('Lia',500,648,1,undefined,true);
  s.part('Pingo',948,314,1,undefined,true);
  const blink=s.group('P\u00e1lpebras',0,0,1,a.get('Cabe\u00e7a'));
  s.line('Sorriso E',[[418,275],[464,265,33,-1],[524,274]],11,ink,blink);
  s.line('Sorriso D',[[551,266],[590,259,23,-1],[631,266]],10,ink,blink);
  s.t(blink,'opacity',[[0,0],[19,1],[20,0],[80,1],[81,0]],'hold');
  speech(s,'Oi?',154,202,210,6,33,1,62);
  speech(s,'Oi!',1079,94,193,26,64,-1,60,cream);
  s.part('D\u00favida',163,313,.59).all.forEach(o=>{o.p.stroke=red;s.pop(o,56,86)});
  const pt=s.oval('Ponto',164,392,14,14,red);s.pop(pt,56,86);
  s.marks(920,217,92,.52,35,ink);
  s.note(19,'Piscada de dois quadros');s.note(55,'Troca seca de boca');s.note(93,'Esticar antes do salto');return s.sh;
}

function eco(){
  const s=new Plano('06. Quase iguais',5,'#fff9ee');
  s.path('Corte diagonal',[[-100,-90],[735,-90],[504,810],[-100,810]],'#e2faff',0);
  const a=lia(s,247,1288,2.22,[[0,'ops',0,15,45],[24,'sorri',4,16,36],[45,'brava',5,18,32],[62,'seca',-4,17,45],[81,'riso',-4,18,33],[98,'feliz',7,16,17],[111,'sorri',4,12,19]],[36,73]);
  s.t(a.root,'y',[[0,1288],[22,1280],[48,1301],[64,1282],[88,1301],[102,1252],[119,1298]]);
  const dot=pingo(s,955,370,2.94,[[0,'olha'],[13,'assobio'],[31,'alegre',5,0],[53,'triste',0,0],[69,'olha',5,4],[91,'alegre',12,0],[108,'dorme',10,0]],[42,78]);
  s.t(dot.root,'y',[[0,341],[23,374],[43,329],[56,396],[72,382],[97,301],[119,375]]);
  s.spin(dot.root,[[0,-10],[26,10],[53,-4],[77,8],[92,-12],[119,10]]);
  s.path('Contracampo',[[735,-90],[504,810],[694,810],[706,-90]],'#fff9ee',0);
  s.line('Divis\u00e3o',[[735,-90],[504,810]],13);
  s.marks(1008,182,14,.71,13,ink);s.marks(330,246,48,.78,-14,red);
  sound(s,'HA!',895,626,92,-8,83,yellow);
  s.note(13,'Imita\u00e7\u00e3o, doze quadros depois');return s.sh;
}

function regra(){
  const s=new Plano('07. A regra',6,white);
  s.shade(340,677,212);s.shade(930,666,130);
  const a=lia(s,339,672,1.03,[[0,'sorri',-5,11,7],[17,'fala',-1,5,1],[28,'ops',3,6,-8],[41,'brava',6,18,19],[60,'seca',5,19,13],[73,'fala',-7,16,4],[82,'brava',4,17,10,8],[107,'seca',0,16,39,13],[129,'sorri',-6,9,42,9]],[36,68,116]);
  s.spin(a.root,[[0,0],[35,-2],[41,7],[53,2],[81,6],[108,0]]);
  const plaque=s.group('Cartaz',915,454);plaque.p.rotation=-3;
  s.rect('Haste',0,115,30,206,yellow,plaque,7,5);
  s.path('Placa',[[-229,-76],[231,-65],[229,66],[-220,74]],cream,9,plaque);
  s.text('PARADO!',0,25,79,red,plaque);
  s.move(plaque,[[0,916,895],[59,916,895],[74,917,460],[80,915,480],[88,915,461]]);
  s.spin(plaque,[[59,18],[71,-3],[77,7],[91,-4],[143,-1]]);
  const dot=pingo(s,939,340,.9,[[0,'alegre'],[35,'assobio'],[71,'olha',8,10],[89,'triste',4,-3],[125,'olha',19,0]],[50,106]);
  bounce(s,dot,[[0,907,305],[18,942,391],[36,944,315],[59,919,432],[73,935,195],[93,915,318],[104,914,314],[121,915,319],[143,915,319]],[93]);
  speech(s,'Ponto final...',866,124,439,7,57,-1,53,ice);
  speech(s,'...fica',682,112,214,56,93,-1,52);s.marks(1114,465,76,.59,68,red);
  s.cam([[0,640,360,1],[41,654,351,1.05],[65,640,360,1],[88,640,360,1],[143,759,371,1.29,2]]);
  s.note(73,'Entrada do cartaz');s.note(93,'Pouso na placa');return s.sh;
}

function fim(){
  const s=new Plano('08. Retic\u00eancias',5,cream,'slide');
  const ruled=s.group('Pauta');for(let j=0;j<10;j++)s.line('Linha',[[0,17+88*j],[1280,17+88*j]],3,'#f0e4ce',ruled);
  lettering(s,'FIM',402,323,1.86,ink,0);
  const dot=pingo(s,753,377,.67,[[0,'olha'],[18,'olha',36,0],[34,'alegre',44,-2],[59,'assobio',43,-8],[93,'alegre',35,1]],[11,76]);
  bounce(s,dot,[[0,755,375],[27,755,375,'linear','easeOut'],[40,837,209,'linear','easeIn'],[55,918,390,'linear','easeOut'],[66,997,238,'linear','easeIn'],[80,1072,388],[91,1074,377],[99,1092,391,'linear','easeOut'],[110,1243,212,'linear'],[119,1491,246]],[27,55,80,99]);
  s.spin(dot.root,[[0,0],[22,14],[31,-20],[56,8],[82,15],[97,0],[119,155]]);
  for(const [x,start] of [[756,30],[918,58],[1074,102]]){
    const spot=s.oval('Ponto de tinta',x,388,42,42,red,undefined,7);s.pop(spot,start,undefined,6);
  }
  const a=lia(s,198,984,.78,[[0,'seca',12,20,18],[51,'ops',7,16,4,-9],[71,'brava',6,14,13,-15],[105,'ops',12,21,35,-14]],[]);
  s.move(a.root,[[0,180,1266],[51,180,1266],[65,180,917],[75,180,942],[94,180,945],[114,324,918]]);
  s.cam([[0,602,354,1.25],[23,602,354,1.25],[59,640,360,1],[99,640,360,1],[119,705,347,1.14]]);
  s.marks(928,289,55,.46,17,red);s.note(30,'Primeira marca');s.note(58,'Segunda marca');s.note(102,'Terceira marca');
  return s.sh;
}

export function ato1(){
  return [abertura(),gibi(),chapter(1,'03. Um ponto','O PONTO',mint),desenho(),poses(),eco(),regra(),fim()];
}