/** 相片：版面、配色、邊框、濾鏡、寫字、塗鴉、貼紙 */
import { CopyPlus, Eraser, FlipHorizontal2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button, Field, FieldRow, IconButton, Section, Segmented, Slider, TextArea } from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { FontPicker } from '@/ui/FontPicker';
import { drawBack } from './backdrop';
import { Ink, Live } from './bits';
import { Col, F } from './DollPanel';
import { editMark, isPic, nameOfMark, removeMark } from './MarksLayer';
import {
  drawStroke,
  MAX_MARKS,
  PEN_LABEL,
  PENS,
  type PenId,
  type Sticker,
  TEXT_LOOK,
  type TextLook,
  type Words,
} from './marks';
import { assets, type BoothDoc, tool } from './model';
import { named, PartGrid, THUMB } from './PartGrid';
import { BackPicker } from './ShootPanel';
import {
  backOf,
  newId,
  phrase,
  sticker,
  THEME_LIST,
  THEMES,
  type Theme,
  wearTheme,
} from './scripts';
import { patchView, useView } from './session';
import {
  type CellShape,
  FILTER_LABEL,
  type FilterId,
  LAYOUT_LIST,
  LAYOUTS,
  type LayoutId,
  layoutOf,
  type PaperDoc,
  SHAPE_LABEL,
  TRIM_LABEL,
  type Trim,
} from './sheet';
import { drawSticker, STICKER_LIST, STICKERS, type StickerId } from './stickers';

const paper = <K extends keyof PaperDoc>(k: K) => ({
  get: (d: BoothDoc): PaperDoc[K] => d.paper[k],
  set: (d: BoothDoc, v: PaperDoc[K]) => {
    d.paper[k] = v;
  },
});
const opts = <V extends string>(label: Record<V, string>) => named(label);

