/** 從照片做姿勢的對話框（F18）：放照片或用鏡頭拍 → 認出人 → 選哪一個 → 套到人偶上 */
import { Camera, ImageUp, RotateCcw } from 'lucide-react';
import {
  type CSSProperties,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cameraError, closeCamera, openCamera } from '@/core/camera';
import type { PhotoReader } from '@/core/doll/detect';
import { guessPitch, type Person } from '@/core/doll/photo';
import { HAND_MODEL, POSE_MODEL, POSE_MODEL_HEAVY } from '@/core/doll/photoModels';
import {
  Button,
  Dialog,
  DialogClose,
  Field,
  FileDrop,
  Notice,
  Segmented,
  Slider,
  Toggle,
} from '@/ui';
import { ModelDownloadPanel, useModelCache } from '@/ui/ModelDownload';
import { aspectOf, tool } from './model';
import {
  applyPhoto,
  openPicture,
  type Picture,
  type Plan,
  pictureOf,
  planPhoto,
  showPicture,
} from './photo';
import { getStage, patchView, useView } from './session';

declare global {
  interface Window {
    /** 測試用：不下載模型，直接給照片裡的人 */
    __posePeople?: Person[];
  }
}
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const whole: Box = { x: 0, y: 0, w: 1, h: 1 };

/* ---------- 認人 ---------- */

let reader: { key: string; it: Promise<PhotoReader> } | null = null;
const closeReader = () => {
  void reader?.it.then((r) => r.close()).catch(() => undefined);
  reader = null;
};
async function readPeople(
  picture: Picture,
  box: Box,
  heavy: boolean,
  fingers: boolean,
): Promise<Person[]> {
  if (window.__posePeople) return window.__posePeople;
  const key = `${heavy},${fingers}`;
  if (reader?.key !== key) {
    closeReader();
    const { openReader } = await import('@/core/doll/detect');
    reader = {
      key,
      it: openReader(heavy ? POSE_MODEL_HEAVY : POSE_MODEL, fingers ? HAND_MODEL : null),
    };
  }
  const r = await reader.it;
  const { canvas } = picture;
  const part = document.createElement('canvas');
  part.width = Math.max(1, Math.round(canvas.width * box.w));
  part.height = Math.max(1, Math.round(canvas.height * box.h));
  part.getContext('2d')?.drawImage(canvas, -canvas.width * box.x, -canvas.height * box.y);
  return r.read(part).map((p) => ({
    ...p,
    image: p.image.map((s) => ({ ...s, x: box.x + s.x * box.w, y: box.y + s.y * box.h })),
  }));
}

/* ---------- 用鏡頭拍 ---------- */

