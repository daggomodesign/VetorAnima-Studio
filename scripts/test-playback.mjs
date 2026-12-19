import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const browser=await chromium.launch({executablePath:process.env.CHROME});
const results=[];
try{
 for(const touch of [true,false]){
 const viewport=touch?{width:390,height:844}:{width:1280,height:800};
 const p=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,offline:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});p.setDefaultTimeout(8000);
 const act=l=>touch?l.tap():l.click();
 let total=1;
 for(let i=0;i<total;i++){
 await p.goto(new URL('../Vetorano-offline.html',import.meta.url).href);
 await act(p.locator('nav button').nth(1));const btn=p.getByText('Criar projeto editável',{exact:true});
 if(!i){await btn.first().waitFor();total=await btn.count();assert(total>=12)}
 const name=await btn.nth(i).locator('..').locator('b').innerText();await act(btn.nth(i));
 const frame=p.locator('[aria-label="Quadro atual"]').first();await frame.waitFor();await p.waitForTimeout(100);
 const scene=()=>p.locator('svg[role=img]').first().evaluate(el=>[...el.querySelectorAll('g[data-id]')].map(g=>[g.getAttribute('transform'),g.getAttribute('opacity'),g.querySelector(':scope > text')?.textContent].join()).join('|'));
 const initial=await scene();await act(p.locator('[aria-label="Reproduzir (Espaço)"]').first());
 const samples=await p.evaluate(()=>new Promise(resolve=>{const start=performance.now(),frames=new Set();function step(now){frames.add(document.querySelector('[aria-label="Quadro atual"]').value);if(now-start<1020)requestAnimationFrame(step);else resolve(frames.size)}requestAnimationFrame(step)}));
 await act(p.locator('[aria-label="Pausar (Espaço)"]').first());const end=await frame.inputValue();await p.waitForTimeout(120);assert.equal(end,await frame.inputValue());assert(+end>1 && samples>2,name);if(i!==0)assert.notEqual(initial===await scene(),true,name);assert.deepEqual(errors,[]);
 console.log(viewport.width,name,samples,end);results.push({viewport,name,distinctFramesIn1020ms:samples,pausedAt:end});
 }
 await p.close();
 }
 mkdirSync('validation',{recursive:true});writeFileSync('validation/playback.json',JSON.stringify(results,null,2));
}finally{await browser.close()}
