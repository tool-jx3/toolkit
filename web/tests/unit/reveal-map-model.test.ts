/** 地圖揭露台：讀進來的資料的整理、送到玩家視窗的內容（不含沒公開的東西）、小塊的換算 */
import { describe, expect, it } from 'vitest';
import { wipeHidden } from '@/tools/reveal-map/compose';
import { encodeFog, maskSizeOf, paintRect } from '@/tools/reveal-map/fog';
import {
  cleanDoc,
  cleanFrame,
  DEFAULT_PLAY,
  type Doc,
  defaultGrid,
  docImageIds,
  emptyDoc,
  type MapDoc,
  nameFromFile,
  newMap,
} from '@/tools/reveal-map/model';
import {
  cameraOf,
  isPlayerMessage,
  type LiveView,
  playerState,
  splitArea,
  TILE,
  tilesFor,
  workArea,
  workSizeOf,
} from '@/tools/reveal-map/scene';
import { cleanView } from '@/tools/reveal-map/store';

const image = { id: 'aabbcc', name: '祕密的檔名.png', width: 800, height: 600 };

function sample(): Doc {
  const map: MapDoc = {
    ...newMap(image, '祕密的地圖名', 'm1'),
    party: { x: 100, y: 100 },
    marks: [
      { id: 'k1', x: 50, y: 50, icon: 'town', name: '旅店', note: '老闆是兇手', show: 'name' },
      { id: 'k2', x: 60, y: 60, icon: 'danger', name: '陷阱', note: '', show: 'icon' },
      { id: 'k3', x: 70, y: 70, icon: 'door', name: '暗門', note: '', show: 'gm' },
      { id: 'k4', x: 700, y: 500, icon: 'cave', name: '龍的巢穴', note: '', show: 'name' },
    ],
    rooms: [
      {
        id: 'r1',
        name: '密室',
        gm: true,
        pts: [
          [0, 0],
          [50, 0],
          [50, 50],
        ],
      },
    ],
  };
  return { maps: [map], play: { ...DEFAULT_PLAY } };
}
const live: LiveView = { black: false, view: 'all', gmRect: null };
/** 左上 200 × 200 揭開 */
const shown = (p: { x: number; y: number }) => p.x < 200 && p.y < 200;

describe('送到玩家視窗的內容', () => {
  it('沒揭開的標記、只有 GM 的標記、備註、「只有圖示」的名字、地圖名、檔名、房間都不在裡面', () => {
    const doc = sample();
    const st = playerState(doc, doc.maps[0], live, shown);
    expect(st.marks).toEqual([
      { x: 50, y: 50, icon: 'town', name: '旅店' },
      { x: 60, y: 60, icon: 'danger', name: '' },
    ]);
    const text = JSON.stringify(st);
    for (const secret of ['兇手', '陷阱', '暗門', '龍的巢穴', '祕密', '密室', 'aabbcc', 'fog"'])
      expect(text, secret).not.toContain(secret);
    expect(st.party).toEqual({ x: 100, y: 100 });
    expect(st.grid).toBeNull();
  });

  it('黑畫面：什麼都不給', () => {
    const doc = sample();
    doc.play.showGrid = true;
    const st = playerState(doc, doc.maps[0], { ...live, black: true }, shown);
    expect(st).toEqual({
      black: true,
      fogColor: '#000000',
      fade: DEFAULT_PLAY.fade,
      cell: doc.maps[0].grid.size,
      grid: null,
      marks: [],
      party: null,
      camera: 'all',
    });
  });

  it('隊伍、格線可以不給；給格線時只有格子的設定與顏色', () => {
    const doc = sample();
    doc.play.showParty = false;
    doc.play.showGrid = true;
    const st = playerState(doc, doc.maps[0], live, shown);
    expect(st.party).toBeNull();
    expect(st.grid).toEqual({ ...doc.maps[0].grid, color: '#ffffff4d' });
  });

  it('停在哪裡：整張、跟著 GM、框起來的（還沒框時整張）、自己移動', () => {
    const [map] = sample().maps;
    const gmRect = { x: 1.23456, y: 2, width: 300, height: 200 };
    expect(cameraOf(map, live)).toBe('all');
    expect(cameraOf(map, { ...live, view: 'follow' })).toBe('all');
    expect(cameraOf(map, { ...live, view: 'follow', gmRect })).toEqual({ ...gmRect, x: 1.23 });
    expect(cameraOf(map, { ...live, view: 'frame', gmRect })).toBe('all');
    const framed = { ...map, frame: { x: 10, y: 20, width: 100, height: 80 } };
    expect(cameraOf(framed, { ...live, view: 'frame', gmRect })).toEqual(framed.frame);
    expect(cameraOf(framed, { ...live, view: 'free', gmRect })).toBe('free');
  });

  it('不是自己的訊息不收', () => {
    expect(isPlayerMessage({ v: 1, kind: 'black', fogColor: '#000' })).toBe(true);
    for (const bad of [null, 1, {}, { v: 2, kind: 'scene' }, { v: 1, kind: 'x' }])
      expect(isPlayerMessage(bad)).toBe(false);
  });
});

