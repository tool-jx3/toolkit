/**
 * 拼圖線索：把圖或一段文字切成拼片，存成玩家用瀏覽器就能拼的 HTML、單片 PNG 或切線 SVG。
 * 規格：docs/refactor/specs/jigsaw.md。
 */
import { Code2, Dices, Download, ImageOff } from 'lucide-react';
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { addImageFile, importAssetFiles, referencedAssetIds, useAssetImage } from '@/core/assets';
import { downloadBlob, readAsDataUrl, safeFileName, type ZipEntry, zipFiles } from '@/core/files';
import { canvasToBlob, makeCanvas } from '@/core/image';
import { openHtmlWindow } from '@/core/interactive';
import { pageImageSaves } from '@/core/storage';
import {
  Button,
  FieldRow,
  ImageDrop,
  Notice,
  Section,
  Segmented,
  Show,
  Stage,
  Tabs,
  useToast,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { InteractiveHtmlDialog } from '@/ui/InteractiveHtmlDialog';
import { artSize, type Cv, cutSvg, drawArt, drawOverlay, embedImage, pieceCanvas } from './art';
import { type Cut, cutPuzzle } from './cut';
import { mountJigsaw } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import { assets, IMAGE_MAX, type JigsawDoc, LIMITS, tool } from './model';
import { S } from './strings';

const F = createDocFields(tool);
const range = (k: keyof typeof LIMITS) => ({ min: LIMITS[k][0], max: LIMITS[k][1], step: 1 });
const field =
  <K extends keyof JigsawDoc>(k: K) =>
  (d: JigsawDoc, v: JigsawDoc[K]) => {
    d[k] = v;
  };
const cutField =
  <K extends keyof JigsawDoc['cut']>(k: K) =>
  (d: JigsawDoc, v: JigsawDoc['cut'][K]) => {
    d.cut[k] = v;
    /* 片的名稱變了：先不給的片重新選 */
    if (k === 'cols' || k === 'rows' || k === 'layout' || (k === 'seed' && d.cut.layout === 'free'))
      d.missing = [];
  };

const USAGE = [
  '「圖」分頁放一張圖，或改用一段文字當信紙；範例是一張海圖。',
  '「切割」分頁決定幾片、方格或不規則、接縫的樣子；「換一種切法」重新決定凸榫的方向。',
  '在預覽的圖上點一片，那片就先不給玩家（找到之後再給）；再點一次放回來。',
  '「玩法」分頁設定要不要旋轉、有沒有外框，以及拼好時顯示的文字。切到「試玩」先拼一次。',
  '「匯出」給玩家 HTML（一個檔案、不用連網），或存成單片的透明 PNG、印出來剪的切線 SVG。',
];

interface Work {
  d: JigsawDoc;
  cut: Cut;
  art: Cv | null;
  loading: boolean;
  lost: boolean;
}

function useWork(): Work {
  const now = tool.use((d) => d);
  const d = useDeferredValue(now);
  const { bitmap, status } = useAssetImage(assets, d.source === 'image' ? d.image?.id : null);
  const { width, height } = artSize(d);
  const cut = useMemo(() => cutPuzzle({ ...d.cut, width, height }), [d.cut, width, height]);
  const { source, text, textSize, font, paper, ink } = d;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 底圖只看這幾項
  const art = useMemo(() => drawArt(d, bitmap), [source, text, textSize, font, paper, ink, bitmap]);
  return { d, cut, art, loading: status === 'loading', lost: status === 'missing' };
}

/* ---------- 設定 ---------- */

function PictureTab() {
  const toast = useToast();
  const source = tool.use((d) => d.source);
  const image = tool.use((d) => d.image);
  const add = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    try {
      const added = await addImageFile(assets, file, { maxSide: IMAGE_MAX });
      tool.edit((d) => {
        d.image = added.ref;
        d.source = 'image';
      });
      if (!added.persisted)
        toast({ title: '這張圖沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
    } catch {
      toast({ title: `讀不了「${file.name}」`, tone: 'danger' });
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="要切的圖" persistKey="jigsaw:source">
        <F.Seg
          label="用什麼"
          get={(d) => d.source}
          set={(d, v) => {
            d.source = v === 'image' && !d.image ? 'sample' : v;
          }}
          options={[
            { value: 'sample', label: '範例海圖' },
            { value: 'image', label: '自己的圖', disabled: !image },
            { value: 'text', label: '一段文字' },
          ]}
        />
        <ImageDrop
          library="photo"
          label="拖放或貼上圖片"
          hint={`長邊超過 ${IMAGE_MAX} px 會縮小。`}
          onFiles={(f) => pageImageSaves().track(add(f))}
        />
        {image ? (
          <div className="flex items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate">
              {image.name || '圖片'}（{image.width} × {image.height}）
            </span>
            <Button
              size="sm"
              icon={<ImageOff />}
              onClick={() =>
                tool.edit((d) => {
                  d.image = null;
                  if (d.source === 'image') d.source = 'sample';
                })
              }
            >
              拿掉
            </Button>
          </div>
        ) : null}
      </Section>
      <Show when={source === 'text'}>
        <Section title="文字" persistKey="jigsaw:text">
          <F.Text label="內容" rows={6} maxLength={600} get={(d) => d.text} set={field('text')} />
          <F.Slide
            label="字的大小"
            hint="放不下時自動縮小。"
            {...range('textSize')}
            unit="px"
            get={(d) => d.textSize}
            set={field('textSize')}
          />
          <F.Seg
            label="字型"
            get={(d) => d.font}
            set={field('font')}
            options={[
              { value: 'serif', label: '明體' },
              { value: 'sans', label: '黑體' },
              { value: 'mono', label: '等寬' },
            ]}
          />
          <FieldRow columns={2}>
            <F.Color label="紙" get={(d) => d.paper} set={field('paper')} />
            <F.Color label="墨水" get={(d) => d.ink} set={field('ink')} />
          </FieldRow>
        </Section>
      </Show>
    </div>
  );
}

function CutTab({ cut }: { cut: Cut }) {
  const missing = tool.use((d) => d.missing);
  const names = new Set(cut.pieces.map((p) => p.name));
  const gone = missing.filter((m) => names.has(m));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="切法" persistKey="jigsaw:cut">
        <FieldRow columns={2}>
          <F.Num label="欄" {...range('cols')} get={(d) => d.cut.cols} set={cutField('cols')} />
          <F.Num label="列" {...range('rows')} get={(d) => d.cut.rows} set={cutField('rows')} />
        </FieldRow>
        <p className="m-0 text-xs text-muted" data-testid="jigsaw-count">
          共 {cut.pieces.length} 片。線索道具 12～35 片剛好，超過 80 片要拼很久。
        </p>
        <F.Seg
          label="排列"
          get={(d) => d.cut.layout}
          set={cutField('layout')}
          options={[
            { value: 'grid', label: '方格' },
            { value: 'free', label: '不規則' },
          ]}
        />
        <F.Seg
          label="接縫"
          get={(d) => d.cut.tab}
          set={cutField('tab')}
          options={[
            { value: 'round', label: '圓頭' },
            { value: 'point', label: '尖角' },
            { value: 'wave', label: '波浪' },
            { value: 'none', label: '直線' },
          ]}
        />
        <F.Slide
          label="歪斜"
          hint="0 是整齊的方格；越大每一片越不一樣。"
          {...range('jitter')}
          get={(d) => d.cut.jitter}
          set={cutField('jitter')}
        />
        <F.Slide
          label="凸榫大小"
          {...range('tabSize')}
          unit="%"
          get={(d) => d.cut.tabSize}
          set={cutField('tabSize')}
        />
        <Button
          icon={<Dices />}
          onClick={() => tool.edit((d) => cutField('seed')(d, (d.cut.seed + 1) % 1e9))}
        >
          換一種切法
        </Button>
      </Section>
      <Section title="先不給的片" persistKey="jigsaw:missing">
        <p className="m-0 text-sm text-muted" data-testid="jigsaw-missing">
          {gone.length
            ? `${gone.join('、')}，共 ${gone.length} 片。玩家拼完其他的會看到「還少 ${gone.length} 片」。`
            : '在預覽的圖上點一片，那片就不會放進玩家的檔案。'}
        </p>
        {gone.length ? (
          <Button
            onClick={() =>
              tool.edit((d) => {
                d.missing = [];
              })
            }
          >
            全部放回來
          </Button>
        ) : null}
      </Section>
    </div>
  );
}

function PlayTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="難度" persistKey="jigsaw:play">
        <F.Switch
          label="拼片要旋轉"
          hint="打散時方向也亂掉，點一下轉 90 度。"
          get={(d) => d.rotate}
          set={field('rotate')}
        />
        <F.Switch
          label="畫出外框"
          hint="放到外框裡正確的位置會固定。關掉比較難。"
          get={(d) => d.guide}
          set={field('guide')}
        />
        <F.Switch
          label="可以看原圖"
          hint="玩家的畫面多一顆「看原圖」。"
          get={(d) => d.peek}
          set={field('peek')}
        />
      </Section>
      <Section title="玩家看到的字" persistKey="jigsaw:words">
        <F.Text label="標題" maxLength={60} get={(d) => d.title} set={field('title')} />
        <F.Text
          label="開頭的說明"
          rows={2}
          maxLength={300}
          get={(d) => d.intro}
          set={field('intro')}
        />
        <F.Text
          label="拼好時顯示"
          hint="可以放拼好才知道的線索。內容會寫在玩家的檔案裡，懂程式的玩家找得到。"
          rows={3}
          maxLength={600}
          get={(d) => d.reveal}
          set={field('reveal')}
        />
        <F.Color label="強調色" get={(d) => d.accent} set={field('accent')} />
      </Section>
    </div>
  );
}

