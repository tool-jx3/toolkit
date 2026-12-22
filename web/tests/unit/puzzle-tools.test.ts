/** 第三批：線索板、拆彈、收音機、通靈板、鑑識比對 */
import { describe, expect, it } from 'vitest';
import { initialDoc as bombDoc, build } from '@/tools/bomb-puzzle/model';
import {
  COLORS,
  type ColorId,
  MODULE_KINDS,
  makeManual,
  SWITCHES,
  solveWires,
  spelled,
} from '@/tools/bomb-puzzle/rules';
import { boardPicture } from '@/tools/clue-board/art';
import { initialDoc as clueDoc, lastStep, newCard } from '@/tools/clue-board/model';
import { initialDoc as forensicDoc, KINDS, LEVELS } from '@/tools/forensic-match/model';
import { bulletPlan, dnaPlan, fingerprint, printPlan } from '@/tools/forensic-match/samples';
import {
  BANDS,
  changeBand,
  initialDoc as radioDoc,
  roundFreq,
  tooClose,
} from '@/tools/radio-puzzle/model';
import {
  melodyLoop,
  morseLoop,
  morseText,
  noteHz,
  numbersLoop,
  stationProblem,
} from '@/tools/radio-puzzle/sound';
import { initialDoc as spiritDoc } from '@/tools/spirit-board/model';
import {
  H,
  layout,
  makePlan,
  parse,
  pointerAt,
  rowsOf,
  spelledAt,
  W,
} from '@/tools/spirit-board/motion';

describe('拆彈謎題', () => {
  it('手冊的電線規則：任何組合都剪得到一條', () => {
    const ids = COLORS.map((c) => c.id);
    for (let seed = 1; seed <= 40; seed++) {
      const m = makeManual(seed);
      expect(m.wires.at(-1)!.test).toBeNull();
      for (let k = 0; k < 60; k++) {
        const w = Array.from(
          { length: 4 + (k % 3) },
          (_, i) => ids[(k * 7 + i * (seed + 3) + ((k * i) >> 2)) % 6]!,
        ) as ColorId[];
        const r = solveWires(m.wires, w, { serial: `AB${k % 10}`, batteries: k % 4 });
        expect(r.cut).toBeGreaterThanOrEqual(0);
        expect(r.cut).toBeLessThan(w.length);
      }
    }
  });
  it('每顆炸彈都只有一個答案，照手冊解得出來', () => {
    for (let s = 1; s <= 60; s++) {
      const d = {
        ...bombDoc(),
        bomb: s,
        manual: s * 13,
        modules: MODULE_KINDS.map((kind) => ({ id: kind, kind })),
      };
      const { bomb, manual, modules } = build(d);
      for (const m of modules) {
        if (m.kind === 'wires') expect(solveWires(manual.wires, m.wires, bomb).cut).toBe(m.cut);
        if (m.kind === 'letters') expect(spelled(m.wheels, manual.words)).toEqual([m.word]);
        if (m.kind === 'symbols') {
          expect([...m.order].sort()).toEqual(m.keys.map((_, i) => i));
          const up = Number(bomb.serial.at(-1)) % 2 ? manual.oddUp : !manual.oddUp;
          const n = m.order.map((i) => m.keys[i]!.n);
          expect(n).toEqual([...n].sort((a, b) => (up ? a - b : b - a)));
        }
        if (m.kind === 'switches') {
          expect(m.up).toHaveLength(SWITCHES);
          expect(m.up).not.toEqual(m.start);
        }
      }
    }
  });
  it('換炸彈不換手冊；換手冊會換規則', () => {
    const d = bombDoc();
    expect(build({ ...d, bomb: 99 }).manual).toEqual(build(d).manual);
    expect(build({ ...d, manual: 99 }).manual).not.toEqual(build(d).manual);
  });
});

describe('收音機', () => {
  it('摩斯電碼與節奏：點 1、劃 3、字母間 3、單字間 7', () => {
    expect(morseText('sos 1')).toBe('... --- ... / .----');
    const l = morseLoop('EE T', 1);
    expect(l.beeps.map((b) => [b[0], b[1]].map((v) => Math.round(v * 100) / 100))).toEqual(
      l.beeps.length === 3
        ? [
            [l.beeps[0]![0], 1],
            [l.beeps[0]![0] + 4, 1],
            [l.beeps[0]![0] + 12, 3],
          ]
        : [],
    );
  });
  it('數字電台每個數字都有聲音；自訂旋律讀音名', () => {
    expect(numbersLoop('1 0').beeps.length).toBeGreaterThan(5);
    expect(noteHz('A4')).toBeCloseTo(440, 5);
    expect(noteHz('A5')).toBeCloseTo(880, 5);
    expect(noteHz('H9')).toBeNull();
    expect(melodyLoop({ melody: 'custom', notes: 'C4 D4 E4' }).beeps).toHaveLength(3);
  });
  it('換波段時電台跟著換，仍在範圍裡、不重疊', () => {
    const d = radioDoc();
    expect(tooClose(d)).toBeNull();
    for (const band of Object.keys(BANDS) as (keyof typeof BANDS)[]) {
      changeBand(d, band);
      for (const s of d.stations) {
        expect(s.freq).toBeGreaterThanOrEqual(BANDS[band].min);
        expect(s.freq).toBeLessThanOrEqual(BANDS[band].max);
        expect(roundFreq(band, s.freq)).toBe(s.freq);
      }
    }
    d.stations[1]!.freq = d.stations[0]!.freq;
    expect(tooClose(d)).not.toBeNull();
  });
  it('沒有內容的電台說出原因', () => {
    const s = radioDoc().stations[0]!;
    expect(stationProblem({ ...s, kind: 'morse', text: '你好' })).toBeTruthy();
    expect(stationProblem({ ...s, kind: 'morse', text: 'SOS' })).toBeNull();
  });
});

