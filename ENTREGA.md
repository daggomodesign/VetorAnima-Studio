# Vetorano Animator 0.9.0-beta.3 | Ponto de fuga

**Curta de 2min12s.** Lia está terminando seu primeiro gibi. O último ponto ganha olhos, foge e risca a folha. O que parecia um erro vira a parte do desenho que estava faltando.

## Abrir, editar, recriar

Descompacte o pacote. Abra `Vetorano-offline.html` em um navegador que execute HTML local. Em **Projetos**, toque na capa de **Ponto de fuga**. Também há uma entrada em **Modelos**. A capa cria outra cópia, nunca abre um arquivo mestre gravável. Para retomar o que salvou, abra a miniatura em **Meus projetos**.

**Reproduzir** inicia o episódio com câmera e transições. Toque no palco ou em Pausar para editar. Use **Estudar** na timeline compacta ou **Menu > Estudar o curta**. O seletor tem o tempo do começo de cada plano. A ilustração do guia é o quadro da sua cópia, não uma imagem fixa do original. **Abrir quadro** isola o plano para reprodução, seleciona a parte e aproxima os detalhes menores. **Ajustar vista ao palco** volta à vista inteira. **Ver tudo** reinicia a montagem.

| Arquivo no ZIP | Uso |
|---|---|
| `Vetorano-offline.html` | Editor completo. Pode ser usado sozinho, sem instalação nem rede. |
| `public/Ponto-de-fuga.vanim` | Cópia nativa completa, com som. Para abrir por arquivo: Importar > Escolher ficheiro > Abrir como novo projeto. |
| `public/Ponto-de-fuga.mp4` | Prévia integral em H.264/AAC. Não é usada pelo modelo. |
| `docs/Caderno-Ponto-de-fuga.pdf` | 11 páginas ilustradas, com exercícios e um quadro comentado de cada plano. |
| `docs/atelier/Estudo.vanim` | Ensaio de cinco segundos de Lia e Pingo, sem a montagem. |
| `docs/atelier/Letreiro.vanim` | Letras, números, lápis, pote e coração. |
| `docs/atelier/Tracos.vanim` | Pinceladas do ensaio em tela pequena. |
| `validation/` | Capturas do processo, diagnósticos, relatórios, contagens e dados do MP4. |

Antes de trocar de versão, salve arquivos `.vanim` dos projetos importantes. Os dados do IndexedDB dependem de navegador, perfil e origem. Alguns navegadores separam arquivos `file:` por caminho. Uma lista vazia em outra origem não significa que os projetos foram apagados. Não limpe o armazenamento para atualizar. O HTML funciona sem servidor. A instalação da PWA, em contrapartida, requer uma primeira visita por HTTPS ou localhost.

## O que foi criado

O material de partida foi o ZIP `Vetorano-0.9.0-beta.2.zip` no commit `7c5321975b510da259cb5c4bae535659e094cde8` indicado no pedido. A versão da aplicação mudou, não o esquema do banco nem o formato do projeto. O `package.json` e o lockfile têm as mesmas dependências da base. Os 11 modelos anteriores e a biblioteca de 76 itens foram mantidos.

Examinei o MP4 de referência do commit `f365c66e3a9a857ba2a30760d0bdfa4ae0403e9d` por decodificação e folhas de contato do início ao fim, incluindo amostras a 3 quadros por segundo da área da animação. O arquivo fornecido é uma captura vertical de 54,53 s, com uma animação horizontal dentro do tocador, sem faixa de áudio. Não vi quatro minutos de material nem ouvi falas de referência. Usei como referência a encenação: grandes olhos, silhueta escura, cores pontuais, fundo claro, pausas cômicas, cartazes, números e alternância de closes e corpo inteiro. Não incorporei a personagem, imagens da tela gravada ou conteúdo de terceiros no curta.

