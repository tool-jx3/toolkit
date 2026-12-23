/** 塗鴉牆：噴滿一面牆的字與圖案，還能藏暗號。規格：docs/refactor/specs/graffiti-wall.md */
import { Dices, LayoutGrid } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { drawPicture } from '@/core/vector';
import { Button, Field, Notice, Section, TemplateGallery, ThumbChoice } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell, type PictureView } from '@/ui/PictureToolShell';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { fontsOf, placed, wallPicture } from './draw';
import {
  applyScene,
  arrange,
  clueSpots,
  DOODLES,
  FONTS,
  initialDoc,
  LIGHTS,
  MAX_MARKS,
  type Mark,
  newWord,
  PAINTS,
  SCENES,
  STYLES,
  type StyleId,
  tool,
  WALL_COLOR,
  WALLS,
  type WallDoc,
  type WallId,
} from './model';
import { sprayWord } from './spray';
import { DOODLE_LABEL, FONT_LABEL, LIGHT_LABEL, S, STYLE_LABEL, WALL_LABEL } from './strings';

const F = createDocFields(tool);
const THUMB = { w: 176, h: 100 };
const dice = () => 1 + Math.floor(Math.random() * 99_999);

function SceneThumb({ doc, tick }: { doc: WallDoc; tick: number }) {
  const [el, setEl] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const ctx = el?.getContext('2d');
    if (!ctx) return;
    const small = {
      ...doc,
      width: doc.width / 2,
      height: doc.height / 2,
      marks: doc.marks.map((m) => ({ ...m, size: Math.round(m.size / 2) })),
      noise: 0,
    };
    drawPicture(ctx, wallPicture(small, tick), (THUMB.w * 2) / small.width);
  }, [el, doc, tick]);
  return (
    <canvas
      ref={setEl}
      width={THUMB.w * 2}
      height={THUMB.h * 2}
      className="block size-full object-cover"
    />
  );
}
const SCENE_DOCS = SCENES.map((s) => {
  const d = initialDoc();
  applyScene(d, s);
  return { s, d };
});
function Scenes() {
  const words = SCENE_DOCS.flatMap(({ d }) => d.marks.map((m) => m.text)).join('');
  const fonts = SCENE_DOCS.flatMap(({ d }) => fontsOf({ ...d, noise: 0 }).fonts);
  const tick = usePictureFonts([...new Map(fonts.map((f) => [f.join(), f])).values()], words);
  const templates = useMemo(
    () =>
      SCENE_DOCS.map(({ s, d }) => ({
        id: s.id,
        name: s.name,
        data: s,
        thumbnail: <SceneThumb doc={d} tick={tick} />,
      })),
    [tick],
  );
  return (
    <TemplateGallery
      templates={templates}
      size="sm"
      confirm={false}
      aria-label="情境"
      onApply={(t) => tool.edit((d) => applyScene(d, t.data))}
    />
  );
}

