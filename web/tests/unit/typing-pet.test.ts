/** 打字桌寵：每一種零件都畫得出來、讀回來一樣、壞資料不會壞、按鍵的寫法、圖包的檔名與說明 */
import { describe, expect, it } from 'vitest';
import { MOTIONS } from '@/core/chibi/motion';
import { type Picture, pictureSvg, type Shape } from '@/core/vector';
import {
  actClip,
  actPicture,
  type Bitmaps,
  bodyAt,
  hopAt,
  moves,
  sheetPicture,
  TYPING_SECONDS,
  typingClip,
} from '@/tools/typing-pet/art';
import {
  asTrigger,
  CODES,
  COMMON_KEYS,
  codeName,
  KEY_NAMES,
  keyLabel,
  VK,
} from '@/tools/typing-pet/keys';
import {
  type Act,
  applySample,
  applySet,
  furOf,
  initialDoc,
  MAX_ITEMS,
  MAX_PROPS,
  MAX_REACTIONS,
  makeAct,
  makeItem,
  normalize,
  type PetDoc,
  reactionsOf,
  sameKeys,
} from '@/tools/typing-pet/model';
import { guideText, packNames, petConfig } from '@/tools/typing-pet/pack';
import * as P from '@/tools/typing-pet/parts';
import { DEFAULT_REACTIONS, REACTIONS, SAMPLES, SETS } from '@/tools/typing-pet/presets';
import * as L from '@/tools/typing-pet/strings';

const base: PetDoc = { ...initialDoc(), items: [] };
const [rest, left] = base.acts as [Act, Act];
const svg = (d: PetDoc = base, act: Act = rest, pics?: Bitmaps): string =>
  pictureSvg(actPicture(d, act, pics));
const distinct = (list: readonly string[]): void => {
  for (const s of list) expect(s).not.toMatch(/NaN|undefined|Infinity/);
  expect(new Set(list).size).toBe(list.length);
};

describe('零件', () => {
  it('小動物、桌子、在打什麼、擺設都畫得出來，互不相同', () => {
    distinct(
      P.CRITTERS.map((kind) =>
        svg({ ...base, source: 'critter', critter: { kind, ...furOf(kind), wear: false } }),
      ),
    );
    distinct(P.DESKS.map((kind) => svg({ ...base, desk: { ...base.desk, kind } })));
    distinct(P.DEVICES.map((kind) => svg({ ...base, device: { ...base.device, kind } }, left)));
    distinct(P.ITEMS.map((kind) => svg({ ...base, items: [makeItem(kind, { id: 'i' })] })));
  });
  it('姿勢、手、特效', () => {
    distinct(P.PET_POSES.map((pose) => svg(base, { ...rest, pose })));
    /* 自動＝人物的圓手 */
    distinct(
      P.HANDS.filter((k) => k !== 'auto').map((kind) =>
        svg({ ...base, hands: { ...base.hands, kind } }),
      ),
    );
    distinct(P.FXS.map((fx) => svg(base, { ...rest, fx, pose: 'left' })));
    expect(svg(base, { ...rest, fx: 'fire', fxColor: '#00aaff' })).not.toBe(
      svg(base, { ...rest, fx: 'fire' }),
    );
  });
  it('每一種都有名字', () => {
    for (const [list, names] of [
      [P.SOURCES, L.SOURCE],
      [P.CRITTERS, L.CRITTER],
      [P.DESKS, L.DESK],
      [P.DEVICES, L.DEVICE],
      [P.ITEMS, L.ITEM],
      [P.HANDS, L.HAND],
      [P.PET_POSES, L.POSE],
      [P.FXS, L.FX],
    ] as [readonly string[], Record<string, string>][]) {
      const all = list.map((v) => names[v]);
      expect(all.every(Boolean)).toBe(true);
      expect(new Set(all).size).toBe(all.length);
    }
  });
  it('小動物可以戴人物的帽子；白邊、底色', () => {
    const critter = { kind: 'cat', ...furOf('cat'), wear: false } as const;
    const cat: PetDoc = { ...base, source: 'critter', critter };
    expect(svg({ ...cat, critter: { ...critter, wear: true } })).not.toBe(svg(cat));
    expect(svg({ ...base, style: { ...base.style, edge: 8 } }).length).toBeGreaterThan(
      svg().length,
    );
    expect(actPicture(base, rest).background).toBeUndefined();
    expect(
      actPicture({ ...base, style: { ...base.style, back: '#123456' } }, rest).background,
    ).toBe('#123456');
  });
});

