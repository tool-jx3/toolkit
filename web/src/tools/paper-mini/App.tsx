/** 紙立牌：把立繪印成剪下來、摺一摺的紙棋子。規格：docs/refactor/specs/paper-mini.md */
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { type AssetImageRef, useAssetBitmaps } from '@/core/assets';
import type { SampleSpec } from '@/core/figure/sample';
import { Button, Field, Section, Segmented, Tabs } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PicturePdfButton } from '@/ui/PicturePdf';
import { useSamplePeople } from '@/ui/useSamplePerson';
import { type Art, foldedPicture, type Images, pagePicture, ratioOf } from './art';
import { layoutPages } from './layout';
import {
  assets,
  BACKS,
  imageIds,
  MAX_MINIS,
  type Mini,
  type MiniDoc,
  newMini,
  paperOf,
  tool,
} from './model';
import { BACK_LABEL, BASE_HINT, BASE_LABEL, PAPER_LABEL, S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const nameOf = (m: Mini, i: number) => m.name.trim() || `第 ${i + 1} 個棋子`;

/** 還沒放圖的棋子輪流站這些人（內建的三個棋子：調查員、教徒、怪物） */
const PEOPLE: SampleSpec[] = [
  '巷口的偵探',
  '夜間的司祭',
  '紅龍的後裔',
  '王國的騎士',
  '森林的遊俠',
  '見習法師',
].map((person) => ({ person, height: 900 }));

/** 剪影：形狀照立繪、顏色全黑；同一張圖只做一次 */
const shadows = new WeakMap<object, Art>();
function shadowOf(img: Art): Art {
  const old = shadows.get(img);
  if (old) return old;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.drawImage(img, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(0, 0, c.width, c.height);
  }
  shadows.set(img, c);
  return c;
}

function MiniTab({ id, setId }: { id: string | null; setId: (v: string) => void }) {
  const minis = tool.use((d) => d.minis);
  const i = pickedIndex(minis, id);
  const m = minis[i];
  const on = <K extends keyof Mini>(k: K) => ({
    get: (d: MiniDoc) => (d.minis[i] ?? newMini())[k],
    set: (d: MiniDoc, v: Mini[K]) => {
      d.minis[i]![k] = v;
    },
  });
  const image = (label: string, k: 'image' | 'backImage') => (
    <Field label={label}>
      <DocImage
        cutout
        library="item"
        assets={assets}
        value={m?.[k] ?? null}
        maxSide={2000}
        onChange={(v: AssetImageRef | null) =>
          tool.edit((d) => {
            const x = d.minis.find((y) => y.id === m?.id);
            if (x) x[k] = v;
          })
        }
      />
    </Field>
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="棋子" persistKey="paper-mini:list">
        <PickList
          aria-label="棋子"
          items={minis}
          selectedId={m?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.minis))}
          create={newMini}
          name={nameOf}
          meta={(x) => `${x.height} mm × ${x.copies}`}
          max={MAX_MINIS}
          addLabel="加一個"
          removeLabel="拿掉這個"
          empty="還沒有棋子。"
        />
      </Section>
      {m ? (
        <Section title="這個棋子" persistKey="paper-mini:mini">
          {image('立繪', 'image')}
          <F.Text label="名字" maxLength={16} testId="mini-name" {...on('name')} />
          <F.Num
            label="高度（公釐）"
            hint="1 吋格的棋盤，人大約 35～45。"
            min={15}
            max={180}
            {...on('height')}
          />
          <F.Num label="幾份" min={1} max={50} {...on('copies')} />
          <F.Seg
            label="背面"
            columns={2}
            {...on('back')}
            options={BACKS.map((v) => ({ value: v, label: BACK_LABEL[v] }))}
          />
          {m.back === 'image' ? image('背面的圖', 'backImage') : null}
        </Section>
      ) : null}
    </div>
  );
}
function PaperTab() {
  const base = tool.use((d) => d.base);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="底座" persistKey="paper-mini:base">
        <F.Seg
          label="怎麼站"
          hint={BASE_HINT[base]}
          {...F.on('base')}
          options={(['fold', 'slot', 'tent'] as const).map((v) => ({
            value: v,
            label: BASE_LABEL[v],
          }))}
        />
        <F.Slide label="腳的長度" unit=" mm" min={5} max={30} {...F.on('baseSize')} />
      </Section>
      <Section title="紙" persistKey="paper-mini:paper">
        <F.Seg
          label="大小"
          {...F.on('paper')}
          options={(['a4', 'a3', 'letter'] as const).map((v) => ({
            value: v,
            label: PAPER_LABEL[v],
          }))}
        />
        <F.Switch label="橫的" {...F.on('landscape')} />
        <F.Slide
          label="紙邊留白"
          hint="印表機印不到邊，至少留 5 公釐。"
          unit=" mm"
          min={5}
          max={25}
          {...F.on('margin')}
        />
        <F.Color label="棋子的底色" {...F.on('paperColor')} />
        <F.Switch label="印剪裁線" {...F.on('border')} />
        <F.Switch label="印名字" {...F.on('names')} />
        <F.Switch label="印編號" hint="同一個棋子有好幾份時，從 1 開始編。" {...F.on('numbers')} />
      </Section>
    </div>
  );
}

