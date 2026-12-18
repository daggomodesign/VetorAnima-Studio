# Relatório de testes (executados neste ambiente: Node 20 + jsdom + python3; SEM navegador real, SEM dispositivo Android)

| Suite | Resultado |
|---|---|
| `npx tsx src/diag/run-node.ts` — 23 testes do motor | 23/23 passaram (interpolação/mola/ciclos, expressões, caminhos e nós, booleanas, FK/IK, trajetórias, renderização e transições, importação SVG, formato nativo gzip, reparação de projetos, ZIP/CRC32, WAV, lip sync, banda sonora 120 s, episódio demo 2880 quadros × 12 planos sem NaN, modelos, biblioteca, SVG animado, mux WebP, persistência IndexedDB, projeto grande) |
| `npx tsx src/diag/smoke-ui.tsx` — UI em jsdom | 27/27 verificações (abrir episódio, modos/painéis/timeline/curvas, reprodução, 8 assistentes/diálogos, criar retângulo/elipse/caneta/pincel/osso por gestos de ponteiro, edição de nós, desfazer/refazer, auto-key, inserir personagem + movimento, booleana, idioma EN, câmara, modo zen, guardar/versões/reabrir) |
| Validação EXTERNA (`external-check.ts` + python3) | `zipfile.testzip()` = OK; `wave` lê WAV mono 16 kHz 10 s; 6 SVG (4 animados SMIL, 1 estático, 1 quadro) válidos em `xml.dom.minidom`; `.vanim` abre com `gzip` e JSON |
| Medições (Node, CPU de servidor — NÃO representativas de ARM) | avaliação 2,4 ms/quadro e SVG 9,6 ms para 2000 objetos/20 000 keyframes (modo leve) |
| Build `npm run build` | OK; `dist/index.html` 608 KB (206 KB gzip), sem pedidos externos (só URLs de namespace XML) |

## Não testado (requer navegador/dispositivo real)
Gestos táteis reais e pressão de caneta; MediaRecorder MP4/WebM; descodificação/reprodução de áudio e lip sync com áudio real; decodificação do WebP multiplexado; service worker e instalação PWA; desempenho em ARM64 de 4 GB; Chrome Android vs. desktop; teste offline manual (desligar rede).
## Problemas conhecidos
- A gravação de vídeo é em tempo real; dispositivos lentos omitem quadros (o assistente avisa; PNG é exato).
- Booleanas devolvem polígonos (curvas achatadas); buracos só editáveis como sub-contornos não editáveis por nós.
- Texto em caminho ignora a transformação do caminho de referência; fontes limitadas às do sistema.
- Textos longos de ajuda/hints ainda sem tradução EN (fallback PT); manual em EN é um resumo.
- O desfazer guarda 80 passos por partilha estrutural; projetos enormes aumentam a memória proporcionalmente às edições.
