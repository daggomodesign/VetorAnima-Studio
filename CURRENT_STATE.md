# Estado Atual, Riscos e Auditoria — Vetorano

> **Adendo beta.3:** a reprodução de testes, riscos e limitações da edição com o curta estão em [ENTREGA.md](ENTREGA.md) e `validation/`. As observações abaixo descrevem uma auditoria anterior. A nova entrega não constitui uma auditoria geral e não resolve por inferência os demais itens deste histórico.

> **Data da auditoria:** 2026-12-18  
> **Natureza:** relatório não destrutivo; nenhum defeito foi corrigido  
> **Evidências:** código atual, type-check, build, testes e validação externa

## 1. Resumo executivo

O Vetorano está funcionalmente completo para um estúdio vetorial de âmbito reduzido. O motor, a interface, a persistência, os modelos e os exporters estão implementados e os testes atuais passam. No entanto, o produto não está isento de defeitos:

- um aviso crítico de segurança no Vite de desenvolvimento;
- perda de integridade em duplicação animada e desagrupamento de ossos com IK;
- deriva no arrasto de keyframes;
- referências não remapeadas ao duplicar planos;
- riscos de injeção por SVG gerado a partir de projetos nativos;
- validação incompleta de formatos;
- service worker com risco de servir versões antigas;
- testes com verificações fracas e ausência de validação em browser real.

A documentação tem confiança **alta** na descrição da arquitetura e das funcionalidades principais, **média** no comportamento de interfaces complexas e **baixa** em compatibilidade, desempenho e exports dependentes do navegador.

## 2. Ambiente e verificações executadas

| Verificação | Comando | Resultado |
|---|---|---|
| Type-check | `npx tsc --noEmit` | Sem erros |
| Build | `npm run build` | Sucesso |
| Testes do motor | `npx tsx src/diag/run-node.ts` | 23/23 passaram |
| Smoke UI | `npx tsx src/diag/smoke-ui.tsx` | 27/27 passaram |
| Validação externa | `npx tsx src/diag/external-check.ts` + Python | ZIP, WAV e SVG válidos |
| Auditoria npm | `npm audit --json` | 1 aviso crítico |

### 2.1 Artefactos validados

- ZIP com 8 entradas e CRC válido;
- WAV mono, 16 kHz, 10 segundos;
- SVG XML bem formado;
- `.vanim` com 76 965 bytes no episódio de teste;
- round-trip do projeto nativo sem perda de cenas/tracks no teste.

### 2.2 Build

- `dist/index.html`: aproximadamente 642,91 kB;
- gzip: aproximadamente 218,17 kB;
- JS e CSS inline;
- ficheiros públicos copiados para `dist`.

## 3. Defeitos confirmados

“Confirmado” significa que o problema foi reproduzido ou demonstrado por um caminho de código direto. Não significa necessariamente que foi observado num browser real.

### C-001 — Aviso crítico no Vite de desenvolvimento

- **Evidência:** `npm audit` reporta `vite` 7.3.7 no intervalo `>=7.0.0 <7.3.8`.
- **Advisory:** `GHSA-p4f5-76q4-ffq7`.
- **Descrição:** servidor de desenvolvimento exposto em rede permite execução remota de código.
- **Impacto:** desenvolvimento em rede não confiável; build de produção não foi explorado.
- **Correção disponível:** Vite 7.3.8.
- **Estado:** confirmado; não corrigido nesta missão.

### C-002 — Duplicação de objeto animado não desloca keyframes

- **Localização:** `src/core/ops.ts`, `duplicateObjs`.
- **Evidência:** reprodução em memória.
- **Resultado observado:** objeto original em `x=0`; cópia com `x=24`; tracks da cópia continuam `[0, 100]`.
- **Causa no código:** o offset é aplicado a `shot.tracks[root.id]` antes de as tracks clonadas serem adicionadas a `shot.tracks` com `Object.assign`; as tracks novas estão em `c.tracks` nesse momento.
- **Impacto:** a cópia salta para a posição animada original em vez de manter o offset.
- **Estado:** confirmado.

