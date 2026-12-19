// Testes da entrega 0.9.0-beta.2 (Chromium headless; toque emulado por CDP e mouse). Execute após python3 build_offline.py.
import {createRequire} from 'node:module';import assert from 'node:assert/strict';import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const report=[];const ok=m=>{report.push(m);console.log('OK:',m)};
mkdirSync('validation',{recursive:true});
try{
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true});const page=await ctx.newPage();
const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});page.setDefaultTimeout(5000);
const cdp=await ctx.newCDPSession(page);const touch=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
const center=async l=>{await l.scrollIntoViewIfNeeded();await page.waitForTimeout(60);const b=await l.boundingBox();return [b.x+b.width/2,b.y+b.height/2]};
const dbl=async l=>{const [x,y]=await center(l);for(let i=0;i<2;i++){await touch('touchStart',[[x,y]]);await touch('touchEnd',[]);await page.waitForTimeout(70)}await page.waitForTimeout(100)};
const longPress=async(l,ms=650)=>{const [x,y]=await center(l);await touch('touchStart',[[x,y]]);await page.waitForTimeout(ms);await touch('touchEnd',[]);await page.waitForTimeout(120)};
const overlap=()=>page.evaluate(()=>{const svg=document.querySelector('svg[role=img]'),wrap=svg.parentElement,w=wrap.getBoundingClientRect(),s=svg.getBoundingClientRect();const bad=[];
  for(const el of document.querySelectorAll('.bar,.modes,.compactVA,.panelTabs,.timelineDock,.mobilePanel,.vtools,.turnBar,.toolFly,.pop')){const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;
    for(let i=1;i<6;i++)for(let j=1;j<4;j++){const x=r.left+r.width*i/6,y=r.top+r.height*j/4;if(x<0||y<0||x>=innerWidth||y>=innerHeight)continue;const h=document.elementFromPoint(x,y);if(h&&wrap.contains(h)&&!el.contains(h))bad.push(el.className+'@'+(x|0)+','+(y|0));}}
  return {same:Math.abs(w.width-s.width)<1&&Math.abs(w.height-s.height)<1&&Math.abs(w.left-s.left)<1&&Math.abs(w.top-s.top)<1,bad,scale:visualViewport.scale}});