const drawLayout = (c: CanvasRenderingContext2D, v: LayoutId) => {
  const l = layoutOf(v);
  const k = (THUMB - 16) / Math.max(l.w, l.h);
  c.translate((THUMB - l.w * k) / 2, (THUMB - l.h * k) / 2);
  c.scale(k, k);
  c.fillStyle = '#ffffff';
  c.shadowColor = 'rgba(60,30,60,.3)';
  c.shadowBlur = 5;
  c.fillRect(0, 0, l.w, l.h);
  c.shadowColor = 'transparent';
  for (const [i, [x, y, w, h]] of l.cells.entries()) {
    c.fillStyle = ['#ffb9ca', '#a9d3f5', '#ffe08f', '#b5e0c0', '#d3c1f2', '#ffc9a6'][i] as string;
    c.fillRect(x, y, w, h);
  }
  c.strokeStyle = 'rgba(80,50,70,.35)';
  c.lineWidth = 2 / k;
  c.strokeRect(0, 0, l.w, l.h);
};
function Paper() {
  const p = tool.use((d) => d.paper);
  const bleed = layoutOf(p.layout).bleed;
  return (
    <>
      <Section title="版面" persistKey="animal-booth:layout" summary={LAYOUT_LIST[p.layout].label}>
        <PartGrid<LayoutId>
          label="版面"
          kind="layout"
          value={p.layout}
          options={LAYOUTS.map((value) => ({ value, label: LAYOUT_LIST[value].label }))}
          onChange={(v) =>
            tool.edit((d) => {
              d.paper.layout = v;
            })
          }
          draw={drawLayout}
        />
      </Section>
      <Section
        title="配色"
        description="相紙、每一格的背景、燈光、濾鏡一起換。"
        persistKey="animal-booth:theme"
      >
        <div className="grid grid-cols-2 gap-1.5">
          {THEMES.map((id) => {
            const t: Theme = THEME_LIST[id];
            return (
              <Button
                key={id}
                className="min-w-0 justify-start gap-2"
                data-testid={`booth-theme-${id}`}
                onClick={() => tool.edit((d) => wearTheme(d, id))}
              >
                <span
                  aria-hidden
                  className="flex flex-none overflow-hidden rounded-sm border border-border-strong"
                >
                  {[t.paper, ...t.cuts.slice(0, 2)].map((c, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: 固定的三個色塊
                    <span key={i} className="h-5 w-3" style={{ background: backOf(c).a }} />
                  ))}
                </span>
                <span className="truncate">{t.label}</span>
              </Button>
            );
          })}
        </div>
      </Section>
      <Section title="寫字" persistKey="animal-booth:caption">
        <F.Text label="標題" rows={2} maxLength={60} {...paper('caption')} />
        <F.Text label="小字" maxLength={60} {...paper('note')} />
        <Button
          size="sm"
          onClick={() =>
            tool.edit((d) => {
              const t = new Date();
              d.paper.note = `${t.getFullYear()}.${String(t.getMonth() + 1).padStart(2, '0')}.${String(t.getDate()).padStart(2, '0')}`;
            })
          }
        >
          小字放今天的日期
        </Button>
        <Field label="字型" hint="相紙、文字貼紙、手舉牌都用這個字型。">
          <FontPicker
            value={tool.use((d) => d.font)}
            onChange={(v) =>
              tool.edit((d) => {
                d.font = v;
              })
            }
            previewText="最好的朋友"
          />
        </Field>
        <F.Color label="字的顏色" {...paper('ink')} />
        <F.Slide label="字的大小" min={0.4} max={2} step={0.05} unit="倍" {...paper('size')} />
      </Section>
      <Section title="濾鏡" persistKey="animal-booth:filter" summary={FILTER_LABEL[p.filter]}>
        <F.Seg
          label="濾鏡"
          {...paper('filter')}
          options={opts<FilterId>(FILTER_LABEL)}
          columns={3}
        />
      </Section>
      <Section title="相紙與邊框" persistKey="animal-booth:paper" defaultOpen={false}>
        {bleed ? (
          <p className="m-0 text-sm text-muted">滿版的版面沒有邊框，只有裝飾線看得到。</p>
        ) : (
          <>
            <F.Seg label="照片的形狀" {...paper('shape')} options={opts<CellShape>(SHAPE_LABEL)} />
            {p.shape === 'round' || p.shape === 'arch' ? (
              <F.Slide label="圓角" min={0} max={100} step={1} unit="%" {...paper('corner')} />
            ) : null}
            <F.Slide label="邊框粗細" min={-16} max={40} step={1} {...paper('thick')} />
          </>
        )}
        <F.Seg label="裝飾" {...paper('trim')} options={opts<Trim>(TRIM_LABEL)} columns={3} />
        {p.trim === 'none' ? null : <F.Color label="裝飾的顏色" {...paper('trimInk')} />}
        {bleed ? null : (
          <BackPicker
            label="相紙"
            value={p.back}
            onChange={(f) => tool.edit((d) => f(d.paper.back))}
          />
        )}
      </Section>
    </>
  );
}

