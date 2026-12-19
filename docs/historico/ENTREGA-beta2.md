# Vetorano 0.9.0-beta.2

Base: `Vetorano-beta-0.9.0-beta.1.zip` (commit `70c184a8fc916fc2eb23260c592971f079054ea0`). A versão identifica a entrega; o **formato de projeto continua na versão 2**. Os campos novos (`d.turn`, `d.tw`) são aditivos: projetos antigos abrem sem mudança. Um projeto com o modelo 360° aberto numa versão anterior mostra todas as variantes de expressão sobrepostas e não gira.

**Classificação: beta.** Mantida de propósito. Tudo abaixo foi validado só em Chromium headless com toque emulado (CDP) e mouse. **Não houve teste em celular físico**, Safari/iOS ou Firefox. O rig 360° é novo e ainda precisa de uso real.

## Mudanças

### Canvas atravessando a interface e glitches
- O palco agora é uma camada isolada (`isolation`, `contain: layout paint`, `z-index: 0`) e a área do palco também. O desenho e os seus overlays não pintam fora do retângulo do palco.
- O SVG ocupa 100% da área (antes: largura e altura em px vindas do ResizeObserver, que ficavam um quadro atrasadas ao redimensionar).
- Retirado o filtro CSS `drop-shadow` do fundo do palco. Filtros em áreas grandes falham na GPU de celulares ao ampliar. A sombra agora é um retângulo simples.
- A máscara escura fora do palco, as guias e as linhas de alinhamento usavam coordenadas de ±100 000. Agora ficam limitadas à área visível, para evitar artefatos de rasterização com zoom alto.
- A casca de cebola reaproveitava os mesmos IDs de gradiente/padrão da cena, e `url(#id)` podia apontar para a cópia tingida. Agora ela tem prefixo próprio.
- No editor, uma pinça ou gesto fora do palco não amplia mais a página inteira (o palco continua com a sua própria pinça). O toque duplo também não faz zoom da página.

### Timeline e keyframes
- **Um toque num quadro só navega**, mesmo com ◆, e também quando você já está no quadro.
- Editar/apagar fica separado da navegação: **toque duplo** ou **pressão longa (~0,45 s)** no quadro, **botão direito** no mouse, ou o **botão ◆ do transporte**. Esse botão fica destacado e mostra «Chaves do quadro N» quando o quadro atual tem chaves.
- Editor de chaves ampliado: valor numérico (aceita vírgula; opacidade/escala em %), cor, texto, **mudar o quadro** da chave, interpolação por chave ou para todas, e **Apagar** dentro do diálogo.
- **Quadros que existiam mas não eram editáveis:**
  - Num quadro interpolado, «Criar chave neste quadro e editar» grava os valores atuais, sem alterar a animação, e abre o editor.
  - Num quadro repetido por ciclo, «Ir à chave de origem do ciclo» leva à chave original. Criar a chave converte o ciclo em chaves explícitas, mantendo a animação, e torna o quadro personalizável.
  - No painel Partes, os avisos «Ciclo» e «Expressão» agora têm botões **Converter ciclo em chaves** e **Remover expressão**.

### Espaço e controles de toque
- A coluna de vista (canto superior direito) tem o botão **›** para recolher. Recolhida, vira uma aba pequena **‹ ⊡** na borda, que a reabre. A escolha fica salva.
- **Pivô com o joystick:** a ferramenta Pivô, com um objeto selecionado, mostra o joystick do pivô mesmo com painel aberto. A aba Pivô do painel Partes também funciona. O pivô passou a ser uma propriedade do rig, como na ferramenta Pivô: vale para toda a animação. A posição é compensada em todas as chaves de X/Y, então o desenho não se move no quadro atual. Ciclos e expressões de posição não bloqueiam mais. Ao girar, o objeto passa a usar o novo centro.
- **Variantes da ferramenta** (pressão longa ou novo toque na ferramenta ativa): o menu alto virou uma faixa de ícones de uma linha (~46 px) junto à barra, com ☆ favorito e ×. Fecha com Esc, com um toque fora, ao escolher ou ao rolar.

