import type { PcmAudio } from '@/core/audio';
import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { openSealed, sealText } from '@/core/interactive/seal';
import { pictureSvg } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import { openingSvg } from '@/core/vector/openings';
import { scorePicture } from './art';
import { type MelodyConfig, mountMelody } from './engine';
import type { MelodyDoc } from './model';
import {
  answerOf,
  codeOf,
  degreeName,
  isBlack,
  keyboardOf,
  letterName,
  midiOf,
  notesOf,
  parseMelody,
} from './rules';
import { S, SYMBOLS } from './strings';
import { tone } from './tone';

export const libs = { kit: playerKit, tone, open: openSealed };
/** 音與長度（秒）；0 是休止 */
const timeline = (d: MelodyDoc): [number, number][] =>
  notesOf(parseMelody(d.score)).map((n) => [
    n.degree ? midiOf(n, d.key) : 0,
    (n.beats * 60) / d.bpm,
  ]);
function mark(d: MelodyDoc, midi: number): string {
  if (d.marks === 'letter') return letterName(midi);
  const n = degreeName(midi, d.key);
  if (!n || d.marks === 'none') return '';
  if (d.marks === 'number') return n;
  return pictureSvg({
    width: 40,
    height: 40,
    items: [
      emblem(SYMBOLS[d.symbols][Number(n) - 1]!, 20, 20, 36, {
        fill: isBlack(midi) ? '#f4f1e6' : '#33302a',
      }),
    ],
  });
}
export function playConfig(d: MelodyDoc): MelodyConfig {
  const m = parseMelody(d.score);
  const midi = answerOf(m, d.key);
  const { from, to } = keyboardOf(midi);
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    opening: openingSvg(d.opening),
    accent: '#d9a441',
    voice: d.voice,
    keys: Array.from({ length: to - from + 1 }, (_, i) => {
      const at = from + i;
      const name = letterName(at) || `${letterName(at - 1)}♯`;
      return {
        midi: at,
        black: isBlack(at),
        name: `${name}${Math.floor(at / 12) - 1}`,
        mark: mark(d, at),
      };
    }),
    clue: d.clue === 'none' ? '' : pictureSvg(scorePicture(d, d.clue)),
    size: midi.length,
    count: d.count,
    demo: d.listen === 'no' ? [] : timeline(d),
    once: d.listen === 'once',
    sealed: null,
    plain: { code: codeOf(midi), text: d.win.trim() },
    labels: { ...S.player },
  };
}
export const playCss = (s: string): string =>
  [
    playerCss(s, { bg: '#2a2019', fg: '#f3eadb', max: 860 }),
    `${s} .mp-clue{margin:0 0 14px;border-radius:8px;overflow:hidden}${s} .mp-clue svg{display:block;width:100%;height:auto}`,
    `${s} .mp-scroll{margin-top:14px;overflow-x:auto;border-radius:8px}`,
    `${s} .mp-keys{position:relative;height:220px;border:10px solid #15100c;border-bottom-width:4px;border-radius:8px;background:#15100c;user-select:none;touch-action:pan-x}`,
    `${s} .mp-key{position:absolute;top:0;display:flex;align-items:flex-end;justify-content:center;padding:0 0 10px;border:1px solid #1b1713;border-radius:0 0 7px 7px;touch-action:manipulation}`,
    `${s} .mp-white{height:100%;background:linear-gradient(#e9e4d6,#fffdf6 70%);color:#33302a}`,
    `${s} .mp-black{z-index:1;height:60%;background:linear-gradient(#3b3530,#17130f);color:#f4f1e6}`,
    `${s} .mp-down{filter:brightness(.82);transform:translateY(2px)}${s} .mp-black.mp-down{filter:brightness(1.7)}`,
    `${s} .mp-mark{font-weight:700;pointer-events:none}${s} .mp-mark svg{display:block;width:24px;height:24px}`,
    `${s} .mp-key:focus-visible{z-index:2;outline-offset:-4px;outline-color:#d9822b}`,
  ].join('\n');
export async function buildHtml(d: MelodyDoc): Promise<InteractiveHtml> {
  const { plain, ...config } = playConfig(d);
  return mountedHtml({
    name: S.name,
    prefix: 'mp',
    title: d.title,
    css: playCss,
    mount: mountMelody,
    config: { ...config, plain: null, sealed: await sealText(plain!.code, plain!.text) },
    libs,
  });
}
export const htmlFileName = (d: MelodyDoc): string => interactiveFileName(S.name, d.title);
export const secondsOf = (d: MelodyDoc): number => timeline(d).reduce((a, [, s]) => a + s, 0);
/** 整段旋律的音檔（最後一個音留尾音） */
export function melodyAudio(d: MelodyDoc, sampleRate = 44100): PcmAudio {
  const list = timeline(d);
  const out = new Float32Array(Math.ceil((secondsOf(d) + 1.8) * sampleRate));
  let t = 0.05;
  for (const [m, s] of list) {
    if (m) {
      const wave = tone(d.voice, m, d.voice === 'organ' ? s : 1.7, sampleRate);
      const at = Math.round(t * sampleRate);
      for (let i = 0; i < wave.length && at + i < out.length; i++) out[at + i]! += wave[i]!;
    }
    t += s;
  }
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  if (peak > 0.9) for (let i = 0; i < out.length; i++) out[i]! *= 0.9 / peak;
  return { sampleRate, channels: [out] };
}