/* ---------- 塗鴉 ---------- */
const WAVE = Array.from({ length: 21 }, (_, i) => [
  14 + i * 4.6,
  60 + Math.sin(i / 3.1) * 24,
]).flat();
const drawPen = (c: CanvasRenderingContext2D, v: PenId) => {
  if (v === 'eraser') {
    c.save();
    c.translate(60, 60);
    c.rotate(-0.6);
    c.fillStyle = '#ff9db5';
    c.beginPath();
    c.roundRect(-34, -18, 68, 36, 8);
    c.fill();
    c.fillStyle = '#f4f1f5';
    c.fillRect(-10, -18, 44, 36);
    c.strokeStyle = 'rgba(80,50,70,.4)';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-34, -18, 68, 36, 8);
    c.stroke();
    c.restore();
    return;
  }
  drawStroke(c, {
    pen: v,
    c: ['outline', 'hearts', 'candy'].includes(v)
      ? '#ff6f91'
      : ['stars', 'glitter', 'marker'].includes(v)
        ? '#f2b632'
        : '#7d8df0',
    w: 8,
    p: WAVE,
  });
};
const INKS = [
  '#ff6f91',
  '#ff9f5a',
  '#ffd23f',
  '#6cc48a',
  '#5fb4f0',
  '#8d7be8',
  '#ffffff',
  '#4a3f4c',
];
function Doodle() {
  const v = useView((s) => s.data);
  const strokes = tool.use((d) => d.marks.filter((m) => m.kind === 'pen').length);
  return (
    <Section title="塗鴉" persistKey="animal-booth:doodle">
      <Segmented
        aria-label="在相片上要做什麼"
        value={v.hand}
        options={[
          { value: 'pick', label: '搬貼紙' },
          { value: 'pen', label: '拿筆畫' },
        ]}
        onValueChange={(hand) => patchView({ hand, mark: null })}
      />
      <PartGrid<PenId | ''>
        label="筆"
        kind="pen"
        value={v.hand === 'pen' ? v.pen : ''}
        options={PENS.map((value) => ({ value, label: PEN_LABEL[value] }))}
        onChange={(pen) => pen && patchView({ pen, hand: 'pen', mark: null })}
        draw={drawPen as (c: CanvasRenderingContext2D, v: PenId | '') => void}
      />
      {v.pen === 'eraser' ? null : (
        <Field label="筆的顏色">
          <div className="flex flex-wrap items-center gap-1.5">
            {INKS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`顏色 ${c}`}
                aria-pressed={v.ink === c}
                className="focus-visible:focus-ring size-8 cursor-pointer rounded-full border-2 border-border aria-pressed:border-accent"
                style={{ background: c }}
                onClick={() => patchView({ ink: c })}
              />
            ))}
            <Ink aria-label="筆的顏色" value={v.ink} onChange={(ink) => patchView({ ink })} />
          </div>
        </Field>
      )}
      <Field label="粗細">
        <Slider
          value={v.width}
          min={3}
          max={50}
          step={1}
          onChange={(width) => patchView({ width })}
        />
      </Field>
      <Button
        icon={<Eraser />}
        disabled={!strokes}
        onClick={() =>
          tool.edit((d) => {
            d.marks = d.marks.filter((m) => m.kind !== 'pen');
          })
        }
      >
        塗鴉全部擦掉
      </Button>
    </Section>
  );
}

