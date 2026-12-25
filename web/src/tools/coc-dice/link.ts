/** 三個部分共通的：技能值、獎勵骰與懲罰骰、算式。擲過的檢定切到「機率」就能看成功率（`linkParts`） */
import { linkParts } from '@/core/parts';

export interface Roll {
  skill: number;
  /** 正的是獎勵骰、負的是懲罰骰 */
  bonus: number;
  /** 只有骰子與加減（1D6+1D4+2）：三個部分都看得懂的寫法 */
  expr: string;
}

const PLAIN = /^\d*d\d+(?:[+-](?:\d*d\d+|\d+))*$/i;
/** 三個部分都看得懂的算式；其他的（取高、判定）不帶 */
export function plainExpr(raw: string): string | undefined {
  const s = raw.normalize('NFKC').replace(/\s+/g, '').replaceAll('−', '-');
  return PLAIN.test(s) ? s.toUpperCase() : undefined;
}
/** BCDice 的 CoC 7 版檢定：`CC<=50`、`CC1<=50`（獎勵骰）、`CC-1<=50`（懲罰骰）、`CC(+1)<=50` */
export function readCheck(command: string): Pick<Roll, 'skill' | 'bonus'> | null {
  const m = /^s?cc\(?([+-]?[012])?\)?<=(\d{1,3})$/i.exec(command.normalize('NFKC').trim());
  return m ? { skill: Number(m[2]), bonus: Number(m[1] ?? 0) } : null;
}
export const checkCommand = (skill: number, bonus: number): string => `CC${bonus || ''}<=${skill}`;
const COC7 = /^Cthulhu7th/;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v)));

export const LINKS = linkParts<Roll>({
  'coc-dice': async () => {
    const { useSettings } = await import('./store');
    return {
      read: () => {
        const d = useSettings.getState().data;
        const skill = Number.parseInt(d.skill, 10);
        return {
          skill: skill > 0 ? skill : undefined,
          bonus: d.bonus,
          expr: plainExpr(d.expr),
        };
      },
      write: (c) =>
        useSettings.getState().update((d) => {
          if (c.skill !== undefined) d.skill = String(clamp(c.skill, 0, 999));
          if (c.bonus !== undefined) d.bonus = clamp(c.bonus, -2, 2);
          if (c.expr) d.expr = c.expr;
        }),
    };
  },
  'any-dice': async () => {
    const { tool } = await import('./any-dice/model');
    return {
      read: () => {
        const { command } = tool.now();
        return { ...readCheck(command), expr: plainExpr(command) };
      },
      write: (c) => {
        const { system, command } = tool.now();
        const old = readCheck(command);
        const skill = c.skill ?? old?.skill;
        const check =
          COC7.test(system) && skill !== undefined
            ? checkCommand(skill, c.bonus ?? old?.bonus ?? 0)
            : undefined;
        /* 指令只有一欄：算式和檢定都改過時帶檢定 */
        const next = (c.skill !== undefined || c.bonus !== undefined ? check : undefined) ?? c.expr;
        if (next)
          tool.edit((d) => {
            d.command = next;
          });
      },
    };
  },
  'dice-odds': async () => {
    const { tool } = await import('./dice-odds/model');
    return {
      read: () => {
        const d = tool.now();
        return { skill: d.skill, bonus: d.bonus, expr: plainExpr(d.rows[0]?.expr ?? '') };
      },
      write: (c) =>
        tool.edit((d) => {
          if (c.skill !== undefined) d.skill = clamp(c.skill, 1, 150);
          if (c.bonus !== undefined) d.bonus = clamp(c.bonus, -2, 2);
          const first = d.rows[0];
          if (c.expr && first) {
            first.expr = c.expr;
            first.name = '';
          }
        }),
    };
  },
});
