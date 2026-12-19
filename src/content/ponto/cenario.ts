import type {Obj} from '../../core/types';
import { Plano, blue, cream, ice, ink, lilac, mint, pink, red, shade, white, yellow } from './plano';

export function lettering(s:Plano,str:string,x:number,y:number,z:number,c:string,angle=0,parent?:Obj,start?:number){
  const g=s.group(str,x,y,z,parent);g.p.rotation=angle;
  const widths=Array.from(str,l=>l==='I'?56:l==='M'?128:110);
  let offset=-widths.reduce((a,b)=>a+b,0)/2;
  [...str].forEach((l,i)=>{
    const cx=offset+(l==='I'?50:55),cy=[0,-4,2,-3,1][i%5];
    const cell=s.group(l+' '+(i+1),cx,cy,1,g);
    cell.p.rotation=[-4,3,-2,3,-3][i%5];
    const shadow=s.part(l,3,9,1,cell);
    shadow.all.slice(1).forEach(o=>{o.p.fill=ink;o.p.strokeWidth=9});
    const letter=s.part(l,0,0,1,cell);
    letter.all[1].p.fill=c;
    if(start!==undefined)s.pop(cell,start+4*i,undefined,9);
    offset+=widths[i];
  });
  return g;
}

export function speech(s:Plano,text:string,x:number,y:number,w:number,f:number,until?:number,tail=-1,size=46,fill=white){
  const lines=text.split('\n').length,h=size*(lines===1?1.24:1.85),a=w/2;
  const g=s.group('Fala: '+text.replace('\n',' '),x,y);
  for (const shade of [true,false]){
    const o=s.path(shade?'Sombra':'Bal\u00e3o',[
      [0,-h,a*.63,-1],[a,0,0,h*.64],[0,h,-a*.35,0],[-a*.37,h*.96],[-a*.77,h+47],[-a*.59,h*.79],[-a,0,0,-h*.5],
    ],shade?ink:fill,6,g);
    if(tail>0){o.p.scaleX=-1;o.p.x*=-1}
    if(shade){o.p.x+=5;o.p.y+=7}
  }
  s.text(text,0,(lines===1?.35:-.22)*size,size,ink,g);
  s.pop(g,f,until,9);
  s.spin(g,[[f,-7*tail],[f+7,3*tail],[f+16,1.5*tail],[until?until-5:s.end,-1.5*tail]]);
  return g;
}

export function sound(s:Plano,str:string,x:number,y:number,f:number,angle=-9,size=80,color=ink,span=26){
  const group=s.group(str,x,y);
  const shadow=s.text(str,4,.33*size+7,size,ink,group);shadow.p.stroke=ink;shadow.p.strokeWidth=size*.16;
  const body=s.text(str,0,.33*size,size,color===ink?white:color,group);body.p.stroke=ink;body.p.strokeWidth=size*.13;
  s.pop(group,f,f+span,9);s.t(group,'y',[[f,y+34,'easeOut'],[f+8,y],[f+span,y-16]]);s.spin(group,[[f,angle-12],[f+7,angle+4],[f+span-3,angle]]);
  return group;
}

export function rays(s:Plano,x:number,y:number,r:number,count:number,color:string,par?:Obj){
  const g=s.group('Raios',x,y,1,par);
  for(let j=0;j<count;j++){
    const a=2*Math.PI*j/count,dx=Math.sin(a),dy=Math.cos(a),v=j%2?.78:1;
    s.line('Raio',[[r*dx,r*dy],[(r+r*.52*v)*dx,(r+r*.52*v)*dy]],Math.max(4,r*.089),color,g);
  }
  return g;
}

export function chapter(no:number,name:string,title:string,color:string){
  const s=new Plano(name,3,color,'wipe',6);
  const sun=s.oval('C\u00edrculo',640,337,320,320,white);s.pop(sun,0);
  const n=s.part(String(no),640,274,3.06).root;
  const burst=rays(s,640,272,250,16,ink);burst.p.scaleY=.91;s.spin(burst,[[0,3,'linear'],[71,34]]);
  s.scale(burst,[[0,.2],[14,1.03],[21,.87],[55,.92],[68,1.9]]);
  s.move(n,[[0,638,-300,'easeIn'],[12,640,320],[19,640,238],[28,640,262],[57,640,257],[66,640,225],[71,640,366]]);
  s.scale(n,[[0,2.2,3.7],[12,3.65,2.02],[19,2.55,3.5],[25,3],[54,3.1],[66,3.45],[71,1.85]]);
  s.spin(n,[[0,-40],[13,10],[22,-8],[54,4],[68,-4]]);
  const band=s.group('Cartela',640,541);band.p.rotation=-4;
  const w=title.length*24+76;
  s.path('Pincelada',[[-w,-52],[w+12,-55],[w-17,-9],[w,47],[-w,53],[-w+16,0]],ink,7,band);
  s.text(title,0,22,65,white,band);s.pop(band,15,71);
  s.note(12,'Impacto: achatar o n\u00famero');s.note(19,'Esticar no retorno');return s.sh;
}

