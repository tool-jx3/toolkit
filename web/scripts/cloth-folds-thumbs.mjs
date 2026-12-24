/**
 * 拍布料皺褶參考的縮圖（src/tools/cloth-folds/thumbs/*.webp）。改了衣服的裁法、整套或練習的內容就重拍：
 *   npx vite --port 5199            # 另一個終端機
 *   node scripts/cloth-folds-thumbs.mjs [wear|outfit|scene]… [編號]…   # 不寫就全部（約兩分鐘）
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? '5199';
const WORKERS = 4;
const only = process.argv.slice(2);
const out = new URL('../src/tools/cloth-folds/thumbs/', import.meta.url);
mkdirSync(out, { recursive: true });

/** 在頁面裡跑：做好一張，回傳 webp */
async function shoot({ kind, id }) {
  const c = window.__cloth;
  const plain = (d) => {
    d.backdrop = false;
    d.body = true;
    d.motion = 'none';
    d.quality = 'normal';
  };
  if (kind === 'outfit') c.outfit(id);
  else if (kind === 'scene') c.scene(id);
  else {
    const g = c.garments.find((v) => v.id === id);
    c.pose('natural');
    c.edit((d) => {
      d.mode = 'figure';
      d.tuck = false;
      for (const [slot, w] of Object.entries(d.wear)) {
        w.garment = slot === g.slot ? id : '';
        w.fabric = g.fabric;
        w.color = { top: '#e4ddd0', bottom: '#6c82a6', outer: '#a56a58', neck: '#b0483f' }[slot];
        w.trim = '#3b4252';
        w.loose = w.long = 100;
      }
    });
  }
  const windy = kind === 'wear' ? 0 : c.doc().wind.power;
  c.edit(plain);
  c.edit((d) => {
    d.wind.power = windy;
  });
  await new Promise((r) => setTimeout(r, 100));
  await c.settled(windy ? 9000 : 40000);
  const d = c.doc();
  const s = c.stage();
  const [w, h] = kind === 'outfit' ? [216, 288] : [200, 200];
  const big = 3;
  const angle = c.view().look;
  const look = s.fitLive(
    d,
    {
      yaw: ['cape', 'streamer'].includes(id) ? 205 : kind === 'wear' ? 25 : (angle?.yaw ?? 25),
      pitch: angle?.pitch ?? 6,
      fov: 28,
    },
    w / h,
  );
  const paint = () => {
    const live = c.doc();
    return s.shoot({
      kind: 'doll',
      doc: live,
      figures: [],
      look,
      width: w * big,
      height: h * big,
      live,
    });
  };
  const body = (on) => {
    c.edit((v) => {
      v.body = on;
    });
    return new Promise((r) => setTimeout(r, 250));
  };
  let box = [0, 0, w * big, h * big];
  if (kind === 'wear') {
    /* 只有衣服的範圍（影子是半透明的，不算） */
    await body(false);
    const px = paint()
      .getContext('2d')
      .getImageData(0, 0, w * big, h * big).data;
    await body(true);
    let [x0, y0, x1, y1] = [Infinity, Infinity, 0, 0];
    for (let i = 3, k = 0; i < px.length; i += 4, k++) {
      if (px[i] < 250) continue;
      const [x, y] = [k % (w * big), Math.floor(k / (w * big))];
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    }
    const size = Math.min(h * big, Math.max(x1 - x0, y1 - y0) * 1.16);
    box = [(x0 + x1 - size) / 2, (y0 + y1 - size) / 2, size, size];
  }
  const can = document.createElement('canvas');
  can.width = w;
  can.height = h;
  const x = can.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(paint(), ...box, 0, 0, w, h);
  return can.toDataURL('image/webp', 0.82);
}

const browser = await chromium.launch({
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
let list = null;
let next = 0;
let made = 0;
async function work() {
  const page = await browser.newPage({ viewport: { width: 700, height: 700 } });
  page.on('pageerror', (e) => console.log('頁面錯誤', e.message));
  await page.goto(`http://localhost:${PORT}/tools/cloth-folds/`);
  await page.waitForFunction(() => window.__cloth?.ready());
  /* 預覽縮小，電腦才有力氣算布 */
  await page.addStyleTag({
    content: '[data-testid=cloth-canvas]{width:60px!important;height:80px!important}',
  });
  list ??= (
    await page.evaluate(() => [
      ...window.__cloth.outfits.map((v) => ({ kind: 'outfit', id: v.id })),
      ...window.__cloth.garments.map((v) => ({ kind: 'wear', id: v.id })),
      ...window.__cloth.scenes.map((id) => ({ kind: 'scene', id })),
    ])
  ).filter((s) => !only.length || only.includes(s.kind) || only.includes(s.id));
  while (next < list.length) {
    const s = list[next++];
    const url = await page.evaluate(shoot, s);
    writeFileSync(new URL(`${s.kind}-${s.id}.webp`, out), Buffer.from(url.split(',')[1], 'base64'));
    made++;
  }
}
await Promise.all(Array.from({ length: WORKERS }, work));
await browser.close();
console.log(`拍好 ${made} 張`);
