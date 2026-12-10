/**
 * CoC 追逐面板：準備檔與隊伍名單（規格 3.8）、CCFOLIA 的角色資料（3.10）、存檔的整理（3.11）、日誌的文字（3.9）、
 * 擲骰的分布（3.2）、範例（3.12）。coc-chase-manager 的檔案格式照它的 `files.py` 與 `tests/test_files.py` 的案例（本站寫的測試資料）。
 */
import { describe, expect, it } from 'vitest';
import { logText } from '@/tools/coc-chase/actions';
import { exampleChase, exampleLibrary } from '@/tools/coc-chase/examples';
import {
  chaseSkillRank,
  partyFile,
  prepFile,
  prepMembers,
  readCcfolia,
  readChaseFile,
} from '@/tools/coc-chase/files';
import { blankChase, LIMITS, sanitizeData } from '@/tools/coc-chase/model';
import { ccCommand, percentile, rollSum } from '@/tools/coc-chase/rolls';
import { canLaunch, launch, markSpeed } from '@/tools/coc-chase/standard';

const j = (o: unknown) => JSON.stringify(o);

describe('準備檔（本站的格式）', () => {
  it('存了再讀回來：地點、險境與挑戰、NPC（不存調查員、位置、輪數與日誌）', () => {
    const d = exampleChase();
    for (const m of d.members) markSpeed(d, m.id, 'success');
    launch(d);
    d.members[2].hp = 3;
    const text = prepFile(d);
    const o = JSON.parse(text);
    expect(o).toMatchObject({
      app: 'trpg-toolkit/coc-chase',
      kind: 'prep',
      version: 1,
      title: '夜市巷弄的追逐',
      mode: 'standard',
    });
    expect(o.npcs.map((n: { name: string }) => n.name)).toEqual([
      '黑衣信徒 甲',
      '黑衣信徒 乙',
      '巷子裡的東西',
    ]);
    expect(o.npcs[0].hp).toBe(12);
    expect(o.npcs[0]).not.toHaveProperty('at');
    expect(o.npcs[0]).not.toHaveProperty('speedResult');
    expect(text).not.toContain('round');
    const r = readChaseFile(text);
    if (!r.ok || r.kind !== 'prep') throw new Error('讀不進來');
    /* 開始時補的地點（空白名字）照樣存（原作同） */
    expect(r.spots.map((s) => s.name)).toEqual([...exampleChase().spots.map((s) => s.name), '']);
    expect(r.spots[3].obstacle).toMatchObject({ kind: 'barrier', hp: 10, hpMax: 10 });
    expect(r.spots[3]).toMatchObject({ check: '攀爬', alt: '潛行' });
    const back = prepMembers(r.npcs);
    expect(back.map((m) => [m.name, m.side, m.at, m.speedResult])).toEqual([
      ['黑衣信徒 甲', 'pursuer', 0, null],
      ['黑衣信徒 乙', 'pursuer', 0, null],
      ['巷子裡的東西', 'pursuer', 0, null],
    ]);
    expect(back[2].tier).toBe('full');
  });

  it('隊伍名單只有調查員、不存陣營；乘客照第幾個 NPC 接回去', () => {
    const d = exampleChase();
    const party = JSON.parse(partyFile(d));
    expect(party.members.map((m: { name: string }) => m.name)).toEqual(['林雅婷', '陳志明']);
    expect(party.members[0]).not.toHaveProperty('side');
    const r = readChaseFile(
      j({
        app: 'trpg-toolkit/coc-chase',
        kind: 'prep',
        version: 1,
        spots: [],
        npcs: [
          { name: '車', dex: 50, mov: 14, speed: 40, build: 4, side: 'pursuer' },
          { name: '槍手', dex: 60, mov: 8, speed: 50, side: 'pursuer', rider: 0 },
        ],
      }),
    );
    if (!r.ok || r.kind !== 'prep') throw new Error('讀不進來');
    const ms = prepMembers(r.npcs);
    expect(ms[1].rider).toBe(ms[0].id);
  });

  it('比這一版新的、不認得的版本、項目太多：不讀', () => {
    expect(
      readChaseFile(j({ app: 'trpg-toolkit/coc-chase', kind: 'prep', version: 2 })),
    ).toMatchObject({ ok: false, error: 'newer' });
    expect(
      readChaseFile(j({ app: 'trpg-toolkit/coc-chase', kind: 'prep', version: 0 })),
    ).toMatchObject({ ok: false, error: 'version' });
    expect(
      readChaseFile(j({ app: 'trpg-toolkit/coc-chase', kind: 'nope', version: 1 })),
    ).toMatchObject({ ok: false, error: 'shape' });
    const many = Array.from({ length: LIMITS.spots + 1 }, () => ({ name: 'x' }));
    expect(
      readChaseFile(
        j({ app: 'trpg-toolkit/coc-chase', kind: 'prep', version: 1, spots: many, npcs: [] }),
      ),
    ).toMatchObject({
      ok: false,
      error: 'too-many',
    });
    expect(
      readChaseFile('﻿{"app":"trpg-toolkit/coc-chase","kind":"party","version":1,"members":[]}'),
    ).toMatchObject({
      ok: true,
      kind: 'party',
    });
  });
});

