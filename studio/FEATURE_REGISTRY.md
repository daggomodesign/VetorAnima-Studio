# Registo de Funcionalidades — Vetorano

## Adendo 0.9.0-beta.3

| Função | Implementação | Evidência |
|---|---|---|
| Curta nativo por cópia, 12º modelo | `content/projects.ts`, `content/ponto/filme.ts`, `ui/Welcome.tsx` | `validation/curta.json` |
| Guia com 25 pontos de estudo na cópia | `ui/StudyGuide.tsx`, `content/ponto/guia.ts` | `scripts/test-beta3.mjs` |
| Lupa opcional de toque, caneta e pinça | `ui/Canvas.tsx`, `ui/Settings.tsx` | `validation/atelier/lupa-em-uso.png` |
| Agrupamento de irmãos e gravação serial | `core/ops.ts`, `core/store.ts` | `test-report.json`, `ENTREGA.md` |

Os caminhos de implementação são relativos a `src/`. O inventário abaixo é histórico.

> **Data:** 2026-12-18  
> **Critério:** inventário do código e dos comportamentos observáveis, não de intenções históricas  
> **Manual de utilização:** [PRODUCT_MANUAL.md](PRODUCT_MANUAL.md)  
> **Defeitos e evidências:** [CURRENT_STATE.md](CURRENT_STATE.md)

## 1. Classificações de estado

| Classificação | Significado |
|---|---|
| **Funcional e verificada** | Existe código de produção e foi verificada por teste automatizado, reprodução ou validação externa. |
| **Implementada, mas não verificada** | Existe implementação completa aparente, mas não foi executada num ambiente real suficiente. |
| **Parcialmente implementada** | Funciona para um subconjunto documentado de entradas ou formatos. |
| **Implementada com defeitos** | Existe e foi confirmada, mas há um comportamento incorreto ou perda de integridade. |
| **Apenas interface visual** | Há controlo ou representação visual sem efeito funcional confirmado. |
| **Não implementada** | Não existe capacidade equivalente no código. |
| **Estado desconhecido** | Não há evidência suficiente para classificar. |

## 2. Resumo executivo

| Área | Estado geral |
|---|---|
| Gestor, persistência e versões | Funcional, com riscos de falha silenciosa e recuperação |
| Desenho vetorial e nós | Funcional no núcleo; algumas operações com defeitos |
| Animação e timeline | Funcional, com defeito confirmado no arrasto de chaves |
| Rig e personagens | Funcional para o modelo simplificado; defeito ao desagrupar ossos com IK |
| Importação SVG | Parcial |
| Exportação | Amplamente implementada; vídeo/WebP/SMIL dependem do navegador |
| Offline | Implementado, não validado em browser real |
| Documentação e diagnóstico | Funcionais |

## 3. Inventário detalhado

### F-001 — Gestor de projetos

- **Finalidade:** listar, abrir e gerir projetos locais.
- **Localização/acesso:** `src/ui/Manager.tsx`; ecrã inicial.
- **Funcionamento:** lê metadados de IndexedDB, ordena por modificação e apresenta cartões com miniatura, duração, resolução, categoria e tamanho.
- **Entradas:** projetos persistidos.
- **Processamento:** `listProjects`, `loadProject`, `openProject`.
- **Resultados:** projeto aberto no estúdio ou estado vazio.
- **Componentes/dependências:** React, Zustand, `io/db`, `io/assets`.
- **Estados:** vazio, carregado, ocupado, erro, armazenamento em memória.
- **Limitações/problemas:** sem pastas; sem ordenação personalizada; fallback em memória pode perder dados.
- **Estado:** **Funcional e verificada** pelo smoke test.

### F-002 — Pesquisa e filtragem de projetos

- **Finalidade:** encontrar projetos por nome e categoria.
- **Localização/acesso:** `Manager.tsx`; barra de pesquisa e chips.
- **Entradas:** texto e categoria.
- **Processamento:** filtro local sobre metadados.
- **Resultados:** lista filtrada.
- **Dependências:** estado local do componente.
- **Limitações:** não pesquisa conteúdo, autor ou notas.
- **Estado:** **Implementada, mas não verificada** em browser real.

### F-003 — Assistente de novo projeto

- **Finalidade:** criar projeto com nome, categoria, formato, FPS e modelo.
- **Localização/acesso:** `src/ui/Wizards.tsx`, `NewProjectWizard`.
- **Entradas:** nome, categoria, preset, FPS, template.
- **Processamento:** `blankProject` ou `createFromTemplate`, seguido de persistência.
- **Resultados:** novo projeto aberto.
- **Dependências:** `content/projects`, `io/db`.
- **Estados:** passo 1/2, ocupado, erro.
- **Limitações:** formato/FPS do modelo substituem as escolhas iniciais.
- **Estado:** **Funcional e verificada** pelo smoke test de abertura do diálogo e pelos testes dos modelos.

