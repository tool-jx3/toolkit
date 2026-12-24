/** 兩種手的模型檔：機械手（原作，MIT）、中性人手（自己捏的）。第一次用到才下載。 */
import { inflateSync } from 'fflate';
import humanUrl from './data/human.bin?url';
import robotUrl from './data/robot.bin?url';
import { type HandMesh, unpackMesh } from './mesh';

export const HAND_TYPES = ['human', 'robot'] as const;
export type HandType = (typeof HAND_TYPES)[number];
const URLS: Record<HandType, string> = { human: humanUrl, robot: robotUrl };
const ready = new Map<HandType, HandMesh>();
const loading = new Map<HandType, Promise<HandMesh>>();

export const setHand = (type: HandType, packed: Uint8Array): HandMesh => {
  const m = unpackMesh(inflateSync(packed));
  ready.set(type, m);
  return m;
};
export const handMesh = (type: HandType): HandMesh | undefined => ready.get(type);
export function loadHand(type: HandType): Promise<HandMesh> {
  const had = ready.get(type);
  if (had) return Promise.resolve(had);
  let p = loading.get(type);
  if (!p) {
    p = fetch(URLS[type])
      .then((r) => {
        if (!r.ok) throw new Error(`手的模型讀不到（${r.status}）`);
        return r.arrayBuffer();
      })
      .then((b) => setHand(type, new Uint8Array(b)));
    p.catch(() => loading.delete(type));
    loading.set(type, p);
  }
  return p;
}
