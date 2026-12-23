/** 像素招式：每一招畫得出來、同樣的時間同樣的畫面、內容讀回來一樣、玩家按得到該按的東西 */
import { describe, expect, it } from 'vitest';
import { type CoreConfig, pixelCore } from '@/tools/pixel-moves/core';
import { initialDoc, normalize } from '@/tools/pixel-moves/model';
import { MAKERS } from '@/tools/pixel-moves/moves';
import { allText, FORMS, MOVE_IDS, SAMPLES, sample } from '@/tools/pixel-moves/rules';
import { chipSound } from '@/tools/pixel-moves/sound';
import type { MoveId } from '@/tools/pixel-moves/types';

const look = (o: Partial<CoreConfig> = {}): CoreConfig => ({
  dark: false,
  bg: '#ffffff',
  bar: true,
  glyphs: {},
  font: 'monospace',
  ...o,
});
const open = (id: MoveId, i = 0, o: Partial<CoreConfig> = {}) => {
  const K = pixelCore(look(o));
  const move = MAKERS[id](K, sample(id, i));
  const plan = move.plan(move.start());
  const at = (e: number) => {
    K.begin();
    plan.draw(e, (e + 1000) / 1000);
    K.bar(e, plan.says, 1);
    return K.data.slice();
  };
  return { K, move, plan, at };
};
const ALL = MOVE_IDS.flatMap((id) => SAMPLES[id].map((s, i) => [id, i, s.name] as const));

describe.each(ALL)('%s 範例 %i（%s）', (id, i) => {
  it('從頭畫到尾，會動、會說話，字都在上限內', () => {
    const { plan, at } = open(id, i);
    expect(plan.ms).toBeGreaterThan(300);
    const rest = at(-1);
    const frames = Array.from({ length: 12 }, (_, k) => at((plan.ms * k) / 11));
    expect(frames.some((f) => f.some((v, n) => v !== rest[n]))).toBe(true);
    for (const f of frames) expect(f.every((v) => v >>> 24 === 255)).toBe(true);
    expect(plan.says.length).toBeGreaterThan(0);
    for (const [t, words] of plan.says) {
      expect(t).toBeGreaterThanOrEqual(0);
      expect(words, '代號都換掉了').not.toMatch(/[{}]|undefined|NaN/);
    }
    const form = FORMS[id];
    const d = sample(id, i);
    for (const f of form.fields)
      if (f.kind === 'text') expect(Array.from(d[f.key]).length).toBeLessThanOrEqual(f.max);
      else if (f.kind === 'num') {
        expect(d[f.key]).toBeGreaterThanOrEqual(f.min);
        expect(d[f.key]).toBeLessThanOrEqual(f.max);
      }
    expect(d.says).toHaveLength(form.says.length);
    if (form.items) {
      expect(d.items.length).toBeGreaterThanOrEqual(form.items.min);
      expect(d.items.length).toBeLessThanOrEqual(form.items.max);
      for (const x of d.items) {
        expect(x.text.length).toBeLessThanOrEqual(form.items.textMax);
        expect(x.note.length).toBeLessThanOrEqual(form.items.noteMax);
      }
    }
  });
});

describe.each(MOVE_IDS.map((id) => [id]))('%s', (id) => {
  it('跳著畫、倒著畫都一樣（拖播放列、匯出、預覽同一格）', () => {
    const a = open(id);
    const b = open(id);
    const times = [0, 0.2, 0.45, 0.7, 1, 1.2].map((k) => k * a.plan.ms);
    const forward = times.map(a.at);
    const back = [...times].reverse().map(b.at).reverse();
    times.forEach((_, n) => {
      expect(forward[n]!.every((v, m) => v === back[n]![m])).toBe(true);
    });
  });
  it('透明背景有透明的點；深色、沒有訊息列、減少動態都畫得出來', () => {
    expect(
      open(id, 0, { bg: '' })
        .at(-1)
        .some((v) => v === 0),
    ).toBe(true);
    for (const o of [{ dark: true, bg: '#0d0c14' }, { bar: false }, { calm: true }]) {
      const { plan, at } = open(id, 0, o);
      for (const k of [0, 0.3, 0.6, 1]) expect(() => at(plan.ms * k)).not.toThrow();
    }
  });
  it('可以按的地方都在畫面裡、有名字、不重複，按了有反應', () => {
    const { K, move, plan } = open(id);
    const s = move.start();
    const hots = move.hots(s, -1, plan.ms);
    expect(hots.length).toBeGreaterThan(0);
    expect(new Set(hots.map((h) => h.id)).size).toBe(hots.length);
    for (const h of hots) {
      expect(h.label.trim()).not.toBe('');
      expect(h.x + K.OX).toBeGreaterThanOrEqual(0);
      expect(h.y + K.OY).toBeGreaterThanOrEqual(0);
      expect(h.x + h.w + K.OX).toBeLessThanOrEqual(K.W);
      expect(h.y + h.h + K.OY).toBeLessThanOrEqual(K.H);
    }
    const some = hots.map((h) => move.act(h.id, s, -1, plan.ms, h.role === 'range' ? '80' : '字'));
    expect(some.some((r) => r)).toBe(true);
  });
  it('聲音的名字都做得出來', () => {
    const { plan } = open(id);
    const src = chipSound.toString();
    for (const [t, name] of plan.cues) {
      expect(t).toBeGreaterThanOrEqual(0);
      expect(src).toMatch(new RegExp(`\\b${name}[:(]`));
    }
  });
});

