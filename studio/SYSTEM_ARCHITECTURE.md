# Arquitetura do Sistema — Vetorano

## Fluxo acrescentado na beta.3

`docs/atelier/*.vanim` → `scripts/atelier/compilar.ts` → `src/content/ponto/pranchas.json` → clones independentes via `cloneObjects` → `montarFilme` → projeto comum, sem reprodutor ou formato especial. O áudio WAV é sintetizado na primeira criação da sessão, não na exibição da capa. O dado de áudio imutável pode ser reaproveitado, mas o ID, os metadados e a faixa pertencem à cópia. O guia lê o quadro do próprio projeto via `frameSVG`. O MP4 é um derivado, não é importado pelo editor para simular edição. As gravações passam por uma fila e só o instantâneo efetivamente gravado pode limpar `dirty`.

> **Data:** 2026-12-18  
> **Escopo:** arquitetura real observada no código atual  
> **Documentos relacionados:** [TECHNICAL_SPECIFICATION.md](TECHNICAL_SPECIFICATION.md), [FEATURE_REGISTRY.md](FEATURE_REGISTRY.md), [CURRENT_STATE.md](CURRENT_STATE.md)

## 1. Visão geral

Vetorano é uma aplicação React de página única, compilada por Vite para um HTML único. Não existe backend. O estado do projeto vive em memória durante a edição e é persistido localmente em IndexedDB, com fallback para memória.

A arquitetura divide-se em cinco camadas principais:

1. **Núcleo:** tipos, estado global e operações puras de edição.
2. **Motor:** geometria, animação, avaliação de cena, bounds, cor, booleanas e renderização SVG.
3. **I/O:** persistência, ativos, formato nativo, importação SVG, áudio, ZIP e exportação.
4. **Conteúdo e rig:** modelos, biblioteca, episódio demo, banda sonora e personagens.
5. **Interface:** gestor, estúdio, canvas, timeline, painéis, diálogos, diagnóstico e manual.

```mermaid
flowchart TD
  subgraph UI[Interface React]
    M[Manager]
    S[Studio]
    C[Canvas]
    T[Timeline / Curves]
    P[Painéis]
    W[Diálogos]
  end
  subgraph CORE[Núcleo]
    ST[Zustand Store]
    OP[Operações puras]
    TY[Tipos]
  end
  subgraph ENG[Motor]
    GE[Geometria]
    AN[Animação]
    SC[Avaliação de cena]
    RE[Renderização SVG]
    BO[Booleanas]
  end
  subgraph IO[I/O e persistência]
    DB[(IndexedDB / memória)]
    AS[Ativos]
    NA[.vanim]
    SV[Importador SVG]
    EX[Exportadores]
    AU[Áudio]
  end
  subgraph CONT[Conteúdo]
    PR[Modelos]
    LI[Biblioteca]
    TO[Episódio Tóquio]
    RI[Rig e personagens]
  end
  M --> ST
  S --> ST
  C --> ST
  T --> ST
  P --> ST
  W --> ST
  ST --> OP
  OP --> TY
  OP --> GE
  OP --> AN
  OP --> SC
  C --> SC
  C --> RE
  T --> AN
  EX --> RE
  EX --> SC
  EX --> AU
  EX --> NA
  ST --> DB
  ST --> AS
  W --> EX
  W --> SV
  W --> NA
  PR --> RI
  LI --> RI
  TO --> RI
```

## 2. Organização de diretórios

| Diretório | Responsabilidade |
|---|---|
| `src/core` | Modelo de dados, store Zustand, histórico, autosave e operações de edição |
| `src/engine` | Matemática e motor independentes da interface |
| `src/io` | Persistência, ativos, formatos, importação e exportação |
| `src/rig` | Geração de personagens, movimentos e poses |
| `src/content` | Modelos, biblioteca, episódio e áudio sintetizado |
| `src/ui` | Componentes React e interação |
| `src/diag` | Testes, smoke tests, logs e validação externa |
| `src/i18n` | Tradução PT/EN |
| `src/utils` | Utilitários genéricos de classes |
| `public` | Manifesto, ícone e service worker |

## 3. Pontos de entrada

### 3.1 Entrada web

[`src/main.tsx`](src/main.tsx) monta `App` em React Strict Mode. [`src/App.tsx`](src/App.tsx):

- lê o ecrã e as preferências do store;
- inicializa persistência e log de erros;
- regista o service worker em contextos suportados;
- aplica tema, densidade, tamanho de controlos, ícones e cor de destaque ao `documentElement`;
- escolhe entre `Manager` e `Studio`;
- monta diálogos, menu contextual e toasts.

