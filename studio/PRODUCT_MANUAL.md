# Manual Funcional — Vetorano

## Beta.3: estudar uma cena de Ponto de fuga

Abra a primeira capa em Projetos. A criação usa uma nova identidade local, inclusive para a trilha. **Estudar** abre o guia e **Abrir quadro** seleciona uma parte na sua cópia; a reprodução passa ao plano isolado. **Ver tudo** recomeça a montagem com câmera e som. Experimente os planos 05 (opacidade de bocas), 10 (ciclo dentro do salto), 11 (forma animada), 15 (pausa), 22 (pivô do sol). Use o joystick em **Editar** para ajustes indiretos. Em Caneta/Nós, Pincel, Tinta, formas e conta-gotas, **Preferências > Lupa ao desenhar com o dedo** liga ou desliga a ampliação temporária. Os passos completos e o histórico de testes estão em `LEIA-ME.md` e `ENTREGA.md`.

> **Versão documentada:** estado do repositório em 2026-12-18  
> **Público:** utilizadores, novos agentes de desenvolvimento e auditores  
> **Estado das funcionalidades:** [FEATURE_REGISTRY.md](FEATURE_REGISTRY.md)  
> **Limitações e defeitos:** [CURRENT_STATE.md](CURRENT_STATE.md)

## 1. Conceitos essenciais

| Conceito | Significado no produto |
|---|---|
| Projeto | Unidade persistida; guarda resolução, FPS, cenas, planos, ativos, áudio, paleta e metadados. |
| Cena | Agrupamento narrativo de planos. |
| Plano / shot | Intervalo de animação com objetos, tracks, câmara, guias, marcadores e transição. |
| Objeto / camada | Forma, caminho, texto, imagem, grupo, osso, controlador ou rosto. |
| Grupo | Objeto que transforma os filhos e organiza a hierarquia. |
| Propriedade | Valor animável em `Obj.p`, como `x`, `rotation`, `fill`, `opacity` ou `shape`. |
| Dado | Informação não animável em `Obj.d`, como texto, comprimento de osso ou tipo de preenchimento. |
| Track | Conjunto de keyframes de uma propriedade, com ciclo e expressão opcionais. |
| Keyframe | Valor de uma propriedade num quadro, com interpolação. |
| Rig | Conjunto de ossos, controladores, pivôs e restrições IK. |
| Visema | Forma da boca usada em lip sync. |
| `.vanim` | Formato nativo editável do projeto. |

A hierarquia é `Projeto → Cenas → Planos → Objetos`. A timeline apresenta a pilha de objetos ao contrário da ordem de desenho, como numa árvore de camadas.

## 2. Arranque e gestor de projetos

### 2.1 Abrir a aplicação

1. Execute `npm run dev` em desenvolvimento ou sirva `dist/` após `npm run build`.
2. A aplicação abre no **Gestor de projetos**.
3. O rodapé indica o idioma e o motor de armazenamento.
4. O separador **Projetos** lista projetos guardados, com miniatura, duração, resolução, categoria e tamanho.

Se o armazenamento cair para memória, o gestor mostra `MEMÓRIA (sem persistência!)`. Nesse modo, os dados desaparecem ao recarregar.

### 2.2 Criar um projeto

1. Clique em **Novo projeto**.
2. Indique nome e categoria.
3. Escolha o formato: 16:9 720p, 16:9 480p, 9:16 ou 1:1.
4. Escolha 12, 24, 25 ou 30 FPS.
5. Escolha começar em branco ou usar um modelo.
6. Clique em **Criar projeto**.

Se escolher um modelo, o formato do modelo substitui o formato selecionado no passo anterior. O assistente avisa sobre este comportamento.

### 2.3 Modelos disponíveis

- Projeto em branco;
- Vertical 9:16 com título animado;
- Personagem a caminhar com rig;
- Bola saltitante com squash & stretch;
- Animação explicativa;
- Lip sync com personagem;
- Cidade com parallax;
- Episódio “Perseguição em Tóquio”, com 12 planos e cerca de dois minutos.

Todos os modelos são projetos editáveis, gerados por código.

### 2.4 Operações do gestor