export function desk(s:Plano){
  const g=s.group('Mesa de trabalho');
  const bg=s.rect('Ret\u00edcula',640,360,2350,1490,'#8ca7e6',g);bg.p.fill2='#acc8ff';bg.d.paint={k:'pattern',pat:'dots',scale:24};
  for(const [x,y,rot] of [[119,516,-8],[1240,416,8]]){
    const o=s.rect('Papel de rascunho',x,y,292,840,cream,g,6);o.p.rotation=rot;
  }
  const spiral=s.part('Espiral',87,443,.5,g).root;spiral.p.stroke=blue;
  const eraser=s.group('Borracha',1199,180,.89,g);eraser.p.rotation=28;
  s.rect('Sombra',8,12,106,178,ink,eraser,0,15);
  s.rect('Goma',0,0,106,178,pink,eraser,7,15);
  s.rect('Cinta',0,-14,110,81,white,eraser,7,6);
  s.rect('Marca',0,-14,70,32,blue,eraser,0,3);
  const pencil=s.part('L\u00e1pis',20,276,.87,g).root;pencil.p.rotation=-69;
  const tape=s.oval('Fita',1242,661,108,108,yellow,g,8);tape.p.opacity=.94;
  s.oval('Miolo',1242,661,65,65,cream,g,8);
  return g;
}

export function clouds(s:Plano,x:number,y:number,k:number,parent?:Obj,outlined=false){
  const o=s.path('Nuvem',[[0,0],[21,-35,21,-7],[44,-31],[103,-88,49,0],[165,-36],[192,-39,23,8],[218,0]],white,outlined?5:0,parent);
  Object.assign(o.p,{x,y,scaleX:k,scaleY:k});return o;
}

