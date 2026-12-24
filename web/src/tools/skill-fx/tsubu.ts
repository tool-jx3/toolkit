/** 讀 TsubuNova 的專案檔（.tsubunova.json）：變成這裡的圖層、鏡頭高度、聲音與招式的分段 */

import { MAX_LAYERS, normalizeLayer, normalizeLook, type Spell } from '@/core/spellfx';
import { asArray, asNumber, asOneOf, asRecord, asText } from '@/core/storage';
import { ACT_IDS, type Marks, normalizeSound, type Sound } from './rules';

export interface Imported {
  name: string;
  loop: boolean;
  spell: Spell;
  /** 和圖層一一對應 */
  sounds: Sound[];
  marks: Marks | null;
  /** 這裡做不到、沒有帶過來的東西 */
  lost: ('texture' | 'mesh' | 'collider' | 'sample')[];
}
const ROLES = { launch: 'origin', charge: 'origin', flight: 'flight', trail: 'trail' } as const;

function readMarks(p: Record<string, unknown>, duration: number): Marks | null {
  const cues = asArray(p.markers).map((m) => {
    const d = asRecord(m);
    const cue = asRecord(d.cue);
    return { id: cue.id, from: asNumber(d.time, 0, 0, 30), to: asNumber(cue.end, 0, 0, 30) };
  });
  const routes = asRecord(asRecord(p.skill).routes);
  const spans = ACT_IDS.map((id) => cues.find((c) => c.id === (routes[id] ?? id)));
  if (!p.skill || spans.some((s) => !s || s.to <= s.from)) return null;
  return ACT_IDS.map((_, i) => [spans[i]!.from, Math.min(duration, spans[i]!.to)]) as Marks;
}
/** 內建的光紋用名字記，nameOf 找不到的才存整段算式 */
export function fromTsubu(
  raw: unknown,
  nameOf: (code: string) => string | undefined,
): Imported | null {
  const p = asRecord(raw);
  const rows = asArray(p.layers).slice(0, MAX_LAYERS).map(asRecord);
  if (!rows.length || !rows.every((l) => typeof l.motion === 'string')) return null;
  const lost = new Set<Imported['lost'][number]>();
  const layers = rows.map((l, i) => {
    const code = asText(l.shader, '', 3072).trim();
    const known = code ? nameOf(code) : undefined;
    if (l.texture) lost.add('texture');
    if (l.mesh) lost.add('mesh');
    if (asRecord(l.physics).collider) lost.add('collider');
    if (l.motion === 'volume' && code) lost.add('mesh');
    const role = asOneOf(l.castRole, Object.keys(ROLES), '') as keyof typeof ROLES | '';
    return normalizeLayer(
      {
        ...l,
        on: l.enabled,
        pattern: code ? (known ?? 'own') : '',
        code: known ? '' : code,
        after: typeof l.trigger === 'number' && l.trigger >= 0 ? l.trigger + 1 : 0,
        forces: l.physics,
        role: role && ROLES[role],
      },
      i + 1,
    );
  });
  const duration = asNumber(p.duration, 4, 0.5, 30);
  const look = asRecord(p.look);
  return {
    name: asText(p.name, '', 48),
    loop: p.loop === true,
    spell: {
      seed: Math.round(asNumber(p.seed, 1, 0, 999999)),
      duration,
      focus: asNumber(p.focus, 75, -500, 500),
      span: asNumber(p.span, 300, 20, 2000),
      look: normalizeLook({ ...look, hold: look.highlightColor }),
      layers,
    },
    sounds: rows.map((l) => {
      const s = asRecord(l.sfx);
      if (s.voice === 'sample') lost.add('sample');
      return normalizeSound(s.voice === 'sample' ? { ...s, voice: 'auto' } : s);
    }),
    marks: readMarks(p, duration),
    lost: [...lost],
  };
}
