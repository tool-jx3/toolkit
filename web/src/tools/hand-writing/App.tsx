/** 手寫動畫：一筆一筆寫出來的字。規格：docs/refactor/specs/hand-writing.md */
import { Eraser, Undo2 } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { loadStrokeBook, type StrokeBook } from '@/core/strokes';
import {
  Button,
  Field,
  FontPicker,
  Notice,
  Section,
  Tabs,
  TemplateGallery,
  ThumbChoice,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PictureMotionExport, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { usePictureFonts } from '@/ui/usePictureFonts';
import {
  applyScene,
  charsOf,
  ENDINGS,
  type HandDoc,
  INKS,
  type InkId,
  initialDoc,
  NIBS,
  PAPERS,
  type PaperId,
  type PenLine,
  SCENES,
  setInk,
  setPaper,
  tool,
} from './model';
import { writing } from './stage';
import { ENDING_LABEL, INK_LABEL, NIB_LABEL, PAPER_LABEL, S } from './strings';
import { WritePad } from './WritePad';

const F = createDocFields(tool);
const THUMB = { width: 192, height: 120 };

/* 縮圖用手寫板的格式寫一個連筆的記號：不用等字型與筆順資料 */
const SQUIGGLE: PenLine[] = [
  Array.from({ length: 60 }, (_, i) => {
    const u = i / 59;
    return [
      Math.round(150 + u * 640 + Math.sin(u * 21) * 60),
      Math.round(300 - Math.cos(u * 21) * (120 - u * 60)),
      i * 18,
      Math.round(45 + Math.sin(u * 21 + 1) * 30),
    ];
  }).flat(),
  [180, 470, 1300, 40, 420, 455, 1360, 60, 800, 440, 1480, 30],
];
const pictures = new Map<string, CanvasImageSource>();
function thumb(ctx: CanvasRenderingContext2D, key: string, patch: Partial<HandDoc>) {
  let c = pictures.get(key);
  if (!c) {
    const d: HandDoc = {
      ...initialDoc(),
      nib: 'none',
      ...patch,
      source: 'own',
      lines: SQUIGGLE,
      penWidth: 46,
      steady: 40,
      fit: false,
      margin: 60,
      width: THUMB.width * 4,
      height: THUMB.height * 4,
      ending: 'stay',
      nibSize: 160,
    };
    const w = writing(d, null);
    const el = document.createElement('canvas');
    el.width = THUMB.width * 2;
    el.height = THUMB.height * 2;
    const x = el.getContext('2d')!;
    if (d.paper === 'none') {
      x.fillStyle = ['chalk', 'neon', 'magic', 'frost', 'gold'].includes(d.ink)
        ? '#26232f'
        : '#efebe2';
      x.fillRect(0, 0, el.width, el.height);
    }
    x.scale(0.5, 0.5);
    w.clip.render!(x, d.nib === 'none' ? w.clip.duration : w.written * 0.78);
    c = el;
    pictures.set(key, c);
  }
  ctx.drawImage(c, 0, 0, THUMB.width, THUMB.height);
}
const TEMPLATES = SCENES.map((s) => {
  const d = initialDoc();
  applyScene(d, s);
  return { id: s.id, name: s.name, data: s, thumbnail: <SceneThumb id={s.id} doc={d} /> };
});
function SceneThumb({ id, doc }: { id: string; doc: HandDoc }) {
  const [el, setEl] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const ctx = el?.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    const { ink, color, paper, paperColor, nib } = doc;
    thumb(ctx, `scene-${id}`, { ink, color, paper, paperColor, nib });
  }, [el, id, doc]);
  return (
    <canvas
      ref={setEl}
      width={THUMB.width * 2}
      height={THUMB.height * 2}
      className="block size-full object-cover"
    />
  );
}

