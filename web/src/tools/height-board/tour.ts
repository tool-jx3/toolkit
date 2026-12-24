/**
 * 操作導覽的練習用盤面（原作 2026-10 更新的教學導覽；人用本站內建的示範人物，不沿用原作的線稿圖）。
 *
 * 三位範例角色：成人、有耳朵和尾巴的動物（導覽第 4 步用：一開始兩條線在耳朵尖與尾巴尖，要拖到頭頂與腳底）、小孩。
 * 圖在記憶體裡畫好（canvas → ImageBitmap），不存進資產庫、不自動儲存；角色資料也不寫進盤面的 store。
 */
import { loadSample, type SampleSpec } from '@/core/figure/sample';
import { type Character, GAP_CM, geometry, placeInRow } from './logic';
import { cropOf, setTransientBitmap } from './store';

interface Figure {
  key: string;
  name: string;
  height: number;
  who: SampleSpec;
  /** 導覽第 4 步要對齊的位置（人的圖的 0～1）：頭頂（不算耳朵） */
  head?: number;
}
/** 圖的高（px） */
const TALL = 1000;
const FIGURES: Figure[] = [
  { key: 'adult', name: '範例 A', height: 178, who: { person: '巷口的偵探', height: TALL } },
  {
    key: 'beast',
    name: '範例 B',
    height: 158,
    who: {
      person: '狐仙',
      height: TALL,
      look: { behind: 'none' },
      wear: { itemL: 'none', itemR: 'none', armL: 'relax', armR: 'relax', pack: 'none' },
    },
    head: 0.07,
  },
  {
    key: 'child',
    name: '範例 C',
    height: 132,
    who: {
      person: '迷路的小朋友',
      height: TALL,
      wear: { itemL: 'none', armL: 'relax' },
    },
  },
];
/** 尾巴比腳底低多少（人的高的比例） */
const TAIL = 0.09;

/** 垂到腳底下面的大尾巴（導覽第 4 步用），畫在人的後面 */
function withTail(person: HTMLCanvasElement): HTMLCanvasElement {
  const [w, h] = [person.width, person.height];
  const c = document.createElement('canvas');
  c.width = Math.round(w * 1.75);
  c.height = Math.round(h * (1 + TAIL));
  const g = c.getContext('2d');
  if (!g) throw new Error('canvas');
  const x = w * 0.62;
  const at = (dx: number, dy: number) => [x + dx * h, dy * h] as const;
  const curve = (
    a: readonly [number, number],
    b: readonly [number, number],
    z: readonly [number, number],
  ) => g.bezierCurveTo(...a, ...b, ...z);
  const tail = (inset: number) => {
    g.beginPath();
    g.moveTo(...at(0, 0.5));
    curve(at(0.16, 0.44), at(0.32 - inset, 0.56), at(0.33 - inset, 0.76));
    curve(at(0.34 - inset, 0.92), at(0.3 - inset, 1.02 - inset), at(0.25, 1 + TAIL - inset * 0.4));
    curve(at(0.24, 1), at(0.1 + inset, 0.98), at(0.09 + inset, 0.82));
    curve(at(0.08 + inset, 0.7), at(0.08, 0.62), at(0, 0.58));
    g.closePath();
    g.fill();
  };
  g.fillStyle = '#c3c8d6';
  tail(0);
  g.fillStyle = '#f1f3f8';
  tail(0.03);
  g.drawImage(person, 0, 0);
  return c;
}

export interface Practice {
  /** 由後往前 */
  characters: Character[];
  /** 導覽開始時選取的角色（有耳朵和尾巴的那一位） */
  selectedId: string;
  /** 第 4 步要對齊的位置（%） */
  targets: { top: number; bottom: number };
}

async function render(f: Figure): Promise<ImageBitmap> {
  const person = await loadSample(f.who);
  if (!person) throw new Error('person');
  return createImageBitmap(f.head === undefined ? person : withTail(person));
}

let cached: Promise<Practice> | null = null;

/** 練習用盤面（只做一次） */
export function practiceBoard(): Promise<Practice> {
  cached ??= (async () => {
    const made: Character[] = [];
    let targets = { top: 0, bottom: 100 };
    for (const f of FIGURES) {
      const bmp = await render(f);
      const imageId = `tour:${f.key}`;
      setTransientBitmap(imageId, bmp);
      const crop = cropOf(bmp);
      if (f.head !== undefined)
        targets = {
          top: ((f.head * TALL - crop.y) / crop.height) * 100,
          bottom: ((TALL - crop.y) / crop.height) * 100,
        };
      made.push({
        id: `tour-${f.key}`,
        name: f.name,
        height: f.height,
        x: 0,
        top: 0,
        bottom: 100,
        visible: true,
        imageId,
        crop,
      });
    }
    const xs = placeInRow(
      GAP_CM,
      made.map((c) => geometry(c).width),
    );
    return {
      characters: made.map((c, i) => ({ ...c, x: xs[i] })),
      selectedId: 'tour-beast',
      targets,
    };
  })().catch((e) => {
    cached = null;
    throw e;
  });
  return cached;
}

/** 這個瀏覽器看過導覽了嗎（記不住的環境當成看過：不自動開） */
export const TOUR_SEEN_KEY = 'trpg-toolkit:height-board:tour-seen';

export function tourSeen(): boolean {
  try {
    return localStorage.getItem(TOUR_SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

/** 記下看過了；記不住時回傳 false */
export function markTourSeen(): boolean {
  try {
    localStorage.setItem(TOUR_SEEN_KEY, '1');
    return localStorage.getItem(TOUR_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}
