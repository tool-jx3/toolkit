/**
 * 房間版面設計的骨架（規格 F10～F16、3.2）：4 種骨架 × 窗 × 人數的格數照原作（KIIN Room Atelier v1.0.0），
 * 換骨架保留自己加的部件與改過的內容、換人數只換立繪位、先隱藏待機。
 *
 * 期待值是在 Playwright 裡開原作（外部連線全擋）呼叫它的預設組出來的位置、大小、堆疊順序（2026-12-13 量）。
 */
import { describe, expect, it } from 'vitest';
import { initialDoc } from '../../src/tools/room-layout/doc';
import type {
  Doc,
  Item,
  PlayerMode,
  SkeletonId,
  WindowVariant,
} from '../../src/tools/room-layout/model';
import { createPart } from '../../src/tools/room-layout/parts';
import {
  buildLayout,
  rebuildForSkeleton,
  setStandby,
  switchPlayers,
} from '../../src/tools/room-layout/skeletons';

/** [骨架 窗 人數（standby）, 前景格數, 部件（種類 x,y,寬,高 z）] */
const EXPECTED: [string, string, string][] = [
  [
    'wide main duo',
    '48x27',
    'frame -40,-22,80,45 z1; title -24,-21,48,7 z4; rules -24,16,48,3 z5; memo -24,12,48,2 z5; standee -38,-12,12,27 z2; standee 26,-12,12,27 z2',
  ],
  [
    'wide main two',
    '48x27',
    'frame -40,-22,80,45 z1; title -24,-21,48,7 z4; rules -24,16,48,3 z5; memo -24,12,48,2 z5; standee -38,-12,12,27 z2; standee 26,-12,12,27 z2',
  ],
  [
    'wide main four',
    '48x27',
    'frame -40,-22,80,45 z1; title -24,-21,48,7 z4; rules -24,16,48,3 z5; memo -24,12,48,2 z5; standee -36,24,15,32 z2; standee -17,24,15,32 z2; standee 2,24,15,32 z2; standee 21,24,15,32 z2',
  ],
  [
    'wide main four standby',
    '48x27',
    'frame -40,-22,80,45 z1; title -24,-21,48,7 z4; rules -24,16,48,3 z5; memo -24,12,48,2 z5; standee -36,24,15,32 z2 hidden; standee -17,24,15,32 z2 hidden; standee 2,24,15,32 z2 hidden; standee 21,24,15,32 z2 hidden',
  ],
  [
    'wide main free',
    '48x27',
    'frame -40,-22,80,45 z1; title -24,-21,48,7 z4; rules -24,16,48,3 z5; memo -24,12,48,2 z5; card -36,24,72,14 z2',
  ],
  [
    'wide alt duo',
    '32x18',
    'frame -40,-22,80,45 z1; title -24,-21,48,7 z4; rules -24,16,48,3 z5; memo -16,10,32,2 z5; standee -38,-12,12,27 z2; standee 26,-12,12,27 z2',
  ],
  [
    'wide alt two',
    '32x18',
    'frame -40,-22,80,45 z1; title -24,-21,48,7 z4; rules -24,16,48,3 z5; memo -16,10,32,2 z5; standee -38,-12,12,27 z2; standee 26,-12,12,27 z2',
  ],
  [
    'wide alt four',
    '32x18',
    'frame -40,-22,80,45 z1; title -24,-21,48,7 z4; rules -24,16,48,3 z5; memo -16,10,32,2 z5; standee -36,24,15,32 z2; standee -17,24,15,32 z2; standee 2,24,15,32 z2; standee 21,24,15,32 z2',
  ],
  [
    'wide alt four standby',
    '32x18',
    'frame -40,-22,80,45 z1; title -24,-21,48,7 z4; rules -24,16,48,3 z5; memo -16,10,32,2 z5; standee -36,24,15,32 z2 hidden; standee -17,24,15,32 z2 hidden; standee 2,24,15,32 z2 hidden; standee 21,24,15,32 z2 hidden',
  ],
  [
    'wide alt free',
    '32x18',
    'frame -40,-22,80,45 z1; title -24,-21,48,7 z4; rules -24,16,48,3 z5; memo -16,10,32,2 z5; card -36,24,72,14 z2',
  ],
  [
    'compact main duo',
    '36x22',
    'frame -29,-18,58,39 z1; title -20,-17,40,5 z4; memo -18,12,36,2 z5; rules -24,16,48,3 z5; standee -28,-11,8,24 z2; standee 20,-11,8,24 z2',
  ],
  [
    'compact main two',
    '36x22',
    'frame -29,-18,58,39 z1; title -20,-17,40,5 z4; memo -18,12,36,2 z5; rules -24,16,48,3 z5; standee -28,-11,8,24 z2; standee 20,-11,8,24 z2',
  ],
  [
    'compact main four',
    '36x22',
    'frame -29,-18,58,39 z1; title -20,-17,40,5 z4; memo -18,12,36,2 z5; rules -24,16,48,3 z5; standee -28,22,13,26 z2; standee -14,22,13,26 z2; standee 0,22,13,26 z2; standee 14,22,13,26 z2',
  ],
  [
    'compact main four standby',
    '36x22',
    'frame -29,-18,58,39 z1; title -20,-17,40,5 z4; memo -18,12,36,2 z5; rules -24,16,48,3 z5; standee -28,22,13,26 z2 hidden; standee -14,22,13,26 z2 hidden; standee 0,22,13,26 z2 hidden; standee 14,22,13,26 z2 hidden',
  ],
  [
    'compact main free',
    '36x22',
    'frame -29,-18,58,39 z1; title -20,-17,40,5 z4; memo -18,12,36,2 z5; rules -24,16,48,3 z5; card -28,22,56,12 z2',
  ],
  [
    'portrait main duo',
    '50x86',
    'frame -37,-44,75,88 z1; title -36,-40,10,36 z4; card -22,-40,44,10 z4; memo -22,-29,44,3 z5; rules -24,36,48,3 z5; standee -23,-2,20,34 z2; standee 3,-2,20,34 z2',
  ],
  [
    'portrait main two',
    '50x86',
    'frame -37,-44,75,88 z1; title -36,-40,10,36 z4; card -22,-40,44,10 z4; memo -22,-29,44,3 z5; rules -24,36,48,3 z5; standee -23,-2,20,34 z2; standee 3,-2,20,34 z2',
  ],
  [
    'portrait main four',
    '50x86',
    'frame -37,-44,75,88 z1; title -36,-40,10,36 z4; card -22,-40,44,10 z4; memo -22,-29,44,3 z5; rules -24,36,48,3 z5; standee -24,4,11,28 z2; standee -12,4,11,28 z2; standee 0,4,11,28 z2; standee 12,4,11,28 z2',
  ],
  [
    'portrait main four standby',
    '50x86',
    'frame -37,-44,75,88 z1; title -36,-40,10,36 z4; card -22,-40,44,10 z4; memo -22,-29,44,3 z5; rules -24,36,48,3 z5; standee -24,4,11,28 z2 hidden; standee -12,4,11,28 z2 hidden; standee 0,4,11,28 z2 hidden; standee 12,4,11,28 z2 hidden',
  ],
  [
    'portrait main free',
    '50x86',
    'frame -37,-44,75,88 z1; title -36,-40,10,36 z4; card -22,-40,44,10 z4; memo -22,-29,44,3 z5; rules -24,36,48,3 z5; card -24,12,48,20 z2',
  ],
  [
    'portrait alt duo',
    '55x30',
    'frame -27,-36,55,99 z1; title -25,-34,9,18 z4; card -14,-33,39,11 z4; memo -14,-21,39,3 z5; rules -24,54,48,3 z5; standee -24,18,22,32 z2; standee 2,18,22,32 z2',
  ],
  [
    'portrait alt two',
    '55x30',
    'frame -27,-36,55,99 z1; title -25,-34,9,18 z4; card -14,-33,39,11 z4; memo -14,-21,39,3 z5; rules -24,54,48,3 z5; standee -24,18,22,32 z2; standee 2,18,22,32 z2',
  ],
  [
    'portrait alt four',
    '55x30',
    'frame -27,-36,55,99 z1; title -25,-34,9,18 z4; card -14,-33,39,11 z4; memo -14,-21,39,3 z5; rules -24,54,48,3 z5; standee -25,18,12,30 z2; standee -12,18,12,30 z2; standee 1,18,12,30 z2; standee 14,18,12,30 z2',
  ],
  [
    'portrait alt four standby',
    '55x30',
    'frame -27,-36,55,99 z1; title -25,-34,9,18 z4; card -14,-33,39,11 z4; memo -14,-21,39,3 z5; rules -24,54,48,3 z5; standee -25,18,12,30 z2 hidden; standee -12,18,12,30 z2 hidden; standee 1,18,12,30 z2 hidden; standee 14,18,12,30 z2 hidden',
  ],
  [
    'portrait alt free',
    '55x30',
    'frame -27,-36,55,99 z1; title -25,-34,9,18 z4; card -14,-33,39,11 z4; memo -14,-21,39,3 z5; rules -24,54,48,3 z5; card -24,20,48,24 z2',
  ],
  [
    'mapMix main duo',
    '24x16',
    'frame -40,-22,80,45 z1; title -20,-20,40,6 z4; mapSlot 14,-14,24,24 z3; rules -36,17,48,3 z5; memo 14,11,24,3 z5; standee -38,-10,11,24 z2; standee -26,-10,11,24 z2',
  ],
  [
    'mapMix main two',
    '24x16',
    'frame -40,-22,80,45 z1; title -20,-20,40,6 z4; mapSlot 14,-14,24,24 z3; rules -36,17,48,3 z5; memo 14,11,24,3 z5; standee -38,-10,11,24 z2; standee -26,-10,11,24 z2',
  ],
  [
    'mapMix main four',
    '24x16',
    'frame -40,-22,80,45 z1; title -20,-20,40,6 z4; mapSlot 14,-14,24,24 z3; rules -36,17,48,3 z5; memo 14,11,24,3 z5; standee -36,24,15,30 z2; standee -17,24,15,30 z2; standee 2,24,15,30 z2; standee 21,24,15,30 z2',
  ],
  [
    'mapMix main four standby',
    '24x16',
    'frame -40,-22,80,45 z1; title -20,-20,40,6 z4; mapSlot 14,-14,24,24 z3; rules -36,17,48,3 z5; memo 14,11,24,3 z5; standee -36,24,15,30 z2 hidden; standee -17,24,15,30 z2 hidden; standee 2,24,15,30 z2 hidden; standee 21,24,15,30 z2 hidden',
  ],
  [
    'mapMix main free',
    '24x16',
    'frame -40,-22,80,45 z1; title -20,-20,40,6 z4; mapSlot 14,-14,24,24 z3; rules -36,17,48,3 z5; memo 14,11,24,3 z5; card -36,24,72,12 z2',
  ],
];

