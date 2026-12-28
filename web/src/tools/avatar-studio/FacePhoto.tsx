/** 從照片對臉型：照片只留在這一頁的記憶體裡，認特徵點、算滑桿都在這台裝置上。 */
import { ImageUp } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadImage } from '@/core/image';
import type { FacePoint, FaceReader } from '@/core/vision/face';
import { FACE_LANDMARKER_MODEL } from '@/core/vision/faceModel';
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
import { tool } from './model';
import { type HeadLook, headReady, headShot } from './real/headShot';
import { exaggerate, type Match, matchFace, skinFrom } from './real/match';
import type { RealSizes } from './real/sizes';
import { realBytes, useReal } from './real/store';
import { RealTable } from './real/table';

declare global {
  interface Window {
    /** 測試用：不下載模型，直接給照片裡的臉 */
    __avatarFaces?: FacePoint[][];
  }
}
const LONG = 1600;
/** 縮小、轉正的照片 */
async function openPhoto(file: Blob): Promise<HTMLCanvasElement> {
  const image = await loadImage(file);
  const k = Math.min(1, LONG / Math.max(image.width, image.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(image.width * k));
  c.height = Math.max(1, Math.round(image.height * k));
  c.getContext('2d', { willReadFrequently: true })?.drawImage(image, 0, 0, c.width, c.height);
  image.close();
  return c;
}

let reader: Promise<FaceReader> | null = null;
const closeReader = () => {
  void reader?.then((r) => r.close()).catch(() => undefined);
  reader = null;
};
async function readFaces(photo: HTMLCanvasElement): Promise<FacePoint[][]> {
  if (window.__avatarFaces) return window.__avatarFaces;
  reader ??= import('@/core/vision/face').then((m) => m.openFaceReader(FACE_LANDMARKER_MODEL));
  return (await reader).read(photo);
}

/** 照片裡臉的這一塊（正方形，畫進 px 大的圖） */
function FaceCrop({ photo, face }: { photo: HTMLCanvasElement; face: readonly FacePoint[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext('2d');
    if (!g) return;
    const { width: w, height: h } = photo;
    const xs = face.map((p) => p.x * w);
    const ys = face.map((p) => p.y * h);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const size = Math.max(x1 - x0, y1 - y0) * 1.65;
    const N = g.canvas.width;
    g.fillStyle = '#c9ced6';
    g.fillRect(0, 0, N, N);
    const k = N / size;
    g.setTransform(k, 0, 0, k, N / 2 - ((x0 + x1) / 2) * k, N * 0.54 - ((y0 + y1) / 2) * k);
    g.drawImage(photo, 0, 0);
    g.fillStyle = '#00d5ff';
    for (const p of face) {
      g.beginPath();
      g.arc(p.x * w, p.y * h, size / 420, 0, Math.PI * 2);
      g.fill();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }, [photo, face]);
  return (
    <canvas
      ref={ref}
      width={480}
      height={480}
      role="img"
      aria-label="照片裡的臉"
      className="block aspect-square w-full rounded-md"
    />
  );
}
/** 對出來的臉，轉到和照片一樣的角度 */
function Result({ table, sizes, look }: { table: RealTable; sizes: RealSizes; look: HeadLook }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pictures = useReal((s) => s.pictures);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 圖讀好了要再畫一次
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (!headReady(sizes, look)) return;
      const g = ref.current?.getContext('2d');
      g?.drawImage(headShot(table, sizes, 480, look).canvas, 0, 0);
      ref.current?.setAttribute('data-drawn', 'true');
    }, 60);
    return () => window.clearTimeout(id);
  }, [table, sizes, look, pictures]);
  return (
    <canvas
      ref={ref}
      width={480}
      height={480}
      role="img"
      aria-label="對出來的臉"
      className="block aspect-square w-full rounded-md bg-surface-2"
    />
  );
}