describe('玩家的操作', () => {
  it('破壞光束：轟掉之後那一項不見，再按轟下一項，轟完就沒得按', () => {
    const { move } = open('beam');
    let s = move.start();
    let ids: string[] = [];
    for (let n = 0; n < 4; n++) {
      const go = move.act('go', s, n ? 99999 : -1, 3000);
      expect(go?.play).toBe(true);
      s = go!.s;
      ids = move.hots(s, 99999, 3000).map((h) => h.id);
      expect(ids.filter((x) => x.startsWith('row'))).toHaveLength(3 - n);
    }
    expect(ids).toEqual([]);
  });
  it('結界：打對通關的字才打開（全形、空白、大小寫不計較）', () => {
    const { move } = open('ward');
    const say = (t: string) => {
      const typed = move.act('text', move.start(), -1, 1, t)!.s;
      return move.act('go', typed, -1, 1)?.s.mode;
    };
    expect(say('不對')).toBe('say');
    expect(say('芝麻開門')).toBe('open');
    expect(say(' 芝麻開門　')).toBe('open');
    expect(say('')).toBeUndefined();
  });
  it('幽靈按鈕：漏一項就按不到，補上才按得到', () => {
    const { move } = open('ghost');
    const s = move.start();
    expect(move.act('go', s, -1, 1)?.s.mode).toBe('haunt');
    const all = move.act('box2', s, -1, 1)!.s;
    expect(all.mode).toBe('solid');
    expect(move.act('go', all, 9999, 1)?.s.mode).toBe('send');
  });
  it('吸取：加起來的數值不變，吸到零就停', () => {
    const { move } = open('drain');
    let s = move.start();
    const sum = s.from + s.to;
    for (let n = 0; n < 9; n++) {
      const r = move.act('go', s, n ? 99999 : -1, 3000);
      if (!r) break;
      s = r.s;
      expect(s.from + s.to).toBe(sum);
    }
    expect(move.act('go', s, 99999, 3000)).toBeNull();
    expect(move.hots(s, 99999, 3000)).toEqual([]);
  });
  it('劇毒：毒發的時候可以解，解了那則留著，沒解就沒了', () => {
    const { move, plan } = open('poison');
    const s = move.act('go', move.start(), -1, plan.ms)!.s;
    const cured = move.act('go', s, 1500, plan.ms)!.s;
    expect(cured.mode).toBe('cure');
    expect(move.hots(cured, -1, 600).filter((h) => h.role === 'radio')).toHaveLength(3);
    expect(move.hots(s, plan.ms, plan.ms).filter((h) => h.role === 'radio')).toHaveLength(2);
  });
  it('念力：照數字排，再按一次反過來', () => {
    const { move, plan } = open('mind');
    expect(plan.says.at(-1)?.[1]).toContain('記者');
    const s = move.act('go', move.act('go', move.start(), -1, 1)!.s, 9999, 1)!.s;
    expect(s.typed).toBe('1,3,2,0');
    expect(s.mode).toBe('up');
  });
});

describe('內容', () => {
  it('存了再讀回來一模一樣，壞資料整理成可以用的', () => {
    const d = JSON.parse(JSON.stringify(initialDoc()));
    expect(normalize(d)).toEqual(d);
    for (const id of MOVE_IDS)
      SAMPLES[id].forEach((_, i) => {
        const x = { ...d, move: id, data: { ...d.data, [id]: sample(id, i) } };
        expect(normalize(x)).toEqual(x);
      });
    const bads = [null, 7, 'x', [], {}, -1e9, Number.NaN];
    for (const bad of bads) {
      const all = Object.fromEntries(Object.keys(d).map((k) => [k, bad]));
      const data = Object.fromEntries(
        MOVE_IDS.map((id) => [
          id,
          Object.fromEntries(Object.keys(d.data.beam).map((k) => [k, bad])),
        ]),
      );
      for (const got of [normalize(bad), normalize(all), normalize({ ...d, data })]) {
        expect(normalize(got)).toEqual(got);
        for (const id of MOVE_IDS) {
          const K = pixelCore(look());
          const move = MAKERS[id](K, got.data[id]);
          const plan = move.plan(move.start());
          expect(() => plan.draw(plan.ms / 2, 1)).not.toThrow();
        }
      }
    }
  });
  it('清單清空、字全部留白也畫得出來', () => {
    for (const id of MOVE_IDS) {
      const d = sample(id);
      const K = pixelCore(look());
      const move = MAKERS[id](K, {
        ...d,
        name: '',
        a: '',
        b: '',
        c: '',
        items: d.items.map(() => ({ text: '', note: '' })),
        says: [],
      });
      const plan = move.plan(move.start());
      for (const e of [-1, 0, plan.ms / 2, plan.ms]) expect(() => plan.draw(e, 1)).not.toThrow();
    }
  });
  it('要放進玩家 HTML 的字一個不少', () => {
    const t = allText(sample('claw'));
    for (const ch of '溫泉旅館夜晚降臨') expect(t).toContain(ch);
  });
});
