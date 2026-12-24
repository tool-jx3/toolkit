/**
 * 還沒放立繪時的示範人物：要用時才載畫人的程式（`people`），畫好之前回傳 null，載不到就一直是 null。
 * 元件用 `useSamplePerson`（`@/ui/useSamplePerson`），畫圖的程式用 `peekSample`。
 */
import type { ViewId } from './art';
import type { Character } from './character';

export interface SampleSpec {
  /** 內建的人（`PEOPLE` 的名字） */
  person: string;
  view?: ViewId;
  /** 圖的高（px） */
  height: number;
  /** 固定的寬／高；不給時照人裁 */
  ratio?: number;
  /** 底色；不給時透明 */
  back?: string;
  /** 換零件、換衣服 */
  look?: Partial<Character['look']>;
  wear?: Partial<Character['wear']>;
}
const keyOf = (s: SampleSpec): string => JSON.stringify(s);
const made = new Map<string, HTMLCanvasElement | null>();
const waiting = new Map<string, Promise<HTMLCanvasElement | null>>();

export const peekSample = (s: SampleSpec): HTMLCanvasElement | null => made.get(keyOf(s)) ?? null;

export function loadSample(s: SampleSpec): Promise<HTMLCanvasElement | null> {
  const key = keyOf(s);
  const old = waiting.get(key);
  if (old) return old;
  const job = import('./people')
    .then(({ personNamed, personCanvas }) => {
      const who = personNamed(s.person);
      const c = personCanvas(
        { ...who, look: { ...who.look, ...s.look }, wear: { ...who.wear, ...s.wear } },
        s.view ?? 'full',
        s.height,
        s.ratio,
      );
      const g = c.getContext('2d');
      if (s.back && g) {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'destination-over';
        g.fillStyle = s.back;
        g.fillRect(0, 0, c.width, c.height);
      }
      return c;
    })
    .catch(() => null)
    .then((c) => {
      made.set(key, c);
      return c;
    });
  waiting.set(key, job);
  return job;
}
