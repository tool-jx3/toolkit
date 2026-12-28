/** 線索卡與盤面：選主題就有整套花飾的卡片，排成盤面、送進 CCFOLIA。規格：docs/refactor/specs/evidence-cards.md */
import { useDeferredValue, useMemo, useState } from 'react';
import { loadAssetBitmaps, useAssetBitmaps } from '@/core/assets';
import { Button, Field, Section, Toggle } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { pickedIndex } from '@/ui/PickList';
import { PictureHandles } from '@/ui/PictureHandles';
import { PicturePdfButton } from '@/ui/PicturePdf';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { SendCardsButton } from '@/ui/SendCards';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { useZipJob } from '@/ui/useZipJob';
import { BoardLayer } from './BoardLayer';
import { BoardTab, placeCard } from './BoardTab';
import { editCard } from './bind';
import { boardFinish } from './board';
import { CardTab } from './CardTab';
import { backFace, frontFace, type Photos } from './face';
import { LookTab } from './LookTab';
import { lookOf, printSize, sizeOf } from './look';
import { assets, type Card, cardTitle, imageIds, TOOL_ID, tool } from './model';
import { allFaces, fontsOf, overview, roomZip, sentCards } from './output';
import { S } from './strings';
import { TextTab } from './TextTab';
import { type DesignChoice, DesignChoices } from './Thumb';

const files = docAssets(tool, assets, imageIds);
type Bitmaps = ReadonlyMap<string, { width: number; height: number }>;
const photosFrom =
  (bitmaps: Bitmaps): Photos =>
  (id) => {
    const b = id ? bitmaps.get(id) : undefined;
    return b
      ? { source: b as unknown as CanvasImageSource, width: b.width, height: b.height }
      : null;
  };
const now = async (): Promise<Photos> =>
  photosFrom(
    await loadAssetBitmaps(
      assets,
      imageIds(tool.now()).filter((x): x is string => !!x),
    ),
  );

