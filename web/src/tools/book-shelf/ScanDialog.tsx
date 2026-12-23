/** 掃條碼：開鏡頭一本接一本掃，或選一張條碼的照片。畫面只在這台裝置上讀 */
import { ImageUp } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { decodeEan13 } from '@/core/barcode';
import { pickFiles } from '@/core/files';
import { Button, Dialog, DialogClose, Notice, Segmented } from '@/ui';
import { addOne } from './actions';
import { MAX_BOOKS, nameOf, readIsbn } from './model';

interface Detector {
  detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]>;
}
/** 有的瀏覽器內建（Android 的 Chrome、macOS）：鏡頭模糊時比較會讀，讀不到再用自己的 */
async function nativeDetector(): Promise<Detector | null> {
  const C = (
    globalThis as {
      BarcodeDetector?: (new (o: {
        formats: string[];
      }) => Detector) & {
        getSupportedFormats?: () => Promise<string[]>;
      };
    }
  ).BarcodeDetector;
  if (!C) return null;
  try {
    if (!(await C.getSupportedFormats?.())?.includes('ean_13')) return null;
    return new C({ formats: ['ean_13'] });
  } catch {
    return null;
  }
}
const isBook = (code: string) => /^97[89]/.test(code) && readIsbn(code) !== null;

/** 畫面縮到 long 以內再讀 */
async function readFrame(
  source: CanvasImageSource,
  width: number,
  height: number,
  canvas: HTMLCanvasElement,
  detector: Detector | null,
  { long, quick }: { long: number; quick: boolean },
): Promise<string | null> {
  const k = Math.min(1, long / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * k));
  canvas.height = Math.max(1, Math.round(height * k));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  if (detector) {
    const hit = (await detector.detect(canvas).catch(() => [])).find((x) => isBook(x.rawValue));
    if (hit) return hit.rawValue;
  }
  return decodeEan13(ctx.getImageData(0, 0, canvas.width, canvas.height), {
    accept: isBook,
    quick,
  });
}

interface Line {
  key: number;
  text: string;
  tone: 'ok' | 'have' | 'bad';
}
const cameraError = (e: unknown): string => {
  const name = (e as { name?: string } | null)?.name;
  if (name === 'NotAllowedError')
    return '沒有鏡頭的權限。到瀏覽器的網站設定允許使用鏡頭，或改用照片。';
  if (name === 'NotFoundError' || name === 'OverconstrainedError')
    return '找不到鏡頭，請改用照片。';
  return '鏡頭打不開，可能有別的程式正在用。也可以改用照片。';
};

export function ScanDialog({
  open,
  onOpenChange,
  returnFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocus: HTMLElement | null;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [target, setTarget] = useState<'shelf' | 'wish'>('shelf');
  const wish = useRef(false);
  wish.current = target === 'wish';
  const count = useRef(0);

  const say = useCallback((text: string, tone: Line['tone']) => {
    count.current += 1;
    const key = count.current;
    setLines((old) => [{ key, text, tone }, ...old].slice(0, 30));
  }, []);
  const found = useCallback(
    async (isbn: string) => {
      const r = await addOne(isbn, wish.current);
      if (r.kind === 'full') say(`書架放滿了，最多 ${MAX_BOOKS} 本。`, 'bad');
      else if (r.kind === 'have')
        say(`《${nameOf(r.book)}》${r.book.wish ? '已經在想買清單' : '已經有了'}`, 'have');
      else if (r.how === 'found') say(`加了《${nameOf(r.book)}》`, 'ok');
      else say(`加了 ISBN ${isbn}，${r.how === 'offline' ? '連不上、' : ''}查不到書名`, 'ok');
    },
    [say],
  );

  useEffect(() => {
    if (!open) return;
    let live = true;
    let stream: MediaStream | null = null;
    let timer = 0;
    setError(null);
    setReady(false);
    setLines([]);
    const run = async () => {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera');
      const s = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      stream = s;
      const el = video.current;
      if (!live || !el) {
        for (const t of s.getTracks()) t.stop();
        return;
      }
      el.srcObject = s;
      await el.play();
      const detector = await nativeDetector();
      if (!live) return;
      setReady(true);
      const canvas = document.createElement('canvas');
      let last = '';
      let lastAt = 0;
      const tick = async () => {
        if (!live) return;
        if (el.videoWidth) {
          const code = await readFrame(el, el.videoWidth, el.videoHeight, canvas, detector, {
            long: 1280,
            quick: true,
          });
          if (!live) return;
          const now = performance.now();
          /* 同一本還在鏡頭前面：不要一直加 */
          if (code && (code !== last || now - lastAt > 4000)) {
            last = code;
            lastAt = now;
            navigator.vibrate?.(60);
            await found(code);
          } else if (code) lastAt = now;
        }
        if (live) timer = window.setTimeout(() => void tick(), 90);
      };
      void tick();
    };
    run().catch((e: unknown) => {
      if (live) setError(cameraError(e));
    });
    return () => {
      live = false;
      window.clearTimeout(timer);
      for (const t of stream?.getTracks() ?? []) t.stop();
    };
  }, [open, found]);

  const photo = async () => {
    const files = await pickFiles({ accept: 'image/*', multiple: true });
    const detector = await nativeDetector();
    const canvas = document.createElement('canvas');
    for (const f of files) {
      try {
        const bmp = await createImageBitmap(f);
        let code: string | null = null;
        for (const long of [1600, 900])
          code ??= await readFrame(bmp, bmp.width, bmp.height, canvas, detector, {
            long,
            quick: false,
          });
        bmp.close();
        if (code) await found(code);
        else say(`${f.name}：讀不到書的條碼，試試拍近一點、拍正一點`, 'bad');
      } catch {
        say(`${f.name}：打不開這張圖`, 'bad');
      }
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      returnFocus={returnFocus}
      title="掃條碼"
      description="對準書背面 978 或 979 開頭的條碼，掃到會自動加，可以一本接一本。"
      footer={
        <>
          <Button icon={<ImageUp />} onClick={() => void photo()}>
            選條碼的照片
          </Button>
          <DialogClose>掃完了</DialogClose>
        </>
      }
    >
      <div className="flex min-w-0 flex-col gap-3" data-testid="scan-dialog">
        <Segmented
          aria-label="加到哪裡"
          value={target}
          onValueChange={setTarget}
          options={[
            { value: 'shelf', label: '加到書架' },
            { value: 'wish', label: '加到想買' },
          ]}
          fullWidth
        />
        {error ? (
          <Notice tone="warning">{error}</Notice>
        ) : (
          <div className="relative overflow-hidden rounded-md bg-black">
            <video
              ref={video}
              playsInline
              muted
              aria-label="鏡頭畫面"
              className="block aspect-video w-full object-cover"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-[12%] inset-y-[28%] rounded-md border-2 border-accent"
            />
            {ready ? null : (
              <p className="absolute inset-0 m-0 grid place-items-center text-sm text-white">
                正在打開鏡頭…
              </p>
            )}
          </div>
        )}
        <ul
          aria-live="polite"
          aria-label="掃到的書"
          className="m-0 flex max-h-40 list-none flex-col gap-1 overflow-y-auto p-0 text-sm"
          data-testid="scan-lines"
        >
          {lines.map((l) => (
            <li
              key={l.key}
              className={
                l.tone === 'ok'
                  ? 'text-success'
                  : l.tone === 'have'
                    ? 'text-warning'
                    : 'text-danger'
              }
            >
              {l.text}
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}