O projeto tem 3 cenas, 25 planos, 3.168 quadros a 24 fps, 2.957 objetos somados entre os planos, 1.586 caminhos, 1.486 trilhas de propriedades, 9.605 chaves e 81 marcadores. Não são 2.957 desenhos distintos feitos à mão: a contagem inclui grupos e as cópias dos personagens e elementos de cena. Não há camadas de imagem raster nem vídeo disfarçado de vetor. A faixa **Dois pontos** reúne música instrumental original e efeitos sintetizados. É uma faixa WAV única, não um multitrilha de produção musical. Não há narração: as falas são texto editável em balões. As letras do título são caminhos editáveis, não uma fonte externa.

| Tempo | Ato | Sugestões de estudo |
|---|---|---|
| 00:00 | I. O ponto | No 04, gire o lápis sobre a ponta. No 05, Q37, examine Cabeça > Bocas e alterne os filhos com opacidade Hold. Compare com Q20, a piscada. |
| 00:40 | II. A fuga | No 10, compare Perna E com o salto do grupo Lia. No 11, abra Rastro em Nós. No 13, observe a antecipação e o impacto do pote. |
| 01:30 | III. Outro fim | No 21, compare chaves de preenchimento. No 22, Q85, isole Raios. No 25, esconda o gancho para testar outra pontuação. |

Os braços e pernas usam grupos aninhados com pivôs. Os rostos são vetores em camadas, não o objeto paramétrico Rosto nem um vídeo. A guia de estudo referencia os nomes originais e os marcadores de estudo. Se apagar ou renomear uma camada, o quadro ainda pode ser aberto, mas a seleção automática pode deixar de encontrá-la.

## O que foi feito no editor

Operei o Vetorano em Chromium headless com Playwright. Isso significa automação de navegador, não desenho manual em aparelho. Criei projetos pelo assistente, fiz gestos no palco com mouse virtual, toque emulado e teclas, usei Caneta Bézier, Pincel e Elipse, agrupei com Ctrl+G e preenchi os campos reais de Pivô, Mover, Girar, Escala e Opacidade. Reproduzi, salvei e baixei três matrizes pelo gestor. Para paleta, nomes, multisseleção, vista e configuração de interpolação em lote, usei também o store do editor no servidor local de desenvolvimento. Os comandos estão em `scripts/atelier/`. Não há esse acesso extra no HTML distribuído.

| Matriz exportada | Observações registradas no palco | Objetos | Chaves |
|---|---|---:|---:|
| Estudo | 185 inícios de contato na caneta, 26 no pincel e 28 na elipse, via mouse | 109 | 161 |
| Letreiro | 188 na caneta e 6 no pincel, via mouse | 51 | 29 |
| Tracos | 8 pinceladas com eventos de toque por CDP, janela 390 x 844 | 10 | 18 |

Automatizei a montagem complementar em TypeScript: reaproveitamento dos grupos, cenários, poses, ritmos, curvas, sincronização das ações, câmeras, transições e trilha. `scripts/atelier/compilar.ts` lê os três `.vanim` e gera `src/content/ponto/pranchas.json`. Os objetos do editor são clonados para cada tomada com IDs novos. O plano 05 conserva as **161 chaves originais** do ensaio, conferidas por comparação com o arquivo exportado. A montagem não depende dos scripts para rodar. A capa prepara apenas o primeiro plano. O som é construído localmente ao criar a primeira cópia, e incluído no projeto nativo.

## Problemas reproduzidos e mudanças

