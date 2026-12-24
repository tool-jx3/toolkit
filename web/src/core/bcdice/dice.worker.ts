/** 擲骰的 Worker：核心約 1 MB、336 個系統檔用到才下載；連擲一萬次也不會卡住畫面 */
import { exposeApi } from '@/core/worker';
import { createEngine } from './engine';

const systems = import.meta.glob<string>(
  [
    '../../../node_modules/bcdice/lib/bcdice/game_system/[A-Z]*.js',
    '!../../../node_modules/bcdice/lib/bcdice/game_system/*.test.js',
  ],
  { query: '?url&no-inline', import: 'default', eager: true },
);
const texts = import.meta.glob<string>('../../../node_modules/bcdice/lib/bcdice/i18n/*.json', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
});
const urls = (files: Record<string, string>) =>
  new Map(Object.entries(files).map(([k, url]) => [k.slice(k.lastIndexOf('/') + 1), url]));
const systemUrl = urls(systems);
const textUrl = urls(texts);
async function read(map: Map<string, string>, name: string): Promise<Response> {
  const url = map.get(name);
  if (!url) throw new Error(`沒有 ${name}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`下載不到 ${name}（${res.status}）`);
  return res;
}
const engine = createEngine({
  system: async (name) => (await read(systemUrl, `${name}.js`)).text(),
  text: async (base, locale) => (await read(textUrl, `${base}.${locale}.json`)).json(),
});
export type DiceWorkerApi = typeof engine;
exposeApi(engine);
