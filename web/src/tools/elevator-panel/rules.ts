/** 電梯面板：讀樓層清單與按的順序（純計算） */
export const MAX_FLOORS = 32;
export interface Floor {
  /** 按鈕上的字 */
  label: string;
  /** 樓層介紹牌上的名字 */
  name: string;
  /** 門打開時看到的 */
  scene: string;
}
/** 一行一層，由上到下：`樓層｜名字｜門打開看到的`（｜ 或 | 都可以） */
export function parseFloors(source: string): Floor[] {
  const seen = new Set<string>();
  const out: Floor[] = [];
  for (const raw of source.split('\n')) {
    const [label = '', name = '', ...rest] = raw.split(/[|｜]/).map((v) => v.trim());
    const key = label.slice(0, 4);
    if (!key || seen.has(key) || out.length >= MAX_FLOORS) continue;
    seen.add(key);
    out.push({ label: key, name: name.slice(0, 20), scene: rest.join('｜').slice(0, 200) });
  }
  return out;
}
/** 按的順序：用逗號、頓號、空白或箭頭分開；unknown 是清單裡沒有的樓層 */
export function parseOrder(
  source: string,
  floors: readonly Floor[],
): { order: number[]; unknown: string[] } {
  const order: number[] = [];
  const unknown: string[] = [];
  for (const t of source.split(/[\s,，、>→]+/).filter(Boolean)) {
    const i = floors.findIndex((f) => f.label.toLowerCase() === t.toLowerCase());
    if (i >= 0) order.push(i);
    else unknown.push(t);
  }
  return { order: order.slice(0, 12), unknown };
}
/** 鎖住隱藏樓層用的密碼 */
export const orderCode = (order: readonly number[]): string => `F${order.join('-')}`;