- **Abrir:** carrega o projeto e os ativos.
- **Duplicar:** copia o projeto e os ativos com novo ID.
- **Renomear:** altera o nome através de `prompt`.
- **Organizar:** altera a categoria através de `prompt`.
- **Exportar:** descarrega o projeto como `.vanim`.
- **Versões:** abre recuperação e pontos de restauro.
- **Eliminar:** remove projeto, metadados, recuperação, ativos e versões após confirmação.
- **Pesquisar e filtrar:** por nome e categoria.

Não existe gestão de pastas apesar de o metadado interno `ProjMeta.folder` existir; a organização efetiva é por categoria.

## 3. Navegação no estúdio

O estúdio está organizado em seis modos:

| Modo | Função | Painel sugerido |
|---|---|---|
| Desenho | Criar e editar geometria | Camadas |
| Rigging | Ossos, controladores, pivôs e IK | Rigging |
| Animação | Keyframes e propriedades | Propriedades |
| Curvas | Edição de curvas numéricas | Propriedades |
| Composição | Biblioteca, câmara e cenas | Biblioteca |
| Personagens | Rig, movimentos, poses e lip sync | Personagens |

Os painéis disponíveis são **Camadas**, **Propriedades**, **Biblioteca**, **Rigging**, **Personagens** e **Projeto**.

Em ecrãs com pelo menos 900 px, o painel lateral tem 340 px. Abaixo dessa largura, os modos passam a uma barra dedicada e o painel aberto fica abaixo do canvas, em fluxo, com altura definida como `40dvh`, ocupando espaço vertical.

O botão **sem distrações** oculta barras, painéis, timeline e toolbar, deixando o canvas e controlos mínimos de reprodução/saída.

## 4. Ferramentas de desenho e edição

A barra inferior contém favoritos e variantes. Um toque longo num ícone abre variantes e permite adicionar/remover favoritos.

| Ferramenta | Atalho | Como usar | Resultado |
|---|---|---|---|
| Seleção | V | Clique num objeto; arraste para mover | Move a seleção |
| Seleção por caixa | — | Arraste uma área | Seleciona objetos intersectados |
| Laço | — | Desenhe um polígono | Seleciona objetos cujo centro entra no laço |
| Retângulo | R | Arraste; Shift proporção | Cria retângulo |
| Elipse | E | Arraste; Shift proporção | Cria elipse |
| Polígono | — | Arraste a partir do centro | Cria polígono regular |
| Estrela | — | Arraste a partir do centro | Cria estrela |
| Linha | L | Arraste | Cria caminho de linha |
| Caneta | P | Clique para nós; arraste para alças | Cria caminho Bézier |
| Pincel | B | Arraste um traço | Cria caminho suavizado |
| Tinta | — | Arraste com caneta/rato | Cria traço de largura variável |
| Nós | N | Selecione um caminho e arraste nós/alças | Edita a geometria |
| Texto | T | Clique no palco | Cria texto editável |
| Conta-gotas | I | Clique num objeto | Recolhe o preenchimento e aplica à seleção |
| Osso | — | Arraste do pivô à ponta | Cria osso |
| Controlador | — | Clique no palco | Cria controlador |
| Pivô | — | Clique num ponto com um objeto selecionado | Define o pivô |
| Câmara | C | Arraste a moldura; cantos e círculo | Move, amplia e roda a câmara |
| Mão | H | Arraste | Desloca a vista |

Um toque simples com forma cria uma forma de tamanho predefinido. Há uma exceção conhecida: a ferramenta Linha não aplica corretamente o tamanho predefinido; ver [CURRENT_STATE.md](CURRENT_STATE.md).

### 4.1 Caneta

1. Escolha **Caneta**.
2. Clique para criar um nó de canto.
3. Arraste para criar um nó suave com alças simétricas.
4. Clique no primeiro nó ou use **Fechar caminho** para fechar.
5. Use **Concluir** para terminar aberto.
6. `Esc` cancela; `Enter` conclui.

### 4.2 Edição de nós

A barra de nós permite:

- alternar entre canto, suave e simétrico;
- adicionar nó após o selecionado;
- remover nós selecionados;
- abrir/fechar caminho;
- dividir no nó;
- unir dois caminhos abertos;
- simplificar;
- inverter direção.

Um duplo toque num segmento adiciona um nó. A remoção direta pela tecla `Del` não é suportada nesta ferramenta; a interface pede para usar o botão **Remover nós**.

