/** 示範人物：名字對得到內建的人；NPC 速寫的長相照年代、年紀、職業 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PEOPLE, personNamed, personPicture } from '@/core/figure/people';
import { pictureSvg } from '@/core/vector';
import { npcPerson } from '@/tools/npc-names/npc-sketch/face';
import { ERAS, GENDERS, rollNpc } from '@/tools/npc-names/npc-sketch/model';
import { JOBS } from '@/tools/npc-names/npc-sketch/tables';

const TOOLS = [
  'message-box',
  'char-cutin',
  'height-board',
  'icon-maker',
  'id-ticket',
  'paper-mini',
];

describe('示範人物', () => {
  it('每個人三種構圖都畫得出來', () => {
    expect(new Set(PEOPLE).size).toBe(PEOPLE.length);
    for (const name of PEOPLE)
      for (const view of ['full', 'half', 'bust'] as const)
        expect(pictureSvg(personPicture(personNamed(name), view)), name).not.toMatch(
          /NaN|undefined/,
        );
  });
  it('工具裡寫的名字都有這個人（寫錯會變成第一個人）', () => {
    for (const tool of TOOLS) {
      const dir = join('src/tools', tool);
      const code = readdirSync(dir)
        .filter((f) => /\.tsx?$/.test(f))
        .map((f) => readFileSync(join(dir, f), 'utf8'))
        .join('\n');
      const names = [...code.matchAll(/\bperson: '([^']+)'/g)].map((m) => m[1]!);
      if (tool === 'paper-mini') names.push('巷口的偵探', '夜間的司祭', '紅龍的後裔');
      expect(names.length, tool).toBeGreaterThan(0);
      for (const n of names) {
        expect(PEOPLE, tool).toContain(n);
        expect(code).toContain(n);
      }
    }
  });
});

describe('NPC 速寫的長相', () => {
  const all = ERAS.flatMap((era) =>
    GENDERS.flatMap((g) => Array.from({ length: 12 }, (_, i) => rollNpc(era, g, `t${i}`))),
  );
  it('同一個人每次一樣，座標都是數字', () => {
    for (const n of all) {
      expect(npcPerson(n)).toEqual(npcPerson(n));
      expect(pictureSvg(personPicture(npcPerson(n), 'bust'))).not.toMatch(/NaN|undefined/);
    }
  });
  it('六十歲以上頭髮白了，十幾歲是少年少女的體型', () => {
    const n = { ...all[0]!, look: '', job: '' };
    expect(npcPerson({ ...n, age: '男，七十多歲' }).colors.hair).toBe('#d6d7dc');
    expect(npcPerson({ ...n, age: '男，十幾歲' }).wear.body).toBe('teen');
    expect(npcPerson({ ...n, age: '看不出年紀' }).wear.body).not.toBe('teen');
  });
  it('長相那一欄寫的看得出來；每一種職業都穿得上衣服', () => {
    const n = { ...all[0]!, age: '女，三十出頭' };
    expect(npcPerson({ ...n, look: '雀斑多到數不清' }).look.marks).toContain('freckles');
    expect(npcPerson({ ...n, look: '脖子上圍著不合季節的圍巾' }).look.neck).toBe('scarf');
    expect(npcPerson({ ...n, look: '臉很年輕，頭髮全白了' }).colors.hair).toBe('#d6d7dc');
    expect(npcPerson({ ...n, job: '還在等分發的菜鳥警員' }).look.hat).toBe('police');
    for (const era of ERAS)
      for (const job of JOBS[era]) expect(() => npcPerson({ ...n, era, job })).not.toThrow();
  });
});
