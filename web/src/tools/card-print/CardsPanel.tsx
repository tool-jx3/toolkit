/**
 * 卡牌的設定欄：卡片清單（張數、這張的背面、排序、移除）、共用的背面、卡片尺寸、圖片放進卡片、紙張與排列、裁切線、雙面。
 */
import { ArrowLeftRight, ImagePlus, Trash2, Undo2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { pickFiles } from '@/core/files';
import {
  Button,
  Field,
  FieldRow,
  FileDrop,
  IconButton,
  Notice,
  NumberInput,
  Section,
  Segmented,
  Select,
  ThumbnailList,
  Toggle,
  useConfirm,
  useToast,
} from '@/ui';
import { cardGrid, perPage } from './layout';
import { addCardFiles, type BatchNotice, loadBackFile, thumbUrl, useThumbUrl } from './media';
import {
  BLEED_MAX,
  CARD_MAX,
  CARD_MIN,
  CARD_SIZES,
  type CardItem,
  type CardsSettings,
  COUNT_MAX,
  CUSTOM,
  GAP_MAX,
  GRID_MAX,
  MARGIN_MAX,
  paperSize,
  totalCards,
} from './model';
import { MmField, OffsetFields, PaperFields } from './parts';
import {
  clearCards,
  gesture,
  liveCards,
  moveCard,
  removeCard,
  setAllCounts,
  setCardBack,
  setCards,
  setCount,
  setSharedBack,
  useDoc,
} from './store';
import { S } from './strings';

const IMAGE_ACCEPT = 'image/*,.zip,application/zip';

export function useNotify() {
  const toast = useToast();
  return (n: BatchNotice | null) => {
    if (n) toast({ title: n.title, description: n.description, tone: n.tone });
  };
}

function useSettings(): CardsSettings {
  return useDoc((s) => s.data.cards.settings);
}

/* ---------- 卡片清單 ---------- */

function BackThumb({ id, label }: { id: string | null; label: string }) {
  const url = useThumbUrl(id);
  if (!id) return null;
  return url ? (
    <img src={url} alt={label} className="checker block size-8 rounded-sm object-contain" />
  ) : (
    <span className="block size-8 animate-pulse rounded-sm bg-surface-3" aria-hidden />
  );
}

function CardFields({ card }: { card: CardItem }) {
  const notify = useNotify();
  const name = card.name || S.untitled;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <div className="w-24">
        <NumberInput
          aria-label={S.countOf(name)}
          value={card.count}
          min={1}
          max={COUNT_MAX}
          step={1}
          precision={0}
          unit="張"
          size="sm"
          onChange={(v) => setCount(card.id, v)}
          onCommit={gesture.commit}
        />
      </div>
      <span className="text-muted text-xs">{S.ownBack}</span>
      <BackThumb id={card.back?.id ?? null} label={S.ownBack} />
      <IconButton
        label={S.ownBackSet(name)}
        icon={<ImagePlus />}
        size="sm"
        variant="ghost"
        onClick={async () => {
          const files = await pickFiles({ accept: IMAGE_ACCEPT });
          notify(await loadBackFile(files, (ref) => setCardBack(card.id, ref)));
        }}
      />
      {card.back ? (
        <IconButton
          label={S.ownBackClear(name)}
          icon={<Undo2 />}
          size="sm"
          variant="ghost"
          onClick={() => setCardBack(card.id, null)}
        />
      ) : (
        <span className="text-muted text-xs">{S.usesShared}</span>
      )}
    </div>
  );
}

interface Row {
  id: string;
  name: string;
  image?: string | null;
  meta?: string;
  card: CardItem;
}

function useRows(cards: readonly CardItem[]): Row[] {
  return cards.map((c) => ({
    id: c.id,
    name: c.name || S.untitled,
    meta: S.cardMeta(c.front.width, c.front.height),
    card: c,
  }));
}