### F-004 — Modelos editáveis

- **Finalidade:** disponibilizar pontos de partida reais.
- **Localização/acesso:** `src/content/projects.ts`, gestor e assistente.
- **Entradas:** ID do modelo.
- **Processamento:** geração de objetos, tracks, rig e metadados.
- **Resultados:** `Project` editável.
- **Dependências:** `rig/characters`, `content/tokyo`, `content/soundtrack`.
- **Modelos:** branco, vertical, caminhada, bola, explicativo, lip sync, cidade e Tóquio.
- **Limitações:** não existe editor de modelos nem criação de templates pela UI.
- **Estado:** **Funcional e verificada**; todos os modelos passam validação e renderização.

### F-005 — Duplicar, renomear, categorizar e eliminar projetos

- **Finalidade:** administrar projetos no gestor.
- **Localização/acesso:** `Manager.tsx`.
- **Entradas:** metadados/projeto e confirmações.
- **Processamento:** `saveProject`, `copyAssets`, `updateMeta`, `deleteProject`.
- **Resultados:** cópia, alteração ou remoção.
- **Dependências:** IndexedDB, `prompt`/`confirm`.
- **Limitações:** eliminação é definitiva; não há lixo reciclável.
- **Estado:** **Implementada, mas não verificada** integralmente em browser real.

### F-006 — Importação de SVG

- **Finalidade:** converter SVG em objetos editáveis.
- **Localização/acesso:** `src/io/svgimport.ts`, `ImportWizard`, biblioteca.
- **Entradas:** texto SVG.
- **Processamento:** parsing DOM, estilos, transforms, paths, gradientes, texto e imagens data URL.
- **Resultados:** objetos, avisos, dimensões e ativos.
- **Dependências:** DOMParser, motor geométrico.
- **Estados:** válido, parcial com avisos, inválido.
- **Limitações:** sem filtros, masks, clips, patterns, markers, CSS complexo ou imagens externas; texto perde formatação rica.
- **Estado:** **Parcialmente implementada**; verificada num caso de teste.

### F-007 — Importação de projeto nativo `.vanim`

- **Finalidade:** reabrir projetos Vetorano.
- **Localização/acesso:** `src/io/native.ts`, `ImportWizard`.
- **Entradas:** bytes gzip ou JSON.
- **Processamento:** descompressão, parsing, validação de formato/versão e reparação.
- **Resultados:** projeto com novo ID e ativos registados.
- **Dependências:** CompressionStream, IndexedDB.
- **Limitações:** validação estrutural incompleta; não há migrações.
- **Estado:** **Funcional e verificada** para ida e volta e rejeição de formato/versão.

### F-008 — Guardar, autosave e recuperação

- **Finalidade:** preservar o trabalho e recuperar após interrupção.
- **Localização/acesso:** `src/core/store.ts`, `src/io/db.ts`, `RecoveryWizard`.
- **Entradas:** alterações no projeto, preferências de autosave.
- **Processamento:** persistência de projeto/ativos/miniatura e snapshot de recuperação.
- **Resultados:** projeto guardado e recuperável.
- **Dependências:** IndexedDB, Canvas para miniatura.
- **Estados:** limpo, sujo, a guardar, guardado, erro.
- **Limitações/problemas:** `beforeunload` não aguarda gravação; sair pode falhar silenciosamente; recuperação pode ficar obsoleta.
- **Estado:** **Implementada com defeitos**.

### F-009 — Histórico, versões e pontos de restauro

- **Finalidade:** desfazer/refazer e restaurar estados.
- **Localização/acesso:** `core/store.ts`, `io/db.ts`, `TimelineInfo.tsx`, `RecoveryWizard`.
- **Entradas:** operações de edição e comandos de guardar.
- **Processamento:** snapshots Immer, versions em IndexedDB, poda de versões automáticas.
- **Resultados:** undo/redo e lista de versões.
- **Dependências:** Immer, IndexedDB.
- **Limitações:** histórico apenas na sessão; versões ocupam projeto completo; restaurar não limpa recuperação antiga.
- **Estado:** **Funcional e verificada** no núcleo; restauro completo não verificado em browser real.

### F-010 — Preferências, tema, densidade e idioma

