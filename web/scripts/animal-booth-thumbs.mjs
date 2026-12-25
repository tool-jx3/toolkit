/**
 * 拍動物玩偶拍貼機的縮圖（src/tools/animal-booth/thumbs/<種類>.webp 與 sheets.json）。改了零件的形狀就重拍：
 *   npx vite --port 5199            # 另一個終端機
 *   node scripts/animal-booth-thumbs.mjs [種類,種類…]   # 不寫就全部
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? '5199';
const WORKERS = 3;
const only = process.argv[2]?.split(',');
const out = new URL('../src/tools/animal-booth/thumbs/', import.meta.url);
mkdirSync(out, { recursive: true });

/** 在頁面裡跑：window.kinds（每一種有哪些）、window.shoot(種類) → 一張大圖 */
async function setup() {
  const from = (f) => import(`/tools/animal-booth/${f}.ts`);
  const [animals, clothes, hats, props, poses, sets, scripts, stage, catalog, sheet, marks] =
    await Promise.all(
      [
        'animals',
        'clothes',
        'hats',
        'props',
        'poses',
        'sets',
        'scripts',
        'stage',
        'catalog',
        'sheet',
        'marks',
      ].map(from),
    );
  const { ensureFont, fontCss } = await import('/core/fonts/index.ts');
  const SIDE = 120;
  const COLS = 8;
  const made = new Map();
  const get = (k) => {
    if (!made.has(k)) made.set(k, catalog.makeAll(k, 1.5));
    return made.get(k);
  };
  const studio = new stage.Studio(document.createElement('canvas'), get);
  const keys = (o, skip = []) => Object.keys(o).filter((k) => k !== 'none' && !skip.includes(k));
  const kinds = {
    animal: animals.ANIMALS,
    set: sets.SETS,
    ears: animals.EARS.filter((v) => v !== 'none'),
    horns: animals.HORNS.filter((v) => v !== 'none'),
    coat: animals.COATS.filter((v) => v !== 'none'),
    muzzle: animals.MUZZLES.filter((v) => v !== 'none'),
    tail: animals.TAILS.filter((v) => v !== 'none'),
    mark: animals.FUR_MARKS,
    top: keys(clothes.TOP_LIST),
    bottom: keys(clothes.BOTTOM_LIST),
    outer: keys(clothes.OUTER_LIST),
    feet: keys(clothes.SHOE_LIST),
    head: keys(hats.HEAD_LIST),
    eyes: keys(hats.EYES_LIST),
    neck: keys(hats.NECK_LIST),
    back: keys(hats.BACK_LIST),
    paws: keys(hats.PAW_LIST),
    prop: keys(props.PROP_LIST),
    pose: poses.POSES,
    dance: poses.DANCES,
    sample: scripts.SAMPLES,
  };
  window.kinds = kinds;
  const FULL = { frame: 'full', yaw: 14, pitch: 6 };
  const HEAD = { frame: 'face', yaw: 14, pitch: 6 };
  const LOW = { frame: 'full', yaw: 24, pitch: 8, zoom: 2.1, y: -0.62 };
  const BACK = { frame: 'full', yaw: 152, pitch: 8 };
  const cellOf = (kind, id) => {
    let animal = 'bear';
    let wear = {};
    let act = {};
    let shot = FULL;
    let parts = {};
    let prop = null;
    const w = (slot, v = id) => ({ [slot]: sets.wearOf(slot, v) });
    if (kind === 'animal') [animal, shot] = [id, FULL];
    else if (kind === 'set') {
      const o = sets.outfit(id);
      wear = o.wear;
      prop = o.prop;
      animal = 'cat';
    } else if (kind === 'ears')
      [animal, parts, shot] = ['cat', { ears: id }, { ...FULL, zoom: 1.25, y: 0.06 }];
    else if (kind === 'horns' || kind === 'coat')
      [animal, parts, shot] = [
        'cat',
        { [kind]: id, ears: 'cat' },
        id === 'spines' || id === 'ridge' ? { ...FULL, yaw: 110 } : FULL,
      ];
    else if (kind === 'muzzle')
      [animal, parts, shot] = [
        'polar',
        { muzzle: id, ears: 'none' },
        { ...HEAD, yaw: 26, zoom: 1.25, y: 0.12 },
      ];
    else if (kind === 'tail') [animal, parts, shot] = ['shiba', { tail: id }, BACK];
    else if (kind === 'mark') [animal, parts] = ['tabby', { mark: id }];
    else if (kind === 'top' || kind === 'bottom' || kind === 'outer') {
      wear = w(kind);
      if (kind === 'outer') wear = { ...w('top', 'tee'), ...wear };
      if (kind === 'bottom') wear = { ...w('top', 'tee'), ...wear };
      shot = { ...FULL, zoom: 1.62, y: -0.3 };
    } else if (kind === 'feet') [wear, shot] = [w('feet'), LOW];
    else if (kind === 'head')
      [wear, shot, animal] = [w('head'), { ...FULL, zoom: 1.08, y: 0.03 }, 'cat'];
    else if (kind === 'eyes') [wear, shot] = [w('eyes'), HEAD];
    else if (kind === 'neck') [wear, shot] = [w('neck'), { ...FULL, zoom: 1.7, y: -0.2 }];
    else if (kind === 'back') [wear, shot] = [w('back'), { ...FULL, yaw: 156 }];
    else if (kind === 'paws')
      [wear, shot, act] = [w('paws'), { ...FULL, zoom: 1.5, y: -0.16 }, { pose: 'peaces' }];
    else if (kind === 'prop')
      [prop, shot, animal, act] = [
        sets.wearOf('prop', id),
        { ...FULL, zoom: 1.02 },
        'cat',
        { text: '讚', low: false },
      ];
    else if (kind === 'pose' || kind === 'dance')
      [act, animal] = [{ pose: id, moment: 0.25 }, 'rabbit'];
    const d = sets.newDoll(animal);
    Object.assign(d.parts, parts);
    for (const [k, v] of Object.entries(wear)) d.wear[k] = v;
    if (kind === 'horns') Object.assign(d.fur, { c: '#8a6a55' });
    if (kind === 'mark') Object.assign(d.fur, { a: '#f0b273', b: '#fff6e8', c: '#8a5a44' });
    return {
      d,
      cut: sets.newCut(
        [
          sets.newAct('stand', kind === 'pose' || kind === 'dance' ? 'happy' : 'calm', {
            ...act,
            prop,
          }),
        ],
        sets.newBack('plain'),
        { shot },
      ),
    };
  };
  await ensureFont('Huninn', 400, '讚').catch(() => null);
  studio.signFont = (px) => fontCss({ family: 'Huninn', weight: 400 }, px);
  const big = document.createElement('canvas');
  const paint = (x, kind, id) => {
    const { d, cut } = cellOf(kind, id);
    big.width = big.height = SIDE * 2;
    const g = big.getContext('2d');
    studio.shoot(g, SIDE * 2, SIDE * 2, cut, [d], { bare: true });
    x.imageSmoothingQuality = 'high';
    x.drawImage(big, 0, 0, SIDE, SIDE);
  };
  window.shoot = async (kind) => {
    const list = kinds[kind];
    const c = document.createElement('canvas');
    const x = c.getContext('2d');
    if (kind === 'sample') {
      /* 範例：整張相紙縮小 */
      for (const id of list) {
        const s = scripts.SAMPLE_LIST[id];
        await ensureFont('Huninn', 400, `${s.caption + (s.note ?? '')}大成功！好開心`).catch(
          () => null,
        );
      }
      const [W, H] = [150, 220];
      c.width = W * list.length;
      c.height = H;
      const tools = {
        font: (px) => fontCss({ family: 'Huninn', weight: 400 }, px),
        image: () => null,
      };
      for (const [i, id] of list.entries()) {
        const b = scripts.makeSample(id);
        const l = sheet.layoutOf(b.paper.layout);
        const k = Math.min((W - 8) / l.w, (H - 8) / l.h) * 2;
        const page = document.createElement('canvas');
        page.width = l.w * k;
        page.height = l.h * k;
        const p = page.getContext('2d');
        p.scale(k, k);
        const cells = sheet.cellsOf(b.paper);
        sheet.drawSheet(p, b.paper, {
          font: tools.font,
          image: null,
          cut: (j) => {
            const q = document.createElement('canvas');
            q.width = cells[j][2] * k;
            q.height = cells[j][3] * k;
            studio.shoot(q.getContext('2d'), q.width, q.height, b.cuts[j], b.dolls, {});
            sheet.develop(q.getContext('2d'), q.width, q.height, b.paper.filter);
            return q;
          },
          over: () => marks.drawMarks(p, b.paper, b.marks, tools, k),
        });
        x.imageSmoothingQuality = 'high';
        x.shadowColor = 'rgba(60,30,60,.25)';
        x.shadowBlur = 4;
        x.drawImage(
          page,
          i * W + (W - page.width / 2) / 2,
          (H - page.height / 2) / 2,
          page.width / 2,
          page.height / 2,
        );
      }
      return { url: c.toDataURL('image/webp', 0.86), ids: list };
    }
    c.width = SIDE * COLS;
    c.height = SIDE * Math.ceil(list.length / COLS);
    for (const [i, id] of list.entries()) {
      x.setTransform(1, 0, 0, 1, (i % COLS) * SIDE, Math.floor(i / COLS) * SIDE);
      paint(x, kind, id);
    }
    return { url: c.toDataURL('image/webp', 0.84), ids: list };
  };
}

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
const index = new URL('sheets.json', out);
const sheets = existsSync(index) ? JSON.parse(readFileSync(index, 'utf8')) : {};
let list = null;
let next = 0;
async function work() {
  const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
  page.on('pageerror', (e) => console.log('頁面錯誤', e.message));
  await page.route('**/animal-booth-thumbs', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  );
  await page.goto(`http://localhost:${PORT}/animal-booth-thumbs`);
  await page.evaluate(setup);
  list ??= Object.keys(await page.evaluate(() => window.kinds)).filter(
    (k) => !only || only.includes(k),
  );
  while (next < list.length) {
    const kind = list[next++];
    const r = await page.evaluate((k) => window.shoot(k), kind);
    writeFileSync(new URL(`${kind}.webp`, out), Buffer.from(r.url.split(',')[1], 'base64'));
    sheets[kind] = r.ids;
    console.log(kind, r.ids.length);
  }
}
await Promise.all(Array.from({ length: WORKERS }, work));
await browser.close();
writeFileSync(
  index,
  `${JSON.stringify(Object.fromEntries(Object.entries(sheets).sort(([a], [b]) => a.localeCompare(b))), null, 1)}\n`,
);