### C-003 — Desagrupar osso deixa IK inválida

- **Localização:** `src/core/ops.ts`, `ungroup`.
- **Evidência:** reprodução em memória.
- **Resultado observado:** a constraint continua presente, mas os ossos já não existem.
- **Impacto:** rigor inválido até validação/recarregamento; possível falha de avaliação ou estado corrompido.
- **Estado:** confirmado.

### C-004 — Arrasto de keyframes aplica deslocamento acumulativo

- **Localização:** `src/ui/Timeline.tsx`, `LayersView`, movimento de `kind === 'key'`.
- **Evidência:** leitura direta do fluxo.
- **Causa:** `df` é calculado como deslocamento total desde `x0`, mas é aplicado a `g2.sel`, que já foi atualizado para as novas posições no movimento anterior.
- **Impacto:** arraste contínuo desloca as chaves mais do que o ponteiro.
- **Estado:** confirmado por inspeção; não reproduzido em browser real.

### C-005 — Duplicar plano não remapeia `follow` nem texto em caminho

- **Localização:** `src/ui/Panels.tsx`, `ProjPanel`.
- **Evidência:** leitura direta.
- **Causa:** o clone remapeia IDs de objetos, pais, tracks e IK, mas não `Obj.d.follow` nem `Obj.d.text.onPath`.
- **Impacto:** referências apontam para objetos do plano original; seguimento de trajetória/texto em caminho deixa de funcionar no plano duplicado.
- **Estado:** confirmado por inspeção.

### C-006 — Unir caminhos pode deixar referências órfãs

- **Localização:** `src/ui/Props.tsx`, `NodeBar`.
- **Evidência:** leitura direta.
- **Causa:** o segundo caminho é removido e a sua track eliminada, mas IK, filhos e referências não são limpos.
- **Impacto:** hierarquia ou constraints inválidas.
- **Estado:** confirmado por inspeção.

### C-007 — Toque simples na Linha não cria comprimento predefinido

- **Localização:** `src/ui/Canvas.tsx`, `endCreate`.
- **Evidência:** leitura direta.
- **Causa:** a verificação de “tiny” para `path` exige `flatten(...).length < 2`, mas uma linha já contém dois pontos.
- **Impacto:** toque simples cria uma linha praticamente invisível, contrariando o manual.
- **Estado:** confirmado por inspeção.

### C-008 — Parâmetros de playback não atualizam o relógio em curso

- **Localização:** `src/ui/Studio.tsx`, `usePlayback`.
- **Evidência:** leitura direta.
- **Causa:** o efeito depende apenas de `playing` e captura `speed`, `range`, `loopMode` e `playScope` no arranque.
- **Impacto:** alterar velocidade, intervalo ou modo durante a reprodução só terá efeito após parar/iniciar.
- **Estado:** confirmado por inspeção.

### C-009 — Tracks só com expressão podem causar erro na timeline

- **Localização:** `src/ui/Timeline.tsx` (`TrackMenu`) e `src/ui/TimelineInfo.tsx`.
- **Evidência:** leitura direta.
- **Causa:** ambos assumem `tr.k[0].f`, mas uma track pode ficar com `k=[]` e `expr` definida.
- **Impacto:** abrir o menu ou a aba Construção pode lançar erro.
- **Estado:** confirmado por inspeção; caso limite não coberto por testes.

### C-010 — Falha ao guardar não impede sair do estúdio

- **Localização:** `src/core/store.ts`, `closeProject` e `saveNow`.
- **Evidência:** leitura direta.
- **Causa:** `saveNow` captura o erro e mostra toast; `closeProject` continua para o gestor.
- **Impacto:** possível perda da última alteração persistida.
- **Estado:** confirmado por inspeção.

### C-011 — Service worker cache-first pode servir versões antigas

