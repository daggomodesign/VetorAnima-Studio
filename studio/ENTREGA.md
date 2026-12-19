# Vetorano 0.9.0-beta.1

Base: `daggomodesign/VetorAnima-Studio`, commit `0350599e9ea57bdf0e51891e88bf5588ee97ee54`, Vetorano-atualizado.zip. O número desta versão identifica a entrega, não altera a versão 2 do formato de projeto. Os documentos anteriores, inclusive ATUALIZACAO.md, registram o histórico; use este documento e LEIA-ME.md para a versão atual.

**Beta:** desenho, animação, persistência e edição funcionam em conjunto e têm testes de regressão. Não é versão estável: falta validação em aparelhos móveis físicos e em outros motores de navegador.

## Uso e compatibilidade

- Abra Vetorano-offline.html em um navegador com suporte a arquivos HTML locais. Faça backup em .vanim antes de mudar de endereço, perfil, navegador ou caminho. O armazenamento local não é transferido pelo ZIP.
- Dez modelos no catálogo. Patinhas, Velejantes e Literalmente Espaço mantêm seus identificadores anteriores. Cidade e o episódio de Tóquio foram retirados do catálogo. O gerador legado continua no código para diagnósticos. A biblioteca inclui Naura, Joel e seis peças urbanas independentes. A arte redesenhada não substitui os desenhos do usuário em projetos existentes.
- Miniaturas: imagem renderizada em qualidade completa, lado maior de 768 px, WebP onde suportado. Amostra do primeiro plano com objetos, até 1,5 s ou metade da duração, o que vier antes. Não é seleção semântica: o quadro pode não conter o tema principal. Renovação em segundo plano, uma por vez no gestor, sem mudar a data nem salvar alterações no desenho. O custo em acervos muito grandes ainda precisa de medição.
- Toque no triângulo da ferramenta ativa ou pressione o botão por cerca de 0,4 s para variantes. Na caneta, arraste o nó para ajustar a curva; o mouse também antecipa o próximo segmento ao pairar.
- Em Editar, use ↔ ou ↕ para restringir o joystick. O pivô compensa a posição no quadro editado; outras poses podem mudar por interpolação. Durante a reprodução o gesto grava no quadro em que começou, não em todos os quadros. Campos numéricos e chaves pausam para precisão. Toque em um losango para editar valores numéricos e interpolação ou para apagar. O número entre parênteses indica quantas chaves foram agrupadas. Para uma única propriedade, expanda a camada.

## Validação realizada

- TypeScript sem emissão. Diagnósticos Node: 33/33 (`test-report.json`). Dez modelos serializados e reabertos, quadros amostrados e biblioteca com 75 itens (`validation/models.json`).
- Chromium headless: HTML com rede desativada, reprodução e pausa dos 10 modelos com toque emulado e mouse (`validation/playback.json`). Interface, temas, inserção, seleção por partes, múltipla seleção, valores, desfazer/refazer, reabertura e rotação da viewport. Testes em scripts/test-{interface,touch,beta,mouse,track,playback} (mouse usa .cjs, os demais .mjs).
- Na timeline compacta: editar e apagar chaves, desfazer. Na detalhada: abrir a primeira chave por toque, mudar a duração de trilha e fechar ciclo. Joystick testado com arrastes diagonais em objeto sob rotação, verificando os dois eixos na tela e a posição da forma após mudar o pivô. Arraste durante reprodução. Pressão prolongada e prévia da caneta. Renovação de miniatura antiga simulada.
- Teste adicional em localhost: criação de Cidade parallax pelo HTML original, abertura no mesmo perfil/origem na versão atualizada, miniatura renovada e recarga offline via service worker. Não garante compatibilidade com todos os arquivos antigos.
- Sem teste em Android ou iPhone físico, Safari ou Firefox. Não foram validados todos os formatos de exportação, recursos de áudio, fluxos de edição simultânea ou desempenho prolongado sob restrição de memória.

## Regerar

Node 20.19+, Python 3, `npm ci`. Para testes de navegador: `npx playwright install --with-deps chromium`. Depois de alterar as fontes: `python3 build_offline.py`, `python3 scripts/package.py`, `npm run build`. O ZIP inclui fontes, dependências declaradas e fixadas no lockfile, testes, documentação e HTML autossuficiente. Não inclui node_modules nem dados pessoais.
