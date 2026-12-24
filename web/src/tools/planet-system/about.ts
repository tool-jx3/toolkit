/** 每一顆的資料與文字：資料卡、星系圖卡、設定文字、玩家的網頁都用這一份。 */
import { type BodyDoc, lightOf, ordered, type SystemDoc, systemOf } from './model';
import { AU_RE, type Fact, factsOf, livable, warmth } from './physics';
import type { SkyBody, SkySystem } from './sky';
import { ALL, S, STAR_LABEL, TYPE_LABEL, WORLD_LABEL } from './strings';
import { densityOf } from './worlds';

export interface About {
  id: string;
  name: string;
  /** 一句話：什麼樣的天體、繞著誰 */
  sub: string;
  facts: Fact[];
  note: string;
  secret: boolean;
  type: SkyBody['type'];
  /** 衛星繞著的行星 */
  host: string;
  /** 離恆星的距離住得了人 */
  mild: boolean;
  /** 平均氣溫；沒有是 null */
  heat: number | null;
}
const nameOf = (v: string) => v.trim() || S.noName;

export function aboutAll(d: SystemDoc, forPlayers = false): { sys: SkySystem; list: About[] } {
  const sys = systemOf(d, forPlayers);
  const light = lightOf(d);
  const find = (id: string) => sys.bodies.find((b) => b.id === id);
  const best = [...sys.bodies]
    .filter((b) => b.type === 'star')
    .sort((a, b) => (b.star?.power ?? 0) - (a.star?.power ?? 0))[0];
  const sun =
    best && best.star?.kind !== 'hole' && best.star?.kind !== 'pulsar'
      ? { name: best.name, re: best.re }
      : null;
  const [near, far] = livable(light);
  const list = sys.bodies.map((b): About => {
    if (b.type === 'star') {
      const s = d.stars.find((x) => x.id === b.id);
      return {
        id: b.id,
        name: nameOf(b.name),
        sub: STAR_LABEL[b.star?.kind ?? 'star'],
        facts: factsOf({
          body: b,
          host: null,
          moons: [],
          light,
          sun,
          kindName: STAR_LABEL[b.star?.kind ?? 'star'],
          density: 1,
        }),
        note: s?.note.trim() ?? '',
        secret: false,
        type: 'star',
        host: '',
        mild: false,
        heat: null,
      };
    }
    const doc = d.bodies.find((x) => x.id === b.id) as BodyDoc;
    const host = doc.host ? (find(doc.host) ?? null) : null;
    const label = b.type === 'world' ? WORLD_LABEL[doc.kind] : TYPE_LABEL[b.type];
    const au = (host ?? b).a / AU_RE;
    return {
      id: b.id,
      name: nameOf(b.name),
      sub:
        b.type !== 'world'
          ? label
          : host
            ? `${nameOf(host.name)}的衛星，${label}`
            : `行星，${label}`,
      facts: factsOf({
        body: b,
        host,
        moons: sys.bodies.filter((m) => m.parent === b.id),
        light,
        sun,
        kindName: label,
        density: densityOf(doc.kind),
      }),
      note: doc.note.trim(),
      secret: doc.secret,
      type: b.type,
      host: doc.host,
      mild: b.type === 'world' && au >= near && au <= far,
      heat: b.type === 'world' && b.look ? warmth(light, au, b.look) : null,
    };
  });
  return { sys, list };
}

/** 設定文字（Markdown） */
export function settingText(d: SystemDoc, forPlayers: boolean): string {
  const { list } = aboutAll(d, forPlayers);
  const out: string[] = [`# ${d.title.trim() || S.name}`];
  if (d.intro.trim()) out.push(d.intro.trim());
  for (const a of list) {
    const deep = a.host ? '###' : '##';
    const rows = a.facts.slice(1).map((f) => `- ${f.k}：${f.v}`);
    out.push(
      [
        `${deep} ${a.name}（${a.sub}）${a.secret ? '【只有自己看得到】' : ''}`,
        ...rows,
        ...(a.note ? ['', a.note] : []),
      ].join('\n'),
    );
  }
  return `${out.join('\n\n')}\n`;
}
/** 選單的順序：全景、恆星、行星與衛星 */
export const targets = (d: SystemDoc) => [
  { value: 'all', label: ALL },
  ...d.stars.map((s) => ({ value: s.id, label: nameOf(s.name) })),
  ...ordered(d.bodies).map((b) => ({
    value: b.id,
    label: `${b.host ? '　' : ''}${nameOf(b.name)}${b.secret ? '（秘密）' : ''}`,
  })),
];
