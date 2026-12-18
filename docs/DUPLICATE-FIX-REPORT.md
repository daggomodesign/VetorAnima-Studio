# VetorAnima Studio — investigação e correção: duplicação de objetos animados

**Data:** 2026-12-18 · **Base:** ZIP do commit `1240ff23a50fb89392cc788557dbab93b3fb476d` · **Builder:** `build_offline.py` (fora do ZIP)

## Resumo

- **Problema reproduzido** com 7 testes novos **antes** da correção: **23/30** passaram; todos os 7 testes de duplicação falharam.
- **Causa:** `duplicateObjs` procurava as trilhas da cópia em `shot.tracks[root.id]`, mas `root.id` é o **id novo** da cópia e `shot.tracks` ainda contém apenas os ids do original. A verificação era um **no-op**. O `root.p.x/y += offset` deslocava apenas a posição base, que é **sobreposta pelas trilhas X/Y** em `evalProps` (inclusive fora das chaves, porque `evalTrack` satura nos extremos).
- **Correção:** deslocar os keyframes X/Y da **raiz da cópia** em `c.tracks[root.id]`, antes de `Object.assign(shot.tracks, c.tracks)`. As trilhas originais e as trilhas locais dos descendentes não são tocadas.
- **Depois:** **30/30** no Node e **30/30** no Diagnóstico dentro do HTML offline, em Chromium headless.

## 1. Reprodução antes da correção

Código original em `src/core/ops.ts`:

```ts
const root = c.objects[0];
root.p.x += offset; root.p.y += offset;
if (shot.tracks[root.id]) for (const k of ['x', 'y']) shot.tracks[root.id][k]?.k.forEach((kk) => (kk.v += offset));
// ...
Object.assign(shot.tracks, c.tracks); shot.ik.push(...c.ik);
```

A hipótese do pedido ("ajustar as trilhas antes de adicionar as trilhas copiadas") está parcialmente certa: a ordem também está errada, mas o problema principal é a **chave/mapa errados**. `root.id` é o id da cópia; `shot.tracks` é o mapa do original. Assim, `shot.tracks[root.id]` é `undefined` e a linha nunca executa. Se fosse usado `shot.tracks[src.id]`, a correção corruptaria o original — por isso o alvo correto é `c.tracks[root.id]`.

Saída real antes da correção (`npx tsx src/diag/run-node.ts`):

```text
FAIL  Duplicação: objeto animado em X e Y mantém animação e deslocamento  valores X deslocados esperado [124,204,84] obtido [100,180,60]
FAIL  Duplicação: grupo animado preserva trilhas do grupo e dos filhos  trilha X do grupo deslocada esperado [64,114,64] obtido [40,90,40]
FAIL  Duplicação: hierarquia de 3 níveis preserva animação relativa  trilha X do pai deslocada esperado [44,104,44] obtido [20,80,20]
FAIL  Duplicação: personagem com ossos e IK preserva rig e animação  trilha X da raiz deslocada esperado [24,64,24] obtido [0,40,0]
FAIL  Duplicação: seleção múltipla desloca cada cópia  A cópia X esperado [24,74,24] obtido [0,50,0]
FAIL  Duplicação: copiar apenas um filho mantém o pai original  X local deslocado esperado [34,84,34] obtido [10,60,10]
FAIL  Duplicação: objeto estático e trilhas isoladas em X ou Y  trilha X deslocada esperado [74,124,74] obtido [50,100,50]
23/30 passaram
```

Repare que os valores obtidos são exatamente os valores do original: a cópia animava **no mesmo sítio**.

## 2. Correção

```diff
-    if (shot.tracks[root.id]) for (const k of ['x', 'y']) shot.tracks[root.id][k]?.k.forEach((kk) => (kk.v += offset));
+    // O deslocamento tem de ser aplicado às trilhas DA CÓPIA (c.tracks). shot.tracks ainda não
+    // contém o id novo (a linha anterior era um no-op) e nunca se deve tocar nas trilhas do original.
+    // Só a raiz é deslocada: as trilhas dos descendentes são locais e viajam com a raiz.
+    const rt = c.tracks[root.id];
+    if (rt) for (const k of ['x', 'y']) for (const kk of rt[k]?.k ?? []) if (typeof kk.v === 'number') kk.v += offset;
```

Propriedades preservadas:

- A animação da cópia mantém quadros, interpolações, ciclos e valores (deslocados em X/Y).
- As trilhas locais dos filhos/netos **não** são deslocadas (seriam deslocadas duas vezes); viajam com a raiz.
- O original (objetos, trilhas e IK) é comparado porDeepEqual antes/depois em todos os cenários.
- IK clonado mantém `upper/lower/target` remapeados para os ids da cópia, `on`, `bend` e nome.
- A seleção de um filho sem o pai mantém `parent` original e desloca apenas as trilhas locais do filho.

## 3. Testes de regressão adicionados (`src/diag/selftests.ts`)