| Durante a criação | Correção ou apoio |
|---|---|
| A primeira tentativa deixou pupilas e detalhes atrás das formas. Só o primeiro irmão mudava de pai, pois o código comparava os demais com o pai já alterado. | O agrupamento usa o pai estável do novo grupo. Refiz o desenho e validei os membros a cada Ctrl+G. Compare `validation/atelier/antes-agrupar.png` com `04-personagens.jpg`. |
| Fechar caminho adicionava um nó na barra de confirmação. Um traço curto era confundido com toque duplo. | O palco não captura os comandos da caneta. Distâncias de repetição e fechamento foram separadas para mouse e dedo. Testei Fechar, Concluir e Cancelar. |
| O primeiro dedo da pinça adicionava um nó. Depois da primeira correção, as alças ainda sumiam ao soltar. | O início do toque é provisório. Ao detectar a pinça, restauro o caminho anterior, mantenho o zoom e redesenho as alças. |
| O dedo cobria o desenho e os números da barra ficavam estreitos demais. | Lupa temporária deslocada, com mira, ampliação 2,3x e opção em Preferências. Some ao soltar ou pinçar. Não altera o gesto, a geometria ou o arquivo exportado. Ampliei o espaço dos números e mantive o joystick. |
| Reproduzir repetia só os quatro segundos iniciais. A revisão em vista de edição exibia a área fora do quadro e o retângulo da câmera. | O curta abre com âmbito Episódio. A reprodução completa usa o enquadramento de exportação. A troca manual pausa e limpa a seleção do plano anterior. Os outros modelos continuam iniciando por plano. |
| Uma edição feita durante a gravação anterior aparecia como salva e se perdia ao sair. | Gravações seriadas e verificação do instantâneo. Fechar aguarda gravações pendentes e não descarta alterações que continuem pendentes. Importar como novo projeto tenta salvar antes da troca. |
| A gravação de vídeo em tempo real não sustentou todos os quadros. | O progresso da caixa de exportação foi limitado, o aviso de omissão foi reforçado e os fluxos são encerrados ao cancelar. Isso **não** garante taxa constante no MediaRecorder. Usei a sequência PNG exata para a prévia. |

## Exportação e evidências

Pelo assistente de exportação do HTML sem rede, gerei o `.vanim`, experimentei WebM na abertura de 4 s e exportei **Episódio completo > Sequência PNG > 720p > 24 fps**, com áudio e transições. O primeiro ensaio WebM indicou 10 omissões de renderização. Na outra tentativa indicou 31; o arquivo desta segunda tentativa continha 66 quadros de vídeo para 96 esperados. Desenhar no canvas e gravar no contêiner são contagens diferentes. Não usei o WebM na entrega. Não testei a gravação direta H.264 pelo MediaRecorder.

O ZIP intermediário tinha 576.454.470 bytes. O teste de integridade passou. Confirmei 3.168 PNGs e 5.821.200 amostras de áudio mono a 44.100 Hz, ou 132 s. O áudio embutido no modelo é WAV mono PCM 16 bits, 16 kHz; a Web Audio API fez a reamostragem no exportador. Para evitar o custo de download, o pacote intermediário não integra esta entrega. O manifesto e o relatório do editor estão em `validation/atelier/manifest.json` e `export.json`.

Montei o MP4 fora do editor, **sem redesenhar ou acrescentar quadros**, a partir da sequência e do WAV. Comando equivalente, dentro da pasta extraída:

```sh
ffmpeg -framerate 24 -i frames/frame_%06d.png -i audio.wav -c:a aac -b:a 128k -shortest -c:v libx264 -threads 2 -pix_fmt yuv420p -preset fast -crf 17 -movflags +faststart Ponto-de-fuga.mp4
```

FFprobe com contagem de quadros e decodificação integral por FFmpeg: H.264 1280 x 720 a 24 fps, **3.168 quadros**, vídeo e áudio AAC com 132 s. Pico medido de -1,9 dB. Revisei composições dos planos e amostras do MP4 em folhas de contato (`validation/atelier/video-*.jpg`). Verificação técnica de níveis e duração não equivale a audição crítica ou aprovação artística de estúdio.

## Verificações