describe('coc-chase-manager 的檔案（第 1～3 版）', () => {
  const v3 = {
    version: 3,
    locations: [
      {
        name: 'Market',
        description: '',
        hazard_after: {
          name: 'Crowd',
          skill: 'Dodge',
          difficulty: 'hard',
          notes: '',
          kind: 'hazard',
          hp: null,
          max_hp: null,
        },
      },
      {
        name: 'Alley',
        description: 'Dark and wet.',
        hazard_after: {
          name: 'Gate',
          skill: '',
          difficulty: 'regular',
          notes: '',
          kind: 'barrier',
          hp: 10,
          max_hp: 10,
        },
      },
      { name: 'Docks', description: '', hazard_after: null },
    ],
    npcs: [
      {
        name: 'Cultist',
        side: 'pursuer',
        dex: 50,
        mov: 8,
        speed_value: 50,
        hp: 11,
        max_hp: 11,
        build: null,
        max_build: null,
        vehicle: null,
        notes: 'Knife 40%',
      },
    ],
  };

  it('第 3 版的準備追逐：險境在地點上，NPC 的備註也讀', () => {
    const r = readChaseFile(j(v3));
    if (!r.ok || r.kind !== 'prep') throw new Error('讀不進來');
    expect(r.source).toBe('manager');
    expect(
      r.spots.map((s) => [s.name, s.text, s.obstacle?.name ?? null, s.obstacle?.kind ?? null]),
    ).toEqual([
      ['Market', '', 'Crowd', 'hazard'],
      ['Alley', 'Dark and wet.', 'Gate', 'barrier'],
      ['Docks', '', null, null],
    ]);
    expect(r.spots[0].obstacle).toMatchObject({ skill: 'Dodge', level: 'hard' });
    expect(r.spots[1].obstacle).toMatchObject({ hp: 10, hpMax: 10 });
    expect(r.npcs[0].profile).toMatchObject({
      name: 'Cultist',
      dex: 50,
      mov: 8,
      speed: 50,
      hp: 11,
      hpMax: 11,
      notes: 'Knife 40%',
    });
    expect(r.npcs[0].side).toBe('pursuer');
  });

  it('手寫的第 1 版：險境另外放；第 2 版：空的險境＝沒有', () => {
    const r1 = readChaseFile(
      j({
        version: 1,
        locations: [{ name: 'Road' }, { name: 'Bridge', description: 'Rickety' }],
        hazards: { 0: { name: 'Mud' } },
      }),
    );
    if (!r1.ok || r1.kind !== 'prep') throw new Error('讀不進來');
    expect(r1.spots.map((s) => [s.name, s.text, s.obstacle?.name ?? null])).toEqual([
      ['Road', '', 'Mud'],
      ['Bridge', 'Rickety', null],
    ]);
    expect(r1.npcs).toEqual([]);
    const r2 = readChaseFile(
      j({
        version: 2,
        locations: [
          { name: 'Road', hazard_after: { name: 'Mud' } },
          { name: 'Bridge', description: 'Rickety', hazard_after: {} },
        ],
      }),
    );
    if (!r2.ok || r2.kind !== 'prep') throw new Error('讀不進來');
    expect(r2.spots.map((s) => s.obstacle?.name ?? null)).toEqual(['Mud', null]);
  });

  it('隊伍名單：陣營不存（舊檔的 side 不理），都是調查員', () => {
    for (const version of [1, 2, 3]) {
      const r = readChaseFile(
        j({
          version,
          investigators: [
            {
              name: 'Harvey',
              side: 'fleeing',
              dex: 60,
              mov: 7,
              speed_value: 55,
              hp: 10,
              max_hp: 10,
            },
          ],
        }),
      );
      expect(r).toMatchObject({ ok: true, kind: 'party', source: 'manager' });
      if (r.ok && r.kind === 'party')
        expect(r.members[0]).toMatchObject({
          name: 'Harvey',
          pc: true,
          dex: 60,
          mov: 7,
          speed: 55,
          hp: 10,
        });
    }
  });

  it('第 1 版的自動存檔：地點是字串、說明與險境另外放；調查員是名字的清單；進行中的狀態不讀', () => {
    const r = readChaseFile(
      j({
        version: 1,
        round: 1,
        slowest_mov: 7,
        participants: [
          {
            name: 'Harvey',
            side: 'fleeing',
            dex: 60,
            mov: 7,
            speed_value: 55,
            speed_result: 'success',
            location: 2,
            actions_left: 1,
          },
          { name: 'Ghoul', side: 'pursuer', dex: 40, mov: 9, speed_value: 50 },
        ],
        investigators: ['Harvey'],
        locations: ['Market', 'Alley', 'Docks'],
        descriptions: { 1: 'Dark and wet.' },
        hazards: {
          0: { name: 'Crowd', skill: 'Dodge', difficulty: 'hard' },
          2: { name: 'Gate', kind: 'barrier', hp: 10, max_hp: 10 },
        },
        sudden_caller: 'keeper',
        log: ['R1: Chase established, range 2'],
      }),
    );
    if (!r.ok || r.kind !== 'prep') throw new Error('讀不進來');
    expect(r.spots.map((s) => [s.name, s.text, s.obstacle?.name ?? null])).toEqual([
      ['Market', '', 'Crowd'],
      ['Alley', 'Dark and wet.', null],
      ['Docks', '', 'Gate'],
    ]);
    expect(r.pcs.map((x) => x.profile.name)).toEqual(['Harvey']);
    expect(r.npcs.map((x) => x.profile.name)).toEqual(['Ghoul']);
    const all = prepMembers([...r.npcs, ...r.pcs]);
    expect(all.every((m) => m.at === 0 && m.speedResult === null)).toBe(true);
  });

  it('自動存檔的乘客照載具的名字接回去；被甩開的也讀', () => {
    const r = readChaseFile(
      j({
        version: 3,
        locations: [],
        participants: [
          {
            name: 'Car',
            side: 'fleeing',
            dex: 70,
            mov: 14,
            speed_value: 50,
            build: 5,
            max_build: 5,
          },
          {
            name: 'Hilda',
            side: 'fleeing',
            dex: 60,
            mov: 7,
            speed_value: 0,
            vehicle: 'Car',
            investigator: true,
          },
        ],
        left_behind: [{ name: 'Ghoul', side: 'pursuer', dex: 40, mov: 6, speed_value: 50 }],
      }),
    );
    if (!r.ok || r.kind !== 'prep') throw new Error('讀不進來');
    const ms = prepMembers([...r.npcs, ...r.pcs]);
    expect(ms.map((m) => m.name)).toEqual(['Car', 'Ghoul', 'Hilda']);
  });

  /* 原作讀不進來的檔的案例（改寫；另加幾個本站的） */
  const WRONG_SIDE = { name: 'Cultist', side: 'persuer', dex: 50, mov: 8, speed_value: 50 };
  it.each([
    ['not json', 'json'],
    ['[]', 'shape'],
    [j({ version: 99, locations: [] }), 'newer'],
    [j({ version: 0, locations: [] }), 'version'],
    [j({ version: 1 }), 'shape'],
    [j({ version: 1, locations: [], hazards: { x: { name: 'Mud' } } }), 'bad-spot'],
    [j({ version: 1, locations: [], npcs: [{ name: 'Cultist', speed: 50 }] }), 'bad-member'],
    [j({ version: 1, locations: [], npcs: [WRONG_SIDE] }), 'bad-member'],
    [
      j({
        version: 1,
        locations: [{ name: 'Road' }],
        hazards: { 0: { name: 'Mud', kind: 'bog' } },
      }),
      'bad-spot',
    ],
    [
      j({
        version: 3,
        locations: [{ name: 'Road', hazard_after: { name: 'Mud', difficulty: 'easy' } }],
      }),
      'bad-spot',
    ],
    [
      j({ version: 3, investigators: [{ name: 'A', dex: '60', mov: 7, speed_value: 50 }] }),
      'bad-member',
    ],
    [j({ hello: 1 }), 'shape'],
  ])('壞檔 %s → %s', (text, error) => {
    expect(readChaseFile(text)).toMatchObject({ ok: false, error });
  });
});

