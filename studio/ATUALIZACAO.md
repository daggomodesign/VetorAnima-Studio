## 0.9.0-beta.3

Curta editável **Ponto de fuga**, com abertura independente por cópia, guia por plano, áudio local e prévia MP4. Ajustes na caneta, pinça, agrupamento, reprodução de episódios e salvamento. Lupa temporária em telas de toque. Não houve mudança de formato nem de banco. Consulte [ENTREGA.md](ENTREGA.md) para as evidências, comandos e limites.

## 0.9.0-beta.2
Correções de sobreposição e glitches do palco. Separação entre navegar (toque) e editar chaves (toque duplo, pressão longa, ◆). Editor de chaves ampliado e quadros interpolados ou de ciclo editáveis. Coluna de vista recolhível, joystick de pivô e faixa compacta de variantes. Novo modelo Faísca 360° (giro 2.5D). Versão alinhada em package.json/lockfile. Ver ENTREGA.md.

> Histórico do ZIP de origem. Consulte ENTREGA.md e LEIA-ME.md para a versão 0.9.0-beta.1.

# Vetorano — guia da atualização

Base fornecida: VetorAnima-Studio.zip, commit `703d4d2503f3a287658ad31e3a0bcb7c646893e5` de daggomodesign/VetorAnima-Studio. Os documentos de arquitetura e de revisão anteriores são referência histórica. Esta nota e LEIA-ME.md descrevem a entrega atual.

## Primeiro uso e arquivos antigos

Extraia o ZIP e abra **Vetorano-offline.html** em um navegador com JavaScript. Não abra `index.html` diretamente: é a entrada para Vite. O HTML offline não precisa de servidor nem de instalação. Para evitar perda de trabalhos, exporte arquivos `.vanim` na versão antiga antes de mudar de navegador, arquivo ou endereço e use Importar no novo editor. O nome do banco IndexedDB, as chaves de preferências, o identificador interno do formato, os identificadores antigos da biblioteca e os formatos auxiliares de exportação foram mantidos. O ZIP não inclui projetos pessoais do navegador. As alterações nos modelos valem para novas cópias e não reescrevem trabalhos salvos.

## O que mudou

- Nome, ícone, título, manifesto, diagnóstico, créditos, ajuda e downloads. Mantidos os modos, painéis e gestos do editor. A tela de projetos agora mostra quatro capas geradas pelo próprio motor SVG.
- A biblioteca passou de 55 para 69 itens. Conteúdo novo original CC0: Lia, Davi, Nino, Faísca, balão, foguete, veleiro, nuvem, planeta com anéis, pinheiro, gaivota, estrela de luz, Concordar e piscar e Flutuar. Essa licença se refere aos recursos novos, não ao código nem a arquivos importados. Lia e Davi usam o esqueleto humano existente. Os animais são grupos com pivôs e chaves, não rigs humanos. Em Compor, selecione e insira; na timeline expanda a cabeça, a cauda ou o lenço para alterar o movimento sem desmontar o desenho.
- Novos modelos: Viagem de balão, Gato curioso, Missão espacial e Veleiro ao pôr do sol. Os ciclos independentes permitem, por exemplo, mudar a frequência da chama sem afetar o deslocamento do foguete.
- Nos anteriores: contato pelo pivô inferior e retorno da deformação na bola; ajuste do título vertical; setas sincronizadas na explicação; boca e piscadas de exemplo no modelo de fala (sem gravação vocal); ajuste de fases das pernas e pés na corrida e caminhada; corridas encadeadas, aterrissagens e repouso em Tóquio. A câmera do modelo de fala é vista em modo câmera ou na exportação.
- **Timeline detalhada → Camadas → expandir → nome da propriedade**: 0.5×, 1.5× ou 2× alteram a duração preservando a primeira chave. Intervalos que colidiriam ou extrapolariam o plano são recusados. Fechar ciclo com a pose inicial acrescenta uma chave com o valor inicial após um intervalo de 25% da duração e ativa a repetição da faixa. Requer espaço ao fim do plano. As ações admitem Desfazer. A interpolação continua editável em Curvas. Uma emenda de valores não garante tangentes iguais.
- Reprodução: sem limite artificial de aproximadamente 12 atualizações/s no modo leve. A prévia compartilha a avaliação do quadro entre painel, palco e câmera e reutiliza grupos SVG no modo de edição quando só há transformações. Outras animações mantêm o caminho de renderização completo. Correções nas extremidades de vai-e-vem, no quadro final e na taxa de áudio em velocidades diferentes. Vai-e-vem continua sem áudio. A exportação não utiliza o atalho de prévia.

## Verificação desta entrega

- TypeScript, build Vite, 33/33 diagnósticos em Node e 33/33 no Chromium. Teste de fumo de interface sem erros. HTML independente sem requisições externas, erros de página ou de console. PWA carregada via localhost e recarregada offline: criação e reprodução de Viagem de balão.
- Compatibilidade: oito `.vanim` gerados pelo código antigo com seus modelos foram lidos pelo novo sem reparos; comparação das cenas em JSON. Os 12 atuais foram serializados e reabertos. 855 amostras de SVG em 23 planos incluindo transições, com checagem de números inválidos e ordenação das chaves. Não é revisão visual de cada quadro.
- Reprodução automatizada offline dos 12 modelos no Chromium com toque em 390×844 e mouse em 1280×800. Verificação de avanço por aproximadamente um segundo, mudança no conteúdo do palco (exceto modelo vazio) e pausa. Interação também em 360×680 e paisagem, incluindo seleção, edição, desfazer e refazer. Na faixa Y da bola, o teste de toque reduziu a duração e fechou o ciclo. Relatórios em `validation/` e `test-report.json`.
- Comparação pontual da caminhada em modo leve, Chromium emulado 390×844, janela de 3 segundos após aquecimento: 11,99 → 23,92 mudanças no contador por segundo, para projeto de 24 fps. Não mede apresentações da GPU, consumo de bateria ou desempenho sustentado. Não houve teste físico em Android ou iPhone, validação auditiva de sincronismo, nem ensaio de todos os formatos de exportação em cada navegador. Efeitos complexos e projetos grandes podem exigir o modo leve.

## Reproduzir

Com Node 20.19+ e Python 3: `npm ci`, `npx tsc --noEmit`, `python3 build_offline.py`, `npx playwright install --with-deps chromium`. Rode `npx tsx src/diag/run-node.ts`, `npx tsx src/diag/smoke-ui.tsx`, `npx tsx scripts/test-models.ts` e, com Node, `scripts/test-playback.mjs`, `scripts/test-track.mjs`, `scripts/test-touch.mjs`, `scripts/test-mouse.cjs`, `scripts/test-interface.mjs`, `scripts/validate-offline.mjs`. Para comparar a caminhada: `node scripts/compare-light.mjs /caminho/para/o/HTML-antigo.html`. Para distribuir o site com os downloads, execute `python3 scripts/package.py` e `npm run build` e sirva `dist/` por HTTPS ou localhost. O ZIP contém o código e o lockfile, não `node_modules`.