function Own() {
  const lines = tool.use((d) => d.lines);
  return (
    <>
      <WritePad
        lines={lines}
        onAdd={(l) =>
          tool.edit((d) => {
            d.lines.push(l);
          })
        }
      />
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={!lines.length}
          onClick={() =>
            tool.edit((d) => {
              d.lines.pop();
            })
          }
        >
          <Undo2 className="size-4" aria-hidden="true" />
          拿掉最後一筆
        </Button>
        <Button
          disabled={!lines.length}
          onClick={() =>
            tool.edit((d) => {
              d.lines = [];
            })
          }
        >
          <Eraser className="size-4" aria-hidden="true" />
          全部清掉
        </Button>
      </div>
      <F.Slide label="筆的粗細" min={1} max={60} unit="px" {...F.on('penWidth')} />
      <F.Slide label="抹平抖動" min={0} max={100} unit="%" {...F.on('steady')} />
      <F.Slide
        label="播放速度"
        min={25}
        max={400}
        step={5}
        unit="%"
        hint="100% 是你寫的速度；兩筆之間停太久會自動縮短。"
        {...F.on('tempo')}
      />
    </>
  );
}
function Typed() {
  const font = tool.use((d) => d.font);
  const text = tool.use((d) => d.text);
  return (
    <>
      <F.Text label="要寫的字" rows={4} maxLength={300} testId="hand-text" {...F.on('text')} />
      <Field label="字型">
        <FontPicker
          value={font}
          onChange={(v) =>
            tool.edit((d) => {
              d.font = v;
            })
          }
          previewText={text.replace(/\s+/g, '').slice(0, 12) || undefined}
        />
      </Field>
      <F.Seg
        label="方向"
        {...F.on('writing')}
        options={[
          { value: 'h', label: '橫書' },
          { value: 'v', label: '直書' },
        ]}
      />
      <F.Seg
        label="對齊"
        {...F.on('align')}
        options={[
          { value: 'start', label: '靠前' },
          { value: 'center', label: '置中' },
          { value: 'end', label: '靠後' },
        ]}
      />
      <F.Slide label="字級" min={16} max={400} unit="px" {...F.on('size')} />
      <F.Slide label="行距" min={0} max={200} unit="%" {...F.on('lineGap')} />
      <F.Slide label="字距" min={-20} max={100} unit="%" {...F.on('letterGap')} />
      <F.Slide
        label="歪斜"
        min={0}
        max={100}
        unit="%"
        hint="字的大小、角度、高低不一。"
        {...F.on('wobble')}
      />
    </>
  );
}
function WriteTab() {
  const source = tool.use((d) => d.source);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="情境" persistKey="hand-writing:scene">
        <TemplateGallery
          templates={TEMPLATES}
          size="sm"
          confirm={false}
          aria-label="情境"
          onApply={(t) => tool.edit((d) => applyScene(d, t.data))}
        />
      </Section>
      <Section title="內容" persistKey="hand-writing:content">
        <F.Seg
          label="字從哪裡來"
          {...F.on('source')}
          options={[
            { value: 'font', label: '打字' },
            { value: 'own', label: '自己寫' },
          ]}
        />
        {source === 'own' ? <Own /> : <Typed />}
      </Section>
    </div>
  );
}
function LookTab() {
  const ink = tool.use((d) => d.ink);
  const color = tool.use((d) => d.color);
  const paper = tool.use((d) => d.paper);
  const nib = tool.use((d) => d.nib);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="墨" persistKey="hand-writing:ink">
        <Field label="墨的種類">
          <ThumbChoice
            aria-label="墨的種類"
            value={ink}
            onValueChange={(v: InkId) => tool.edit((d) => setInk(d, v))}
            options={INKS.map((value) => ({ value, label: INK_LABEL[value] }))}
            thumbWidth={THUMB.width}
            thumbHeight={THUMB.height}
            draw={(ctx, v) => {
              const d = initialDoc();
              setInk(d, v);
              thumb(ctx, `ink-${v}`, {
                ink: v,
                color: d.color,
                paper: v === 'frost' ? 'glass' : 'none',
                paperColor: '#5d7889',
              });
            }}
          />
        </Field>
        <F.Color label="顏色" {...F.on('color')} />
        {ink !== 'pen' && (
          <F.Slide
            label="效果的強度"
            min={0}
            max={200}
            unit="%"
            hint="顆粒、滴流、光暈、火花的多寡。"
            {...F.on('strength')}
          />
        )}
      </Section>
      <Section title="紙" persistKey="hand-writing:paper">
        <Field label="寫在哪裡">
          <ThumbChoice
            aria-label="寫在哪裡"
            value={paper}
            onValueChange={(v: PaperId) => tool.edit((d) => setPaper(d, v))}
            options={PAPERS.map((value) => ({ value, label: PAPER_LABEL[value] }))}
            thumbWidth={THUMB.width}
            thumbHeight={THUMB.height}
            draw={(ctx, v) => {
              const d = initialDoc();
              setPaper(d, v);
              thumb(ctx, `paper-${v}-${ink}-${color}`, {
                ink,
                color,
                paper: v,
                paperColor: d.paperColor,
              });
            }}
          />
        </Field>
        {paper !== 'none' && <F.Color label="紙的顏色" {...F.on('paperColor')} />}
      </Section>
      <Section title="筆" persistKey="hand-writing:nib">
        <F.Pick
          label="畫面上的筆"
          {...F.on('nib')}
          options={NIBS.map((value) => ({ value, label: NIB_LABEL[value] }))}
        />
        {nib !== 'none' && (
          <F.Slide label="筆的大小" min={30} max={300} unit="%" {...F.on('nibSize')} />
        )}
      </Section>
    </div>
  );
}
function TimeTab({ facts }: { facts: string }) {
  const own = tool.use((d) => d.source === 'own');
  const fit = tool.use((d) => d.fit);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="時間" persistKey="hand-writing:time">
        <p className="m-0 text-muted text-sm" data-testid="hand-facts">
          {facts}
        </p>
        {!own && (
          <>
            <F.Slide
              label="平均一個字"
              min={0.05}
              max={3}
              step={0.05}
              unit="秒"
              {...F.on('pace')}
            />
            <F.Slide
              label="標點停頓"
              min={0}
              max={3}
              step={0.05}
              unit="秒"
              hint="句號停滿，逗號與換行停一半多。"
              {...F.on('pause')}
            />
          </>
        )}
        <F.Slide label="開始前等" min={0} max={5} step={0.1} unit="秒" {...F.on('lead')} />
        <F.Slide label="寫完停留" min={0} max={10} step={0.1} unit="秒" {...F.on('hold')} />
        <F.Pick
          label="收尾"
          {...F.on('ending')}
          options={ENDINGS.map((value) => ({ value, label: ENDING_LABEL[value] }))}
        />
      </Section>
      <Section title="畫面" persistKey="hand-writing:frame">
        <F.Switch label="畫面貼著字" hint="關掉可以自己定寬高，太長會自動換行。" {...F.on('fit')} />
        {!fit && (
          <>
            <F.Num label="寬" min={100} max={1920} unit="px" {...F.on('width')} />
            <F.Num label="高" min={100} max={1920} unit="px" {...F.on('height')} />
          </>
        )}
        <F.Slide label="四周留白" min={0} max={300} unit="px" {...F.on('margin')} />
        <F.Num
          label="隨機編號"
          min={1}
          max={999999}
          hint="滴流、紙的斑點、字的歪斜換一種。"
          {...F.on('seed')}
        />
      </Section>
    </div>
  );
}