/* ---------- 匯出 ---------- */

const baseName = (d: JigsawDoc) => d.title.trim() || S.name;

async function imageUrl(w: Work): Promise<string> {
  if (!w.art) throw new Error('圖還沒讀好，請稍等一下再試。');
  return readAsDataUrl(await embedImage(w.art, w.d.paper));
}

/** 主持人的對照圖：原圖＋切線＋編號 */
async function mapBlob(w: Work): Promise<Blob> {
  if (!w.art) throw new Error('圖還沒讀好，請稍等一下再試。');
  const c = makeCanvas(w.art.width, w.art.height);
  const ctx = c.getContext('2d') as CanvasRenderingContext2D;
  ctx.drawImage(w.art as CanvasImageSource, 0, 0);
  drawOverlay(ctx, w.cut, { names: true, missing: new Set(w.d.missing) });
  return canvasToBlob(c, 'image/png');
}

async function piecesZip(w: Work): Promise<Blob> {
  if (!w.art) throw new Error('圖還沒讀好，請稍等一下再試。');
  const files: ZipEntry[] = [];
  const put = async (name: string, blob: Blob) => {
    files.push({ name, data: new Uint8Array(await blob.arrayBuffer()), level: 0 });
  };
  const gone = new Set(w.d.missing);
  for (let i = 0; i < w.cut.pieces.length; i++) {
    const name = w.cut.pieces[i]?.name ?? '';
    await put(
      `${gone.has(name) ? '先不給的片/' : '拼片/'}${name}.png`,
      await canvasToBlob(pieceCanvas(w.art, w.cut, i, true), 'image/png'),
    );
  }
  await put('主持人/完整的圖.png', await canvasToBlob(w.art, 'image/png'));
  await put('主持人/編號對照.png', await mapBlob(w));
  await put('主持人/切線.svg', new Blob([cutSvg(w.cut, w.d.printWidth)]));
  const rows = w.cut.pieces.map((p) => `${p.name}\t${Math.round(p.x)}\t${Math.round(p.y)}`);
  await put(
    '主持人/位置.txt',
    new Blob([
      `片\t左上角 x\t左上角 y（px，完整的圖 ${w.cut.width} × ${w.cut.height}）\n${rows.join('\n')}\n`,
    ]),
  );
  return new Blob([zipFiles(files)], { type: 'application/zip' });
}

