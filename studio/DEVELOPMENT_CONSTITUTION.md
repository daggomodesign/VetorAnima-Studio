# Constituição de Desenvolvimento — VetorAnima Studio

> **Estado:** regra permanente proposta para o projeto  
> **Data:** 2026-12-18  
> **Aplicação:** todas as futuras missões de desenvolvimento, manutenção, auditoria e documentação

## 1. Autoridade e objetivo

Esta constituição existe para preservar o conhecimento e a identidade do VetorAnima Studio quando os desenvolvedores ou agentes mudam. O produto deve sobreviver à substituição de todos os seus colaboradores sem depender de conversas anteriores.

O objetivo não é paralisar a evolução. É garantir que cada alteração seja compreensível, delimitada, testada e compatível com a arquitetura e a identidade existentes.

## 2. Fontes de verdade disponíveis

As fontes de verdade são:

1. o código atual do repositório;
2. os testes executáveis;
3. esta suite documental;
4. os artefactos e formatos efetivamente produzidos.

Não são fontes de verdade:

- conversas anteriores;
- memória de agentes;
- suposições sobre intenções dos criadores;
- promessas de documentação não confirmadas no código;
- funcionalidades imaginadas a partir do nome do produto.

Se o código e a documentação contradizerem-se, a evidência atual do código prevalece para descrever o comportamento. A contradição deve ser registada, não silenciosamente ignorada.

## 3. Proibição de inventar história

Nenhum agente deve:

- reconstruir decisões históricas sem evidência;
- atribuir intenções aos criadores;
- inventar requisitos, roadmap ou justificações;
- afirmar que uma funcionalidade foi “sempre assim” sem prova;
- preencher lacunas com narrativa plausível.

Informações desconhecidas devem permanecer marcadas como desconhecidas. Inferências devem ser identificadas como inferências.

## 4. Preservação da identidade

O VetorAnima Studio é um estúdio de animação 2D vetorial, offline-first, editável e interoperável. Futuras alterações devem preservar:

- o nome e a categoria do produto;
- o modelo de projeto editável;
- o funcionamento local sem backend como condição de uso;
- a propriedade dos dados pelo utilizador;
- a possibilidade de exportar formatos abertos;
- a distinção entre capacidade real e simulação;
- a documentação como conhecimento do produto.

Uma mudança de identidade exige uma missão explícita e documentação estratégica nova, não uma alteração incidental.

## 5. Regra de escopo: exatamente uma correção e uma adição por missão

Cada missão de desenvolvimento deve conter **exatamente uma correção** e **exatamente uma adição**.

### 5.1 Correção

Uma correção é uma alteração que restaura ou corrige um comportamento existente, sem introduzir uma nova capacidade de produto.

Exemplos:

- corrigir o deslocamento de keyframes ao duplicar um objeto animado;
- corrigir referências IK após desagrupar um osso;
- corrigir o arrasto acumulativo de keyframes;
- corrigir uma falha de validação que provoca erro em vez de recuperação.

### 5.2 Adição

Uma adição é uma nova capacidade ou melhoria funcional claramente identificável.

Exemplos:

- adicionar importação de um novo elemento SVG;
- adicionar um novo preset de movimento;
- adicionar um indicador de compatibilidade;
- adicionar um teste de regressão para um comportamento ainda não coberto, quando isso constituir a missão.

### 5.3 Alterações auxiliares

São permitidas alterações auxiliares apenas quando estritamente necessárias para executar a correção e a adição, tais como:

- ajustar um tipo TypeScript;
- atualizar um import;
- adaptar um teste afetado;
- atualizar documentação diretamente relacionada;
- corrigir um nome usado pela nova funcionalidade.

Não são permitidas refatorações oportunistas, limpeza geral, atualizações de dependências ou mudanças de estilo não relacionadas.

### 5.4 Missões só de auditoria ou documentação

Uma missão explicitamente documental pode não alterar código de produção. Nesse caso, a regra de uma correção e uma adição não deve ser usada para forçar alterações de software: o escopo documental prevalece.

## 6. Regras de implementação

1. **Não remover funcionalidades arbitrariamente.** Uma remoção exige justificativa, migração ou compatibilidade e autorização explícita na missão.
2. **Não substituir funcionalidades por simulação.** Se um recurso não pode ser implementado, deve ser declarado indisponível.
3. **Respeitar a arquitetura existente.** Operações puras pertencem ao núcleo/motor; I/O pertence a `io`; UI pertence a `ui`.
4. **Preservar o modelo de dados.** Alterações ao formato `.vanim` exigem versionamento e estratégia de compatibilidade.
5. **Não introduzir backend ou dependência cloud sem missão estratégica explícita.**
6. **Não usar `eval` para expressões.** O parser seguro existente deve ser mantido.
7. **Não introduzir HTML não confiável sem sanitização.**
8. **Não silenciar erros que impliquem perda de dados.**
9. **Não alterar FPS/resolução de projetos existentes sem plano de migração.**
10. **Não comprometer exports existentes para acrescentar outro formato.**

## 7. Regra de testes

Toda alteração deve ser testada.

### 7.1 Verificação mínima

```bash
npx tsc --noEmit
npm run build
```

### 7.2 Testes afetados

Consoante a área:

```bash
npx tsx src/diag/run-node.ts
npx tsx src/diag/smoke-ui.tsx
npx tsx src/diag/external-check.ts
```

### 7.3 Critérios

- Uma correção deve incluir ou identificar um teste que falhe antes da correção e passe depois, sempre que possível.
- Uma adição deve ter cobertura do seu fluxo principal e de pelo menos um estado de erro/limite.
- Testes tautológicos não contam como validação.
- jsdom não comprova layout, gestos físicos, codecs ou rasterização real.
- Se não for possível testar num browser real, a limitação deve ser documentada.

## 8. Regra de documentação

A documentação deve acompanhar alterações relevantes.

Uma missão deve atualizar, quando aplicável:

- `FEATURE_REGISTRY.md`: estado e localização da funcionalidade;
- `CURRENT_STATE.md`: defeitos, riscos e verificações;
- `PRODUCT_MANUAL.md`: comportamento utilizável;
- `SYSTEM_ARCHITECTURE.md`: relações ou fluxos técnicos;
- `TECHNICAL_SPECIFICATION.md`: dependências, formatos ou APIs;
- `DESIGN_SYSTEM.md`: interface ou interação;
- `PROJECT_GLOSSARY.md`: nova terminologia;
- `PROJECT_DNA.md`/`PRODUCT_IDENTITY.md`: apenas se a identidade mudar materialmente.

Não atualizar documentos para fazer parecer que um comportamento foi verificado quando não foi.

## 9. Protocolo de missão

Toda missão deve começar por um briefing escrito contendo:

```text
Missão:
Tipo: auditoria / documentação / correção / adição / correção+adição
Correção única:
Adição única:
Alterações auxiliares estritamente necessárias:
Ficheiros esperados:
Funcionalidades em risco:
Testes previstos:
Critérios de conclusão:
Fora de escopo:
```

O agente deve confirmar que compreendeu o escopo antes de editar. Se o briefing contiver duas correções ou duas adições não relacionadas, deve solicitar divisão em missões separadas.

## 10. Processo de trabalho

1. Ler a documentação relevante.
2. Inspecionar o código e os testes existentes.
3. Reproduzir o problema ou descrever a ausência atual.
4. Definir a alteração mínima.
5. Implementar a correção única.
6. Implementar a adição única.
7. Executar type-check, build e testes.
8. Atualizar documentação.
9. Registar o resultado e as limitações.
10. Não deixar trabalho parcialmente aplicado sem o declarar.

## 11. Definição de conclusão

Uma missão só está concluída quando:

- o escopo foi respeitado;
- exatamente uma correção e uma adição foram executadas, se aplicável;
- não houve remoção arbitrária;
- o type-check passa;
- o build passa;
- os testes relevantes passam;
- os resultados são reproduzíveis;
- a documentação reflete o novo estado;
- os limites da verificação estão declarados;
- não existem alterações auxiliares fora do estritamente necessário.

## 12. Gestão de defeitos conhecidos

Os defeitos conhecidos em `CURRENT_STATE.md` não devem ser “corrigidos de passagem”. Cada um deve ser tratado como correção única de uma missão própria, com teste e evidência.

É proibido:

- afirmar que um defeito foi resolvido sem reprodução/teste;
- alterar o registo para “verificado” com base apenas em compilação;
- contornar um defeito removendo a funcionalidade afetada;
- introduzir uma simulação que oculte o problema.

## 13. Gestão de dependências e segurança

- Atualizações de dependências exigem missão própria.
- Avisos críticos de segurança devem ser tratados com prioridade, mas sem updates oportunistas de outras bibliotecas.
- O servidor de desenvolvimento não deve ser exposto publicamente.
- O estado atual do Vite e o risco de `innerHTML` devem ser considerados em qualquer missão relacionada.

## 14. Preservação de formatos

- `.vanim` é o formato editável principal.
- Uma alteração de formato deve preservar a capacidade de abrir projetos existentes ou documentar uma migração.
- Exports SVG, PNG, WAV, WebP e vídeo não devem ser removidos sem decisão explícita.
- Falhas de exportação devem comunicar alternativas reais.

## 15. Preservação de conhecimento

Cada missão deve deixar o projeto mais compreensível, não menos. Comentários, nomes e documentos devem explicar o comportamento sem depender de contexto externo.

Se uma decisão técnica for nova, deve ser registada com:

- problema;
- alternativas consideradas;
- decisão;
- consequências;
- riscos;
- validação.

## 16. Emendas a esta constituição

Esta constituição só pode ser alterada por uma missão explícita de governação. A alteração deve indicar a regra anterior, a nova regra e o motivo. Não se deve alterar a constituição para contornar uma missão concreta.

## 17. Invariantes específicos do VetorAnima Studio

Enquanto esta constituição estiver em vigor:

- o produto continua a funcionar sem backend;
- o projeto continua editável;
- o motor continua separado da interface;
- SVG continua a ser a representação de apresentação da cena;
- IndexedDB continua a ser o armazenamento principal, com fallback explícito;
- o manual e o diagnóstico continuam acessíveis na aplicação;
- o episódio demo continua gerado por objetos e keyframes reais;
- as limitações conhecidas continuam documentadas;
- nenhuma capacidade existente é substituída por uma simulação.