- **Finalidade:** adaptar a interface e o comportamento.
- **Localização/acesso:** `src/ui/Settings.tsx`, `core/store.ts`, `src/index.css`, `src/i18n`.
- **Entradas:** seleções do utilizador.
- **Processamento:** gravação em localStorage e aplicação de variáveis CSS/idioma.
- **Resultados:** interface adaptada.
- **Dependências:** localStorage, dicionário PT/EN.
- **Limitações:** inglês tem manual resumido; `previewScale` não é usado.
- **Estado:** **Funcional e verificada** para tema/idioma no smoke test.

### F-011 — Diagnóstico e relatório técnico

- **Finalidade:** expor compatibilidade, armazenamento, desempenho, testes e erros.
- **Localização/acesso:** `src/ui/Diagnostics.tsx`, `src/diag`.
- **Entradas:** estado da aplicação e APIs do navegador.
- **Processamento:** deteção de features, benchmark, execução de testes e exportação JSON.
- **Resultados:** relatório e diagnóstico visual.
- **Dependências:** todas as APIs verificadas.
- **Limitações:** benchmark simplificado; relatório não contém conteúdo dos projetos.
- **Estado:** **Funcional e verificada** para abertura; resultados dependem do browser.

### F-012 — Funcionamento offline e service worker

- **Finalidade:** permitir uso após primeiro carregamento.
- **Localização/acesso:** `src/App.tsx`, `public/sw.js`, manifesto.
- **Entradas:** URL same-origin e contexto seguro.
- **Processamento:** registo, pré-cache e cache-first.
- **Resultados:** app e recursos locais em cache.
- **Dependências:** Service Worker, Cache API.
- **Limitações/problemas:** cache fixo pode servir versões antigas; falhas de pré-cache são silenciosas.
- **Estado:** **Implementada, mas não verificada** em browser real.

### F-013 — Criação de formas paramétricas

- **Finalidade:** desenhar retângulos, elipses, polígonos e estrelas.
- **Localização/acesso:** `src/ui/Canvas.tsx`, `engine/scene.ts`, `engine/geom.ts`.
- **Entradas:** arrasto, Shift, opções de preenchimento/contorno.
- **Processamento:** criação de objeto e atualização de dimensões/raio.
- **Resultados:** objeto selecionado.
- **Dependências:** Pointer Events, Immer.
- **Estados:** arrasto, toque simples, cancelado.
- **Estado:** **Funcional e verificada** para retângulo e elipse; polígono/estrela verificados estaticamente.

### F-014 — Ferramenta Linha

- **Finalidade:** criar linhas retas.
- **Localização/acesso:** `Canvas.tsx`.
- **Entradas:** arrasto.
- **Processamento:** caminho de dois nós.
- **Resultados:** caminho aberto.
- **Problema confirmado:** toque simples não aplica o comprimento predefinido porque a verificação de tamanho exige menos de dois pontos, mas o caminho já tem dois.
- **Estado:** **Implementada com defeitos**.

### F-015 — Caneta Bézier

- **Finalidade:** criar caminhos com nós e alças.
- **Localização/acesso:** `Canvas.tsx`, `engine/geom.ts`.
- **Entradas:** cliques, arrastes, fecho/conclusão/cancelamento.
- **Processamento:** criação de nós, alças simétricas e recenter do caminho.
- **Resultados:** caminho aberto/fechado editável.
- **Dependências:** eventos `va-pen`, geometria.
- **Estado:** **Funcional e verificada** pelo smoke test.

### F-016 — Pincel e Tinta

- **Finalidade:** criar traços vetoriais livres.
- **Localização/acesso:** `Canvas.tsx`, `engine/geom.ts`.
- **Entradas:** pontos, pressão, largura.
- **Processamento:** RDP, ajuste Bézier, recenter e largura variável.
- **Resultados:** caminho de traço.
- **Limitações:** pressão só disponível em dispositivos compatíveis; não é pintura raster.
- **Estado:** **Funcional e verificada** para pincel; Tinta não verificada em caneta real.

### F-017 — Edição de nós

- **Finalidade:** alterar geometria de caminhos.
- **Localização/acesso:** `Canvas.tsx`, `Props.tsx` (`NodeBar`), `engine/geom.ts`.
- **Entradas:** seleção de nós/alças e comandos.
- **Processamento:** mover, dividir, remover, fechar, unir, simplificar e inverter.
- **Resultados:** caminho modificado.
- **Limitações/problemas:** unir caminhos pode deixar referências IK/órfãs; `Del` não remove nós diretamente.
- **Estado:** **Implementada com defeitos**; operações básicas verificadas.

### F-018 — Texto vetorial

- **Finalidade:** criar texto editável e animável.
- **Localização/acesso:** `Canvas.tsx`, `Props.tsx`, `engine/render.ts`.
- **Entradas:** conteúdo, fonte, tamanho, alinhamento, negrito, tracking, reveal, caminho.
- **Processamento:** criação de objeto `text` e renderização SVG.
- **Resultados:** texto multilineha ou em caminho.
- **Limitações:** fontes do sistema; texto em caminho ignora transformação do caminho.
- **Estado:** **Parcialmente implementada**.

