# Glossário do Projeto — VetorAnima Studio

> **Data:** 2026-12-18  
> **Objetivo:** fixar terminologia para utilizadores, programadores e futuros agentes  
> **Documentos relacionados:** [PROJECT_DNA.md](PROJECT_DNA.md), [TECHNICAL_SPECIFICATION.md](TECHNICAL_SPECIFICATION.md)

## 1. Termos de produto

### VetorAnima Studio

Nome oficial visível da aplicação. Constante `APP_FULL` em `src/core/util.ts`.

### VetorAnima

Nome curto e constante `APP_NAME`. Também usado no relatório de diagnóstico e no formato nativo.

### Estúdio de animação 2D vetorial

Categoria do produto: criação e edição de animação com objetos vetoriais, keyframes, rig, câmara e exportação.

### Offline-first

Abordagem em que a aplicação e os dados funcionam localmente após o carregamento, sem depender de conectividade permanente.

### Projeto

Unidade principal persistida. Contém metadados, resolução, FPS, cenas, planos, ativos, áudio e paleta.

### Cena

Agrupamento de planos com identidade narrativa. `Scene`.

### Plano

Unidade de animação dentro de uma cena. Tradução de `shot`. Contém objetos, tracks, câmara, IK, guias, marcadores e transição.

### Episódio

Sequência de todos os planos do projeto. Não é uma entidade separada no modelo; é calculada por `flatShots`.

### Objeto

Elemento editável de um plano. Tradução de `Obj`.

### Camada

Termo de interface para um objeto, especialmente na árvore de camadas e na timeline.

### Grupo

Objeto que organiza e transforma objetos filhos. Tipo `group`.

### Pai

Objeto que define a transformação hierárquica de outro. Campo `Obj.parent`.

### Foco

Estado da interface que indica o grupo dentro do qual a seleção profunda atua. Campo `focus` no store.

### Seleção profunda

Seleção de um filho dentro de um grupo, usada no modo Rigging e no duplo clique.

### Pivô

Ponto em torno do qual um objeto roda e escala. Campos `px` e `py`.

### Controlador

Objeto auxiliar usado para comandar rigs ou IK. Tipo `ctrl`.

### Osso

Elemento de rig com comprimento e transformação hierárquica. Tipo `bone`.

### Rig

Conjunto de ossos, controladores, pivôs, pais e constraints usado para animar personagens.

### FK

Forward Kinematics. Movimento propagado da hierarquia pai para os filhos.

### IK

Inverse Kinematics. Cálculo das rotações de dois ossos para alcançar um alvo. `IKC`.

### Constraint IK

Regra que liga osso superior, osso inferior e alvo. Pode ser ativada e ter direção de dobra.

### Personagem

Conjunto de objetos gerado por `buildCharacter`, com raiz marcada por `d.character` e papéis em `role`.

### Papel

Identificador semântico de um objeto dentro de um personagem ou preset, como `thighL`, `torso` ou `face`. Campo `Obj.role`.

### Movimento / Motion preset

Conjunto reutilizável de tracks por papel, usado para aplicar caminhada, corrida, salto, etc.

### Pose facial

Conjunto de valores para olhos, olhar, sobrancelhas, sorriso e boca.

### Visema

Forma da boca numerada de 0 a 6, usada em lip sync.

### Lip sync

Processo heurístico que transforma energia e cruzamentos por zero do áudio em keyframes de visema.

### Morph de forma

Interpolação entre dois `PathData` com o mesmo número de nós, usando a track `shape`.

### Malha

Estrutura de vértices e pesos para deformação. **Não implementada** neste produto.

### Pintura raster

Edição de imagem por píxeis. **Não implementada**; Canvas é usado para rasterização.

## 2. Termos de animação

### Quadro / Frame

Unidade discreta de tempo. O modelo usa índices base zero; a interface apresenta valores base um.

### FPS

Frames por segundo do projeto ou da exportação.

### Keyframe / Chave

Valor de uma propriedade num quadro, com interpolação opcional. `Key`.

### Track / Trilha

Conjunto de keyframes de uma propriedade, com ciclo e expressão opcionais. `Track`.

### TrackMap

Mapa `objeto → propriedade → Track`.

