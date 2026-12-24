/** 預覽：3D 畫面（轉動、拖曳配料）、圖卡、展示架。 */
import { Minus, Orbit, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Picture } from '@/core/vector';
import { Button, IconButton, Notice, useToast } from '@/ui';
import { PictureStage } from '@/ui/DocToolShell';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { Viewport3D } from '@/ui/Viewport3D';
import { CARD, cardPicture } from './cards';
import { buildAt, portraitOf, setGiveBack, shootCard, shootNext, signOf } from './exporting';
import { aspectOf, imageIds, type ParfaitDoc, tool } from './model';
import {
  getStage,
  lease,
  loadPictures,
  patchView,
  pictureOf,
  setStage,
  useView,
  viewNow,
} from './session';
import { shelfPicture } from './shelf';
import { type Callouts, HOME, ParfaitStage } from './stage';
import { S } from './strings';

/** 自動轉一圈幾秒 */
const TURN_SECONDS = 26;
export type Shown = 'cup' | 'card' | 'shelf';
export const shownNow = (v: { tab: string; output: string }): Shown => {
  const what = v.tab === 'output' ? v.output : v.tab;
  return what === 'card' ? 'card' : what === 'shelf' ? 'shelf' : 'cup';
};

/** 用到的字型與圖片讀好了幾次（變了就重畫） */
export function useReady(): number {
  const recipe = tool.use((d) => d.recipe);
  const shelf = tool.use((d) => d.shelf);
  const hand = tool.use((d) => d.hand);
  const [loaded, setLoaded] = useState(0);
  const tops = useMemo(
    () => [recipe, ...shelf].flatMap((r) => r.tops.filter((t) => t.text)),
    [recipe, shelf],
  );
  const text = useMemo(
    () =>
      [recipe, ...shelf].map((r) => `${r.name}${r.note}${r.from}${r.price}`).join('') +
      tops.map((t) => t.text).join(''),
    [recipe, shelf, tops],
  );
  const faces = useMemo(() => {
    const all = [hand, ...tops.map((t) => t.font)].filter((f) => f.source === 'google');
    return [
      ...new Map(
        all.map((f) => [`${f.family}${f.weight}`, [f.family, f.weight] as const]),
      ).values(),
    ];
  }, [hand, tops]);
  const fonts = usePictureFonts(faces, text);
  const ids = tool.use((d) => imageIds(d).join('|'));
  useEffect(() => {
    if (!ids) return;
    let live = true;
    void loadPictures(ids.split('|')).then((fresh) => {
      if (live && fresh) setLoaded((n) => n + 1);
    });
    return () => {
      live = false;
    };
  }, [ids]);
  return fonts + loaded * 1000;
}