### 4.3 Seleção e transformação

Com um objeto selecionado:

- arraste para mover;
- arraste os cantos para escalar;
- arraste os pontos médios para escalar num eixo;
- use a alça superior para rodar;
- `Shift` restringe movimento ou mantém proporção, conforme a operação;
- a barra contextual permite alterar cor, contorno, opacidade, espelhar, duplicar e apagar.

Com vários objetos:

- aparece uma caixa agregada;
- é possível escala e rotação em conjunto;
- `Shift` adiciona/remove da seleção.

### 4.4 Precisão

- Grelha com snap e tamanho configurável;
- guias horizontais/verticais arrastadas das réguas;
- guias inteligentes com objetos, centro e limites do palco;
- réguas com escala adaptativa;
- coordenadas e valores numéricos nos painéis;
- rotação por incrementos de 15° com Shift ou grelha ativa.

## 5. Propriedades visuais

### 5.1 Preenchimentos

- nenhum;
- cor sólida;
- gradiente linear;
- gradiente radial;
- padrão: pontos, riscas, grelha ou xadrez;
- textura de imagem.

Gradientes usam duas cores e opcionalmente uma cor central. Não existem gradientes mesh.

### 5.2 Contornos

- espessura;
- cor;
- pontas reta/redonda/quadrada;
- junções bico/redonda/chanfro;
- tracejado sólido/traços/pontos;
- segundo contorno;
- largura variável em caminhos.

### 5.3 Efeitos e camada

- desfoque;
- sombra com deslocamento, raio e cor;
- brilho com cor;
- distorção por turbulência, apenas no modo completo;
- modos de mistura: normal, multiply, screen, overlay, darken, lighten, color-dodge, soft-light e difference.

O modo leve remove filtros; o equilibrado remove apenas a distorção. A exportação usa sempre qualidade total.

## 6. Camadas e hierarquia

O painel **Camadas** permite:

- selecionar;
- renomear com duplo clique;
- mostrar/ocultar;
- bloquear/desbloquear;
- isolar;
- expandir/recolher filhos;
- agrupar/desagrupar;
- criar grupo;
- duplicar;
- subir/descer um lugar na pilha;
- apagar.

O painel **Rigging** permite mudar o pai de um objeto, preservando a posição visual no quadro atual. A operação remove algumas tracks de transformação do objeto; animações complexas devem ser revistas após reparent.

Os botões “Trazer para a frente” e “Enviar para trás” deslocam apenas uma posição, apesar do rótulo sugerir um extremo da pilha.

## 7. Operações geométricas

- **Booleanas:** união, diferença, interseção e exclusão. As fontes ficam ocultas, não eliminadas. O resultado é poligonal, com tolerância de simplificação.
- **Alinhar:** esquerda, centro, direita, topo, meio e base. Com um objeto, a referência é o palco.
- **Distribuir:** horizontal ou vertical; requer pelo menos três objetos.
- **Espelhar:** inverte escala X ou Y.
- **Simetria:** duplica os objetos e espelha a cópia.
- **Agrupar/desagrupar:** preserva hierarquia na operação normal; há defeitos conhecidos em casos específicos.
- **Converter em caminho:** transforma retângulo, elipse, polígono ou estrela em nós editáveis.

## 8. Texto

O objeto de texto suporta:

- conteúdo multilineha;
- fonte do sistema: sans, serif, mono, display ou hand;
- negrito;
- alinhamento à esquerda, centro ou direita;
- tamanho, espaçamento e revelação animáveis;
- texto sobre um caminho.

O texto em caminho usa a geometria do caminho, mas não a transformação visual do caminho. Fontes personalizadas não são suportadas.

## 9. Animação

### 9.1 Criar keyframes

Existem três formas principais:

1. **Auto-key:** edite uma propriedade num quadro diferente do valor base.
2. **Botão ◆:** alterna uma keyframe na propriedade e quadro atuais.
3. **Chave de pose:** cria keyframes de posição, rotação, escala e opacidade para a seleção.

A interpolação predefinida nas preferências é usada em várias operações de criação.

### 9.2 Interpolações

- Linear;
- Ease in;
- Ease out;
- Ease in/out;
- Bézier personalizável;
- Hold;
- Mola com ciclos e amortecimento.

