/** 內建的頭髮有哪些：髮型的設定照立體捏角色的寫法，網格在 sampleMesh.ts 現做。 */
import type { HairStyle } from '@/tools/avatar-studio/strands';
import type { Kind } from './solve/groom';

export interface Sample {
  id: string;
  name: string;
  kind: Kind;
  hair: Partial<HairStyle>;
  /** 頭髮（鬍子）的顏色：根、尾 */
  color: [root: string, tip: string];
  man?: boolean;
}
const sample = (
  id: string,
  name: string,
  hair: Partial<HairStyle>,
  color: Sample['color'],
  more: Partial<Sample> = {},
): Sample => ({ id, name, kind: 'hair', hair, color, ...more });
const beard = (id: string, name: string, kind: HairStyle['beard'], color: string): Sample =>
  sample(id, name, { beard: kind }, [color, color], { kind: 'beard', man: true });

export const SAMPLES: readonly Sample[] = [
  sample(
    'wave',
    '大波浪長髮',
    { front: 'curtain', side: 'wavy', back: 'long', wave: 60, volume: 112 },
    ['#5a3b2e', '#b98a5e'],
  ),
  sample('hime', '公主切', { front: 'full', side: 'hime', back: 'hime' }, ['#2a2530', '#3a3444']),
  sample('layer', '層次長髮', { front: 'side', side: 'long', back: 'layer', messy: 40 }, [
    '#7a5136',
    '#c89a66',
  ]),
  sample('bob', '鮑伯頭', { front: 'soft', side: 'short', back: 'bob' }, ['#8f4a34', '#c9764e']),
  sample('curly', '捲髮', { front: 'airy', side: 'wavy', back: 'curly', wave: 80, volume: 118 }, [
    '#6b3a24',
    '#b5663a',
  ]),
  sample(
    'pony',
    '高馬尾',
    { front: 'swept', side: 'thin', back: 'none', tail: 'highpony', wave: 25 },
    ['#c8a468', '#efdcae'],
  ),
  sample('twin', '雙馬尾', { front: 'soft', side: 'thin', back: 'none', tail: 'twin', wave: 30 }, [
    '#d98aa6',
    '#f7d3de',
  ]),
  sample('braid', '麻花辮', { front: 'curtain', side: 'thin', back: 'none', tail: 'braid' }, [
    '#4a3026',
    '#8a6044',
  ]),
  sample(
    'halfup',
    '公主頭',
    { front: 'airy', side: 'long', back: 'long', tail: 'halfup', wave: 35 },
    ['#9aa7c4', '#e3e9f6'],
  ),
  sample(
    'wolf',
    '狼尾',
    { front: 'long', side: 'thin', back: 'wolf', messy: 55 },
    ['#33405e', '#7f95bd'],
    { man: true },
  ),
  sample(
    'short',
    '清爽短髮',
    { front: 'side', side: 'none', back: 'short', messy: 40 },
    ['#3a2a22', '#5b4334'],
    { man: true },
  ),
  beard('full', '落腮鬍', 'full', '#5a3a28'),
  beard('wizard', '巫師長鬍', 'wizard', '#d9d6d0'),
  beard('walrus', '海象鬍', 'walrus', '#8a5a36'),
];
export const sampleOf = (id: string): Sample => SAMPLES.find((s) => s.id === id) ?? SAMPLES[0]!;
