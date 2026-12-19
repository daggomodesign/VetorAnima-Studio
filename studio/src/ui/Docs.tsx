import { useState } from 'react';
import { Btn, Modal, Seg } from './widgets';
import { useApp } from '../core/store';
import { t } from '../i18n';

const PT: { id: string; title: string; body: React.ReactNode }[] = [
  { id: 'ponto', title: 'Ponto de fuga', body: <>
    <p>Em <b>Projetos</b>, toque na capa de <b>Ponto de fuga</b>. Cada abertura da capa cria uma cópia independente. Para retomar alterações, abra a miniatura em <b>Meus projetos</b>. O original está no próprio HTML.</p>
    <p><b>Reproduzir</b> começa com o episódio completo (2min12s). A vista mostra a câmera, inclusive entre planos. Pause para voltar ao desenho. No menu, <b>Rever animação</b> volta ao começo.</p>
    <p><b>Estudar</b> na timeline compacta ou <b>Estudar o curta</b> no menu abre um exemplo por plano. Use as setas, escolha um plano e toque em <b>Abrir quadro</b>. A parte correspondente fica selecionada na cópia. A vista aproxima detalhes. Para enquadrar tudo de novo, use <b>Ajustar vista ao palco</b>. Para repetir só o plano, use <b>Mais opções de reprodução</b> e <b>Este plano</b>. Para ver a montagem, volte a Estudar e use <b>Ver tudo</b>.</p>
    <p>No plano 05, observe as cinco bocas em <b>Camadas</b>. A opacidade em Hold liga uma e desliga a anterior. Em 10, as pernas repetem um ciclo enquanto o grupo faz um único salto. Em 11, a linha vermelha tem chaves de forma. Em 22, os raios giram à volta de um pivô central.</p>
    <p>No celular, a lupa segue o dedo durante o desenho e a edição de nós. Solte para ocultar ou desative em <b>Preferências</b>. A pinça muda a vista sem colocar outro nó na caneta. Para precisão sem tapar o alvo, use também <b>Partes</b> e o joystick.</p>
    <p>Faça uma cópia externa em <b>Exportar</b>, no formato .vanim. Se quiser vídeo sem omissões, exporte o episódio como sequência PNG com áudio e converta o pacote fora do editor. Os PNGs em HD podem ocupar mais de 500 MB; em telas pequenas prefira exportar uma cena por vez.</p>
  </> },
  { id: 'inicio', title: '1. Conceitos e primeiros passos', body: <>
    <p>Um <b>projeto</b> contém <b>cenas</b>; cada cena contém <b>planos</b> (shots). Cada plano tem os seus objetos (camadas, grupos, formas, texto, ossos, controladores), uma <b>câmara</b> e keyframes. O episódio é a sequência de todos os planos, com transições e uma faixa de áudio.</p>
    <ol><li>No Gestor de projetos escolha <b>Novo projeto</b> ou um <b>Modelo</b> (todos são projetos reais e editáveis).</li><li>Desenhe com as ferramentas da barra inferior (pressão longa = variantes).</li><li>Para animar: escolha o quadro, ative <b>Auto-key</b> e mova/rode/escale; ou use ◆ junto a cada propriedade.</li><li>Reproduza com a tecla Espaço. Exporte em <b>Menu → Exportar</b>.</li></ol>
    <h3>Gestos</h3><p>O triângulo no botão indica variantes: mantenha pressionado ou toque de novo na ferramenta ativa. Com mouse, use também o botão direito.</p><table><tbody><tr><td>1 dedo</td><td>Seleciona/move/desenha com a ferramenta ativa</td></tr><tr><td>2 dedos</td><td>Zoom, pan e rotação da vista (cancela a operação em curso)</td></tr><tr><td>Toque longo num ícone</td><td>Variantes e favoritos da ferramenta</td></tr><tr><td>Duplo toque</td><td>Entra num grupo; num caminho abre a edição de nós; no texto abre as propriedades</td></tr><tr><td>Rato</td><td>Roda = zoom; Espaço+arrastar ou botão do meio = pan</td></tr></tbody></table></> },
  { id: 'ferr', title: '2. Ferramentas de desenho', body: <>
    <table><tbody>
      <tr><td><b>Seleção (V)</b>, caixa, laço</td><td>Move, escala (alças), roda (alça superior). Shift = adicionar/proporcional. Seleção profunda no modo Rigging.</td></tr>
      <tr><td><b>Retângulo, Elipse, Polígono, Estrela, Linha</b></td><td>Arraste; toque simples cria com tamanho por omissão. As propriedades (lados, pontas, cantos) são animáveis.</td></tr>
      <tr><td><b>Caneta (P)</b></td><td>Toque = nó de canto; arraste = nó suave com alças. Toque no primeiro nó ou «Fechar caminho» fecha; «Concluir» termina.</td></tr>
      <tr><td><b>Pincel / Tinta</b></td><td>Traço livre simplificado em nós Bézier editáveis. Tinta usa pressão (se a caneta a fornecer) e largura variável.</td></tr>
      <tr><td><b>Nós (N)</b></td><td>Mover nós/alças; tipo canto/suave/simétrico; duplo toque no segmento adiciona nó; remover, fechar/abrir, dividir, unir (2 caminhos), simplificar, inverter.</td></tr>
      <tr><td><b>Texto (T)</b></td><td>Texto vetorial editável, em caminho, com espaçamento e «revelar» animáveis.</td></tr>
      <tr><td><b>Conta-gotas (I)</b></td><td>Recolhe a cor e aplica à seleção.</td></tr>
    </tbody></table>
    <p><b>Preenchimentos</b>: cor, gradiente linear/radial (2–3 cores), padrões (pontos, riscas, grelha, xadrez) e texturas de imagem. <b>Contornos</b>: espessura, pontas, junções, tracejado, 2.º contorno e largura variável. <b>Efeitos</b>: sombra, desfoque, brilho e distorção (animáveis). <b>Operações</b>: união, diferença, interseção, exclusão (as fontes ficam ocultas — não destrutivo), alinhar/distribuir, agrupar, espelhar, simetria.</p>
    <p><b>Precisão</b>: grelha com snap, guias (arraste das réguas), guias inteligentes (alinha com objetos e palco), réguas, coordenadas nas propriedades.</p></> },
  { id: 'anim', title: '3. Animação', body: <>
    <p><b>Joystick:</b> em Mover ou Pivô, toque em ↔ ou ↕ para restringir o arraste a um eixo da tela. Toque novamente para liberar. O pivô exige um objeto. Durante a reprodução, o arraste grava no quadro em que começou. Editar um número pausa a reprodução.</p>
    <p><b>Chaves:</b> toque em ◆ para editar ou apagar. Confira quantas propriedades estão agrupadas. Para isolar uma, expanda a camada na timeline detalhada.</p>
    <p><b>Duração da faixa:</b> na timeline detalhada, toque no nome da propriedade. Os botões 0.5×, 1.5× e 2× mudam o espaçamento entre chaves, mantendo a primeira no lugar. O editor recusa colisões e chaves fora do plano. Para repetir um gesto, use <b>Fechar ciclo com a pose inicial</b>: é acrescentada uma chave de retorno depois da última, com um quarto da duração da faixa, e o ciclo é ativado. Faça isto separadamente para cada propriedade. Use Desfazer para reverter.</p>
    <p><b>Biblioteca:</b> Faísca e Nino têm grupos com movimentos independentes; selecione as partes para editar as chaves. Para aplicar poses de esqueleto e movimentos como Flutuar ou Concordar e piscar, escolha uma figura humana com rig.</p>
    <p>Qualquer propriedade numérica ou de cor pode ter keyframes: posição, escala, rotação, opacidade, cores, contorno, parâmetros de efeitos, rosto, câmara, forma (morph de caminhos), etc.</p>
    <ul><li><b>Interpolação</b>: linear, ease in/out/in-out, Bézier (editável nas Curvas), hold e mola (ciclos/amortecimento).</li><li><b>Timeline detalhada</b> (botão ⤢): faixas por propriedade, arrastar keyframes, multiseleção (botão ✓), copiar/colar/duplicar, esticar/comprimir, interpolação, marcadores, intervalo de reprodução, loop/ping-pong e velocidade.</li><li><b>Dope Sheet</b>: uma linha por objeto; mover um losango move todas as suas propriedades nesse quadro.</li><li><b>Editor de curvas</b>: vários canais, normalização, arrasto de pontos (quadro/valor) e alças de tangente.</li><li><b>Onion skin</b>: quantidade, opacidade, cores e intervalo (botão ▾ ao lado).</li><li><b>Movimento procedural</b>: toque no nome de uma faixa → ciclo (loop/vai-e-vem) e <b>expressões</b> como <code>v + sin(t*6)*10</code>; «Seguir caminho» com orientação.</li></ul></> },
  { id: 'rig', title: '4. Rigging e personagens', body: <>
    <p>No painel <b>Personagens</b> insira modelos com esqueleto completo (cabeça, tronco, braços, antebraços, mãos, pernas, pés; ombros, cotovelos, pulsos, ancas, joelhos, tornozelos). Em <b>Rigging</b>: crie ossos (arraste do pivô à ponta), controladores e pivôs; defina o <b>pai</b> de qualquer forma para a ligar a um osso; arraste a ponta de um osso para o rodar (FK).</p>
    <p><b>IK</b> de 2 ossos: selecione o osso inferior e um controlador → «Criar IK». <b>Deformação</b>: por chaves de forma (morph) e controladores — não há malhas (ver limitações).</p>
    <p><b>Expressões</b>: o objeto Rosto tem controladores animáveis (olhos, olhar, sobrancelhas, sorriso, boca/visema). Poses faciais reutilizáveis; <b>lip sync automática</b> a partir do áudio importado (energia + brilho do sinal → visemas) com correção manual. <b>Movimentos</b>: caminhada, corrida, repouso, salto, acenar; guarde as suas animações como presets e reutilize em outros projetos.</p></> },
  { id: 'cam', title: '5. Câmaras, planos e transições', body: <><p>Cada plano tem uma câmara (posição, zoom, rotação) animada independentemente. Use a ferramenta Câmara (move; canto = zoom; círculo = rotação) e o botão «vista da câmara» para pré-visualizar com transições (corte, fusão, fusão por preto, cortina, deslize, íris). Gerencie planos e cenas no painel <b>Projeto</b>.</p></> },
  { id: 'aud', title: '6. Áudio', body: <><p>Uma faixa de áudio por projeto (Projeto → Importar áudio). Posição em quadros, volume, silenciar; onda visível na timeline (arraste para reposicionar). A reprodução é sincronizada com o relógio de áudio; o áudio entra na exportação de vídeo e é exportado separadamente em WAV na sequência PNG.</p></> },
  { id: 'exp', title: '7. Importar e exportar', body: <>
    <table><tbody>
      <tr><td><b>MP4 / WebM</b></td><td>Gravação em tempo real via MediaRecorder (se o navegador suportar H.264/VP9). O estado é verificado e comunicado.</td></tr>
      <tr><td><b>Sequência PNG</b></td><td>ZIP com <code>frames/frame_000001.png…</code>, <code>audio.wav</code>, <code>manifest.json</code> (fps, resolução, ordem, duração, sincronização), <code>converter.sh/.bat</code> e LEIA-ME.</td></tr>
      <tr><td><b>WebP animado</b></td><td>Codificação por quadro e multiplexagem própria (sem áudio).</td></tr>
      <tr><td><b>SVG animado</b></td><td>SMIL (transformações, opacidade, cores) com diagnóstico das propriedades não animadas; alternativa: SVG estático + JSON + leitor HTML.</td></tr>
      <tr><td><b>.vanim</b></td><td>Formato nativo: JSON versionado comprimido com gzip; preserva tudo (ver formato abaixo).</td></tr>
    </tbody></table>
    <h3>Converter para MP4 externamente</h3><pre>ffmpeg -framerate 24 -i frames/frame_%06d.png -i audio.wav -c:v libx264 -pix_fmt yuv420p -crf 20 -c:a aac -shortest saida.mp4</pre>
    <h3>Formato nativo .vanim (v1)</h3><p>Ficheiro gzip (ou JSON puro) com <code>{'{ format:"VETORANIMA-PROJECT", version, project, assets, library? }'}</code>. O <code>project</code> contém <code>scenes[].shots[]</code> com <code>objects</code> (hierarquia por <code>parent</code>, <code>p</code> = propriedades animáveis, <code>d</code> = dados), <code>tracks[objeto][propriedade] = {'{k:[{f,v,i,c}], cycle, expr}'}</code>, <code>ik</code>, <code>cam</code>, <code>markers</code> e <code>trIn</code>. A versão permite migrações futuras.</p>
    <h3>Importar</h3><p>SVG (grupos, caminhos, arcos, formas, cores, gradientes, transformações, texto, imagens incorporadas; avisos para o que não é suportado) e .vanim. Para PSD/AI/PDF: exporte para SVG na aplicação de origem.</p></> },
  { id: 'save', title: '8. Guardar, recuperar, versões', body: <><p>O projeto grava um instantâneo de recuperação ~1,5 s após cada alteração e é guardado ao sair para o Gestor ou com Ctrl+S (que também cria um ponto de restauro). Em <b>Versões</b> (Gestor ou menu) restaure instantâneos não guardados e pontos de restauro, e controle o espaço ocupado. O histórico de desfazer/refazer guarda as últimas 80 operações.</p></> },
  { id: 'perf', title: '9. Modo leve e desempenho', body: <><p>Preferências → <b>Modo de desempenho</b>: «Leve» desativa filtros (sombra/brilho/desfoque/distorção), reduz a atualização durante a reprodução e simplifica sobreposições; «Equilibrado» só desativa a distorção. A exportação nunca é afetada. Em Diagnóstico pode medir o custo real de cada plano.</p></> },
  { id: 'off', title: '10. Utilização offline', body: <><p>Depois do primeiro carregamento tudo funciona sem internet: a aplicação, ícones, fontes do sistema, modelos, biblioteca, documentação e episódio demo são locais. Para instalar: menu do Chrome → «Instalar aplicação» (usa o service worker e o manifesto). Se abrir o <code>index.html</code> diretamente do disco, funciona igualmente (ficheiro único).</p></> },
  { id: 'keys', title: '11. Atalhos de teclado', body: <><table><tbody><tr><td>Espaço</td><td>Reproduzir/pausar</td></tr><tr><td>← →, Home, End</td><td>Quadro anterior/seguinte, início, fim</td></tr><tr><td>V R E L P B N T I H C</td><td>Ferramentas</td></tr><tr><td>K</td><td>Keyframe de pose na seleção</td></tr><tr><td>Ctrl+Z / Ctrl+Shift+Z</td><td>Desfazer / refazer</td></tr><tr><td>Ctrl+S</td><td>Guardar + ponto de restauro</td></tr><tr><td>Ctrl+D, Ctrl+G, Del</td><td>Duplicar, agrupar, apagar</td></tr><tr><td>Ctrl+C / Ctrl+V</td><td>Copiar/colar keyframes selecionados</td></tr><tr><td>Enter / Esc</td><td>Concluir / cancelar caneta</td></tr></tbody></table></> },
  { id: 'lim', title: '12. Estado, alternativas e limitações conhecidas', body: <>
    <h3>Substituído por alternativa</h3><ul>
      <li><b>MP4 direto</b>: depende do navegador (MediaRecorder). Se faltar → pacote PNG+WAV+manifesto+FFmpeg (testado o ZIP/WAV com ferramentas externas).</li>
      <li><b>Deformação por malha</b>: não implementada (custo em dispositivos modestos). Alternativa: morph de caminhos por chaves de forma + controladores + IK.</li>
      <li><b>SVG animado</b>: SMIL cobre transformações/opacidade/cor sólida; o resto é listado no diagnóstico; alternativa SVG+JSON+leitor.</li>
      <li><b>Operações booleanas</b>: resultado poligonal (curvas achatadas com tolerância 0,25 px); buracos ficam como sub-contornos editáveis só no contorno principal.</li></ul>
    <h3>Ainda não implementado / limitado</h3><ul>
      <li>Gradientes livres (mesh), pinturas raster, importação direta de PSD/AI/PDF/Lottie.</li>
      <li>Exportação em lote (excluída pelo requisito) e vídeo H.264 por WebCodecs próprio.</li>
      <li>Mudar FPS/resolução depois de criar o projeto; fontes personalizadas (usam-se fontes do sistema); texto em caminho usa o caminho sem a sua transformação.</li>
      <li>O áudio é uma única faixa; a pré-visualização de áudio ao arrastar (scrub) não é reproduzida.</li>
      <li>A gravação MP4/WebM é em tempo real: dispositivos lentos omitem quadros (aviso explícito).</li></ul></> },
];
const EN_SUMMARY = [
  'Vetorano is an offline-first 2D vector animation studio. Project → scenes → shots (planos). Draw with the toolbar (long-press for variants), animate with keyframes (◆ buttons or Auto-key), refine curves in the Curves editor, rig characters with bones/IK/face controllers, and export.',
  'Export: MP4/WebM (real-time MediaRecorder, only if the browser supports it), PNG sequence ZIP (+WAV, manifest.json and FFmpeg scripts — always exact), animated WebP, animated SVG (SMIL) or SVG + JSON data, native .vanim project (gzip JSON).',
  'FFmpeg: ffmpeg -framerate 24 -i frames/frame_%06d.png -i audio.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest out.mp4',
  'Not implemented: mesh deformation (use shape keys + IK instead), raster painting, PSD/AI/PDF import, batch export. See the Portuguese manual (section 12) for the full list of alternatives and limitations.',
];