| Teste | Resultado observado |
|---|---|
| Dependências, TypeScript, Vite, gerador Python | `npm ci` em diretório limpo, `npx tsc --noEmit`, `npm run build` e `python3 build_offline.py` passaram. |
| Motor e diagnóstico | 34/34 no Node com jsdom e fake-indexeddb; 34/34 no Diagnóstico do HTML em Chromium. Smoke da interface em jsdom sem falhas. |
| Arquivos nativos | 12 modelos serializados e reabertos. O `.vanim` entregue foi reimportado sem reparos. Os 3.168 SVGs de quadro foram avaliados para detectar valores inválidos. Hierarquia, IDs, alvos, ordem das chaves e duração do WAV conferidos. |
| Cópias e compatibilidade | Em Chromium `file:`, salvei Patinhas com o HTML beta.2 e reabri com beta.3 na mesma origem. No curta, girei Bocas em -18 graus no Q37, salvei, recarreguei e medi -18. Uma cópia criada em Modelos abriu com zero. Sem migração destrutiva. |
| Reprodução | Os 12 modelos passaram em janelas de toque e desktop. O episódio atravessou os 25 planos em duas execuções completas sem rede: 3.155 mudanças observadas na janela com toque e 3.083 na de mouse. São amostras do contador na interface, não garantia de apresentação de todos os quadros na tela. Outras tarefas também rodavam no ambiente. O MP4 foi conferido separadamente. |
| Toque emulado e mouse automatizado | Caneta, pinça, lupa, seleção, joystick, pivô, chave, desfazer/refazer, orientação, painéis, temas, biblioteca, giro 360°, miniaturas e abertura dos 25 exemplos. Entre os tamanhos verificados: 320 x 640, 390 x 844, 844 x 390, 1280 x 800 e 1366 x 800. |
| Offline | HTML local com rede desativada sem requisições HTTP nem erros de página. PWA compilada carregada no localhost, depois recarregada com a rede desligada; criação do curta e estudo do plano 22, Q85, camada Raios, passaram. |

Criação e exportação automatizadas em Chromium headless 141.0.7390.37. Regressões também com as dependências originais e Chromium headless 161.0.8219.4. Durante a reposição das ferramentas originais um processo de teste anterior encontrou erro ao fechar o Playwright. As duas execuções integrais relatadas acima foram repetidas do início ao fim com a instalação estabilizada. Os arquivos `validation/beta2*` são saídas da suíte legada, cujo nome interno é beta.2, executada contra o HTML novo. `validation/integra-*.json`, `validation/curta.json`, `validation/atelier/video.json`, `validation/beta3.json`, `validation/offline.json` e `validation/pwa.json` registram as demais medições.

**Nenhum teste em aparelho físico.** Não foram validados Safari/iOS, Android real, WebViews, Firefox, pressão de caneta física, alto-falantes, instalação em celular, consumo de bateria nem limites de memória de telefones. O ZIP de PNGs pode exceder a memória disponível. Prefira exportar por cena ou a 480p nesses casos. O objetivo de duração foi atingido; o acabamento é o de um curta vetorial recortado, com poses reaproveitadas e falas escritas, não desenho integral quadro a quadro ou dublagem. Não publiquei o material em repositório público.

## Repetir os testes

Com Node 20.19+, Python 3, `npm ci` e o Chromium do Playwright instalado (`npx playwright install --with-deps chromium` quando necessário):

```sh
npx tsc --noEmit
npx tsx src/diag/run-node.ts
npx tsx src/diag/smoke-ui.tsx
npx tsx src/diag/external-check.ts
npx tsx scripts/test-salvar.ts
npx tsx scripts/test-models.ts
npx tsx scripts/test-curta.ts
python3 build_offline.py
node scripts/validate-offline.mjs
node scripts/test-beta.mjs
node scripts/test-beta2.mjs
node scripts/test-beta3.mjs
node scripts/test-touch.mjs
node scripts/test-mouse.cjs
node scripts/test-interface.mjs
node scripts/test-track.mjs
node scripts/test-playback.mjs
node scripts/atelier/reproduzir.mjs touch
node scripts/atelier/reproduzir.mjs
python3 scripts/package.py
npm run build
```

Para incluir a comparação beta.2 em `test-beta3.mjs`, defina `ORIGINAL` com o caminho do antigo HTML. Para testar a PWA, rode `npm run preview -- --host 127.0.0.1` e, em outro terminal, `node scripts/test-pwa.mjs`. As macros e a referência de estudo estão descritas em [docs/atelier/LEIA-ME.md](docs/atelier/LEIA-ME.md). O relatório anterior permanece em [docs/historico/ENTREGA-beta2.md](docs/historico/ENTREGA-beta2.md).