/** 圖卡：設定或角度變了，停一下再重拍 */
export function useCard(active: boolean, ready: number, stage: ParfaitStage | null): Picture {
  const d = tool.use((v) => v);
  const look = useView((s) => s.data.look);
  const [shot, setShot] = useState<{
    photo: HTMLCanvasElement;
    marks: Callouts;
    card: ParfaitDoc['card'];
  } | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 角度變了也要重拍
  useEffect(() => {
    if (!active || !stage) return;
    const t = window.setTimeout(() => {
      if (getStage() === stage && !lease.busy)
        setShot({ ...shootCard(stage, d, ready), card: d.card });
    }, 120);
    return () => window.clearTimeout(t);
  }, [active, d, ready, look, stage]);
  return useMemo(() => {
    const fit = shot?.card === d.card ? shot : null;
    return cardPicture({
      recipe: d.recipe,
      style: d.card,
      color: d.cardColor,
      labels: d.cardLabels,
      hand: d.hand,
      back1: d.back1,
      back2: d.back2,
      photo: fit?.photo ?? null,
      marks: fit?.marks ?? null,
    });
  }, [d, shot]);
}
/** 展示架：一杯一杯慢慢拍 */
export function useShelf(
  active: boolean,
  ready: number,
  stage: ParfaitStage | null,
): { picture: Picture; left: number } {
  const d = tool.use((v) => v);
  const [tick, setTick] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 拍完一杯（tick）接著拍下一杯
  useEffect(() => {
    if (!active || !stage) return;
    const t = window.setTimeout(() => {
      if (getStage() === stage && !lease.busy && shootNext(stage, d, ready)) setTick((n) => n + 1);
    }, 20);
    return () => window.clearTimeout(t);
  }, [active, d, ready, stage, tick]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝又拍好一杯
  return useMemo(
    () => ({
      picture: shelfPicture(d, (c) => portraitOf(c, d, ready)),
      left: d.shelf.filter((c) => !portraitOf(c, d, ready)).length,
    }),
    [d, ready, tick],
  );
}

export function Preview({
  shown,
  card,
  shelf,
  ready,
  onStage,
}: {
  shown: Shown;
  card: Picture;
  shelf: { picture: Picture; left: number };
  ready: number;
  onStage: (s: ParfaitStage | null) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const d = tool.use((v) => v);
  const view = useView((s) => s.data);
  const toast = useToast();
  const [webgl, setWebgl] = useState(true);
  const [round, setRound] = useState(0);
  /** 正在播放「調製過程」 */
  const [playing, setPlaying] = useState(false);
  const clock = useRef(0);
  const away = useRef(shown !== 'cup');
  away.current = shown !== 'cup';
  const fresh = useRef({ ready, playing });
  fresh.current = { ready, playing };

  /** 把畫面調回預覽的樣子 */
  const refresh = useCallback(() => {
    const stage = getStage();
    const el = canvas.current;
    if (!stage || !el) return;
    const r = el.getBoundingClientRect();
    if (r.width < 2) return;
    const k = Math.min(
      Math.min(2, window.devicePixelRatio || 1),
      1500 / Math.max(r.width, r.height),
    );
    const doc = tool.now();
    stage.resize(Math.round(r.width * k), Math.round(r.height * k));
    stage.update(doc.recipe, doc, signOf(doc), fresh.current.ready);
    stage.setBuild(null);
    stage.setSpin(0);
    stage.setLook(viewNow().look);
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: round 只用來重做一次
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let stage: ParfaitStage;
    try {
      stage = new ParfaitStage(el);
    } catch {
      setWebgl(false);
      return;
    }
    stage.pictures = pictureOf;
    setStage(stage);
    onStage(stage);
    setGiveBack(refresh);
    const lost = (e: Event) => e.preventDefault();
    const back = () => setRound((n) => n + 1);
    el.addEventListener('webglcontextlost', lost);
    el.addEventListener('webglcontextrestored', back);
    let timer = 0;
    stage.onLook = (look) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => patchView({ look }), 250);
    };
    const watch = new ResizeObserver(() => {
      if (!lease.busy && !away.current) refresh();
    });
    watch.observe(el);
    refresh();
    let frames = 0;
    let total = 0;
    let spun = 0;
    const off = stage.view.onFrame((dt) => {
      if (lease.busy || away.current) return false;
      const now = tool.now();
      if (fresh.current.playing) {
        clock.current += dt / now.seconds;
        if (clock.current >= 1) {
          clock.current = 0;
          setPlaying(false);
          stage.setBuild(null);
          return true;
        }
        stage.setBuild(buildAt({ move: 'build' }, clock.current));
        return true;
      }
      if (!viewNow().spin) {
        if (spun) {
          /* 停下來時，角度接著現在看到的 */
          const look = viewNow().look;
          patchView({ look: { ...look, yaw: ((look.yaw + spun + 540) % 360) - 180 } });
          stage.setSpin(0);
          stage.setLook(viewNow().look);
          spun = 0;
        }
        return false;
      }
      spun = (spun + (dt * 360) / TURN_SECONDS) % 360;
      stage.setSpin(spun);
      stage.setPhase((spun / 90) % 1);
      if (frames >= 0 && ++frames > 4) {
        total += dt;
        if (frames === 20) {
          if (total / 16 > 0.13) {
            patchView({ spin: false });
            toast({ title: S.slow });
          }
          frames = -1;
        }
      }
      return true;
    });
    stage.view.start();
    return () => {
      window.clearTimeout(timer);
      off();
      watch.disconnect();
      el.removeEventListener('webglcontextlost', lost);
      el.removeEventListener('webglcontextrestored', back);
      setGiveBack(null);
      setStage(null);
      onStage(null);
      stage.dispose();
    };
  }, [toast, round, refresh, onStage]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: 文件、字型、圖片或畫面回來時都要更新
  useEffect(() => {
    if (shown === 'cup' && !lease.busy) refresh();
  }, [d, ready, shown, refresh, round]);

  /* ---------- 拖曳配料 ---------- */
  const held = useRef<{
    id: number;
    top: string;
    x: number;
    y: number;
    at: { x: number; z: number };
    moved: boolean;
  } | null>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    const stage = getStage();
    if (!stage || e.button !== 0) return;
    press.current = { x: e.clientX, y: e.clientY };
    const id = stage.pick(e.clientX, e.clientY);
    const t = tool.now().recipe.tops.find((v) => v.id === id);
    if (!t) return;
    /* 轉動中的畫面先停下來 */
    if (viewNow().spin) patchView({ spin: false });
    const a = (t.angle * Math.PI) / 180;
    const r = (t.reach / 100) * stage.mouth;
    held.current = {
      id: e.pointerId,
      top: t.id,
      x: e.clientX,
      y: e.clientY,
      at: { x: Math.sin(a) * r, z: Math.cos(a) * r },
      moved: false,
    };
    stage.view.controls.enabled = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    tool.gesture.begin();
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const h = held.current;
    const stage = getStage();
    if (!stage) return;
    if (!h) {
      if (e.pointerType === 'mouse' && !e.buttons)
        e.currentTarget.style.cursor = stage.pick(e.clientX, e.clientY) ? 'grab' : '';
      return;
    }
    if (h.id !== e.pointerId) return;
    if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 4) return;
    h.moved = true;
    const by = stage.shift(e.clientX - h.x, e.clientY - h.y);
    const [x, z] = [h.at.x + by.x, h.at.z + by.z];
    tool.edit((doc) => {
      const t = doc.recipe.tops.find((v) => v.id === h.top);
      if (!t) return;
      t.angle = Math.round((Math.atan2(x, z) * 180) / Math.PI);
      t.reach = Math.round(Math.min(130, (Math.hypot(x, z) / stage.mouth) * 100));
    });
  };
  const up = () => {
    const h = held.current;
    press.current = null;
    if (!h) return;
    held.current = null;
    const stage = getStage();
    if (stage) stage.view.controls.enabled = true;
    tool.gesture.commit();
    patchView({ tab: 'tops', top: h.top });
  };
  const turn = (yaw: number, pitch: number, zoom = 1) => {
    const stage = getStage();
    if (!stage) return;
    const l = stage.getLook();
    const look = {
      yaw: ((l.yaw + yaw + 540) % 360) - 180,
      pitch: Math.max(-2, Math.min(75, l.pitch + pitch)),
      zoom: Math.max(0.5, Math.min(5, l.zoom * zoom)),
    };
    stage.setLook(look);
    patchView({ look });
  };
  const keys = (e: KeyboardEvent) => {
    const act = {
      ArrowLeft: () => turn(-10, 0),
      ArrowRight: () => turn(10, 0),
      ArrowUp: () => turn(0, 6),
      ArrowDown: () => turn(0, -6),
      '+': () => turn(0, 0, 1.2),
      '=': () => turn(0, 0, 1.2),
      '-': () => turn(0, 0, 1 / 1.2),
    }[e.key];
    if (!act || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    act();
  };
  if (!webgl) return <Notice tone="danger">{S.noWebgl}</Notice>;
  const size = CARD[d.card];
  return (
    <>
      <div hidden={shown !== 'cup'}>
        <Viewport3D
          canvasRef={canvas}
          aspect={aspectOf(d.aspect)}
          background={null}
          maxViewportHeight="min(76dvh, 800px)"
          canvasLabel="芭菲的 3D 預覽：拖曳轉動，拖曳配料可以搬位置"
          canvasProps={{
            tabIndex: 0,
            'data-testid': 'parfait-canvas',
            onKeyDown: keys,
            onPointerDown: down,
            onPointerMove: move,
            onPointerUp: up,
            onPointerCancel: up,
          }}
          toolbar={
            <>
              <Button
                size="sm"
                icon={playing ? <Pause /> : <Play />}
                onClick={() => {
                  clock.current = 0;
                  if (playing) getStage()?.setBuild(null);
                  setPlaying(!playing);
                }}
              >
                {playing ? '看做好的' : '播放調製過程'}
              </Button>
              <Button
                size="sm"
                icon={<Orbit />}
                pressed={view.spin}
                onClick={() => patchView({ spin: !view.spin })}
              >
                自動轉
              </Button>
              <span className="flex-1" />
              <IconButton
                size="sm"
                label="拉遠"
                icon={<Minus />}
                onClick={() => turn(0, 0, 1 / 1.25)}
              />
              <IconButton size="sm" label="拉近" icon={<Plus />} onClick={() => turn(0, 0, 1.25)} />
              <IconButton
                size="sm"
                label="回到原本的角度"
                icon={<RotateCcw />}
                onClick={() => {
                  getStage()?.setLook(HOME);
                  patchView({ look: HOME });
                }}
              />
            </>
          }
          footer={
            <p className="m-0 text-xs text-muted">
              拖曳配料可以搬位置（往上推＝往後面放），拖曳其他地方轉動，滾輪或兩指縮放。
            </p>
          }
        />
      </div>
      {shown === 'card' ? (
        <PictureStage
          picture={card}
          label={`${d.recipe.name || '芭菲'}的圖卡，${size.w} × ${size.h}`}
          testId="parfait-card"
        />
      ) : null}
      {shown === 'shelf' ? (
        <div className="flex min-w-0 flex-col gap-2">
          <PictureStage picture={shelf.picture} label="展示架" testId="parfait-shelf" />
          {shelf.left ? (
            <p role="status" className="m-0 text-sm text-muted">
              正在擺上架子，還有 {shelf.left} 杯。
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