### F-019 — Conta-gotas

- **Finalidade:** recolher e reutilizar cores.
- **Localização/acesso:** `Canvas.tsx`.
- **Entradas:** clique num objeto e seleção opcional.
- **Processamento:** leitura do preenchimento avaliado.
- **Resultados:** cor na ferramenta e/ou seleção.
- **Limitações:** não recolhe gradientes ou padrões como tais.
- **Estado:** **Implementada, mas não verificada** em browser real.

### F-020 — Seleção, caixa e laço

- **Finalidade:** selecionar objetos no canvas.
- **Localização/acesso:** `Canvas.tsx`.
- **Entradas:** ponteiro, Shift, duplo clique.
- **Processamento:** picking por `data-id`, AABB, teste de centro no laço e foco de grupo.
- **Resultados:** seleção e foco.
- **Limitações:** laço usa centro do AABB, não a geometria exata.
- **Estado:** **Funcional e verificada** no fluxo básico.

### F-021 — Transformação de objetos

- **Finalidade:** mover, escalar e rodar.
- **Localização/acesso:** `Canvas.tsx`, `Props.tsx`.
- **Entradas:** arraste de alças, valores numéricos, auto-key.
- **Processamento:** conversão de coordenadas, matrizes e `setProp`.
- **Resultados:** transformação no quadro atual.
- **Dependências:** geometria, tracks.
- **Estado:** **Funcional e verificada** indiretamente pelo smoke test e operações do motor.

### F-022 — Grelha, guias, réguas e snapping

- **Finalidade:** melhorar precisão de posicionamento.
- **Localização/acesso:** `Canvas.tsx`, `Studio.tsx`.
- **Entradas:** configuração, arraste de guias e objetos.
- **Processamento:** snap de grelha, guias inteligentes e guias manuais.
- **Resultados:** posição ajustada e linhas de referência.
- **Limitações:** guias inteligentes usam AABB; réguas só com rotação de vista zero.
- **Estado:** **Implementada, mas não verificada** em browser real.

### F-023 — Painel de camadas e hierarquia

- **Finalidade:** organizar e selecionar objetos.
- **Localização/acesso:** `src/ui/Panels.tsx`, `LayersPanel`.
- **Entradas:** seleção e comandos.
- **Processamento:** árvore invertida, visibilidade, bloqueio, solo, ordem e nomes.
- **Resultados:** hierarquia gerida.
- **Limitações:** sem drag-and-drop de reordenação.
- **Estado:** **Funcional e verificada** no smoke test de painéis.

### F-024 — Agrupar, desagrupar e reparent

- **Finalidade:** estruturar transformações hierárquicas.
- **Localização/acesso:** `core/ops.ts`, `Panels.tsx`, atalhos.
- **Entradas:** IDs, novo pai.
- **Processamento:** grupos, decomposição de matrizes e reposicionamento.
- **Resultados:** nova hierarquia.
- **Problemas:** desagrupar osso com IK deixa constraint inválida; agrupar só reúne objetos com o mesmo pai do primeiro.
- **Estado:** **Implementada com defeitos**.

### F-025 — Preenchimentos

- **Finalidade:** aplicar cor, gradientes, padrões e texturas.
- **Localização/acesso:** `Props.tsx`, `engine/render.ts`, `engine/color.ts`.
- **Entradas:** tipo, cores, ângulo, padrão, escala, ativo.
- **Processamento:** geração de defs SVG e referências.
- **Resultados:** preenchimento renderizado.
- **Limitações:** sem mesh; textura de imagem com controle limitado.
- **Estado:** **Funcional e verificada** estaticamente e por testes de renderização.

### F-026 — Contornos

- **Finalidade:** controlar espessura, cor, pontas, junções, tracejado e largura variável.
- **Localização/acesso:** `Props.tsx`, `engine/render.ts`.
- **Entradas:** parâmetros de stroke.
- **Processamento:** atributos SVG e polígono de largura variável.
- **Resultados:** contorno renderizado.
- **Estado:** **Implementada, mas não verificada** integralmente em browser real.

### F-027 — Efeitos e modos de mistura

- **Finalidade:** aplicar blur, sombra, brilho, distorção e blend.
- **Localização/acesso:** `Props.tsx`, `engine/render.ts`.
- **Entradas:** parâmetros animáveis e cores.
- **Processamento:** filtros SVG e `mix-blend-mode`.
- **Resultados:** efeito visual.
- **Limitações:** filtros são caros; distorção só full; exportação força full.
- **Estado:** **Funcional e verificada** para presença/ausência de filtros no teste de renderização.

