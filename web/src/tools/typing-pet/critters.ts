/**
 * 坐在桌子後面的小動物與怪物。座標和 `@/core/chibi` 的人物一樣：臉的中心 (0, 0)、眼睛 (±126, 44)、嘴 (0, 130)、
 * 下巴約 206，所以表情、帽子、眼鏡都能共用。桌子從 y＝318 開始擋住身體。
 */
import { cel, dark, ell, fill, light, line, type Pen, pair, tube, WHITE } from '@/core/chibi/brush';
import type { Shape } from '@/core/vector';
import type { CritterId, HandId } from './parts';

/** 毛色、肚子、花紋、鼻子 */
export interface Fur {
  fur: string;
  belly: string;
  patch: string;
  nose: string;
}
export interface Critter {
  /** 頭後面：尾巴、耳朵 */
  back: Shape[];
  body: Shape[];
  /** 頭（臉的五官畫在上面） */
  head: Shape[];
  /** 五官上面：鬍鬚、蓋住眼睛的東西 */
  over: Shape[];
}
export const FURS: Record<CritterId, Fur & { hand: Exclude<HandId, 'auto'> }> = {
  cat: { fur: '#5a5f73', belly: '#f4f1ec', patch: '#434759', nose: '#ff9fb0', hand: 'paw' },
  calico: { fur: '#fffaf2', belly: '#ffffff', patch: '#f0a254', nose: '#ff9fb0', hand: 'paw' },
  dog: { fur: '#fff3df', belly: '#ffffff', patch: '#b9804f', nose: '#3a3140', hand: 'paw' },
  shiba: { fur: '#eda65c', belly: '#fff6e8', patch: '#d78a3e', nose: '#3a3140', hand: 'paw' },
  rabbit: { fur: '#ffffff', belly: '#ffeef2', patch: '#ffc4d2', nose: '#ff8fa8', hand: 'paw' },
  bear: { fur: '#a87450', belly: '#f2d9b8', patch: '#855637', nose: '#3a2a2a', hand: 'paw' },
  panda: { fur: '#ffffff', belly: '#ffffff', patch: '#33343f', nose: '#33343f', hand: 'paw' },
  fox: { fur: '#f08a44', belly: '#fff8ee', patch: '#4a3338', nose: '#3a2a30', hand: 'paw' },
  hamster: { fur: '#f5c07a', belly: '#fffaf0', patch: '#e09a48', nose: '#ff9fa8', hand: 'round' },
  sheep: { fur: '#fffdf6', belly: '#f6dcc4', patch: '#ead9c4', nose: '#b88a76', hand: 'round' },
  pig: { fur: '#ffc4cc', belly: '#ffdfe3', patch: '#f59aa8', nose: '#d9707f', hand: 'round' },
  tiger: { fur: '#f7a83c', belly: '#fffaf0', patch: '#3a3038', nose: '#ff9fa8', hand: 'paw' },
  penguin: { fur: '#3c4a66', belly: '#ffffff', patch: '#ffb43c', nose: '#ffb43c', hand: 'wing' },
  chick: { fur: '#ffe06a', belly: '#fff2b0', patch: '#ff9a3c', nose: '#ff9a3c', hand: 'wing' },
  owl: { fur: '#8a6a54', belly: '#f3e4cb', patch: '#6a4d3c', nose: '#f2b04a', hand: 'wing' },
  frog: { fur: '#8ccf6a', belly: '#f3f9d9', patch: '#5fae47', nose: '#4c8c3a', hand: 'round' },
  shark: { fur: '#6fa3c8', belly: '#ffffff', patch: '#4c7fa6', nose: '#3d6688', hand: 'wing' },
  dragon: { fur: '#5cb59a', belly: '#fff0c2', patch: '#ffd05a', nose: '#2f6e60', hand: 'claw' },
  slime: { fur: '#7fd8f0', belly: '#c9f3fb', patch: '#4fb8d8', nose: '#3a9cbc', hand: 'round' },
  ghost: { fur: '#ffffff', belly: '#eef0ff', patch: '#c8cdf2', nose: '#9aa0d0', hand: 'round' },
  mimic: { fur: '#a8683c', belly: '#5a2740', patch: '#f4c451', nose: '#e8607c', hand: 'round' },
  d20: { fur: '#8a6cf0', belly: '#b7a3ff', patch: '#ffd84d', nose: '#5a3fc0', hand: 'glove' },
  octopus: {
    fur: '#e86a7a',
    belly: '#ffc2c2',
    patch: '#c8475c',
    nose: '#a53548',
    hand: 'tentacle',
  },
  mushroom: { fur: '#fff3e0', belly: '#ffffff', patch: '#e2505a', nose: '#d9a88a', hand: 'round' },
  pumpkin: { fur: '#f58f32', belly: '#ffb45e', patch: '#5f9a48', nose: '#c8661c', hand: 'glove' },
  skeleton: { fur: '#fbf7ec', belly: '#e6dfcc', patch: '#3a3644', nose: '#3a3644', hand: 'bone' },
  robot: { fur: '#c4d0dc', belly: '#2f3b52', patch: '#ff7a5a', nose: '#5fd4e8', hand: 'glove' },
  cthulhu: {
    fur: '#6fa287',
    belly: '#a9cfae',
    patch: '#3f6f63',
    nose: '#35574f',
    hand: 'tentacle',
  },
};

