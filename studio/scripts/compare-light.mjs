// Pass the previous offline HTML as the first argument. Counts UI frame changes, not GPU presentations.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
const browser=await chromium.launch();const data=[];
try{
 for(const url of [pathToFileURL(process.argv[2]),new URL('../Vetorano-offline.html',import.meta.url)]){
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true});
 await p.addInitScript(()=>localStorage.setItem('va-settings',JSON.stringify({quality:'light'})));
 await p.goto(url.href);await p.locator('nav button').nth(1).tap();await p.getByText('Criar projeto editável',{exact:true}).nth(2).tap();
 await p.locator('[aria-label="Reproduzir (Espaço)"]').first().tap();await p.waitForTimeout(300);
 const measures=await p.evaluate(()=>new Promise(resolve=>{
 const start=performance.now(),steps=[];let last=-1;function capture(now){const frame=+document.querySelector('[aria-label="Quadro atual"]').value;if(frame!==last){steps.push(frame);last=frame}if(now-start<3000)requestAnimationFrame(capture);else resolve({ms:Math.round(now-start),distinct:steps.length,changesPerSecond:+((steps.length-1)*1000/(now-start)).toFixed(2)})}requestAnimationFrame(capture)}));
 await p.close();data.push({file:url.pathname.split('/').pop(),...measures});
 }
 console.log(data);writeFileSync('validation/light-mode.json',JSON.stringify(data,null,2));
}finally{await browser.close()}
