/**
 * 台本：一行一句，看得懂就能改。
 *   名字：台詞／名字（表情）：台詞／名字「台詞」　　沒有名字的行＝旁白
 *   @背景 圖書館　@登場 名字 左　@退場 名字（或 全部）　@音樂 名稱　@效果 震動　@章節 第一章　@等待 2
 * 台詞裡的換行寫成 ⏎（或 \n）。開頭是 // 的行不會出現。
 */
export const SIDES = ['auto', 'left', 'center', 'right'] as const;
export type Side = (typeof SIDES)[number];
export const FX = ['shake', 'flash', 'black', 'white', 'blur', 'blood'] as const;
export type FxId = (typeof FX)[number];
export const FX_WORD: Record<FxId, readonly string[]> = {
  shake: ['震動', '搖晃'],
  flash: ['閃光', '閃一下'],
  black: ['黑幕', '變黑'],
  white: ['白幕', '變白'],
  blur: ['模糊', '暈眩'],
  blood: ['變紅', '受傷'],
};
const SIDE_WORD: Record<string, Side> = {
  左: 'left',
  中: 'center',
  中間: 'center',
  右: 'right',
  左邊: 'left',
  右邊: 'right',
};

export interface CastName {
  name: string;
  /** 旁白：這個人說的話當成旁白 */
  narrator: boolean;
  /** 不上台（只有名字與台詞） */
  hidden: boolean;
  side: Side;
  poses: readonly { name: string }[];
}
export interface OnStage {
  /** 第幾個角色 */
  who: number;
  pose: number;
  side: Side;
}
export interface Step {
  /** 台本的第幾行（0 起） */
  line: number;
  kind: 'say' | 'tell' | 'chapter' | 'wait';
  who: number;
  name: string;
  text: string;
  stage: OnStage[];
  back: string;
  music: string;
  fx: FxId | '';
  /** 等幾秒 */
  wait: number;
}
export interface Problem {
  line: number;
  text: string;
}
export interface Compiled {
  steps: Step[];
  problems: Problem[];
}
export interface CompileOptions {
  /** 同時最多幾個人在台上 */
  crowd: number;
  /** 一頁最多幾個字，太長的分成好幾頁；0 是不分 */
  page: number;
}
const COMMANDS = ['背景', '登場', '退場', '音樂', '效果', '章節', '等待', '表情'] as const;

