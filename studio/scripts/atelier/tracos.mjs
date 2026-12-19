// Acentos finais: ponteiro de toque emulado no Chromium, 390 x 844.
import {mkdirSync} from 'node:fs';
import {studio,ink,white,red,mint} from './palco.mjs';
const d=await studio('Ponto de fuga | Tra\u00e7os a dedo',true);
const {page,choose,group}=d;
const out=process.env.OUT || 'docs/atelier';mkdirSync(out,{recursive:true});
const cdp=await page.context().newCDPSession(page);
const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
async function stroke(name,points,color=ink,w=12){
  const screen=await choose('brush',null,w,color);
  const n=await page.evaluate(()=>state().shot().objects.length);
  for(const [j,pt] of points.entries()){
    await touch(j?'touchMove':'touchStart',...screen(pt));
    if(name==='Espiral'&&j===11)await d.snap('09-toque');
  }
  await touch('touchEnd');
  await page.waitForFunction(n=>state().shot().objects.length===n+1,n);
  return page.evaluate(name=>{
    const id=state().sel[0];state().mutate('Nome',p=>{p.scenes[0].shots[0].objects.find(o=>o.id===id).name=name});return id;
  },name);
}
try{
  await page.getByLabel('Recolher ferramentas de vista').first().tap();
  const a=await stroke('Asa E',[[76,206],[95,177],[140,155],[178,160],[202,178],[221,206],[231,232]]);
  const b=await stroke('Asa D',[[231,232],[244,198],[263,172],[294,159],[330,156],[364,171],[389,194]]);
  const bird=await group('Gaivota',[a,b],231,232);
  const swirl=await stroke('Espiral',[[75,516],[133,568],[213,592],[305,574],[349,538],[369,470],[354,404],[310,365],[260,359],[208,380],[186,414],[186,457],[216,494],[256,506],[287,479],[278,449],[254,448]],red,18);
  const wave=await stroke('Onda',[[526,182],[586,209],[663,219],[720,202],[775,178],[822,145],[838,193],[871,221],[926,239],[980,229],[1033,197],[1075,153],[1093,188],[1130,209],[1198,214]],mint,20);
  const q=await stroke('D\u00favida',[[536,422],[583,383],[653,384],[692,410],[703,452],[685,482],[645,502],[618,522],[616,546]],ink,32);
  const left=await stroke('Tique E',[[846,479],[883,490],[940,511]],red,19);
  const high=await stroke('Tique alto',[[973,389],[989,422],[1005,459]],red,19);
  const right=await stroke('Tique D',[[1169,391],[1135,424],[1090,471]],red,19);
  const marks=await group('Susto',[left,high,right],1041,592);
  await d.animate(bird,'Escala',['scaleY'],[[0,100],[11,-47],[22,100]]);
  await d.animate(marks,'Girar',['rotation'],[[0,-5],[9,7],[19,0]]);
  await d.animate(swirl,'Girar',['rotation'],[[0,0],[32,160]]);
  await d.animate(q,'Mover',['y'],[[0,450],[15,415],[35,450]]);
  await d.animate(wave,'Mover',['x'],[[0,862],[79,793]]);
  await d.select([]);await d.snap('10-tracos');await d.save(out+'/Tracos');
}catch(err){console.error(err);await d.snap('erro-tracos');process.exitCode=1}finally{await d.browser.close()}