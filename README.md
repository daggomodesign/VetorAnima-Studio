# Vetorano Animator 0.9.0-beta.3

A versão atual está nos arquivos da raiz e em `studio/`. Consulte `LEIA-ME.md`, `ENTREGA.md` e `CURRENT_STATE.md` para informações da beta.3. Os ZIPs anteriores foram preservados. A documentação da entrega menciona arquivos .vanim e MP4 que não constam no ZIP recebido.

---

> Nota: o texto abaixo é histórico e pode descrever versões anteriores.

# VetorAnima Studio — estúdio de animação 2D vetorial (offline-first)

Nome interno provisório: **VetorAnima** (constante `APP_NAME` em `src/core/util.ts`; título em `index.html`).
Aplicação web React + Vite + Tailwind; a distribuição é **um único `dist/index.html`** (vite-plugin-singlefile) + `sw.js`, `manifest.webmanifest`, `icon.svg`.

## Como usar
- Desenvolvimento: `npm run dev` · Distribuição: `npm run build` → `dist/index.html` (funciona também aberto do disco).
- Offline: depois do 1.º carregamento por http(s)/localhost o service worker guarda a app; o ficheiro único funciona sem rede.
- Testes: `npx tsx src/diag/run-node.ts` (23 testes do motor, IndexedDB simulado) · `npx tsx src/diag/smoke-ui.tsx` (27 verificações da UI em jsdom) · `npx tsx src/diag/external-check.ts` + `python3` (valida ZIP/WAV/SVG/.vanim com ferramentas externas) · na app: Menu → Diagnóstico → Executar testes.

## Estrutura técnica (`src/`)
| Pasta | Módulos |
|---|---|
| `core/` | `types` (modelo/formato), `store` (estado, histórico por partilha estrutural, auto-guardar), `ops` (operações de edição puras), `util` |
| `engine/` | `geom` (matrizes, Bézier, nós), `boolean`, `anim` (interpolação, mola, ciclos, expressões seguras), `scene` (avaliação por quadro, hierarquia, IK, trajetórias), `render` (cena→SVG, efeitos, transições), `bounds`, `color` |
| `rig/` | geração de personagens, ossos/IK, rosto paramétrico, movimentos, poses faciais |
| `io/` | `db` (IndexedDB + alternativa em memória), `assets`, `native` (.vanim), `svgimport`, `export` (PNG-ZIP, vídeo, WebP, SVG animado), `zip`, `audio` (WAV, lip sync) |
| `content/` | biblioteca CC0, modelos, episódio «Perseguição em Tóquio», banda sonora sintetizada |
| `ui/` | Gestor, Estúdio, Canvas, Timeline, Curvas, painéis, assistentes, manual, diagnóstico, preferências |
| `diag/` | testes automáticos, teste de fumo da UI, validação externa, registo de erros |
| `i18n/` | PT (fonte) + EN (dicionário); novos idiomas = novo ficheiro |

## Formato nativo `.vanim` (v1)
gzip de JSON: `{format:"VETORANIMA-PROJECT", version, project, assets:{id:{meta,data}}, library?}`. `project.scenes[].shots[]` → `objects` (hierarquia `parent`, `p` animáveis, `d` dados), `tracks[objeto][prop]={k:[{f,v,i,c,sp}],cycle,expr}`, `ik`, `cam`, `markers`, `trIn`. `parseProject` valida versão/formato e repara dados inconsistentes **reportando cada correção**.

## Decisões de viabilidade (pedido → alternativa)
| Pedido | Realidade | Alternativa / preservado / limitado |
|---|---|---|
| MP4 direto | Depende do `MediaRecorder` do navegador (H.264). Sem WebCodecs+muxer testável neste ambiente. | MP4/WebM em tempo real **se suportado** (detetado e verificado); sempre disponível: ZIP PNG + `audio.wav` + `manifest.json` + `converter.sh/.bat` (FFmpeg) + LEIA-ME. Limitado: gravação em tempo real pode omitir quadros em dispositivos lentos (avisa). |
| Deformação por malha | Custo elevado em ARM modesto e UI de pesos | Morph de caminhos por chaves de forma + controladores + IK. |
| SVG animado universal | SMIL não é suportado por todos os visualizadores | SMIL com diagnóstico das propriedades não animadas **ou** SVG estático + JSON + leitor HTML. |
| Gradientes livres (mesh) | Inexistentes em SVG 1.1/2 nos navegadores | Linear/radial 2–3 cores, padrões e texturas de imagem. |
| OPFS | Não necessário: Blobs do navegador já paginam para disco | IndexedDB (+ memória se indisponível); OPFS só reportado no diagnóstico. |
| Qualquer formato de importação | — | SVG e .vanim; PSD/AI/PDF via conversão para SVG (documentado). |

## Estado (ver relatório em `docs/TEST-REPORT.md`)
Implementado e testado (automático): motor de animação, interpolações, ciclos, expressões, caminhos/nós, booleanas, IK/FK, trajetórias, renderização/transições/modo leve, importação SVG, formato nativo, ZIP/WAV/SVG validados por python3, persistência (guardar/duplicar/versões/recuperação), episódio de 2 min (12 planos, 2017 objetos, 2194 keyframes), fluxos principais da UI (jsdom).
Implementado, parcialmente testado (sem navegador real neste ambiente): gestos táteis reais, MediaRecorder MP4/WebM, WebP animado (multiplexador testado estruturalmente), reprodução de áudio/lip sync (descodificação Web Audio), service worker, desempenho no hardware ARM de referência, Chrome Android.
Não implementado: malhas, pintura raster, PSD/AI/PDF/Lottie, exportação em lote (excluída), troca de FPS/resolução após criar, fontes personalizadas.
