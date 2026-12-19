// Watch the entire timeline in an offline Chromium tab. Samples the live UI,
// not the template factory. Frame counts here are observations, not an export.
import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const b=await chromium.launch({executablePath:process.env.CHROME});
const mobile=process.argv.includes('touch');
const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1360,height:820},isMobile:mobile,hasTouch:mobile,offline:true});
const errors=[];p.on('pageerror',e=>{errors.push(String(e));console.log(String(e))});
p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
const act=l=>mobile?l.tap():l.click();
try{
  await p.goto(new URL('../../Vetorano-offline.html',import.meta.url).href);
  await act(p.getByText('Ponto de fuga',{exact:true}));await p.locator('.strip').waitFor();
  await p.waitForTimeout(150);
  await act(p.getByLabel('Reproduzir (Espa\u00e7o)',{exact:true}));
  const samples=await p.evaluate(()=>new Promise(resolve=>{
    const started=performance.now(),shots=[];
    const take=()=>{
      const time=Math.round(performance.now()-started);
      const select=document.querySelector('select[aria-label="Plano"]');
      if(!select||time>139000)return resolve(shots);
      const index=select.selectedIndex;
      if(shots.at(-1)?.index!==index){
        if(shots.length>1&&index===0)return resolve(shots);
        shots.push({index,time,name:select.selectedOptions[0].textContent,samples:0,first:0,last:0});
      }
      const q=+document.querySelector('input[aria-label="Quadro atual"]').value;
      const s=shots.at(-1);if(!s.first)s.first=q;if(s.last!==q)s.samples++;s.last=q;
      requestAnimationFrame(take);
    };requestAnimationFrame(take);
  }));
  await act(p.getByLabel('Pausar (Espa\u00e7o)',{exact:true}));
  const report={browser:b.version(),offline:true,mobile,errors,samples};
  writeFileSync(`validation/integra-${mobile?'touch':'mouse'}.json`,JSON.stringify(report,null,2));
  console.table(samples);assert.deepEqual(errors,[]);assert.equal(samples.length,25);
  assert(samples.every((row,i)=>row.index===i&&row.samples>2));
  console.log('Cenas percorridas: 25. Quadros locais distintos observados:',samples.reduce((a,r)=>a+r.samples,0));
}finally{await b.close()}