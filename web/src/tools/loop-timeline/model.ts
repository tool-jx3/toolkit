import { withPolish } from '@/core/polish';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';

export const TOOL_ID = 'loop-timeline';
export const STYLES = ['night', 'paper', 'clean'] as const;
export type Style = (typeof STYLES)[number];
export const RESULTS = ['reset', 'dead', 'bad', 'good', 'now'] as const;
export type Result = (typeof RESULTS)[number];
export const MAX_STAGES = 10;
export const MAX_LOOPS = 12;
export const MAX_EVENTS = 12;
export interface LoopEvent {
  /** 第幾個階段（從 0） */
  at: number;
  text: string;
  /** 玩家版看不到 */
  secret: boolean;
}
export interface Loop {
  name: string;
  from: number;
  to: number;
  /** 從哪個階段開始和上一輪不一樣；-1 是不標 */
  fork: number;
  result: Result;
  ending: string;
  /** 誰還記得 */
  keeps: string;
  events: LoopEvent[];
}
export interface LoopDoc {
  title: string;
  /** 一行一個階段 */
  stages: string;
  loops: Loop[];
  pick: number;
  style: Style;
  main: string;
  sub: string;
  /** 給玩家的版本：秘密的事件寫成？？？ */
  player: boolean;
}
export const STYLE_COLORS: Record<Style, readonly [string, string]> = {
  night: ['#ff8fb8', '#8f7bff'],
  paper: ['#b8324a', '#3f5f8a'],
  clean: ['#e2527f', '#6b4fd0'],
};
const ev = (at: number, text: string, secret = false): LoopEvent => ({ at, text, secret });
export const initialDoc = (): LoopDoc => ({
  title: '第四次的暴風之夜',
  stages: '轉學那天\n第一次變身\n同伴加入\n契約的真相\n暴風之夜\n天亮',
  loops: [
    {
      name: '',
      from: 0,
      to: 4,
      fork: -1,
      result: 'dead',
      ending: '史黛拉一個人留下來斷後',
      keeps: '沒有人',
      events: [ev(1, '史黛拉救了轉學生'), ev(2, '三個人組成小隊'), ev(4, '沒有人知道該逃去哪裡')],
    },
    {
      name: '',
      from: 0,
      to: 3,
      fork: 2,
      result: 'bad',
      ending: '知道真相的薇拉攻擊了大家',
      keeps: '轉學生',
      events: [ev(0, '轉學生許下願望', true), ev(2, '薇拉提早加入'), ev(3, '吉祥物說溜了嘴')],
    },
    {
      name: '',
      from: 0,
      to: 4,
      fork: 1,
      result: 'reset',
      ending: '轉學生自己按下懷錶',
      keeps: '轉學生',
      events: [
        ev(1, '不讓史黛拉簽契約'),
        ev(3, '轉學生一個人知道', true),
        ev(4, '打贏了，但是城市沒了'),
      ],
    },
    {
      name: '',
      from: 0,
      to: 3,
      fork: 0,
      result: 'now',
      ending: '這一次，要把真相說出來',
      keeps: '轉學生、史黛拉（夢裡）',
      events: [ev(0, '史黛拉：「我們見過嗎？」'), ev(3, '四個人都在場')],
    },
  ],
  pick: 0,
  style: 'night',
  main: STYLE_COLORS.night[0],
  sub: STYLE_COLORS.night[1],
  player: false,
});
/** 階段的名字：空行不算，最多 10 個；沒有就給一個 */
export const stagesOf = (d: Pick<LoopDoc, 'stages'>): string[] => {
  const list = d.stages
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_STAGES);
  return list.length > 1 ? list : [list[0] ?? '開始', '結束'];
};
/** 階段變少之後，超出去的往回收 */
export function fitted(l: Loop, count: number): Loop {
  const last = count - 1;
  const from = Math.min(l.from, last);
  const to = Math.max(from, Math.min(l.to, last));
  return {
    ...l,
    from,
    to,
    fork: l.fork >= from && l.fork <= to ? l.fork : -1,
    events: l.events
      .map((e) => ({ ...e, at: Math.min(to, Math.max(from, e.at)) }))
      .sort((a, b) => a.at - b.at),
  };
}
export const newLoop = (stages: number): Loop => ({
  name: '',
  from: 0,
  to: stages - 1,
  fork: -1,
  result: 'now',
  ending: '',
  keeps: '',
  events: [],
});
/** 照上一輪再來一次：事件照抄，走到哪裡與結局清掉 */
export const repeatLoop = (l: Loop): Loop => ({
  ...l,
  events: l.events.map((e) => ({ ...e })),
  name: '',
  result: 'now',
  ending: '',
  fork: -1,
});
export function normalize(raw: unknown): LoopDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const loops = Array.isArray(d.loops)
    ? asArray(d.loops)
        .slice(0, MAX_LOOPS)
        .map((v): Loop => {
          const l = asRecord(v);
          return {
            name: asText(l.name, '', 12),
            from: asInt(l.from, 0, 0, MAX_STAGES - 1),
            to: asInt(l.to, 0, 0, MAX_STAGES - 1),
            fork: asInt(l.fork, -1, -1, MAX_STAGES - 1),
            result: asOneOf(l.result, RESULTS, 'reset'),
            ending: asText(l.ending, '', 60),
            keeps: asText(l.keeps, '', 40),
            events: asArray(l.events)
              .slice(0, MAX_EVENTS)
              .map((x) => {
                const e = asRecord(x);
                return {
                  at: asInt(e.at, 0, 0, MAX_STAGES - 1),
                  text: asText(e.text, '', 60),
                  secret: asBool(e.secret, false),
                };
              }),
          };
        })
    : f.loops;
  return {
    title: asText(d.title, f.title, 24),
    stages: asText(d.stages, f.stages, 200),
    loops: loops.length ? loops : [newLoop(stagesOf(f).length)],
    pick: asInt(d.pick, 0, 0, Math.max(0, loops.length - 1)),
    style: asOneOf(d.style, STYLES, f.style),
    main: asHex(d.main, f.main),
    sub: asHex(d.sub, f.sub),
    player: asBool(d.player, f.player),
  };
}
export const tool = createDocTool(
  withPolish<LoopDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
