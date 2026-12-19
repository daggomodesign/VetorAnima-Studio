// Export using only the controls of the standalone HTML, with no network access.
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';

const output=process.env.OUT||'.work/export';
const logs='validation/atelier';
for(const dir of [logs,output])mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME});
const page=await browser.newPage({offline:true,acceptDownloads:true,viewport:{width:1280,height:820}});
const errors=[],files=[];
page.on('pageerror',e=>{errors.push(String(e));console.error(e)});
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
page.setDefaultTimeout(15000);
const snap=name=>page.screenshot({path:`${logs}/${name}.jpg`,quality:90});
const text=t=>page.getByText(t,{exact:true}).first();
async function exportByUI(kind){
  const all=kind!=='webm';
  const pattern=kind==='vanim'?/^Projeto nativo /:kind==='webm'?/^WebM /:/^Sequ\u00eancia PNG/;
  await page.getByLabel('Menu',{exact:true}).click();
  await page.getByText(/^Exportar\u2026$/).click();
  const dialog=page.getByRole('dialog');
  if(all)await text('Epis\u00f3dio completo').click();
  await dialog.getByText(pattern).first().click();
  await text('Seguinte').click();
  if(kind!=='vanim'){
    await text('720p').click();await text('24').click();
    assert.ok(await dialog.locator('input[type=checkbox]').first().isChecked());
    await snap('export-'+kind);
  }
  const begin=Date.now();
  const download=page.waitForEvent('download',{timeout:600000});
  const monitor=setInterval(async()=>{
    try{console.log(new Date().toISOString(),(await dialog.locator('.mb').innerText({timeout:2000})).slice(-135))}catch{}
  },10000);
  try{
    await text('Exportar agora').click();
    const result=await Promise.race([download,dialog.locator('.mb').getByText(/^\u2715 /).first().waitFor({timeout:600000}).then(async()=>{throw Error(await dialog.innerText())})]);
    const name=kind==='vanim'?'Ponto-de-fuga.vanim':kind==='webm'?'Abertura.webm':'fotogramas.zip';
    await result.saveAs(`${output}/${name}`);
    const details=await dialog.locator('.mb').innerText();
    console.log(details.slice(0,280));
    files.push({kind,name,elapsedMs:Date.now()-begin,details});
    await snap('resultado-'+kind);
    await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
  }finally{clearInterval(monitor)}
}
try{
  await page.goto(pathToFileURL('Vetorano-offline.html').href);
  await text('Ponto de fuga').click();await page.locator('.compactVA').waitFor();
  await page.waitForTimeout(250);
  await snap('estudio');
  for(const kind of process.argv.slice(2).length?process.argv.slice(2):['vanim','webm','png'])await exportByUI(kind);
  assert.deepEqual(errors,[]);
}catch(e){console.error(e);await snap('falha').catch(()=>{});process.exitCode=1}
finally{
  writeFileSync(`${logs}/export.json`,JSON.stringify({browser:browser.version(),offline:true,files,errors},null,2));
  await browser.close();
}