/**
 * 拍立體捏角色的縮圖（src/tools/avatar-studio/thumbs/*.webp）。改了零件的形狀就重拍：
 *   npx vite --port 5199            # 另一個終端機
 *   node scripts/avatar-studio-thumbs.mjs [種類,種類-名字…]   # 例：outer,waist-belt；不寫就全部
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? '5199';
const WORKERS = 3;
const only = process.argv[2]?.split(',');
const out = new URL('../src/tools/avatar-studio/thumbs/', import.meta.url);
mkdirSync(out, { recursive: true });

/** 在頁面裡跑：準備好 window.shots（工作清單）與 window.shoot(工作) */
async function setup() {
  const from = (f) => import(`/tools/avatar-studio/${f}.ts`);
  const [chars, model, moods, face, strands, textures, wear, avatar, studioMod, dress, gearMod] =
    await Promise.all(
      [
        'characters',
        'model',
        'moods',
        'face',
        'strands',
        'textures',
        'wear',
        'avatar',
        'studio',
        'dress',
        'gear',
      ].map(from),
    );
  /* 素一點的模特兒：灰藍的衣服，零件本身用看得清楚的顏色 */
  const cloth = (main, sub, trim) => ({ main, sub, trim, ink: '#ffffff', pattern: 'plain' });
  const quiet = cloth('#d5dbe6', '#c3cbd9', '#eef1f6');
  const strong = cloth('#4d6fae', '#e9edf5', '#f2c14e');
  const plain = {
    ...chars.sampleAvatar('school'),
    name: '',
    edits: {},
    extra: [],
  };
  plain.hair = {
    ...plain.hair,
    front: 'soft',
    side: 'none',
    back: 'bob',
    tail: 'none',
    ahoge: 'none',
  };
  plain.hue = { ...plain.hue, hair: '#8a6a5a', tip: '#8a6a5a', brow: '#6e5548' };
  plain.gear = Object.fromEntries(
    Object.entries(plain.gear).map(([k, v]) => [k, { ...v, kind: 'none' }]),
  );
  plain.outfit = {
    ...plain.outfit,
    top: {
      ...plain.outfit.top,
      on: true,
      sleeve: 'plain',
      sleeveLength: 25,
      neck: 'crew',
      collar: 'none',
      front: 'none',
      hem: 'plain',
      pocket: false,
      tuck: true,
      fit: 25,
    },
    bottom: { ...plain.outfit.bottom, kind: 'shorts', length: 90, joined: false, hem: 'plain' },
    outer: { ...plain.outfit.outer, kind: 'none' },
    socks: 'none',
    shoes: 'sneaker',
    gloves: 'none',
    tie: 'none',
    waist: 'none',
  };
  plain.cloth = Object.fromEntries(Object.keys(plain.cloth).map((k) => [k, { ...quiet }]));
  const list = [];
  const add = (kind, id, change, view, more = {}) => {
    const a = structuredClone(plain);
    change(a);
    list.push({ kind, id, a, view, ...more });
  };
  /** 取景：[全身／半身／胸上／臉, 左右, 上下, 放大, 往下移（公分）] */
  const HEAD = ['bust', 24, 4, 0.72, -9];
  for (const s of chars.SAMPLES) list.push({ kind: 'sample', id: s.id, sample: s });
  for (const m of moods.MOODS)
    add(
      'mood',
      m.id,
      (a) => {
        a.hair.front = 'swept';
      },
      ['face', 0, 0, 0.92, 1],
      { mood: m.id },
    );
  const bare = (a) => {
    a.hair.front = 'back';
  };
  for (const v of face.EYE_SHAPES)
    add(
      'eye',
      v,
      (a) => {
        bare(a);
        a.face.eye = v;
      },
      ['face', 0, 0, 0.52, 0.4],
    );
  for (const v of textures.IRISES)
    add(
      'iris',
      v,
      (a) => {
        bare(a);
        a.iris = v;
        a.face.eyeSize = 120;
      },
      ['face', 0, 0, 0.2, 0.4, 3.2],
    );
  for (const v of strands.FRONTS)
    add('front', v, (a) => Object.assign(a.hair, { front: v, back: 'short' }), [
      'face',
      16,
      4,
      0.95,
      -2,
    ]);
  for (const v of strands.SIDES_HAIR)
    if (v !== 'none')
      add('side', v, (a) => Object.assign(a.hair, { side: v, back: 'short' }), HEAD);
  for (const v of strands.BACKS_HAIR)
    add('back', v, (a) => Object.assign(a.hair, { back: v }), ['half', 150, 6, 0.8, -17]);
  for (const v of strands.TAILS)
    if (v !== 'none')
      add(
        'tail',
        v,
        (a) => Object.assign(a.hair, { tail: v, back: v === 'halfup' ? 'long' : 'none' }),
        ['half', 140, 6, 0.8, -17],
      );
  for (const v of strands.AHOGES)
    if (v !== 'none')
      add('ahoge', v, (a) => Object.assign(a.hair, { ahoge: v }), ['face', 24, 4, 0.9, -8]);
  for (const v of strands.BEARDS)
    if (v !== 'none')
      add('beard', v, (a) => Object.assign(a.hair, { front: 'back', beard: v }), [
        'face',
        22,
        2,
        v === 'wizard' ? 1.25 : 0.62,
        v === 'wizard' ? 11 : 5.5,
      ]);
  for (const v of wear.SLEEVES)
    add(
      'sleeve',
      v,
      (a) => {
        Object.assign(a.outfit.top, { sleeve: v, sleeveLength: v === 'puff' ? 25 : 78 });
        a.cloth.top = { ...strong };
      },
      ['half', 28, 4, 0.8, 20],
    );
  for (const v of wear.COLLARS)
    if (v !== 'none')
      add(
        'collar',
        v,
        (a) => {
          a.outfit.top.collar = v;
          a.outfit.top.neck = ['sailor', 'lapel', 'kimono'].includes(v) ? 'v' : 'crew';
          a.cloth.top = { ...strong };
        },
        ['bust', 20, 6, 0.6, 10],
      );
  for (const v of wear.BOTTOMS)
    if (v !== 'none')
      add(
        'bottom',
        v,
        (a) => {
          a.outfit.bottom.kind = v;
          a.cloth.bottom = { ...strong };
        },
        ['full', 24, 4, 0.66, 32],
      );
  for (const v of wear.OUTERS)
    if (v !== 'none')
      add(
        'outer',
        v,
        (a) => {
          a.outfit.outer.kind = v;
          a.cloth.outer = { ...strong };
        },
        ['full', 24, 4, 0.92, 6],
      );
  const small = {
    socks: [wear.SOCKS, ['full', 30, 6, 0.5, 54]],
    shoes: [wear.SHOES, ['full', 42, 14, 0.27, 72]],
    gloves: [wear.GLOVES, ['half', 60, 4, 0.5, 40, 9]],
    tie: [wear.TIES, ['bust', 14, 4, 0.5, 9]],
    waist: [wear.WAISTS, ['half', 24, 6, 0.6, 38]],
  };
  for (const [slot, [kinds, view]] of Object.entries(small))
    for (const v of kinds)
      if (v !== 'none')
        add(
          slot,
          v,
          (a) => {
            a.outfit[slot] = v;
            a.cloth[slot] = slot === 'tie' ? cloth('#c23746', '#c23746', '#f2c14e') : { ...strong };
            if (slot === 'shoes') a.outfit.socks = 'crew';
            if (slot === 'waist') a.outfit.bottom.kind = 'flare';
          },
          slot === 'shoes' && ['boots', 'long', 'lace', 'greave'].includes(v)
            ? ['full', 40, 10, 0.42, 60]
            : slot === 'waist' && v === 'apron'
              ? ['half', 24, 6, 0.78, 46]
              : view,
        );
  for (const v of textures.PATTERNS)
    add(
      'pattern',
      v,
      (a) => {
        a.outfit.top.length = 60;
        a.cloth.top = { ...strong, ink: '#f7e6a8', pattern: v };
      },
      ['half', 0, 0, 0.27, 15],
    );
  const gear = {
    hat: ['#3d4a6b', '#e2b64f', { witch: ['bust', 20, 4, 1.05, -20] }, ['bust', 20, 4, 0.82, -14]],
    pin: [
      '#e0566f',
      '#fbf3e4',
      { scrunchie: ['half', 140, 6, 0.6, -20] },
      ['face', 30, 8, 0.92, -4],
    ],
    glasses: ['#3a3640', '#c9a24a', {}, ['face', 12, 2, 0.62, 0.5]],
    mask: ['#e85a7a', '#fbfaf6', { fox: ['bust', 24, 4, 0.62, -9] }, ['face', 14, 0, 0.8, 2]],
    ears: ['#8a6a5a', '#f2c2b8', {}, ['bust', 20, 4, 0.72, -13]],
    horns: ['#4a3b44', '#c9a24a', {}, ['bust', 20, 4, 0.75, -13]],
    halo: ['#ffd76a', '#fff3c2', {}, ['bust', 20, 8, 0.8, -15]],
    earring: ['#e2b64f', '#4d8fd6', {}, ['face', 74, 0, 0.5, 3, 6]],
    wings: ['#cfe0fb', '#8fa8dc', {}, ['full', 200, 6, 1.05, -10]],
    tail: ['#8a6a5a', '#fbf3e4', {}, ['full', 215, 6, 0.75, 18]],
  };
  for (const [slot, [x, y, own, view]] of Object.entries(gear))
    for (const v of avatar.GEAR_KINDS[slot])
      if (v !== 'none')
        add(
          `gear-${slot}`,
          v,
          (a) => {
            Object.assign(a.gear[slot], { kind: v, a: x, b: y });
            if (slot === 'earring') Object.assign(a.hair, { front: 'back', back: 'short' });
            if (v === 'scrunchie') Object.assign(a.hair, { tail: 'pony', back: 'none' });
            if (['devil', 'dragon', 'crow'].includes(v))
              Object.assign(a.gear[slot], { a: '#5a2f45', b: '#c2476a' });
          },
          own[v] ?? view,
        );
  /* 別在頭髮上的髮飾：從旁邊近看 */
  for (const v of gearMod.TRINKETS)
    add(
      'trinket',
      v,
      (a) => {
        Object.assign(a.hair, { front: 'swept', back: 'long' });
        a.trinkets = [
          {
            id: 'p0',
            kind: v,
            lock: '',
            t: 0,
            at: [11, 14, -2.5],
            out: [0.96, 0.26, -0.1],
            turn: 0,
            size: 100,
            a: { stick: '#4fa88a', comb: '#8a3b2f', pearl: '#fbf6ee' }[v] ?? '#e0566f',
            b: v === 'daisy' ? '#f2c14e' : '#fbf3e4',
            pair: '',
          },
        ];
        if (v === 'daisy') a.trinkets[0].a = '#fffdf6';
      },
      v === 'ribbon'
        ? ['face', 82, 6, 0.66, 2, 4]
        : v === 'stick' || v === 'feather'
          ? ['face', 82, 6, 0.6, -5, 5]
          : ['face', 82, 6, 0.36, -3.4, 5.6],
    );
  /* 內建的整頂髮型、整套服裝：穿在 VRoid 素體上拍 */
  const [looks, shelf, now, pick, store, person] = await Promise.all(
    [
      'pieces/builtin',
      'pieces/shelf',
      'pieces/now',
      'pieces/pick',
      'vroid/store',
      'vroid/person',
    ].map(from),
  );
  for (const l of looks.LOOKS) {
    const sex = l.id.startsWith('vroid-male') ? 'male' : 'female';
    add(
      'look',
      l.id.replace('vroid-', ''),
      (a) => {
        Object.assign(a.loaded, { on: true, kind: 'vroid' });
        Object.assign(a.loaded.vroid, { sex, height: sex === 'male' ? 172 : 160 });
        a.hue.skin = plain.hue.skin;
      },
      l.use === 'hair' ? ['bust', 24, 4, 0.78, -13] : ['full', 20, 4, 0.92, 6],
      {
        ready: async (a) => {
          await Promise.all([shelf.openPiece(l.id), store.openVroid(sex)]);
          person.setVroidFile(sex, store.vroidBytes(sex));
          const raw = now.rawOf(l.id);
          if (l.use === 'hair') a.own.hair = pick.newHair(raw, l.name);
          else a.own.wear = [{ ...pick.newWear(raw, l.name), off: [...avatar.CLOTH_SLOTS] }];
        },
      },
    );
  }
  window.shots = list.map((s, i) => ({ i, kind: s.kind, id: s.id }));

  const canvas = document.createElement('canvas');
  const studio = studioMod.createStudio(canvas);
  const worn = new Map();
  const shot = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    /* 畫三倍大再縮小，描邊才會順 */
    const big = document.createElement('canvas');
    big.width = w * 3;
    big.height = h * 3;
    studio.stage.shoot(big.getContext('2d'), w * 3, h * 3);
    const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(big, 0, 0, w, h);
    return c.toDataURL('image/webp', 0.84);
  };
  window.shoot = async (i) => {
    const s = list[i];
    await s.ready?.(s.a);
    const doc = model.initialDoc();
    doc.now = s.sample ? chars.sampleAvatar(s.id) : s.a;
    const mood = s.sample ? s.sample.mood : (s.mood ?? 'smile');
    doc.x = moods.faceOf(mood);
    doc.pose = model.stanceOf(s.sample ? s.sample.pose : 'natural');
    doc.scene = { ...doc.scene, aspect: s.sample ? '3:4' : '1:1', wind: s.sample ? 12 : 0 };
    /* 從背後看的，光也從背後來 */
    if (s.view && s.view[1] > 60) doc.scene.sun = s.view[1] - 30;
    const { body } = doc.now;
    const { own, loaded } = doc.now;
    const order = {
      body,
      outfit: avatar.wornOutfit(doc.now, () => true),
      own: own.wear,
      vroid: loaded.on ? loaded.vroid : null,
    };
    const key = JSON.stringify(order);
    if (!worn.has(key)) {
      worn.clear();
      worn.set(key, dress.dressUp(order));
    }
    studio.show(doc);
    studio.dress(order, worn.get(key));
    studio.show(doc);
    if (s.sample) {
      studio.stage.setCamera(studio.frame('full', 22, 4));
      return shot(180, 240);
    }
    const [frame, yaw, pitch, zoom, down, side = 0] = s.view;
    const cam = studio.frame(frame, yaw, pitch);
    const a = (yaw * Math.PI) / 180;
    cam.span *= zoom;
    cam.at = [cam.at[0] + Math.cos(a) * side, cam.at[1] - down, cam.at[2] - Math.sin(a) * side];
    studio.stage.setCamera(cam);
    return shot(160, 160);
  };
}

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
let next = 0;
let made = 0;
async function work() {
  const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
  page.on('pageerror', (e) => console.log('頁面錯誤', e.message));
  await page.route('**/avatar-studio-thumbs', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  );
  await page.goto(`http://localhost:${PORT}/avatar-studio-thumbs`);
  await page.evaluate(setup);
  const list = (await page.evaluate(() => window.shots)).filter(
    (s) => !only || only.includes(s.kind) || only.includes(`${s.kind}-${s.id}`),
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
