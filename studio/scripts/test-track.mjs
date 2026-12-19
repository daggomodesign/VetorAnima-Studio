import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch();
try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true});p.setDefaultTimeout(4000);
 await p.goto(new URL('../Vetorano-offline.html',import.meta.url).href);
 await p.locator('nav button').nth(1).tap();await p.getByText('Criar projeto editável',{exact:true}).nth(3).tap();
 await p.getByLabel('Timeline detalhada',{exact:true}).tap();
 const diamond=await p.locator('[data-frame="0"] path').first().boundingBox();
 await p.touchscreen.tap(diamond.x+diamond.width/2,diamond.y+diamond.height/2);
 await p.getByText(/^Editar chave \(/).tap();await p.getByRole('dialog',{name:'Editar chave'}).getByText('Cancelar').tap();console.log('OK: primeira chave da timeline detalhada');
 const expand=p.locator('[aria-label^="Expandir todas as camadas"]');if(await expand.count())await expand.tap();
 await p.locator('.timelineDock').getByText('Posição Y',{exact:true}).first().tap();
 const label=()=>p.locator('.pop .lbl').first().textContent();
 console.log(await label());await p.locator('.pop').getByText('0.5×',{exact:true}).tap();assert.match(await label(),/37/);
 await p.getByText('Fechar ciclo com a pose inicial',{exact:true}).tap();assert.match(await label(),/46/);
 console.log('OK: reduzir duração e fechar ciclo por toque:',await label());
}finally{await b.close()}