### 3.2 Entrada de diagnóstico

- [`src/diag/run-node.ts`](src/diag/run-node.ts): executa os testes do motor em Node/jsdom e escreve `test-report.json`.
- [`src/diag/smoke-ui.tsx`](src/diag/smoke-ui.tsx): monta a aplicação em jsdom e simula fluxos principais.
- [`src/diag/external-check.ts`](src/diag/external-check.ts): gera artefactos em `/tmp/va-out` para validação com Python.

## 4. Gestão de estado

O estado global está em [`src/core/store.ts`](src/core/store.ts) e usa Zustand com Immer.

### 4.1 Conteúdo do estado

- ecrã e projeto atual;
- plano, seleção, foco e ferramenta;
- modo, quadro, reprodução, velocidade e intervalo;
- vista, onion skin e snap;
- histórico de undo/redo e etiquetas;
- preferências, painel e timeline;
- seleção de chaves, nós e clips;
- diálogos, menu, toasts e tutorial;
- métricas de renderização.

### 4.2 Atualizações e histórico

- `mutate(label, fn)` cria um novo projeto com Immer e adiciona o snapshot anterior ao histórico.
- `begin/live/end` agrupam gestos contínuos num único passo de histórico.
- `cancel` repõe o snapshot anterior ao gesto.
- O histórico está limitado a 80 entradas.
- `setAutoFreeze(false)` é configurado para permitir mutações controladas.

```mermaid
sequenceDiagram
  participant U as UI
  participant S as Zustand
  participant I as Immer
  participant D as IndexedDB
  U->>S: mutate(label, fn)
  S->>I: produce(project, fn)
  I-->>S: nextProject
  S->>S: push snapshot anterior
  S-->>U: nova renderização
  Note over S,D: subscribe deteta alteração
  S->>D: saveRecovery após autosave
```

### 4.3 Persistência e recuperação

- `saveNow` persiste ativos, miniatura, projeto e recuperação;
- cria versão manual ou automática;
- `initPersistence` observa mudanças no projeto e agenda recuperação;
- `beforeunload` e `visibilitychange` tentam gravar recuperação;
- preferências ficam em `localStorage` (`va-settings`).

## 5. Modelo de dados

As interfaces principais estão em [`src/core/types.ts`](src/core/types.ts).

```mermaid
erDiagram
  PROJECT ||--|{ SCENE : contains
  SCENE ||--|{ SHOT : contains
  SHOT ||--|{ OBJ : contains
  SHOT ||--o{ TRACK : contains
  SHOT ||--o{ IK : contains
  OBJ ||--o{ OBJ : parent
  PROJECT ||--o{ AUDIO_TRACK : has
  PROJECT ||--o{ ASSET_META : references
```

- `Project`: identidade, metadados, FPS, dimensões, cenas, áudio, ativos, paleta.
- `Scene`: nome e planos.
- `Shot`: objetos, tracks, IK, marcadores, transição, câmara e guias.
- `Obj`: `id`, `name`, `type`, `parent`, `visible`, `locked`, `blend`, `p`, `d`.
- `Track`: chaves, ciclo, expressão e flag relativa.
- `Key`: quadro, valor, interpolação, controlos Bézier e mola.
- `Asset`: metadados e data URL.

O modelo é integralmente serializável em JSON. `Map` só aparece no estado avaliado em runtime (`Evald.byId`), não no formato persistido.

## 6. Motor de avaliação e renderização

### 6.1 Avaliação por quadro

[`src/engine/scene.ts`](src/engine/scene.ts) implementa `evalShot`:

1. Cria um nó avaliado para cada objeto.
2. Liga pais e filhos.
3. Avalia propriedades animadas.
4. Aplica seguimento de trajetória.
5. Calcula matrizes locais e mundais.
6. Resolve IK ativa.
7. Recalcula matrizes após IK.
8. Avalia a câmara.

```mermaid
flowchart LR
  A[Shot + quadro + FPS] --> B[evalProps por objeto]
  B --> C[Árvore de objetos]
  C --> D[Seguir trajetória]
  D --> E[Matrizes locais/mundiais]
  E --> F{IK ativa?}
  F -- sim --> G[Resolver IK]
  G --> E
  F -- não --> H[Câmara avaliada]
  H --> I[Evald]
```

### 6.2 Renderização