export default function FacePhoto({
  onClose,
  returnFocus,
}: {
  onClose: () => void;
  returnFocus: HTMLElement | null;
}) {
  const model = useModelCache(FACE_LANDMARKER_MODEL);
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const [faces, setFaces] = useState<FacePoint[][] | null>(null);
  const [picked, setPicked] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [strength, setStrength] = useState(100);
  const [colour, setColour] = useState(false);
  const now = tool.use((d) => d.now);
  const table = useMemo(() => {
    const bytes = realBytes();
    return bytes && new RealTable(bytes);
  }, []);
  const ready = !!window.__avatarFaces || model.state.status === 'ready';
  useEffect(() => closeReader, []);
  useEffect(() => {
    if (!photo || !ready) return;
    let live = true;
    setFaces(null);
    setError(null);
    /* 先讓「正在找」畫出來，再開始算（會卡住畫面一下） */
    const id = window.setTimeout(() => {
      readFaces(photo).then(
        (list) => {
          if (!live) return;
          setFaces(list);
          setPicked(0);
        },
        (e: Error) => {
          closeReader();
          if (live)
            setError(
              e.message === 'no-simd'
                ? '這個瀏覽器太舊，沒辦法認照片裡的臉。更新瀏覽器再試。'
                : '認照片時出錯了。換一張照片，或把模型刪掉重新下載。',
            );
        },
      );
    }, 30);
    return () => {
      live = false;
      window.clearTimeout(id);
    };
  }, [photo, ready]);

  const face = faces?.[picked];
  const { sizes: from } = now.loaded.real;
  const match = useMemo<Match | null>(
    () => (table && photo && face ? matchFace(table, face, photo.width, photo.height, from) : null),
    [table, photo, face, from],
  );
  const sizes = useMemo(() => match && exaggerate(match.sizes, strength), [match, strength]);
  const skin = useMemo(() => (photo && face ? skinFrom(photo, face) : ''), [photo, face]);
  const { ownSkin, ownEyes } = now.loaded;
  const { brow, lash } = now.loaded.real;
  const { hue } = now;
  const look = useMemo<HeadLook>(
    () => ({
      skin: colour ? skin : ownSkin ? '' : hue.skin,
      iris: ownEyes ? undefined : [hue.eyeTop, hue.eyeLow],
      brow,
      lash,
      hair: hue.brow,
      turn: match?.turn,
    }),
    [colour, skin, ownSkin, ownEyes, hue, brow, lash, match],
  );
  const take = useCallback(async ([file]: readonly File[]) => {
    if (!file) return;
    try {
      setError(null);
      setPhoto(await openPhoto(file));
    } catch {
      setError('打不開這張圖片。');
    }
  }, []);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      returnFocus={returnFocus}
      dismissOnOutside={false}
      size="lg"
      title="從照片對臉型"
      description="照片只在這台裝置上看，不會傳出去，也不會存起來。"
      footer={
        <>
          <DialogClose>取消</DialogClose>
          <Button
            variant="primary"
            disabled={!sizes}
            onClick={() => {
              if (!sizes) return;
              tool.edit((d) => {
                d.now.loaded.real.sizes = structuredClone(sizes);
                if (colour && skin) {
                  d.now.hue.skin = skin;
                  d.now.loaded.ownSkin = false;
                }
              });
              onClose();
            }}
          >
            用這張臉
          </Button>
        </>
      }
    >
      <div className="flex min-w-0 flex-col gap-4">
        {ready ? null : (
          <ModelDownloadPanel
            spec={FACE_LANDMARKER_MODEL}
            {...model}
            intro="第一次用要先下載認臉的模型。照片在這台裝置上認，不會傳出去。"
          />
        )}
        <FileDrop
          accept="image/*"
          mine={false}
          clickable
          compact={!!photo}
          label={photo ? '換一張照片' : '把照片拖到這裡'}
          buttonLabel="選照片"
          hint={
            photo ? undefined : '臉朝正面、沒有表情、瀏海和眼鏡沒有擋住的最準。畫的人物多半也認得。'
          }
          icon={<ImageUp />}
          onFiles={(files) => void take(files)}
        />
        {error ? <Notice tone="danger">{error}</Notice> : null}
        {photo && ready && !faces && !error ? (
          <p role="status" className="m-0 text-sm text-muted">
            正在找照片裡的臉…
          </p>
        ) : null}
        {faces && !faces.length ? (
          <Notice tone="warning">找不到臉。換一張臉比較大、比較清楚的照片。</Notice>
        ) : null}
        {faces && faces.length > 1 ? (
          <Field label="用哪一張臉">
            <Segmented
              fullWidth
              value={String(picked)}
              onValueChange={(v) => setPicked(Number(v))}
              options={faces.map((_, i) => ({ value: String(i), label: `第 ${i + 1} 張` }))}
            />
          </Field>
        ) : null}
        {table && photo && face && sizes ? (
          <>
            <div className="grid min-w-0 grid-cols-2 gap-3">
              <FaceCrop photo={photo} face={face} />
              <Result table={table} sizes={sizes} look={look} />
            </div>
            <Field label="像照片的程度" hint="覺得特色不夠明顯就往右。">
              <Slider min={0} max={200} step={5} unit="%" value={strength} onChange={setStrength} />
            </Field>
            <Field label="膚色也照照片" hint="照片偏暗、偏黃時，膚色也會跟著。" layout="inline">
              <Toggle checked={colour} onCheckedChange={setColour} />
            </Field>
            <p className="m-0 text-sm text-muted">
              性別、年齡、長相用你在「身體」選好的，先選接近的，對出來會更像。用了之後還可以拉滑桿修。
            </p>
          </>
        ) : null}
        {model.state.status === 'ready' ? (
          <div className="border-t border-border pt-3">
            <ModelDownloadPanel spec={FACE_LANDMARKER_MODEL} {...model} />
          </div>
        ) : null}
      </div>
    </Dialog>
  );
}