function ThumbRows({ rows }: { rows: Row[] }) {
  const urls = useThumbUrls(rows.map((r) => r.card.front.id));
  const items = rows.map((r, i) => ({ ...r, image: urls[i] ?? null }));
  return (
    <ThumbnailList<Row>
      aria-label={S.cardsListLabel}
      layout="list"
      thumbSize={56}
      numbered
      items={items}
      onRemove={(id) => removeCard(id)}
      removeLabel={(it) => S.removeCard(it.name)}
      onReorder={(from, to) => moveCard(from, to)}
      renderFields={(it) => <CardFields card={it.card} />}
      empty={<p className="m-0 text-muted text-sm">{S.cardsEmpty}</p>}
    />
  );
}

/** 多張縮圖的網址（非同步產生，好了就更新） */
function useThumbUrls(ids: string[]): (string | null | undefined)[] {
  const key = ids.join('|');
  const [map, setMap] = useState<Record<string, string | null>>({});
  useEffect(() => {
    let alive = true;
    for (const id of new Set(key ? key.split('|') : [])) {
      void thumbUrl(id).then((u) => {
        if (alive) setMap((m) => (m[id] === u ? m : { ...m, [id]: u }));
      });
    }
    return () => {
      alive = false;
    };
  }, [key]);
  return ids.map((id) => map[id]);
}

export function CardListSection({ onFiles }: { onFiles: (files: File[]) => void }) {
  const cards = useDoc((s) => s.data.cards.cards);
  const rows = useRows(cards);
  const confirm = useConfirm();
  const [all, setAll] = useState(1);
  return (
    <Section title={S.cardsSection} persistKey="card-print:cards" defaultOpen>
      <div className="flex min-w-0 flex-col gap-3">
        <FileDrop
          onFiles={onFiles}
          accept={IMAGE_ACCEPT}
          multiple
          filterByAccept={false}
          label={S.cardsDrop}
          hint={S.cardsDropHint}
          buttonLabel={S.cardsDropButton}
          icon={<ImagePlus />}
          paste="document"
          aria-label={S.cardsDrop}
        />
        {cards.length ? (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <span className="text-sm" data-testid="cards-summary">
              {S.cardsSummary(cards.length, totalCards(cards))}
            </span>
            <Button
              size="sm"
              variant="ghost"
              icon={<Trash2 />}
              onClick={async () => {
                if (
                  await confirm({
                    title: S.clearCardsTitle,
                    description: S.clearCardsDesc,
                    danger: true,
                  })
                )
                  clearCards();
              }}
            >
              {S.clearCards}
            </Button>
          </div>
        ) : null}
        <ThumbRows rows={rows} />
        {cards.length > 1 ? (
          <div className="flex min-w-0 flex-wrap items-end gap-2">
            <Field label={S.setAllCount}>
              <NumberInput
                value={all}
                min={1}
                max={COUNT_MAX}
                step={1}
                precision={0}
                onChange={setAll}
              />
            </Field>
            <Button size="sm" onClick={() => setAllCounts(all)}>
              {S.setAllApply}
            </Button>
          </div>
        ) : null}
      </div>
    </Section>
  );
}

export function SharedBackSection() {
  const back = useDoc((s) => s.data.cards.back);
  const url = useThumbUrl(back?.id ?? null);
  const notify = useNotify();
  return (
    <Section title={S.backSection} persistKey="card-print:back" defaultOpen>
      <div className="flex min-w-0 flex-col gap-2">
        {back ? (
          <div className="flex min-w-0 items-center gap-3" data-testid="shared-back">
            {url ? (
              <img
                src={url}
                alt={S.backCurrent}
                className="checker block h-20 max-w-24 rounded-sm object-contain"
              />
            ) : (
              <span className="block h-20 w-14 animate-pulse rounded-sm bg-surface-3" aria-hidden />
            )}
            <span className="min-w-0 truncate text-sm">{back.name}</span>
            <IconButton
              label={S.backRemove}
              icon={<Trash2 />}
              variant="ghost"
              size="sm"
              onClick={() => setSharedBack(null)}
            />
          </div>
        ) : null}
        <FileDrop
          onFiles={async (files) => notify(await loadBackFile(files, (ref) => setSharedBack(ref)))}
          accept={IMAGE_ACCEPT}
          filterByAccept={false}
          label={S.backDrop}
          hint={S.backDropHint}
          buttonLabel={S.backDropButton}
          paste="focus"
          compact
          aria-label={S.backDrop}
        />
      </div>
    </Section>
  );
}