- **Localização:** `public/sw.js`.
- **Evidência:** leitura direta.
- **Causa:** uma resposta em cache é devolvida imediatamente enquanto um fetch em paralelo tenta atualizar o cache; o nome `vetoranima-v1` não muda por release e a gravação em segundo plano não é prolongada por `event.waitUntil`.
- **Impacto:** uma visita pode receber conteúdo antigo; a atualização depende de o fetch e a gravação terminarem. A duração do atraso não foi medida em browser real.
- **Estado:** confirmado por inspeção; não testado em browser real.

### C-012 — Recuperação não é limpa após restaurar/abrir snapshot

- **Localização:** `src/ui/Wizards.tsx`, `RecoveryWizard`.
- **Evidência:** leitura direta.
- **Causa:** `openProject` e `restoreVersion` persistem o projeto, mas não chamam `clearRecovery`.
- **Impacto:** snapshots antigos podem permanecer e confundir a lista de recuperação.
- **Estado:** confirmado por inspeção.

### C-013 — Matiz de cinzento introduz saturação

- **Localização:** `src/ui/widgets.tsx`, `ColorField`.
- **Evidência:** leitura direta.
- **Causa:** o slider H usa `hsl[1] || 60`, pelo que uma cor com saturação zero passa a usar 60 % ao alterar o matiz.
- **Impacto:** resultado inesperado no seletor de cor.
- **Estado:** confirmado por inspeção.

### C-014 — Manual e rótulos divergem do comportamento

- **Localização:** `src/ui/Docs.tsx`, `src/ui/Panels.tsx`, `src/ui/Wizards.tsx`.
- **Exemplos:**
  - toque simples em Linha prometido, mas defeituoso;
  - “Trazer para a frente” move apenas uma posição;
  - recuperação indica sempre 1,5 s apesar da preferência;
  - comentário de testes refere `npm run test:engine`, script inexistente.
- **Estado:** confirmado.

## 4. Riscos de segurança confirmados na superfície de código

### S-001 — SVG gerado e injetado com `innerHTML`

- **Localização:** `src/ui/Canvas.tsx`, `src/engine/render.ts`, `src/ui/Library.tsx`, `src/io/export.ts`.
- **Evidência:** uso direto de `innerHTML`/`dangerouslySetInnerHTML` e interpolação de valores do projeto em atributos SVG.
- **Fator agravante:** projetos `.vanim` são validados de forma mínima e podem conter strings arbitrárias.
- **Impacto potencial:** injeção de markup/script em contexto SVG, dependendo do navegador e do valor.
- **Limitação:** não foi executado um exploit nem validado num browser real.
- **Classificação:** superfície de risco confirmada; explorabilidade não demonstrada.

### S-002 — Validação incompleta de `.vanim`

- **Localização:** `src/io/native.ts`.
- **Evidência:** não são validados profundamente tipos, IDs, cores, URLs, strings, ciclos de pais ou referências internas.
- **Impacto:** projetos malformados podem provocar exceções ou comportamento inesperado.
- **Classificação:** risco confirmado.

### S-003 — Log de diagnóstico e relatório

- **Localização:** `src/diag/log.ts`, `src/ui/Diagnostics.tsx`.
- **Avaliação:** o log é limitado a 50 entradas e truncado a 300 caracteres; o relatório declara não conter conteúdo de projetos.
- **Risco residual:** user agent, dimensões de ecrã e mensagens de erro podem conter informação do dispositivo.
- **Classificação:** risco baixo, documentado.

## 5. Riscos técnicos suspeitos ou não verificados