Cores são interpoladas em RGB. Caminhos com o mesmo número de nós podem sofrer morph linear.

### 9.3 Timeline

A timeline compacta mostra transporte, scrubbed, marcadores e chaves. A timeline detalhada mostra:

- árvore de camadas;
- propriedades animadas;
- linhas de exposição;
- keyframes por propriedade;
- filtros Seleção/Animados/Todos;
- zoom horizontal e ajuste à largura;
- virtualização de linhas para projetos grandes;
- áudio e forma de onda;
- marcadores;
- intervalo de reprodução;
- playhead.

### 9.4 Operações com chaves

- selecionar uma ou várias chaves;
- arrastar para mover;
- mover ±1 quadro;
- mudar interpolação;
- copiar/colar;
- duplicar no quadro atual;
- esticar ×2;
- comprimir ×0,5;
- apagar;
- selecionar todas as chaves visíveis.

**Nota:** o arrasto de múltiplas chaves tem um defeito confirmado de deslocamento acumulativo; ver [CURRENT_STATE.md](CURRENT_STATE.md).

### 9.5 Curvas

O editor de curvas mostra propriedades numéricas do objeto selecionado ou da câmara. Permite:

- normalizar cada canal ou usar escala comum;
- ocultar canais;
- arrastar keyframes no plano quadro/valor;
- editar tangentes Bézier;
- alterar interpolação;
- configurar ciclos e amortecimento da mola.

### 9.6 Ciclos e expressões

O menu de uma faixa permite:

- nenhum ciclo;
- ciclo loop;
- ciclo ping-pong;
- expressão matemática.

Variáveis de expressão: `v` (valor), `t` (segundos), `f` (quadro) e `fps`. Funções incluem `sin`, `cos`, `abs`, `min`, `max`, `clamp`, `mix`, `noise`, `wiggle`, `saw`, `pulse`, `sqrt`, `pow`, `floor` e `round`.

Exemplo: `v + sin(t*6)*10`.

O analisador não usa `eval` e rejeita funções/globais desconhecidos.

### 9.7 Reprodução

- reproduzir/pausar;
- avançar/recuar um quadro;
- ir ao início/fim;
- ir à chave anterior/seguinte;
- velocidade 0,25× a 2×;
- repetição uma vez, loop ou ping-pong;
- reproduzir o plano ou o episódio;
- intervalo de reprodução;
- onion skin com quadros anteriores/seguintes, opacidades, cores e passo.

Alterar velocidade, intervalo ou modo de repetição durante a reprodução não atualiza imediatamente o relógio já em execução; é necessário parar e reiniciar. O áudio não é reproduzido em modo ping-pong.

## 10. Movimento procedural e trajetórias

Um objeto pode seguir um caminho através de **Propriedades → Movimento procedural**:

- escolher o caminho;
- animar `pathPos` de 0 a 1;
- opcionalmente orientar o objeto pela tangente.

A avaliação usa uma polilinha achatada do caminho e calcula posição/ângulo por comprimento.

## 11. Rigging e personagens

### 11.1 Ossos e FK

1. Entre no modo Rigging.
2. Escolha Osso.
3. Arraste do pivô até à ponta.
4. Arraste a ponta de um osso selecionado para o rodar.
5. Ligue formas ao osso através do seletor **Pai**.

### 11.2 IK de dois ossos

1. Crie uma cadeia com osso superior, osso inferior e controlador.
2. Selecione o osso inferior e o controlador.
3. Clique em **Criar IK da seleção**.
4. Anime o controlador.
5. Ative/desative, inverta a dobra ou remova a restrição no painel.

A IK é uma solução geométrica de dois ossos, não um sistema de constraints geral.

### 11.3 Personagens

O painel Personagens pode inserir cinco estilos: Mika, Ren, Yuki, Kenji e Hana. Cada personagem inclui:

- cabeça, tronco, ancas;
- coxas, canelas e pés;
- braços, antebraços e mãos;
- ossos e formas filhas;
- quatro controladores IK;
- rosto paramétrico.

### 11.4 Movimentos

Movimentos incluídos: caminhada, corrida, respiração, salto e acenar. Podem ser aplicados em ciclo infinito ou com número fixo de repetições. É possível capturar a animação atual como preset e guardá-la na biblioteca.

