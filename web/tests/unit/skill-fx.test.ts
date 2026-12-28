/** 立體技能特效：每一份現成的都是正常的數字、先後與循環、試放、配音、讀檔、存檔 */
import { describe, expect, it } from 'vitest';
import * as X from '@/core/spellfx';
import { STRIDE } from '@/core/spellfx/quads';
import { buildScene, createScene } from '@/core/spellfx/scene';
import * as K from '@/tools/skill-fx/cast';
import * as C from '@/tools/skill-fx/catalog';
import { castSound, clipOf, seams, soundKey } from '@/tools/skill-fx/clip';
import * as G from '@/tools/skill-fx/fit';
import { SAMPLES, SHEET_COLUMNS, SHEET_ROWS } from '@/tools/skill-fx/gallery';
import * as M from '@/tools/skill-fx/model';
import * as R from '@/tools/skill-fx/rules';
import { type CLIPS, RATE, secondsOf } from '@/tools/skill-fx/sound/clips';
import { loudness, mixSpell } from '@/tools/skill-fx/sound/mix';
import { autoVoice, cutsOf, score } from '@/tools/skill-fx/sound/score';
import { starterOf } from '@/tools/skill-fx/starters';
import { FIELDS, layerLabel, shapeOptions } from '@/tools/skill-fx/strings';
import { fromTsubu } from '@/tools/skill-fx/tsubu';
import { turnYaw } from '@/ui/CameraPad';

const scene = createScene();
/** 這一刻畫出幾樣東西；有不正常的數字就丟錯 */
function drawn(spell: X.Spell, time: number, what: string, cast: { from: X.Vec3 } | null = null) {
  scene.quads.reset();
  buildScene(scene, spell, time, X.viewOf(X.FRONT, spell, 800, 800), {
    code: C.codeOf,
    pic: () => 0,
    cast,
  });
  const n = scene.quads.count;
  for (const v of scene.quads.data.subarray(0, n * 4 * STRIDE))
    if (!Number.isFinite(v)) throw new Error(`${what} ${time} 秒有不正常的數字`);
  return n + scene.lights.length + scene.solids.length;
}
const TIMES = [0.05, 0.3, 0.55, 0.8, 0.97];
const every = [
  ...C.PARTS.map((p) => [p.id, G.partSpell(p)] as const),
  ...C.COMBOS.map((c) => [c.id, G.comboSpell(c)] as const),
  ...[...C.SHOWS, ...C.SKILLS].map((s) => [s.id, C.spellOf(s)] as const),
];

