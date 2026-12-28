/**
 * 從特效庫的目錄（00gamedevs-vfx 的 catalog.json）整理出「遊戲大招特效」要用的資料：
 * 名稱、說明、分類、可以調的數值與範圍、載入的方式。升級特效庫後在 web/ 重跑：
 *   node scripts/game-vfx-catalog.mjs
 * 新的特效要再補 staging.ts（怎麼演、怎麼取景），新的數值要補 params.ts 的名稱（單元測試會檢查），然後重拍縮圖。
 */

import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const source = createRequire(import.meta.url)('00gamedevs-vfx/catalog.json');
/** 給遊戲判定用、看不出差別，或由本站另外處理的（速度、方向、畫質） */
const SKIP = new Set([
  ...['speed', 'quality', 'progressMode', 'forwardAxis', 'holdCharge', 'outputColorSpace'],
  ...['infiniteSustain', 'frustumCulled', 'hitTime', 'hitWindowDuration', 'deployActiveRatio'],
  ...['shatterDamageDelay', 'damageStartDelay', 'damageEndOffset', 'hitInterval', 'pullRadius'],
  ...['hitRadius', 'moveSpeed', 'leanResponse', 'holdSustain', 'sequence', 'originHeight'],
  ...['shatterRangeMult', 'centerY', 'hitCount', 'groundY', 'spriteChains', 'targetCenter', 'seed'],
]);
/** 原作的用字換成這裡的說法 */
const NAMES = {
  'impact-frame': '衝擊格',
  'impact-frame-2': '墨線衝擊格',
  'sacred-relic-descent': '聖遺物治癒降臨',
  'fierce-slash': '強烈三連斬',
  'doomsday-meteor': '末日隕石墜落',
};
const KINDS = { projectile: 'shot', portal: 'field', environment: 'field' };
const effects = source.effects.map(({ id }) => {
  const s = source.specs[id];
  const params = Object.entries(s.parameters)
    .filter(([k, p]) => !SKIP.has(k) && p.type !== 'array')
    .map(([k, p]) => {
      const options = p.enum ?? p.options;
      if (options) return { key: k, type: 'pick', options, value: p.default };
      if (p.type === 'color') return { key: k, type: 'color', value: p.default };
      if (p.type === 'boolean') return { key: k, type: 'switch', value: p.default };
      const whole = p.type === 'integer' || k === 'quantity' || k.endsWith('Count');
      return { key: k, type: whole ? 'whole' : 'number', min: p.min, max: p.max, value: p.default };
    });
  return {
    id,
    name: NAMES[id] ?? s.name.zh.replace(/[！・]/g, ''),
    note: s.description.zh,
    kind: KINDS[s.category] ?? s.category,
    schools: s.schools,
    /** 原作估的負擔：重的預覽畫小一點 */
    load: s.load.level,
    params,
  };
});
const dir = new URL('../src/tools/game-vfx/', import.meta.url);
writeFileSync(
  new URL('effects.json', dir),
  `[\n${effects.map((e) => JSON.stringify(e)).join(',\n')}\n]\n`,
);
writeFileSync(
  new URL('loaders.ts', dir),
  `/** 每一種特效用到才下載。由 scripts/game-vfx-catalog.mjs 產生，不要手改 */
import type { FxModule } from './fx';

const LOADERS = {
${effects.map((e) => `  ${/^\w+$/.test(e.id) ? e.id : `'${e.id}'`}: () => import('00gamedevs-vfx/effects/${e.id}'),`).join('\n')}
};
export type EffectId = keyof typeof LOADERS;
export const EFFECT_IDS = Object.keys(LOADERS) as EffectId[];
/** 特效庫自己的型別比較鬆，這裡照本站用到的部分看 */
export const loadFx = (id: EffectId) => LOADERS[id]() as unknown as Promise<FxModule>;
`,
);
console.log(`${effects.length} 種`);