function ExportTab({ w }: { w: Work }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const trigger = useRef<HTMLButtonElement>(null);
  const build = useCallback(async () => buildHtml(w.d, w.cut, await imageUrl(w)), [w]);
  const run = async (key: string, name: string, make: () => Promise<Blob>) => {
    setBusy(key);
    try {
      downloadBlob(await make(), safeFileName(name));
      toast({ title: `已下載 ${name}`, tone: 'success' });
    } catch (e) {
      toast({
        title: '匯出失敗',
        description: e instanceof Error ? e.message : undefined,
        tone: 'danger',
      });
    } finally {
      setBusy('');
    }
  };
  const base = baseName(w.d);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="給玩家" persistKey="jigsaw:export-player">
        <p className="m-0 text-sm text-muted">一個 HTML 檔，用瀏覽器打開就能拼，不用連網。</p>
        <Button
          ref={trigger}
          variant="primary"
          icon={<Code2 />}
          onClick={() => setOpen(true)}
          data-testid="jigsaw-html"
        >
          玩家的 HTML
        </Button>
      </Section>
      <Section title="拼片與印刷" persistKey="jigsaw:export-files">
        <Button
          icon={<Download />}
          loading={busy === 'zip'}
          disabled={!!busy}
          onClick={() => void run('zip', `${base}-拼片.zip`, () => piecesZip(w))}
          wrap
        >
          單片透明 PNG（ZIP）
        </Button>
        <p className="m-0 text-xs text-muted">
          放到 CCFOLIA 當棋子，在房間裡一起拼。壓縮檔裡另有完整的圖、編號對照與切線。
        </p>
        <Button
          icon={<Download />}
          disabled={!!busy}
          onClick={() => void run('map', `${base}-編號對照.png`, () => mapBlob(w))}
          wrap
        >
          編號對照 PNG（主持人用）
        </Button>
        <F.Slide
          label="印出來的寬"
          {...range('printWidth')}
          unit="公分"
          get={(d) => d.printWidth}
          set={field('printWidth')}
        />
        <Button
          icon={<Download />}
          disabled={!!busy}
          onClick={() =>
            void run(
              'svg',
              `${base}-切線.svg`,
              async () => new Blob([cutSvg(w.cut, w.d.printWidth)], { type: 'image/svg+xml' }),
            )
          }
          wrap
        >
          切線 SVG（裁切機、雷射切割）
        </Button>
      </Section>
      <InteractiveHtmlDialog
        open={open}
        onOpenChange={setOpen}
        strings={S.html}
        build={build}
        fileName={htmlFileName(w.d)}
        returnFocus={trigger.current}
        data-testid="jigsaw-html-dialog"
      />
    </div>
  );
}