const DARK_INK = new Set<InkId>(['chalk', 'neon', 'magic', 'frost', 'gold']);
export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const [book, setBook] = useState<StrokeBook | null>(null);
  const [failed, setFailed] = useState(false);
  const fonts = usePictureFonts(
    d.font.source === 'google' ? [[d.font.family, d.font.weight]] : [],
    charsOf(d),
  );
  useEffect(() => {
    let live = true;
    loadStrokeBook().then(
      (b) => live && setBook(b),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, []);
  const work = useMemo(() => writing(d, book, fonts), [d, book, fonts]);
  const { clip } = work;
  const playback = useClipPlayback(clip, clip.loop ? 0 : 0.6);
  const facts = `${work.chars ? `${work.chars} 個字，` : ''}${work.strokes} 筆，寫 ${(work.written - d.lead).toFixed(1)} 秒，全長 ${clip.duration.toFixed(1)} 秒。`;
  const label = d.source === 'own' ? '自己寫' : d.text.replace(/\s+/g, '').slice(0, 12) || '空白';
  return (
    <DocToolShell
      pictureFonts={false}
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="write"
          items={[
            { value: 'write', label: '寫字', content: <WriteTab /> },
            { value: 'look', label: '墨與紙', content: <LookTab /> },
            { value: 'time', label: '時間', content: <TimeTab facts={facts} /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureMotionExport
                  clip={clip}
                  name={`${S.name}-${label}`}
                  playback={playback}
                  format="webp"
                  sequence
                  fps={20}
                  fpsOptions={[10, 12, 15, 20, 24, 30]}
                  plays={clip.loop ? 0 : 1}
                />
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          {failed && (
            <Notice tone="warning">
              筆順的資料下載不了，先照字的形狀推估順序。重新整理會再試一次。
            </Notice>
          )}
          <PictureMotionStage
            clip={clip}
            playback={playback}
            label={`${S.name}：${label}`}
            testId="hand-canvas"
            surface="plain"
            defaultBackground={{ kind: DARK_INK.has(d.ink) ? 'dark' : 'light' }}
          />
        </div>
      }
    />
  );
}