| ID | Risco | Evidência | Confiança |
|---|---|---|---|
| R-001 | Exportações PNG grandes podem esgotar memória | Todos os Blobs são acumulados em `ZipWriter.parts` | Média |
| R-002 | `IndexedDB.all` lê chaves e valores em transações separadas | Possível inconsistência sob escrita concorrente | Média |
| R-003 | A abertura do IndexedDB não tem timeout | Promise pode ficar pendente em contexto bloqueado | Média |
| R-004 | Cache global de ativos pode reutilizar ID de outro projeto | `assets.ts` usa Map global por ID | Baixa |
| R-005 | `parseProject` pode lançar TypeError em estrutura muito corrompida | Validação assume `scenes/shots/objects` | Média |
| R-006 | IDs/valores importados podem contaminar seletores do player SVG+dados | Interpolação em HTML/JSON | Média |
| R-007 | `saveProject` muta `modified` no objeto de estado | Atualização fora de `set` | Média |
| R-008 | Reparent pode deixar animação visual incorreta | Remove apenas algumas tracks de transformação | Média |
| R-009 | Agrupar objetos com pais diferentes não reúne todos | `groupObjs` filtra pelo pai do primeiro | Alta |
| R-010 | Dividir caminho cria ID manual e não remapeia referências | `NodeBar` | Média |
| R-011 | SMIL não cobre forma, efeitos, rosto, visibilidade ou transições | `buildAnimatedSVG` | Alta |
| R-012 | SVG+dados anima só matrizes e opacidade | `buildSvgPlusData` | Alta |
| R-013 | WebP animado pode não ser interoperável | Mux próprio; sem decoder real validado | Média |
| R-014 | Vídeo em tempo real pode perder quadros ou áudio sincronizado | MediaRecorder e relógio de parede | Alta |
| R-015 | Service worker pode ativar sem pré-cache completo | `catch(() => {})` no install | Alta |

## 6. Dependências frágeis

- **Vite 7.3.7:** aviso crítico confirmado.
- **MediaRecorder:** altamente dependente do navegador, codec e plataforma.
- **Canvas WebP:** deteção por `toDataURL`, mas codificação real pode variar.
- **SMIL:** suporte desigual entre navegadores e aplicações externas.
- **CompressionStream/DecompressionStream:** a ausência de qualquer uma leva à gravação `.vanim` em JSON puro e impede abrir ficheiros gzip nesta implementação.
- **IndexedDB:** pode estar indisponível, bloqueado ou sujeito a quota.
- **Fonte do sistema:** aparência do texto varia entre plataformas.
- **`polygon-clipping`:** booleanas são aproximações e podem ser custosas em paths densos.

## 7. Lacunas de teste

- `selftests.ts` contém uma verificação de mola com `|| true`, que não prova o assert pretendido.
- `smoke-ui.tsx` contém uma verificação `... || true` para a avaliação de personagem.
- O teste de desempenho impõe limite apenas à avaliação, não à renderização.
- O smoke test filtra erros “Not implemented” do jsdom, podendo esconder falhas de Canvas.
- Não há testes de:
  - duplicação animada;
  - desagrupamento com IK;
  - arrasto contínuo de keyframes;
  - duplicação de planos com `follow`/`onPath`;
  - tracks só com expressão;
  - sanitização de `.vanim`;
  - service worker e atualização de cache;
  - exportação real de vídeo/WebP;
  - acessibilidade;
  - compatibilidade cruzada.

## 8. Limitações conhecidas que não são necessariamente bugs

- Ausência de malha, pintura raster, PSD/AI/PDF/Lottie, batch export, fontes personalizadas e múltiplas faixas de áudio.
- Vídeo em tempo real pode omitir quadros.
- SVG animado cobre apenas um subconjunto de propriedades.
- Texto em caminho ignora a transformação do caminho.
- Booleanas são poligonais.
- Lip sync é heurístico.
- IK é limitado a dois ossos.
- Não há colaboração, sincronização ou backend.
- O fallback de armazenamento em memória não persiste após recarregar.
- O manual em inglês é parcial.

## 9. Áreas não analisadas ou não verificadas