describe('CCFOLIA 的角色資料（規格 3.10）', () => {
  const clip = (data: Record<string, unknown>) => j({ kind: 'character', data });

  it('狀態、參數、聊天面板（參照與數字）→ 卡；MOV 沒有參數時自動算', () => {
    const r = readCcfolia(
      clip({
        name: '測試員',
        status: [
          { label: 'HP', value: 10, max: 12 },
          { label: 'MP', value: 10, max: 10 },
          { label: '幸運', value: 45, max: 45 },
        ],
        params: [
          { label: 'STR', value: '60' },
          { label: 'CON', value: '55' },
          { label: 'SIZ', value: '50' },
          { label: 'DEX', value: '70' },
          { label: 'POW', value: '40' },
          { label: '閃避', value: '35' },
        ],
        commands: [
          'CC<={SAN} 理智檢定',
          'CC<={幸運} 幸運',
          'CC<={INT} 靈感',
          'CC<={STR} STR',
          'CC<={閃避} 閃避',
          'CC(1)<=40 【攀爬】',
          'CC<=40 攀爬',
          '1d6+{DB} 拳頭（傷害）',
          'S CC<=20 潛行',
        ].join('\n'),
      }),
    );
    if (!r.ok) throw new Error(r.error);
    expect(r.profile).toMatchObject({
      name: '測試員',
      pc: true,
      dex: 70,
      speed: 55,
      hp: 10,
      hpMax: 12,
      luck: 45,
      mov: 9,
      movAuto: true,
      chars: { STR: 60, CON: 55, SIZ: 50, POW: 40 },
    });
    expect(r.profile.skills).toEqual([
      { name: '閃避', value: 35 },
      { name: '攀爬', value: 40 },
    ]);
  });

  it('技能超過上限：追逐常用的優先（依組的順序），其餘依技能值高到低；Intimidate 之類不當成屬性', () => {
    const filler = Array.from({ length: 26 }, (_, i) => `CC<=${10 + i} 雜項${i + 1}`);
    const r = readCcfolia(
      clip({
        name: '長長的角色卡',
        commands: [
          ...filler,
          'CC<=30 游泳',
          'CC<=25 跳躍',
          'CC<=20 攀爬',
          'CC<=40 閃避',
          'CC<=15 Intimidate',
          'CC<=15 Appraise',
          'CC<=15 Conceal',
          'CC<=50 POW（意志）',
          'CC<=45 DEX×5',
          'CC<=60 SAN値',
        ].join('\n'),
      }),
    );
    if (!r.ok) throw new Error(r.error);
    expect(r.total).toBe(33);
    expect(r.profile.skills).toHaveLength(24);
    expect(r.profile.skills.slice(0, 5).map((s) => s.name)).toEqual([
      '閃避',
      '攀爬',
      '跳躍',
      '游泳',
      'Intimidate',
    ]);
    expect(r.profile.skills[5]).toEqual({ name: '雜項26', value: 35 });
    expect(r.profile.skills.at(-1)).toEqual({ name: '雜項8', value: 17 });
    expect(r.profile.skills.some((s) => s.name === 'Appraise' || s.name === 'Conceal')).toBe(false);
    expect(chaseSkillRank('駕駛（飛機）')).toBe(chaseSkillRank('操縦'));
    expect(chaseSkillRank('格鬥（鬥毆）')).toBeGreaterThan(-1);
    expect(chaseSkillRank('雜項1')).toBe(-1);
  });

  it('沒有名字也沒有內容的角色不讀', () => {
    expect(readCcfolia(j({ kind: 'character', data: {} }))).toEqual({ ok: false, error: 'empty' });
    const r = readCcfolia(j({ kind: 'character', data: { commands: 'CC<=40 閃避' } }));
    expect(r.ok && r.profile.name).toBe('無名氏');
  });

  it('有 MOV 參數時照參數；壞的資料回傳原因', () => {
    const r = readCcfolia(clip({ name: 'x', params: [{ label: 'MOV', value: '6' }] }));
    expect(r.ok && r.profile.mov).toBe(6);
    expect(readCcfolia('{')).toEqual({ ok: false, error: 'syntax' });
    expect(readCcfolia('[]')).toEqual({ ok: false, error: 'root' });
    expect(readCcfolia(j({ kind: 'note', data: {} }))).toEqual({ ok: false, error: 'kind' });
    expect(readCcfolia(j({ kind: 'character', data: null }))).toEqual({ ok: false, error: 'data' });
  });
});

