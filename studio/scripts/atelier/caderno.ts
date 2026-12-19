// Printable lesson guide, rendered from the exported .vanim, not from the video.
import {chromium} from 'playwright';
import {mkdirSync,readFileSync} from 'node:fs';
import {parseProject} from '../../src/io/native';
import {guia} from '../../src/content/ponto/guia';
import {flatShots} from '../../src/engine/scene';
import {frameSVG} from '../../src/engine/render';
import {esc,timecode} from '../../src/core/util';

const {doc}=await parseProject(readFileSync('public/Ponto-de-fuga.vanim'));
const p=doc.project,shots=flatShots(p);
const pages:string[]=[];
const art=(index:number,f:number)=>'data:image/svg+xml;base64,'+Buffer.from(frameSVG(p,shots[index].start+f,{quality:'full',ids:false,transitions:false})).toString('base64');
function add(title:string,body:string){
  pages.push(`<section><header><b>Vetorano Animator</b><span>0.9.0-beta.3</span></header><h1>${title}</h1>${body}<footer><b>Ponto de fuga</b> Estudo de anima\u00e7\u00e3o vetorial <span>${String(pages.length+1).padStart(2,'0')}</span></footer></section>`);
}
add('Caderno de anima\u00e7\u00e3o',`
  <img class="poster" src="${art(0,32)}">
  <h2>Um ponto que se recusa a parar.</h2>
  <p>Lia quer terminar o primeiro gibi. Para Pingo, um ponto final \u00e9 s\u00f3 o come\u00e7o de uma linha.</p>
  <p><b>02:12</b> &nbsp; 1280 \u00d7 720 &nbsp; / &nbsp; 24 quadros por segundo &nbsp; / &nbsp; 25 planos</p>
  <h2>Como acompanhar</h2>
  <p>Abra <b>Vetorano-offline.html</b> no navegador. Em Projetos, toque na capa de Ponto de fuga para criar uma c\u00f3pia. Use <b>Estudar</b> e escolha um plano para abrir o quadro e selecionar a parte indicada aqui.</p>
  <p>Cada tempo indica o in\u00edcio do plano no filme. O n\u00famero ap\u00f3s Q \u00e9 local ao plano e come\u00e7a em 1, como no editor.</p>`);
add('Do desenho ao gesto',`
  <img class="poster" src="${art(4,8)}">
  <h2>1. Separe o que se move</h2>
  <p>Abra a matriz <b>Estudo.vanim</b> em docs/atelier. Em Camadas, siga Lia &gt; Cabe\u00e7a &gt; Olhos. O brilho de cada olho pertence ao grupo da pupila. Mexa na pupila e depois no grupo inteiro.</p>
  <h2>2. D\u00ea um piv\u00f4 a cada junta</h2>
  <p>Em Tronco &gt; Ombro D &gt; Cotovelo D &gt; M\u00e3o D, compare o mesmo giro de 15 graus no cotovelo e na m\u00e3o. Desfa\u00e7a entre as tentativas. Observe o arco do movimento.</p>
  <h2>3. Observe antes de animar</h2>
  <p>V\u00e1 do Q18 ao Q22 com as setas. A piscada \u00e9 curta. A pupila se move primeiro, depois a cabe\u00e7a. Procure a rea\u00e7\u00e3o de Pingo.</p>`);
const ranges=[[0,2],[2,5],[5,8],[8,11],[11,14],[14,17],[17,20],[20,23],[23,25]];
for(const [from,to] of ranges){
  const rows=shots.slice(from,to).map(({shot,idx,start})=>{
    const [q,part,tip]=guia[idx];
    return `<article><h3>${esc(shot.name)}<span>${timecode(start,24).slice(0,-3)}</span></h3>
      <div class="row"><img src="${art(idx,q-1)}"><div><b>Q${q} &nbsp; ${esc(part)}</b><p>${esc(tip)}</p></div></div></article>`;
  });
  if(from===0)rows.push(`<h2>Exerc\u00edcio: um t\u00edtulo que reage</h2><p>Importe <b>Letreiro.vanim</b>. Combine as letras de FIM. Anime cada grupo de 10% a 112% e volte a 100%. Atrase a entrada da letra seguinte em quatro quadros. Reproduza sem \u00e1udio e ajuste o ritmo.</p>`);
  if(from===23)rows.push(`<h2>Agora mude o final</h2><p>Abra <b>Tracos.vanim</b> para estudar o sinal de interroga\u00e7\u00e3o feito com o pincel. Na sua c\u00f3pia do filme, esconda o gancho e crie uma exclama\u00e7\u00e3o. Exporte o projeto .vanim antes de sair. A capa inicial continua intacta.</p>`);
  add(shots[from].scene.name,rows.join(''));
}
const style=`
 @page{size:620px 1000px;margin:0}*{box-sizing:border-box}body{font:18px/1.36 Arial,sans-serif;color:#19182e;margin:0}
 section{position:relative;width:620px;height:1000px;break-after:page;padding:34px 36px;background:white}
 section:last-child{break-after:auto}header,footer,h3{display:flex;align-items:center;gap:16px}
 header,footer{font-size:16px}header b{font-size:22px;letter-spacing:-1px}span{margin-left:auto;color:#6652bc;font-variant-numeric:tabular-nums}
 header{border-bottom:2px solid #19182e;padding:0 0 12px}footer{position:absolute;bottom:28px;left:36px;right:36px;border-top:1px solid #d7d4eb;padding-top:12px;color:#60617c}
 footer span{font-weight:bold}h1{font-size:38px;letter-spacing:-1.2px;line-height:1.1;margin:22px 0}h2{font-size:22px;line-height:1.25;margin:22px 0 6px}p{margin:5px 0 11px}
 .poster{width:100%;height:auto;display:block;border:1px solid #ddd9d1}article{min-height:247px;border-top:1px solid #ddd9eb;padding:16px 0 10px}h3{font-size:21px;margin:0 0 12px}
 .row{display:grid;grid-template-columns:254px 1fr;gap:18px;align-items:start}.row img{width:254px;border:1px solid #d7d4eb}.row p{font-size:17.5px;line-height:1.28;margin-top:7px}.row b{color:#583dcc;font-size:16.5px}
`;
const b=await chromium.launch({executablePath:process.env.CHROME});
try{
  const page=await b.newPage({offline:true,viewport:{width:620,height:1000}});
  await page.setContent(`<!doctype html><html lang="pt"><title>Ponto de fuga | Vetorano Animator</title><style>${style}</style><body>${pages.join('')}</body></html>`);
  await page.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()));await document.fonts.ready});
  const gaps=await page.locator('footer').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().top-el.previousElementSibling!.getBoundingClientRect().bottom));
  if(Math.min(...gaps)<0)throw Error('Sobreposicao: '+JSON.stringify(gaps));
  console.log('Paginas',pages.length,'folgas',gaps);
  mkdirSync('.work',{recursive:true});
  await page.locator('section').nth(0).screenshot({path:'.work/capa.png'});
  await page.locator('section').nth(3).screenshot({path:'.work/guia.png'});
  await page.pdf({path:'docs/Caderno-Ponto-de-fuga.pdf',preferCSSPageSize:true,printBackground:true});
}finally{await b.close()}