| Teste | Cobre | Verificações principais |
| --- | --- | --- |
| Objeto animado em X e Y | objeto simples | keyframes X/Y +24; 7 quadros (incl. ciclo loop); interpolações e ciclo preservados; original intacto |
| Grupo animado | grupo + filho | trilhas do grupo deslocadas; trilhas locais do filho inalteradas; pai/filho remapeados |
| Hierarquia de 3 níveis | pai → filho → neto | 3 níveis deslocados no mundo; trilhas relativas intactas; links remapeados |
| Personagem com ossos e IK | rig completo | todos os objetos copiados; 4 IK remapeados e com `on/bend/nome`; 6 ossos/alvos em 7 quadros; erro IK preservado |
| Seleção múltipla | 2 objetos animados | 2 cópias, ids distintos, cada uma deslocada |
| Copiar apenas um filho | filho com pai fora da seleção | pai original mantido; irmão não copiado; trilhas do pai/irmão intactas |
| Estático e trilhas isoladas | sem animação, só X, só Y | offset base; X/Y independentes; nenhuma trilha inventada |

## 4. Validação executada

| Verificação | Resultado |
| --- | --- |
| `npx tsc --noEmit` | limpo (0 erros) |
| `npx tsx src/diag/run-node.ts` | **30/30** |
| `npx tsx src/diag/smoke-ui.tsx` | **35/35** (ver nota abaixo) |
| `npm run build` | OK — `dist/index.html` |
| `python3 build_offline.py` | OK — `VetorAnima-Studio-offline.html`, **653 264 bytes** |
| HTML offline em `file://` (Chromium headless 161, Linux) | 0 pedidos externos, 0 `pageerror`, 0 erros de consola |
| Diagnóstico dentro do HTML offline | **30/30**; os 7 testes de duplicação com ✓ |
| Canvas do episódio demo | SVG com 30 841 caracteres |
| Viewport 390×844 | renderiza; **simulação**, não telemóvel real |

Nota sobre o smoke test: numa execução anterior falhou apenas «Reprodução avança quadros (frame=-7)», um teste de temporização do jsdom que **não chama `duplicateObjs`**. Repetido com o código corrigido, passou **35/35** (`frame=18`); também passou com o `ops.ts` original. É uma falha intermitente do harness, não uma regressão desta correção.

Capturas em `validation/`: gestor desktop, diagnóstico com a suite, estúdio do episódio demo e gestor em viewport móvel.

## 5. Limitações e casos não cobertos

> Nota da atualização: o caso de expressões não aditivas descrito abaixo foi corrigido posteriormente. Consulte `CORRECAO-EXPRESSOES-DUPLICACAO.md` para os resultados atuais. Os demais resultados e limitações desta página referem-se à versão anterior.

- **Expressões não aditivas:** o deslocamento é aplicado aos keyframes X/Y (e à base). Expressões aditivas como `v + sin(t*6)*10` — o padrão usado no episódio demo — preservam o deslocamento. Expressões que transformam `v` (ex.: `v*2`) não produzem uma translação exata de `offset`; tracks com apenas expressão dependem da base. Não foi alterado para não alargar o âmbito sem testes dedicados.
- **`follow` externo:** um descendente que siga um caminho fora da sub-árvore copiada continua a apontar para o caminho original (`cloneObjects` só remapeia referências dentro do conjunto); a posição mundial pode não deslocar.
- **IK com alvo externo:** `cloneObjects` só clona uma constraint se `upper`, `lower` e `target` estiverem todos na sub-árvore; IK com alvo fora dela não é duplicado (comportamento existente).
- **`mirrorCopy`:** o espelhamento continua a alterar apenas `p.x`, `scaleX` e `rotation` da base. Se existir trilha X animada, ela sobrepõe a base e a cópia espelhada não espelha a animação. É um problema relacionado, mas fora do âmbito pedido (`duplicateObjs`).
- **Espaço do deslocamento:** `offset` é aplicado em coordenadas locais da raiz. Com um pai rodado/escalado, o deslocamento visual em coordenadas de cena difere de `(offset, offset)`. A semântica existente foi preservada.
- **Ambiente:** testes de motor em Node/jsdom e validações em Chromium headless (Linux). Não foi testado em telemóvel real, nem toque/caneta reais, nem Safari/Firefox, nem hardware ARM de referência. Não afirmo teste em dispositivo real.
- O teste de desempenho do motor é sensível ao ambiente; neste Chromium headless passou, mas os valores não são representativos de hardware real.

## 6. Ficheiros

- `src/core/ops.ts` — correção de `duplicateObjs`.
- `src/diag/selftests.ts` — 7 testes de regressão.
- `scripts/validate-offline.mjs` — validação do HTML offline em Chromium headless.
- `validation/browser-report.json` + capturas — evidência do browser.
- `VetorAnima-Studio-offline.html` — HTML único offline gerado por `build_offline.py`.
- `dist/index.html` — cópia do artefacto offline servido.

## 7. Como reproduzir

```bash
npm ci
npx tsx src/diag/run-node.ts          # 30/30
npx tsx src/diag/smoke-ui.tsx         # 35/35
npx tsc --noEmit                      # limpo
npm run build
python3 build_offline.py              # VetorAnima-Studio-offline.html
# Validação browser (requer Playwright + Chromium):
PLAYWRIGHT_MODULE=/caminho/para/playwright/index.mjs node scripts/validate-offline.mjs
```