describe('存檔、日誌、範例', () => {
  it('範例：六個地點、兩位調查員、三個 NPC；卡庫三張；全選成功就能開始', () => {
    const d = exampleChase();
    expect(d.spots).toHaveLength(6);
    expect(d.members.map((m) => [m.name, m.side, m.pc])).toEqual([
      ['林雅婷', 'fleeing', true],
      ['陳志明', 'fleeing', true],
      ['黑衣信徒 甲', 'pursuer', false],
      ['黑衣信徒 乙', 'pursuer', false],
      ['巷子裡的東西', 'pursuer', false],
    ]);
    expect(exampleLibrary().map((c) => c.name)).toEqual(['林雅婷', '陳志明', '計程車']);
    expect(canLaunch(d)).toBe(false);
    for (const m of d.members) markSpeed(d, m.id, 'success');
    expect(canLaunch(d)).toBe(true);
    expect(sanitizeData(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });

  it('壞掉的存檔整理掉：不是物件、參與者或地點不是清單、清單裡一個都讀不出來時 null；欄位型別不對用預設值', () => {
    expect(sanitizeData(null)).toBeNull();
    expect(sanitizeData({ members: 5 })).toBeNull();
    expect(sanitizeData({ members: [], spots: 'x' })).toBeNull();
    expect(sanitizeData({ members: [5, 'x'], spots: [null] })).toBeNull();
    expect(sanitizeData({ members: [], spots: [] })).not.toBeNull();
    const d = sanitizeData({
      members: [{ name: 'A', dex: 'x', mov: 300, side: 'nope' }],
      spots: [],
      log: [{ text: 1 }, { text: 'ok' }],
    });
    expect(d?.members[0]).toMatchObject({ name: 'A', dex: 50, mov: 99, side: 'pursuer' });
    expect(d?.spots).toEqual([]);
    expect(d?.log.map((l) => l.text)).toEqual(['ok']);
    expect(d?.mode).toBe('standard');
  });

  it('日誌的文字：標題一行，之後每行「第 N 輪｜…」', () => {
    const d = blankChase();
    d.title = '測試';
    d.log = [
      { id: 'a', round: 0, text: 'A（追的一方）加入' },
      { id: 'b', round: 2, text: 'A 移動 → 地點 3' },
    ];
    expect(logText(d)).toBe('【測試】標準規則\n準備｜A（追的一方）加入\n第 2 輪｜A 移動 → 地點 3');
  });
});

describe('擲骰的分布（規格 3.2）', () => {
  /** 固定種子的亂數（mulberry32） */
  function seeded(seed: number) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  it('百分骰：1～100 每個值都會出現，平均約 50.5；獎勵骰拉低、懲罰骰拉高', () => {
    const rng = seeded(7);
    const N = 40000;
    const seen = new Set<number>();
    let sum = 0;
    for (let i = 0; i < N; i += 1) {
      const v = percentile(0, rng).value;
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(100);
      seen.add(v);
      sum += v;
    }
    expect(seen.size).toBe(100);
    expect(Math.abs(sum / N - 50.5)).toBeLessThan(0.6);
    const avg = (bonus: number) => {
      let s = 0;
      for (let i = 0; i < 20000; i += 1) s += percentile(bonus, rng).value;
      return s / 20000;
    };
    /* 一顆獎勵骰的期望約 33.8（兩顆約 25.8）；懲罰骰對稱 */
    expect(Math.abs(avg(1) - 33.8)).toBeLessThan(1);
    expect(Math.abs(avg(2) - 25.8)).toBeLessThan(1);
    expect(Math.abs(avg(-1) - 67.2)).toBeLessThan(1);
  });

  it('1D3 每個面約三分之一；NdM 的總和在範圍裡', () => {
    const rng = seeded(11);
    const d = blankChase();
    const count = [0, 0, 0];
    for (let i = 0; i < 9000; i += 1) count[rollSum(d, 1, 3, '', rng) - 1] += 1;
    for (const c of count) expect(Math.abs(c / 9000 - 1 / 3)).toBeLessThan(0.02);
    for (let i = 0; i < 200; i += 1) {
      const v = rollSum(d, 4, 10, '', rng);
      expect(v).toBeGreaterThanOrEqual(4);
      expect(v).toBeLessThanOrEqual(40);
    }
    expect(d.log.length).toBeLessThanOrEqual(LIMITS.log);
  });

  it('指令的目標值四捨五入、不小於 0', () => {
    expect(ccCommand(-3, 0, '', 'regular')).toBe('CC<=0');
    expect(ccCommand(54.6, 3, 'x', 'extreme')).toBe('CC(2)<=55 x（極限）');
  });
});
