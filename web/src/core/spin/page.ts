/**
 * 「可以轉的網頁」（2026-12-25，從旋轉立繪的匯出搬出來）：把立體的東西繞一圈拍成一疊圖，存成一個檔就能拖著轉的 HTML。
 * 不帶 3D 程式與模型，貼到哪裡都開得起來。按鈕是 `ui/SpinPageButton`；規則與播放程式在 `rules.ts`、`player.ts`。
 */
import { canvasToBlob, makeCanvas, type Size } from '@/core/image';
import { type InteractiveHtml, mountedHtml } from '@/core/interactive';
import { mountSpin, type SpinConfig, spinCss } from './player';
import { paintSpin, spinRules } from './rules';
import { paintShown, paintStage } from './stage';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Canvas = HTMLCanvasElement | OffscreenCanvas;

const dataUrl = (blob: Blob): Promise<string> =>
  new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => no(new Error('圖片存不進網頁。'));
    r.readAsDataURL(blob);
  });
/** 一張畫布 → 放進網頁的網址（有 WebP 就用 WebP） */
export async function pictureUrl(c: Canvas): Promise<string> {
  const webp = await canvasToBlob(c, 'image/webp', 0.86).catch(() => null);
  return dataUrl(webp?.type === 'image/webp' ? webp : await canvasToBlob(c, 'image/png'));
}
export const spinHtml = (name: string, config: SpinConfig): InteractiveHtml =>
  mountedHtml({
    name,
    prefix: 'sv',
    title: config.title,
    /* 底色由播放程式決定：OBS 裡要透明 */
    page: 'html,body{margin:0;background:transparent}body{box-sizing:border-box;min-height:100vh;padding:12px}',
    css: spinCss,
    mount: mountSpin,
    config,
    libs: {
      rules: spinRules,
      paint: paintSpin,
      ...(config.stage ? { stage: paintStage, shown: paintShown } : {}),
    },
  });

/** 一圈拍幾張、長邊多大：檔案大約 1～3 MB */
export const AROUND = { count: 36, side: 720 } as const;

export interface Around {
  /** 這個工具匯出圖片的大小（只看比例） */
  size: Size;
  /** 網頁的底色；圖是透明的時候看得到 */
  page?: string | null;
  /** 自動轉一圈幾秒 */
  seconds?: number;
  /** 畫往右轉了 turn 度的樣子；畫布已經清空 */
  draw: (ctx: Ctx, w: number, h: number, turn: number) => void | Promise<void>;
}
export async function aroundHtml(
  name: string,
  title: string,
  { size, page, seconds = 8, draw }: Around,
): Promise<InteractiveHtml> {
  const k = AROUND.side / Math.max(size.width, size.height);
  const [width, height] = [Math.round(size.width * k), Math.round(size.height * k)];
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  const pics: string[] = [];
  for (let i = 0; i < AROUND.count; i++) {
    ctx.clearRect(0, 0, width, height);
    await draw(ctx, width, height, (i * 360) / AROUND.count);
    pics.push(await pictureUrl(canvas));
  }
  return spinHtml(name, {
    count: AROUND.count,
    lo: 0,
    hi: 360,
    loop: true,
    plain: true,
    width,
    height,
    box: { x: 0, y: 0, w: width, h: height },
    title: title.trim(),
    look: { back: '', shadow: 0 },
    auto: true,
    seconds,
    fade: true,
    page: page || '#17191d',
    pics,
    faces: [],
  });
}