// Same drawing for the unfinished comic, the view inside the page and its final panel.
export function coast(s:Plano,color:boolean,x=0,y=0,k=1,parent?:Obj,animate=false){
  const g=s.group('Ilha do farol',x,y,k,parent),paint=(c:string)=>color?c:white;
  const sky=s.rect('C\u00e9u',640,360,1280,720,paint('#8be1f4'),g);
  if(color){sky.p.fill2='#fff0b9';sky.d.paint={k:'linear',angle:90}}
  const cloudsLayer=s.group('Vento',0,0,1,g);
  for(const [x,y,z] of [[207,138,.91],[550,209,.57],[1101,156,.86],[1027,314,.48]])clouds(s,x,y,z,cloudsLayer,!color);
  if(animate)s.t(cloudsLayer,'x',[[0,-67,'linear'],[s.end,64]]);
  const ridge=s.path('Cost\u00f5es',[[0,391],[121,315],[178,342],[355,298],[483,390],[583,363],[683,409],[836,337],[934,368],[1106,275],[1208,297],[1280,271],[1280,485],[0,485]],paint('#83add9'),color?0:5,g);
  s.path('Morro',[[0,411],[178,357,84,3],[427,384,138,35],[701,446],[880,398,109,-16],[1112,374,119,-28],[1280,336],[1280,484],[0,484]],paint('#5393b9'),color?0:5,g);
  const water=s.rect('Mar',640,585,1280,270,paint(mint),g);
  if(color){water.d.paint={k:'linear',angle:90};water.p.fill2='#42adca'}
  s.line('Horizonte',[[0,450],[1280,450]],6,ink,g);
  if(color)for(let i=0;i<8;i++){
    const w=s.rect('Reflexo do sol',800+Math.sin(i*4)*33,469+i*30,Math.max(56,266-i*30),9,cream,g,0,5);w.p.opacity=.78;
    if(animate)s.loop(w,'scaleX',28+i,[1,.51,1]);
  }
  // Lighthouse.
  const farol=s.group('Farol',315,390,1,g);
  s.path('Torre',[[-79,21],[-45,-206],[48,-206],[82,21]],white,8,farol);
  for(const [w,h] of [[51,-171],[65,-77]])s.path('Listra',[[-w,h],[w,h],[w+7,h+42],[-w-7,h+42]],paint(red),6,farol);
  s.rect('Sala',1,-233,84,70,paint(yellow),farol,7,6);
  s.path('Telhado',[[-65,-263],[0,-313],[64,-263]],ink,8,farol);
  s.rect('Varanda',1,-197,135,18,ink,farol,0,6);
  s.rect('Janela',0,-105,21,28,ink,farol,0,6);
  s.rect('Porta',-12,-1,37,59,ink,farol,0,13);
  if(color)for(const i of [1,-1]){
    const beam=s.path('Facho',[[i*48,-235],[i*238,-285],[i*238,-190]],'#fff6ba',0,farol);beam.p.opacity=.6;
    if(animate)s.loop(beam,'opacity',76,[.75,.21,.75]);
  }
  s.path('Ilha',[[54,483],[118,422],[205,401],[234,379],[345,389],[400,363],[478,385],[544,437],[610,478]],paint(shade),8,g);
  s.line('Rochas',[[172,457],[250,426],[343,434],[391,415]],6,color?'#247888':ink,g);
  const boat=s.group('Barquinho',912,541,1,g);
  s.path('Casco',[[-125,-45],[138,-45],[85,4],[-76,6]],paint(red),8,boat);
  s.line('Mastro',[[0,-50],[0,-240]],8,ink,boat);
  s.path('Bandeira',[[4,-238],[83,-225],[4,-207]],paint(red),6,boat);
  s.path('Vela grande',[[-13,-221],[-124,-66],[-13,-66]],white,7,boat);
  s.path('Vela pequena',[[14,-181],[108,-67],[14,-67]],paint(yellow),7,boat);
  for(const [xx,yy,sc] of [[221,547,.4],[543,620,.47],[77,662,.2],[1036,674,.41],[1165,495,.25],[766,564,.22]]){
    const wave=s.part('Onda',xx,yy,sc,g).root;wave.p.stroke=color?white:ink;wave.p.strokeWidth=21;
    if(animate)s.loop(wave,'x',59+Math.floor(sc*51),[xx-27,xx+27,xx-27]);
  }
  for(const [xx,yy,sc] of [[508,120,.23],[586,93,.16]]){
    const gull=s.part('Gaivota',xx,yy,sc,g).root;gull.p.rotation=-7;
    if(animate){s.loop(gull,'scaleY',22,[sc,-sc*.45,sc]);s.move(gull,[[0,xx-100,yy+24,'linear'],[s.end,xx+114,yy-25]])}
  }
  if(animate){s.loop(boat,'rotation',61,[-5,6,-5]);s.loop(boat,'y',52,[542,554,542]);s.t(boat,'x',[[0,970,'linear'],[s.end,817]])}
  return {g,boat,ridge,farol};
}

export function page(s:Plano,color=false,x=640,y=360,k=1,angle=-3,animate=false){
  const paper=s.group('P\u00e1gina',x,y,k);paper.p.rotation=angle;
  s.rect('Sombra',11,13,956,677,ink,paper,0,7);
  s.rect('Papel',0,0,956,677,white,paper,8,7);
  for(let i=0;i<10;i++){
    const y=i*62-279;
    s.oval('Furo',-436,y,12,12,ink,paper);s.rect('Espiral',-471,y,70,13,ice,paper,5,6);
  }
  const view=coast(s,color,-388,-290,.633,paper,animate);
  s.rect('Vinheta',17,-62,813,458,'',paper,9);
  if(color){
    const p=s.part('Pingo',800,178,1.26,view.g).root;
    const glow=rays(s,800,178,129,14,yellow,view.g);glow.p.scaleY=.94;
    if(animate){s.loop(p,'rotation',86,[-6,7,-6]);s.spin(glow,[[0,0,'linear'],[s.end,48]])}
  }
  const tape=s.rect('Fita adesiva',402,-291,231,45,color?yellow:lilac,paper,0);tape.p.rotation=30;tape.p.opacity=.85;
  s.line('Margem',[[ -389,289],[-235,289]],5,ink,paper);
  s.line('Margem',[[254,289],[411,289]],5,ink,paper);
  return {paper,view};
}

export function jar(s:Plano,x:number,y:number,k=1){
  const jar=s.part('Pote',x,y,k);
  jar.get('Vidro').p.opacity=.29;
  const outline=jar.get('Vidro');
  s.add('path','Contorno de vidro',{...outline.p,opacity:1,strokeWidth:7},jar.root,{paint:{k:'none'},path:structuredClone(outline.d.path)});
  jar.get('Borda').p.fill='#b4eaf2';return jar.root;
}