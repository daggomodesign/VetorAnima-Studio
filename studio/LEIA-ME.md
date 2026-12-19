# Vetorano Animator 0.9.0-beta.3

Descompacte o ZIP e abra `Vetorano-offline.html` no navegador. Esse arquivo sozinho contém o editor, os 12 modelos e o gerador da trilha do curta. Não precisa de servidor, rede nem instalação. Em um celular, use um navegador que execute HTML local, não o visualizador de documentos. O projeto fonte inclui também a PWA.

## Ponto de fuga

1. Em **Projetos**, toque na capa de **Ponto de fuga**. Outra opção é **Modelos > Ponto de fuga > Criar projeto editável**. Cada abertura dessa capa cria um projeto novo. Para continuar uma edição, abra sua miniatura em **Meus projetos**, não a capa.
2. Use **Reproduzir** ou a barra de espaço. O episódio tem 2min12s, 25 planos e trilha instrumental. A câmera e as transições aparecem na reprodução do episódio. Para reiniciar, use **Menu > Rever animação**.
3. Use **Estudar** na timeline compacta ou **Menu > Estudar o curta**. Escolha o plano 05 e **Abrir quadro 37**. A boca é selecionada na sua cópia. Use **Editar** ou expanda o grupo em **Camadas**. O guia aproxima detalhes pequenos. Para sair do detalhe, use **Ajustar vista ao palco**. Para sair do estudo de um plano, toque em **Estudar > Ver tudo**.
4. Salve uma cópia de segurança com **Menu > Exportar > Projeto nativo (.vanim)**. A biblioteca de projetos depende do navegador e da origem. Antes de trocar de aparelho, perfil ou nome/local do HTML, exporte os arquivos importantes. Não limpe os dados do navegador para atualizar.

O ZIP inclui `public/Ponto-de-fuga.mp4`, `public/Ponto-de-fuga.vanim` e três matrizes menores em `docs/atelier/`. Para importar uma delas use **Importar > Escolher ficheiro > Abrir como novo projeto**. O MP4 não é necessário para abrir o modelo. Para estudar com o editor e o guia lado a lado, abra o [caderno ilustrado dos 25 planos](docs/Caderno-Ponto-de-fuga.pdf). Para o processo criativo, correções e validações, veja [ENTREGA.md](ENTREGA.md).

### Código e compilação

Para usar o fonte, com Node.js 20.19+ e Python 3: `npm ci`, `npm run dev -- --host 127.0.0.1`. Para gerar novamente o HTML: `python3 build_offline.py`. Para montar os downloads em `public/`: `python3 scripts/package.py`. Por último, `npm run build` gera `dist/`. O HTML já gerado não exige essas ferramentas. A primeira instalação das dependências exige acesso ao registro npm.

## Histórico

### Novidades da 0.9.0-beta.2 (detalhes em docs/historico/ENTREGA-beta2.md)
- **Quadros:** um toque só navega. Para editar ou apagar chaves, use toque duplo, pressão longa, botão direito ou o botão ◆ do transporte. Em quadros interpolados ou repetidos por ciclo, «Criar chave neste quadro e editar» torna o quadro personalizável sem mudar a animação.
- **Coluna de vista:** recolha com › e reabra pela aba ‹ na borda direita do palco.
- **Pivô:** com a ferramenta Pivô e um objeto selecionado, arraste o joystick. O desenho fica parado no quadro e o novo centro vale para toda a animação.
- **Variantes de ferramenta:** aparecem numa faixa compacta de ícones. Feche com ×, Esc ou um toque fora.
- **Modelo Faísca 360°:** selecione o modelo em Modelos e use a barra «Giro 360°» no palco. O slider vai de 0° a 360°; há vistas prontas, expressões, ◆ para gravar chave e ⋯ para inserir um giro completo. É um giro 2.5D por vistas e paralaxe, não 3D verdadeiro (veja as limitações em ENTREGA.md).

### Atualização de interface

- Curvas abre sem o inspetor de câmara. Use a seta para baixo para recolher e a seta para cima para reabrir. A aba Compor mantém busca e categorias separadas da grade rolável. Escolha uma miniatura e use Inserir, ou dê dois toques nela.
- Toque em ↔ ou ↕ para limitar o arraste do joystick a um eixo da tela. A seta destacada e Só X/Y mostram a restrição. Repita para liberar. Em Pivô, selecione apenas um objeto. O painel continua aberto na reprodução; o arraste edita o quadro em que começou. Campos numéricos e seleção de chave pausam.
- Toque duplo, pressão longa ou o botão ◆ do transporte editam ou apagam chaves (um toque só navega). O número entre parênteses informa quantas estão agrupadas. Expanda a camada para isolar uma propriedade. Para ver variantes, mantenha pressionado ou toque novamente na ferramenta ativa.
- Preferências → Tema: Claro, Escuro, Azul-noturno e Preto AMOLED. Os temas alteram a interface, não as cores dos projetos.
- Validação automatizada em Chromium, sem teste em celular físico. Para repetir: npm ci, npx playwright install chromium, npx tsx src/diag/run-node.ts, npx tsx src/diag/smoke-ui.tsx, node scripts/test-interface.mjs, node scripts/test-touch.mjs, node scripts/test-mouse.cjs e node scripts/test-beta2.mjs. Gere o HTML após mudanças com python3 build_offline.py.

