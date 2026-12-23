/** 匯出分頁：一張圖、分層 PSD 與 ZIP、每種配色或每種尺寸各一張 */
import { useRef, useState } from 'react';
import { loadArt } from '@/core/artlib/sources';
import { loadAssetBitmaps } from '@/core/assets';
import { loadAgPsd } from '@/core/decode';
import { copyImage, downloadBlob, safeFileName, type ZipEntry, zipFiles } from '@/core/files';
import { canvasToBlob, canvasToJpeg } from '@/core/image';
import { Button, Notice, ProgressBar, Section, useToast } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { ExportPanel, useWebpSupport } from '@/ui/ExportPanel';
import { allParts, emptyLayers, type Layers, paint, sourceOf } from './compose';
import { artsOf, assets, resize, SIZE_IDS, SIZES, type SpotDoc, sizeOf } from './model';
import { PALETTES } from './palettes';
import { tool } from './presets';
import { S } from './strings';
import { type Canvas, canvasOf, ctxOf } from './toner';

const F = createDocFields(tool);
const LAYER_NAMES = { back: '後面的裝飾', figure: '立繪', front: '前面的裝飾' } as const;
const PARTS = ['back', 'figure', 'front'] as const;

/** 用到的圖都讀好再畫（匯出用） */
async function draw(d: SpotDoc, scale: number, layers?: Layers): Promise<Canvas> {
  const [bitmaps] = await Promise.all([
    loadAssetBitmaps(assets, d.image ? [d.image.id] : []),
    ...artsOf(d).map(loadArt),
  ]);
  const own = d.image ? bitmaps.get(d.image.id) : undefined;
  const source = sourceOf(d, own);
  if (!source && !d.solo) throw new Error('立繪的圖讀不到了，請重新放一次。');
  const parts = await allParts(d, source, scale, { once: true });
  return paint(d, { scale, parts, layers });
}
async function withLayers(d: SpotDoc, scale: number): Promise<{ flat: Canvas; layers: Layers }> {
  const [w, h] = sizeOf(d);
  const layers = emptyLayers(Math.round(w * scale), Math.round(h * scale));
  return { flat: await draw(d, scale, layers), layers };
}
const pixels = (c: Canvas): ImageData => ctxOf(c).getImageData(0, 0, c.width, c.height);
async function psd(d: SpotDoc, scale: number): Promise<{ blob: Blob; flat: Canvas }> {
  const { flat, layers } = await withLayers(d, scale);
  const paper = canvasOf(flat.width, flat.height);
  const x = ctxOf(paper);
  x.fillStyle = d.inks.paper;
  x.fillRect(0, 0, paper.width, paper.height);
  const { writePsdUint8Array } = await loadAgPsd();
  const child = (name: string, c: Canvas) => ({ name, left: 0, top: 0, imageData: pixels(c) });
  const bytes = writePsdUint8Array(
    {
      width: flat.width,
      height: flat.height,
      imageData: pixels(flat),
      children: [
        ...(d.clear ? [] : [child('留白', paper)]),
        ...PARTS.map((p) => child(LAYER_NAMES[p], layers[p])),
      ],
    },
    { generateThumbnail: false },
  );
  return { blob: new Blob([bytes as BlobPart], { type: 'image/vnd.adobe.photoshop' }), flat };
}
const pngEntry = async (name: string, c: Canvas): Promise<ZipEntry> => ({
  name: `${safeFileName(name)}.png`,
  data: new Uint8Array(await (await canvasToBlob(c)).arrayBuffer()),
  level: 0,
});

type Step = { name: string; make: () => Promise<ZipEntry[]> };
/** 一張一張做、可以取消的 ZIP */
function useBundle() {
  const toast = useToast();
  const [state, setState] = useState<{ id: string; ratio: number; label: string } | null>(null);
  const stop = useRef(false);
  const run = async (id: string, zipName: string, steps: readonly Step[]) => {
    if (state) return;
    stop.current = false;
    try {
      const out: ZipEntry[] = [];
      for (const [n, s] of steps.entries()) {
        setState({ id, ratio: n / steps.length, label: `正在畫「${s.name}」` });
        out.push(...(await s.make()));
        if (stop.current) return;
      }
      const name = `${safeFileName(zipName)}.zip`;
      downloadBlob(new Blob([zipFiles(out)], { type: 'application/zip' }), name);
      toast({ title: `已下載 ${name}`, tone: 'success' });
    } catch (e) {
      toast({
        title: '匯出失敗',
        description: e instanceof Error ? e.message : undefined,
        tone: 'danger',
      });
    } finally {
      setState(null);
    }
  };
  return {
    state,
    run,
    cancel: () => {
      stop.current = true;
    },
  };
}