const WAITS = [3, 5, 10] as const;
function CameraShot({ onShot, onBack }: { onShot: (p: Picture) => void; onBack: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [wait, setWait] = useState<(typeof WAITS)[number]>(5);
  const [left, setLeft] = useState(0);
  useEffect(() => {
    let live = true;
    let stream: MediaStream | null = null;
    setReady(false);
    setError(null);
    openCamera(facing)
      .then(async (s) => {
        stream = s;
        const el = video.current;
        if (!live || !el) return closeCamera(s);
        el.srcObject = s;
        await el.play();
        if (live) setReady(true);
      })
      .catch((e) => {
        if (live) setError(cameraError(e));
      });
    return () => {
      live = false;
      closeCamera(stream);
    };
  }, [facing]);
  const shoot = useCallback(async () => {
    const el = video.current;
    if (!el?.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = el.videoWidth;
    canvas.height = el.videoHeight;
    canvas.getContext('2d')?.drawImage(el, 0, 0);
    onShot(await pictureOf(canvas));
  }, [onShot]);
  useEffect(() => {
    if (!left) return;
    const t = window.setTimeout(() => {
      if (left === 1) void shoot();
      setLeft(left - 1);
    }, 1000);
    return () => window.clearTimeout(t);
  }, [left, shoot]);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {error ? (
        <Notice tone="warning">{error}</Notice>
      ) : (
        <div className="relative overflow-hidden rounded-md bg-black">
          <video
            ref={video}
            playsInline
            muted
            aria-label="鏡頭畫面"
            className={`block max-h-[48dvh] w-full object-contain ${facing === 'user' ? '-scale-x-100' : ''}`}
          />
          <p
            aria-live="assertive"
            className="absolute inset-0 m-0 grid place-items-center text-3xl font-bold text-white"
          >
            {ready ? left || '' : <span className="text-sm font-normal">正在打開鏡頭…</span>}
          </p>
        </div>
      )}
      <Field label="按了以後等幾秒" hint="退後一點，讓全身都在畫面裡。">
        <Segmented
          fullWidth
          value={String(wait)}
          onValueChange={(v) => setWait(Number(v) as (typeof WAITS)[number])}
          options={WAITS.map((v) => ({ value: String(v), label: `${v} 秒` }))}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          icon={<Camera />}
          disabled={!ready || left > 0}
          onClick={() => setLeft(wait)}
        >
          拍一張
        </Button>
        <Button onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')}>
          {facing === 'user' ? '換後面的鏡頭' : '換前面的鏡頭'}
        </Button>
        <Button variant="ghost" onClick={onBack}>
          改用照片
        </Button>
      </div>
    </div>
  );
}

/* ---------- 選人 ---------- */

/** 寬度撐滿，太高時縮到半個畫面以內 */
const fitBox = (aspect: number): CSSProperties => ({
  aspectRatio: String(aspect),
  width: `min(100%, calc(42dvh * ${aspect}))`,
});
const HEAD = 0;
const LINES: readonly (readonly [number, number])[] = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
];
function PersonPicker({
  picture,
  people,
  picked,
  onPick,
  onBox,
}: {
  picture: Picture;
  people: readonly Person[];
  picked: number | 'all';
  onPick: (i: number) => void;
  onBox: (b: Box) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const at = (e: PointerEvent) => {
    const r = root.current!.getBoundingClientRect();
    const c = (v: number) => Math.max(0, Math.min(1, v));
    return { x: c((e.clientX - r.left) / r.width), y: c((e.clientY - r.top) / r.height) };
  };
  const { width, height } = picture.canvas;
  return (
    <div
      ref={root}
      data-testid="photo-pick"
      className="relative mx-auto touch-none cursor-crosshair overflow-hidden rounded-md select-none"
      style={fitBox(width / height)}
      onPointerDown={(e) => {
        if (e.button) return;
        start.current = at(e);
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (!s) return;
        const p = at(e);
        setBox({
          x: Math.min(s.x, p.x),
          y: Math.min(s.y, p.y),
          w: Math.abs(p.x - s.x),
          h: Math.abs(p.y - s.y),
        });
      }}
      onPointerUp={(e) => {
        const b = box;
        const s = start.current;
        start.current = null;
        setBox(null);
        if (b && b.w > 0.06 && b.h > 0.06) return onBox(b);
        /* 點一下：最靠近的人 */
        if (!s || people.length < 2) return;
        const p = at(e);
        const far = people.map((v) =>
          Math.min(
            ...[0, 11, 12, 23, 24].map((i) => Math.hypot(v.image[i]!.x - p.x, v.image[i]!.y - p.y)),
          ),
        );
        onPick(far.indexOf(Math.min(...far)));
      }}
      onPointerCancel={() => {
        start.current = null;
        setBox(null);
      }}
    >
      <img src={picture.url} alt="放進來的照片" draggable={false} className="block size-full" />
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${width} ${height}`}
        className="pointer-events-none absolute inset-0 size-full"
      >
        {people.map((p, i) => {
          const on = picked === 'all' || picked === i;
          const k = Math.max(width, height) / 400;
          const [x, y] = [p.image[HEAD]!.x * width, p.image[HEAD]!.y * height];
          return (
            <g
              // biome-ignore lint/suspicious/noArrayIndexKey: 照片裡的第幾個人
              key={i}
            >
              {/* 底下墊一條深色的，淺色、深色的衣服上都看得到 */}
              {[
                { color: '#1d1b1a', wide: 4 },
                { color: on ? 'var(--accent)' : '#ffffff', wide: 2.2 },
              ].map(({ color, wide }) => (
                <path
                  key={wide}
                  d={LINES.map(([a, b]) =>
                    [a, b]
                      .map((n, j) => {
                        const v = p.image[n]!;
                        return `${j ? 'L' : 'M'}${(v.x * width).toFixed(1)} ${(v.y * height).toFixed(1)}`;
                      })
                      .join(''),
                  ).join('')}
                  fill="none"
                  stroke={color}
                  strokeWidth={wide * k}
                  strokeLinecap="round"
                />
              ))}
              {people.length > 1 && (
                <>
                  <circle
                    cx={x}
                    cy={y}
                    r={10 * k}
                    fill={on ? 'var(--accent)' : '#4a4644'}
                    stroke="#ffffff"
                    strokeWidth={1.4 * k}
                  />
                  <text
                    x={x}
                    y={y}
                    fill={on ? 'var(--accent-contrast)' : '#ffffff'}
                    fontSize={13 * k}
                    fontWeight="bold"
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {i + 1}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>
      {box && (
        <div
          className="pointer-events-none absolute border-2 border-accent bg-accent/15"
          style={{
            left: `${box.x * 100}%`,
            top: `${box.y * 100}%`,
            width: `${box.w * 100}%`,
            height: `${box.h * 100}%`,
          }}
        />
      )}
    </div>
  );
}

/** 套上去會是什麼樣子：人偶疊在淡淡的照片上 */
function PlanPreview({ picture, plan }: { picture: Picture; plan: Plan }) {
  const host = useRef<HTMLDivElement>(null);
  const aspect = aspectOf(plan.aspect);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const stage = getStage();
      if (!stage || !plan.look || !host.current) return;
      const long = 520;
      const doc = { ...tool.now(), figures: plan.figures, things: [], grid: false, shadow: false };
      const names = new Set(plan.posed.map((v) => v.figure));
      const c = stage.shoot({
        kind: 'doll',
        doc,
        figures: plan.figures.filter((f) => names.has(f.id)),
        look: plan.look,
        width: Math.round(aspect >= 1 ? long : long * aspect),
        height: Math.round(aspect >= 1 ? long / aspect : long),
        transparent: true,
      });
      c.className = 'absolute inset-0 size-full opacity-85';
      host.current.replaceChildren(c);
      stage.view.invalidate();
    });
    return () => cancelAnimationFrame(id);
  }, [plan, aspect]);
  return (
    <div
      role="img"
      aria-label="套上去的樣子"
      data-testid="photo-plan"
      className="checker relative mx-auto overflow-hidden rounded-md"
      style={fitBox(aspect)}
    >
      <PictureLayer picture={picture} rect={plan.rect} opacity={55} />
      <div ref={host} />
    </div>
  );
}
/** 照片放在畫面裡的位置 */
export function PictureLayer({
  picture,
  rect,
  opacity,
}: {
  picture: Picture;
  rect: Plan['rect'];
  opacity: number;
}) {
  return (
    <img
      src={picture.url}
      alt=""
      draggable={false}
      data-testid="photo-layer"
      className="absolute max-w-none"
      style={{
        left: `${rect.x * 100}%`,
        top: `${rect.y * 100}%`,
        width: `${rect.w * 100}%`,
        height: `${rect.h * 100}%`,
        opacity: opacity / 100,
      }}
    />
  );
}

/* ---------- 對話框 ---------- */

export function PhotoDialog({
  open,
  onOpenChange,
  returnFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocus: HTMLElement | null;
}) {
  const heavy = useView((s) => s.data.photoHeavy);
  const fingers = useView((s) => s.data.photoFingers);
  const light = useModelCache(POSE_MODEL);
  const big = useModelCache(POSE_MODEL_HEAVY);
  const handModel = useModelCache(HAND_MODEL);
  const body = heavy ? big : light;
  const [camera, setCamera] = useState(false);
  const [picture, setPicture] = useState<Picture | null>(null);
  const [box, setBox] = useState<Box>(whole);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | 'all'>(0);
  const [pitch, setPitch] = useState(0);
  const [proportions, setProportions] = useState(false);
  const used = useRef(false);
  const fake = typeof window !== 'undefined' && !!window.__posePeople;
  const ready =
    fake || (body.state.status === 'ready' && (!fingers || handModel.state.status === 'ready'));

  const take = useCallback((p: Picture) => {
    setCamera(false);
    setBox(whole);
    setPicture((old) => {
      if (old && !used.current) URL.revokeObjectURL(old.url);
      used.current = false;
      return p;
    });
  }, []);
  /* 關掉就把照片與模型放掉；疊在預覽上的那張留著 */
  useEffect(() => {
    if (open) return;
    setCamera(false);
    setPeople(null);
    setError(null);
    setPicture((old) => {
      if (old && !used.current) URL.revokeObjectURL(old.url);
      return null;
    });
    closeReader();
  }, [open]);

  useEffect(() => {
    if (!picture || !ready) return;
    let live = true;
    setPeople(null);
    setError(null);
    /* 先讓「正在找」畫出來，再開始算（會卡住畫面一下） */
    const t = window.setTimeout(() => {
      readPeople(picture, box, heavy, fingers)
        .then((list) => {
          if (!live) return;
          setPeople(list);
          setPicked(0);
          setPitch(list[0] ? guessPitch(list[0]) : 0);
        })
        .catch((e) => {
          closeReader();
          if (live)
            setError(
              (e as Error).message === 'no-simd'
                ? '這個瀏覽器太舊，沒辦法認照片裡的人。更新瀏覽器再試。'
                : '認照片時出錯了。換一張照片，或把模型刪掉重新下載。',
            );
        });
    }, 30);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, [picture, box, ready, heavy, fingers]);

  const picks = useMemo(
    () => (!people?.length ? [] : picked === 'all' ? people : [people[picked]!]),
    [people, picked],
  );
  const plan = useMemo(
    () => (picture && picks.length ? planPhoto(picture, picks, { pitch, proportions }) : null),
    [picture, picks, pitch, proportions],
  );
  const pick = (v: number | 'all') => {
    setPicked(v);
    const p = people?.[v === 'all' ? 0 : v];
    if (p) setPitch(guessPitch(p));
  };
  const drop = (
    <FileDrop
      accept="image/*"
      mine={false}
      clickable
      compact={!!picture}
      label={picture ? '換一張照片' : '把照片拖到這裡'}
      buttonLabel="選照片"
      hint={picture ? undefined : '全身都拍到、手腳沒有被擋住的最準。漫畫、插圖的人多半也認得。'}
      icon={<ImageUp />}
      onFiles={async ([file]) => {
        if (!file) return;
        try {
          take(await openPicture(file));
        } catch {
          setError('打不開這張圖片。');
        }
      }}
    />
  );
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      returnFocus={returnFocus}
      dismissOnOutside={false}
      size="lg"
      title="從照片做姿勢"
      description="照片只在這台裝置上看，不會傳出去，也不會存起來。"
      footer={
        <>
          <DialogClose>取消</DialogClose>
          {picture && (
            <Button
              onClick={() => {
                used.current = true;
                showPicture(picture);
                onOpenChange(false);
              }}
            >
              只疊照片，不改姿勢
            </Button>
          )}
          <Button
            variant="primary"
            disabled={!plan}
            onClick={() => {
              if (!plan || !picture) return;
              used.current = true;
              applyPhoto(picture, plan, pitch);
              onOpenChange(false);
            }}
          >
            用這個姿勢
          </Button>
        </>
      }
    >
      <div className="flex min-w-0 flex-col gap-4">
        {!fake && body.state.status !== 'ready' && (
          <ModelDownloadPanel
            spec={heavy ? POSE_MODEL_HEAVY : POSE_MODEL}
            {...body}
            intro="第一次用要先下載認姿勢的模型。照片在這台裝置上認，不會傳出去。"
          />
        )}
        {!fake && fingers && handModel.state.status !== 'ready' && (
          <ModelDownloadPanel
            spec={HAND_MODEL}
            {...handModel}
            intro="手指也要照照片的話，再下載這一個。"
          />
        )}
        {camera ? (
          <CameraShot onShot={take} onBack={() => setCamera(false)} />
        ) : (
          <>
            {drop}
            <Button icon={<Camera />} className="self-start" onClick={() => setCamera(true)}>
              用鏡頭拍
            </Button>
          </>
        )}
        {error && <Notice tone="danger">{error}</Notice>}
        {picture && !camera && (
          <>
            <div className="grid min-w-0 items-start gap-3 sm:grid-cols-2">
              <PersonPicker
                picture={picture}
                people={people ?? []}
                picked={picked}
                onPick={pick}
                onBox={setBox}
              />
              {plan && <PlanPreview picture={picture} plan={plan} />}
              {ready && !people && !error && (
                <p role="status" className="m-0 grid place-items-center text-sm text-muted">
                  正在找照片裡的人…
                </p>
              )}
              {people && !people.length && (
                <Notice tone="warning">
                  找不到人。在照片上拖一個框，只框住那個人再找一次；或換一張拍得比較清楚的。
                </Notice>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="m-0 min-w-0 flex-1 text-sm text-muted">
                {people && people.length > 1
                  ? '點照片上的人來選。沒找到的人，拖一個框把他框起來。'
                  : '找錯人，就拖一個框把要的人框起來。'}
              </p>
              {box !== whole && (
                <Button size="sm" icon={<RotateCcw />} onClick={() => setBox(whole)}>
                  看整張照片
                </Button>
              )}
            </div>
            {people && people.length > 1 && (
              <Field label="用哪一個人" hint="選「全部」會換掉現在的人偶，站的位置也照照片。">
                <Segmented
                  fullWidth
                  value={String(picked)}
                  onValueChange={(v) => pick(v === 'all' ? 'all' : Number(v))}
                  options={[
                    ...people.map((_, i) => ({ value: String(i), label: `第 ${i + 1} 個` })),
                    { value: 'all', label: '全部' },
                  ]}
                />
              </Field>
            )}
            {plan && (
              <>
                <Field
                  label="從多高的地方拍"
                  hint="0 是平平地拍，正的是從高處往下。人偶看起來往前或往後倒時調這個。"
                >
                  <Slider min={-45} max={80} unit="°" value={pitch} onChange={setPitch} />
                </Field>
                <Field
                  label="肩寬和手腳長短也照照片"
                  hint="關著就用人偶現在的體型。"
                  layout="inline"
                >
                  <Toggle checked={proportions} onCheckedChange={setProportions} />
                </Field>
                {(plan.guessed.legs || plan.guessed.arms) && (
                  <Notice tone="info">
                    {plan.guessed.legs && plan.guessed.arms
                      ? '照片沒拍到手和腳，先擺成站著的樣子，套上去再自己拖。'
                      : plan.guessed.legs
                        ? '照片沒拍到腳，先讓他站直，套上去再自己拖。'
                        : '照片沒拍到手，先讓手垂下來，套上去再自己拖。'}
                  </Notice>
                )}
              </>
            )}
          </>
        )}
        <div className="flex min-w-0 flex-col gap-3 border-t border-border pt-3">
          <Field label="手指也照照片" hint="多下載一個約 8 MB 的模型。" layout="inline">
            <Toggle checked={fingers} onCheckedChange={(v) => patchView({ photoFingers: v })} />
          </Field>
          <Field label="認姿勢的模型" hint="交叉的手腳、側面，大的那個比較準，也比較慢。">
            <Segmented
              fullWidth
              value={heavy ? 'heavy' : 'full'}
              onValueChange={(v) => patchView({ photoHeavy: v === 'heavy' })}
              options={[
                { value: 'full', label: '一般（約 9 MB）' },
                { value: 'heavy', label: '比較準（約 31 MB）' },
              ]}
            />
          </Field>
          {body.state.status === 'ready' && (
            <ModelDownloadPanel spec={heavy ? POSE_MODEL_HEAVY : POSE_MODEL} {...body} />
          )}
        </div>
      </div>
    </Dialog>
  );
}