await page.goto(new URL('../Vetorano-offline.html',import.meta.url).href);await page.waitForSelector('.manager');
await page.getByText('Modelos',{exact:true}).tap();await page.getByText('Criar projeto editável',{exact:true}).nth(2).tap();await page.waitForSelector('g[data-id]');await page.waitForTimeout(300);
const frame=n=>page.locator('.strip button').filter({hasText:new RegExp('^'+n+'[◆·]$')}).first(),cur=()=>page.getAttribute('.strip button[aria-current=true]','aria-label');
// 1. navegação simples sem popup
await frame(7).tap();await page.waitForTimeout(500);assert.match(await cur(),/^Quadro 7 · Chave/);assert.equal(await page.locator('.pop').count(),0);
await frame(1).tap();await page.waitForTimeout(500);assert.match(await cur(),/^Quadro 1/);assert.equal(await page.locator('.pop').count(),0);
await frame(1).tap();await page.waitForTimeout(500);assert.equal(await page.locator('.pop').count(),0,'toque isolado no quadro atual não abre menu');
ok('toque único em quadro com chave só navega (inclusive voltar ao quadro 1)');
// 2. toque duplo, pressão longa, botão ◆ e botão direito abrem ações
await dbl(frame(7));await page.waitForSelector('.pop');assert.match(await page.locator('.pop').innerText(),/Editar chave · Q7/);await page.keyboard.press('Escape');await page.waitForTimeout(100);assert.equal(await page.locator('.pop').count(),0);
await longPress(frame(13));await page.waitForSelector('.pop');assert.match(await page.locator('.pop').innerText(),/Q13/);assert.match(await cur(),/^Quadro 13/);await page.keyboard.press('Escape');await page.waitForTimeout(80);
const keyBtn=page.locator('.keyBtn').first();assert.match(await keyBtn.getAttribute('aria-label'),/^Chaves do quadro 13/);await keyBtn.tap();await page.waitForSelector('.pop');assert.match(await page.locator('.pop').innerText(),/Apagar chave · Q13/);await page.keyboard.press('Escape');await page.waitForTimeout(80);
ok('toque duplo, pressão longa e botão ◆ abrem editar/apagar separados da navegação');
// 3. editor de chaves: valor, quadro e interpolação; apagar
await dbl(frame(13));await page.getByText(/^Editar chave · Q13/).tap();const dlg=page.getByRole('dialog',{name:'Editar chave'});await dlg.waitFor();
const nRows=await dlg.locator('.keyRow').count();assert.ok(nRows>=1);await dlg.locator('input[name=frame]').fill('15');await dlg.locator('input[name=v0]').fill('12,5');await dlg.getByText('Aplicar').tap();await page.waitForTimeout(150);
assert.match(await cur(),/^Quadro 15 · Chave/);assert.doesNotMatch(await frame(13).innerText(),/◆/);await page.locator('[aria-label^="Desfazer"]').first().tap();await page.waitForTimeout(150);assert.match(await frame(13).innerText(),/◆/);
ok(`editor de chaves: ${nRows} chaves movidas para Q15 com valor decimal e desfeitas`);
// 4. quadro interpolado e repetição de ciclo tornam-se editáveis
await page.keyboard.press('Home');await page.waitForTimeout(250);
await dbl(frame(4));await page.getByText(/^Criar chave neste quadro e editar/).tap();await dlg.waitFor();assert.ok(await dlg.locator('.keyRow').count()>0);await dlg.getByText('Cancelar').tap();assert.match(await frame(4).innerText(),/◆/);
await page.locator('[aria-label^="Desfazer"]').first().tap();await page.waitForTimeout(100);assert.doesNotMatch(await frame(4).innerText(),/◆/);
await page.getByLabel('Quadro atual').first().fill('60');await page.keyboard.press('Enter');await page.waitForTimeout(250);const f60=frame(60);await dbl(f60);await page.waitForSelector('.pop');
const menuText=await page.locator('.pop').innerText();assert.match(menuText,/Ir à chave de origem do ciclo/);await page.getByText(/^Criar chave neste quadro e editar/).tap();await dlg.waitFor();await dlg.getByText('Aplicar').tap();assert.match(await frame(60).innerText(),/◆/);
ok('quadro interpolado e repetição de ciclo convertidos em chaves editáveis (com desfazer)');
await page.screenshot({path:'validation/beta2-timeline.png'});
// 5. pivô com o joystick na ferramenta Pivô (sem mover o desenho no quadro atual)
const svg=page.locator('svg[role=img]').first();const sb=await svg.boundingBox();await page.touchscreen.tap(sb.x+sb.width/2,sb.y+sb.height/2);await page.waitForSelector('.partChoice');
await page.locator('.partChoice:enabled').filter({hasText:'Braço L (forma)'}).first().tap();await page.waitForTimeout(150);
const selId=await page.evaluate(()=>{const g=[...document.querySelectorAll('g[data-id]')];return null});void selId;
await page.locator('.modeb').nth(1).tap();await page.waitForTimeout(150);
const rigTool=page.locator('[data-tool-group="6"] .ib');await longPress(rigTool);await page.locator('.toolFly [aria-label^="Pivô"]').tap();await page.waitForSelector('.pivotHint');
const vals=()=>page.evaluate(()=>[...document.querySelectorAll('.precision input')].map(i=>+i.value));const before=await vals();
const boxOf=()=>page.evaluate(()=>{const els=[...document.querySelectorAll('svg[role=img] g[data-id]')];const r=els.map(e=>e.getBoundingClientRect()).filter(r=>r.width).reduce((a,r)=>[Math.min(a[0],r.left),Math.min(a[1],r.top),Math.max(a[2],r.right),Math.max(a[3],r.bottom)],[1e9,1e9,-1e9,-1e9]);return r.map(v=>Math.round(v))});
const vis0=await boxOf();const pad=page.locator('.pad');const [px,py]=await center(pad);
for(const [tp,d] of [['touchStart',0],['touchMove',15],['touchMove',30],['touchEnd',30]])await touch(tp,tp==='touchEnd'?[]:[[px+d,py+d/3]]);await page.waitForTimeout(250);
const after=await vals();assert.ok(Math.abs(after[0]-before[0])>1,'pivô X mudou');const vis1=await boxOf();assert.ok(vis0.every((v,i)=>Math.abs(v-vis1[i])<=2),'desenho não se moveu: '+vis0+' / '+vis1);
ok(`joystick na ferramenta Pivô: pivô ${before} → ${after}, desenho parado`);
await page.screenshot({path:'validation/beta2-pivo.png'});
// 6. menu de variantes compacto
await page.locator('.modeb').nth(0).tap();await page.waitForTimeout(100);const shapes=page.locator('[data-tool-group="1"] .ib');await longPress(shapes);const fly=page.locator('.toolFly');await fly.waitFor();const fb=await fly.boundingBox();
assert.ok(fb.height<=52,'altura '+fb.height);await page.screenshot({path:'validation/beta2-variantes.png'});await page.keyboard.press('Escape');await page.waitForTimeout(80);assert.equal(await fly.count(),0);
await longPress(shapes);await fly.waitFor();await page.touchscreen.tap(sb.x+20,sb.y+sb.height-30);await page.waitForTimeout(100);assert.equal(await fly.count(),0);
await longPress(shapes);await page.locator('.toolFly [aria-label^="Elipse"]').tap();assert.equal(await fly.count(),0);assert.match(await page.locator('[data-tool-group="1"] .ib').getAttribute('aria-label'),/^Elipse/);
ok(`variantes em faixa de ${Math.round(fb.width)}×${Math.round(fb.height)} px; fecha com Esc, toque fora ou escolha`);
// 7. coluna de vista recolhível
await page.getByLabel('Recolher ferramentas de vista').tap();assert.equal(await page.locator('.vtools').count(),0);await page.getByLabel('Mostrar ferramentas de vista').tap();assert.equal(await page.locator('.vtools').count(),1);
await page.getByLabel('Recolher ferramentas de vista').tap();ok('coluna de vista recolhe e reabre pela aba');
// 8. palco: recorte e sobreposição em vários tamanhos, pinça
for(const [w,h] of [[390,844],[844,390],[360,640],[768,1024],[1280,800],[600,500],[390,844]]){await page.setViewportSize({width:w,height:h});const r0=await overlap();await page.waitForTimeout(220);const r1=await overlap();
  assert.ok(r0.same&&r1.same,`svg = área ${w}x${h}`);assert.deepEqual(r1.bad,[],`sobreposição ${w}x${h}`);}
