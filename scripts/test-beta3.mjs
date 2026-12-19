import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdirSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const url=pathToFileURL('Vetorano-offline.html').href;
const b=await chromium.launch({executablePath:process.env.CHROME});
const checks=[],errors=[];
const ok=msg=>{checks.push(msg);console.log('OK',msg)};
const capture=(p,id)=>p.screenshot({path:'validation/atelier/'+id+'.png'});
mkdirSync('validation/atelier',{recursive:true});
const setup=async (touch=true)=>{
  const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1366,height:800},hasTouch:touch,isMobile:touch,offline:true});
  p.on('pageerror',e=>{errors.push(String(e));console.error(e)});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  p.setDefaultTimeout(12000);
  return p;
};
const label=(p,s)=>p.getByLabel(s,{exact:true}).first();
const text=(p,s)=>p.getByText(s,{exact:true}).first();
const stage=p=>p.locator('.stageCanvas>svg').first();
const frame=p=>label(p,'Quadro atual');
const select=p=>label(p,'Plano');
const shotIndex=p=>select(p).evaluate(el=>el.selectedIndex);
const noOverflow=async p=>{
  const info=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.documentElement.scrollHeight,innerHeight]);
  assert(info[0]<=info[1]&&info[2]<=info[3],JSON.stringify(info));
};
const openStudy=async(p,i)=>{
  await label(p,'Estudar').tap();
  await label(p,'Plano para estudar').selectOption({index:i});
  await p.locator('.studyGuide img').evaluate(el=>el.decode());
};
const checkBlank=async p=>{
  await p.getByText('Novo projeto',{exact:true}).first().tap();
  await text(p,'Seguinte').tap();await text(p,'Criar projeto').tap();
  await stage(p).waitFor();await p.waitForTimeout(130);
};
async function penTest(p){
  await checkBlank(p);
  const area=await stage(p).boundingBox();
  const context=await p.context().newCDPSession(p);
  const touch=(type,pts=[])=>context.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x:x+area.x,y:y+area.y,id}))});
  const tap=async(x,y)=>{await touch('touchStart',[[x,y]]);await touch('touchEnd')};
  const nodes=()=>p.locator('[data-preview=pen] circle').count();
  const lens=p.locator('[data-touch-lens]');
  await p.locator('[data-tool-group="2"] .ib').tap();
  await tap(63,216);await tap(121,204);await touch('touchStart',[[135,198]]);
  await lens.waitFor();assert.equal(await nodes(),4);
  const magnified=await lens.locator('circle').first().boundingBox();
  const gap=Math.abs(magnified.y+magnified.height/2-area.y-198);
  assert.ok(gap>80,String(gap));
  await capture(p,'lupa-em-uso');await touch('touchEnd');
  await lens.waitFor({state:'detached'});ok('Toque CDP: lupa fora do dedo e terceiro no a 15 px sem fechar a caneta.');
  const matrix=()=>p.locator('.stageCanvas>svg>g').first().getAttribute('transform');
  const before=await matrix();
  await touch('touchStart',[[128,266],[213,313]]);
  for(let j=1;j<8;j++)await touch('touchMove',[[128-j*8,266-j],[213+j*8,313+j]]);
  await touch('touchEnd');await p.waitForTimeout(130);
  assert.notEqual(await matrix(),before);assert.equal(await nodes(),4);assert.equal(await lens.count(),0);
  await tap(203,233);assert.equal(await nodes(),5);
  await text(p,'Fechar caminho').tap();await p.locator('[data-preview=pen]').waitFor({state:'detached'});
  const path=await stage(p).locator('g[data-id] path').first().getAttribute('d');
  assert.ok(path.endsWith('Z'),path);assert.equal((path.match(/L/g)||[]).length,4,path);
  await label(p,'Desfazer (Ctrl+Z)').tap();assert.equal(await stage(p).locator('g[data-id]').count(),0);
  ok('Pinca nao cria no fantasma. Fechar conserva quatro nos; um desfazer limpa o traco.');
  await p.locator('[data-tool-group="2"] .ib').tap();await tap(88,215);await tap(255,275);
  await text(p,'Cancelar').tap();assert.equal(await stage(p).locator('g[data-id]').count(),0);
  await tap(89,207);await tap(137,218);await tap(217,262);await text(p,'Concluir').tap();
  const open=await stage(p).locator('g[data-id] path').first().getAttribute('d');
  assert(!open.endsWith('Z'));assert.equal((open.match(/L/g)||[]).length,2);
  ok('Cancelar e concluir nao desenham segmentos ate os botoes.');
  await p.close();
}