### Novo modelo: Faísca 360° (giro do personagem)
Em Modelos → «Faísca 360° (giro do personagem)». Também está na Biblioteca como «Faísca 360° (giro)».
- **Solução: giro 2.5D por vistas e paralaxe.** Cada parte da raposa, inspirada na Faísca (pelo laranja em degradê, creme, meias escuras e lenço roxo), está num cilindro imaginário com azimute e raio. Com o ângulo, o motor calcula:
  - deslocamento horizontal (r·sen);
  - escorço (largura × |cos|);
  - visibilidade de frente ou de costas, com transição suave;
  - espelhamento lateral (cauda);
  - ordem de desenho por profundidade.

  Assim o focinho se projeta no perfil, o olho do lado oposto some atrás da cabeça, as orelhas se cruzam e a cauda passa para a frente de costas. Não há malhas 3D nem desenhos duplicados por vista. O custo é o de algumas contas por parte, adequado a celular e sem rede.
- **Barra «Giro 360°» sobre o palco:**
  - slider de 0° a 360°;
  - seletor de vista (frente, ¾, perfil, costas…);
  - seletor de **expressão**: Neutra, Feliz, Alegre, Surpresa, Zangada, Sonolenta;
  - ◆ para gravar giro e expressão no quadro;
  - ⋯ para «Inserir giro completo (2 s)» ou apagar a animação de giro;
  - ⌄ para recolher numa pílula.

  Se a trilha já tem chaves ou se Auto está ligado, a mudança grava uma chave no quadro atual. Senão, muda a pose fixa. O giro usa o caminho mais curto, sem voltas inesperadas. As expressões usam chaves de retenção.
- **Animação incluída (10 s):** giro completo, expressões, olhar ao redor e meia-volta, com marcadores. Há também ciclos independentes de cauda, piscar, respiração e cabeça. As trilhas «Giro 360°» e «Expressão» aparecem na timeline e podem ser editadas como qualquer chave.
- **Limitações:**
  - Não é 3D verdadeiro. A silhueta do corpo e da cabeça é a mesma em todos os ângulos, e as partes são planas.
  - Não existe vista de cima/baixo, e a inclinação vertical não é tratada.
  - Mover ou escalar uma parte interna do rig com a ferramenta de seleção do palco pode incluir a paralaxe do ângulo atual. O painel Partes já descarta esse efeito.
  - Para outro personagem é preciso definir `d.turn` na raiz e `d.tw` nas partes. Ainda não há interface para criar rigs de giro; use o modelo ou a Biblioteca como ponto de partida.

## Validação realizada (Chromium headless 1260, Playwright; sem aparelho físico)
- `npx tsc --noEmit`; diagnósticos Node 33/33; testes de fumo da interface; 11 modelos construídos e reabertos (`scripts/test-models.ts`); reprodução dos modelos.
- Testes anteriores atualizados para as novas interações (`test-touch`: toque duplo para editar; `test-beta`: faixa de variantes). Também passam `test-interface`, `test-mouse`, `test-track`, `test-playback` e `validate-offline`.
- Novo `scripts/test-beta2.mjs` (relatório em `validation/beta2.json` e capturas `validation/beta2-*.png`), cobrindo:
  - toque único sem popup (inclusive no quadro atual);
  - toque duplo, pressão longa e botão ◆;
  - edição de valor decimal e quadro com desfazer;
  - quadro interpolado e repetição de ciclo tornados editáveis;
  - joystick na ferramenta Pivô com o desenho parado (±2 px);
  - altura da faixa de variantes e fechamento (Esc, toque fora, escolha);
  - recolher e reabrir a coluna de vista;
  - SVG igual à área do palco e sem sobrepor a interface em 7 tamanhos (retrato, paisagem, tablet, desktop), inclusive logo após cada redimensionamento;
  - pinça no palco e na barra sem zoom da página;
  - modelo 360°: slider, vista, expressão, chave, recolher e reproduzir;
  - nenhum erro de página nem requisição de rede.
- **Não validado:** celulares e tablets reais (Android/iOS), Safari e Firefox, desempenho prolongado em aparelhos fracos, leitores de tela e todos os formatos de exportação com o rig 360°. A causa original de «canvas por cima da interface» não pôde ser reproduzida em emulação. As correções eliminam as causas plausíveis (transbordamento durante o redimensionamento, falha de recorte de camadas compostas, filtros e coordenadas extremas, zoom acidental da página). **Confirme num aparelho físico.**

## Regerar
Node 20.19+ e Python 3: `npm ci`, depois `python3 build_offline.py`, `python3 scripts/package.py` e `npm run build`. Testes de navegador: `npx playwright install --with-deps chromium`, depois os scripts acima. O ZIP traz fontes, lockfile, testes, documentação e o HTML autossuficiente. Não traz node_modules nem dados locais do navegador.
