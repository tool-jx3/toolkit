/**
 * 錄影帶畫面產生器 2026-12-09：數位攝影在 Worker 裡算（規格 F114、D55）。
 * - 編碼器的 walk（一格一格交出、可以停在中間）和 decode（一次算完）每一格逐位元相同，不管要的順序、停在哪裡；
 * - Worker 那一端（createDigitalEngine，同一個執行緒裡跑）：送回的每一格＝主執行緒算的（planesToRgba(decode)）；
 *   新的要求取代舊的（舊的停在格與格之間、編碼器接著算）；最近的格留複本、擷取依 grabKey 留著；
 * - 主執行緒那一端（DigitalCamera）：快取的上限與釘住、最近的格、正在算的已經包含時不再送、Worker 出錯與結束；
 * - exporter 的 digitalTimes＝實際畫一格時呼叫 digitalShot 的時間（Screen Loop、播放中的層數、GIF 的格）。
 * 「沒用 Worker 時輸出不變」由 vhs-frame-golden.test.ts 守住；瀏覽器裡的預覽、匯出和主執行緒算的逐像素相同在 e2e（vhs-frame-digital.spec.ts）。
 */
import { afterEach, describe, expect, it } from 'vitest';
import { WorkerFailedError } from '@/core/worker';
import {
  buildCodec,
  type CameraGrab,
  type CameraRef,
  planesToRgba,
} from '@/tools/vhs-frame/camera';
import { digitalFrameAt } from '@/tools/vhs-frame/digital';
import { type DigitalBackend, DigitalCamera } from '@/tools/vhs-frame/digitalClient';
import {
  createDigitalEngine,
  type DigitalEvent,
  type DigitalJob,
  type JobStatus,
} from '@/tools/vhs-frame/digitalEngine';
import { digitalTimes, frameSource, renderInto } from '@/tools/vhs-frame/exporter';
import { DIGITAL_PRESETS, type Digital, defaultDigital } from '@/tools/vhs-frame/look';
import { gifFrameTime, heightFor, initialState, type VhsState } from '@/tools/vhs-frame/model';
import { VhsRenderer } from '@/tools/vhs-frame/render';
import { installRecordingDocument } from '../helpers/recordingCanvas';

/* ---------- 擷取與設定 ---------- */

/** 擷取好的畫面（固定種子的漸層＋雜訊；w × h） */
function grabOf(w: number, h: number, withSharp = false): CameraGrab {
  let seed = 12345;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const px = (k: number) => {
    const out = new Uint8ClampedArray(w * k * h * k * 4);
    for (let y = 0; y < h * k; y++)
      for (let x = 0; x < w * k; x++) {
        const o = (y * w * k + x) * 4;
        out[o] = (x * 255) / (w * k) + (rnd() - 0.5) * 60;
        out[o + 1] = (y * 255) / (h * k) + (rnd() - 0.5) * 60;
        out[o + 2] = ((x + y) % 17) * 12 + (rnd() - 0.5) * 30;
        out[o + 3] = 255;
      }
    return out;
  };
  return {
    w,
    h,
    smooth: px(1),
    sharp: withSharp ? px(1) : null,
    thirds: null,
  };
}

const digital = (patch: Partial<Digital>): Digital => ({
  ...defaultDigital(),
  ...DIGITAL_PRESETS.web,
  on: true,
  width: 48,
  ...patch,
});

/** 幾組設定：DCT（關鍵影格、遺失、柔化方塊的邊、datamosh）、方塊色（關鍵影格、遺失）、每一格各自壓縮 */
const SETTINGS: Record<string, Digital> = {
  dct: digital({ keyframe: 10, fps: 10, loss: 30, blockSmooth: 40, quality: 20 }),
  mosh: digital({ ...DIGITAL_PRESETS.mosh, width: 48, keyframe: 5, fps: 10, loss: 10 }),
  video1: digital({
    ...DIGITAL_PRESETS.cdrom,
    codec: 'video1',
    width: 48,
    keyframe: 12,
    fps: 10,
    loss: 40,
    quality: 30,
  }),
  intra: digital({ keyframe: 0, fps: 15, loss: 50, alias: 40 }),
};

const W = 48;
const H = 36;
const grabFor = (d: Digital) => grabOf(W, H, d.alias > 0);

