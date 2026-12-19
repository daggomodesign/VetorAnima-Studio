// Run with a local production preview: npm run preview -- --host 127.0.0.1
import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {writeFileSync} from 'node:fs';
const b=await chromium.launch({executablePath:process.env.CHROME});
const url=process.env.STUDIO||'http://127.0.0.1:4173/';
try{
  const c=await b.newContext({viewport:{width:1366,height:850}}),p=await c.newPage();
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))errors.push(r.url())});
  p.setDefaultTimeout(15000);
  await p.goto(url);await p.waitForSelector('.cover');
  await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await p.waitForFunction(async()=>!!navigator.serviceWorker.controller&&!!(await caches.match(location.href)));
  const cachesUsed=await p.evaluate(()=>caches.keys());
  assert(cachesUsed.includes('vetoranima-vetorano-090b3'));
  await c.setOffline(true);await p.reload();
  await p.waitForSelector('.cover');
  assert.equal(await p.locator('.connection').innerText(),'Offline');
  await p.getByText('Ponto de fuga',{exact:true}).click();
  await p.getByLabel('Estudar',{exact:true}).click();
  await p.getByLabel('Plano para estudar').selectOption({index:21});
  await p.locator('.studyGuide img').evaluate(i=>i.decode());
  await p.getByText('Abrir quadro 85').click();await p.waitForTimeout(200);
  assert.equal(await p.getByLabel('Quadro atual',{exact:true}).inputValue(),'85');
  assert.equal(await p.locator('.partBar b').innerText(),'Raios');
  assert.deepEqual(errors,[]);
  writeFileSync('validation/pwa.json',JSON.stringify({browser:b.version(),caches:cachesUsed,offlineReload:true,frame:85,selection:'Raios',errors},null,2));
  console.log('Offline after online installation: guide, shot 22, Q85 and selection OK.');
}finally{await b.close()}