/* ---------- 尺寸與圖片 ---------- */

export function SizeSection() {
  const s = useSettings();
  const options = [
    ...CARD_SIZES.map((c) => ({
      value: c.id,
      label: S.sizeOption(S.sizeLabels[c.id] ?? c.id, c.w, c.h),
    })),
    { value: CUSTOM, label: S.custom },
  ];
  return (
    <Section title={S.sizeSection} persistKey="card-print:size" defaultOpen>
      <Field label={S.sizePreset}>
        <Select
          value={s.sizePreset}
          options={options}
          onValueChange={(id) => {
            const p = CARD_SIZES.find((c) => c.id === id);
            setCards(p ? { sizePreset: id, w: p.w, h: p.h } : { sizePreset: CUSTOM });
          }}
          data-testid="card-size"
        />
      </Field>
      <div className="flex min-w-0 items-end gap-2">
        <FieldRow columns={2}>
          <MmField
            label={S.width}
            value={s.w}
            min={CARD_MIN}
            max={CARD_MAX}
            step={1}
            onChange={(w) => liveCards({ w, sizePreset: CUSTOM })}
          />
          <MmField
            label={S.height}
            value={s.h}
            min={CARD_MIN}
            max={CARD_MAX}
            step={1}
            onChange={(h) => liveCards({ h, sizePreset: CUSTOM })}
          />
        </FieldRow>
        <IconButton
          label={S.swapSize}
          icon={<ArrowLeftRight />}
          variant="ghost"
          onClick={() => {
            const p = CARD_SIZES.find((c) => c.w === s.h && c.h === s.w);
            setCards({ w: s.h, h: s.w, sizePreset: p ? p.id : CUSTOM });
          }}
        />
      </div>
    </Section>
  );
}

export function ImageSection() {
  const s = useSettings();
  return (
    <Section title={S.imageSection} persistKey="card-print:image" defaultOpen>
      <Field label={S.fit}>
        <Segmented
          value={s.fit}
          onValueChange={(fit) => setCards({ fit })}
          options={(['cover', 'contain', 'stretch'] as const).map((v) => ({
            value: v,
            label: S.fits[v],
          }))}
          fullWidth
        />
      </Field>
      <Field label={S.autoRotate} layout="inline" hint={S.autoRotateHint}>
        <Toggle checked={s.autoRotate} onCheckedChange={(autoRotate) => setCards({ autoRotate })} />
      </Field>
    </Section>
  );
}

/* ---------- 紙張與排列 ---------- */

export function PaperSection() {
  const s = useSettings();
  const page = paperSize(s.paper);
  const g = cardGrid(s, page);
  return (
    <Section title={S.paperSection} persistKey="card-print:paper" defaultOpen>
      <PaperFields
        value={s.paper}
        onChange={(patch) => setCards({ paper: { ...s.paper, ...patch } })}
      />
      <FieldRow columns={2}>
        <MmField
          label={S.margin}
          value={s.margin}
          min={0}
          max={MARGIN_MAX}
          hint={S.marginHint}
          onChange={(margin) => liveCards({ margin })}
        />
        <MmField
          label={S.gap}
          value={s.gap}
          min={0}
          max={GAP_MAX}
          onChange={(gap) => liveCards({ gap })}
        />
      </FieldRow>
      <MmField
        label={S.bleed}
        value={s.bleed}
        min={0}
        max={BLEED_MAX}
        hint={S.bleedHint}
        onChange={(bleed) => liveCards({ bleed })}
      />
      {s.bleed > 0 ? (
        <Field label={S.bleedFill} hint={S.bleedFillHint[s.bleedFill]}>
          <Segmented
            value={s.bleedFill}
            onValueChange={(bleedFill) => setCards({ bleedFill })}
            options={(['extend', 'included'] as const).map((v) => ({
              value: v,
              label: S.bleedFills[v],
            }))}
            fullWidth
          />
        </Field>
      ) : null}
      <Field label={S.turn} hint={S.turnHint}>
        <Segmented
          value={s.turn}
          onValueChange={(turn) => setCards({ turn })}
          options={(['auto', 'upright', 'sideways'] as const).map((v) => ({
            value: v,
            label: S.turns[v],
          }))}
        />
      </Field>
      <Field label={S.grid}>
        <Segmented
          value={s.autoGrid ? 'auto' : 'custom'}
          onValueChange={(v) =>
            setCards(
              v === 'auto'
                ? { autoGrid: true }
                : { autoGrid: false, cols: g?.cols ?? s.cols, rows: g?.rows ?? s.rows },
            )
          }
          options={[
            { value: 'auto', label: S.gridModes.auto },
            { value: 'custom', label: S.gridModes.custom },
          ]}
        />
      </Field>
      {!s.autoGrid ? (
        <>
          <FieldRow columns={2}>
            <Field label={S.cols}>
              <NumberInput
                value={s.cols}
                min={1}
                max={GRID_MAX}
                step={1}
                precision={0}
                onChange={gesture.live((cols: number) => setCards({ cols }))}
                onCommit={gesture.commit}
              />
            </Field>
            <Field label={S.rows}>
              <NumberInput
                value={s.rows}
                min={1}
                max={GRID_MAX}
                step={1}
                precision={0}
                onChange={gesture.live((rows: number) => setCards({ rows }))}
                onCommit={gesture.commit}
              />
            </Field>
          </FieldRow>
          {g ? <p className="m-0 text-muted text-xs">{S.gridMax(g.maxCols, g.maxRows)}</p> : null}
        </>
      ) : null}
      {g ? (
        <p className="m-0 text-sm" data-testid="per-page">
          {S.perPage(perPage(g), g.cols, g.rows)}
        </p>
      ) : (
        <Notice tone="warning">{S.noFit}</Notice>
      )}
    </Section>
  );
}

