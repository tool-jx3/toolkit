/** 動作清單，以及用到才下載的檔案：動作 8 個一包、身體一男一女、器材一件一個檔（規格 3.1）。 */
import { Vector3 } from 'three';
import {
  type Body,
  type Gear,
  readBody,
  readGear,
  readSkin,
  readTake,
  type Skin,
  type Take,
} from './codec';
import { LIST_TEXT } from './data/list';
import type { Frame } from './pose';
import { sizedLegs } from './skin';

export const SEXES = ['male', 'female'] as const;
export type Sex = (typeof SEXES)[number];
interface RawClip {
  id: string;
  en: string;
  set: string;
  /** 一輪幾格（每秒 30 格） */
  frames: number;
  /** 離起點最遠的是一輪的第幾成 */
  peak: number;
  /** 用什麼器材 */
  tools: number[];
  muscles: [index: number, share: number][];
  mistakes: [id: string, region: number, label: string][];
  /** 在那一包的哪裡：男、女 */
  at: [number, number, number, number];
}
interface RawList {
  joints: string[];
  parents: number[];
  pivots: Record<Sex, number[][]>;
  muscles: string[];
  regions: string[];
  tools: string[];
  clips: RawClip[];
}
export const LIST = JSON.parse(LIST_TEXT) as RawList;
export const FRAME: Frame = { joints: LIST.joints, parents: LIST.parents };
export const PIVOTS: Record<Sex, Vector3[]> = {
  male: LIST.pivots.male.map((p) => new Vector3(...p)),
  female: LIST.pivots.female.map((p) => new Vector3(...p)),
};
const PACK = 8;
const spot = new Map(LIST.clips.map((c, i) => [c.id, i]));

const urls = import.meta.glob<string>('./data/{clips,body,gear}/*', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});
const urlOf = (file: string): string => {
  const url = urls[`./data/${file}`];
  if (!url) throw new Error(`沒有這個檔案：${file}`);
  return url;
};

/* ---------- 下載一次就留著 ---------- */

function shelf<T>(read: (key: string) => Promise<T>) {
  const ready = new Map<string, T>();
  const loading = new Map<string, Promise<T>>();
  return {
    get: (key: string) => ready.get(key),
    load(key: string): Promise<T> {
      let p = loading.get(key);
      if (!p) {
        p = read(key).then((v) => {
          ready.set(key, v);
          return v;
        });
        p.catch(() => loading.delete(key));
        loading.set(key, p);
      }
      return p;
    },
  };
}
async function bytes(file: string): Promise<Uint8Array> {
  const r = await fetch(urlOf(file));
  if (!r.ok) throw new Error(`${file} 讀不到（${r.status}）`);
  return new Uint8Array(await r.arrayBuffer());
}
const packs = shelf(bytes);
const bodies = shelf(async (sex) => readBody(await bytes(`body/${sex}.bin`)));
const skins = shelf(async (name) => readSkin(await bytes(`body/${name}.bin`)));
const gears = shelf(async (name) => readGear(await bytes(`gear/${name}.bin`)));
const photos = shelf(async (sex) => {
  const img = new Image();
  img.src = urlOf(`body/${sex}.webp`);
  await img.decode();
  return img;
});
export const packOf = (index: number): string =>
  `clips/${String(Math.floor(index / PACK)).padStart(2, '0')}.bin`;
/** 一包裡的這個動作 */
export function takeIn(pack: Uint8Array, index: number, sex: Sex): Take {
  const { at } = LIST.clips[index]!;
  const k = sex === 'male' ? 0 : 2;
  return readTake(pack.subarray(at[k], at[k]! + at[k + 1]!), LIST.joints);
}
const takes = shelf(async (key) => {
  const [id, sex] = key.split('/') as [string, Sex];
  const i = spot.get(id)!;
  return takeIn(await packs.load(packOf(i)), i, sex);
});

/** 畫一個動作要的全部東西 */
export interface Kit {
  sex: Sex;
  take: Take;
  body: Body;
  skin: Skin;
  photo: HTMLImageElement;
  gear: ReadonlyMap<string, Gear>;
}
export const gearsOf = (t: Take): string[] => [
  ...new Set([...(t.prop ? [t.prop] : []), ...t.rigid, ...t.pieces.map((p) => p.name)]),
];
const kits = shelf(async (key): Promise<Kit> => {
  const [, sex] = key.split('/') as [string, Sex];
  const [take, body, photo] = await Promise.all([
    takes.load(key),
    bodies.load(sex),
    photos.load(sex),
  ]);
  const names = gearsOf(take);
  const [skin, ...list] = await Promise.all([
    skins.load(`${sex}-${take.rig}`),
    ...names.map((n) => gears.load(n)),
  ]);
  return { sex, take, body, skin, photo, gear: new Map(names.map((n, i) => [n, list[i]!])) };
});
/** 腿換成另一種粗細的同一份（同樣的粗細只算一次，才不會每一格都重做） */
const sized = new WeakMap<Kit, { legs: number; kit: Kit }>();
export function withLegs(kit: Kit, legs: number): Kit {
  if (legs === 100) return kit;
  const last = sized.get(kit);
  if (last?.legs === legs) return last.kit;
  const next = {
    ...kit,
    skin: sizedLegs(kit.skin, legs / 100, FRAME.joints, PIVOTS[kit.sex]),
  };
  sized.set(kit, { legs, kit: next });
  return next;
}
export const kitOf = (id: string, sex: Sex): Kit | undefined => kits.get(`${id}/${sex}`);
export const loadKit = (id: string, sex: Sex): Promise<Kit> => kits.load(`${id}/${sex}`);