[`src/engine/render.ts`](src/engine/render.ts) transforma `Evald` em SVG:

- resolve preenchimentos e gradientes;
- gera patterns e texturas;
- aplica contornos e filtros;
- renderiza formas, texto, imagens e rostos;
- respeita visibilidade, bloqueio de renderização por solo e opacidade;
- aplica câmara e transições;
- suporta modos `full`, `balanced` e `light`.

O canvas interativo injeta o SVG com `innerHTML` e adiciona overlays React para seleção, nós, rig, câmara, guias e gestos.

### 6.3 Geometria

[`src/engine/geom.ts`](src/engine/geom.ts) implementa:

- matrizes afins 2D;
- decomposição e inversão;
- caminhos com nós Bézier;
- flattening, bounding boxes e simplificação;
- conversão de formas paramétricas para caminhos;
- edição de nós e alças;
- operações de divisão, junção e inversão;
- largura variável e testes de ponto em polígono.

### 6.4 Animação

[`src/engine/anim.ts`](src/engine/anim.ts) implementa:

- interpolação numérica, cor e forma;
- curvas cúbicas;
- mola;
- ciclos loop/ping-pong;
- expressões com parser próprio, sem `eval`.

### 6.5 Booleanas

[`src/engine/boolean.ts`](src/engine/boolean.ts) usa `polygon-clipping`. Os caminhos são achatados, operados e convertidos novamente em caminhos poligonais. A tolerência predefinida é 0,25 px.

## 7. Operações de edição

[`src/core/ops.ts`](src/core/ops.ts) concentra operações que não dependem da interface:

- criação, seleção, eliminação e duplicação;
- agrupamento, desagrupamento e reparent;
- ordenação;
- conversão para caminho;
- booleanas, alinhamento e distribuição;
- espelhamento e simetria;
- pivôs;
- instanciação de biblioteca;
- movimentação, cópia, colagem e compressão de chaves;
- criação de IK e poses.

A UI chama estas funções dentro de `mutate`, `live` ou operações específicas do store.

## 8. Interface e comunicação

### 8.1 Hierarquia de componentes

```mermaid
flowchart TD
  APP[App] --> M[Manager]
  APP --> S[Studio]
  APP --> D[Dialogs]
  APP --> CM[ContextMenu]
  APP --> TS[Toasts]
  S --> C[Canvas]
  S --> T[Timeline]
  S --> TB[Toolbar]
  S --> CB[ContextBar]
  S --> PP[Painel lateral]
  T --> TR[Transport]
  T --> LV[LayersView]
  T --> CE[CurveEditor]
  T --> TI[TimelineInfo]
  PP --> LP[LayersPanel]
  PP --> PR[PropsPanel]
  PP --> LI[LibraryPanel]
  PP --> RP[RigPanel]
  PP --> CP[CharsPanel]
  PP --> PJ[ProjPanel]
```

### 8.2 Eventos

- Estado global via Zustand.
- Eventos DOM `keydown`, `pointerdown/move/up`, `wheel`, `resize`, `visibilitychange`.
- Eventos personalizados `va-cmd` e `va-pen` para desacoplar atalhos da barra contextual/canvas.
- Callbacks e menus guardam funções no estado, o que exige cuidado ao serializar ou persistir apenas partes do store.

### 8.3 Canvas

[`src/ui/Canvas.tsx`](src/ui/Canvas.tsx) é o componente mais complexo. Combina:

- avaliação da cena;
- injeção de SVG;
- conversão entre coordenadas de ecrã e cena;
- criação de formas, caneta, pincel e ossos;
- seleção, transformação e snapping;
- edição de nós;
- overlays de rig, câmara, guias e onion skin;
- gestos de pan, zoom e rotação.

## 9. Persistência

[`src/io/db.ts`](src/io/db.ts) abstrai IndexedDB e memória através de uma interface `KV`.

| Object store | Conteúdo | Chave |
|---|---|---|
| `projects` | Projetos completos | ID do projeto |
| `meta` | Índice do gestor | ID do projeto |
| `assets` | Ativos com data URL | `projectId|assetId` |
| `versions` | Pontos de restauro | `projectId|timestamp|suffix` |
| `recovery` | Snapshot de recuperação | ID do projeto |
| `library` | Biblioteca do utilizador | ID do item |

O fallback em memória usa `structuredClone` e perde os dados ao recarregar.

## 10. Formatos e exportação

[`src/io/export.ts`](src/io/export.ts) implementa:

