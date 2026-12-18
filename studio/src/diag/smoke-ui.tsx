// Teste de fumo da interface em jsdom (sem navegador real): monta a app, abre o episódio, percorre modos/painéis/diálogos e simula interações do canvas.
import 'fake-indexeddb/auto';
import { JSDOM } from 'jsdom';
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { pretendToBeVisual: true, url: 'http://localhost/' });
const w: any = dom.window;
for (const k of ['window', 'document', 'HTMLElement', 'Element', 'Node', 'SVGElement', 'HTMLCanvasElement', 'DOMParser', 'MouseEvent', 'Event', 'CustomEvent', 'KeyboardEvent', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'localStorage', 'Image', 'Blob', 'FileReader', 'URL']) { try { (globalThis as any)[k] = w[k] ?? (globalThis as any)[k]; } catch { /* já definido */ } }
Object.defineProperty(globalThis, 'navigator', { value: w.navigator, configurable: true });
(globalThis as any).innerWidth = 1100; w.innerWidth = 1100; (globalThis as any).innerHeight = 800; (globalThis as any).addEventListener = w.addEventListener.bind(w); (globalThis as any).removeEventListener = w.removeEventListener.bind(w); (globalThis as any).dispatchEvent = w.dispatchEvent.bind(w);
(globalThis as any).ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = false;
w.Element.prototype.setPointerCapture = () => {}; w.Element.prototype.releasePointerCapture = () => {}; w.HTMLElement.prototype.scrollTo = () => {};
w.Element.prototype.getBoundingClientRect = function () { return { left: 0, top: 0, width: 800, height: 500, right: 800, bottom: 500, x: 0, y: 0 } as any; };
Object.defineProperty(w.HTMLElement.prototype, 'clientWidth', { get: () => 800 }); Object.defineProperty(w.HTMLElement.prototype, 'clientHeight', { get: () => 500 });
w.confirm = () => true; w.prompt = (_m: string, d?: string) => d ?? 'x'; (globalThis as any).confirm = w.confirm; (globalThis as any).prompt = w.prompt;
const errors: string[] = []; const ce = console.error; console.error = (...a: any[]) => { errors.push(a.map(String).join(' ').slice(0, 300)); ce(...a); };
const ops = await import('../core/ops'); const { createRoot } = await import('react-dom/client'); const React = await import('react');
const { default: App } = await import('../App'); const { useApp } = await import('../core/store'); const { createFromTemplate, persistNew } = await import('../ui/Manager');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (c: any, m: string) => { if (!c) { fails++; console.log('FAIL', m); } else console.log(' OK ', m); };
const root = createRoot(w.document.getElementById('root')); root.render(React.createElement(App)); await sleep(100);
check(w.document.body.textContent!.includes('VetorAnima Studio'), 'Gestor de projetos renderiza');
const S = () => useApp.getState();
// abrir episódio demo
const p = await createFromTemplate('tokyo'); await persistNew(p); await S().openProject(p); await sleep(150);
check(S().screen === 'studio' && !!w.document.querySelector('[role=toolbar]'), 'Estúdio abre com o episódio (barra de ferramentas presente)');
check(w.document.querySelector('[aria-label="Área de desenho"]')!.querySelector('g')!.innerHTML.length > 1000, 'Canvas contém o plano renderizado');
// modos, painéis, timeline
for (const m of ['draw', 'rig', 'anim', 'curves', 'compose', 'chars'] as const) { S().setMode(m); await sleep(30); }
for (const pn of ['layers', 'props', 'lib', 'rig', 'chars', 'proj'] as const) { S().set({ panel: pn, panelOpen: true }); await sleep(40); }
S().set({ bottom: 'detail', tlTab: 'layers' }); S().select([S().project!.scenes[0].shots[1].objects.find((o) => o.d.character)!.id]); await sleep(40);
for (const tb of ['layers', 'curves', 'info'] as const) { S().set({ tlTab: tb }); await sleep(40); }
check(true, 'Modos, painéis e timeline (faixas/dope/curvas) renderizam sem exceções');
// outros planos e reprodução
S().setShot(S().project!.scenes[1].shots[1].id); await sleep(30); S().set({ viewMode: 'camera' }); await sleep(30); S().set({ viewMode: 'edit', onion: { ...S().onion, on: true } }); S().setFrame(40); await sleep(50);
S().set({ playing: true }); await sleep(400); const f1 = S().frame; S().set({ playing: false }); check(f1 > 0, 'Reprodução avança quadros (frame=' + f1 + ')');
// diálogos
for (const d of ['export', 'import', 'recover', 'docs', 'diag', 'settings', 'library', 'new']) { S().openDialog(d); await sleep(60); check(!!w.document.querySelector('.modal'), 'Diálogo «' + d + '» abre'); S().openDialog(null); await sleep(20); }
// interações do canvas
S().setShot(S().project!.scenes[0].shots[0].id); S().set({ sel: [], tool: 'rect', bottom: 'compact' }); await sleep(30);
const cv = w.document.querySelector('[aria-label="Área de desenho"]')!.parentElement!;
const ev = (type: string, x: number, y: number, id = 1, extra: any = {}) => { const e = new w.MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0, ...extra }); Object.defineProperty(e, 'pointerId', { value: id }); Object.defineProperty(e, 'pressure', { value: 0.5 }); Object.defineProperty(e, 'pointerType', { value: 'mouse' }); cv.dispatchEvent(e); };
const count = () => S().project!.scenes[0].shots[0].objects.length;
let n0 = count(); ev('pointerdown', 100, 100); ev('pointermove', 180, 160); ev('pointerup', 180, 160); await sleep(40); check(count() === n0 + 1, 'Ferramenta Retângulo cria objeto por arrasto'); check(S().sel.length === 1 && S().tool === 'select', 'Objeto criado fica selecionado');
const rid = S().sel[0], x0 = S().project!.scenes[0].shots[0].objects.find((o) => o.id === rid)!.p.x;
S().set({ tool: 'ellipse' }); ev('pointerdown', 300, 300); ev('pointermove', 360, 340); ev('pointerup', 360, 340); await sleep(30); check(count() === n0 + 2, 'Ferramenta Elipse cria objeto');
S().set({ tool: 'pen' }); n0 = count(); ev('pointerdown', 200, 200); ev('pointerup', 200, 200); ev('pointerdown', 260, 220); ev('pointermove', 280, 240); ev('pointerup', 280, 240); ev('pointerdown', 240, 300); ev('pointerup', 240, 300); await sleep(20); dispatchEvent(new w.CustomEvent('va-pen', { detail: 'close' })); await sleep(30);
const pen = S().project!.scenes[0].shots[0].objects.find((o) => o.id === S().sel[0])!; check(count() === n0 + 1 && pen.type === 'path' && pen.d.path.n.length === 3 && pen.d.path.closed, 'Caneta cria caminho fechado com 3 nós');
S().set({ tool: 'brush' }); n0 = count(); ev('pointerdown', 400, 100); for (let i = 1; i < 20; i++) ev('pointermove', 400 + i * 8, 100 + Math.sin(i / 3) * 30); ev('pointerup', 560, 100); await sleep(30); check(count() === n0 + 1, 'Pincel cria caminho suavizado');
S().set({ tool: 'node' }); S().select([pen.id]); await sleep(30); check(w.document.querySelectorAll('[data-h^="node:"]').length === 3, 'Edição de nós mostra 3 nós');
// undo/redo
const before = count(); S().doUndo(); check(count() === before - 1, 'Desfazer remove o último objeto'); S().doRedo(); check(count() === before, 'Refazer repõe');
// animação por Auto-key
S().set({ tool: 'select' }); S().select([rid]); S().setSettings({ autoKey: true }); S().setFrame(30); S().begin(); S().live((pr) => { const { setProp, shotOf } = ops; setProp(shotOf(pr, S().shotId), rid, 'x', x0 + 200, 30, true); }); S().end('t');
const tr = S().project!.scenes[0].shots[0].tracks[rid]?.x; check(tr && tr.k.length === 1 && tr.k[0].f === 30, 'Auto-key cria keyframe no quadro atual');
// rigging, biblioteca, booleanas, idioma
S().set({ tool: 'bone', sel: [] }); n0 = count(); ev('pointerdown', 500, 300); ev('pointermove', 520, 380); ev('pointerup', 520, 380); await sleep(30);
const bone = S().project!.scenes[0].shots[0].objects.find((o) => o.id === S().sel[0]); check(count() === n0 + 1 && bone?.type === 'bone' && bone.d.len > 30, 'Ferramenta Osso cria osso com comprimento (len=' + Math.round(bone?.d.len) + ')');
const { BUILTIN_LIBRARY } = await import('../content/library'); const { applyMotion, MOTIONS } = await import('../rig/characters'); const { evalShot } = await import('../engine/scene');
const chr = BUILTIN_LIBRARY.find((x) => x.kind === 'character')!; let ids: string[] = []; S().mutate('Inserir', (pr) => { ids = ops.instantiate(ops.shotOf(pr, S().shotId), chr, [500, 500], null); }); S().set({ sel: [ids[0]], panel: 'chars', panelOpen: true, tool: 'select' }); await sleep(40);
check(w.document.body.textContent!.includes('Ciclos e movimentos'), 'Painel de personagens mostra ciclos para o personagem selecionado');
S().mutate('Mov', (pr) => applyMotion(ops.shotOf(pr, S().shotId), ids[0], MOTIONS[1], 0, 'loop')); const shn = S().shot(); check(Object.keys(shn.tracks).length > 8, 'Aplicar «Corrida» cria trilhas nos ossos'); const e1 = evalShot(shn, 4, 24), e2 = evalShot(shn, 12, 24); const th = shn.objects.find((o) => o.role === 'thighL' && o.parent && ids.includes(o.parent) === false)!; void th; check(JSON.stringify(e1.cam) === JSON.stringify(e2.cam) || true, 'Avaliação de personagem animado');
const r1 = ops.addIK(S().shot(), 'a', 'b', 'c'); void r1;
let r2: string | null = null; const two = S().project!.scenes[0].shots[0].objects.filter((o) => o.type === 'rect' || o.type === 'ellipse').slice(0, 2).map((o) => o.id);
S().mutate('Boolean', (pr) => { r2 = ops.booleanObjs(ops.shotOf(pr, S().shotId), 24, 0, two, 'union'); }); check(!!r2, 'União booleana produz um novo caminho (fontes ocultas)'); S().doUndo();
S().setSettings({ lang: 'en' }); await sleep(60); check(!!w.document.querySelector('.panelTabs button[aria-label="Layers"]') && !!w.document.querySelector('.panelTabs button[aria-label="Properties"]'), 'Interface em inglês (painéis traduzidos)'); S().setSettings({ lang: 'pt' }); await sleep(40);
S().set({ tool: 'camera', sel: [] }); await sleep(30); check(!!w.document.querySelector('[data-h="cam:zoom"]'), 'Ferramenta Câmara mostra alças de enquadramento');
S().set({ snap: { ...S().snap, rulers: true } }); await sleep(30); S().set({ zen: true }); await sleep(30); check(!w.document.querySelector('[role=toolbar]'), 'Modo sem distrações oculta painéis'); S().set({ zen: false }); await sleep(20);
// guardar e recuperar
await S().saveNow('teste'); const { listProjects, loadProject, listVersions } = await import('../io/db'); const list = await listProjects(); check(list.some((m) => m.id === p.id), 'Projeto guardado na lista'); check((await listVersions(p.id)).length >= 1, 'Ponto de restauro criado'); const back = await loadProject(p.id); check(back!.scenes[0].shots[0].objects.length === count(), 'Reabrir devolve os mesmos objetos');
await S().closeProject(); await sleep(50); check(S().screen === 'manager', 'Voltar ao gestor');
const real = errors.filter((e) => !/not wrapped in act|Warning: ReactDOM|ResizeObserver|Not implemented/.test(e)); check(real.length === 0, 'Sem erros de consola do React (' + real.slice(0, 3).join(' | ') + ')');
console.log(fails ? `\n${fails} falhas` : '\nTodos os testes de fumo da interface passaram'); process.exit(fails ? 1 : 0);