describe('小塊', () => {
  it('8000 × 6000 縮成 4000 × 3000；小圖不變', () => {
    expect(workSizeOf(8000, 6000)).toEqual({ width: 4000, height: 3000 });
    expect(workSizeOf(1600, 1200)).toEqual({ width: 1600, height: 1200 });
  });

  it('整張切成小塊：拼起來剛好是整張、每塊不超過 512', () => {
    const t = tilesFor(1600, 1200);
    expect([t.cols, t.rows]).toEqual([4, 3]);
    const parts = splitArea(t, { x0: 0, y0: 0, x1: 1600, y1: 1200 });
    expect(parts.map(([i]) => i)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    const area = parts.reduce((n, [, a]) => n + (a.x1 - a.x0) * (a.y1 - a.y0), 0);
    expect(area).toBe(1600 * 1200);
    for (const [, a] of parts) {
      expect(a.x1 - a.x0).toBeLessThanOrEqual(TILE);
      expect(a.y1 - a.y0).toBeLessThanOrEqual(TILE);
    }
    expect(parts[11][1]).toEqual({ x0: 1536, y0: 1024, x1: 1600, y1: 1200 });
  });

  it('改到的範圍：換算到圖上多看 1 格遮罩、夾在圖裡；跨塊時分開', () => {
    const t = tilesFor(4000, 3000);
    /* 遮罩是圖的一半 */
    expect(workArea(t, { x0: 10, y0: 0, x1: 20, y1: 20 }, 2000, 1500)).toEqual({
      x0: 18,
      y0: 0,
      x1: 42,
      y1: 42,
    });
    expect(splitArea(t, { x0: 18, y0: 0, x1: 42, y1: 42 })).toEqual([
      [0, { x0: 18, y0: 0, x1: 42, y1: 42 }],
    ]);
    expect(splitArea(t, { x0: 500, y0: 600, x1: 520, y1: 610 })).toEqual([
      [8, { x0: 500, y0: 600, x1: 512, y1: 610 }],
      [9, { x0: 512, y0: 600, x1: 520, y1: 610 }],
    ]);
  });

  it('送出去之前再擦一次：遮罩說沒揭開的像素全部歸零，其他不動', () => {
    const data = new Uint8ClampedArray(6 * 4 * 4).fill(200);
    /* 整張 12 × 8、遮罩 6 × 4（一格＝2 × 2 px）；這一塊從 (4, 2) 開始、6 × 4 */
    const mask = new Uint8Array(24);
    mask[1 * 6 + 3] = 1;
    wipeHidden(data, { x: 4, y: 2, w: 6, h: 4 }, { width: 12, height: 8 }, mask, {
      width: 6,
      height: 4,
    });
    const kept: string[] = [];
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 6; x++) {
        const v = data.slice((y * 6 + x) * 4, (y * 6 + x) * 4 + 4);
        if (v[3]) kept.push(`${x + 4},${y + 2}`);
        else expect([...v]).toEqual([0, 0, 0, 0]);
      }
    expect(kept).toEqual(['6,2', '7,2', '6,3', '7,3']);
  });
});