const FORMATS = [
  { id: 'png', label: 'PNG', description: '最清楚，可以透明。' },
  { id: 'jpeg', label: 'JPEG', description: '檔案小；透明的地方會填上留白的顏色。' },
  { id: 'webp', label: 'WebP', description: '檔案最小，可以透明；CCFOLIA 可以用。' },
  { id: 'psd', label: 'PSD', description: '後面的裝飾、立繪、前面的裝飾各一層，方便再加工。' },
] as const;

export function OutputTab() {
  const d = tool.use((v) => v);
  const toast = useToast();
  const webp = useWebpSupport();
  const { state, run, cancel } = useBundle();
  const [settings, setSettings] = useState({
    format: 'png',
    fps: 30,
    plays: 0,
    scale: 1,
    quantize: false,
  });
  const [w, h] = sizeOf(d);
  const name = d.name || S.name;
  const busy = state !== null;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="一張圖" persistKey="spot-color:out">
        <ExportPanel
          copyable={false}
          formats={FORMATS.map((f) => ({
            ...f,
            disabled: f.id === 'webp' && !webp,
            disabledReason: f.id === 'webp' && !webp ? '這個瀏覽器不支援輸出 WebP。' : undefined,
          }))}
          baseSize={{ width: w, height: h }}
          scaleOptions={[0.5, 1, 1.5, 2]}
          settings={settings}
          onSettingsChange={setSettings}
          resetKey={d}
          headerShortcut
          extra={
            <F.Switch
              label="背景透明"
              hint="留白的地方變成透明，可以疊在別的圖上。"
              {...F.on('clear')}
            />
          }
          onExport={async (s) => {
            const now = tool.now();
            if (s.format === 'psd') {
              const { blob, flat } = await psd(now, s.scale);
              return {
                blob,
                fileName: `${safeFileName(name)}.psd`,
                width: flat.width,
                height: flat.height,
              };
            }
            const c = await draw(now, s.scale);
            const blob =
              s.format === 'jpeg'
                ? await canvasToJpeg(c, { background: now.inks.paper })
                : await canvasToBlob(c, `image/${s.format}`, 0.92);
            const ext = s.format === 'jpeg' ? 'jpg' : s.format;
            return {
              blob,
              fileName: `${safeFileName(name)}.${ext}`,
              width: c.width,
              height: c.height,
            };
          }}
        />
        <Button
          wrap
          onClick={async () => {
            const r = await copyImage(
              draw(tool.now(), settings.scale).then((c) => canvasToBlob(c)),
            );
            toast(
              r.ok
                ? { title: '已複製圖片', tone: 'success' }
                : { title: '複製失敗，請改用下載', tone: 'warning' },
            );
          }}
        >
          複製圖片
        </Button>
      </Section>
      <Section
        title="一次存好幾張"
        persistKey="spot-color:packs"
        description="都是 PNG，倍率照上面選的，打包成 ZIP。"
      >
        {state ? (
          <Notice
            tone="progress"
            action={
              <Button size="sm" onClick={cancel}>
                取消
              </Button>
            }
          >
            <span className="flex min-w-0 flex-col gap-1.5">
              <span>{state.label}</span>
              <ProgressBar value={state.ratio} label="匯出進度" />
            </span>
          </Notice>
        ) : null}
        <Button
          wrap
          disabled={busy}
          data-testid="spot-layers"
          onClick={() =>
            void run('layers', `${name}-分層`, [
              {
                name: '分層',
                make: async () => {
                  const { flat, layers } = await withLayers(tool.now(), settings.scale);
                  const out = [await pngEntry('0-完成圖', flat)];
                  for (const [i, p] of PARTS.entries())
                    out.push(await pngEntry(`${i + 1}-${LAYER_NAMES[p]}`, layers[p]));
                  return out;
                },
              },
            ])
          }
        >
          三層各一張透明圖
        </Button>
        <Button
          wrap
          disabled={busy}
          data-testid="spot-palettes"
          onClick={() =>
            void run(
              'palettes',
              `${name}-配色`,
              PALETTES.map(([label, inks]) => ({
                name: label,
                make: async () => [
                  await pngEntry(label, await draw({ ...tool.now(), inks }, settings.scale)),
                ],
              })),
            )
          }
        >
          {PALETTES.length} 種配色各一張
        </Button>
        <Button
          wrap
          disabled={busy}
          data-testid="spot-sizes"
          onClick={() =>
            void run(
              'sizes',
              `${name}-尺寸`,
              SIZE_IDS.map((size) => ({
                name: SIZES[size][0],
                make: async () => {
                  const q = structuredClone(tool.now());
                  resize(q, (v) => {
                    v.size = size;
                  });
                  return [
                    await pngEntry(
                      SIZES[size][0].replace(':', '比'),
                      await draw(q, settings.scale),
                    ),
                  ];
                },
              })),
            )
          }
        >
          {SIZE_IDS.length} 種尺寸各一張
        </Button>
      </Section>
    </div>
  );
}