describe('自己的圖', () => {
  const pic = (id: string) => ({ id, name: `${id}.png`, width: 300, height: 600 }) as never;
  const bmp = { width: 300, height: 600 } as never;
  const images = (p: Picture): unknown[] => {
    const out: unknown[] = [];
    const walk = (list: readonly Shape[]) => {
      for (const s of list) {
        if (s.type === 'image') out.push(s.source);
        if ('items' in s) walk(s.items);
      }
    };
    walk(p.items);
    return out;
  };
  const other = { width: 300, height: 600 } as never;
  const pics: Bitmaps = new Map([
    ['a', bmp],
    ['b', other],
  ]);
  const own: PetDoc = {
    ...base,
    source: 'image',
    picture: { ...base.picture, ref: pic('a') },
  };
  it('用整套的那一張，反應可以換成差分；沒有圖也不會壞', () => {
    expect(images(actPicture(own, rest, pics))[0]).toBe(bmp);
    expect(images(actPicture(own, { ...rest, image: pic('b') }, pics))[0]).toBe(other);
    expect(images(actPicture(own, rest))).toEqual([]);
  });
  it('把手的位置跟著圖移動', () => {
    const at = bodyAt(own, rest);
    const moved = bodyAt({ ...own, picture: { ...own.picture, x: 100 } }, rest);
    expect(moved.x - at.x).toBe(50);
    expect(moved.y).toBe(at.y);
  });
});

describe('範本', () => {
  it('49 個反應都畫得出來，名字、按鍵不重複，按鍵都認得', () => {
    distinct(REACTIONS.map((t) => svg(base, makeAct(t, 't'))));
    const keys = REACTIONS.map((t) => t.key).filter((k): k is string => !!k);
    expect(new Set(REACTIONS.map((t) => t.name)).size).toBe(REACTIONS.length);
    expect(new Set(keys).size).toBe(keys.length);
    for (const k of keys) expect(asTrigger(k)).toBe(k);
    for (const name of DEFAULT_REACTIONS) expect(REACTIONS.some((r) => r.name === name)).toBe(true);
  });
  it('整套桌面、整套範例；反應不動', () => {
    distinct(
      SETS.map((s) => {
        const d = structuredClone(base);
        applySet(d, s);
        return svg(d);
      }),
    );
    distinct(
      SAMPLES.map((s) => {
        const d = structuredClone(base);
        applySample(d, s);
        expect(d.name).toBe(s.name);
        expect(d.acts).toEqual(base.acts);
        expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
        return svg(d);
      }),
    );
  });
});

describe('動畫', () => {
  const at = (act: Act, t: number) => pictureSvg(actClip(base, act).frame(t));
  it('頭尾接得起來，中間有動', () => {
    const { duration } = actClip(base, rest);
    for (const motion of MOTIONS.filter((m) => m !== 'none')) {
      const act: Act = { ...rest, motion };
      expect(at(act, duration), motion).toBe(at(act, 0));
      expect(
        [0.2, 0.7, 1.1].some((t) => at(act, t) !== at(act, 0)),
        motion,
      ).toBe(true);
    }
    for (const fx of P.FXS) {
      const act: Act = { ...rest, motion: 'none', fx };
      expect(at(act, duration), fx).toBe(at(act, 0));
      if (!['none', 'tap', 'spotlight', 'crack'].includes(fx))
        expect(
          [0.2, 0.7, 1.1].some((t) => at(act, t) !== at(act, 0)),
          fx,
        ).toBe(true);
    }
  });
  it('會不會動', () => {
    expect(moves(rest)).toBe(true);
    expect(moves(left)).toBe(false);
    expect(moves({ ...rest, motion: 'none' })).toBe(false);
    expect(moves({ ...rest, motion: 'none', pose: 'slam' })).toBe(true);
  });
  it('打字中：左右手輪流，按下去會跳', () => {
    const c = typingClip({ ...base, style: { ...base.style, hop: 0 } });
    const shots = [0.11, 0.27, 1.1].map((t) => pictureSvg(c.frame(t)));
    expect(new Set(shots).size).toBe(3);
    expect(c.duration).toBe(TYPING_SECONDS);
    expect(hopAt(0.15, 2).hop).toBeGreaterThan(hopAt(0.15, 1).hop);
    expect(hopAt(0.15, 0)).toEqual({ hop: 0, squash: 0 });
    expect(hopAt(1, 3)).toEqual({ hop: 0, squash: 0 });
  });
  it('整組一覽', () => {
    const p = sheetPicture(initialDoc(), undefined, (a) => a.name);
    expect(p.items).toHaveLength(initialDoc().acts.length);
    expect(pictureSvg(p)).toContain('大成功');
  });
});