/* ---------- 裁切線 ---------- */

export function CutSection() {
  const s = useSettings();
  return (
    <Section title={S.cutSection} persistKey="card-print:cut" defaultOpen>
      <Field label={S.cutLines} hint={S.cutLineHint[s.cutLines] || undefined}>
        <Segmented
          value={s.cutLines}
          onValueChange={(cutLines) => setCards({ cutLines })}
          options={(['none', 'edge', 'full'] as const).map((v) => ({
            value: v,
            label: S.cutLineModes[v],
          }))}
        />
      </Field>
      <Field label={S.cornerMarks} layout="inline" hint={S.cornerMarksHint}>
        <Toggle
          checked={s.cornerMarks}
          onCheckedChange={(cornerMarks) => setCards({ cornerMarks })}
        />
      </Field>
      {s.duplex !== 'front' ? (
        <Field label={S.backMarks} layout="inline">
          <Toggle checked={s.backMarks} onCheckedChange={(backMarks) => setCards({ backMarks })} />
        </Field>
      ) : null}
    </Section>
  );
}

/* ---------- 雙面 ---------- */

export function DuplexSection({ calibration }: { calibration: React.ReactNode }) {
  const s = useSettings();
  const hasBack = useDoc((st) => !!st.data.cards.back || st.data.cards.cards.some((c) => c.back));
  const hasCards = useDoc((st) => st.data.cards.cards.length > 0);
  return (
    <Section title={S.duplexSection} persistKey="card-print:duplex" defaultOpen>
      <Field label={S.duplex} hint={S.duplexHint[s.duplex]}>
        <Segmented
          value={s.duplex}
          onValueChange={(duplex) => setCards({ duplex })}
          options={(['long', 'short', 'front'] as const).map((v) => ({
            value: v,
            label: S.duplexes[v],
          }))}
          fullWidth
        />
      </Field>
      {s.duplex !== 'front' && hasCards && !hasBack ? (
        <Notice tone="info">{S.noBacks}</Notice>
      ) : null}
      {s.duplex !== 'front' ? (
        <OffsetFields
          x={s.offsetX}
          y={s.offsetY}
          onChange={(patch) => liveCards(patch)}
          calibration={calibration}
        />
      ) : (
        /* 只印正面時偏移用不到，測試頁照樣可以下載（照長邊翻產生） */
        <div className="flex min-w-0 flex-col gap-1">
          {calibration}
          <p className="m-0 text-muted text-xs">{S.calibrationFrontOnly}</p>
        </div>
      )}
    </Section>
  );
}

export { addCardFiles };
