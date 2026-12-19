# Sistema de Design e UX — Vetorano

## Ajustes locais da beta.3

Mantidos os temas, os tokens e as barras da beta.2. O quinto destaque usa o mesmo botão de capa. No celular ele ocupa uma linha e os outros quatro continuam em pares. Só o projeto derivado de Ponto de fuga oferece **Estudar**, na barra de partes e no menu. A lupa não ocupa espaço fixo: usa o SVG já transformado e uma mira deslocada para não ficar sob o dedo. Não recebe eventos nem é exportada.

> **Data:** 2026-12-18  
> **Fonte principal:** `src/index.css`, `src/ui/*`, `src/App.tsx`  
> **Manual de fluxos:** [PRODUCT_MANUAL.md](PRODUCT_MANUAL.md)

## 1. Princípios de interface observados

1. **Densidade de estúdio:** barras compactas, painéis laterais, timeline e canvas dominam o ecrã.
2. **Contextualidade:** a barra contextual e os modos alteram as ferramentas disponíveis.
3. **Feedback imediato:** seleção, alças, guias, toasts e menus mostram o estado da operação.
4. **Progressividade:** desenho simples à esquerda; rig, curvas e personagens surgem por modos.
5. **Adaptação tátil:** alças, toque longo e barra inferior de ferramentas.
6. **Honestidade visual:** indisponibilidade, avisos e estados de exportação são explícitos.

Estes princípios são inferidos da implementação, não de um guia de marca formal.

## 2. Tokens de design

Os tokens estão em [`src/index.css`](src/index.css).

### 2.1 Cores — tema claro

| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#cfd3d9` | Fundo da aplicação |
| `--panel` | `#eceef1` | Painéis e barras |
| `--panel2` | `#e1e4e9` | Cabeçalhos e estados |
| `--panel3` | `#f6f7f9` | Inputs e superfícies |
| `--line` | `#bcc2cb` | Bordas |
| `--ink` | `#1c2230` | Texto |
| `--mute` | `#636c7d` | Texto secundário |
| `--accent` | `#2f6fed` | Seleção e ação principal |
| `--canvas` | `#b9bec7` | Área around do palco |
| `--stage` | `#ffffff` | Palco |

### 2.2 Cores — tema escuro

| Token | Valor |
|---|---|
| `--bg` | `#0c0e12` |
| `--panel` | `#1b1e25` |
| `--panel2` | `#232731` |
| `--panel3` | `#14171c` |
| `--line` | `#323846` |
| `--ink` | `#e5e8ef` |
| `--mute` | `#98a1b3` |
| `--accent` | `#6b9bff` |

### 2.3 Cores semânticas e de ferramentas

| Token | Valor | Categoria |
|---|---|---|
| `--c-select` | `#2f6fed` | Seleção |
| `--c-shape` | `#e07a1f` | Formas |
| `--c-draw` | `#1b9e63` | Desenho |
| `--c-text` | `#8a4de0` | Texto |
| `--c-rig` | `#0e9f8e` | Rig |
| `--c-cam` | `#d6336c` | Câmara |
| `--c-util` | `#667085` | Utilidades |
| `--danger` | `#d92d20` | Erro/destruição |
| `--ok` | `#12915a` | Sucesso |
| `--warn` | `#b7791f` | Aviso |

A cor de destaque é configurável nas preferências e aplicada como `--accent`.

### 2.4 Dimensão e densidade

| Token | Predefinido | Observação |
|---|---:|---|
| `--ctl` | 40 px | Altura base de controlos |
| `--icon` | 20 px | Ícones |
| `--gap` | 6 px | Espaçamento |
| `--r` | 4 px | Raio base |

Densidades:

- compacta: `--gap: 3px`, fonte 12 px;
- normal: `--gap: 6px`, fonte 13 px;
- confortável: `--gap: 9px`, fonte 14 px.

## 3. Tipografia