describe('按鍵', () => {
  it('整理寫法：修飾鍵照順序，看不懂的不要', () => {
    expect(asTrigger('Shift+Ctrl+S')).toBe('Ctrl+Shift+S');
    expect(asTrigger('Shift')).toBe('Shift');
    expect(asTrigger('Ctrl+Mouse1')).toBe('Mouse1');
    expect(asTrigger('亂寫')).toBe('');
    expect(asTrigger(3)).toBe('');
    expect(keyLabel('Ctrl+Backspace')).toBe('Ctrl + 退格鍵');
    for (const k of COMMON_KEYS) expect(asTrigger(k)).toBe(k);
  });
  it('網頁的 code 與 Windows 的虛擬鍵碼換成同一套名字', () => {
    expect(codeName('KeyA')).toBe('A');
    expect(codeName('Numpad7')).toBe('7');
    expect(codeName('ControlRight')).toBe('Ctrl');
    expect(codeName('ArrowUp')).toBe('Up');
    expect(codeName('NumpadEnter')).toBe('Enter');
    expect(codeName('Lang1')).toBe('');
    expect([VK[65], VK[13], VK[162], VK[112], VK[32]]).toEqual([
      'A',
      'Enter',
      'Ctrl',
      'F1',
      'Space',
    ]);
    const keys = KEY_NAMES.filter((k) => !/^(Mouse|Idle)/.test(k));
    const [web, win] = [new Set(Object.values(CODES)), new Set(Object.values(VK))];
    for (const k of keys) {
      expect(web.has(k), k).toBe(true);
      expect(win.has(k), k).toBe(true);
    }
  });
});

describe('資料', () => {
  it('讀回來一模一樣', () => {
    const d = initialDoc();
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(normalize({})).toEqual(d);
  });
  it('壞資料整理成可以用的；上限', () => {
    const d = normalize({
      source: 'nope',
      critter: { kind: 1, fur: 'red' },
      desk: { width: 99999 },
      items: Array.from({ length: 30 }, () => ({ id: 'x', kind: 'duck', x: -5 })),
      pack: { fps: 7 },
      play: { port: 0, stay: 'x' },
      acts: [
        { name: '改不掉', trigger: 'A', pose: 'slam' },
        null,
        3,
        ...Array.from({ length: 40 }, () => ({
          id: 'same',
          name: '多',
          trigger: 'Q',
          props: Array.from({ length: 20 }, () => ({ kind: 'heart' })),
        })),
      ],
    });
    expect(d.source).toBe('chibi');
    expect(d.desk.width).toBe(780);
    expect(d.items).toHaveLength(MAX_ITEMS);
    expect(new Set(d.items.map((i) => i.id)).size).toBe(MAX_ITEMS);
    expect(d.pack.fps).toBe(12);
    expect(d.play).toEqual({ ...initialDoc().play, port: 1 });
    expect(d.acts.slice(0, 3).map((a) => [a.id, a.name, a.trigger])).toEqual([
      ['base', '平常', ''],
      ['left', '左手', ''],
      ['right', '右手', ''],
    ]);
    expect(d.acts[0]!.pose).toBe('slam');
    expect(reactionsOf(d)).toHaveLength(MAX_REACTIONS);
    expect(new Set(d.acts.map((a) => a.id)).size).toBe(d.acts.length);
    expect(d.acts[3]!.props).toHaveLength(MAX_PROPS);
    expect(sameKeys(d)).toEqual(['Q']);
    expect(svg(d, d.acts[3])).not.toMatch(/NaN/);
  });
});

describe('匯出', () => {
  it('圖包的檔名與說明', () => {
    const d = initialDoc();
    const names = packNames(d);
    expect(names.slice(0, 4)).toEqual(['1_基本', '2_左手', '3_右手', '反應_01_Enter_用力送出']);
    expect(names).toContain('反應_04_Ctrl＋S_存檔成功');
    expect(new Set(names).size).toBe(names.length);
    const text = guideText(d);
    for (const n of names) expect(text).toContain(`${n}.png`);
    expect(text).not.toContain('注意');
    d.acts[4]!.trigger = 'Enter';
    expect(guideText(d)).toContain('注意：Enter');
  });
  it('網頁版只帶網頁的鍵名，OBS 版只帶 Windows 的', () => {
    const d = initialDoc();
    const [page, obs] = [petConfig(d, 'page', true), petConfig(d, 'obs', true)];
    expect(Object.keys(page.codes).length).toBeGreaterThan(80);
    expect(page.vk).toEqual({});
    expect(obs.codes).toEqual({});
    expect(obs.vk[13]).toBe('Enter');
    expect(page.stay).toBe(1400);
  });
});