### 11.5 Expressões e boca

O rosto expõe:

- abertura dos olhos;
- olhar X/Y;
- sobrancelhas;
- sorriso;
- visema 0–6;
- tamanho.

Poses faciais incluídas: Neutro, Feliz, Triste, Zangado, Surpreso, Piscar, Concentrado e Grito.

### 11.6 Lip sync

1. Importe áudio no painel Projeto.
2. Selecione um personagem com rosto.
3. Clique em **Lip sync automática**.
4. O produto analisa energia e cruzamentos por zero e cria keyframes hold de visema.
5. Corrija manualmente com os botões de visema ou na timeline.

O resultado é uma aproximação heurística, não reconhecimento de fonemas.

## 12. Câmara, cenas e planos

Cada plano tem câmara independente com:

- posição X/Y;
- zoom;
- rotação.

A ferramenta Câmara permite mover a moldura, ampliar pelos cantos e rodar pelo círculo. A vista da câmara pré-visualiza o plano com transições.

O painel Projeto permite:

- criar cenas e planos;
- renomear;
- reordenar;
- duplicar;
- apagar;
- definir duração, fundo e transição de entrada.

Transições: corte, fusão, fusão por preto, cortina, deslize e íris.

**Limitação:** FPS e resolução não podem ser alterados depois de criar o projeto.

## 13. Áudio

- Uma faixa de áudio por projeto;
- formatos aceites pelo descodificador do navegador;
- posição em quadros;
- volume de 0 a 2;
- silenciar;
- substituir/remover;
- forma de onda na timeline;
- arrastar a faixa para reposicionar;
- reprodução sincronizada com o relógio do projeto;
- WAV separado na exportação PNG;
- áudio incluído em vídeo quando suportado.

Não há múltiplas faixas, automação de volume nem pré-escuta de áudio durante o scrub.

## 14. Biblioteca

A biblioteca inclui:

- personagens;
- objetos e cenários;
- partes corporais, mãos e rostos;
- poses;
- expressões;
- movimentos;
- texturas;
- presets de efeitos.

É possível:

- pesquisar e filtrar;
- inserir cópias editáveis;
- aplicar poses, expressões, movimentos e efeitos;
- guardar a seleção como item;
- guardar personagens;
- importar SVG ou imagem;
- apagar itens do utilizador.

Os itens são instanciados com novos IDs; não ficam ligados ao original.

## 15. Importação

### 15.1 SVG

O importador suporta:

- grupos e transformações;
- retângulos, elipses, círculos, linhas, polilinhas e polígonos;
- caminhos com M/L/H/V/C/S/Q/T/A/Z;
- arcos convertidos para Bézier;
- cores, opacidade e estilos simples;
- gradientes lineares/radiais simples;
- texto editável;
- imagens incorporadas em data URL;
- referências `<use>` internas;
- viewBox.

Avisos são apresentados para elementos ignorados ou convertidos. Não são suportados filtros, máscaras, clipping, patterns, markers, scripts, imagens externas ou CSS complexo.

### 15.2 Projeto nativo

A importação `.vanim` abre como novo projeto, regista ativos, valida a versão e repara alguns problemas estruturais. Os problemas reparados são mostrados antes de abrir.

## 16. Exportação

### 16.1 Sequência PNG + áudio + manifesto

Pacote ZIP com:

- `frames/frame_000001.png` …;
- `audio.wav`, quando aplicável;
- `manifest.json`;
- `converter.sh` e `converter.bat`;
- `LEIA-ME.txt`.

É a opção recomendada quando se pretende saída exata quadro a quadro. O pacote pode ser convertido para MP4 com FFmpeg.

### 16.2 MP4/WebM

Gravação em tempo real via `MediaRecorder` e `canvas.captureStream`. A interface mostra os codecs detetados. Se o dispositivo não conseguir acompanhar, quadros podem ser omitidos e um aviso é apresentado.

### 16.3 WebP animado

Codificação de cada frame com Canvas e multiplexação WebP própria. Não inclui áudio. A verificação confirma a estrutura RIFF e tenta descodificar o ficheiro no navegador.

### 16.4 SVG animado