export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const [id, setId] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const [view, setView] = useState<'page' | 'folded'>('page');
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const people = useSamplePeople(d.minis.some((m) => !m.image) ? PEOPLE : null);
  const images = useMemo<Images>(
    () => ({
      person: (m, dark) => {
        const at = d.minis.findIndex((x) => x.id === m.id);
        const c = people?.[at % people.length];
        return c && (dark ? shadowOf(c) : c);
      },
      get: (k) => bitmaps.get(k),
      shadow: (k) => {
        const b = bitmaps.get(k);
        return b && shadowOf(b);
      },
    }),
    [bitmaps, people, d.minis],
  );
  const layout = useMemo(() => layoutPages(d, ratioOf(images)), [d, images]);
  const total = layout.pages.length;
  const page = Math.min(at, Math.max(0, total - 1));
  const picked = d.minis[pickedIndex(d.minis, id)];
  const picture = useMemo(() => {
    const p = layout.pages.flat().find((x) => x.mini.id === picked?.id);
    return view === 'folded' && p
      ? foldedPicture(d, p, images)
      : pagePicture(d, layout, page, images);
  }, [d, layout, page, images, view, picked?.id]);
  const problem = total ? null : '還沒有可以印的棋子。';
  const count = layout.pages.flat().length;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="minis"
          items={[
            { value: 'minis', label: '棋子', content: <MiniTab id={id} setId={setId} /> },
            { value: 'paper', label: '底座與紙', content: <PaperTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <Section title="印出來" persistKey="paper-mini:pdf">
                    <PicturePdfButton
                      label={`存成 PDF（${count} 個、${total} 頁）`}
                      name={S.name}
                      size={paperOf(d)}
                      dpi={254}
                      build={() =>
                        layout.pages.map((_, i) => ({ picture: pagePicture(d, layout, i, images) }))
                      }
                      disabled={problem}
                      testId="mini-pdf"
                    />
                  </Section>
                  <PictureExport
                    current={{
                      name: `${S.name}-${page + 1}`,
                      picture: pagePicture(d, layout, page, images),
                    }}
                    bundle={{
                      label: `全部 ${total} 頁（ZIP）`,
                      name: S.name,
                      build: () => ({
                        pictures: layout.pages.map((_, i) => ({
                          name: `${S.name}-${i + 1}`,
                          picture: pagePicture(d, layout, i, images),
                        })),
                      }),
                    }}
                    disabled={problem}
                  />
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Segmented<'page' | 'folded'>
              aria-label="預覽"
              value={view}
              onValueChange={setView}
              options={[
                { value: 'page', label: '要印的紙' },
                { value: 'folded', label: '摺好的樣子' },
              ]}
            />
            {view === 'page' && total > 1 ? (
              <div className="flex items-center gap-2 text-sm">
                <Button
                  size="sm"
                  icon={<ChevronLeft />}
                  aria-label="上一頁"
                  disabled={page <= 0}
                  onClick={() => setAt(page - 1)}
                />
                <span className="tabular-nums">
                  {page + 1} / {total}
                </span>
                <Button
                  size="sm"
                  icon={<ChevronRight />}
                  aria-label="下一頁"
                  disabled={page >= total - 1}
                  onClick={() => setAt(page + 1)}
                />
              </div>
            ) : null}
            <span className="text-sm text-muted" data-testid="mini-count">
              {count} 個，{total} 頁
            </span>
          </div>
          {layout.tooBig.length ? (
            <p role="alert" className="m-0 rounded-md border border-border bg-surface p-3 text-sm">
              這張紙放不下：{layout.tooBig.map((i) => nameOf(d.minis[i]!, i)).join('、')}
              。改矮一點，或換大一點的紙。
            </p>
          ) : null}
          <PictureStage picture={picture} label="紙立牌預覽" testId="mini-canvas" />
        </div>
      }
    />
  );
}
