# Identidade do Produto — VetorAnima Studio

> **Documento de identidade derivado de evidências**  
> **Data:** 2026-12-18  
> **Leitura recomendada:** [PROJECT_DNA.md](PROJECT_DNA.md) para contexto e [CURRENT_STATE.md](CURRENT_STATE.md) para limitações

## 1. Método de leitura

Este documento separa três níveis:

1. **Facto observado:** confirmado diretamente no código, na interface, nos formatos ou nos testes.
2. **Inferência fundamentada:** conclusão provável, mas não declarada pelos autores.
3. **Proposta normativa:** formulação recomendada para orientar a evolução futura.

Não foi encontrado um manifesto de marca, uma estratégia escrita ou uma declaração formal de missão. Por isso, missão, visão, valores e filosofia são apresentados como inferências/propostas, não como história oficial.

## 2. Identidade observada

| Atributo | Conclusão | Evidência |
|---|---|---|
| Nome oficial visível | VetorAnima Studio | `index.html`, `public/manifest.webmanifest`, `src/core/util.ts` |
| Nome curto | VetorAnima | `APP_NAME`, manifesto |
| Categoria | Estúdio de animação 2D vetorial | Manual embutido, ferramentas, motor e exports |
| Natureza | Aplicação web local/offline-first | React/Vite, IndexedDB, service worker, single-file build |
| Modelo de trabalho | Projeto editável por camadas, cenas, planos e keyframes | `core/types.ts`, `engine/scene.ts`, UI |
| Meio visual | SVG vetorial gerado por um motor próprio | `engine/render.ts`, `ui/Canvas.tsx` |
| Público declarado | Não encontrado | Ausência de documento estratégico |
| Licença do conteúdo demo | CC0 para o episódio e biblioteca originais | `content/tokyo.ts`, `content/library.ts` |

## 3. Propósito

**Facto observado:** o produto oferece um fluxo completo para desenhar, animar, fazer rig, compor, importar SVG, guardar localmente e exportar animação.

**Inferência:** o propósito não é apenas “exportar vídeo”, mas manter uma **fonte vetorial editável** que possa ser revisada, recuperada e convertida em diferentes formatos.

**Proposta de formulação:**

> Proporcionar um estúdio de animação vetorial autónomo no navegador, no qual o utilizador cria, edita, anima e conserva projetos locais com liberdade de formato.

## 4. Problema resolvido

O produto aborda quatro problemas observáveis:

1. **Dependência de instalações e serviços:** a aplicação é distribuída como HTML único e funciona localmente após carregamento.
2. **Perda de editabilidade:** o projeto nativo `.vanim` preserva objetos, tracks, rig, câmara, áudio e ativos.
3. **Compatibilidade de exportação:** oferece vários caminhos — PNG exato, SVG, WebP, vídeo suportado e formato nativo.
4. **Continuidade do trabalho:** autosave de recuperação, versões e histórico reduzem a perda de trabalho após sessões interrompidas.

## 5. Público-alvo provável

| Segmento | Necessidade provável | Evidência no produto |
|---|---|---|
| Criadores independentes | Produzir animação sem infraestrutura complexa | Gestor simples, biblioteca, modelos, exportação |
| Educadores e estudantes | Aprender com projetos editáveis | Tutorial, manual, modelos didáticos, diagnóstico |
| Criadores de conteúdo social | Formatos verticais e explicativos | Preset 9:16, texto animado, modelo explicativo |
| Utilizadores offline ou com hardware modesto | Ferramenta local e modo leve | Service worker, modo `light`, SVG |
| Criadores de narrativa curta | Planos, câmaras, transições e áudio | Episódio demo de 12 planos |
| Agentes e programadores | Estrutura determinística e documentável | Motor puro, TypeScript, formatos JSON, testes |

**Limitação:** estes segmentos são inferidos a partir de funcionalidades e conteúdo; não há pesquisa de utilizadores ou declaração de mercado no repositório.

## 6. Casos de utilização

- Criar um ciclo de caminhada ou corrida com personagem riggado.
- Produzir uma animação explicativa com texto revelado, ícones e mola.
- Criar conteúdo vertical com título animado.
- Montar uma cena com parallax, personagens, câmara e transições.
- Fazer lip sync aproximado a partir de uma faixa de áudio.
- Importar SVG simples e continuar a edição como objetos vetoriais.
- Guardar um projeto local, criar pontos de restauro e retomar após falha.
- Exportar uma sequência PNG exata e converter externamente para MP4.
- Reutilizar objetos, personagens, poses e movimentos através da biblioteca.

## 7. Funcionalidades diferenciadoras

### 7.1 Editabilidade real do demo

O episódio “Perseguição em Tóquio” não é um vídeo pré-renderizado. É construído em [`src/content/tokyo.ts`](src/content/tokyo.ts) com objetos, hierarquia, keyframes, rig, IK, câmaras e transições. Os testes confirmam 12 planos, 2 880 quadros, 2 017 objetos e 2 194 keyframes.

### 7.2 SVG como núcleo visual

A cena é avaliada num estado por quadro e renderizada como SVG. Isso permite:

- zoom vetorial no editor;
- exportação SVG direta;
- filtros e gradientes nativos do SVG;
- uma separação clara entre modelo e apresentação.

### 7.3 Rig acessível

O produto combina ossos, controladores, pivôs, hierarquia, FK, IK de dois ossos, rostos paramétricos, visemas e movimentos. Não é um rigger industrial, mas oferece um caminho integrado para animação de personagens.

### 7.4 Exportação com alternativa exata

Quando o navegador não suporta MP4/WebM, o produto não simula a exportação. Oferece uma sequência PNG quadro a quadro, WAV alinhado, manifesto e scripts FFmpeg. Essa é uma decisão de produto observável e coerente com a filosofia de honestidade técnica.

### 7.5 Autonomia documental

O produto já inclui manual, tutorial, diagnóstico e testes. Esta suite de documentos amplia essa autonomia para permitir continuidade entre agentes sem histórico conversacional.

## 8. Proposta de valor

**Inferência:** o valor central é a combinação de **controle criativo local**, **editabilidade vetorial** e **saída interoperável**, sem a complexidade de uma suite profissional instalada.

**Proposta de posicionamento:**

> Um estúdio vetorial de animação para o navegador: suficientemente estruturado para criar personagens, cenas e episódios editáveis; suficientemente autónomo para trabalhar offline e exportar sem ficar preso a um formato.

## 9. Posicionamento e limites

O produto posiciona-se entre:

- editores vetoriais simples, que não têm timeline/rig;
- ferramentas de animação profissionais, que exigem mais hardware e complexidade;
- geradores de vídeo automáticos, que sacrificam editabilidade.

Não deve ser posicionado como:

- substituto de pintura raster;
- ferramenta de malha e deformação orgânica avançada;
- importador universal de formatos proprietários;
- garante de exportação MP4 em qualquer dispositivo;
- sistema colaborativo ou serviço cloud — não existem no código.

## 10. Missão proposta

> **Missão:** permitir que utilizadores criem, editem, animem e exportem animação 2D vetorial localmente, preservando a autonomia, a editabilidade e a interoperabilidade do trabalho.

**Relação com o código:** gestor local, objetos vetoriais, motor de animação, biblioteca, `.vanim`, exports múltiplos e modo offline.

## 11. Visão proposta

> **Visão:** ser um estúdio vetorial durável e acessível, em que qualquer pessoa possa aprender, criar e recuperar projetos editáveis sem depender de serviços remotos ou de memória institucional.

**Relação com o código:** tutorial, manual, modelos editáveis, diagnóstico, documentação e testes.

## 12. Valores propostos

| Valor | Manifestação esperida | Evidência |
|---|---|---|
| Soberania dos dados | Projetos e ativos guardados no dispositivo | IndexedDB, `.vanim`, ausência de backend |
| Editabilidade | Nenhum resultado deve substituir a fonte vetorial | Modelo de objetos e projeto nativo |
| Honestidade técnica | Limitações devem ser detetadas e comunicadas | Diagnóstico, avisos de exportação, verificação de blob |
| Simplicidade funcional | Fluxos diretos e modos contextuais | Toolbar, seis modos, painéis |
| Interoperabilidade | Formatos abertos e alternativas | SVG, PNG, WAV, JSON, ZIP |
| Acessibilidade local | Funcionar offline e em dispositivos modestos | Service worker, modo leve |
| Continuidade | Conhecimento preservado fora das conversas | Esta suite documental |

## 13. Filosofia proposta

1. **Código e documentação são a memória do produto.** Conversas anteriores não são fonte de verdade.
2. **Capacidade real vale mais que aparência de capacidade.** Uma funcionalidade não deve ser substituída por simulação.
3. **O formato editável é primeiro.** Exportações são derivações; o projeto nativo é a fonte.
4. **O navegador é uma plataforma, não uma garantia.** Recursos precisam de deteção, fallback e diagnóstico.
5. **A interface deve revelar complexidade progressivamente.** O básico deve ser simples; rig, curvas e composição ficam disponíveis por modos.
6. **Limitações fazem parte da identidade.** Devem ser documentadas, não escondidas.

## 14. Princípios de preservação da identidade

Futuras alterações devem:

- manter o nome e a categoria de estúdio de animação 2D vetorial;
- preservar a possibilidade de editar projetos existentes;
- não retirar formatos ou fluxos sem migração explícita;
- manter funcionamento local e sem backend como requisito;
- não introduzir dependência de nuvem como condição para usar o produto;
- continuar a distinguir implementação real de protótipo;
- atualizar esta identidade se a evidência do produto mudar de forma material.

## 15. Informações que não podem ser afirmadas

Não há evidência suficiente para afirmar:

- quem foram os criadores ou quais eram os requisitos originais;
- qual o modelo de negócio ou licença do código-fonte;
- se existe uma estratégia comercial ou roadmap;
- se o público pretendido foi validado com utilizadores;
- se todas as funcionalidades foram testadas em hardware real;
- se decisões técnicas específicas resultaram de requisitos formais.

Estas informações devem ser tratadas como **desconhecidas**, não preenchidas por inferência.
