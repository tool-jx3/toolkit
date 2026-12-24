/** 範例圖（自己畫的）：故意灰灰的、偏暗，還有一個多出來的東西可以消掉 */
import { makeMood, sampleCharacter } from '@/core/chibi/character';
import { figure } from '@/core/chibi/figure';
import { canvasToBlob } from '@/core/image';
import { drawPicture, type Shape } from '@/core/vector';
import { alpha, circle, line, path, radial, rect, text } from '@/core/vector/kit';
import { type SceneKind, type SceneTime, scenery } from '@/core/vector/scenery';
import { ctxOf, sheet } from './canvas';

const W = 1500;
const H = 1000;

/** 天上多出來的氣球 */
const balloon = (x: number, y: number): Shape[] => [
  path(`M${x} ${y + 66}C${x - 14} ${y + 100} ${x + 16} ${y + 124} ${x - 2} ${y + 168}`, {
    stroke: '#5b4a52',
    width: 3,
  }),
  path(
    `M${x} ${y + 62}C${x - 46} ${y + 34} ${x - 54} ${y - 12} ${x - 42} ${y - 34}C${x - 22} ${y - 68} ${x + 22} ${y - 68} ${x + 42} ${y - 34}C${x + 54} ${y - 12} ${x + 46} ${y + 34} ${x} ${y + 62}Z`,
    { fill: '#d9475a', stroke: '#7c2536', width: 4 },
  ),
  circle(x - 16, y - 26, 10, { fill: '#ffffffaa' }),
];
const badge = (x: number, y: number): Shape[] => [
  rect(x - 92, y - 30, 184, 60, { fill: '#ffffffcc', radius: 10 }),
  text('SAMPLE', x, y, 32, { weight: 700, fill: '#3b4252', anchor: 'middle' }),
];
interface Sample {
  name: string;
  scene: SceneKind;
  time: SceneTime;
  who: number;
  /** 人物的中心、大小 */
  at: [number, number, number];
  extra: Shape[];
  /** 蓋上一層淡淡的灰，對比變低 */
  veil: string;
}
const SAMPLES: readonly Sample[] = [
  {
    name: '範例：海邊的黃昏.png',
    scene: 'sea',
    time: 'dusk',
    who: 0,
    at: [1010, 610, 0.72],
    extra: [...balloon(420, 260), line(0, 150, W, 96, { stroke: '#4a3b46', width: 5 })],
    veil: alpha('#8b8791', 0.34),
  },
  {
    name: '範例：晚上的村莊.png',
    scene: 'village',
    time: 'night',
    who: 1,
    at: [480, 610, 0.72],
    extra: badge(1330, 80),
    veil: alpha('#20242e', 0.4),
  },
];

export async function sampleFiles(): Promise<File[]> {
  const out: File[] = [];
  for (const s of SAMPLES) {
    const c = sheet(W, H);
    const [x, y, scale] = s.at;
    drawPicture(ctxOf(c), {
      width: W,
      height: H,
      items: [
        ...scenery(W, H, {
          scene: s.scene,
          time: s.time,
          seed: 7,
          mist: 30,
          layers: 4,
          light: { x: 0.62, y: 0.42 },
          clouds: 40,
          front: false,
          details: true,
        }),
        {
          type: 'group',
          items: figure(
            sampleCharacter(s.who),
            {
              mood: makeMood({ mouth: 'smile' }),
              pose: 'down',
              flip: false,
              turn: 0,
              eyeSize: 100,
            },
            9,
          ),
          x,
          y,
          scale,
        },
        ...s.extra,
        rect(0, 0, W, H, { fill: s.veil }),
        rect(0, 0, W, H, {
          fill: radial(x, y - 80, 900, [0, '#ffffff1f'], [1, '#ffffff00']),
        }),
      ],
    });
    out.push(new File([await canvasToBlob(c, 'image/png')], s.name, { type: 'image/png' }));
  }
  return out;
}