describe('現成的特效', () => {
  it('數量對、縮圖大圖放得下、名稱與編號不重複', () => {
    expect([C.PARTS.length, C.COMBOS.length, C.SHOWS.length, C.SKILLS.length]).toEqual([
      256, 88, 6, 10,
    ]);
    expect(SAMPLES).toHaveLength(360);
    expect(SHEET_COLUMNS * SHEET_ROWS).toBeGreaterThanOrEqual(360);
    expect(new Set(SAMPLES.map((s) => s.id)).size).toBe(360);
    for (const s of SAMPLES) {
      const [from, to, still] = s.play;
      expect(to).toBeGreaterThan(from);
      expect(still).toBeGreaterThanOrEqual(from);
      expect(still).toBeLessThanOrEqual(to);
    }
  });
  it('每一份從頭到尾都是正常的數字，中途有東西', () => {
    for (const [id, spell] of every) {
      let most = 0;
      for (const u of TIMES) most = Math.max(most, drawn(spell, u * spell.duration, id));
      expect(most, id).toBeGreaterThan(0);
      expect(spell.layers.length).toBeLessThanOrEqual(X.MAX_LAYERS);
    }
  });
  it('光紋都看得懂；石紋給岩石、其他的給曲面', () => {
    expect(C.PATTERN_IDS).toHaveLength(94);
    for (const id of C.PATTERN_IDS)
      expect(X.checkPattern(C.PATTERNS[id]!.code, C.isStone(id) ? 'rock' : 'surface'), id).toBe('');
    for (const [id, spell] of every)
      for (const l of spell.layers)
        if (X.hasPattern(l.motion) && l.pattern)
          expect(C.PATTERNS[l.pattern], `${id} ${l.pattern}`).toBeDefined();
  });
  it('換動作：每一種都有起點，畫得出來；要顯示的數值都有範圍', () => {
    for (const motion of X.MOTIONS) {
      const l = starterOf(motion);
      expect(l.motion).toBe(motion);
      const spell = { ...M.initialDoc().spell, layers: [l] };
      expect(drawn(spell, l.life * 0.4, motion), motion).toBeGreaterThan(0);
      for (const k of FIELDS[motion]) expect(X.LIMITS[k], `${motion} ${k}`).toBeDefined();
      const shapes = shapeOptions(motion, l.surface);
      if (shapes.length > 1) expect(shapes.some((s) => s.value === l.shape)).toBe(true);
      expect(layerLabel(l)).not.toBe('');
    }
  });
  it('每種動作用最小與最大的數值也是正常的數字', () => {
    for (const motion of X.MOTIONS)
      for (const end of [0, 1] as const) {
        const l = starterOf(motion);
        for (const k of FIELDS[motion]) l[k] = k === 'count' ? (end ? 300 : 1) : X.LIMITS[k][end];
        const spell = { ...M.initialDoc().spell, layers: [X.normalizeLayer(l, 1)] };
        for (const u of TIMES) drawn(spell, u * l.life, `${motion} ${end}`);
      }
  });
});

describe('時間', () => {
  const chain = (event: X.LinkEvent) => {
    const a = { ...X.defaultLayer('arc', 1), life: 2, delay: 0.5 };
    const b = { ...X.defaultLayer('burst', 2), after: 1, event, cueAt: 0.25, delay: 0.1 };
    return X.schedule([a, b])[1]!.delay;
  };
  it('接在別層的開始、結束、走到一半', () => {
    expect(chain('start')).toBeCloseTo(0.6);
    expect(chain('end')).toBeCloseTo(2.6);
    expect(chain('cue')).toBeCloseTo(1.1);
  });
  it('不能接成一圈', () => {
    const layers = [
      { ...X.defaultLayer('drift', 1), after: 2 },
      X.defaultLayer('drift', 2),
      X.defaultLayer('drift', 3),
    ];
    expect(X.wouldLoop(layers, 2, 1)).toBe(true);
    expect(X.wouldLoop(layers, 2, 2)).toBe(true);
    expect(X.wouldLoop(layers, 2, 3)).toBe(false);
  });
  it('變化：快慢固定從 0 到 1，點照時間排', () => {
    const keys = X.tidyKeys([
      { channel: 'glow', at: 0.8, value: 2, ease: 'linear' },
      { channel: 'glow', at: 0.1, value: 0, ease: 'smooth' },
    ]);
    expect(keys.map((k) => k.at)).toEqual([0.1, 0.8]);
    expect(X.curve(keys, 'glow', 0, 1)).toBe(0);
    expect(X.curve(keys, 'glow', 1, 1)).toBe(2);
    expect(X.curve([], 'glow', 0.5, 1)).toBe(1);
  });
});

