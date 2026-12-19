# Especificação Técnica — Vetorano

## 0.9.0-beta.3

Mantidos `FORMAT_VERSION=2`, o banco `vetoranima` e o mecanismo de compatibilidade que serializa como v1 quando não há `exprOffset` não nulo. O modelo usa IDs, grupos, curvas, texto, marcadores e áudio já aceitos pelo formato. O cache da PWA muda para `vetoranima-vetorano-090b3`. Nenhuma dependência remota foi introduzida em tempo de uso. O arquivo de configuração da lupa usa a preferência opcional `touchLens` no mesmo `va-settings`, com padrão ativo.

> **Data:** 2026-12-18  
> **Base:** inspeção do código e execução local  
> **Arquitetura:** [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md)  
> **Estado e riscos:** [CURRENT_STATE.md](CURRENT_STATE.md)

## 1. Linguagens e tecnologias

| Tecnologia | Versão/configuração observada | Uso efetivo |
|---|---|---|
| TypeScript | 5.9.3 | Maioria do código `src/` |
| TSX | React JSX | Componentes de interface |
| CSS | CSS moderno + Tailwind 4 | Tokens, layout e utilitários |
| JavaScript | Service worker | `public/sw.js` |
| JSON | Metadados, preferências, manifesto, relatórios | Persistência e exports |
| SVG | Formato de apresentação | Renderização, miniaturas e exportação |
| Mermaid | Apenas nesta documentação | Diagramas |

## 2. Frameworks e bibliotecas

### 2.1 Dependências de runtime

| Pacote | Versão declarada | Onde é usado | Observação |
|---|---:|---|---|
| `react` | 19.2.6 | Toda a UI | Confirmado |
| `react-dom` | 19.2.6 | Entrada React | Confirmado |
| `zustand` | ^5.1.0 | `core/store.ts` | Estado global |
| `immer` | ^11.2.15 | Store e operações | Snapshots estruturais |
| `polygon-clipping` | ^0.15.7 | `engine/boolean.ts` | Booleanas poligonais |
| `tailwind-merge` | ^3.4.0 | `utils/cn.ts` | Utilitário não importado pela app |
| `clsx` | ^2.1.1 | `utils/cn.ts` | Utilitário não importado pela app |

### 2.2 Ferramentas de desenvolvimento

| Pacote | Uso |
|---|---|
| Vite 7.3.7 | Dev server e build |
| `@vitejs/plugin-react` | Transformação React |
| `@tailwindcss/vite` | Compilação Tailwind |
| `vite-plugin-singlefile` | Inline de JS/CSS no HTML |
| TypeScript | Type-check estrito |
| jsdom / `@types/jsdom` | Testes com DOM simulado |
| fake-indexeddb | IndexedDB em Node |
| tsx | Execução de testes TypeScript |

**Nota de segurança:** o Vite 7.3.7 está no intervalo afetado por um aviso crítico do servidor de desenvolvimento. A correção disponível no momento da auditoria é 7.3.8. Não foi aplicada nesta missão documental.

## 3. Requisitos de execução

### 3.1 Desenvolvimento

- Node.js e npm.
- Navegador moderno com Pointer Events, ResizeObserver e suporte das APIs usadas.
- Para todas as funcionalidades: IndexedDB, Web Audio, Canvas, CompressionStream, DecompressionStream, Service Worker e MediaRecorder devem estar disponíveis.

O ambiente de auditoria usou Node.js `v20.20.2`.

### 3.2 Produção

- Servidor de ficheiros estáticos ou HTML local.
- HTTPS ou localhost para service worker.
- O HTML único contém JS e CSS inline; os ficheiros públicos são copiados para `dist/`.

### 3.3 Comandos reais

```bash
npm install
npm run dev
npm run build
npm run preview
```

Testes:

```bash
npx tsc --noEmit
npx tsx src/diag/run-node.ts
npx tsx src/diag/smoke-ui.tsx
npx tsx src/diag/external-check.ts
```

Não existem scripts npm `test`, `test:engine` ou `test:ui`, apesar de referências em comentários do código.

## 4. Estrutura de dados principal

