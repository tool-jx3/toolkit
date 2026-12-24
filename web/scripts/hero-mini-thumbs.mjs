/**
 * 拍立體冒險者棋子的縮圖（src/tools/hero-mini/thumbs/*.webp）。改了零件的形狀就重拍：
 *   npx vite --port 5199            # 另一個終端機
 *   node scripts/hero-mini-thumbs.mjs [種類,種類…]   # 不寫就全部
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? '5199';
const WORKERS = 3;
const only = process.argv[2]?.split(',');
const out = new URL('../src/tools/hero-mini/thumbs/', import.meta.url);
mkdirSync(out, { recursive: true });

/** 在頁面裡跑：準備好 window.shots（工作清單）與 window.shoot(工作) */
async function setup() {
  const from = (f) => import(`/tools/hero-mini/${f}.ts`);
  const [fig, stageMod, presets, gear, head, wear, races, poses, base, kitMod, rigMod, model] =
    await Promise.all(
      [
        'figure',
        'stage',
        'presets',
        'gear',
        'head',
        'wear',
        'races',
        'poses',
        'base',
        'kit',
        'rig',
        'model',
      ].map(from),
    );
  const { meshSolids } = await import('/core/sdf/index.ts');
  const plain = {
    ...presets.SAMPLES[0].hero,
    pose: 'stand',
    form: 'm',
    build: 'normal',
    race: 'human',
    hair: 'short',
    beard: 'none',
    hat: 'none',
    top: 'tunic',
    bottom: 'pants',
    shoes: 'boots',
    gloves: 'none',
    shoulders: 'none',
    belt: 'none',
    back: 'none',
    right: 'none',
    left: 'none',
    emblem: 'lion',
  };
  const colors = { ...presets.SAMPLES[0].colors };
  const flat = { shape: 'none', ground: 'plain', size: 32, magnet: 0, depth: 0, seed: 7 };
  const list = [];
  /** 看哪裡：高度（佔身高幾成）、框的大小（佔身高幾成）、轉的角度 */
  const add = (kind, id, hero, at, more = {}) =>
    list.push({ kind, id, hero: { ...plain, ...hero }, at, ...more });
  const HEAD = [0.93, 0.34, 28];
  const BODY = [0.5, 1.12, 24];
  for (const v of races.RACES)
    add('race', v, { race: v, top: 'shirt' }, [0, 0.42, 28], { skin: races.raceOf(v).skin });
  for (const v of head.HAIRS)
    add(
      'hair',
      v,
      { hair: v, form: ['short', 'swept', 'bald', 'mohawk'].includes(v) ? 'm' : 'f', top: 'shirt' },
      ['long', 'wavy', 'ponytail', 'braid', 'twin'].includes(v) ? [0.86, 0.46, 42] : HEAD,
    );
  for (const v of head.BEARDS) if (v !== 'none') add('beard', v, { beard: v }, [0.89, 0.34, 30]);
  for (const v of wear.HATS)
    if (v !== 'none')
      add(
        'hat',
        v,
        { hat: v },
        ['wizard', 'winged', 'horned', 'brim', 'tricorn'].includes(v)
          ? [0.98, 0.5, 28]
          : [0.94, 0.4, 28],
      );
  for (const v of wear.TOPS) add('top', v, { top: v, hair: 'short' }, [0.69, 0.56, 22]);
  for (const v of wear.BOTTOMS) add('bottom', v, { bottom: v, top: 'shirt' }, [0.32, 0.72, 22]);
  for (const v of wear.SHOES) add('shoes', v, { shoes: v }, [0.13, 0.36, 40]);
  for (const v of wear.GLOVES)
    if (v !== 'none')
      add('gloves', v, { gloves: v, pose: 'guard' }, [0.72, 0.42, -28], { side: 'R' });
  for (const v of wear.SHOULDERS)
    if (v !== 'none') add('shoulders', v, { shoulders: v }, [0.8, 0.46, 30]);
  for (const v of wear.BELTS)
    if (v !== 'none') add('belt', v, { belt: v, top: 'shirt' }, [0.55, 0.36, 24]);
  for (const v of wear.BACKS)
    if (v !== 'none')
      add(
        'back',
        v,
        { back: v },
        ['cape', 'torn'].includes(v) ? [0.5, 1.1, 205] : [0.68, 0.8, 205],
      );
  for (const v of gear.ITEMS) if (v !== 'none') list.push({ kind: 'item', id: v, item: v });
  for (const p of poses.POSES) {
    const long = { 'two-mid': 'great', 'two-high': 'great', shoulder: 'greataxe', plant: 'great' }[
      p.id
    ];
    add(
      'pose',
      p.id,
      {
        pose: p.id,
        right:
          long ??
          (['stand', 'guard', 'raise', 'sneak', 'charge', 'dual', 'rest'].includes(p.id)
            ? 'sword'
            : p.id === 'cheer'
              ? 'mug'
              : 'none'),
        left:
          p.id === 'dual'
            ? 'sword'
            : p.id === 'bow'
              ? 'bow'
              : p.id === 'lute'
                ? 'lute'
                : p.id === 'guard'
                  ? 'kite'
                  : 'none',
      },
      BODY,
      { resin: true },
    );
  }
  for (const v of base.GROUNDS) list.push({ kind: 'ground', id: v, ground: v });
  for (const s of presets.SAMPLES) list.push({ kind: 'sample', id: s.id, sample: s });
  window.shots = list.map((s, i) => ({ i, kind: s.kind, id: s.id }));

  const canvas = document.createElement('canvas');
  const stage = stageMod.createStage(canvas);
  const { camera, controls } = stage.view;
  controls.enableDamping = false;
  const aim = (p, size, yaw, pitch, roll = 0) => {
    const [a, b, c] = [yaw, pitch, roll].map((v) => (v * Math.PI) / 180);
    const d = size / 2 / Math.tan((camera.fov * Math.PI) / 360);
    controls.enabled = false;
    controls.update = () => false;
    camera.position.set(
      p[0] + Math.sin(a) * Math.cos(b) * d,
      p[1] + Math.sin(b) * d,
      p[2] + Math.cos(a) * Math.cos(b) * d,
    );
    camera.up.set(Math.sin(c) * Math.cos(a), Math.cos(c), -Math.sin(c) * Math.sin(a));
    camera.lookAt(p[0], p[1], p[2]);
  };
  const shot = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    /* 畫兩倍大再縮小，邊才會順 */
    const big = document.createElement('canvas');
    big.width = w * 2;
    big.height = h * 2;
    stage.shoot(big.getContext('2d'), w * 2, h * 2);
    const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(big, 0, 0, w, h);
    return c.toDataURL('image/webp', 0.82);
  };
  window.shoot = (i) => {
    const s = list[i];
    stage.setLook({ ...colors, ...(s.skin ? { skin: s.skin } : {}) }, s.resin ? 'resin' : 'paint');
    if (s.kind === 'sample') {
      const p = model.samplePiece(presets.SAMPLES.indexOf(s.sample));
      stage.setLook(p.colors, 'paint');
      const spec = {
        hero: p.hero,
        base: {
          shape: 'round',
          ground: s.sample.ground,
          size: 28,
          magnet: 0,
          depth: 0,
          seed: p.seed,
        },
        human: 32,
      };
      const m = fig.meshOf(spec, 0.15);
      stage.setMesh(m);
      const tall = m.stats.high[1];
      const wide = Math.max(m.stats.high[0], -m.stats.low[0]) * 2;
      aim([0, tall * 0.49, 0], Math.max(tall * 1.16, Math.min((wide * 4) / 3, tall * 1.4)), 24, 12);
      return shot(216, 288);
    }
    if (s.kind === 'ground') {
      const k = new kitMod.Kit(32 / 172);
      base.putBase(
        k,
        { shape: 'round', ground: s.ground, size: 32, magnet: 0, depth: 0, seed: 11 },
        [],
        null,
      );
      stage.setMesh(meshSolids(k.solids, { cell: 0.14 }));
      aim([0, 1.6, 0], 34, 20, 38);
      return shot(200, 200);
    }
    if (s.kind === 'item') {
      const k = new kitMod.Kit(32 / 172);
      const shield = gear.SHIELDS.includes(s.item);
      const rig = rigMod.rigOf(
        races.bodyOf('human', 'm', 'normal'),
        'stand',
        { L: 'grip', R: 'grip' },
        32,
        0,
      );
      gear.putItem(k, rig, 'R', s.item, 'lion');
      const m = meshSolids(k.solids, { cell: 0.07 });
      stage.setMesh(m);
      const { low, high } = m.stats;
      const span = low.map((v, j) => high[j] - v);
      const long = Math.max(span[1], span[2]) > 14;
      const size = shield ? Math.max(...span) * 1.12 : Math.hypot(...span) * (long ? 0.94 : 1.02);
      aim(
        low.map((v, j) => v + span[j] / 2),
        size,
        shield ? -90 : s.item === 'book' ? 70 : -62,
        10,
        s.item === 'pistol' ? 70 : long && !shield ? 42 : 0,
      );
      return shot(200, 200);
    }
    const m = fig.meshOf({ hero: s.hero, base: { ...flat }, human: 32 }, 0.13);
    stage.setMesh(m);
    const [y, size, yaw] = s.at;
    if (s.side) {
      const r = rigMod.rigOf(
        races.bodyOf('human', 'm', 'normal'),
        s.hero.pose,
        { L: 'grip', R: 'grip' },
        32,
        0,
      );
      const g = r.grip('R').p;
      aim(g, 11, yaw, 8);
      return shot(200, 200);
    }
    if (s.kind === 'race') {
      /* 高矮不同：照頭的位置與大小取景 */
      const b = races.bodyOf(s.id, 'm', 'normal');
      const r = rigMod.rigOf(b, 'stand', { L: 'loose', R: 'loose' }, 32, 0);
      const h = head.headFrame(r);
      const [top, chest] = [h.p[1] + 23 * h.s, r.at('chest', [0, 14, 0])[1]];
      aim([0, (top + chest) / 2, 0], (top - chest) * 1.5, yaw, 8);
      return shot(200, 200);
    }
    const f = s.kind === 'pose' ? Math.max(m.stats.high[1] * 1.06, 32 * size) : 32 * size;
    aim([0, s.kind === 'pose' ? m.stats.high[1] * 0.5 : 32 * y, 0], f, yaw, 8);
    return shot(200, 200);
  };
}

const browser = await chromium.launch({
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
let next = 0;
let made = 0;
async function work() {
  const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
  page.on('pageerror', (e) => console.log('頁面錯誤', e.message));
  await page.route('**/hero-mini-thumbs', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  );
  await page.goto(`http://localhost:${PORT}/hero-mini-thumbs`);
  await page.evaluate(setup);
  const list = (await page.evaluate(() => window.shots)).filter(
    (s) => !only || only.includes(s.kind),
  );
  while (next < list.length) {
    const s = list[next++];
    const url = await page.evaluate((i) => window.shoot(i), s.i);
    writeFileSync(new URL(`${s.kind}-${s.id}.webp`, out), Buffer.from(url.split(',')[1], 'base64'));
    made++;
  }
}
await Promise.all(Array.from({ length: WORKERS }, work));
await browser.close();
console.log(`拍好 ${made} 張`);