describe('鏡頭', () => {
  it('畫面上的點和地上的點換過去再換回來是同一點', () => {
    const v = X.viewOf({ ...X.FRONT, pitch: 0.6 }, { span: 300, focus: 80 }, 800, 600);
    const p = X.pick(v, 0.2, -0.3, -20)!;
    const [x, y] = X.project(v, p)!;
    expect(x).toBeCloseTo(0.2, 6);
    expect(y).toBeCloseTo(-0.3, 6);
  });
  it('繞圈、移到另一個角度；循環時頭尾不一樣會提醒', () => {
    const cam = { ...M.LOOK_AT, spin: 1 };
    expect(M.cameraAt(cam, 1).yaw - cam.yaw).toBeCloseTo(Math.PI * 2);
    const to = { ...X.FRONT, zoom: 3, yaw: 1 };
    expect(M.cameraAt({ ...M.LOOK_AT, to }, 1)).toMatchObject({ zoom: 3, yaw: 1 });
    const d = M.initialDoc();
    expect(seams(d)).toBe(false);
    expect(seams({ ...d, camera: cam })).toBe(false);
    expect(seams({ ...d, camera: { ...cam, spin: 0.5 } })).toBe(true);
    expect(turnYaw(Math.PI * 2 + 0.3)).toBeCloseTo(0.3);
  });
});

describe('疊起來', () => {
  it('加進來：照設定放大、延後、往上移、換色；放不下時不動', () => {
    const d = M.initialDoc();
    const before = d.spell.layers.length;
    const part = G.partSpell(C.partOf('silk-bloom'));
    const ids = G.mergeSpell(d.spell, part, { ...R.PLAIN_FIT, scale: 2, start: 1, hue: 120 })!;
    expect(ids).toHaveLength(part.layers.length);
    expect(d.spell.layers).toHaveLength(before + part.layers.length);
    const [a, b] = [part.layers[0]!, M.layerOf(d, ids[0]!)];
    expect(b.radius).toBeCloseTo(a.radius * 2);
    expect(b.delay).toBeCloseTo(a.delay + 1);
    expect(b.color).toBe(G.turnHue(a.color, 120));
    for (;;) if (!G.mergeSpell(d.spell, part, R.PLAIN_FIT)) break;
    expect(d.spell.layers.length).toBeLessThanOrEqual(X.MAX_LAYERS);
    expect(new Set(d.spell.layers.map((l) => l.id)).size).toBe(d.spell.layers.length);
  });
  it('拿掉一層：接在它後面的改成自己開始；最後一層拿不掉', () => {
    const d = M.initialDoc();
    const [a, b] = d.spell.layers;
    b!.after = a!.id;
    b!.event = 'end';
    M.dropLayer(d, a!.id);
    expect(b).toMatchObject({ after: 0, event: 'start' });
    while (d.spell.layers.length > 1) M.dropLayer(d, d.spell.layers[0]!.id);
    M.dropLayer(d, d.spell.layers[0]!.id);
    expect(d.spell.layers).toHaveLength(1);
  });
  it('轉色相：轉一圈回到原本，灰色不變', () => {
    expect(G.turnHue('#808080', 90)).toBe('#808080');
    expect(G.turnHue('#ff0000', 120)).toBe('#00ff00');
  });
});

describe.each(C.SKILLS.map((s) => [s.name, s] as const))('試放 %s', (_, s) => {
  const spell = C.spellOf(s);
  const marks = C.marksOf(s)!;
  const range = K.rangeOf(spell, marks)!;
  it('六段都有；每一種結果從蓄力播到最後都畫得出來', () => {
    expect(marks).toHaveLength(6);
    for (const outcome of R.OUTCOMES) {
      const shot = { hold: 0.8, outcome, cancel: false };
      const total = K.shotLength(marks, shot);
      const acts: string[] = [];
      let most = 0;
      for (let t = 0; t < total; t += 0.05) {
        const beat = K.beatAt(range, marks, shot, t);
        if (beat.act !== acts.at(-1)) acts.push(beat.act);
        const [from, to] = K.spanOf(marks, beat.act);
        expect(beat.time).toBeGreaterThanOrEqual(from);
        expect(beat.time).toBeLessThan(to);
        const v = K.castView(spell, range, X.FRONT, K.aimFor(range, outcome), beat, outcome, 8, 8);
        most = Math.max(most, drawn(spell, beat.time, outcome, { from: v.from }));
      }
      expect(acts).toEqual(['charge', 'release', outcome]);
      expect(most).toBeGreaterThan(0);
    }
  });
  it('指到畫面上的目標，瞄準的點就在那裡', () => {
    const beat = { act: 'charge' as const, time: 0, glow: 1, size: 1, near: 0 };
    for (const outcome of R.OUTCOMES) {
      const home = K.aimFor(range, outcome);
      const { world } = K.castView(spell, range, X.FRONT, home, beat, outcome, 800, 800);
      const [x, y] = X.project(world, home)!;
      const p = K.aimAt(world, range, outcome, x, y);
      p.forEach((v, i) => {
        expect(v).toBeCloseTo(home[i]!, 3);
      });
      for (const far of [-5, 5]) {
        const q = K.aimAt(world, range, outcome, far, far);
        expect(q.every(Number.isFinite)).toBe(true);
        expect(q).toEqual(K.clampAim(range, q, outcome));
      }
    }
  });
  it('蓄力越久越強，蓄滿就不再變', () => {
    const [a, b, c] = [0, range.full, range.full * 3].map((t) => K.powerOf(range, t));
    expect(a!.glow).toBeLessThan(b!.glow);
    expect(b).toEqual(c);
  });
});

