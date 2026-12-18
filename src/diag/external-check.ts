// Gera ficheiros reais (ZIP, WAV, SVG animado, .vanim) em /tmp/va-out para validação com ferramentas EXTERNAS (python3 zipfile/wave/xml).
import { JSDOM } from 'jsdom';
const dom = new JSDOM(''); (globalThis as any).DOMParser = dom.window.DOMParser;
import { ZipWriter } from '../io/zip';
import { synthSoundtrack } from '../content/soundtrack';
import { buildAnimatedSVG, buildSvgPlusData, manifest, ffmpegCommand } from '../io/export';
import { buildTokyoChase } from '../content/tokyo';
import { serializeProject } from '../io/native';
import { frameSVG } from '../engine/render';
import { mkdirSync, writeFileSync } from 'fs';
mkdirSync('/tmp/va-out', { recursive: true });
const { project } = buildTokyoChase();
const z = new ZipWriter(); for (let i = 1; i <= 5; i++) z.add(`frames/frame_${String(i).padStart(6, '0')}.svg`, frameSVG(project, i * 10, { quality: 'full' }));
const wav = synthSoundtrack(10, 16000); z.add('audio.wav', wav);
const m = manifest(project, { height: 480, fps: 24, quality: 'med', audio: true, transitions: true, g0: 0, g1: 240, label: 'x' }, 854, 480, 240, { sampleRate: 16000, channels: 1, bits: 16, seconds: 10 });
z.add('manifest.json', JSON.stringify(m, null, 2)); z.add('converter.sh', ffmpegCommand(m));
writeFileSync('/tmp/va-out/pacote.zip', Buffer.from(await z.finish().arrayBuffer())); writeFileSync('/tmp/va-out/audio.wav', wav);
for (const [i, sc] of project.scenes.entries()) { const sh = sc.shots[0]; writeFileSync(`/tmp/va-out/anim${i}.svg`, buildAnimatedSVG(project, sh, 4).svg); }
const d = buildSvgPlusData(project, project.scenes[0].shots[1]); writeFileSync('/tmp/va-out/estatico.svg', d.svg); writeFileSync('/tmp/va-out/animation.json', d.json);
writeFileSync('/tmp/va-out/frame.svg', frameSVG(project, 500, { quality: 'full' }));
const { bytes } = await serializeProject(project, {}); writeFileSync('/tmp/va-out/episodio.vanim', bytes);
console.log('gerado', bytes.length, 'bytes .vanim');
