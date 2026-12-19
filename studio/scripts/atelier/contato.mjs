import {chromium} from 'playwright';
import {readFileSync,readdirSync} from 'node:fs';
const browser=await chromium.launch({executablePath:process.env.CHROME});
try{
  for(const name of process.argv.slice(2)){
    const w=Number(process.env.W||400),h=w*9/16,dir='.work/'+name+'/';
    const page=await browser.newPage({viewport:{width:(w+2)*3,height:(h+2)*2}});
    const files=readdirSync(dir).filter(x=>x.endsWith('.svg')).sort();
    for(let i=0;i<files.length;i+=6){
      const paths=files.slice(i,i+6);
      const html=paths.map(path=>`<img src="data:image/svg+xml;base64,${readFileSync(dir+path).toString('base64')}" width="${w}" height="${h}">`).join('');
      await page.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:2px;background:#777}</style>${html}`);
      await page.evaluate(async()=>Promise.all([...document.images].map(img=>img.decode())));
      await page.screenshot({path:dir+paths[0].slice(0,2)+'.jpg',quality:92});
    }
    await page.close();
  }
}finally{await browser.close()}