describe('聲音', () => {
  /* 假的錄音：每一段都是固定的聲音 */
  const bank = (c: (typeof CLIPS)[number]) =>
    Float32Array.from(
      { length: Math.round(secondsOf(c) * RATE) },
      (_, i) => Math.sin(i * 0.05) / 3,
    );
  it('同樣的設定一定一樣，換配法、換風格就不一樣，差不多一樣大聲', () => {
    const s = C.SKILLS[0]!;
    const [spell, marks] = [C.spellOf(s), C.marksOf(s)];
    const key = (mix: Partial<R.Mix>) =>
      JSON.stringify(score(spell, marks, { ...R.PLAIN_MIX, ...mix }));
    expect(key({})).toBe(key({}));
    expect(key({ take: 1 })).not.toBe(key({}));
    expect(key({ style: 'game' })).not.toBe(key({}));
    const a = mixSpell(bank, spell, marks, R.PLAIN_MIX);
    expect(a.channels[0]).toHaveLength(Math.round(spell.duration * RATE));
    expect(a.channels.every((c) => c.every((v) => Math.abs(v) <= 1))).toBe(true);
    expect(loudness(a.channels as [Float32Array, Float32Array])).toBeGreaterThan(-32);
    expect(loudness(a.channels as [Float32Array, Float32Array])).toBeLessThan(-16);
  });
  it('每一層都配得到聲音；不要聲音、隱藏的層沒有聲音', () => {
    for (const [id, spell] of every)
      for (const l of spell.layers) expect(R.VOICES, id).toContain(autoVoice(spell, l));
    const spell = C.spellOf(C.SHOWS[0]!);
    expect(score(spell, null, R.PLAIN_MIX).length).toBeGreaterThan(0);
    for (const l of spell.layers) l.sound.voice = 'silent';
    expect(score(spell, null, R.PLAIN_MIX)).toHaveLength(0);
  });
  it('招式的每一段各自收尾；試放的聲音和動畫一樣長', () => {
    const d = M.initialDoc();
    M.wear(d, M.fromShow(C.SKILLS[1]!));
    const ready = d as M.SkillDoc & { marks: R.Marks };
    const cuts = cutsOf(d.marks, d.spell.duration);
    expect(cuts.length).toBeGreaterThan(0);
    const n = Math.round(d.spell.duration * RATE);
    const whole = { sampleRate: RATE, channels: [new Float32Array(n).fill(0.5)] };
    for (const speed of [1, 1.5]) {
      const fast = { ...ready, speed };
      const long = Math.ceil((n / speed) | 0);
      const pcm = castSound(fast, { ...whole, channels: [whole.channels[0]!.subarray(0, long)] });
      expect(pcm.channels[0]!.length / RATE).toBeCloseTo(clipOf(fast).duration, 3);
      expect(pcm.channels[0]!.every(Number.isFinite)).toBe(true);
    }
    expect(soundKey(d)).not.toBe(soundKey({ ...d, mix: { ...d.mix, take: 3 } }));
    expect(soundKey(d)).toBe(soundKey({ ...d, width: 100 }));
  });
});