/** 太長的台詞在句尾切開 */
export function paginate(text: string, max: number): string[] {
  if (!max || Array.from(text).length <= max) return [text];
  const parts = text.match(/[^。！？!?…\n]*[。！？!?…\n]+[」』）”"]*|[^。！？!?…\n]+$/g) ?? [text];
  const out: string[] = [];
  let now = '';
  const push = (s: string) => {
    if (s.trim()) out.push(s.replace(/^\n+|\n+$/g, ''));
  };
  for (const p of parts) {
    if (now && Array.from(now + p).length > max) {
      push(now);
      now = '';
    }
    now += p;
    while (Array.from(now).length > max * 1.6) {
      const c = Array.from(now);
      push(c.slice(0, max).join(''));
      now = c.slice(max).join('');
    }
  }
  push(now);
  return out.length ? out : [text];
}
const breaks = (t: string): string => t.replace(/⏎|\\n/g, '\n').trim();

/** 名字（表情）：台詞；名字沒有列在角色裡、又長得像句子時當成旁白 */
export function readSay(
  line: string,
  cast: readonly CastName[],
): { name: string; pose: string; text: string } | null {
  const m =
    /^(.{1,24}?)(?:（([^（）]{1,20})）|\(([^()]{1,20})\))?\s*(?:[：:]\s*(.*)|「(.*)」)$/s.exec(
      line,
    );
  if (!m) return null;
  const name = m[1]!.trim();
  const known = cast.some((c) => c.name === name);
  if (!known && /[，。！？、,.!?「」『』]/.test(name)) return null;
  if (!name) return null;
  return {
    name,
    pose: (m[2] ?? m[3] ?? '').trim(),
    text: m[4] ?? (m[5] !== undefined ? `「${m[5]}」` : ''),
  };
}
export function compile(script: string, cast: readonly CastName[], o: CompileOptions): Compiled {
  const steps: Step[] = [];
  const problems: Problem[] = [];
  const index = new Map(cast.map((c, i) => [c.name, i]));
  let stage: (OnStage & { last: number })[] = [];
  let back = '';
  let music = '';
  let fx: FxId | '' = '';
  const poses = new Map<number, number>();
  const push = (s: Pick<Step, 'line' | 'kind' | 'text'> & Partial<Step>) => {
    steps.push({
      who: -1,
      name: '',
      back,
      music,
      fx,
      wait: 0,
      stage: stage.map(({ who, pose, side }) => ({ who, pose, side })),
      ...s,
    });
    fx = '';
  };
  const enter = (who: number, side?: Side) => {
    const on = stage.find((s) => s.who === who);
    if (on) {
      on.last = steps.length;
      if (side) on.side = side;
      on.pose = poses.get(who) ?? on.pose;
      return;
    }
    if (stage.length >= o.crowd) {
      const old = stage.reduce((a, b) => (b.last < a.last ? b : a));
      stage = stage.filter((s) => s !== old);
    }
    stage.push({
      who,
      pose: poses.get(who) ?? 0,
      side: side ?? cast[who]!.side,
      last: steps.length,
    });
  };
  const setPose = (who: number, name: string, line: number) => {
    if (!name) return;
    const i = cast[who]!.poses.findIndex((p) => p.name === name);
    if (i < 0) problems.push({ line, text: `「${cast[who]!.name}」沒有叫「${name}」的表情。` });
    else poses.set(who, i);
  };
  script.split('\n').forEach((raw, line) => {
    const t = raw.trim();
    if (!t || t.startsWith('//')) return;
    if (t.startsWith('@') || t.startsWith('＠')) {
      const [cmd = '', ...rest] = t
        .slice(1)
        .trim()
        .split(/[\s　]+/);
      const arg = rest.join(' ');
      if (!(COMMANDS as readonly string[]).includes(cmd)) {
        problems.push({ line, text: `看不懂的指令「${cmd}」。` });
        return;
      }
      const side = SIDE_WORD[rest[rest.length - 1] ?? ''];
      const name = (side ? rest.slice(0, -1) : rest).join(' ');
      if (cmd === '背景') back = arg === '沒有' ? '' : arg;
      else if (cmd === '音樂') music = arg === '停止' || arg === '沒有' ? '' : arg;
      else if (cmd === '章節') push({ line, kind: 'chapter', text: arg });
      else if (cmd === '等待')
        push({
          line,
          kind: 'wait',
          text: '',
          wait: Math.min(20, Math.max(0.2, Number.parseFloat(arg) || 1)),
        });
      else if (cmd === '效果') {
        const f = FX.find((x) => FX_WORD[x].includes(arg));
        if (f) fx = f;
        else problems.push({ line, text: `沒有「${arg}」這個效果。` });
      } else if (cmd === '退場' && /^(全部|所有人|全員)$/.test(arg)) stage = [];
      else {
        const m = /^(.*?)(?:（(.*?)）)?$/.exec(name);
        const who = index.get(cmd === '表情' ? (rest[0] ?? '') : (m?.[1] ?? ''));
        if (who === undefined) {
          problems.push({
            line,
            text: `角色裡沒有「${cmd === '表情' ? (rest[0] ?? '') : name}」。`,
          });
          return;
        }
        if (cmd === '退場') stage = stage.filter((s) => s.who !== who);
        else if (cmd === '登場') {
          setPose(who, m?.[2] ?? '', line);
          enter(who, side);
        } else {
          setPose(who, rest.slice(1).join(' '), line);
          const on = stage.find((s) => s.who === who);
          if (on) on.pose = poses.get(who) ?? 0;
        }
      }
      return;
    }
    const say = readSay(t, cast);
    if (!say) {
      for (const text of paginate(breaks(t), o.page)) push({ line, kind: 'tell', text });
      return;
    }
    const who = index.get(say.name) ?? -1;
    const c = cast[who];
    const pages = paginate(breaks(say.text), o.page);
    if (c?.narrator) {
      for (const text of pages) push({ line, kind: 'tell', text });
      return;
    }
    if (c) {
      setPose(who, say.pose, line);
      if (!c.hidden) enter(who);
    }
    for (const text of pages) push({ line, kind: 'say', who, name: say.name, text });
  });
  return { steps, problems };
}

/* ---------- 日誌 → 台本 ---------- */
export interface LogLine {
  channel: string;
  speaker: string;
  system: boolean;
  text: string;
  roll: string;
  color: string | null;
  avatar: string | null;
}
export interface ImportOptions {
  channels: ReadonlySet<string>;
  dice: boolean;
  system: boolean;
  /** 同一個人連續的發言接成一句 */
  merge: boolean;
}
export interface CastDraft {
  name: string;
  color: string;
  narrator: boolean;
  count: number;
  /** 出現過的頭像（照次數，最多 12 張） */
  avatars: string[];
}
export interface ImportResult {
  script: string;
  cast: CastDraft[];
  lines: number;
}
const NARRATORS = new Set([
  'GM',
  'KP',
  'SKP',
  'DL',
  'DM',
  'ＧＭ',
  'ＫＰ',
  '旁白',
  'ナレーション',
  '나레이션',
]);
/** 擲骰：指令行或「… ＞ 成功」 */
export const isDice = (t: string): boolean =>
  /^\s*(?:x\d+\s+|rep\d+\s+)?(?:s?CCB?|\d*d\d+|RESB?|CBRB?|choice)[\s\S]*(?:＞|→|<=|\d)/i.test(t) &&
  /＞|→/.test(t);
/** 名字裡不能有「：」「（）」，會和台本的格式混在一起 */
export const safeName = (n: string): string =>
  n
    .replace(/[：:（）()「」\s]+/g, ' ')
    .trim()
    .slice(0, 24) || '？？？';
export const POSE_LIMIT = 12;
export function fromLog(messages: readonly LogLine[], o: ImportOptions): ImportResult {
  const used = messages.filter((m) => o.channels.has(m.channel) && (o.system || !m.system));
  const cast = new Map<string, CastDraft & { seen: Map<string, number> }>();
  for (const m of used) {
    if (m.system) continue;
    const name = safeName(m.speaker);
    let c = cast.get(name);
    if (!c) {
      c = {
        name,
        color: m.color ?? '',
        narrator: NARRATORS.has(name),
        count: 0,
        avatars: [],
        seen: new Map(),
      };
      cast.set(name, c);
    }
    c.count++;
    if (!c.color && m.color) c.color = m.color;
    if (m.avatar) c.seen.set(m.avatar, (c.seen.get(m.avatar) ?? 0) + 1);
  }
  for (const c of cast.values())
    c.avatars = [...c.seen]
      .sort((a, b) => b[1] - a[1])
      .slice(0, POSE_LIMIT)
      .map(([a]) => a);
  const out: string[] = [];
  const current = new Map<string, number>();
  let last = '';
  for (const m of used) {
    const dice = !!m.roll || isDice(m.text);
    if (dice && !o.dice) continue;
    const body = (o.dice && m.roll ? `${m.text}\n${m.roll}` : m.text)
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .join('⏎');
    if (!body) continue;
    if (m.system) {
      out.push(/^[@＠/]/.test(body) ? ` ${body}` : body.replace(/^(.{1,24}?)[：:]/, '$1 '));
      last = '';
      continue;
    }
    const name = safeName(m.speaker);
    const c = cast.get(name)!;
    const pose = m.avatar ? c.avatars.indexOf(m.avatar) : -1;
    const changed = pose >= 0 && (current.get(name) ?? 0) !== pose;
    if (changed) current.set(name, pose);
    if (o.merge && last === name && !changed) out[out.length - 1] += `⏎${body}`;
    else out.push(`${name}${changed ? `（${poseName(pose)}）` : ''}：${body}`);
    last = name;
  }
  return {
    script: out.join('\n'),
    lines: out.length,
    cast: [...cast.values()].sort((a, b) => b.count - a.count).map(({ seen: _s, ...c }) => c),
  };
}
export const poseName = (i: number): string => (i ? `表情 ${i + 1}` : '平常');