const summary = (items: Item[]) =>
  items
    .map(
      (it) =>
        `${it.kind} ${it.x},${it.y},${it.width},${it.height} z${it.z}${it.active ? '' : ' hidden'}`,
    )
    .sort()
    .join('; ');

describe('骨架 × 窗 × 人數的格數（照原作）', () => {
  for (const [key, field, items] of EXPECTED) {
    it(key, () => {
      const [s, v, m, st] = key.split(' ');
      const out = buildLayout(
        s as SkeletonId,
        v as WindowVariant,
        m as PlayerMode,
        st === 'standby',
        'deepsea',
      );
      expect(out.field.join('x')).toBe(field);
      expect(summary(out.items)).toBe(items.split('; ').sort().join('; '));
    });
  }
});

describe('換骨架、換人數', () => {
  const edited = (): Doc => {
    const d = initialDoc();
    const t = d.items.find((it) => it.kind === 'title');
    if (t?.kind === 'title') {
      t.text = '自己的標題';
      t.font = 'rounded';
    }
    const r = d.items.find((it) => it.kind === 'rules');
    if (r?.kind === 'rules') {
      r.rules[0].memo = '自己的房規';
      r.rules[1].enabled = false;
      r.lang = 'zh';
    }
    d.items.push(createPart('polaroid', d.theme));
    return d;
  };

  it('保留自己加的部件、標題與規則帶的內容；前景格數換成新骨架的', () => {
    const d = edited();
    const own = d.items[d.items.length - 1];
    rebuildForSkeleton(d, 'portrait', 'alt');
    expect(d.room.fieldWidth).toBe(55);
    expect(d.room.fieldHeight).toBe(30);
    expect(d.items.find((it) => it.id === own.id)).toEqual(own);
    const t = d.items.find((it) => it.kind === 'title');
    expect(t?.kind === 'title' && [t.text, t.font, t.vertical]).toEqual([
      '自己的標題',
      'rounded',
      true,
    ]);
    const r = d.items.find((it) => it.kind === 'rules');
    expect(r?.kind === 'rules' && [r.lang, r.rules[0].memo, r.rules[1].enabled]).toEqual([
      'zh',
      '自己的房規',
      false,
    ]);
    /* 4:3 沒有第二種窗：一律 main */
    rebuildForSkeleton(d, 'compact', 'alt');
    expect(d.variant).toBe('main');
    expect([d.room.fieldWidth, d.room.fieldHeight]).toEqual([36, 22]);
  });

  it('換人數只換立繪位（位置照原本的立繪位）', () => {
    const d = edited();
    const others = d.items.filter((it) => it.role !== 'player').map((it) => it.id);
    switchPlayers(d, 'four');
    expect(d.items.filter((it) => it.role !== 'player').map((it) => it.id)).toEqual(others);
    expect(
      d.items.filter((it) => it.kind === 'standee').map((it) => it.kind === 'standee' && it.tag),
    ).toEqual(['HO1', 'HO2', 'HO3', 'HO4']);
    setStandby(d, true);
    expect(d.items.filter((it) => it.kind === 'standee').every((it) => !it.active)).toBe(true);
    switchPlayers(d, 'duo');
    expect(
      d.items.filter((it) => it.kind === 'standee').map((it) => it.kind === 'standee' && it.tag),
    ).toEqual(['KPC', 'PC']);
    switchPlayers(d, 'free');
    expect(d.items.some((it) => it.kind === 'standee')).toBe(false);
    expect(d.items.filter((it) => it.role === 'player')).toHaveLength(1);
  });
});