describe('讀進來的作業', () => {
  it('來回一樣（存檔、專案檔）', () => {
    const doc = sample();
    const s = maskSizeOf(800, 600);
    const m = new Uint8Array(s.width * s.height);
    paintRect(m, s.width, s.height, { x: 0, y: 0, width: 200, height: 200 }, 1);
    doc.maps[0].fog = encodeFog(m);
    doc.maps[0].frame = { x: 10, y: 20, width: 100, height: 80 };
    expect(cleanDoc(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
    expect(docImageIds(doc)).toEqual(['aabbcc']);
    expect(cleanDoc(emptyDoc())).toEqual(emptyDoc());
  });

  it('看不懂的：整份不收、那一張略過、欄位用預設值；公開設定看不懂時當成只有 GM', () => {
    expect(cleanDoc(null)).toBeNull();
    expect(cleanDoc({ maps: 3 })).toBeNull();
    const d = cleanDoc({
      maps: [
        { image: { id: '../x', width: 10, height: 10 } },
        { image: { id: 'ok', width: 0, height: 10 } },
        {
          id: 'm1',
          image: { id: 'ok', name: 5, width: 100, height: 50 },
          grid: { kind: 'tri', size: -3, x: Number.NaN },
          fog: '亂寫',
          party: { x: 999, y: -5 },
          marks: [
            { x: 1, y: 2, show: 'everyone', icon: 'x', name: 7 },
            { x: 'a', y: 2 },
          ],
          rooms: [
            { pts: [[0, 0]] },
            {
              pts: [
                [0, 0],
                [1, 1],
                [2, 'x'],
              ],
            },
          ],
          frame: { x: 0, y: 0, width: 2, height: 2 },
        },
        { id: 'm1', image: { id: 'ok', width: 100, height: 50 } },
      ],
      play: { soft: 99, fade: 'x', fogColor: 'red', sight: 2.6, unitName: '' },
    });
    expect(d?.maps).toHaveLength(2);
    const m = d?.maps[0] as MapDoc;
    expect(m.grid).toEqual({ kind: 'square', size: 6, x: 0, y: 0 });
    expect(m.fog).toBe('');
    expect(m.party).toEqual({ x: 100, y: 0 });
    expect(m.marks).toHaveLength(1);
    expect(m.marks[0]).toMatchObject({ icon: 'pin', name: '', note: '', show: 'gm' });
    expect(m.rooms).toEqual([]);
    expect(m.frame).toBeNull();
    expect(d?.maps[1].id).not.toBe('m1');
    expect(d?.play).toEqual({ ...DEFAULT_PLAY, soft: 1, sight: 3, unitName: '' });
  });

  it('新地圖的格子、名字、框', () => {
    expect(defaultGrid(2400, 1000)).toEqual({ kind: 'square', size: 100, x: 0, y: 0 });
    expect(nameFromFile(' 地下 1 樓.v2.png')).toBe('地下 1 樓.v2');
    expect(cleanFrame({ x: -20, y: 10, width: 100, height: 900 }, 200, 300)).toEqual({
      x: 0,
      y: 10,
      width: 80,
      height: 290,
    });
  });

  it('畫面狀態：重新整理後一次性的工具回到格子、從「揭開」開始；黑畫面留著', () => {
    const v = cleanView({ tool: 'align', hide: true, black: true, brush: 999, around: 2.4 });
    expect(v).toMatchObject({ tool: 'cells', hide: false, black: true, brush: 20, around: 2 });
    expect(cleanView({ tool: 'party', playerView: 'zzz' })).toMatchObject({
      tool: 'party',
      playerView: 'all',
    });
  });
});