/* ---------- 貼紙 ---------- */
const drawPic = (c: CanvasRenderingContext2D, v: StickerId) => {
  /* 白色的貼紙在白底上看不到，墊一點顏色 */
  drawBack(
    c,
    THUMB,
    THUMB,
    { id: 'plain', a: '#dceaf3', b: '#ffffff', image: null, blur: 0 },
    null,
  );
  c.translate(THUMB / 2, THUMB / 2);
  drawSticker(c, v, STICKER_LIST[v].c, 84, 1);
};
function put(m: Sticker | Words): void {
  if (tool.now().marks.length >= MAX_MARKS) return;
  tool.edit((d) => {
    d.marks.push(m);
  });
  patchView({ mark: m.id, hand: 'pick' });
}
/** 新的貼紙放在相紙中間附近，每次錯開一點 */
const spot = (): [number, number] => [
  Math.round((Math.random() - 0.5) * 340),
  Math.round((Math.random() - 0.5) * 340),
];
const PHRASES = [
  '最好的朋友',
  '生日快樂',
  '大成功！',
  '最喜歡你',
  '今天也很可愛',
  '跑團中',
  '我們贏了',
  'SAN 值歸零',
  '謝謝大家',
  '下次再約',
];
function Stickers() {
  const [text, setText] = useState('最喜歡你');
  const [look, setLook] = useState<TextLook>('outline');
  const picked = useView((s) => s.data.mark);
  const mark = tool.use((d) => d.marks.find((m) => m.id === picked));
  const m = mark && isPic(mark) ? mark : null;
  const add = (t: string) => t.trim() && put(phrase(t, look, '#ff6f91', -1, ...spot(), 90));
  return (
    <>
      <Section
        title="貼紙"
        description="點一個就貼上去；在相片上拖曳可以搬，右下角的圓點可以放大和轉。"
        persistKey="animal-booth:stickers"
      >
        {m ? <Edit m={m} /> : null}
        <PartGrid<StickerId | ''>
          label="貼紙"
          kind="sticker"
          value=""
          options={STICKERS.map((value) => ({ value, label: STICKER_LIST[value].label }))}
          onChange={(v) =>
            v && put(sticker(v, -1, ...spot(), 210, Math.round((Math.random() - 0.5) * 24)))
          }
          draw={drawPic as (c: CanvasRenderingContext2D, v: StickerId | '') => void}
        />
        <Field label="自己的圖">
          <DocImage
            cutout
            assets={assets}
            value={null}
            maxSide={1000}
            label="放一張圖當貼紙"
            library="drawn"
            onChange={(ref) => {
              if (!ref) return;
              tool.edit((d) => {
                if (!d.images.some((i) => i.id === ref.id)) d.images.push(ref);
              });
              put({
                kind: 'pic',
                pic: 'image',
                image: ref,
                id: newId(),
                on: -1,
                x: 0,
                y: 0,
                size: 360,
                turn: 0,
                flip: false,
                c: '#ffffff',
              });
            }}
          />
        </Field>
      </Section>
      <Section title="文字貼紙" persistKey="animal-booth:words">
        <Field label="寫什麼">
          <TextArea
            rows={2}
            maxLength={80}
            value={text}
            onChange={(e) => setText(e.target.value)}
            data-testid="booth-words"
          />
        </Field>
        <Field label="樣子">
          <Segmented
            value={look}
            options={opts<TextLook>(TEXT_LOOK)}
            columns={3}
            onValueChange={setLook}
          />
        </Field>
        <Button
          variant="primary"
          disabled={!text.trim()}
          onClick={() => add(text)}
          data-testid="booth-add-words"
        >
          貼上去
        </Button>
        <Field label="常用的">
          <div className="flex flex-wrap gap-1.5">
            {PHRASES.map((t) => (
              <Button key={t} size="sm" onClick={() => add(t)}>
                {t}
              </Button>
            ))}
          </div>
        </Field>
      </Section>
    </>
  );
}
function Edit({ m }: { m: Sticker | Words }) {
  const live = (f: (x: Sticker | Words, v: number) => void) => (v: number) =>
    editMark(m.id, (x) => f(x, v));
  return (
    <div
      className="flex flex-col gap-3 rounded-md border border-accent/60 p-2.5"
      data-testid="booth-mark"
    >
      <div className="flex items-center gap-1">
        <strong className="min-w-0 flex-1 truncate text-sm">選了：{nameOfMark(m)}</strong>
        <IconButton
          size="sm"
          label="左右翻面"
          icon={<FlipHorizontal2 />}
          disabled={m.kind === 'text'}
          onClick={() =>
            editMark(m.id, (x) => {
              x.flip = !x.flip;
            })
          }
        />
        <IconButton
          size="sm"
          label="再貼一個"
          icon={<CopyPlus />}
          onClick={() => put({ ...structuredClone(m), id: newId(), x: m.x + 60, y: m.y + 60 })}
        />
        <IconButton
          size="sm"
          label="拿掉這一個"
          icon={<Trash2 />}
          onClick={() => removeMark(m.id)}
        />
      </div>
      {m.kind === 'text' ? (
        <>
          <Field label="文字">
            <TextArea
              rows={2}
              maxLength={80}
              value={m.text}
              onFocus={tool.gesture.begin}
              onBlur={tool.gesture.commit}
              onChange={(e) =>
                editMark(m.id, (x) => {
                  if (x.kind === 'text') x.text = e.target.value;
                })
              }
            />
          </Field>
          <Field label="樣子">
            <Segmented
              value={m.look}
              options={opts<TextLook>(TEXT_LOOK)}
              columns={3}
              onValueChange={(v) =>
                editMark(m.id, (x) => {
                  if (x.kind === 'text') x.look = v;
                })
              }
            />
          </Field>
        </>
      ) : null}
      {m.kind === 'pic' && m.pic === 'image' ? null : (
        <Field label="顏色">
          <Ink
            value={m.c}
            onChange={(c) =>
              editMark(m.id, (x) => {
                x.c = c;
              })
            }
          />
        </Field>
      )}
      <FieldRow>
        <Field label="大小">
          <Live
            value={m.size}
            min={24}
            max={1200}
            step={4}
            onChange={live((x, v) => {
              x.size = v;
            })}
          />
        </Field>
        <Field label="轉">
          <Live
            value={m.turn}
            min={-180}
            max={180}
            step={1}
            unit="°"
            onChange={live((x, v) => {
              x.turn = v;
            })}
          />
        </Field>
      </FieldRow>
    </div>
  );
}
export const PhotoPanel = () => (
  <Col>
    <Paper />
    <Doodle />
    <Stickers />
  </Col>
);
