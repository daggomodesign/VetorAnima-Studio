# VetorAnima Studio — DNA do Projeto

> **Estado:** documentação de auditoria autónoma  
> **Data da auditoria:** 2026-12-18  
> **Base de evidência:** ficheiros atuais do repositório, execução de type-check/build, testes do motor, smoke tests da UI e validação externa de artefactos  
> **Natureza deste documento:** apresentação e índice de navegação; não substitui o manual, a arquitetura nem o registo de funcionalidades

## 1. O que é o VetorAnima Studio

**VetorAnima Studio** é um estúdio de animação 2D vetorial que funciona no navegador e foi concebido para operar localmente, sem depender de um servidor de criação ou de uma ligação permanente à Internet. O produto permite criar projetos editáveis, desenhar formas e caminhos, animar propriedades, montar rigs simples, controlar personagens e câmaras, importar SVG e exportar o trabalho em vários formatos.

O nome visível é **VetorAnima Studio**. A constante interna `APP_FULL` está em [`src/core/util.ts`](src/core/util.ts), o título da aplicação em [`index.html`](index.html) e o nome curto no manifesto em [`public/manifest.webmanifest`](public/manifest.webmanifest).

O produto não é um leitor de vídeo nem uma aplicação de pintura raster. A cena é mantida como uma estrutura de objetos vetoriais serializáveis e avaliada por quadro; o resultado é transformado em SVG para visualização e exportação. O palco interativo usa SVG; a API Canvas 2D é usada, entre outras tarefas, para rasterizar SVG durante exports e gerar miniaturas.

## 2. Problema que resolve

O VetorAnima Studio procura tornar a criação de animação vetorial acessível sem instalar uma suite pesada e sem entregar o controle criativo a um serviço remoto. Resolve, em particular:

- criação de animações 2D editáveis a partir de formas, caminhos, texto e personagens parametrizados;
- organização de narrativas em cenas, planos e transições;
- animação por keyframes, curvas, expressões e movimentos reutilizáveis;
- rigging elementar com hierarquia, FK, IK de dois ossos e controladores faciais;
- persistência local do projeto e recuperação após interrupções;
- exportação interoperável, incluindo uma alternativa exata quando o navegador não consegue gravar vídeo diretamente.

## 3. Público-alvo provável

A audiência não está declarada num documento estratégico. Com base na interface, no conteúdo e nos fluxos implementados, o público provável é:

- criadores independentes de animação 2D e motion design;
- educadores e estudantes que precisem de uma ferramenta local e leve;
- criadores de conteúdo vertical e explicativo;
- utilizadores de dispositivos modestos ou com conectividade intermitente;
- programadores e agentes que precisem de gerar ou editar projetos vetoriais de forma determinística.

Esta é uma **inferência de produto**, não uma intenção comprovada dos autores.

## 4. Como funciona, em alto nível

```mermaid
flowchart LR
  A[Gestor de projetos] --> B[Projeto: cenas e planos]
  B --> C[Objetos vetoriais e hierarquia]
  C --> D[Keyframes, curvas, expressões e rig]
  D --> E[Avaliação por quadro]
  E --> F[Renderização SVG]
  F --> G[Canvas interativo]
  F --> H[Exportação]
  C --> I[IndexedDB e recuperação]
  H --> J[PNG ZIP / SVG / WebP / vídeo / .vanim]
```

Um **projeto** contém metadados, resolução, FPS, paleta, ativos, áudio e uma lista de **cenas**. Cada cena contém **planos** (`shots`). Cada plano contém objetos, tracks de animação, restrições IK, marcadores, guias, câmara e transição de entrada.

As propriedades animáveis ficam em `Obj.p`; os dados não animáveis ficam em `Obj.d`. A animação é descrita por `tracks[objeto][propriedade]`. O motor avalia essa estrutura para um quadro, calcula matrizes e produz SVG. A interface não desenha cada objeto através de uma árvore React: injeta o SVG gerado no canvas e mantém overlays de interação em React/SVG.

## 5. Capacidades diferenciadoras observadas

- **Offline-first:** aplicação, modelos, biblioteca, manual e episódio demo são locais.
- **Projeto realmente editável:** o episódio demonstrativo é gerado como 2 017 objetos e 2 194 keyframes, não como vídeo incorporado.
- **Renderização vetorial própria:** SVG é a representação central da cena.
- **Rig e personagens incluídos:** cinco estilos de personagem, esqueletos hierárquicos, IK, expressões e lip sync aproximado.
- **Exportação resiliente:** sequência PNG + WAV + manifesto + scripts FFmpeg como caminho exato quando MP4/WebM em tempo real não está disponível.
- **Documentação embutida:** manual, tutorial e diagnóstico acessíveis dentro da aplicação.
- **Persistência local com versões:** IndexedDB, recuperação automática e pontos de restauro.