As definições estão em [`src/core/types.ts`](src/core/types.ts).

```ts
Project {
  format, version, id, name, category, created, modified,
  fps, width, height, bg,
  scenes: Scene[],
  audio: AudioTrack | null,
  assets: Record<string, AssetMeta>,
  palette: string[],
  meta: { author, license, notes, template? }
}

Scene { id, name, shots: Shot[] }

Shot {
  id, name, dur, bg,
  objects: Obj[],
  tracks: TrackMap,
  ik: IKC[],
  markers: Marker[],
  trIn: Transition,
  cam: Cam,
  guides: Guide[]
}

Obj {
  id, name, type, parent, visible, locked, solo?, blend, role?,
  p: Record<string, any>,
  d: Record<string, any>
}

Track { k: Key[], cycle?, expr?, rel? }
Key { f, v, i, c?, sp? }
```

### 4.1 Tipos de objeto

`group`, `path`, `rect`, `ellipse`, `polygon`, `star`, `text`, `image`, `bone`, `ctrl`, `face`.

### 4.2 Propriedades animáveis

Embora `p` seja genérico, o motor e a UI usam, entre outras:

- transformação: `x`, `y`, `rotation`, `scaleX`, `scaleY`, `skewX`, `px`, `py`;
- aparência: `opacity`, `fill`, `fill2`, `stroke`, `strokeWidth`;
- forma: `w`, `h`, `r`, `rx`, `ry`, `radius`, `sides`, `points`, `inner`, `shape`;
- efeitos: `blur`, `shadow`, `shadowX`, `shadowY`, `shadowBlur`, `glow`, `distort`;
- texto: `fontSize`, `tracking`, `reveal`;
- rosto: `eyeOpen`, `lookX`, `lookY`, `brow`, `viseme`, `smile`, `fs`;
- movimento: `pathPos`;
- câmara: `x`, `y`, `zoom`, `rotation`.

`px` e `py` estão excluídos de animação automática por `NON_ANIM`.

## 5. Sistema de coordenadas e geometria

- Matriz afim 2D: `[a, b, c, d, e, f]`.
- Matriz local: translação → rotação → skew → escala → translação do pivô.
- Coordenadas de cena têm origem no canto superior esquerdo do palco.
- O canvas converte coordenadas de ecrã para cena considerando pan, zoom e rotação da vista.
- A câmara tem matriz própria: centro do palco → rotação inversa → zoom → translação inversa da posição da câmara.
- Caminhos usam nós com posição, alças de entrada/saída e tipo `c`, `s` ou `y`.

### 5.1 Flattening

O motor achata Béziers para polígonos com resolução adaptativa. Booleanas usam flatten com passo 3 e simplificação RDP com tolerência 0,25.

### 5.2 Bounds

`engine/bounds.ts` calcula caixas locais e AABB mundais. Texto usa uma estimativa por número de caracteres, não métricas reais da fonte.

## 6. Motor de animação

### 6.1 Interpolação

- Números: interpolação linear após easing.
- Cores: interpolação RGB.
- Caminhos: interpolação de nós quando ambos têm o mesmo número de nós.
- Outros valores: troca discreta no fim do intervalo.

### 6.2 Easing

- Curvas cúbicas Bézier para `easeIn`, `easeOut`, `easeInOut`, `bezier`.
- `hold` mantém o valor anterior.
- `spring` usa oscilação amortecida com ciclos e damping.

### 6.3 Ciclos

- `loop`: repete o intervalo entre a primeira e a última chave.
- `pingpong`: percorre o intervalo para a frente e para trás.

### 6.4 Expressões

Parser recursivo próprio, com cache. Variáveis: `v`, `t`, `f`, `fps`. Não usa `eval` nem acesso a globais. Resultados não finitos caem no valor base.

## 7. Renderização

- `evalShot` produz `Evald`.
- `contentSVG` serializa objetos, defs, filtros, gradientes e padrões.
- `shotLayer` aplica fundo e câmara.
- `frameSVG` localiza o plano global e compõe transições.
- `buildAnimatedSVG` amostra a animação e gera SMIL.
- `buildSvgPlusData` gera SVG estático, JSON e player HTML.