/* ---------- 預覽 ---------- */

function CutPreview({ w }: { w: Work }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { cut, art } = w;
  const missing = w.d.missing;
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx || !art) return;
    ctx.clearRect(0, 0, cut.width, cut.height);
    ctx.drawImage(art as CanvasImageSource, 0, 0, cut.width, cut.height);
    drawOverlay(ctx, cut, { names: true, missing: new Set(missing) });
  }, [cut, art, missing]);
  const toggle = (name: string) =>
    tool.edit((d) => {
      d.missing = d.missing.includes(name)
        ? d.missing.filter((m) => m !== name)
        : d.missing.length < cut.pieces.length - 2
          ? [...d.missing, name]
          : d.missing;
    });
  return (
    <Stage width={cut.width} height={cut.height} aria-label="切割的樣子">
      <canvas
        ref={canvas}
        width={cut.width}
        height={cut.height}
        className="block size-full"
        data-testid="jigsaw-canvas"
      />
      {/* biome-ignore lint/a11y/useSemanticElements: SVG 不能用 fieldset */}
      <svg
        className="absolute inset-0 size-full"
        viewBox={`0 0 ${cut.width} ${cut.height}`}
        role="group"
        aria-label="拼片，點一片先不給玩家"
      >
        {cut.pieces.map((p) => (
          // biome-ignore lint/a11y/useSemanticElements: SVG 的形狀沒辦法用 button 元素
          <path
            key={p.name}
            d={p.d}
            role="button"
            tabIndex={0}
            aria-pressed={missing.includes(p.name)}
            aria-label={`${p.name}${missing.includes(p.name) ? '（先不給）' : ''}`}
            className="cursor-pointer fill-transparent outline-none hover:fill-white/20 focus-visible:fill-white/40"
            onClick={() => toggle(p.name)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              toggle(p.name);
            }}
          />
        ))}
      </svg>
    </Stage>
  );
}