async function studyTest(p){
  await text(p,'Ponto de fuga').tap();await frame(p).waitFor();await p.waitForTimeout(300);
  assert.match(await p.title(),/beta\.3/);await noOverflow(p);
  await label(p,'Reproduzir (Espa\u00e7o)').tap();
  await p.waitForFunction(()=>document.querySelector('select[aria-label=Plano]')?.selectedIndex===1);
  await p.waitForTimeout(950);
  assert.equal(await stage(p).locator('svg[viewBox]').count(),1);
  await capture(p,'curta-reproducao');
  await select(p).selectOption({index:3});await p.waitForTimeout(500);
  assert.equal(await shotIndex(p),3);assert.equal(await frame(p).inputValue(),'1');
  assert.equal(await label(p,'Pausar (Espa\u00e7o)').count(),0);
  ok('Reproduzir passa ao segundo plano com camera. Escolher outro plano pausa e zera o cursor.');
  await openStudy(p,4);await capture(p,'curta-estudar');
  await text(p,'Abrir quadro 37').tap();await p.waitForTimeout(200);
  assert.equal(await frame(p).inputValue(),'37');assert.equal(await p.locator('.partBar b').first().innerText(),'Bocas');
  await p.locator('.partBar').getByText(/^Editar /).tap();await text(p,'Girar').tap();
  const rot=label(p,'rotation');assert.equal(await rot.inputValue(),'0');
  await rot.fill('-18');await rot.press('Enter');await p.waitForTimeout(150);
  assert.equal(await rot.inputValue(),'-18');await capture(p,'curta-edicao');
  await label(p,'Guardar (Ctrl+S)').tap();await p.waitForTimeout(800);
  await label(p,'Gestor de projetos').tap();await label(p,'Abrir Ponto de fuga').waitFor();
  await p.reload();await label(p,'Abrir Ponto de fuga').tap();
  await openStudy(p,4);await text(p,'Abrir quadro 37').tap();
  await p.locator('.partBar').getByText(/^Editar /).tap();await text(p,'Girar').tap();
  assert.equal(await rot.inputValue(),'-18');
  ok('Bocas Q37: rotacao -18 salva em IndexedDB e reaberta depois de recarregar offline.');
  await label(p,'Gestor de projetos').tap();await text(p,'Modelos').tap();
  const tp=text(p,'Ponto de fuga').locator('../..');
  await tp.getByText('Criar projeto edit\u00e1vel').tap();await frame(p).waitFor();
  await openStudy(p,4);await text(p,'Abrir quadro 37').tap();
  await p.locator('.partBar').getByText(/^Editar /).tap();await text(p,'Girar').tap();
  assert.equal(await rot.inputValue(),'0');
  await label(p,'Gestor de projetos').tap();
  await p.waitForFunction(()=>document.querySelectorAll('button[aria-label="Abrir Ponto de fuga"]').length===2);
  ok('A nova copia em Modelos tem rotacao original zero e nao sobrescreve a anterior.');
  await p.setViewportSize({width:320,height:640});await noOverflow(p);
  await p.locator('.cover').first().tap();await frame(p).waitFor();await openStudy(p,10);await noOverflow(p);
  await text(p,'Abrir quadro 70').tap();await noOverflow(p);
  assert((await label(p,'Esp.').boundingBox()).width>=48);
  assert((await label(p,'Opac.').boundingBox()).width>=48);
  await capture(p,'320x640');
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(200);await noOverflow(p);await capture(p,'844x390');
  ok('Sem rolagem da raiz em 390x844, 320x640 e 844x390.');
  await p.close();
}

async function mouseTest(p){
  if(process.env.ORIGINAL){
    await p.goto(pathToFileURL(process.env.ORIGINAL).href);
    await text(p,'Patinhas').click();await frame(p).waitFor();await p.waitForTimeout(180);
    await p.keyboard.press('Control+s');await p.waitForTimeout(350);
    await p.goto(url);await label(p,'Abrir Patinhas').click();await frame(p).waitFor();
    assert.ok(await stage(p).locator('g[data-id]').count()>1);
    await label(p,'Gestor de projetos').click();ok('Projeto Patinhas salvo pelo HTML beta.2 e reaberto pelo HTML beta.3 na mesma origem file: do Chromium.');
  }else await p.goto(url);
  await text(p,'Importar').click();
  const pick=p.waitForEvent('filechooser');await text(p,'Escolher ficheiro\u2026').click();
  await (await pick).setFiles('public/Ponto-de-fuga.vanim');
  await text(p,'Abrir como novo projeto').click();await frame(p).waitFor();
  assert.equal(await select(p).locator('option').count(),25);
  await text(p,'Estudar').click();const study=label(p,'Plano para estudar');
  for(let i=0;i<25;i++){
    await study.selectOption({index:i});
    const w=await p.locator('.studyGuide img').evaluate(async img=>{await img.decode();return img.naturalWidth});
    assert.equal(w,1280);
  }
  await capture(p,'guia-mouse');await text(p,'Ver tudo').click();await p.waitForTimeout(560);
  assert.equal(await shotIndex(p),0);await label(p,'Pausar (Espa\u00e7o)').click();
  ok('Mouse: importacao do arquivo entregue, 25 estudos decodificados e Ver tudo volta a abertura.');
  await p.close();
}
try{
  const a=await setup();await a.goto(url);await penTest(a);
  const c=await setup();await c.goto(url);await studyTest(c);
  await mouseTest(await setup(false));
  assert.deepEqual(errors,[]);ok('Nenhuma excecao de pagina nem requisicao HTTP no HTML local.');
}catch(err){
  const p=b.contexts().flatMap(ctx=>ctx.pages()).at(-1);if(p)await capture(p,'falha-beta3');throw err;
}finally{
  writeFileSync('validation/beta3.json',JSON.stringify({browser:b.version(),device:'Chromium headless; Playwright mouse and touch CDP emulation; no physical device',checks,errors},null,2));
  await b.close();
}