### 7.1 Modos de qualidade

| Modo | Filtros | Distorção | Playback |
|---|---|---|---|
| `full` | Todos | Sim | Atualização por quadro |
| `balanced` | Todos exceto distorção | Não | Atualização por quadro |
| `light` | Nenhum | Não | Atualização limitada durante playback |

A exportação força `full`.

## 8. Armazenamento

### 8.1 IndexedDB

- Nome da base: `vetoranima`.
- Versão: 1.
- Object stores: `projects`, `meta`, `assets`, `versions`, `recovery`, `library`.
- Chaves de ativos/versões usam prefixo `projectId|`.
- Fallback: Map em memória com `structuredClone`.

### 8.2 localStorage

- Chave: `va-settings`.
- Contém preferências do utilizador.
- Falhas de leitura/escrita são ignoradas.

### 8.3 Cache Storage

- Cache: `vetoranima-v1`.
- Pré-cache de `./`, `index.html`, manifesto e ícone.
- URLs same-origin enviadas pela aplicação após arranque.
- Estratégia cache-first.

## 9. Formatos de ficheiro

### 9.1 `.vanim`

Estrutura:

```json
{
  "format": "VETORANIMA-PROJECT",
  "version": 1,
  "app": "Vetorano",
  "exported": 0,
  "project": {},
  "assets": {},
  "library": []
}
```

O JSON é comprimido com gzip quando `CompressionStream` e `DecompressionStream` existem. Caso contrário, é gravado como JSON puro. A abertura de gzip também exige ambas as APIs nesta implementação. A deteção de gzip usa a assinatura `1f 8b`.

A validação:

- força `format` e `version` atuais;
- cria campos em falta;
- aplica defaults a objetos;
- move objetos com pais inexistentes para a raiz;
- remove tracks órfãs;
- remove IK inválida;
- devolve uma lista de problemas.

Não valida profundamente todos os tipos, textos, cores, IDs ou referências.

### 9.2 SVG

- Importação: subconjunto descrito no manual.
- Exportação estática: SVG 1.1/2 com `viewBox`.
- Exportação animada: SMIL com `animate` e `animateTransform`.
- SVG+dados: SVG com `data-id`, JSON de matrizes e player HTML.

### 9.3 PNG ZIP

ZIP método `store`, sem compressão e sem ZIP64. Inclui PNGs, WAV opcional, manifesto, scripts e LEIA-ME.

### 9.4 WAV

PCM 16 bits, little-endian, mono ou estéreo. Cabeçalho canónico de 44 bytes.

### 9.5 WebP

Frames codificados por Canvas e multiplexados em RIFF com `VP8X`, `ANIM` e `ANMF`.

### 9.6 MP4/WebM

Contentor gerado por MediaRecorder. Codecs são detetados por `isTypeSupported`.

### 9.7 JSON e relatórios

- `manifest.json` de exportação;
- `animation.json` do leitor SVG;
- `vetorano-diagnostico.json`;
- `test-report.json` gerado pelos testes Node.

## 10. APIs do navegador e fallbacks

| API | Uso | Fallback/comportamento |
|---|---|---|
| IndexedDB | Projetos e ativos | Memória |
| localStorage | Preferências | Ignora falhas |
| Service Worker | Offline | App funciona sem cache |
| Cache API | Recursos offline | Sem cache |
| Web Audio | Áudio | Erro comunicado |
| Canvas 2D | Rasterização | Erro/miniatura ausente |
| MediaRecorder | Vídeo | PNG ZIP + FFmpeg |
| CompressionStream e DecompressionStream | Guardar e abrir `.vanim` gzip | Sem qualquer uma das duas: guardar em JSON puro e apresentar erro ao abrir gzip |
| DOMParser | SVG | Necessário para importar/exportar SVG |
| Pointer Events | Canvas/timeline | Necessário para interação |
| ResizeObserver | Layout | Smoke test simula |
| FileReader | Importação | Necessário |
| `showSaveFilePicker` | Apenas diagnóstico | Download via anchor |

