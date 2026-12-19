import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
try{
 const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},offline:true});
 page.setDefaultTimeout(5000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())});
 const c=await page.context().newCDPSession(page);
 const send=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 const drag=async(el,dx=32,dy=25)=>{const b=await el.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;await send('touchStart',x,y);await send('touchMove',x+dx,y+dy);await send('touchEnd');await page.waitForTimeout(80)};
 const txt=t=>page.getByText(t,{exact:true});
 const file=new URL('../Vetorano-offline.html',import.meta.url).href;
 await page.goto(file);await txt('Patinhas').tap();await page.waitForSelector('g[data-id]');await page.waitForTimeout(500);
 const stage=page.locator('svg[role=img]').first();const b=await stage.boundingBox();await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
 await page.locator('.partChoice:enabled').filter({hasText:'Rosto'}).first().tap();
 const pad=page.locator('.pad'),values=()=>page.locator('.precision input').evaluateAll(ns=>ns.map(n=>+n.value)),axis=page.locator('.nudge');
 const center=()=>stage.locator('ellipse[rx="202"]').first().evaluate(el=>{const m=el.getScreenCTM();return [m.e,m.f]});
 const init=await center();await axis.first().tap();assert.deepEqual(await center(),init);await drag(pad);
 const hor=await center();assert.ok(Math.abs(hor[1]-init[1])<.1&&hor[0]-init[0]>30);await axis.last().tap();await drag(pad);const vert=await center();console.log({init,hor,vert,values:await values(),pad:await pad.innerText()});assert.ok(Math.abs(vert[0]-hor[0])<.1&&vert[1]-hor[1]>24);await axis.last().tap();
 await txt('Pivô').first().tap();const before=await values();await drag(pad);assert.notDeepEqual(before,await values());const after=await center();assert.ok(Math.hypot(vert[0]-after[0],vert[1]-after[1])<.1);console.log('OK eixos e pivô');
 await txt('Mover').first().tap();await page.getByLabel('Reproduzir (Espaço)').first().tap();await page.waitForTimeout(250);const f=page.getByLabel('Quadro atual',{exact:true}).first(),n=await f.inputValue();const old=await values();await drag(pad);await page.waitForTimeout(180);assert.notEqual(n,await f.inputValue());assert.notDeepEqual(old,await values());await page.getByLabel('Pausar (Espaço)').first().tap();console.log('OK edição em reprodução');
 const pen=page.locator('[role=toolbar] [aria-label^="Caneta Bézier"]').first();await pen.scrollIntoViewIfNeeded();const r=await pen.boundingBox();await send('touchStart',r.x+r.width/2,r.y+r.height/2);await page.waitForTimeout(540);await send('touchEnd');await page.locator('.pop button').filter({hasText:'Caneta Bézier'}).first().tap();
 const rect=await stage.boundingBox();await page.touchscreen.tap(100,rect.y+rect.height/2);const preview=page.locator('[data-preview=pen]');await preview.waitFor();await page.touchscreen.tap(225,rect.y+rect.height/2-54);assert.match(await preview.locator('path').first().getAttribute('d'),/[LC]/);await txt('Concluir').first().tap();console.log('OK pressão e caneta');
 await page.getByLabel('Gestor de projetos').click();await page.waitForSelector('.manager');
 const image=page.locator('[aria-label^="Abrir Patinhas"] img').first();await image.waitFor();assert.equal(await image.evaluate(i=>i.naturalWidth),768);
 await page.evaluate(async()=>{const db=await new Promise(resolve=>{const r=indexedDB.open('vetoranima');r.onsuccess=()=>resolve(r.result)});const tx=db.transaction('meta','readwrite'),store=tx.objectStore('meta'),r=store.getAll();r.onsuccess=()=>{const m=r.result[0];delete m.thumbVersion;m.thumb=document.createElement('canvas').toDataURL('image/jpeg');store.put(m,m.id)};await new Promise(res=>tx.oncomplete=res);db.close()});
 await page.reload();await page.waitForFunction(()=>document.querySelector('[aria-label^="Abrir Patinhas"] img')?.naturalWidth===768);assert.deepEqual(errors,[]);console.log('OK atualização da miniatura e execução sem rede');
}finally{await browser.close()}