### Propriedade animável

Valor em `Obj.p` que pode receber keyframes.

### Dado não animável

Valor em `Obj.d`, como conteúdo de texto, comprimento de osso ou tipo de preenchimento.

### Auto-key

Modo que cria uma keyframe quando uma propriedade animável é editada.

### Chave de pose

Keyframe simultâneo de posição, rotação, escala e opacidade para a seleção.

### Interpolação

Método de calcular valores entre keyframes.

### Linear

Interpolação de velocidade constante.

### Ease in / Ease out / Ease in-out

Curvas de aceleração/desaceleração entre keyframes.

### Bézier

Curva cúbica definida por quatro pontos de controle, usada em easing e tangentes.

### Hold

Mantém o valor da chave anterior até à chave seguinte.

### Mola / Spring

Interpolação oscilatória amortecida.

### Ciclo / Loop

Repetição do intervalo entre a primeira e a última chave.

### Ping-pong

Repetição do intervalo para a frente e para trás.

### Expressão

Fórmula matemática segura aplicada ao valor de uma track. Variáveis: `v`, `t`, `f`, `fps`.

### Curva

Representação gráfica do valor de uma propriedade ao longo do tempo.

### Dope Sheet

Termo usado no manual para a vista de linhas de objeto com losangos de keyframes.

### Playhead

Indicador do quadro atual.

### Scrub

Movimento do playhead ao arrastar sobre a timeline.

### Intervalo de reprodução

Par de quadros que limita o playback. Campo `range`.

### Onion skin

Sobreposição de quadros anteriores e seguintes, colorida e translúcida.

### Marcador

Ponto nomeado num quadro. `Marker`.

### Exposição

Barra visual entre a primeira e a última chave de uma linha.

### Virtualização de linhas

Técnica de desenhar apenas as linhas visíveis da timeline para suportar milhares de objetos.

## 3. Termos geométricos e de renderização

### Caminho / Path

Sequência de nós e segmentos, aberto ou fechado. `PathData`.

### Nó / PNode

Ponto de ancoragem com alças de entrada/saída e tipo.

### Alça de entrada / saída

Ponto de controle Bézier antes/depois do nó. Campos `ix/iy` e `ox/oy`.

### Nó de canto

Tipo `c`; as alças podem ser independentes.

### Nó suave

Tipo `s`; as alças são colineares.

### Nó simétrico

Tipo `y`; as alças têm comprimentos iguais e direções opostas.

### Flatten

Conversão de curvas Bézier numa polilinha de pontos.

### RDP

Ramer–Douglas–Peucker, algoritmo de simplificação de polilinhas.

### AABB

Axis-Aligned Bounding Box, caixa delimitadora alinhada aos eixos.

### Bounding box

Caixa que envolve a geometria de um objeto.

### Matriz afim 2D

Transformação representada por `[a, b, c, d, e, f]`.

### Matriz local

Transformação do objeto em relação ao pai. `lm`.

### Matriz mundial

Transformação acumulada desde a raiz. `m`.

### Decomposição

Extração de posição, rotação, escala e skew de uma matriz.

### Recenter

Mover a geometria de um caminho para a origem e ajustar a posição do objeto.

### Booleana

Operação entre caminhos: união, diferença, interseção ou exclusão.

### Preenchimento

Cor, gradiente, padrão ou textura aplicada ao interior de uma forma.

### Contorno / Stroke

Traço que delimita uma forma ou caminho.

### Largura variável

Contorno cuja espessura muda ao longo do caminho.

### Filtro SVG

Efeito como desfoque, sombra, brilho ou distorção.

### Mistura / Blend

Modo de combinação de uma camada com as inferiores.

### SVG

Scalable Vector Graphics, formato central de apresentação e exportação.

### SMIL

Linguagem de animação declarativa dentro de SVG.

### Canvas

Na interface, designa a área interativa do estúdio, que desenha a cena em SVG. A API HTML Canvas 2D é uma tecnologia distinta, usada para rasterização e outras tarefas.

### Overlay

Elementos de interface desenhados sobre a cena: alças, nós, rig, guias e câmara.

## 4. Termos de interface

### Gestor

Ecrã inicial de projetos, modelos e biblioteca. `Manager`.