## 11. Protocolos e integrações

- Não há API remota, autenticação, OAuth, WebSocket ou backend.
- A integração externa é por ficheiros: SVG, `.vanim`, PNG, WAV, WebP, MP4/WebM e ZIP.
- O service worker comunica com a página por `postMessage({ type: 'precache', urls })`.
- A página usa eventos personalizados `va-cmd` e `va-pen`.

## 12. Build e distribuição

- Entrada: `index.html` → `src/main.tsx`.
- Alias `@` → `src`.
- Tailwind compilado pelo plugin Vite.
- JS e CSS inline por `vite-plugin-singlefile`.
- Build atual: aproximadamente 642,91 kB, 218,17 kB gzip.
- Ficheiros públicos copiados para `dist`.

## 13. Testes

### 13.1 Motor

23 grupos cobrem:

- interpolação, ciclos e expressões;
- cor;
- caminhos e nós;
- booleanas;
- rig, IK e movimento;
- trajetórias;
- renderização e transições;
- importação SVG;
- formato nativo e validação;
- ZIP e WAV;
- lip sync;
- banda sonora;
- episódio demo;
- modelos;
- biblioteca;
- SVG animado e SVG+dados;
- WebP mux;
- persistência;
- desempenho.

### 13.2 UI

27 verificações em jsdom cobrem gestor, estúdio, modos, painéis, timeline, reprodução, diálogos, criação de objetos, caneta, pincel, nós, undo/redo, auto-key, osso, personagem, booleanas, idioma, câmara, modo zen, guardar e recuperar.

### 13.3 Validação externa

- Python `zipfile`: integridade CRC e entradas.
- Python `wave`: parâmetros e duração.
- `xml.etree.ElementTree`: XML SVG.
- Round-trip `.vanim`.

### 13.4 Limitações dos testes

- jsdom não é um browser real.
- Canvas não é rasterizado de forma completa.
- Há verificações tautológicas em `selftests.ts` e `smoke-ui.tsx`.
- Não há testes de segurança, acessibilidade, compatibilidade cruzada ou dispositivos físicos.

## 14. Desempenho observado

No teste de projeto grande (2 000 objetos, 20 000 keyframes):

- avaliação: cerca de 3,9 ms/quadro;
- renderização SVG: cerca de 18,6 ms/quadro;
- contexto: Node 20, hardware do sandbox, qualidade leve.

Estes números não garantem desempenho em dispositivos móveis. A timeline virtualiza linhas, mas a avaliação da cena e a geração de SVG continuam na thread principal.

## 15. Compatibilidade

| Recurso | Impacto se ausente |
|---|---|
| IndexedDB | Dados apenas em memória |
| CompressionStream ou DecompressionStream | `.vanim` em JSON puro; não abre gzip se qualquer uma faltar |
| MediaRecorder | Sem vídeo direto |
| WebP Canvas | Sem exportação WebP |
| SMIL | SVG animado pode não reproduzir |
| Web Audio | Sem áudio/lip sync |
| Service Worker | Sem cache offline |
| Pointer Events | Interação comprometida |
| Canvas | Sem PNG/vídeo/miniaturas |

## 16. Segurança e privacidade

- Não há transmissão de projetos para servidores.
- O diagnóstico exporta dados do dispositivo, não conteúdo dos projetos.
- O log de erros é limitado a 50 entradas e mantido em memória.
- Riscos confirmados: valores de projetos nativos são interpolados em SVG e injetados com `innerHTML` sem sanitização completa.
- O aviso crítico do Vite afeta o servidor de desenvolvimento exposto em rede, não foi explorado nesta auditoria.

## 17. Dívida técnica relevante

- Scripts de teste ausentes no `package.json`.
- Dependências `clsx`/`tailwind-merge` sem uso na aplicação.
- Preferência `previewScale` sem uso.
- Campo `folder` sem implementação.
- Comentários e manual com promessas divergentes do código.
- Uso de `void` para silenciar imports não utilizados.
- Validação de formatos parcial.
- Service worker sem versionamento por release.
- Ausência de testes de browser real.