describe('通靈板', () => {
  it('讀訊息：整個詞、停頓、一個一個字', () => {
    expect(parse('ab [是]').filter(Boolean)).toEqual(['A', 'B', '[是]']);
  });
  it('每個字都停得到，最後拼出整句；沒有的字列出來', () => {
    const d = { ...spiritDoc(), message: 'HELP ME 7' };
    const p = makePlan(d);
    expect(p.missing).toEqual([]);
    expect(spelledAt(p, p.duration).replaceAll(' ', '')).toBe('HELPME7');
    for (const s of p.steps) {
      const m = layout(d).find((v) => v.key === s.key)!;
      const [x, y] = pointerAt(p, { shake: 0, seed: 1 }, (s.from + s.to) / 2);
      expect(Math.hypot(x - m.x, y - m.y)).toBeLessThan(60);
    }
    expect(makePlan({ ...d, message: 'A貓' }).missing).toEqual(['貓']);
  });
  it('指標任何時候都在板子裡；三種字盤都排得下', () => {
    for (const letters of ['latin', 'zhuyin', 'custom'] as const) {
      const d = {
        ...spiritDoc(),
        letters,
        message: [...rowsOf({ letters, custom: spiritDoc().custom }).join('')].slice(0, 8).join(''),
      };
      for (const m of layout(d)) {
        expect(m.x).toBeGreaterThan(20);
        expect(m.x).toBeLessThan(W - 20);
      }
      const p = makePlan(d);
      for (let t = 0; t <= p.duration; t += 0.21) {
        const [x, y] = pointerAt(p, d, t);
        expect(x > 0 && x < W && y > 0 && y < H).toBe(true);
      }
    }
  });
});

describe('鑑識比對', () => {
  const diff = (a: readonly number[], b: readonly number[]) =>
    a.reduce((n, v, i) => n + Math.abs(v - (b[i] ?? 0)), 0) / a.length;
  it('證據和犯人最像；都不是的時候誰都不像', () => {
    for (const level of LEVELS)
      for (let seed = 1; seed <= 12; seed++) {
        const base = { ...forensicDoc(), level, seed, loss: 0, dirt: 0 };
        for (const [i, s] of base.suspects.entries()) {
          const d = { ...base, culprit: s.id };
          const b = bulletPlan(d);
          const score = b.suspects.map((v) => diff(b.evidence, v));
          expect(score.indexOf(Math.min(...score))).toBe(i);
          const p = printPlan(d);
          expect(p.evidence).toEqual(p.suspects[i]);
          const n = dnaPlan(d);
          const ys = (l: { y: number }[]) => l.map((v) => v.y.toFixed(3)).join();
          expect(n.suspects.filter((v) => ys(v) === ys(n.evidence))).toEqual([n.suspects[i]]);
        }
        const none = printPlan({ ...base, culprit: '' });
        expect(none.suspects).not.toContainEqual(none.evidence);
      }
  });
  it('加一個人，原本的人的樣本不變', () => {
    for (const kind of KINDS) {
      const d = { ...forensicDoc(), kind };
      const more = { ...d, suspects: [...d.suspects, { id: 'new', name: '', note: '' }] };
      if (kind === 'print')
        expect(printPlan(more).suspects.slice(0, d.suspects.length)).toEqual(printPlan(d).suspects);
    }
  });
  it('指紋的紋路有深有淺、每次一樣', () => {
    const a = fingerprint('whorl', 'x');
    expect(fingerprint('whorl', 'x')).toEqual(a);
    expect(Math.max(...a) - Math.min(...a)).toBeGreaterThan(0.5);
  });
});

describe('線索板', () => {
  it('一次公開一點：還沒公開的卡和線不會畫出來', () => {
    const d = clueDoc();
    d.cards = [
      { ...newCard('note', 300, 300), id: 'a', title: '先看到', text: '', step: 1 },
      { ...newCard('note', 900, 300), id: 'b', title: '後來才有', text: '', step: 2 },
    ];
    d.links = [{ id: 'l', from: 'a', to: 'b', label: '關係', color: '#c4262e', dashed: false }];
    expect(lastStep(d)).toBe(2);
    const at = (n: number) => JSON.stringify(boardPicture(d, new Map(), n));
    expect(at(1)).toContain('先看到');
    expect(at(1)).not.toContain('後來才有');
    expect(at(1)).not.toContain('關係');
    expect(at(2)).toContain('關係');
  });
});