### F-028 — Operações booleanas

- **Finalidade:** unir, subtrair, intersectar e excluir formas.
- **Localização/acesso:** `core/ops.ts`, `engine/boolean.ts`, `Props.tsx`.
- **Entradas:** dois ou mais caminhos/formas.
- **Processamento:** flatten, `polygon-clipping`, RDP e recenter.
- **Resultados:** novo caminho; fontes ocultas.
- **Limitações:** resultado poligonal; aproximação de curvas.
- **Estado:** **Funcional e verificada** pelos testes de área e smoke test.

### F-029 — Alinhar, distribuir, espelhar e simetria

- **Finalidade:** ajustar composição.
- **Localização/acesso:** `Props.tsx`, `core/ops.ts`.
- **Entradas:** seleção, referência e eixo.
- **Processamento:** AABB e transformações.
- **Resultados:** objetos alinhados/distribuídos/espelhados.
- **Problemas:** simetria de objetos animados não ajusta as tracks da cópia.
- **Estado:** **Implementada com defeitos** para simetria animada; alinhamento implementado.

### F-030 — Câmara do plano

- **Finalidade:** enquadrar e animar a vista da cena.
- **Localização/acesso:** `Canvas.tsx`, `Props.tsx`, `engine/render.ts`.
- **Entradas:** posição, zoom, rotação e keyframes.
- **Processamento:** tracks `camera` e matriz de câmara.
- **Resultados:** enquadramento renderizado.
- **Estado:** **Funcional e verificada** para alças e avaliação; animação real não verificada em browser.

### F-031 — Cenas, planos e transições

- **Finalidade:** organizar narrativa e ritmo.
- **Localização/acesso:** `Panels.tsx`, `Props.tsx`, `engine/scene.ts`, `engine/render.ts`.
- **Entradas:** criação, duplicação, reordenação, duração, fundo e transição.
- **Processamento:** `flatShots`, `locate` e composição de transições.
- **Resultados:** episódio ordenado.
- **Problemas:** duplicar plano não remapeia `follow`/`text.onPath`.
- **Estado:** **Implementada com defeitos**.

### F-032 — Keyframes, auto-key e chave de pose

- **Finalidade:** definir animação de propriedades.
- **Localização/acesso:** `core/ops.ts`, `engine/anim.ts`, timeline e propriedades.
- **Entradas:** quadro, valor, interpolação.
- **Processamento:** `setKey`, `toggleKey`, `keyPose`.
- **Resultados:** tracks editáveis.
- **Estado:** **Funcional e verificada**.

### F-033 — Timeline e edição de chaves

- **Finalidade:** visualizar e editar animação.
- **Localização/acesso:** `src/ui/Timeline.tsx`, `tlModel.ts`.
- **Entradas:** seleção, arraste, comandos e filtros.
- **Processamento:** árvore virtualizada, células de chave e operações.
- **Resultados:** chaves modificadas e playhead posicionado.
- **Problema confirmado:** arrasto aplica o deslocamento total a uma seleção já deslocada, causando deriva.
- **Estado:** **Implementada com defeitos**.

### F-034 — Editor de curvas

- **Finalidade:** ajustar valores e tangentes Bézier.
- **Localização/acesso:** `src/ui/Curves.tsx`.
- **Entradas:** canais numéricos, pontos e alças.
- **Processamento:** amostragem de tracks, normalização e edição de keys.
- **Resultados:** curvas modificadas.
- **Limitações:** apenas valores numéricos; não mostra cores/formas.
- **Estado:** **Implementada, mas não verificada** em browser real.

### F-035 — Ciclos e expressões

- **Finalidade:** gerar movimento procedural.
- **Localização/acesso:** `engine/anim.ts`, `Timeline.tsx`.
- **Entradas:** loop/ping-pong e expressão.
- **Processamento:** `cycleFrame`, parser seguro e avaliação.
- **Resultados:** valores procedurais por quadro.
- **Estado:** **Funcional e verificada** para loop, ping-pong e expressões.

### F-036 — Reprodução, intervalo, velocidade e onion skin

- **Finalidade:** pré-visualizar animação.
- **Localização/acesso:** `Studio.tsx`, `Timeline.tsx`, `Canvas.tsx`.
- **Entradas:** playing, speed, loopMode, range, playScope, onion.
- **Processamento:** requestAnimationFrame, relógio, áudio e renders.
- **Resultados:** reprodução no plano/episódio.
- **Problemas:** parâmetros alterados durante playback não atualizam o efeito em curso; áudio ausente em ping-pong.
- **Estado:** **Implementada com defeitos**.

