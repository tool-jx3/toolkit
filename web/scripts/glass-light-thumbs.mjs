/**
 * 拍玻璃光影的縮圖（src/tools/glass-light/thumbs/*.webp）。改了形狀、材質、飲料、桌面、背景或範本就重拍：
 *   npx vite --port 5199            # 另一個終端機
 *   node scripts/glass-light-thumbs.mjs [sample|shape|glass|drink|extra|table|studio]… [編號]…
 * 沒有顯示卡時全部約 25 分鐘；可以只寫種類或編號，只拍一部分。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? '5199';
const WORKERS = Number(process.env.WORKERS ?? 3);
const only = process.argv.slice(2);
const out = new URL('../src/tools/glass-light/thumbs/', import.meta.url);
mkdirSync(out, { recursive: true });

/** 在頁面裡跑：擺好一個場景、拍下來，回傳 webp */
async function shoot({ kind, id }) {
  const g = window.__glass;
  const { SAMPLES, SHAPES, DRINKS, EXTRAS } = g.lists;
  const solo = (seed, room = {}) => {
    const d = SAMPLES.find((s) => s.id === 'single').data();
    d.props = [g.propFrom({ id: 'g1', ...seed })];
    d.aspect = '1:1';
    d.cam.pitch = room.pitch ?? 14;
    return d;
  };
  const make = {
    sample: () => SAMPLES.find((s) => s.id === id).data(),
    shape: () =>
      solo({ shape: id, glass: SHAPES.find((s) => s.id === id).solid ? 'aqua' : 'blue' }),
    glass: () =>
      solo(
        id.startsWith('g-')
          ? { shape: 'diamond', glass: id }
          : id.startsWith('m-') || id.startsWith('c-') || id === 'w-oak'
            ? { shape: 'goblet', glass: id }
            : { shape: 'rocks', glass: id },
        { pitch: 20 },
      ),
    drink: () =>
      solo({
        shape: ['藥水', '怪東西'].includes(DRINKS.find((v) => v.id === id).group)
          ? 'round-flask'
          : 'tumbler',
        drink: id,
        fill: 82,
      }),
    extra: () => {
      const rim = EXTRAS.find((v) => v.id === id).where === 'rim';
      return solo(
        { shape: 'rocks', drink: 'water', fill: 62, extras: [id] },
        { pitch: rim ? 12 : 24 },
      );
    },
    table: () => solo({ shape: 'rocks', glass: 'blue', cut: 'flute' }, { pitch: 30 }),
    studio: () => solo({ shape: 'orb', glass: 'crystal' }, { pitch: 5 }),
  }[kind]();
  if (kind === 'table') g.setTable(make, id);
  if (kind === 'studio') {
    make.studio.kind = id;
    make.studio.blur = 12;
    make.studio.color = '#7aa7c7';
    g.setTable(make, 'acrylic');
  }
  if (kind !== 'sample') make.cam = { ...g.frameAll(make, kind === 'studio' ? 0.62 : 1.02) };
  g.edit((d) => Object.assign(d, make));
  await new Promise((r) => setTimeout(r, 150));
  await g.studio().ready();
  await new Promise((r) => setTimeout(r, 60));
  g.lease.busy = true;
  const [a, b] = make.aspect.split(':').map(Number);
  const [w, h] =
    kind === 'sample'
      ? a >= b
        ? [360, Math.round((360 * b) / a)]
        : [Math.round((360 * a) / b), 360]
      : [168, 168];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  try {
    await g.studio().engine.shoot(c.getContext('2d'), w, h, g.cam(), {
      samples: kind === 'sample' ? 72 : 40,
      alpha: ['shape', 'glass', 'drink', 'extra'].includes(kind) ? 1 : 0,
    });
  } finally {
    g.release();
  }
  return c.toDataURL('image/webp', 0.86);
}

let list = null;
let next = 0;
let made = 0;
async function work() {
  /* 一個瀏覽器只有一條繪圖的執行緒，所以每個人開自己的 */
  const browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 700, height: 700 } });
  /* 拍到一半改程式也不要重新整理 */
  await page.routeWebSocket(/.*/, () => undefined);
  page.on('pageerror', (e) => console.log('頁面錯誤', e.message));
  await page.goto(`http://localhost:${PORT}/tools/glass-light/`);
  await page.waitForFunction(() => window.__glass?.studio()?.engine.samples > 0, null, {
    timeout: 120_000,
  });
  /* 預覽縮小，電腦才有力氣拍 */
  await page.addStyleTag({
    content: '[data-testid=glass-canvas]{width:40px!important;height:40px!important}',
  });
  list ??= (
    await page.evaluate(() => {
      const l = window.__glass.lists;
      const kinds = {
        sample: l.SAMPLES,
        shape: l.SHAPES,
        glass: l.GLASSES,
        drink: l.DRINKS,
        extra: l.EXTRAS,
      };
      return [
        ...Object.entries(kinds).flatMap(([kind, v]) => v.map((x) => ({ kind, id: x.id }))),
        ...Object.keys(l.TABLES).map((id) => ({ kind: 'table', id })),
        ...Object.keys(l.STUDIOS).map((id) => ({ kind: 'studio', id })),
      ];
    })
  ).filter(
    (s) =>
      (!only.length || only.includes(s.kind) || only.includes(s.id)) &&
      !(s.kind === 'table' && s.id === 'none') &&
      !(s.kind === 'studio' && s.id === 'image'),
  );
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