### Estúdio

Ecrã de edição. `Studio`.

### Modo

Contexto de ferramentas: Desenho, Rigging, Animação, Curvas, Composição ou Personagens.

### Barra contextual

Barra que muda conforme a ferramenta ou seleção. `ContextBar`.

### Toolbar

Barra inferior de ferramentas.

### Painel

Área lateral ou móvel com camadas, propriedades, rig, biblioteca, personagens ou projeto.

### Popover

Menu flutuante posicionado junto a um controle. Classe `.pop`.

### Modal

Diálogo com overlay. Classe `.modal`.

### Toast

Mensagem transitória de informação, sucesso ou erro.

### Modo sem distrações

Estado `zen` que oculta a chrome do estúdio e deixa o canvas com controles mínimos.

### Modo leve

Qualidade de pré-visualização sem filtros e com atualização reduzida.

### Modo equilibrado

Qualidade de pré-visualização sem distorção, mas com os restantes filtros.

### Densidade

Nível de compactação dos controlos: compacta, normal ou confortável.

### Acento

Cor configurável usada em seleção, ações e estados ativos.

## 5. Termos de persistência e formatos

### IndexedDB

Base de dados local do navegador usada para projetos, ativos, versões, recuperação e biblioteca.

### Fallback em memória

Mapa usado quando IndexedDB não está disponível. Não persiste após recarregar.

### localStorage

Armazenamento chave/valor usado para preferências.

### Recuperação

Snapshot automático do projeto sujo para retomar após interrupção.

### Versão / Ponto de restauro

Snapshot nomeado ou automático guardado no object store `versions`.

### Histórico

Pilha de undo/redo da sessão, limitada a 80 estados.

### Dirty

Estado que indica alterações não guardadas.

### `.vanim`

Formato nativo editável: JSON versionado, opcionalmente gzip.

### Asset / Ativo

Imagem ou áudio guardado como metadados e data URL.

### Data URL

Representação de um ficheiro como `data:<mime>;base64,...`.

### ZIP

Contentor de ficheiros usado para sequências PNG e SVG+dados.

### Manifesto de exportação

JSON com FPS, resolução, número de frames, ordem, áudio e metadados do projeto.

### FFmpeg

Ferramenta externa usada pelos scripts para converter a sequência PNG em MP4.

### Service Worker

Script que intercepta pedidos e gere o cache offline.

### Cache-first

Estratégia que devolve o recurso em cache antes de tentar a rede.

### PWA

Progressive Web App; o produto tem manifesto e service worker, mas não foi validada a instalação real.

## 6. Nomenclatura do código

| Termo da documentação | Identificador no código |
|---|---|
| Plano | `Shot` |
| Objeto | `Obj` |
| Caminho | `PathData` |
| Nó | `PNode` |
| Chave | `Key` |
| Trilha | `Track` |
| Cena avaliada | `Evald` |
| Nó avaliado | `R` |
| Restrição IK | `IKC` |
| Câmara | `Cam` |
| Guia | `Guide` |
| Marcador | `Marker` |
| Transição | `Transition` |
| Ativo | `Asset` |
| Metadados de ativo | `AssetMeta` |
| Item de biblioteca | `LibItem` |
| Estado global | `S` em `core/store.ts` |
| Ações do store | `A` em `core/store.ts` |

## 7. Termos de qualidade e auditoria

### Funcional e verificada

Capacidade comprovada por teste, reprodução ou validação externa.

### Implementada, mas não verificada

Código existe, mas falta execução representativa.

### Parcialmente implementada

Cobre apenas um subconjunto de entradas ou comportamentos.

### Implementada com defeitos

Existe, mas um comportamento incorreto foi confirmado.

### Apenas interface visual

Controle ou aparência sem efeito funcional confirmado.

### Não implementada

Capacidade ausente.

### Estado desconhecido

Evidência insuficiente.

### Defeito confirmado

Problema reproduzido ou demonstrado por caminho de código direto.

### Risco suspeito

Problema plausível sem reprodução suficiente.

### Inferência

Conclusão fundamentada, mas não declarada ou diretamente observada.

### Evidência

Código, teste, artefacto ou observação que sustenta uma afirmação.