### F-037 — Seguir trajetória

- **Finalidade:** mover objetos ao longo de caminhos.
- **Localização/acesso:** `engine/scene.ts`, `Props.tsx`.
- **Entradas:** caminho, `pathPos`, orientação.
- **Processamento:** flatten e interpolação por comprimento.
- **Resultados:** posição e rotação calculadas.
- **Estado:** **Funcional e verificada**.

### F-038 — Ossos e FK

- **Finalidade:** criar hierarquias articuladas.
- **Localização/acesso:** `Canvas.tsx`, `Panels.tsx`, `core/ops.ts`.
- **Entradas:** arrasto, comprimento, rotação e pai.
- **Processamento:** objetos `bone` com transformação hierárquica.
- **Resultados:** esqueleto editável.
- **Estado:** **Funcional e verificada** no smoke test.

### F-039 — IK de dois ossos

- **Finalidade:** apontar uma cadeia para um controlador.
- **Localização/acesso:** `engine/scene.ts`, `Panels.tsx`.
- **Entradas:** upper, lower, target, bend, on.
- **Processamento:** solução trigonométrica e recálculo de matrizes.
- **Resultados:** rotações dos dois ossos.
- **Limitações:** apenas dois ossos; alcance limitado pelo comprimento.
- **Estado:** **Funcional e verificada** pelo teste de IK.

### F-040 — Geração de personagens

- **Finalidade:** inserir personagens com rig completo.
- **Localização/acesso:** `src/rig/characters.ts`, `Panels.tsx`, biblioteca.
- **Entradas:** estilo e escala.
- **Processamento:** criação de grupos, ossos, formas, controladores e IK.
- **Resultados:** personagem editável.
- **Estado:** **Funcional e verificada** para todos os estilos no teste de biblioteca/modelos.

### F-041 — Movimentos e presets

- **Finalidade:** reutilizar animações de personagem.
- **Localização/acesso:** `rig/characters.ts`, `CharsPanel`, biblioteca.
- **Entradas:** movimento, quadro inicial, repetição.
- **Processamento:** aplicação por papel, captura e persistência.
- **Resultados:** tracks nos ossos.
- **Estado:** **Funcional e verificada** para caminhada/corrida e captura.

### F-042 — Rosto, poses e visemas

- **Finalidade:** controlar expressão e boca.
- **Localização/acesso:** `engine/render.ts`, `rig/characters.ts`, `Props.tsx`, `CharsPanel`.
- **Entradas:** eyeOpen, lookX/Y, brow, smile, viseme, fs.
- **Processamento:** keyframes e renderização facial SVG.
- **Resultados:** expressão animada.
- **Estado:** **Funcional e verificada** no modelo e poses; expressão visual não validada em browser real.

### F-043 — Lip sync automática

- **Finalidade:** gerar visemas a partir de áudio.
- **Localização/acesso:** `src/io/audio.ts`, `CharsPanel`.
- **Entradas:** áudio, FPS, offset e duração.
- **Processamento:** RMS, cruzamentos por zero, limiares e suavização.
- **Resultados:** chaves hold de visema.
- **Limitações:** heurística, não reconhecimento fonético.
- **Estado:** **Funcional e verificada** com sinal sintético.

### F-044 — Áudio do projeto

- **Finalidade:** sincronizar uma faixa de áudio.
- **Localização/acesso:** `Panels.tsx`, `Timeline.tsx`, `io/audio.ts`, `Studio.tsx`.
- **Entradas:** ficheiro, offset, volume, mute.
- **Processamento:** data URL, descodificação Web Audio, reprodução e onda.
- **Resultados:** áudio no projeto e exports.
- **Limitações:** uma faixa; sem automação; sem scrub audio.
- **Estado:** **Implementada, mas não verificada** em browser real.

### F-045 — Biblioteca local

- **Finalidade:** reutilizar objetos, personagens, poses, movimentos e efeitos.
- **Localização/acesso:** `src/content/library.ts`, `src/ui/Library.tsx`, `io/db.ts`.
- **Entradas:** pesquisa, categoria, seleção e comandos.
- **Processamento:** instanciação com novos IDs, aplicação de presets e persistência.
- **Resultados:** itens editáveis no plano.
- **Estado:** **Funcional e verificada** para itens, miniaturas e clonagem.

### F-046 — Exportação de sequência PNG

- **Finalidade:** produzir saída exata quadro a quadro.
- **Localização/acesso:** `src/io/export.ts`, `ExportWizard`.
- **Entradas:** âmbito, resolução, FPS, áudio, transições.
- **Processamento:** SVG → Canvas → PNG → ZIP, WAV e manifesto.
- **Resultados:** pacote ZIP.
- **Limitações:** memória elevada; sem ZIP64; rasterização depende do browser.
- **Estado:** **Funcional e verificada** estruturalmente; PNG real não rasterizado em jsdom.