describe('讀檔與存檔', () => {
  it('TsubuNova 的專案檔：圖層、內建的光紋、先後、聲音；做不到的列出來', () => {
    const code = C.PATTERNS.seal!.code;
    const file = {
      name: 'Test',
      seed: 5,
      duration: 3,
      loop: true,
      look: { bloom: 0.5, highlightColor: 0.4 },
      layers: [
        { motion: 'shader', shader: code, life: 2, radius: 50, color: '#ff0000' },
        {
          motion: 'burst',
          trigger: 0,
          event: 'end',
          texture: 'data:',
          sfx: { voice: 'thunder', gain: -3 },
        },
        { motion: 'shader', shader: 'return vec4(red,green,blue,0);', enabled: false },
      ],
    };
    const got = fromTsubu(file, C.patternOfCode)!;
    expect(got).toMatchObject({ name: 'Test', loop: true, marks: null, lost: ['texture'] });
    expect(got.spell.look.hold).toBe(0.4);
    const [a, b, c] = got.spell.layers;
    expect(a).toMatchObject({ pattern: 'seal', code: '', radius: 50 });
    expect(b).toMatchObject({ after: a!.id, event: 'end' });
    expect(c).toMatchObject({ pattern: 'own', on: false });
    expect(got.sounds[1]).toMatchObject({ voice: 'thunder', gain: -3 });
    const d = M.initialDoc();
    M.wear(d, M.fromFile(got, '檔名'));
    expect(d).toMatchObject({ title: 'Test', loop: true, play: 'whole' });
    expect(M.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(fromTsubu({}, C.patternOfCode)).toBeNull();
    expect(fromTsubu({ layers: [{}] }, C.patternOfCode)).toBeNull();
  });
  it('每一份換上去、存了再讀回來都一樣', () => {
    for (const s of SAMPLES) {
      const d = M.initialDoc();
      M.wear(d, structuredClone(s.wear()));
      expect(M.normalize(JSON.parse(JSON.stringify(d))), s.id).toEqual(d);
    }
  });
  it('壞掉的資料整理成可以用的', () => {
    const plain = M.initialDoc();
    expect(M.normalize(null)).toEqual(plain);
    expect(M.normalize({ spell: { layers: [] } })).toEqual(plain);
    const d = M.normalize({
      spell: {
        duration: 'x',
        layers: [
          { id: 3, motion: 'nope', count: 1e9, color: 'red', keys: [{}], after: 99 },
          { id: 3, motion: 'burst', radius: Number.NaN },
        ],
      },
      width: 99999,
      play: 'cast',
      cast: { aim: ['a'], hold: 100 },
      camera: { zoom: 0, to: 5 },
    });
    expect(new Set(d.spell.layers.map((l) => l.id)).size).toBe(2);
    expect(d).toMatchObject({ width: 1920, play: 'whole', cast: { hold: K.MAX_HOLD } });
    for (const u of TIMES) drawn(d.spell, u * d.spell.duration, '壞資料');
    expect(X.schedule(d.spell.layers).every((l) => Number.isFinite(l.delay))).toBe(true);
  });
  it('自己寫的光紋：寫錯時說哪一行', () => {
    expect(X.checkPattern('return vec4(red,green,blue,0);', 'surface')).toBe('');
    expect(X.checkPattern('float a = 1;\nreturn vec4(b,0,0,0);', 'surface')).toMatch(
      /第 2 行.*「b」/,
    );
    expect(X.checkPattern('discard;', 'surface')).not.toBe('');
    expect(X.checkPattern('float a = glow; return vec4(a,a,a,0);', 'surface')).not.toBe('');
  });
});