/** 主執行緒的算法（每一格都從新的編碼器算：從關鍵影格算起）→ RGBA */
function reference(d: Digital, n: number): Uint8ClampedArray {
  const codec = buildCodec(grabFor(d), d);
  return planesToRgba(codec.decode(n), W, H);
}

const same = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  a.length === b.length && Array.prototype.every.call(a, (v: number, i: number) => v === b[i]);

/* ---------- 編碼器：walk 和 decode ---------- */

describe('數位攝影的編碼器：walk（一格一格、可以停在中間）和 decode 逐位元相同', () => {
  for (const [name, d] of Object.entries(SETTINGS))
    it(name, () => {
      const refs = new Map<number, Uint8ClampedArray>();
      const ref = (n: number) => {
        let r = refs.get(n);
        if (!r) {
          r = reference(d, n);
          refs.set(n, r);
        }
        return r;
      };
      /* 同一台：跳著要（往前、往回、同一格兩次） */
      const codec = buildCodec(grabFor(d), d);
      for (const n of [5, 3, 9, 9, 2, 14, 13, 21, 0, 17])
        expect(same(planesToRgba(codec.decode(n), W, H), ref(n)), `decode ${n}`).toBe(true);
      /* walk：交出的每一格（output 之後）＝那一格；停在中間、之後接著算或往回 */
      const w = buildCodec(grabFor(d), d);
      const seen: number[] = [];
      for (const [m, p] of w.walk(18)) {
        seen.push(m);
        expect(same(planesToRgba(w.output(p), W, H), ref(m)), `walk 18 → ${m}`).toBe(true);
        if (seen.length === 4) break;
      }
      for (const [m, p] of w.walk(16))
        expect(same(planesToRgba(w.output(p), W, H), ref(m)), `walk 16 → ${m}`).toBe(true);
      const tail = [...w.walk(19)].map(([m, p]) => {
        expect(same(planesToRgba(w.output(p), W, H), ref(m)), `walk 19 → ${m}`).toBe(true);
        return m;
      });
      expect(tail.at(-1)).toBe(19);
      expect(same(planesToRgba(w.decode(7), W, H), ref(7))).toBe(true);
    });

  it('walk 的最後一格一定是要的那一格；同一格再要一次只交出它', () => {
    const d = SETTINGS.dct;
    const c = buildCodec(grabFor(d), d);
    expect([...c.walk(6)].map(([m]) => m)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect([...c.walk(6)].map(([m]) => m)).toEqual([6]);
    expect([...c.walk(8)].map(([m]) => m)).toEqual([7, 8]);
    /* 關鍵影格 10 格一個：第 12 格從第 10 格算起 */
    expect([...c.walk(12)].map(([m]) => m)).toEqual([10, 11, 12]);
    /* 往回：從關鍵影格重算 */
    expect([...c.walk(4)].map(([m]) => m)).toEqual([0, 1, 2, 3, 4]);
    /* 每一格各自壓縮：只有那一格 */
    const i = buildCodec(grabFor(SETTINGS.intra), SETTINGS.intra);
    expect([...i.walk(5)].map(([m]) => m)).toEqual([5]);
  });
});

/* ---------- Worker 那一端 ---------- */

/** 同一個執行緒裡的 Worker：收集事件；pause＝下一個微工作 */
function engine() {
  const events: DigitalEvent[] = [];
  const e = createDigitalEngine(
    (ev) => events.push(ev),
    () => Promise.resolve(),
  );
  return { run: e.run, events };
}

const jobOf = (
  id: number,
  d: Digital,
  targets: number[],
  extra: Partial<DigitalJob> = {},
): DigitalJob => ({
  id,
  key: `k|${JSON.stringify(d)}`,
  grabKey: `g|${d.alias > 0}`,
  grab: grabFor(d),
  d,
  targets,
  keep: 0,
  ...extra,
});

const framesOf = (events: DigitalEvent[], job?: number) =>
  events.filter(
    (e): e is Extract<DigitalEvent, { type: 'frame' }> =>
      e.type === 'frame' && (job === undefined || e.job === job),
  );

describe('數位攝影的 Worker 那一端（createDigitalEngine）', () => {
  it('送回的每一格＝主執行緒算的；途中的格只回報進度，keep 以內的也送畫面', async () => {
    const d = SETTINGS.video1;
    const { run, events } = engine();
    expect(await run(jobOf(1, d, [3, 9], { keep: 2 }))).toBe('done');
    const frames = framesOf(events);
    expect(frames.map((f) => f.n)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    /* 要的（3、9）與最後一格前 2 格以內的（7、8）有畫面 */
    expect(frames.filter((f) => f.shot).map((f) => f.n)).toEqual([3, 7, 8, 9]);
    for (const f of frames.filter((x) => x.shot)) {
      expect(f.shot?.width).toBe(W);
      expect(f.shot?.height).toBe(H);
      expect(same(f.shot?.data ?? [], reference(d, f.n)), `frame ${f.n}`).toBe(true);
    }
    /* 進度：往 3 算時從 0 起；往 9 算時接著從 4 起 */
    expect(frames.find((f) => f.n === 2)).toMatchObject({ target: 3, from: 0 });
    expect(frames.find((f) => f.n === 6)).toMatchObject({ target: 9, from: 4 });
    expect(events.at(-1)).toEqual({ type: 'end', job: 1, status: 'done' });
  });

  it('新的要求取代舊的：舊的停在格與格之間，新的接著算（結果照樣是那一格）', async () => {
    const d = SETTINGS.dct;
    const { run, events } = engine();
    const first = run(jobOf(1, d, [9]));
    /* 第一次跑到第一個 pause 時，第二次就進來了（同一台攝影機、不再給擷取） */
    const second = run(jobOf(2, d, [5], { grab: null }));
    expect(await first).toBe('superseded');
    expect(await second).toBe('done');
    const one = framesOf(events, 1).map((f) => f.n);
    expect(one).toEqual([0]);
    /* 第二次從第 1 格接著算（第 0 格已經算好） */
    const two = framesOf(events, 2);
    expect(two.map((f) => f.n)).toEqual([1, 2, 3, 4, 5]);
    expect(same(two.at(-1)?.shot?.data ?? [], reference(d, 5))).toBe(true);
    expect(events.filter((e) => e.type === 'end')).toEqual(
      expect.arrayContaining([
        { type: 'end', job: 2, status: 'done' },
        { type: 'end', job: 1, status: 'superseded' },
      ]),
    );
  });

  it('最近送出的格留複本：往回要時不必從關鍵影格重算；沒有擷取時回 nograb；換設定時重做編碼器', async () => {
    const d = SETTINGS.video1;
    const { run, events } = engine();
    await run(jobOf(1, d, [6, 8]));
    events.length = 0;
    expect(await run(jobOf(2, d, [6], { grab: null }))).toBe('done');
    expect(framesOf(events)).toEqual([expect.objectContaining({ n: 6, target: 6, from: 6 })]);
    expect(same(framesOf(events)[0].shot?.data ?? [], reference(d, 6))).toBe(true);
    /* 別的擷取（grabKey 不同）沒有給 → nograb */
    expect(await run(jobOf(3, d, [2], { grab: null, grabKey: 'other' }))).toBe('nograb');
    /* 同一個擷取、別的設定：重做編碼器，結果是新的設定的 */
    const d2 = { ...d, quality: 80 };
    events.length = 0;
    expect(await run(jobOf(4, d2, [4], { grab: null }))).toBe('done');
    expect(same(framesOf(events).at(-1)?.shot?.data ?? [], reference(d2, 4))).toBe(true);
  });
});

/* ---------- 主執行緒那一端 ---------- */

const cameraOf = (d: Digital, key = 'cam'): CameraRef => ({
  key: `${key}|${JSON.stringify(d)}`,
  grabKey: `${key}|grab`,
  w: W,
  h: H,
  d,
  grab: () => grabFor(d),
});

/** 同一個執行緒的 Worker（每一格之間讓出一次微工作）；runs 記下送了幾次 */
function inProcess(opts: { fail?: boolean } = {}) {
  const runs: DigitalJob[] = [];
  let closed = 0;
  const make = (onEvent: (e: DigitalEvent) => void): DigitalBackend => {
    const e = createDigitalEngine(
      (ev) => onEvent(ev),
      () => new Promise((r) => setTimeout(r, 0)),
    );
    return {
      run: (job: DigitalJob): Promise<JobStatus> => {
        runs.push(job);
        if (opts.fail) return Promise.reject(new WorkerFailedError());
        return e.run(job);
      },
      close: () => {
        closed++;
      },
    };
  };
  return { make, runs, closed: () => closed };
}

describe('數位攝影的主執行緒那一端（DigitalCamera）', () => {
  const opened: DigitalCamera[] = [];
  afterEach(() => {
    for (const c of opened) c.close();
    opened.length = 0;
  });
  const open = (make: ConstructorParameters<typeof DigitalCamera>[0], cap?: number) => {
    const c = new DigitalCamera(make, cap);
    opened.push(c);
    return c;
  };

  it('fetch：等到要的格都有；送回來的格＝主執行緒算的；第二次直接從快取拿', async () => {
    const d = SETTINGS.dct;
    const be = inProcess();
    const cam = open(be.make);
    const ref = cameraOf(d);
    const shots = await cam.fetch(ref, [4, 2, 4]);
    expect([...shots.keys()].sort()).toEqual([2, 4]);
    for (const [n, s] of shots) expect(same(s.data, reference(d, n)), `frame ${n}`).toBe(true);
    expect(be.runs).toHaveLength(1);
    /* 擷取只送一次（同一個 grabKey） */
    expect(be.runs[0].grab).not.toBeNull();
    expect(cam.request(ref, [2, 4])).toBe(true);
    await cam.fetch({ ...ref, key: `${ref.key}|q`, d: { ...d, quality: 70 } }, [1]);
    expect(be.runs).toHaveLength(2);
    expect(be.runs[1].grab).toBeNull();
  });

  it('request：正在算的已經包含要的格時不再送；新的格才送（取代舊的）；ahead 多要後面幾格', async () => {
    const d = SETTINGS.video1;
    const be = inProcess();
    const cam = open(be.make);
    const ref = cameraOf(d);
    expect(cam.request(ref, [6], { ahead: 3 })).toBe(false);
    expect(be.runs.map((j) => j.targets)).toEqual([[6, 7, 8, 9]]);
    expect(cam.working).toBe(true);
    /* 還在算：要 7（已經包含、ahead 也夠）→ 不送 */
    expect(cam.request(ref, [7], { ahead: 3 })).toBe(false);
    expect(be.runs).toHaveLength(1);
    /* 要 11：送新的一次 */
    cam.request(ref, [11]);
    expect(be.runs.map((j) => j.targets)).toEqual([[6, 7, 8, 9], [11]]);
    const shots = await cam.wait(ref, [11]);
    expect(same(shots.get(11)?.data ?? [], reference(d, 11))).toBe(true);
    await new Promise((r) => setTimeout(r, 20));
    expect(cam.working).toBe(false);
  });

  it('快取的上限：最久沒用的先丟，目前要的（釘住）與正在等的不丟；nearest 找同一台最近的一格', async () => {
    const d = SETTINGS.dct;
    const frame = W * H * 4;
    const be = inProcess();
    const cam = open(be.make, frame * 3);
    const ref = cameraOf(d);
    /* keep 0：只送要的；釘住 0 */
    cam.request(ref, [0], { keep: 0 });
    await cam.wait(ref, [0]);
    for (const n of [1, 2, 3]) await cam.fetch(ref, [n]);
    /* 第 3 格放進來時超過上限：丟最久沒用的第 1 格（第 0 格釘住） */
    expect([0, 1, 2, 3].map((n) => cam.has(ref.key, n))).toEqual([true, false, true, true]);
    expect(cam.size.bytes).toBeLessThanOrEqual(frame * 3);
    /* 正在等的格不丟：一次等四格時暫時超過上限 */
    await cam.fetch(ref, [4, 5, 6, 7]);
    expect(cam.size.frames).toBe(5);
    /* 最近的一格：前面的優先；沒有同一台的就是最後收到的那一格 */
    expect(cam.nearest(ref.key, 9)).toBe(cam.frame(ref.key, 7));
    expect(cam.nearest(ref.key, 5)).toBe(cam.frame(ref.key, 5));
    expect(cam.nearest('別台', 1)).toBe(cam.frame(ref.key, 7));
    /* 預設的 keep：大約半個快取（這裡 1 格）：往 8 算的途中第 7 格也送回來 */
    cam.request(ref, [8]);
    await cam.wait(ref, [8]);
    await new Promise((r) => setTimeout(r, 20));
    expect(cam.has(ref.key, 7)).toBe(true);
  });

  it('Worker 出錯：broken、正在等的以 WorkerFailedError 結束；結束（close）時正在等的以取消結束；取消的 signal', async () => {
    const d = SETTINGS.dct;
    const bad = open(inProcess({ fail: true }).make);
    await expect(bad.fetch(cameraOf(d), [3])).rejects.toBeInstanceOf(WorkerFailedError);
    expect(bad.broken).toBe(true);
    await expect(bad.wait(cameraOf(d), [1])).rejects.toBeInstanceOf(WorkerFailedError);

    const be = inProcess();
    const cam = new DigitalCamera(be.make);
    const p = cam.fetch(cameraOf(d), [15]);
    cam.close();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
    expect(be.closed()).toBe(1);

    const cam2 = open(inProcess().make);
    const ac = new AbortController();
    const q = cam2.fetch(cameraOf(d), [15], ac.signal);
    ac.abort();
    await expect(q).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('開不了 Worker：broken（呼叫端改在主執行緒算）', () => {
    const cam = open(() => null);
    expect(cam.broken).toBe(true);
    expect(cam.request(cameraOf(SETTINGS.dct), [1])).toBe(false);
  });
});

/* ---------- 一格要哪幾個時間（digitalTimes）＝實際呼叫 digitalShot 的時間 ---------- */

describe('digitalTimes＝畫一格時實際用到的數位攝影的時間', () => {
  const photo = { width: 800, height: 600 } as unknown as CanvasImageSource;
  const stateOf = (patch: Partial<VhsState>): VhsState => ({
    ...initialState(),
    photo: { id: 'p', name: 'p.png', width: 800, height: 600 },
    digital: digital({ width: 160, keyframe: 0, fps: 12 }),
    ...patch,
  });

  const record = (s: VhsState, t: number, opts: { draft?: boolean; gif?: number } = {}) => {
    const restore = installRecordingDocument();
    try {
      const r = new VhsRenderer();
      const seen: number[] = [];
      const shot = r.digitalShot.bind(r);
      r.digitalShot = (...a: Parameters<VhsRenderer['digitalShot']>) => {
        seen.push(a[6]);
        return shot(...a);
      };
      const out = r.canvas('test-out', 320, heightFor(320, s.aspect));
      renderInto(
        r,
        out,
        s,
        { ...frameSource(r, s, photo, 320), draft: opts.draft },
        opts.gif === undefined ? t : gifFrameTime(opts.gif),
        opts.gif,
      );
      return seen;
    } finally {
      restore();
    }
  };
  const want = (s: VhsState, t: number, draft = false) => digitalTimes(s, t, draft).map((x) => x.t);

  it('沒有 Screen Loop：這一格的時間', () => {
    const s = stateOf({});
    expect(record(s, 2.375)).toEqual(want(s, 2.375));
    expect(want(s, 2.375)).toEqual([2.375]);
    expect(digitalTimes({ ...s, digital: { ...s.digital, on: false } }, 1)).toEqual([]);
    expect(digitalTimes({ ...s, photo: null }, 1)).toEqual([]);
  });

  it('Screen Loop：場景（這一格）＋最裡面一層（早 層數 × 0.09 秒，早於 0 從動畫的最後接回來）；播放中最多 3 層', () => {
    const s = stateOf({ loop: { ...initialState().loop, on: true, depth: 6 } });
    for (const t of [0, 0.2, 1.5])
      for (const draft of [false, true]) {
        const got = record(s, t, { draft });
        expect(got, `t ${t} draft ${draft}`).toEqual(want(s, t, draft));
        expect(got).toHaveLength(2);
      }
    expect(want(s, 1.5)[1]).toBeCloseTo(1.5 - 6 * 0.09, 9);
    expect(want(s, 1.5, true)[1]).toBeCloseTo(1.5 - 3 * 0.09, 9);
    /* GIF 的第 1 格：裡面一層接到動畫的最後 */
    const g = record(s, 0, { gif: 1 });
    expect(g).toEqual(want(s, gifFrameTime(1)));
    expect(g[1]).toBeGreaterThan(1);
    /* 換成第幾格 */
    expect(g.map((t) => digitalFrameAt(t, 12))).toEqual(
      want(s, gifFrameTime(1)).map((t) => digitalFrameAt(t, 12)),
    );
  });
});