### F-047 — Exportação MP4/WebM

- **Finalidade:** gravar vídeo no navegador.
- **Localização/acesso:** `io/export.ts`, `ExportWizard`.
- **Entradas:** codec suportado, canvas stream, áudio.
- **Processamento:** MediaRecorder em tempo real.
- **Resultados:** ficheiro de vídeo.
- **Limitações:** pode omitir quadros; requer suporte de codec; não testado em browser real.
- **Estado:** **Implementada, mas não verificada**.

### F-048 — WebP animado

- **Finalidade:** exportar animação WebP.
- **Localização/acesso:** `io/export.ts`.
- **Entradas:** frames WebP, dimensões e duração.
- **Processamento:** Canvas `toBlob` e multiplexador RIFF/ANMF próprio.
- **Resultados:** WebP animado sem áudio.
- **Limitações:** suporte de codificação; descodificação real não verificada.
- **Estado:** **Implementada, mas não verificada**; estrutura testada.

### F-049 — SVG animado SMIL

- **Finalidade:** exportar animação vetorial.
- **Localização/acesso:** `io/export.ts`.
- **Entradas:** plano, amostragem, tracks.
- **Processamento:** amostragem por quadro e geração de `animate`/`animateTransform`.
- **Resultados:** SVG XML.
- **Limitações:** só transformações, opacidade e cores sólidas; sem transições entre planos.
- **Estado:** **Parcialmente implementada**; XML e estruturas verificados.

### F-050 — SVG + dados + leitor HTML

- **Finalidade:** alternativa ao SMIL.
- **Localização/acesso:** `io/export.ts`.
- **Entradas:** plano e avaliação por quadro.
- **Processamento:** SVG estático, matrizes/opacidades em JSON e player.
- **Resultados:** ZIP com leitor.
- **Limitações:** requer HTTP; anima apenas matrizes e opacidade no leitor.
- **Estado:** **Parcialmente implementada**; estrutura verificada.

### F-051 — Exportação nativa `.vanim`

- **Finalidade:** preservar o projeto editável.
- **Localização/acesso:** `io/native.ts`, `io/export.ts`, `Manager.tsx`.
- **Entradas:** projeto e ativos.
- **Processamento:** JSON versionado e gzip opcional.
- **Resultados:** ficheiro nativo.
- **Estado:** **Funcional e verificada**.

### F-052 — Miniaturas de projetos

- **Finalidade:** identificar projetos no gestor.
- **Localização/acesso:** `core/store.ts`, `io/db.ts`.
- **Entradas:** primeiro frame do projeto.
- **Processamento:** SVG → Image → Canvas → JPEG data URL.
- **Resultados:** miniatura persistida.
- **Limitações:** falha silenciosamente sem Canvas; sempre o quadro 0.
- **Estado:** **Implementada, mas não verificada** em browser real.

### F-053 — Manual e tutorial embutidos

- **Finalidade:** ensinar fluxos e limitações.
- **Localização/acesso:** `src/ui/Docs.tsx`, `Studio.tsx`.
- **Entradas:** secção, idioma e ações do utilizador.
- **Processamento:** navegação textual e verificação de objetivos do tutorial.
- **Resultados:** orientação contextual.
- **Limitações:** manual inglês é resumido; algumas promessas antigas excedem o código.
- **Estado:** **Parcialmente implementada**.

### F-054 — Menus contextuais e toasts

- **Finalidade:** comunicar ações, erros e estados.
- **Localização/acesso:** `src/ui/widgets.tsx`, `core/store.ts`.
- **Entradas:** eventos e resultados de operações.
- **Processamento:** filas de toasts e menus posicionados.
- **Resultados:** feedback visual.
- **Estado:** **Funcional e verificada** no smoke test.

### F-055 — Duplicação de objetos

- **Finalidade:** copiar objetos e hierarquias.
- **Localização/acesso:** `core/ops.ts`, `Canvas/Studio/Layers`.
- **Entradas:** IDs e offset.
- **Processamento:** clonagem com novos IDs, tracks e IK.
- **Resultados:** cópia selecionada.
- **Problema confirmado:** a posição base é deslocada, mas os keyframes X/Y da cópia não são deslocados.
- **Estado:** **Implementada com defeitos**.

### F-056 — Duplicação de planos

- **Finalidade:** copiar um shot.
- **Localização/acesso:** `Panels.tsx`, `ProjPanel`.
- **Entradas:** shot atual.
- **Processamento:** clonagem e remapeamento de IDs/tracks/IK.
- **Resultados:** novo plano.
- **Problema confirmado por leitura:** `d.follow` e `d.text.onPath` não são remapeados.
- **Estado:** **Implementada com defeitos**.

