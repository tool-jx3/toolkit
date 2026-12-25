/**
 * 拍服裝紙型產生器的縮圖（src/tools/sewing-pattern/thumbs/*.webp）。改了版型或範本就重拍：
 *   npx vite --port 5199            # 另一個終端機
 *   node scripts/sewing-pattern-thumbs.mjs [sample|collar|sleeve…]… [編號]…   # 不寫就全部（約兩分鐘）
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? '5199';
const only = process.argv.slice(2);
const out = new URL('../src/tools/sewing-pattern/thumbs/', import.meta.url);
mkdirSync(out, { recursive: true });

/** 在頁面裡跑：每一種縮圖的設定。box＝裁哪一塊（中心 x、中心 y、邊長，都是畫面高的幾分之幾） */
async function plan() {
  const from = (f) => import(`/tools/sewing-pattern/${f}.ts`);
  const [D, { SAMPLES }] = await Promise.all([from('design'), from('samples')]);
  const top = {
    collar: 'none',
    open: 'pull',
    neckWide: 30,
    neckDeep: 20,
    sleeve: 'plain',
    sleeveLong: 100,
    cuff: 'hem',
  };
  const bust = [0.375, 0.27, 0.3];
  const list = SAMPLES.map((s) => ({ kind: 'sample', id: s.id }));
  const add = (kind, ids, base, box, yaw = 22) => {
    for (const id of ids) list.push({ kind, id, d: { ...base, [kind]: id }, box, yaw });
  };
  add('collar', D.COLLARS, { ...top, collar: 'none' }, [0.375, 0.2, 0.25]);
  add('neck', D.NECKS, top, [0.375, 0.2, 0.25]);
  add('open', D.OPENS, { ...top, neckDeep: 10 }, bust);
  add('chest', D.CHESTS, { ...top, chestFull: 190 }, bust);
  add('fit', D.FITS, top, [0.375, 0.34, 0.46]);
  add(
    'skirt',
    D.SKIRTS.filter((s) => s !== 'none'),
    { kind: 'skirt', skirtLong: 55, waist: 'band' },
    [0.375, 0.6, 0.5],
  );
  add('sleeve', D.SLEEVES, { ...top, sleeveLong: 90, cuff: 'elastic' }, [0.55, 0.33, 0.36]);
  add(
    'cuff',
    D.CUFFS,
    { ...top, sleeve: 'puff', sleeveLong: 45, cuffFull: 200 },
    [0.55, 0.28, 0.26],
  );
  add('waist', D.WAISTS, { kind: 'skirt', skirt: 'aline', skirtLong: 40 }, [0.375, 0.45, 0.26]);
  add('legs', D.LEGS, { kind: 'pants', waist: 'elastic' }, [0.375, 0.68, 0.62]);
  add('capeNeck', D.CAPE_NECKS, { kind: 'cape', capeLong: 60 }, [0.375, 0.25, 0.4]);
  return list;
}
async function shoot({ kind, id, d, box, yaw }) {
  const from = (f) => import(`/tools/sewing-pattern/${f}.ts`);
  const c = window.__sew;
  const [D, Z, M] = await Promise.all([from('design'), from('samples'), from('model')]);
  c.edit((v) => {
    Object.assign(v, M.initialDoc());
    if (kind === 'sample')
      Z.applySample(
        v,
        Z.SAMPLES.find((s) => s.id === id),
      );
    else {
      const make = { ...D.BASE, ...d };
      if (kind === 'collar' && id !== 'none')
        Object.assign(make, { open: 'front', neckWide: 0, neckDeep: 0 });
      if (kind === 'legs' && id === 'bloomer') make.legLong = 55;
      if (kind === 'fit') make.ease = D.EASE[id];
      if (kind === 'open') make.collar = 'none';
      if (kind === 'sleeve' && (id === 'puff' || id === 'none')) make.sleeveLong = 35;
      if (kind === 'skirt' || kind === 'waist') make.skirtFull = D.FULLNESS[make.skirt][2];
      v.d = D.settle(make);
      v.color = '#8fb0cf';
      v.two = kind === 'collar' || kind === 'cuff' || kind === 'waist' || kind === 'capeNeck';
      v.trim = '#f0e9da';
    }
  });
  await new Promise((r) => setTimeout(r, 160));
  for (let i = 0; i < 300 && c.view().busy; i++) await new Promise((r) => setTimeout(r, 100));
  c.stage().light(null);
  const [w, h] = kind === 'sample' ? [216, 288] : [160, 160];
  const H = kind === 'sample' ? 1152 : 1800;
  const W = H * 0.75;
  const big = document.createElement('canvas');
  big.width = W;
  big.height = H;
  c.stage().shoot(big.getContext('2d'), 0, 0, W, H, {
    yaw: kind === 'open' && id === 'back' ? 200 : (yaw ?? 24),
    pitch: 5,
    zoom: kind === 'sample' ? 1.06 : 1,
  });
  const can = document.createElement('canvas');
  can.width = w;
  can.height = h;
  const x = can.getContext('2d');
  x.imageSmoothingQuality = 'high';
  const cut = box
    ? [(box[0] - box[2] / 2) * H, (box[1] - box[2] / 2) * H, box[2] * H, box[2] * H]
    : [0, 0, W, H];
  x.drawImage(big, ...cut, 0, 0, w, h);
  return can.toDataURL('image/webp', 0.84);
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
  await page.goto(`http://localhost:${PORT}/tools/sewing-pattern/`);
  await page.waitForFunction(() => window.__sew?.stage());
  await page.addStyleTag({
    content: '[data-testid=sew-canvas]{width:60px!important;height:80px!important}',
  });
  list ??= (await page.evaluate(plan)).filter(
    (s) => !only.length || only.includes(s.kind) || only.includes(s.id),
  );
  while (next < list.length) {
    const s = list[next++];
    const url = await page.evaluate(shoot, s);
    writeFileSync(new URL(`${s.kind}-${s.id}.webp`, out), Buffer.from(url.split(',')[1], 'base64'));
    made++;
  }
}
await Promise.all(Array.from({ length: 3 }, work));
await browser.close();
console.log(`拍好 ${made} 張`);
