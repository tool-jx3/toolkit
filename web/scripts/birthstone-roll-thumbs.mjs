/**
 * 拍誕生石登場的縮圖（src/tools/birthstone-roll/thumbs/*.webp）。改了寶石、切工、紙、光、登場方式或範本就重拍：
 *   npx vite --port 5199            # 另一個終端機
 *   node scripts/birthstone-roll-thumbs.mjs [sample|stone|cut|entry|paper|light]… [編號]…
 * 沒有顯示卡時全部約 1 分鐘；可以只寫種類或編號，只拍一部分。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? '5199';
const WORKERS = Number(process.env.WORKERS ?? 3);
const only = process.argv.slice(2);
const out = new URL('../src/tools/birthstone-roll/thumbs/', import.meta.url);
mkdirSync(out, { recursive: true });

/** 在頁面裡跑：擺好一份文件、拍下來，回傳 webp */
async function shoot({ kind, id }) {
  const g = window.__roll;
  const { SAMPLES, STONES, CUTS, ENTRIES } = g.lists;
  const solo = (gem, more = {}) =>
    g.docFrom({
      title: '',
      gems: [{ stone: 'garnet', ...gem }],
      paper: 'plain',
      light: 'studio',
      aspect: '1:1',
      zoom: 150,
      spin: 'still',
      ...more,
    });
  const make = {
    sample: () => SAMPLES.find((s) => s.id === id).data(),
    stone: () => solo({ stone: id }, { zoom: 158 }),
    cut: () =>
      solo(
        { stone: CUTS.find((c) => c.id === id).egg ? 'rose-quartz' : 'aquamarine', cut: id },
        { zoom: 150 },
      ),
    entry: () => solo({ stone: 'ruby', entry: id, from: 172, size: 36 }, { zoom: 100, tilt: 30 }),
    paper: () => solo({ size: 1 }, { paper: id }),
    light: () => solo({ stone: 'citrine' }, { light: id, zoom: 118 }),
  }[kind]();
  if (kind === 'stone' && STONES.find((s) => s.id === id).look.star === 'eye')
    make.gems[0].turn = 0;
  g.edit((d) => Object.assign(d, make));
  g.lease.busy = true;
  const [a, b] = make.aspect.split(':').map(Number);
  const long = kind === 'sample' ? 400 : 168;
  const [w, h] = a >= b ? [long, Math.round((long * b) / a)] : [Math.round((long * a) / b), long];
  const studio = g.studio();
  const doc = g.now();
  await document.fonts.ready;
  /* 紙的格線很細，縮小會不見，所以照縮圖的大小畫 */
  await studio.dress(...(kind === 'paper' ? [w, h] : [w * 2, h * 2]));
  const total = doc.enter + 1 + doc.after;
  let shot = g.shotAt(doc, kind === 'sample' ? doc.enter + 1 + doc.after * 0.1 : total - 0.01);
  if (kind === 'paper') shot.gems = [];
  if (kind === 'entry') {
    /* 連續曝光：同一顆在幾個時刻的樣子 */
    const entry = ENTRIES.find((e) => e.id === id);
    const at = [0.12, 0.24, 0.36, 0.5, 0.66, 1].map((k) => k * entry.seconds);
    const gems = at.map((t) => g.shotAt(doc, t).gems[0]);
    shot = {
      ...shot,
      gems:
        id === 'drop'
          ? gems.map((v, i) => ({ ...v, p: [v.p[0] + (i - 3.4) * 0.5, v.p[1] + 0.2, v.p[2]] }))
          : gems,
    };
  }
  try {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    studio.engine.draw(shot, w, h, { passes: 12, fine: true });
    c.getContext('2d').drawImage(studio.engine.canvas, 0, 0);
    return c.toDataURL('image/webp', 0.88);
  } finally {
    g.lease.busy = false;
  }
}

let list = null;
let next = 0;
let made = 0;
async function work() {
  /* 一個瀏覽器只有一條繪圖的執行緒，所以每個人開自己的 */
  const browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({
    viewport: { width: 700, height: 700 },
    reducedMotion: 'reduce',
  });
  /* 拍到一半改程式也不要重新整理 */
  await page.routeWebSocket(/.*/, () => undefined);
  page.on('pageerror', (e) => console.log('頁面錯誤', e.message));
  await page.goto(`http://localhost:${PORT}/tools/birthstone-roll/`);
  await page.waitForFunction(() => window.__roll?.studio(), null, { timeout: 60_000 });
  /* 預覽縮小，電腦才有力氣拍 */
  await page.addStyleTag({
    content: '[data-testid=roll-canvas]{width:40px!important;height:40px!important}',
  });
  list ??= (
    await page.evaluate(() => {
      const l = window.__roll.lists;
      return [
        ['sample', l.SAMPLES],
        ['stone', l.STONES],
        ['cut', l.CUTS],
        ['entry', l.ENTRIES],
        ['paper', l.PAPERS.filter((p) => p.id !== 'own')],
        ['light', l.LIGHTS],
      ].flatMap(([kind, v]) => v.map((x) => ({ kind, id: x.id })));
    })
  ).filter((s) => !only.length || only.includes(s.kind) || only.includes(s.id));
  /* 範本裡的字要先等字型 */
  await page.evaluate(async () => {
    const f = [
      ...new Set(
        window.__roll.lists.SAMPLES.map((s) => s.data().text.main + s.data().text.sub).join(''),
      ),
    ].join('');
    window.__roll.edit((d) =>
      Object.assign(d.text, { on: true, main: f.slice(0, 24), sub: f.slice(24, 72) }),
    );
    await new Promise((r) => setTimeout(r, 1500));
    await document.fonts.load('600 40px "Noto Serif TC"', f);
  });
  while (next < list.length) {
    const s = list[next++];
    const url = await page.evaluate(shoot, s);
    writeFileSync(new URL(`${s.kind}-${s.id}.webp`, out), Buffer.from(url.split(',')[1], 'base64'));
    made++;
  }
  await browser.close();
}
await Promise.all(Array.from({ length: WORKERS }, work));
console.log(`拍好 ${made} 張`);