- Execução em Chrome, Firefox, Safari, Edge e browsers Android/iOS reais.
- Gestos multitouch, pressão de caneta e orientação em dispositivos físicos.
- Service worker após atualização de release.
- Instalação PWA e comportamento do manifesto.
- Exportação PNG rasterizada real.
- Gravação MP4/WebM real e sincronização de áudio.
- Descodificação de WebP animado em visualizadores externos.
- Reprodução SMIL em navegadores e aplicações externas.
- Quotas, persistência e privacidade do IndexedDB em contexto real.
- Acessibilidade com leitores de ecrã e navegação por teclado.
- Segurança explorável de SVG/`.vanim`.
- Desempenho em ARM, dispositivos modestos e projetos maiores que o teste sintético.
- Compatibilidade do build aberto diretamente do disco em todos os browsers.

## 10. Discrepâncias com documentação anterior

O repositório continha documentação embutida e comentários que descrevem o produto. As principais discrepâncias registadas são:

| Documentação/evidência anterior | Estado atual |
|---|---|
| Comentário refere `npm run test:engine` | Script não existe em `package.json` |
| Manual promete toque simples com tamanho padrão para Linha | Defeito C-007 |
| Manual/UX sugere “trazer para a frente” como ação extrema | Move uma posição |
| Recuperação indica 1,5 s fixos | Autosave é configurável |
| Manual diz que o episódio tem áudio | O template Tóquio adiciona áudio; `buildTokyoChase()` isolado não |
| Diagnóstico lista WebCodecs/OPFS | São detetados, mas não usados para exportação/persistência |
| README externo menciona 27 verificações de UI | Confirmado no código, mas com verificações fracas |

Não foi encontrado `README.md` na raiz do workspace atual. Esta suite documental passa a ser a referência principal.

## 11. Prioridade de risco, sem execução de correções

| Prioridade | Área | Motivo |
|---|---|---|
| Crítica | Vite de desenvolvimento | Advisory crítico com correção disponível |
| Alta | Sanitização de SVG/`.vanim` | Possível injeção e validação fraca |
| Alta | Integridade de duplicação/desagrupamento | Perda de referências e animação incorreta |
| Alta | Arrasto de keyframes | Operação central incorreta |
| Alta | Falha silenciosa ao guardar/sair | Risco de perda de dados |
| Média | Service worker | Pode servir conteúdo antigo; atualização de cache não validada em browser real |
| Média | Validação de formatos | Exceções e estados inválidos |
| Média | Testes fracos | Falsa confiança |
| Média | Exports dependentes do browser | Compatibilidade incerta |
| Baixa | UX e rótulos | Confusão e divergência documental |

## 12. Nível de confiança

| Área | Confiança | Justificação |
|---|---|---|
| Estrutura de diretórios e módulos | Alta | Inspeção completa |
| Modelo de dados e arquitetura do motor | Alta | Código, tipos e testes |
| Funcionalidades principais do motor | Alta | 23/23 testes |
| Fluxos básicos da UI | Média-alta | 27/27 smoke checks em jsdom |
| Persistência IndexedDB | Média | Testes com fake-indexeddb |
| Formatos ZIP/WAV/SVG/`.vanim` | Alta para estrutura; média para interoperabilidade | Validação externa |
| Exportação PNG/vídeo/WebP real | Baixa | Sem browser real |
| Offline/service worker | Baixa-média | Código claro, sem teste real |
| Mobile e gestos | Baixa | Sem dispositivo físico |
| Segurança explorável | Baixa | Superfície identificada, exploit não testado |
| Intenções originais dos criadores | Desconhecida | Sem evidência histórica |

## 13. Parecer final

O produto é uma base real e substancial, não uma casca visual. O motor, o modelo de dados, os conteúdos editáveis e os formatos estão implementados. Os problemas atuais são localizados e documentáveis, mas alguns afetam a integridade do trabalho e devem ser tratados como missões individuais antes de expansir o produto.

A próxima ação recomendada não é uma refatoração geral. É aplicar a constituição de desenvolvimento e executar correções únicas, começando pela segurança do Vite, sanitização/validação e integridade das operações de edição, cada uma com teste de regressão.