function MarkFields({ index }: { index: number }) {
  const m = tool.use((d) => d.marks[index]);
  if (!m) return null;
  const on = <K extends keyof Mark>(k: K) => ({
    get: (d: WallDoc) => (d.marks[index] ?? m)[k],
    set: (d: WallDoc, v: Mark[K]) => {
      const t = d.marks[index];
      if (t) t[k] = v;
    },
  });
  const paint = (i: 0 | 1 | 2) => ({
    get: (d: WallDoc) => (d.marks[index] ?? m).colors[i],
    set: (d: WallDoc, v: string) => {
      const t = d.marks[index];
      if (t) t.colors[i] = v;
    },
  });
  const two = m.kind === 'word' && ['block', 'bubble'].includes(m.style);
  const three = two || (m.kind === 'word' && ['scratch', 'poster'].includes(m.style));
  return (
    <>
      <F.Seg
        label="種類"
        {...on('kind')}
        options={[
          { value: 'word', label: '字' },
          { value: 'doodle', label: '手繪圖案' },
          { value: 'emblem', label: '標誌' },
        ]}
      />
      {m.kind === 'word' && (
        <>
          <F.Text label="寫什麼" maxLength={24} testId="graffiti-text" {...on('text')} />
          <Field label="樣式">
            <ThumbChoice
              aria-label="樣式"
              value={m.style}
              onValueChange={(v: StyleId) =>
                tool.edit((d) => {
                  const t = d.marks[index];
                  if (t) t.style = v;
                })
              }
              options={STYLES.map((value) => ({ value, label: STYLE_LABEL[value] }))}
              thumbWidth={132}
              thumbHeight={72}
              minItemWidth={92}
              draw={(ctx, v) => {
                const light = m.colors[0] === '#ffffff' || v === 'scratch';
                ctx.fillStyle = light ? '#4d4a50' : '#c9c5bd';
                ctx.fillRect(0, 0, 132, 72);
                const text = Array.from(m.text.trim() || '字')
                  .slice(0, 2)
                  .join('');
                const s = sprayWord(
                  { ...m, id: 'thumb', text, style: v, size: 88, drips: 20 },
                  1,
                  new Map(),
                );
                const k = Math.min(118 / s.w, 62 / s.h);
                ctx.translate(66, v === 'poster' ? 32 : 40);
                ctx.scale(k, k);
                ctx.drawImage(s.canvas, -s.canvas.width / 2, -s.canvas.height / 2);
              }}
            />
          </Field>
          <F.Pick
            label="字型"
            {...on('font')}
            options={FONTS.map((value) => ({ value, label: FONT_LABEL[value] }))}
          />
        </>
      )}
      {m.kind === 'doodle' && (
        <F.Pick
          label="圖案"
          {...on('doodle')}
          options={DOODLES.map((value) => ({ value, label: DOODLE_LABEL[value] }))}
        />
      )}
      {m.kind === 'emblem' && (
        <Field label="標誌">
          <EmblemPicker
            value={m.emblem}
            onChange={(v) =>
              tool.edit((d) => {
                const t = d.marks[index];
                if (t && v) t.emblem = v;
              })
            }
          />
        </Field>
      )}
      <Field label="漆的配色">
        <div className="flex flex-wrap gap-1.5">
          {PAINTS.map((p, i) => (
            <button
              key={p[0]}
              type="button"
              aria-label={`配色 ${i + 1}`}
              className="flex overflow-hidden rounded-md border border-border-strong hover:border-accent"
              onClick={() =>
                tool.edit((d) => {
                  const t = d.marks[index];
                  if (t) t.colors = [...p];
                })
              }
            >
              {p.map((c) => (
                <span key={c} className="block h-6 w-3.5" style={{ background: c }} />
              ))}
            </button>
          ))}
        </div>
      </Field>
      <F.Color label="漆的顏色" {...paint(0)} />
      {two && <F.Color label="第二個顏色" {...paint(1)} />}
      {three && <F.Color label="線的顏色" {...paint(2)} />}
      <F.Slide label="大小" min={20} max={700} unit="px" {...on('size')} />
      <F.Slide label="傾斜" min={-180} max={180} unit="°" {...on('tilt')} />
      {!(m.kind === 'word' && (m.style === 'poster' || m.style === 'scratch')) && (
        <F.Slide label="往下流" min={0} max={100} unit="%" {...on('drips')} />
      )}
    </>
  );
}
function MarksTab({ picked, onPicked }: { picked: string | null; onPicked: (id: string) => void }) {
  const marks = tool.use((d) => d.marks);
  const index = pickedIndex(marks, picked);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="情境" persistKey="graffiti-wall:scene">
        <Scenes />
      </Section>
      <Section title="主要的塗鴉" persistKey="graffiti-wall:marks">
        <PickList
          aria-label="主要的塗鴉"
          items={marks}
          selectedId={picked}
          onSelect={onPicked}
          onItems={(fn) => tool.edit((d) => fn(d.marks))}
          create={() => newWord(marks.length)}
          name={(m) =>
            m.kind === 'word'
              ? m.text || '（空白）'
              : m.kind === 'doodle'
                ? DOODLE_LABEL[m.doodle]
                : '標誌'
          }
          meta={(m) => (m.kind === 'word' ? STYLE_LABEL[m.style] : '')}
          max={MAX_MARKS}
          addLabel="加一個塗鴉"
          removeLabel="拿掉這一個"
          empty="牆上只有舊塗鴉。"
        />
        <Button onClick={() => tool.edit((d) => arrange(d, dice()))} disabled={marks.length < 2}>
          <LayoutGrid className="size-4" aria-hidden="true" />
          自動換位置
        </Button>
        {index >= 0 && <MarkFields index={index} />}
      </Section>
    </div>
  );
}
function WallTab() {
  const wall = tool.use((d) => d.wall);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="牆" persistKey="graffiti-wall:wall">
        <F.Pick
          label="牆的種類"
          get={() => wall}
          set={(d, v: WallId) => {
            d.wall = v;
            d.wallColor = WALL_COLOR[v];
          }}
          options={WALLS.map((value) => ({ value, label: WALL_LABEL[value] }))}
        />
        <F.Color label="牆的顏色" {...F.on('wallColor')} />
        <F.Slide
          label="老舊"
          min={0}
          max={100}
          unit="%"
          hint="裂縫、水漬、漆褪色。"
          {...F.on('wear')}
        />
        <F.Pick
          label="光"
          {...F.on('light')}
          options={LIGHTS.map((value) => ({ value, label: LIGHT_LABEL[value] }))}
        />
        <F.Num label="寬" min={400} max={2560} unit="px" {...F.on('width')} />
        <F.Num label="高" min={300} max={2560} unit="px" {...F.on('height')} />
      </Section>
      <Section title="背景的舊塗鴉" persistKey="graffiti-wall:noise">
        <F.Slide label="多滿" min={0} max={100} unit="%" {...F.on('noise')} />
        <F.Text
          label="寫什麼"
          rows={4}
          maxLength={600}
          placeholder={'一行一個，例如：\n黑犬組\nNOX\n別信他'}
          hint="空著就用內建的字。"
          {...F.on('words')}
        />
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.seed = dice();
            })
          }
        >
          <Dices className="size-4" aria-hidden="true" />
          換一批
        </Button>
      </Section>
    </div>
  );
}
function ClueTab() {
  const missing = tool.use((d) => clueSpots(d).missing.join('、'));
  const clue = tool.use((d) => d.clue);
  return (
    <Section title="藏暗號" persistKey="graffiti-wall:clue">
      <F.Text
        label="暗號"
        maxLength={24}
        placeholder="例如：地下三樓"
        hint="這些字要出現在主要的塗鴉裡。"
        testId="graffiti-clue"
        {...F.on('clue')}
      />
      {missing && <Notice tone="warning">牆上沒有這些字：{missing}。把它們加進某一個塗鴉。</Notice>}
      {clue.trim() && (
        <>
          <F.Switch
            label="把暗號的字塗成另一個顏色"
            hint="關掉的話，玩家只能靠別的線索找。"
            {...F.on('clueTint')}
          />
          <F.Color label="暗號的顏色" {...F.on('clueColor')} />
        </>
      )}
      <F.Text label="檔名用的標題" maxLength={40} {...F.on('title')} />
    </Section>
  );
}
export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const need = useMemo(() => fontsOf(d), [d]);
  const tick = usePictureFonts(need.fonts, need.chars);
  const [picked, setPicked] = useState<string | null>(null);
  const [tab, setTab] = useState('marks');
  const boxes = useMemo(() => placed(d, tick), [d, tick]);
  const views = useMemo((): PictureView[] => {
    const handles = (
      <PictureHandles
        label="塗鴉的位置"
        width={d.width}
        height={d.height}
        items={boxes.map((b, i) => ({
          ...b,
          label: `拖曳移動：${d.marks[i]?.text || '圖案'}`,
        }))}
        selectedId={picked}
        onSelect={(id) => {
          setPicked(id);
          setTab('marks');
        }}
        onMove={(id, x, y) =>
          tool.edit((v) => {
            const m = v.marks.find((t) => t.id === id);
            if (!m) return;
            m.x = Math.round((x / v.width) * 100);
            m.y = Math.round((y / v.height) * 100);
          })
        }
        gesture={tool.gesture}
      />
    );
    return [
      { value: 'wall', label: '牆', picture: () => wallPicture(d, tick), overlay: handles },
      ...(d.clue.trim()
        ? [{ value: 'answer', label: '暗號的答案', picture: () => wallPicture(d, tick, true) }]
        : []),
    ];
  }, [d, tick, boxes, picked]);
  return (
    <PictureToolShell
      tool={tool}
      id="graffiti-wall"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tab={tab}
      onTab={setTab}
      tabs={[
        {
          value: 'marks',
          label: '塗鴉',
          content: <MarksTab picked={picked} onPicked={setPicked} />,
        },
        { value: 'wall', label: '牆', content: <WallTab /> },
        { value: 'clue', label: '暗號', content: <ClueTab /> },
      ]}
      views={views}
    />
  );
}