### Edição por partes
Em Partes, toque no nome para selecionar só aquele objeto. Para combinar, marque as caixas e toque em Concluir. Toque em outro ponto para acrescentar mais itens. A lista mostra os itens marcados e o caminho na hierarquia. As setas restringem o eixo do joystick, sem mover a seleção. Fino reduz a sensibilidade do arraste. Se pai e filho estiverem selecionados, o filho acompanha o pai sem transformação duplicada. Os campos numéricos aparecem para um alvo individual. Use o ícone de uma aba para abrir ou recolher o painel. Em paisagem estreita a timeline compacta fica ao lado do desenho.

## Antes de trocar de versão
Exporte uma cópia `.vanim` de cada projeto importante pelo gestor antigo. A base local pertence ao navegador/origem: abrir outro caminho, arquivo, perfil ou navegador pode mostrar uma lista vazia. Nesse caso use **Importar**. Não limpe os dados do navegador antigo antes de conferir as cópias. O formato nativo continua na versão 2. O ZIP não contém os dados pessoais locais do navegador.

## Experimente em Ciclo de caminhada
1. Na timeline compacta, ative **Partes** (já ativo em dispositivos com ponteiro principal de toque). Toque no desenho perto do ombro. A lista reúne formas sob o toque, vizinhas e seus ancestrais. Use o caminho para distinguir lados e grupos. **Braço L (forma)** afeta só o desenho; **Braço L** seleciona o osso com os descendentes. Não é necessário desagrupar. Respeite as camadas bloqueadas. Se algo não aparecer, amplie com dois dedos ou procure em Camadas. Para seleção/arraste direto, desligue Partes. O modo Rig mantém suas alças próprias.
2. Deslize a faixa numerada e toque no quadro alvo. O quadro ativo fica destacado. Sem seleção os losangos indicam chaves do plano; com seleção, chaves da seleção. Use os botões anterior/seguinte de quadro ou de chave, ou digite o número no transporte e confirme. A contagem começa em 1. No desktop há também uma régua geral. Expandir mostra as faixas, curvas e ferramentas anteriores; a seta para baixo recolhe a timeline.
3. A escolha de uma parte abre o painel. Para uma seleção feita por outro caminho, use **Editar · Q…**. Em **Mover**, arraste no botão **Arraste** em qualquer direção. Em **Girar**, **Escala** proporcional ou **Opacidade**, arraste horizontalmente. **Fino** reduz a sensibilidade para 15%. Toque nos valores para editar posição local X/Y, graus, escala X/Y em % ou opacidade em %. Aceita vírgula ou ponto; confirme com Enter ou saindo do campo.
4. Este painel sempre grava chaves no quadro ativo, independentemente de Auto no editor tradicional. O losango ao lado do controle grava os valores do modo sem arrastar. Na primeira edição posterior ao quadro 1 de uma propriedade sem chaves, cria-se também a chave inicial para guardar o valor de partida. A interpolação continua entre chaves; para manter uma pose até um instante, coloque uma chave anterior ou use a interpolação de retenção na timeline detalhada. Um arraste equivale a um desfazer. Feche o painel para recuperar espaço.
5. Expressões, rotações governadas por IK e repetições de um ciclo podem impedir a edição rápida. Use o controlador ou a chave original na trilha, sem remover a hierarquia. Confira a animação e exporte a nova cópia .vanim.

## Compilação e testes
Node 20.19+ e Python 3. Execute `npm ci`, `npm run build`, `python3 build_offline.py`. Testes: `npx tsc --noEmit`, `npx tsx src/diag/run-node.ts`, `npx tsx src/diag/smoke-ui.tsx`. Para o teste opcional de navegador: instale Playwright em ambiente de teste (`npm install --no-save playwright && npx playwright install chromium`), execute `node scripts/test-touch.mjs`. A variável CHROME pode apontar para outro Chromium. Consulte os relatórios em `validation/`. Para publicar também os dois downloads do rodapé, execute `python3 scripts/package.py` depois de gerar o HTML e então `npm run build`. JSDOM não implementa todas as APIs de canvas; o teste adicional executa o arquivo real em Chromium sem rede.

## Ainda validar em aparelhos físicos
Android Chrome e iOS Safari: abertura local e persistência, instalação PWA, áreas seguras, rotação de tela, teclado decimal, pinça versus seleção, conforto do painel com uma mão e desempenho de cenas densas. Verificar também o fluxo completo de seus próprios arquivos com rigs, áudio e exportações. Emulação não substitui esses testes.