export default function DocsModal({ onClose }: { onClose: () => void }) {
  const S = useApp(); const [tab, setTab] = useState<'manual' | 'tutorial'>('manual'); const [sec, setSec] = useState('inicio'); const cur = PT.find((x) => x.id === sec)!;
  return (
    <Modal title={t('Manual e tutorial')} onClose={onClose} wide>
      <div className="row" style={{ marginBottom: 8 }}><Seg value={tab} opts={[['manual', t('Manual')], ['tutorial', t('Tutorial interativo')]]} onChange={setTab} /></div>
      {tab === 'tutorial' ? <div className="docs"><p>{t('O tutorial interativo guia-o passo a passo no estúdio e verifica as suas ações reais (desenhar, selecionar, animar, reproduzir, inserir personagem, exportar).')}</p>
        <div className="row"><Btn pri onClick={async () => { if (!S.project) { onClose(); S.toast(t('Abra ou crie um projeto e volte a iniciar o tutorial (menu ⋯ → Tutorial).')); return; } S.set({ tutorial: 0, dialog: null }); }}>{t('Iniciar tutorial')}</Btn><label className="row lbl"><input type="checkbox" checked={S.settings.learn} onChange={(e) => S.setSettings({ learn: e.target.checked })} />{t('Modo de aprendizagem (dicas)')}</label></div>
        <p>{t('Projetos de exemplo editáveis estão no Gestor → Modelos (bola saltitante, caminhada, explicativo, lip sync, Patinhas, Velejantes, Literalmente Espaço).')}</p></div>
        : S.settings.lang === 'en' ? <div className="docs">{EN_SUMMARY.map((x, i) => <p key={i}>{x}</p>)}<hr /><p><i>Full manual (Portuguese):</i></p><div>{PT.map((s) => <div key={s.id}><h2>{s.title}</h2>{s.body}</div>)}</div></div>
          : <div className="row" style={{ alignItems: 'flex-start' }}>
            <div style={{ width: 170, flex: 'none', display: 'grid', gap: 3 }} className="docs-nav">{PT.map((s) => <button key={s.id} className={`btn sm ${sec === s.id ? 'pri' : ''}`} style={{ justifyContent: 'flex-start', whiteSpace: 'normal', height: 'auto', padding: '5px 8px', textAlign: 'left' }} onClick={() => setSec(s.id)}>{s.title}</button>)}</div>
            <div className="docs sel-text" style={{ flex: 1, minWidth: 0 }}><h2 style={{ marginTop: 0 }}>{cur.title}</h2>{cur.body}</div></div>}
    </Modal>
  );
}
