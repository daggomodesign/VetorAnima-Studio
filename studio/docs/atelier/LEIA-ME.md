# Oficina de Ponto de fuga

Os três arquivos `.vanim` desta pasta são projetos pequenos exportados pelo próprio Vetorano. Não é preciso executar os scripts para usá-los. Na tela inicial, escolha **Importar > Escolher ficheiro** e abra cada arquivo como novo projeto. A capa de Ponto de fuga cria a montagem completa e não depende da pasta `docs`.

## Tente uma variação

1. Importe `Estudo.vanim`. Entre em **Partes** e toque nos olhos. Escolha **Pupila E**. Pressione o quadro 26 e altere X em **Editar**. Acompanhe o reflexo junto com a pupila. Faça uma piscada do grupo **Olhos** com Escala Y bem baixa por apenas dois quadros. O clique em Editar grava chaves pelo painel de precisão.
2. Importe `Letreiro.vanim`. Use o agrupamento nas letras, depois leve o pivô de um conjunto à linha de base. Experimente fazer uma letra saltar sem mexer nas outras. O lápis já gira na ponta.
3. Importe `Tracos.vanim`. As duas asas são pinceladas feitas por toque emulado. Varie a escala Y de **Gaivota** para inverter a curva. Use o mesmo princípio na onda.
4. Abra o curta e escolha **Estudar**. Os quadros do [caderno ilustrado](../Caderno-Ponto-de-fuga.pdf) estão numerados como na tela. No código, os índices locais começam em zero.

## Repetir a operação do editor

Os scripts `scripts/atelier/{elenco,letreiro,tracos}.mjs` usam `palco.mjs` para abrir um contexto novo do Chromium e trabalhar no palco do servidor Vite local. As posições das âncoras e das alças são gestos parametrizados. Cor, nome, vista e seleção são automatizados pelo store; os grupos usam Ctrl+G; a gravação passa pelos campos numéricos da interface. Não é traçado automático sobre um fotograma. Os `.json` ao lado dos três arquivos registram contagens de ponteiro, objetos, chaves e as últimas ações. As capturas estão em `validation/atelier/`.

Para repetir sem sobrescrever as matrizes, inicie `npm run dev -- --host 127.0.0.1` na raiz e em outro terminal use, em sequência:

```sh
OUT=.work/repeticao node scripts/atelier/elenco.mjs
OUT=.work/repeticao node scripts/atelier/letreiro.mjs
OUT=.work/repeticao node scripts/atelier/tracos.mjs
```

Os três scripts precisam do servidor de desenvolvimento em `127.0.0.1:5173` ou da variável `STUDIO` apontando para o seu endereço local. Não edite o código enquanto a macro estiver rodando: a recarga do Vite pode interromper os gestos. Os IDs, horários e coordenadas de ponteiro podem variar um pouco conforme a versão do Chromium. Sem `OUT` a saída substitui as matrizes, portanto use uma cópia da pasta de desenvolvimento.

## Da matriz ao filme

`npx tsx scripts/atelier/compilar.ts` lê as três matrizes desta pasta, arredonda coordenadas em milésimos e reúne as subárvores em `src/content/ponto/pranchas.json`. O modelo usa sempre árvores novas, com IDs remapeados. `plano.ts` contém as operações de animar, `atores.ts` as poses e os ciclos, `cenario.ts` a paisagem e os letreiros. `abertura.ts`, `fuga.ts` e `final.ts` fazem a direção. `som.ts` cria a música e os efeitos. `filme.ts` junta os três atos no formato de projeto já existente. Alterar uma cópia no editor não grava nesses módulos.

Para revisar a montagem sem o custo de exportar todos os quadros:

```sh
npx tsx scripts/atelier/contato.ts abertura fuga final
node scripts/atelier/contato.mjs abertura fuga final
```

Para exportar com o assistente do HTML local: `node scripts/atelier/exportar.mjs vanim png`. Os resultados ficam em `.work/export`. O argumento opcional `webm` testa apenas a abertura. Reserve espaço e memória para centenas de MB de PNGs. O MP4 entregue foi montado com FFmpeg; veja `ENTREGA.md`. Para atualizar o PDF a partir de `public/Ponto-de-fuga.vanim`, use `npx tsx scripts/atelier/caderno.ts`.