- sequência PNG em ZIP;
- áudio WAV alinhado;
- manifesto JSON e scripts FFmpeg;
- vídeo MP4/WebM em tempo real;
- WebP animado com multiplexador próprio;
- SVG SMIL;
- SVG estático + JSON + leitor HTML;
- projeto nativo `.vanim`;
- verificação superficial do blob produzido.

[`src/io/native.ts`](src/io/native.ts) define o formato nativo e a validação/reparação. [`src/io/svgimport.ts`](src/io/svgimport.ts) converte SVG para o modelo interno.

## 11. Conteúdo e rig

- [`src/rig/characters.ts`](src/rig/characters.ts): geração de personagens, movimentos, captura de animação e poses faciais.
- [`src/content/projects.ts`](src/content/projects.ts): projetos em branco, presets e modelos.
- [`src/content/library.ts`](src/content/library.ts): biblioteca CC0 e miniaturas SVG.
- [`src/content/tokyo.ts`](src/content/tokyo.ts): episódio demo de 12 planos.
- [`src/content/soundtrack.ts`](src/content/soundtrack.ts): banda sonora WAV sintetizada.

## 12. Dependências e direção das importações

| Dependência | Uso real |
|---|---|
| React/React DOM | Interface e renderização de componentes |
| Zustand | Estado global |
| Immer | Atualizações imutáveis e partilha estrutural |
| `polygon-clipping` | Operações booleanas |
| Tailwind CSS | Utilitários e compilação CSS |
| Vite | Desenvolvimento e build |
| `vite-plugin-singlefile` | HTML único |
| jsdom/fake-indexeddb/tsx | Testes fora do navegador |
| clsx/tailwind-merge | Apenas em `src/utils/cn.ts`, que não é importado pela aplicação |

A direção desejada é: `ui → core/io/content`, `core → engine`, `engine → core/types/util`. Existem alguns imports de conteúdo/rig dentro da UI e imports de I/O no store, mas não há ciclos destrutivos confirmados.

## 13. APIs do navegador

- IndexedDB, com fallback em memória;
- localStorage para preferências;
- Service Worker e Cache API para offline;
- Web Audio API para descodificação, reprodução e exportação WAV;
- Canvas 2D para rasterização e miniaturas;
- MediaRecorder e `captureStream` para vídeo;
- CompressionStream/DecompressionStream para gzip;
- DOMParser para SVG;
- Pointer Events para interação;
- ResizeObserver para layout;
- FileReader, Blob, URL e download via anchor;
- Clipboard não é usado; copiar/colar chaves vive no estado da sessão.

## 14. Tratamento de erros

- Toasts para erros de guardar, abrir, importar, áudio e exportação.
- Diálogo de diagnóstico com log em memória de erros e promessas rejeitadas.
- `parseProject` rejeita formato/versão inválidos e devolve problemas reparados.
- `verifyBlob` tenta validar o contentor antes do download automático.
- Muitos caminhos de service worker e compatibilidade falham silenciosamente para permitir funcionamento reduzido.

## 15. Build e distribuição

[`vite.config.ts`](vite.config.ts) usa React, Tailwind e `viteSingleFile`. O resultado é:

- `dist/index.html` com JS e CSS inline;
- `dist/sw.js`;
- `dist/manifest.webmanifest`;
- `dist/icon.svg`.

A aplicação pode ser servida como site estático. O service worker só é registado em HTTPS ou localhost.

## 16. Constraints e trade-offs observados

- SVG é usado como formato de apresentação, o que simplifica exportação mas limita algumas operações gráficas.
- A cena é avaliada na thread principal; não há Web Workers para renderização.
- O histórico guarda snapshots completos do projeto, embora Immer permita partilha estrutural.
- A exportação de vídeo é em tempo real, não determinística.
- O formato nativo é versionado, mas não existem migrações para versões anteriores.
- A persistência é local e single-device; não há sincronização.
- O rig é propositadamente limitado a hierarquia, FK e IK de dois ossos.

## 17. Riscos arquiteturais confirmados

- Interpolação de valores em SVG e uso de `innerHTML` sem sanitização completa de projetos `.vanim`.
- Service worker cache-first com nome de cache fixo, podendo servir versões antigas.
- Validação incompleta de projetos nativos.
- Acoplamento entre estado de reprodução e valores capturados no início do efeito.
- Defeitos de preservação de referências em duplicação/desagrupamento.
- Testes com verificações tautológicas e ausência de browser real.

Estes riscos são detalhados em [CURRENT_STATE.md](CURRENT_STATE.md).