O método SMIL anima transformações, opacidade e cores sólidas. Propriedades não suportadas são listadas no resultado. O SVG é validado como XML.

### 16.5 SVG + dados

Pacote com `scene.svg`, `animation.json` e `player.html`. O leitor requer servidor HTTP local, por exemplo `python3 -m http.server`.

### 16.6 Projeto nativo `.vanim`

JSON versionado, comprimido com gzip quando disponível. Preserva o projeto editável e os ativos.

## 17. Guardar, recuperar e versões

- **Ctrl+S** ou botão Guardar grava o projeto e cria um ponto de restauro manual.
- O autosave grava recuperação após o intervalo configurado, por omissão 1 500 ms.
- Ao sair para o gestor, um projeto sujo é guardado.
- O histórico de desfazer/refazer guarda até 80 operações na sessão.
- Versões automáticas são limitadas pelo número configurado, por omissão 12.
- O diálogo Recuperação permite restaurar snapshots e versões.
- Restaurar uma versão guarda primeiro o estado atual como ponto de restauro.

**Risco:** se o guardar falhar ao sair, a aplicação pode avançar para o gestor sem garantir persistência da última alteração.

## 18. Preferências

- Idioma: português ou inglês;
- tema claro/escuro;
- densidade compacta/normal/confortável;
- tamanho dos controlos e ícones;
- cor de destaque;
- qualidade completa/equilibrada/leve;
- modo de aprendizagem;
- auto-key;
- manter ferramenta;
- rotação por dois dedos;
- interpolação nova;
- intervalo de autosave;
- número de versões automáticas.

A preferência `previewScale` existe no estado, mas não é usada pela interface.

## 19. Atalhos

| Atalho | Ação |
|---|---|
| Espaço | Reproduzir/pausar |
| ← / → | Quadro anterior/seguinte |
| Home / End | Início/fim do plano |
| V, R, E, L, P, B, N, T, I, H, C | Ferramentas |
| K | Chave de pose |
| Ctrl+Z | Desfazer |
| Ctrl+Shift+Z / Ctrl+Y | Refazer |
| Ctrl+S | Guardar + ponto manual |
| Ctrl+D | Duplicar seleção |
| Ctrl+G | Agrupar |
| Del / Backspace | Apagar seleção ou chaves, conforme contexto |
| Ctrl+C / Ctrl+V | Copiar/colar keyframes |
| Enter / Esc | Concluir/cancelar caneta |

## 20. Gestos e dispositivos

- Um dedo: ferramenta ativa.
- Dois dedos: zoom e pan; a rotação da vista depende da opção correspondente, ativada por defeito.
- Toque longo: variantes/favoritos.
- Duplo toque: entrar em grupo, editar nós ou abrir texto.
- Rato: roda para zoom; Espaço+arrastar ou botão do meio para pan.
- Caneta: pressão é usada como aproximação na ferramenta Tinta.

Os gestos reais em dispositivos móveis não foram validados num browser físico nesta auditoria.

## 21. Diagnóstico e manutenção

O diálogo **Diagnóstico** mostra:

- suporte de APIs do navegador;
- codecs de vídeo;
- armazenamento e quota;
- tempo de avaliação/renderização do plano;
- testes automáticos do motor;
- erros registados na sessão;
- exportação de relatório técnico JSON.

## 22. Problemas frequentes e diagnóstico

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| Vídeo indisponível | Navegador sem codec/MediaRecorder | Usar PNG ZIP + FFmpeg |
| Arquivo WebP não abre | Multiplexador ou codec não suportado | Usar PNG ou SVG; verificar diagnóstico |
| SVG animado não reproduz noutro leitor | SMIL não suportado | Usar SVG + dados |
| Projeto desaparece | Armazenamento em memória | Verificar rodapé do gestor e permissões do navegador |
| Objeto duplicado salta na animação | Defeito conhecido nas tracks da cópia | Rever/corrigir keyframes manualmente |
| IK inválida após desagrupar osso | Defeito conhecido | Recriar a restrição |
| Exportação lenta | Cena complexa ou filtros | Reduzir âmbito/resolução; usar modo leve na pré-visualização |
| Texto em caminho desalinhado | Transformação do caminho ignorada | Ajustar manualmente |

Para o estado completo, consultar [CURRENT_STATE.md](CURRENT_STATE.md).