function PlayPreview({ w }: { w: Work }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || !w.art) return;
    let handle: ReturnType<typeof mountJigsaw> | null = null;
    let live = true;
    void imageUrl(w).then((url) => {
      if (live) handle = mountJigsaw(el, playConfig(w.d, w.cut, url));
    });
    return () => {
      live = false;
      handle?.destroy();
    };
  }, [w]);
  return (
    <>
      <style>{playCss('#jigsaw-play')}</style>
      <div id="jigsaw-play" ref={root} data-testid="jigsaw-play" />
    </>
  );
}

export function App() {
  const work = useWork();
  /* 同一份內容只重算一次（試玩、匯出的 effect 看它的身分） */
  const { d, cut, art, loading, lost } = work;
  const w = useMemo<Work>(() => ({ d, cut, art, loading, lost }), [d, cut, art, loading, lost]);
  const [mode, setMode] = useState<'cut' | 'play'>('cut');
  useEffect(() => {
    const t = setTimeout(() => {
      void assets
        .gcStale(referencedAssetIds(tool.store, (x) => [x.image?.id]))
        .catch(() => undefined);
    }, 5000);
    return () => clearTimeout(t);
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={USAGE}
      getFiles={async () => {
        const id = tool.now().image?.id;
        return id ? assets.exportFiles([id]) : [];
      }}
      beforeLoad={async (next, files) => {
        await importAssetFiles(assets, files.entries());
        if (next.image && !(await assets.bitmap(next.image.id).catch(() => undefined)))
          throw new Error('專案檔裡沒有用到的圖片。');
      }}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="picture"
          items={[
            { value: 'picture', label: '圖', content: <PictureTab /> },
            { value: 'cut', label: '切割', content: <CutTab cut={cut} /> },
            { value: 'play', label: '玩法', content: <PlayTab /> },
            { value: 'export', label: '匯出', content: <ExportTab w={w} /> },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Segmented<'cut' | 'play'>
              aria-label="預覽"
              value={mode}
              onValueChange={setMode}
              options={[
                { value: 'cut', label: '切割' },
                { value: 'play', label: '試玩' },
              ]}
            />
            {mode === 'play' ? (
              <Button
                size="sm"
                onClick={async () => {
                  openHtmlWindow(buildHtml(d, cut, await imageUrl(w)).standalone);
                }}
              >
                在新視窗試玩
              </Button>
            ) : null}
          </div>
          {lost ? (
            <Notice tone="warning">這個瀏覽器找不到圖片，請重新放一次。</Notice>
          ) : loading ? (
            <Notice tone="progress">正在讀圖片…</Notice>
          ) : null}
          {mode === 'cut' ? <CutPreview w={w} /> : <PlayPreview w={w} />}
        </div>
      }
    />
  );
}
