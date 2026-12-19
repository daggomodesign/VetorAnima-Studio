// Macros de desenho. Executar com o servidor de desenvolvimento local aberto.
// Os caminhos passam pelos eventos de ponteiro do palco, nao por um importador SVG.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

export const ink='#19182e', white='#ffffff', ice='#c6eaf7', blue='#74c7f9',
  mint='#63e2d6', shade='#289ba8', red='#ff545f', yellow='#ffcd45', pink='#ffaba0';

export async function studio(name, mobile=false){
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1740,height:1130},hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>{errors.push(String(e));console.error(e)});
  page.setDefaultTimeout(5000);
  await page.goto(process.env.STUDIO || 'http://127.0.0.1:5173');
  const text=s=>page.getByText(s,{exact:true}).first();
  const click=el=>mobile?el.tap():el.click();
  await click(page.locator('.welcome button').first());
  await page.locator('.modal input').first().fill(name);
  await click(text('Seguinte'));
  await click(text('Criar projeto'));
  await page.waitForSelector('.stageCanvas');await page.waitForTimeout(250);
  // Paleta, nomes de camadas e multisselecao em lote usam o mesmo store do editor.
  await page.evaluate(async()=>{
    const url=performance.getEntriesByType('resource').find(entry=>entry.name.includes('/src/core/store.ts')).name;
    const {useApp}=await import(url);
    window.state=useApp.getState;
    if(!state().project)throw Error('Abra o projeto no servidor Vite local.');
    window.counts={};
    document.addEventListener('pointerdown',e=>{
      if(e.target.closest('.stageCanvas>svg')){
        const k=e.pointerType+':'+state().tool;
        counts[k]=(counts[k]||0)+1;
      }
    },true);
  });
  const snap=async file=>{mkdirSync('.work',{recursive:true});await page.screenshot({path:'.work/'+file+'.png'})};
  const info=()=>page.evaluate(()=>({counts,shot:state().shot().name,n:state().shot().objects.length,keys:Object.values(state().shot().tracks).flatMap(Object.values).reduce((n,t)=>n+t.k.length,0),undo:state().labels.slice(-6)}));
  const matrix=()=>page.locator('.stageCanvas>svg>g').first().evaluate(el=>{
    const {a,d,e,f}=el.getScreenCTM();return {a,d,e,f};
  });
  const pane=async (x=640,y=360,z=1.1)=>{
    await page.evaluate(([x,y,zoom])=>state().set({view:{x,y,zoom,rot:0}}),[x,y,z]);
    await page.waitForTimeout(60);
  };
  const key=k=>page.keyboard.press(k);
  const tools={pen:'p',ellipse:'e',brush:'b',rect:'r',line:'l',select:'v',node:'n'};
  const choose=async (tool,fill=white,width=8,stroke=ink)=>{
    await page.evaluate(({fill,width,stroke})=>{
      document.activeElement?.blur();
      const s=state();s.set({sel:[],precision:false,toolOpts:{...s.toolOpts,fillOn:!!fill,fill:fill||'#ffffff',stroke:stroke||fill,strokeWidth:width,brush:width}});
    },{fill,width,stroke});
    await key(tools[tool]);
    const {a,d,e,f}=await matrix();
    return ([x,y])=>[a*x+e,d*y+f];
  };
  const finish=async(name,expected,number)=>{
    const res=await page.evaluate(name=>{
      const s=state(),id=s.sel[0],o=s.shot().objects.find(o=>o.id===id);
      if(!o)return {};
      s.mutate('Nome da parte',p=>{p.scenes.flatMap(sc=>sc.shots).find(sh=>sh.id===s.shotId).objects.find(x=>x.id===id).name=name});
      return {type:o.type,n:o.d.path?.n.length,id};
    },name);
    assert.equal(res.type,expected,'Ferramenta: '+name+' '+JSON.stringify(res));
    if(number)assert.equal(res.n,number,'Nos: '+name);
    return res.id;
  };
  const drag=async (from,to,steps=1)=>{
    await page.mouse.move(...from);await page.mouse.down();
    if(to)await page.mouse.move(...to,{steps});
    await page.mouse.up();
  };
  const path=async(name,nodes,fill=white,width=8,stroke=ink)=>{
    const screen=await choose('pen',fill,width,stroke);
    for(const [x,y,dx,dy] of nodes){
      await drag(screen([x,y]),dx||dy?screen([x+dx,y+dy]):null);
      if(!await page.evaluate(()=>state().penActive))throw new Error('Caneta encerrou antes da hora: '+name+' em '+x+', '+y);
    }
    await text(fill?'Fechar caminho':'Concluir').click();
    return finish(name,'path',nodes.length);
  };
  const shape=type=>async(name,x,y,rx,ry,fill=white,width=8,stroke=ink)=>{
    const screen=await choose(type,fill,width,stroke);
    await drag(screen([x-rx,y-ry]),screen([x+rx,y+ry]),2);
    return finish(name,type);
  };
  const brush=async(name,pts,width=7,c=ink)=>{
    const screen=await choose('brush',null,width,c);
    await page.mouse.move(...screen(pts[0]));await page.mouse.down();
    for(const pt of pts.slice(1))await page.mouse.move(...screen(pt));
    await page.mouse.up();return finish(name,'path');
  };
  const select=async ids=>{
    await page.evaluate(ids=>{document.activeElement?.blur();state().select(ids);state().set({precision:false,tool:'select'})},ids);
  };
  const value=async(k,v)=>{
    const field=page.locator(`.precision input[aria-label="${k}"]`);
    await field.fill(String(v));await field.press('Enter');
  };
  const precision=async m=>{
    await page.getByRole('button',{name:/^Editar .*Q\d+$/}).first().click();
    await page.locator('.pmodes').getByText(m,{exact:true}).click();
  };
  const group=async(name,ids,x,y)=>{
    await select(ids);await key('Control+g');
    const id=await finish(name,'group');
    const members=await page.evaluate(id=>state().shot().objects.filter(o=>o.parent===id).map(o=>o.id),id);
    assert.deepEqual(new Set(members),new Set(ids),'Camadas soltas: '+name);
    if(x!==undefined){
      await precision('Piv\u00f4');await value('px',x);await value('py',y);
      const pivot=await page.evaluate(id=>{const p=state().shot().objects.find(o=>o.id===id).p;return [p.px,p.py,p.x,p.y]},id);
      assert.deepEqual(pivot,[x,y,x,y]);
    }
    return id;
  };
  const frame=async n=>{
    const el=page.getByLabel('Quadro atual',{exact:true}).first();
    await el.fill(String(n+1));await el.press('Enter');
    assert.equal(await page.evaluate(()=>state().frame),n);
  };
  const animate=async(id,mode,props,keys)=>{
    await select([id]);await precision(mode);
    for(const [n,...values] of keys){
      await frame(n);
      for(let i=0;i<props.length;i++)await value(props[i],values[i]);
    }
    await frame(0);
  };
  const save=async file=>{
    await select([]);await key('Control+s');
    await page.waitForFunction(()=>!state().saving&&!state().dirty);
    const report=await info();console.log(report);
    await page.getByLabel('Gestor de projetos').first().click();
    const pending=page.waitForEvent('download');
    await page.locator('[aria-label="Exportar (.vanim)"]').first().click();
    await (await pending).saveAs(file+'.vanim');
    writeFileSync(file+'.json',JSON.stringify({...report,errors},null,2));
    assert.deepEqual(errors,[]);
  };
  return {browser,page,text,key,snap,info,matrix,pane,choose,drag,select,precision,frame,value,animate,save,path,group,brush,ellipse:shape('ellipse'),rect:shape('rect')};
}