const HEAD =
  'M-264 -30C-280 70 -252 204 0 208C252 204 280 70 264 -30C250 -226 130 -298 0 -298C-130 -298 -250 -226 -264 -30Z';
const BODY = 'M-92 170C-156 220 -184 330 -178 470H178C184 330 156 220 92 170Z';
const BELLY = ell(0, 380, 104, 130);
const MUZZLE = ell(0, 128, 104, 66);
const NOSE = 'M-22 78Q0 68 22 78Q18 100 0 104Q-18 100 -22 78Z';

export function critter(k: Pen, id: CritterId, f: Fur): Critter {
  const thin = { ...k, o: k.o * 0.75 };
  const pink = light(f.nose, 0.4);
  const body = (inside: Shape[] = [fill(BELLY, f.belly)]): Shape[] => cel(k, BODY, f.fur, inside);
  const head = (inside: Shape[] = [], d = HEAD): Shape[] => cel(k, d, f.fur, inside);
  const nose = (d = NOSE, color = f.nose): Shape[] => cel(thin, d, color);
  const whiskers = pair([line(k, 'M176 92L262 78M178 116L266 122', 0.6)]);
  const point = (inner = pink): Shape[] =>
    pair(
      cel(k, 'M80 -260C118 -340 170 -400 218 -416C262 -350 280 -250 262 -130Z', f.fur, [
        fill('M136 -250C160 -310 186 -340 208 -352C228 -300 236 -240 230 -180Z', inner),
      ]),
    );
  const ball = (r: number, x: number, y: number, color = f.fur, inner = pink): Shape[] =>
    pair(cel(k, ell(x, y, r), color, [fill(ell(x, y, r * 0.55), inner)]));
  switch (id) {
    case 'cat':
      return {
        back: [...tube(k, 'M120 400C300 440 380 330 330 220C312 170 350 130 390 150', f.fur, 40)],
        body: body(),
        head: [...point(), ...head([fill(MUZZLE, f.belly)]), ...nose()],
        over: [
          line(k, 'M-34 -268V-206M0 -282V-200M34 -268V-206', 1.1, dark(f.patch, 0.1)),
          ...whiskers,
        ],
      };
    case 'calico':
      return {
        back: [...tube(k, 'M120 400C300 440 380 330 330 220C312 170 350 130 390 150', f.patch, 40)],
        body: body([fill(ell(110, 420, 90), '#5b4a4a')]),
        head: [
          ...point(),
          ...head([
            fill('M-300 -320H-20C-20 -200 -60 -110 -170 -70C-230 -60 -290 -80 -300 -100Z', f.patch),
            fill('M70 -320H320V-60C250 -80 210 -130 190 -180C140 -190 90 -240 70 -320Z', '#5b4a4a'),
          ]),
          ...nose(),
        ],
        over: whiskers,
      };
    case 'dog':
      return {
        back: [...tube(k, 'M130 400C260 400 320 320 300 230', f.fur, 40)],
        body: body(),
        head: [
          ...head([fill(ell(140, 20, 112, 128), f.patch), fill(MUZZLE, f.belly)]),
          ...nose(),
          ...pair(
            cel(
              k,
              'M150 -252C240 -300 340 -230 348 -80C350 20 316 82 276 78C232 70 236 -40 218 -110C206 -160 180 -210 150 -252Z',
              f.patch,
            ),
          ),
        ],
        over: [],
      };
    case 'shiba':
      return {
        back: cel(
          k,
          'M130 420C300 440 390 330 340 230C300 160 200 190 220 260C240 300 290 280 282 250',
          f.fur,
        ),
        body: body(),
        head: [
          ...point(light(f.belly, 0.2)),
          ...head([
            fill(
              'M-300 40C-220 20 -170 70 -110 60C-60 30 60 30 110 60C170 70 220 20 300 40V260H-300Z',
              f.belly,
            ),
            fill(ell(-120, -76, 30, 18), f.belly),
            fill(ell(120, -76, 30, 18), f.belly),
          ]),
          ...nose(),
        ],
        over: [],
      };
    case 'rabbit':
      return {
        back: [],
        body: body(),
        head: [
          ...pair(
            cel(k, 'M44 -270C40 -380 60 -520 124 -540C190 -530 184 -370 150 -250Z', f.fur, [
              fill('M80 -270C80 -380 96 -470 124 -490C150 -470 144 -360 122 -260Z', f.patch),
            ]),
          ),
          ...head(),
          ...nose(ell(0, 88, 17, 12)),
        ],
        over: [],
      };
    case 'bear':
      return {
        back: [],
        body: body(),
        head: [
          ...ball(74, 200, -238, f.fur, f.belly),
          ...head([fill(MUZZLE, f.belly)]),
          ...nose(ell(0, 84, 30, 20)),
        ],
        over: [],
      };
    case 'panda':
      return {
        back: [],
        body: cel(k, BODY, f.patch, [fill(BELLY, f.belly)]),
        head: [
          ...ball(74, 200, -238, f.patch, light(f.patch, 0.2)),
          ...head(
            pair([
              fill(
                'M70 -36C130 -70 226 -20 230 60C226 140 150 140 104 116C60 90 40 10 70 -36Z',
                f.patch,
              ),
            ]),
          ),
          ...nose(ell(0, 90, 24, 16)),
        ],
        over: [],
      };
    case 'fox':
      return {
        back: cel(
          k,
          'M120 430C240 480 400 440 440 310C470 200 420 130 380 90C370 170 320 210 280 260C240 320 180 340 120 370Z',
          f.fur,
          [fill('M330 60H520V260C470 230 430 260 400 220C370 240 340 220 300 240Z', f.belly)],
        ),
        body: body(),
        head: [
          ...pair(
            cel(k, 'M70 -250C120 -370 190 -440 248 -456C292 -370 300 -250 268 -110Z', f.fur, [
              fill('M180 -470H320V-360L200 -380Z', f.patch),
              fill('M150 -250C176 -320 206 -350 232 -360C250 -300 254 -230 244 -170Z', f.belly),
            ]),
          ),
          ...head([
            fill(
              'M-300 30C-210 0 -110 40 -50 90C-20 110 20 110 50 90C110 40 210 0 300 30V260H-300Z',
              f.belly,
            ),
          ]),
          ...nose(),
        ],
        over: [],
      };
    case 'hamster':
      return {
        back: [],
        body: body(),
        head: [
          ...ball(60, 206, -236),
          ...cel(
            k,
            'M-262 -40C-330 50 -320 196 -190 208C-120 214 120 214 190 208C320 196 330 50 262 -40C250 -226 130 -298 0 -298C-130 -298 -250 -226 -262 -40Z',
            f.fur,
            [
              fill(
                'M-340 60C-240 -20 -120 -10 -46 20C-20 -60 20 -60 46 20C120 -10 240 -20 340 60V260H-340Z',
                f.belly,
              ),
              fill('M-16 -300H16L10 -120H-10Z', f.patch),
            ],
          ),
          ...nose(ell(0, 92, 15, 11)),
        ],
        over: [],
      };
    case 'sheep': {
      const wool =
        'M-250 -30C-330 -50 -330 -150 -262 -170C-280 -250 -190 -310 -130 -276C-100 -350 0 -360 30 -306C80 -360 190 -330 190 -262C270 -280 320 -190 268 -140C330 -110 320 -30 250 -20C200 -60 160 -90 100 -84C40 -110 -40 -110 -100 -84C-160 -90 -200 -60 -250 -30Z';
      return {
        back: [...pair(cel(k, 'M230 -60C300 -100 380 -60 384 0C330 40 260 30 220 0Z', f.belly))],
        body: cel(
          k,
          'M-120 190C-200 200 -210 280 -176 310C-230 340 -220 420 -176 440L-170 480H170L176 440C220 420 230 340 176 310C210 280 200 200 120 190C70 160 -70 160 -120 190Z',
          f.fur,
        ),
        head: [...cel(k, HEAD, f.belly), ...cel(k, wool, f.fur), ...nose(ell(0, 92, 20, 12))],
        over: pair(
          cel(
            k,
            'M206 -180C280 -270 390 -220 380 -120C370 -40 280 -30 268 -90C264 -130 310 -140 316 -108C344 -160 290 -200 240 -130Z',
            f.patch,
          ),
        ),
      };
    }
    case 'pig':
      return {
        back: tube(
          k,
          'M150 330C250 330 300 250 252 232C210 226 214 286 270 278C330 266 334 216 318 192',
          f.patch,
          22,
        ),
        body: body([]),
        head: [
          ...pair(
            cel(k, 'M110 -262C160 -340 240 -350 290 -310C290 -240 270 -180 236 -140Z', f.patch),
          ),
          ...head(),
          ...cel(k, ell(0, 92, 62, 40), f.patch, [
            fill(ell(-22, 92, 10, 16), f.nose),
            fill(ell(22, 92, 10, 16), f.nose),
          ]),
        ],
        over: [],
      };
    case 'tiger':
      return {
        back: [
          ...tube(k, 'M120 400C300 440 380 330 330 220C312 170 350 130 390 150', f.fur, 40),
          line(k, 'M270 400L286 440M330 340L374 356M316 260L360 240', 1.4, f.patch),
        ],
        body: body([fill(BELLY, f.belly), line(k, 'M-190 300H-130M190 300H130', 2, f.patch)]),
        head: [
          ...ball(66, 204, -240, f.fur, f.belly),
          ...head([
            fill(MUZZLE, f.belly),
            line(
              k,
              'M-60 -300V-216M0 -300V-190M60 -300V-216M-280 -10L-200 0M-280 56L-206 56M280 -10L200 0M280 56L206 56',
              1.8,
              f.patch,
            ),
          ]),
          ...nose(),
        ],
        over: whiskers,
      };
    case 'penguin':
      return {
        back: [],
        body: body([fill(ell(0, 400, 124, 180), f.belly)]),
        head: [
          ...head([
            fill(
              'M0 -96C60 -200 240 -150 226 40C214 170 100 208 0 208C-100 208 -214 170 -226 40C-240 -150 -60 -200 0 -96Z',
              f.belly,
            ),
          ]),
          ...cel(thin, 'M-40 84Q0 66 40 84Q24 112 0 118Q-24 112 -40 84Z', f.nose),
        ],
        over: [],
      };
    case 'chick':
      return {
        back: [],
        body: body([fill(ell(0, 420, 116, 140), f.belly)]),
        head: [
          ...tube(
            k,
            'M0 -290C-20 -350 -60 -370 -84 -350M4 -290C10 -360 50 -390 84 -360',
            f.fur,
            20,
          ),
          ...head(),
          ...cel(thin, 'M-38 88L0 64L38 88L0 116Z', f.nose, [line(thin, 'M-40 88H40', 0.8)]),
        ],
        over: [],
      };
    case 'owl':
      return {
        back: [],
        body: body([
          fill(ell(0, 400, 120, 170), f.belly),
          line(
            k,
            'M-60 290L-40 306L-20 290M20 290L40 306L60 290M-40 350L-20 366L0 350L20 366L40 350',
            0.8,
            f.patch,
          ),
        ]),
        head: [
          ...pair(cel(k, 'M110 -240L250 -390C280 -300 284 -200 262 -100Z', f.patch)),
          ...head([fill(ell(-122, 34, 136, 140), f.belly), fill(ell(122, 34, 136, 140), f.belly)]),
          ...cel(thin, 'M-24 72Q0 58 24 72L0 118Z', f.nose),
        ],
        over: [],
      };
    case 'frog':
      return {
        back: [],
        body: body(),
        head: [
          ...pair(
            cel(k, ell(138, -240, 78), f.fur, [
              fill(ell(138, -246, 44), WHITE),
              fill(ell(134, -240, 24), k.c.line),
            ]),
          ),
          ...cel(
            k,
            'M-290 20C-300 120 -230 208 0 208C230 208 300 120 290 20C280 -150 150 -230 0 -230C-150 -230 -280 -150 -290 20Z',
            f.fur,
            [fill('M-320 110C-160 180 160 180 320 110V260H-320Z', f.belly)],
          ),
          fill(ell(-16, 92, 5, 7), f.nose),
          fill(ell(16, 92, 5, 7), f.nose),
        ],
        over: [],
      };
    case 'shark':
      return {
        back: cel(
          k,
          'M130 380C250 340 300 230 400 130C396 200 420 240 480 280C420 310 380 360 340 420H150Z',
          f.fur,
        ),
        body: body(),
        head: [
          ...cel(k, 'M-70 -270C-60 -390 0 -470 90 -490C70 -410 90 -330 110 -250Z', f.fur),
          ...head([fill('M-300 70C-160 40 160 40 300 70V260H-300Z', f.belly)]),
          ...pair([line(k, 'M212 60Q230 84 220 112M184 66Q200 88 192 112', 0.8, f.patch)]),
        ],
        over: [],
      };
    case 'dragon':
      return {
        back: [
          ...pair(
            cel(
              k,
              'M110 300C190 180 330 130 470 150C440 200 440 240 460 280C400 260 370 280 350 320C310 290 270 300 240 340C200 320 160 330 120 350Z',
              f.patch,
            ),
          ),
        ],
        body: body([
          fill(BELLY, f.belly),
          line(k, 'M-110 330H110M-116 380H116M-110 430H110', 0.6, dark(f.belly, 0.2)),
        ]),
        head: [
          ...pair([
            ...cel(k, 'M96 -262C120 -350 180 -420 260 -440C240 -360 230 -290 200 -210Z', f.patch),
            ...cel(k, 'M240 -60L372 -110L330 -30L380 20L250 40Z', f.fur),
          ]),
          ...head([fill(ell(0, 150, 150, 84), f.belly)]),
          fill(ell(-20, 92, 8, 11), f.nose),
          fill(ell(20, 92, 8, 11), f.nose),
          ...cel(k, 'M-30 -286L0 -366L30 -286Z', f.patch),
        ],
        over: [],
      };
    case 'slime': {
      const drop =
        'M-20 -330C-10 -390 40 -400 34 -350C60 -290 290 -200 320 60C340 260 330 420 300 480H-300C-330 420 -340 260 -320 60C-290 -180 -70 -260 -20 -330Z';
      return {
        back: [],
        body: [],
        head: cel(k, drop, f.fur, [
          fill('M-400 300C-200 380 200 380 400 300V560H-400Z', f.patch),
          fill(ell(-190, -90, 40, 74), light(f.belly, 0.5)),
          fill(ell(-150, -180, 20, 24), light(f.belly, 0.5)),
          fill(ell(210, 210, 24), f.belly),
          fill(ell(160, 270, 14), f.belly),
        ]),
        over: [],
      };
    }
    case 'ghost':
      return {
        back: [],
        body: [],
        head: cel(
          k,
          'M-262 -20C-290 200 -320 380 -300 480H300C320 380 290 200 262 -20C250 -226 130 -300 0 -300C-130 -300 -250 -226 -262 -20Z',
          f.fur,
          [
            fill('M160 -320H360V500H220C262 280 250 0 160 -320Z', f.belly),
            line(k, 'M-120 300V500M20 320V500M150 290V500', 0.7, f.patch),
          ],
        ),
        over: [],
      };
    case 'mimic': {
      const teeth = (y: number, way: 1 | -1) =>
        Array.from({ length: 9 }, (_, i) => {
          const x = -240 + i * 54;
          return `M${x} ${y}L${x + 26} ${y + way * 46}L${x + 52} ${y}Z`;
        }).join('');
      return {
        back: [],
        body: cel(k, 'M-300 210H300V480H-300Z', f.fur, [
          line(k, 'M-300 300H300M-300 390H300', 0.6, dark(f.fur)),
          fill('M-300 200H-240V490H-300ZM240 200H300V490H240Z', f.patch),
        ]),
        head: [
          ...cel(k, 'M-270 40H270V230H-270Z', f.belly, [
            fill(teeth(228, -1), WHITE),
            fill('M-90 240C-80 170 80 170 90 240Z', f.nose),
          ]),
          ...cel(
            k,
            'M-300 96V-60C-300 -230 -180 -300 0 -300C180 -300 300 -230 300 -60V96Z',
            f.fur,
            [
              line(k, 'M-300 -60H300M-300 -180H300', 0.6, dark(f.fur)),
              fill('M-300 -320H-236V110H-300ZM236 -320H300V110H236Z', f.patch),
            ],
          ),
          fill(teeth(100, 1), WHITE),
          line(k, 'M-300 98H300', 1),
        ],
        over: [
          ...cel(k, 'M-34 -168H34V-104Q34 -84 0 -72Q-34 -84 -34 -104Z', f.patch),
          fill(`${ell(0, -138, 11)}M-6 -136H6L10 -100H-10Z`, k.c.line),
        ],
      };
    }
    case 'd20': {
      const hex = 'M0 -330L292 -168V130L0 292L-292 130V-168Z';
      return {
        back: [],
        body: cel(k, 'M-80 220H80L110 480H-110Z', f.fur),
        head: [
          ...cel(k, hex, f.fur, [
            fill('M0 -190L196 150H-196Z', f.belly),
            line(
              k,
              'M0 -190L196 150H-196ZM0 -330V-190M292 -168L0 -190L-292 -168M292 130L196 150L292 -168M-292 130L-196 150L-292 -168M0 292L196 150M0 292L-196 150',
              0.6,
              f.nose,
            ),
          ]),
        ],
        over: [
          {
            type: 'text',
            x: 0,
            y: -98,
            text: '20',
            size: 86,
            weight: 900,
            anchor: 'middle',
            fill: f.patch,
            stroke: k.c.line,
            width: k.o * 1.2,
          },
        ],
      };
    }
    case 'octopus':
      return {
        back: [
          ...pair(tube(k, 'M150 330C280 420 330 330 300 260C280 220 330 190 360 220', f.fur, 40)),
          ...pair(tube(k, 'M120 380C260 480 420 440 420 340', f.fur, 40)),
        ],
        body: body([fill(ell(-60, 380, 16), f.belly), fill(ell(60, 380, 16), f.belly)]),
        head: head(
          [
            fill(ell(-190, -150, 30, 22), f.belly),
            fill(ell(-130, -210, 18, 14), f.belly),
            fill(ell(190, -190, 26), f.patch),
            fill(ell(130, -240, 15), f.patch),
          ],
          'M-250 60C-262 200 -120 214 0 212C120 214 262 200 250 60C300 -30 310 -120 280 -190C240 -330 110 -372 0 -372C-110 -372 -240 -330 -280 -190C-310 -120 -300 -30 -250 60Z',
        ),
        over: [],
      };
    case 'mushroom':
      return {
        back: [],
        body: body([]),
        head: [
          ...cel(k, 'M-200 -80C-240 60 -240 200 0 208C240 200 240 60 200 -80Z', f.fur),
          ...cel(
            k,
            'M-360 -40C-380 -230 -190 -400 0 -400C190 -400 380 -230 360 -40C300 -10 260 -60 200 -50C120 -80 -120 -80 -200 -50C-260 -60 -300 -10 -360 -40Z',
            f.patch,
            [
              fill(ell(-170, -210, 60, 48), f.belly),
              fill(ell(60, -290, 66, 48), f.belly),
              fill(ell(230, -150, 46, 54), f.belly),
              fill(ell(20, -130, 34, 24), f.belly),
            ],
          ),
        ],
        over: [],
      };
    case 'pumpkin':
      return {
        back: [],
        body: cel(k, BODY, f.patch),
        head: [
          ...tube(k, 'M0 -270C-6 -330 20 -370 60 -390', f.patch, 40),
          ...cel(k, 'M20 -320C80 -380 170 -370 200 -320C140 -280 70 -280 20 -320Z', f.patch),
          ...cel(
            k,
            'M0 -270C70 -310 170 -290 210 -230C300 -190 330 -40 300 60C280 160 210 210 130 206C80 220 -80 220 -130 206C-210 210 -280 160 -300 60C-330 -40 -300 -190 -210 -230C-170 -290 -70 -310 0 -270Z',
            f.fur,
            [
              fill('M-90 -300C-170 -120 -170 80 -100 230H100C170 80 170 -120 90 -300Z', f.belly),
              line(
                k,
                'M-90 -284C-170 -120 -170 80 -110 210M90 -284C170 -120 170 80 110 210M-210 -230C-270 -90 -260 80 -200 190M210 -230C270 -90 260 80 200 190',
                0.6,
                f.nose,
              ),
            ],
          ),
        ],
        over: [],
      };
    case 'skeleton':
      return {
        back: [],
        body: [
          ...tube(k, 'M0 200V470', f.fur, 34),
          ...[258, 312, 366, 420].flatMap((y, i) =>
            tube(k, `M${-128 + i * 8} ${y}Q0 ${y + 26} ${128 - i * 8} ${y}`, f.fur, 22),
          ),
        ],
        head: [
          ...cel(
            k,
            'M-256 -30C-262 60 -240 120 -170 130V206H170V130C240 120 262 60 256 -30C246 -226 130 -298 0 -298C-130 -298 -246 -226 -256 -30Z',
            f.fur,
            [fill('M170 -320H300V240H190C230 100 230 -120 170 -320Z', f.belly)],
          ),
          fill('M0 74L16 104H-16Z', f.nose),
        ],
        over: [line(k, 'M-110 172V206M-60 176V206M0 178V206M60 176V206M110 172V206', 0.7)],
      };
    case 'robot':
      return {
        back: [
          line(k, 'M0 -280V-370', 1.6),
          ...cel(k, ell(0, -392, 34), f.patch),
          ...pair(cel(k, 'M250 -80H316V80H250Z', f.patch)),
        ],
        body: cel(k, 'M-150 210H150V480H-150Z', f.fur, [
          fill('M-90 270H90V360H-90Z', f.belly),
          line(k, 'M-70 316H-40L-24 290L0 340L20 306L34 316H70', 0.7, f.nose),
        ]),
        head: cel(
          k,
          'M-220 -270H220Q270 -270 270 -220V150Q270 206 220 206H-220Q-270 206 -270 150V-220Q-270 -270 -220 -270Z',
          f.fur,
          [
            fill(
              'M-190 -150H190Q226 -150 226 -114V130Q226 166 190 166H-190Q-226 166 -226 130V-114Q-226 -150 -190 -150Z',
              light(f.belly, 0.82),
            ),
            ...[-240, 240].flatMap((x) => [
              fill(ell(x, -240, 9), f.belly),
              fill(ell(x, 184, 9), f.belly),
            ]),
          ],
        ),
        over: [],
      };
    case 'cthulhu':
      return {
        back: pair(
          cel(
            k,
            'M100 300C160 170 280 90 440 80C430 130 460 170 490 190C440 210 430 250 440 300C390 280 350 300 330 340C290 310 240 310 210 350C180 330 140 330 100 350Z',
            f.patch,
          ),
        ),
        body: body(),
        head: head(
          [
            fill(ell(-150, -200, 26, 18), f.patch),
            fill(ell(-90, -250, 16, 12), f.patch),
            fill(ell(170, -190, 22, 16), f.patch),
          ],
          'M-256 20C-270 150 -200 200 0 204C200 200 270 150 256 20C310 -60 300 -180 260 -230C210 -340 100 -366 0 -366C-100 -366 -210 -340 -260 -230C-300 -180 -310 -60 -256 20Z',
        ),
        over: [
          ...[-150, 150, -90, 90, -30, 30].flatMap((x, i) => {
            const s = Math.sign(x);
            const y = 300 - i * 6;
            return tube(
              k,
              `M${x * 0.8} 170C${x} 210 ${x + s * 10} 250 ${x - s * 6} ${y - 26}Q${x - s * 14} ${y} ${x + s * 14} ${y}`,
              i % 4 > 1 ? light(f.fur, 0.15) : f.fur,
              26,
            );
          }),
        ],
      };
  }
}
