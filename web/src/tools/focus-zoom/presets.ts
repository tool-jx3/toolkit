import { type FocusZoomDoc, initialDoc } from './model';

/** 現成的效果不動的東西：圖、畫面、對準的地方、時間以外的個人設定 */
type Kept =
  | 'image'
  | 'ratio'
  | 'long'
  | 'fit'
  | 'scale'
  | 'shiftX'
  | 'shiftY'
  | 'aimX'
  | 'aimY'
  | 'font'
  | 'seed'
  | 'textSize';
export interface Preset {
  id: string;
  name: string;
  set: Partial<Omit<FocusZoomDoc, Kept>>;
}
export const PRESETS: readonly Preset[] = [
  { id: 'three', name: '咚、咚、咚', set: {} },
  { id: 'one', name: '一口氣', set: { hits: 1, zoom: 280, hold: 140, line: 'bundle' } },
  { id: 'two', name: '再看一眼', set: { hits: 2, zoom: 210, gap: 70, grow: 'last' } },
  {
    id: 'creep',
    name: '慢慢逼近',
    set: { move: 'slow', zoom: 260, slow: 260, hold: 60, line: 'needle', hole: 88, shake: 160 },
  },
  {
    id: 'culprit',
    name: '兇手就是你',
    set: {
      text: '兇手\n就是\n你！',
      when: 'each',
      spot: 'right',
      zoom: 260,
      gap: 60,
      hold: 160,
      line: 'teeth',
      hole: 96,
      gray: true,
      flash: 'black',
      sound: 'crash',
    },
  },
  {
    id: 'fumble',
    name: '大失敗',
    set: {
      text: '大失敗',
      when: 'last',
      hits: 3,
      gap: 34,
      hold: 170,
      zoom: 240,
      tilt: 12,
      swing: true,
      back: 'glow',
      backColor: '#5b0d18',
      backEdge: '#12030a',
      line: 'bold',
      lineColor: '#ff2b3d',
      flash: 'negative',
      textColor: '#ff3b4a',
      rimColor: '#ffffff',
      shake: 180,
      sound: 'crash',
    },
  },
  {
    id: 'critical',
    name: '大成功',
    set: {
      text: '大成功！',
      when: 'last',
      hits: 2,
      gap: 42,
      hold: 170,
      zoom: 150,
      snap: 'bounce',
      back: 'glow',
      backColor: '#fff6c9',
      backEdge: '#ffb21a',
      line: 'beam',
      lineColor: '#ffffff',
      alpha: 80,
      behind: true,
      hole: 60,
      redraw: '0',
      textColor: '#fff27a',
      rimColor: '#c43a00',
      flash: 'white',
    },
  },
  {
    id: 'insane',
    name: '理智斷線',
    set: {
      text: 'SAN 值歸零',
      when: 'last',
      textTilt: -6,
      hits: 5,
      gap: 18,
      hold: 150,
      zoom: 420,
      grow: 'last',
      snap: 'cut',
      tilt: -14,
      swing: true,
      backColor: '#0e0b16',
      line: 'bundle',
      lineColor: '#d9d2ff',
      redraw: '24',
      flash: 'negative',
      shake: 240,
      textColor: '#ffffff',
      rimColor: '#3b1a78',
      sound: 'crash',
    },
  },
  {
    id: 'night',
    name: '黑夜裡的一瞥',
    set: {
      hits: 2,
      gap: 80,
      zoom: 250,
      hold: 150,
      backColor: '#0c0f1a',
      line: 'sharp',
      lineColor: '#ffffff',
      amount: 120,
      snap: 'cut',
      flash: 'black',
      sound: 'whoosh',
    },
  },
  {
    id: 'cute',
    name: '太可愛了',
    set: {
      text: '太可愛了',
      hits: 3,
      gap: 40,
      zoom: 190,
      snap: 'bounce',
      tilt: 8,
      swing: true,
      back: 'glow',
      backColor: '#fff3f8',
      backEdge: '#ff9fc6',
      line: 'needle',
      lineColor: '#ff5f9e',
      amount: 90,
      hole: 92,
      textColor: '#ffffff',
      rimColor: '#ff5f9e',
      shake: 0,
      sound: 'drum',
    },
  },
  {
    id: 'dash',
    name: '等一下！',
    set: {
      text: '等一下！',
      when: 'last',
      spot: 'left',
      hits: 1,
      lead: 40,
      zoom: 220,
      hold: 150,
      tilt: -8,
      line: 'side',
      back: 'glow',
      backColor: '#ffffff',
      backEdge: '#6fd0ff',
      textColor: '#ffe23f',
      rimColor: '#14314d',
      end: 'back',
      sound: 'whoosh',
    },
  },
  {
    id: 'stare',
    name: '只有線在動',
    set: { move: 'still', hold: 100, line: 'teeth', hole: 104, redraw: '8' },
  },
];
const STOCK = new Set(PRESETS.map((p) => p.set.text).filter((t): t is string => !!t));
/** 套上去：圖、畫面、對準的地方、字型都不動；自己打的字留著 */
export function applyPreset(d: FocusZoomDoc, p: Preset): void {
  const f = initialDoc();
  const own = d.text.trim() && !STOCK.has(d.text) ? d.text : null;
  const kept: Pick<FocusZoomDoc, Kept> = {
    image: d.image,
    ratio: d.ratio,
    long: d.long,
    fit: d.fit,
    scale: d.scale,
    shiftX: d.shiftX,
    shiftY: d.shiftY,
    aimX: d.aimX,
    aimY: d.aimY,
    font: d.font,
    seed: d.seed,
    textSize: d.textSize,
  };
  Object.assign(d, f, p.set, kept);
  if (own !== null) d.text = own;
}