## 6. Missão, visão, valores e filosofia

Como não existe um manifesto estratégico no projeto, estas formulações são **propostas inferidas** e estão desenvolvidas em [PRODUCT_IDENTITY.md](PRODUCT_IDENTITY.md):

- **Missão:** permitir criar, editar, animar e exportar animação 2D vetorial de forma local, editável e interoperável.
- **Visão:** oferecer uma experiência de estúdio vetorial autónomo, acessível e durável, em que o utilizador mantenha a propriedade e a editabilidade do trabalho.
- **Valores:** soberania dos dados, editabilidade, simplicidade funcional, interoperabilidade, honestidade sobre limitações e continuidade do conhecimento.
- **Filosofia:** o produto deve preferir capacidades reais a simulações, formatos abertos a dependências opacas e documentação a memória conversacional.

## 7. Estado verificado

| Verificação | Resultado |
|---|---|
| `npx tsc --noEmit` | Sem erros |
| `npm run build` | Sucesso; `dist/index.html` com cerca de 643 kB |
| Motor automático | 23/23 grupos passaram |
| Smoke tests da UI | 27/27 verificações passaram |
| ZIP externo | Estrutura e CRC válidos |
| WAV externo | WAV mono de 16 kHz válido |
| SVG externo | XML bem formado |
| `.vanim` | Serialização/compressão e ida e volta verificadas |
| Auditoria npm | 1 aviso crítico no Vite de desenvolvimento; ver [CURRENT_STATE.md](CURRENT_STATE.md) |

Os testes não substituem validação em navegadores e dispositivos reais. A documentação distingue sempre o que foi executado do que apenas foi inspecionado.

## 8. Limitações estruturais mais importantes

- Não há deformação por malha, pintura raster nem importação direta de PSD/AI/PDF/Lottie.
- A exportação de vídeo depende de `MediaRecorder` e pode omitir quadros em dispositivos lentos.
- O SVG animado cobre apenas um subconjunto das propriedades.
- Existe áudio, mas apenas uma faixa por projeto.
- Há defeitos confirmados em duplicação animada, desagrupamento de ossos com IK, arrasto de keyframes e preservação de referências ao duplicar planos.
- O Vite 7.3.7 tem um aviso crítico de segurança no servidor de desenvolvimento.

O inventário e as evidências estão em [FEATURE_REGISTRY.md](FEATURE_REGISTRY.md) e [CURRENT_STATE.md](CURRENT_STATE.md).

## 9. Mapa da documentação

| Documento | Quando consultar |
|---|---|
| [PROJECT_DNA.md](PROJECT_DNA.md) | Visão geral, identidade e navegação |
| [PRODUCT_IDENTITY.md](PRODUCT_IDENTITY.md) | Missão, visão, valores e posicionamento |
| [PRODUCT_MANUAL.md](PRODUCT_MANUAL.md) | Como utilizar o produto |
| [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md) | Como o sistema está construído |
| [FEATURE_REGISTRY.md](FEATURE_REGISTRY.md) | O que existe e em que estado |
| [TECHNICAL_SPECIFICATION.md](TECHNICAL_SPECIFICATION.md) | Tecnologias, formatos, APIs e execução |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Interface, interações e padrões visuais |
| [DEVELOPMENT_CONSTITUTION.md](DEVELOPMENT_CONSTITUTION.md) | Regras para futuras missões de desenvolvimento |
| [CURRENT_STATE.md](CURRENT_STATE.md) | Riscos, defeitos, lacunas e confiança |
| [PROJECT_GLOSSARY.md](PROJECT_GLOSSARY.md) | Terminologia e nomenclatura |

## 10. Arranque rápido

```bash
npm install
npm run dev
```

Verificação:

```bash
npx tsc --noEmit
npm run build
npx tsx src/diag/run-node.ts
npx tsx src/diag/smoke-ui.tsx
```

Os comandos de teste não estão registados como scripts npm; devem ser executados com `npx tsx`, como acima. O build de produção é servido a partir de `dist/index.html`.

## 11. Princípio de continuidade

Esta suite documental foi escrita sem acesso às conversações dos criadores. O código atual e estes documentos são a referência disponível. Nenhum futuro agente deve inventar decisões históricas ou remover capacidades por não conhecer a sua origem. As regras permanentes estão em [DEVELOPMENT_CONSTITUTION.md](DEVELOPMENT_CONSTITUTION.md).