const [cx,cy]=await center(svg);await touch('touchStart',[[cx-30,cy],[cx+30,cy]]);for(let i=1;i<6;i++)await touch('touchMove',[[cx-30-i*12,cy],[cx+30+i*12,cy]]);await touch('touchEnd',[]);
const tb=await page.locator('[role=toolbar]').last().boundingBox();await touch('touchStart',[[tb.x+40,tb.y+20],[tb.x+120,tb.y+20]]);for(let i=1;i<6;i++)await touch('touchMove',[[tb.x+40-i*8,tb.y+20],[tb.x+120+i*8,tb.y+20]]);await touch('touchEnd',[]);
const r2=await overlap();assert.equal(r2.scale,1,'página sem zoom');assert.deepEqual(r2.bad,[]);ok('palco recortado e sem sobrepor a interface em 7 tamanhos; pinça não amplia a página');
// 9. modelo Faísca 360°
await page.getByLabel('Gestor de projetos').tap();await page.waitForSelector('.manager');await page.getByText('Modelos',{exact:true}).tap();
const card=page.locator(':is(div,article,li,section)',{hasText:'Faísca 360° (giro do personagem)'}).filter({has:page.getByText('Criar projeto editável',{exact:true})}).last();await card.getByText('Criar projeto editável',{exact:true}).tap();
await page.waitForSelector('.turnBar');const range=page.locator('.turnBar input[type=range]');assert.equal(await range.inputValue(),'0');
await range.fill('90');await page.waitForTimeout(150);assert.equal(await page.locator('.turnVal').innerText(),'90°');assert.equal(await page.locator('.turnBar .ib.on').count(),1,'chave gravada no quadro');
await page.locator('.turnBar select').first().selectOption('180');await page.waitForTimeout(100);assert.equal(await page.locator('.turnVal').innerText(),'180°');
await page.locator('.turnBar select').nth(1).selectOption('3');await page.waitForTimeout(100);assert.equal(await page.locator('.turnBar select').nth(1).inputValue(),'3');
await page.screenshot({path:'validation/beta2-giro-mobile.png'});
await page.getByLabel('Recolher controle de giro').tap();await page.getByLabel('Mostrar controle de giro 360°').tap();
await frame(3).tap();await page.waitForTimeout(100);await page.locator('[aria-label^="Reproduzir"]').first().tap();await page.waitForTimeout(1200);await page.locator('[aria-label^="Pausar"]').first().tap();
const shown=await page.locator('.turnVal').innerText();ok(`Faísca 360°: controle 0–360°, vistas, expressões, chaves e reprodução (parou em ${shown})`);
await page.setViewportSize({width:1280,height:800});await page.waitForTimeout(250);await page.screenshot({path:'validation/beta2-giro-desktop.png'});
assert.deepEqual(errors,[]);ok('sem erros de página nem requisições de rede');
writeFileSync('validation/beta2.json',JSON.stringify({version:'0.9.0-beta.2',browser:'Chromium headless (Playwright), toque emulado via CDP',date:new Date().toISOString(),ok:report},null,1));
}finally{await browser.close()}