### F-057 — Unir e dividir caminhos

- **Finalidade:** editar topologia de paths.
- **Localização/acesso:** `Props.tsx`, `engine/geom.ts`.
- **Entradas:** nós ou dois caminhos.
- **Processamento:** split/join e criação de parte 2.
- **Resultados:** caminhos modificados.
- **Problemas:** unir remove o segundo objeto sem limpar IK/filhos; dividir cria ID manual sem remapear todas as referências.
- **Estado:** **Implementada com defeitos**.

### F-058 — Fallback de armazenamento em memória

- **Finalidade:** permitir uso sem IndexedDB.
- **Localização/acesso:** `io/db.ts`.
- **Entradas:** indisponibilidade do IndexedDB.
- **Processamento:** Map com `structuredClone`.
- **Resultados:** persistência apenas durante a sessão.
- **Limitações:** perda total ao recarregar.
- **Estado:** **Funcional e verificada** em Node; comportamento de risco conhecido.

### F-059 — Layout responsivo e gestos táteis

- **Finalidade:** usar o estúdio em desktop e telemóvel.
- **Localização/acesso:** `Studio.tsx`, `Canvas.tsx`, `index.css`.
- **Entradas:** viewport, Pointer Events e múltiplos toques.
- **Processamento:** breakpoint de 900 px, painéis móveis e pinch/pan.
- **Resultados:** interface adaptada.
- **Limitações:** gestos físicos, orientação e desempenho não verificados.
- **Estado:** **Implementada, mas não verificada** em dispositivo real.

### F-060 — Pastas de projetos

- **Finalidade:** organização adicional por pastas.
- **Localização:** campo `ProjMeta.folder` em `io/db.ts`.
- **Estado:** **Não implementada** na interface; apenas um campo reservado.

### F-061 — Deformação por malha

- **Finalidade:** deformação orgânica por pesos.
- **Estado:** **Não implementada**. Alternativa: morph de caminhos e rig.

### F-062 — Pintura raster

- **Finalidade:** edição de píxeis.
- **Estado:** **Não implementada**. Canvas é usado para rasterização/exportação, não como editor raster.

### F-063 — Importação PSD/AI/PDF/Lottie

- **Finalidade:** abrir formatos proprietários/animados.
- **Estado:** **Não implementada**. O fluxo documentado é converter para SVG.

### F-064 — Exportação em lote

- **Finalidade:** processar vários projetos/formatos numa operação.
- **Estado:** **Não implementada**. Cada exportação produz um ficheiro/pacote.

### F-065 — Alterar FPS/resolução após criação

- **Finalidade:** reconfigurar o palco.
- **Estado:** **Não implementada**. Os valores são definidos na criação/importação.

### F-066 — Fontes personalizadas

- **Finalidade:** carregar famílias tipográficas próprias.
- **Estado:** **Não implementada**. Apenas fontes do sistema.

### F-067 — Múltiplas faixas de áudio

- **Finalidade:** composição sonora com várias pistas.
- **Estado:** **Não implementada**. O modelo tem `audio: AudioTrack | null`.

### F-068 — Colaboração e sincronização cloud

- **Finalidade:** partilhar projetos entre dispositivos/utilizadores.
- **Estado:** **Não implementada**. Não existe backend nem autenticação.

## 4. Funcionalidades com evidência mais forte

- Motor de animação, ciclos, expressões, caminhos, booleanas, IK, trajetórias e renderização: testes do motor.
- Criação de retângulo, elipse, caneta, pincel, osso, undo/redo, auto-key, câmara e diálogos: smoke tests.
- Formatos ZIP, WAV, SVG e `.vanim`: validação externa e round-trip.
- Episódio demo: integridade, 12 planos, 2 880 quadros, 2 017 objetos e 2 194 keyframes.

## 5. Funcionalidades que exigem validação real

- Service worker e instalação offline;
- MediaRecorder MP4/WebM;
- codificação/descodificação WebP animado;
- reprodução Web Audio sincronizada;
- gestos multitouch e pressão de caneta;
- layout em dispositivos físicos;
- exportação PNG rasterizada;
- comportamento de quotas e persistência do navegador;
- renderização de filtros complexos em hardware modesto.

## 6. Regra de atualização deste registo

Uma funcionalidade só pode mudar de estado quando existir evidência nova: teste, reprodução, validação externa ou inspeção direta. A alteração deve indicar o commit/missão, o comando executado e o resultado. Não promover uma funcionalidade para “verificada” apenas porque compila.