/** 預覽下面的六種方案：只換花樣編號，已經指定的零件不動 */
function Six({ card, photos }: { card: Card; photos: Photos }) {
  const [page, setPage] = useState(0);
  const { design } = card;
  const choices = useMemo<DesignChoice[]>(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        value: `${page * 6 + i}`,
        label: `編號 ${page * 6 + i}`,
        design: { ...design, seed: page * 6 + i },
      })),
    [design, page],
  );
  return (
    <Section
      title="六種方案"
      description="同一個主題換不同的搭配，已經指定的零件不會變。"
      persistKey="evidence-cards:six"
      actions={
        <Button
          size="sm"
          data-testid="evidence-more"
          onClick={() => setPage((p) => (p + 1) % 9999)}
        >
          再六種
        </Button>
      }
    >
      <DesignChoices
        card={card}
        choices={choices}
        value={`${design.seed}`}
        photos={photos}
        label="六種方案"
        min={96}
        testId="evidence-six"
        onPick={(c) =>
          editCard(card.id, (q) => {
            q.design.seed = Number(c.value);
          })
        }
      />
    </Section>
  );
}
function Output({ card, photos }: { card: Card; photos: Photos }) {
  const zip = useZipJob();
  const [ground, setGround] = useState(false);
  const count = tool.use((d) => d.cards.length);
  const placed = tool.use((d) => d.board.items.length);
  const [w, h] = printSize(card.design);
  return (
    <>
      <Section
        title="CCFOLIA 房間"
        description="把盤面變成房間 ZIP：每張卡是一個螢幕面板，設好背面的可以在 CCFOLIA 裡翻面。"
        persistKey="evidence-cards:room"
      >
        {zip.notice}
        <Field
          label="連底圖一起"
          hint={ground ? '會換掉房間現在的背景與前景。' : '只加卡片，不動房間現在的背景。'}
          layout="inline"
        >
          <Toggle checked={ground} onCheckedChange={setGround} />
        </Field>
        <Button
          variant="primary"
          wrap
          disabled={zip.busy || !placed}
          loading={zip.id === 'room'}
          data-testid="evidence-room"
          onClick={() =>
            void zip.run('room', async (p) => roomZip(tool.now(), await now(), ground, p))
          }
        >
          {placed ? `下載房間檔（${placed} 個）` : '盤面上還沒有東西'}
        </Button>
      </Section>
      <Section title="印出來" persistKey="evidence-cards:print">
        <PicturePdfButton
          label={`這一張做成 ${w} × ${h} mm 的 PDF（正反面）`}
          name={`${cardTitle(card)}-列印`}
          size={{ width: w, height: h }}
          build={() => {
            const back = backFace(card, photos);
            return [
              { picture: frontFace(card, photos).picture },
              ...(back ? [{ picture: back.picture }] : []),
            ];
          }}
          testId="evidence-pdf"
        />
        <SendCardsButton
          from={TOOL_ID}
          disabled={!count}
          sizeMm={{ w, h }}
          make={async () => {
            const d = tool.now();
            return sentCards(d, await now(), (p) => {
              void p;
              return POLISH.finish(d.polish, undefined);
            });
          }}
        />
        <p className="m-0 text-sm text-muted">送到卡牌列印會連背面一起排進 A4，附裁切線。</p>
      </Section>
    </>
  );
}
export function App() {
  const doc = useDeferredValue(usePictureDoc(tool));
  const [id, setId] = useState<string | null>(null);
  const [tab, setTab] = useState('card');
  const [view, setView] = useState('front');
  const [picked, setPicked] = useState<string[]>([]);
  const [label, setLabel] = useState<string | null>(null);
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(doc).filter((x): x is string => !!x),
  );
  const photos = useMemo<Photos>(() => photosFrom(bitmaps as Bitmaps), [bitmaps]);
  const card = doc.cards[pickedIndex(doc.cards, id)]!;
  const need = useMemo(() => {
    const list = fontsOf(doc.cards);
    const board = lookOf(doc.board.design).title;
    return {
      fonts: [
        ...list.map((f) => [f.family, f.weight] as const),
        [board.family, board.weight] as const,
      ],
      text: list.map((f) => f.text).join('') + doc.board.items.map((i) => i.text).join(''),
    };
  }, [doc.cards, doc.board]);
  const tick = usePictureFonts(need.fonts, need.text);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（tick 變了）要重畫
  const front = useMemo(() => frontFace(card, photos), [card, photos, tick]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（tick 變了）要重畫
  const back = useMemo(() => backFace(card, photos), [card, photos, tick]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 盤面、卡片、字型變了才重畫
  const finish = useMemo(
    () => boardFinish(doc, photos, tick),
    [doc.board, doc.cards, photos, tick],
  );
  const { w, h } = doc.board;
  const live = tool.use((d) => d.board);
  const all = tool.use((d) => d);
  const current = tool.use((d) => d.cards.find((c) => c.id === card.id)) ?? card;
  const [cw, ch] = sizeOf(card.design);
  const base = doc.title.trim() || S.name;
  const views = useMemo(
    () => [
      {
        value: 'front',
        label: '正面',
        name: `${cardTitle(card)}-正面`,
        picture: () => front.picture,
        overlay: card.labels.length ? (
          <PictureHandles
            width={cw}
            height={ch}
            label="自由文字"
            selectedId={label}
            onSelect={setLabel}
            gesture={tool.gesture}
            items={card.labels.map((l) => ({
              id: l.id,
              label: l.text || '自由文字',
              x: l.x * cw,
              y: l.y * ch,
              w: (Math.max(2, [...l.text].length) * l.size * Math.min(cw, ch)) / 100,
              h: (l.size * 1.5 * Math.min(cw, ch)) / 100,
            }))}
            onMove={(lid, x, y) =>
              editCard(card.id, (c) => {
                const l = c.labels.find((v) => v.id === lid);
                if (l) {
                  l.x = x / cw;
                  l.y = y / ch;
                }
              })
            }
          />
        ) : undefined,
      },
      ...(back
        ? [
            {
              value: 'back',
              label: '背面',
              name: `${cardTitle(card)}-背面`,
              picture: () => back.picture,
            },
          ]
        : []),
      {
        value: 'all',
        label: '全部卡片',
        name: `${base}-總覽`,
        picture: () => overview(doc, photos),
      },
      {
        value: 'board',
        label: '盤面',
        name: `${base}-盤面`,
        picture: () => ({ width: w, height: h, items: [] }),
        finish,
        overlay: (
          <BoardLayer
            board={live}
            doc={all}
            picked={picked}
            setPicked={setPicked}
            onDropCard={(cid, x, y) => setPicked([placeCard(cid, x, y)])}
          />
        ),
      },
    ],
    [card, front, back, doc, photos, finish, w, h, live, all, picked, label, cw, ch, base],
  );
  const shown = views.some((v) => v.value === view) ? view : 'front';
  const goTab = (t: string) => {
    setTab(t);
    if (t === 'board') setView('board');
    else if (t !== 'output' && t !== 'polish' && view === 'board') setView('front');
  };
  const goView = (v: string) => {
    setView(v);
    if (v === 'board' && tab !== 'output' && tab !== 'polish') setTab('board');
    else if (v !== 'board' && tab === 'board') setTab('card');
  };
  return (
    <PictureToolShell
      polish={POLISH}
      pictureFonts={false}
      tool={tool}
      id="evidence"
      name={S.name}
      title={doc.title}
      usage={S.usage}
      files={files}
      tab={tab}
      onTab={goTab}
      view={shown}
      onView={goView}
      tabs={[
        { value: 'card', label: '卡片', content: <CardTab card={current} setId={setId} /> },
        { value: 'look', label: '外觀', content: <LookTab card={current} photos={photos} /> },
        { value: 'text', label: '文字', content: <TextTab card={current} /> },
        {
          value: 'board',
          label: '盤面',
          content: (
            <BoardTab
              card={current}
              photos={photos}
              tick={tick}
              picked={picked}
              setPicked={setPicked}
            />
          ),
        },
      ]}
      views={views}
      stage={{ maxViewportHeight: shown === 'front' ? 'min(52dvh, 620px)' : 'min(72dvh, 860px)' }}
      below={
        front.tight && shown === 'front'
          ? '內文太長，縮到最小還是放不下。刪短一點、換大一點的卡，或把一部分移到背面。'
          : undefined
      }
      strip={shown === 'front' && tab !== 'board' ? <Six card={card} photos={photos} /> : undefined}
      bundle={{
        label: `全部 ${doc.cards.length} 張的正反面（ZIP）`,
        pictures: () => allFaces(doc, photos),
      }}
      output={<Output card={card} photos={photos} />}
    />
  );
}