- Família: `"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
- Tamanho base: 13 px.
- Cabeçalhos de painel: 11 px, maiúsculas, letter-spacing `0.06em`.
- Inputs e botões herdam a fonte.
- Texto da cena usa fontes SVG do sistema: sans, serif, mono, display e hand.
- Não há fontes web locais nem carregamento de fontes personalizadas.

## 4. Componentes visuais

### 4.1 Barras

- `.bar`: superfície horizontal, borda inferior, gap por `--gap`.
- `.bar.bottom`: borda superior.
- Altura mínima baseada em `--ctl`.

### 4.2 Botões

- `.ib`: botão quadrado de ícone.
- `.ib.sm`: variante menor.
- `.ib.on`: estado ativo com cor da família da ferramenta.
- `.btn`: botão com texto/ícone.
- `.btn.pri`: ação principal.
- `.btn.dan`: ação destrutiva.
- `.chip`: etiqueta arredondada.
- `.seg`: controle segmentado.

### 4.3 Campos

- `.inp`: input, select e textarea.
- `.lbl`: rótulo secundário.
- `.row`: linha flexível.
- `.sect`: secção collapsible com `details/summary`.
- `Num`: campo numérico com arrasto no rótulo, setas e botão de keyframe.
- `ColorField`: seletor de cor com HEX, RGB, HSL, paletas e opção “nenhum”.

### 4.4 Painéis

- Cabeçalho `.ph` em alguns contextos.
- Abas de painel na parte superior do painel lateral.
- Conteúdo com scroll independente.
- Secções collapsibles para propriedades.

### 4.5 Modais e popovers

- `.modal-bg`: overlay fixo.
- `.modal`: largura máxima 760 px; variante wide 980 px.
- Em mobile, alinhado ao fundo do ecrã.
- `.pop`: menu/popover posicionado e limitado ao viewport.
- `Modal` fecha com Escape ou clique no overlay.

### 4.6 Feedback

- `.toast`: canto inferior central, variantes `err` e `ok`.
- Menus contextuais com ações e estado destrutivo.
- Dicas `.Hint` quando o modo de aprendizagem está ativo.
- Avisos de desempenho no canto superior esquerdo.

## 5. Layout do estúdio

### 5.1 Desktop — largura ≥ 900 px

```text
┌──────────────────────────────────────────────┐
│ Barra superior: projeto, plano, modos, vista  │
├───────────────────────────┬──────────────────┤
│                           │ Abas do painel   │
│                           ├──────────────────┤
│           Canvas          │ Painel lateral   │
│                           │ 340 px           │
├───────────────────────────┴──────────────────┤
│ Timeline / transporte                        │
├──────────────────────────────────────────────┤
│ Toolbar de ferramentas                       │
└──────────────────────────────────────────────┘
```

### 5.2 Mobile — largura < 900 px

```text
┌────────────────────────────┐
│ Barra superior compacta    │
├────────────────────────────┤
│ Barra de seis modos        │
├────────────────────────────┤
│                            │
│          Canvas            │
│                [vista]     │
├────────────────────────────┤
│ Painel contextual ~40dvh   │
├────────────────────────────┤
│ Timeline                   │
├────────────────────────────┤
│ Toolbar                    │
├────────────────────────────┤
│ Abas de painéis            │
└────────────────────────────┘
```

O breakpoint é 900 px tanto em `Studio.tsx` como nas media queries CSS.

## 6. Navegação e arquitetura de interação

### 6.1 Gestor

- Cabeçalho com marca, estado online, manual, diagnóstico e preferências.
- Barra de ações com Projetos, Modelos, Biblioteca, Novo, Importar, Recuperar e Versões.
- Grelha responsiva de cartões.
- Rodapé com idioma e indicação offline-first.

### 6.2 Estúdio

- Barra superior: gestor, nome do projeto, plano, modos, undo/redo, vista, guardar e menu.
- Canvas central.
- Barra contextual acima da timeline.
- Timeline compacta ou detalhada.
- Toolbar inferior.
- Painel lateral no desktop; no mobile, o painel aberto fica abaixo do canvas, em fluxo, ocupando espaço vertical (altura definida como `40dvh`).

### 6.3 Menu principal

O menu `…` contém:

- Exportar;
- Importar SVG/projeto;
- Biblioteca;
- Guardar + ponto de restauro;
- Versões e recuperação;
- Tutorial;
- Manual;
- Diagnóstico;
- Preferências;
- Reproduzir episódio completo.

## 7. Estados visuais

| Estado | Expressão |
|---|---|
| Selecionado | Contorno azu/acento, alças e fundo de linha |
| Ferramenta ativa | `.ib.on` e cor da família |
| Painel ativo | Aba com fundo de acento |
| Oculto | Texto riscado/opacidade reduzida |
| Bloqueado | Ícone de cadeado |
| Solo | Ícone e estado ativo |
| A guardar | Ponto no botão Guardar |
| Sujo | `•` junto ao nome do projeto |
| Erro | Toast/linha vermelha |
| Sucesso | Toast verde |
| Aviso | Cor `--warn` |
| Indisponível | Opacidade reduzida e controle desativado |

## 8. Interações do canvas

- Alças de escala com tamanho constante em ecrã (`HS / zoom`).
- Alça de rotação acima da caixa.
- Caixa agregada para multiseleção.
- Nós quadrados para cantos, circulares para suaves/simétricos.
- Alças Bézier com linhas de ligação.
- Ossos como polígonos alongados.
- Controladores como círculos com cruz.
- Câmara como moldura tracejada.
- Guias inteligentes em vermelho;
- guias manuais em ciano;
- grelha com padrão SVG;
- onion skin colorido e translúcido.

## 9. Gestos e acessibilidade tátil

- Toque longo: 420 ms antes de abrir variantes.
- Vibração curta opcional via `navigator.vibrate`.
- Dois dedos: zoom e pan; rotação da vista quando a opção de rotação por gestos está ativada (predefinida como ativa).
- Em ecrãs < 900 px, botões de ícone compactos `.ib.sm` têm dimensões mínimas de 34 × 34 px; isto não garante o mesmo tamanho para todos os controlos.
- `touch-action: none` no canvas e timeline para evitar gestos do navegador.
- Rolagem com inércia na timeline móvel.

## 10. Atalhos e affordances

- Atalhos de ferramenta aparecem nos títulos/etiquetas.
- Os botões de ícone `IBtn` recebem `title` e `aria-label`; outros controlos podem depender de texto visível e não ter ambos os atributos.
- Timeline usa `role="slider"` e `role="grid"`.
- Modos usam `role="tablist"`/`tab`.
- Toasts usam `role="status"`.
- Modais usam `role="dialog"`.

### 10.1 Lacunas de acessibilidade

- Não há gestão de foco modal nem focus trap.
- Não há navegação completa por teclado no canvas.
- Contraste depende do tema e de cores escolhidas.
- Ícones são decorativos, mas alguns botões dependem de título/aria-label.
- Não há suporte declarado a leitores de ecrã para a cena.
- `prefers-reduced-motion` está implementado para CSS, mas não para playback.

## 11. Responsividade

- Grelha de projetos: `repeat(auto-fill, minmax(240px, 1fr))`.
- Modelos: `minmax(260px, 1fr)`.
- Biblioteca: `minmax(88px, 1fr)`.
- Modais: bottom sheets abaixo de 720 px.
- Painel lateral: apenas ≥ 900 px.
- Barra de ferramentas: scroll horizontal.

## 12. Internacionalização

- Português é o texto-fonte.
- Inglês é um dicionário PT→EN.
- O idioma altera o estado e remonta Manager/Studio com `key={lang}`.
- O manual em inglês mostra um resumo seguido do manual completo em português.
- Algumas strings permanecem em português ou termos técnicos.

## 13. Movimento e animação da interface

- Transições CSS curtas em botões e barras de progresso.
- `prefers-reduced-motion` remove animações/transições CSS.
- Não há animação de layout em painéis.
- A animação principal é a própria cena, não a chrome da interface.

## 14. Problemas de UX confirmados

- O rótulo “Trazer para a frente”/“Enviar para trás” move apenas uma posição.
- O manual promete tamanho predefinido para Linha, mas o comportamento está quebrado.
- O arrasto de keyframes pode derivar por deslocamento acumulativo.
- Alterar velocidade/loop durante playback não tem efeito imediato.
- O seletor HSL introduz saturação ao mudar matiz de uma cor cinzenta.
- O seletor de cor não suporta alpha.
- A recuperação menciona sempre 1,5 s, mesmo que o autosave tenha sido configurado.
- A pasta de projetos não existe apesar do metadado.
- `previewScale` não tem controlo nem efeito.
- O manual em inglês é parcial.
- Modais não têm focus trap.
- O indicador de armazenamento em memória é a única proteção contra perda de dados.

## 15. Boas práticas para futuras alterações

- Reutilizar tokens e componentes existentes.
- Não introduzir cores hardcoded quando houver token semântico.
- Preservar densidade e alinhamento dos painéis.
- Manter estados desativados, aviso e erro explícitos.
- Testar em 900 px, 720 px e viewports móveis reais.
- Não considerar jsdom prova de layout ou gestos.
- Atualizar este documento quando a navegação, tokens ou padrões de interação mudarem.
