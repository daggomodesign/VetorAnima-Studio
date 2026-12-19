import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const browser = await chromium.launch({executablePath:process.env.CHROME});
try {
  mkdirSync('validation',{recursive:true});
  const p = await browser.newPage({viewport:{width:360,height:680},isMobile:true,hasTouch:true,offline:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  p.setDefaultTimeout(5000);
  await p.goto(new URL('../Vetorano-offline.html', import.meta.url).href);
  const l=s=>p.locator(s), click=s=>l(s).first().click(), delay=n=>p.waitForTimeout(n);
  const capture=name=>p.screenshot({path:`validation/${name}.png`});
  await click('[aria-label="Preferências"]');
  for (const theme of ['navy','dark','amoled','light']) {
    await l('[aria-label="Tema"]').selectOption(theme);
    await l(`html[data-theme=${theme}]`).waitFor();
    if(theme==='amoled')assert.equal(await l('.manager').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(0, 0, 0)');
  }
  console.log('OK: temas e fundo preto');
  await p.reload();await click('nav button:nth-child(2)');await p.getByText('Criar projeto editável').nth(2).click();
  const tab=async i=>{await click(`.modeb:nth-child(${i})`);await delay(120)};
  const box=s=>l(s).first().boundingBox();
  const library=async()=>{
    assert.equal(await l('.timelineDock').count(),0);
    const card=await box('.libraryGrid button'),grid=await box('.libraryGrid'),bar=await box('.panelTabs');
    assert(card.y>=grid.y&&card.y+card.height<=grid.y+grid.height+1);
    assert(bar.y+bar.height<=p.viewportSize().height+1);
  };
  await tab(4);assert.equal(await l('.mobilePanel').count(),0);
  const stage=await box('.stageArea');await capture('curvas');
  await click('[aria-label="Ocultar timeline"]');assert((await box('.stageArea')).height>stage.height);
  await click('[aria-label="Mostrar timeline"]');await l('.timelineDock.curves').waitFor();
  await tab(5);await library();await capture('compor');
  await p.setViewportSize({width:740,height:360});await delay(150);await library();await capture('compor-paisagem');
  await p.setViewportSize({width:360,height:680});await delay(150);
  await click('.libraryGrid button');await library();await p.getByText('Inserir',{exact:true}).click();
  await click('[aria-label="Fechar painel"]');await click('.partBar button:has-text("Editar")');
  console.log('OK: recolher, trocar abas, miniaturas e inserir');
  const horizontal=l('.nudge').first(),x=async()=>Number(await l('.numbers input').first().inputValue());
  const base=await x();await horizontal.tap();assert.equal(await x(),base);assert.equal(await horizontal.getAttribute('aria-pressed'),'true');
  await horizontal.click({delay:500});assert.equal(await x(),base);assert.equal(await horizontal.getAttribute('aria-pressed'),'false');
  console.log('OK: restrição por toque e mouse sem mover');
  await tab(4);await capture('curvas-ativas');await tab(5);await library();
  for(const i of [6,1,2,3]){await tab(i);assert.equal(await l('.libraryGrid,.timelineDock.curves,.precision').count(),0)}
  assert.deepEqual(errors,[]);console.log('OK: sem erros de página ou requisições de rede');
} finally {await browser.close()}
