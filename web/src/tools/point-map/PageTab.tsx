/** 「樓層」分頁：這一頁的名稱、說明、紙的大小、背景圖（規格 F09～F12） */
import { ArrowLeft, ArrowRight, Copy, Trash2 } from 'lucide-react';
import { ImageLoadError, useAssetBitmaps } from '@/core/assets';
import {
  Button,
  Field,
  FieldRow,
  FileDrop,
  Notice,
  Section,
  Segmented,
  useConfirm,
  useToast,
} from '@/ui';
import { duplicatePage, movePage, patchPage, removePage, setSheet } from './actions';
import { NumberField, SliderField, Switch, TextField } from './fields';
import { IMAGE_ACCEPT, loadBackdrop } from './images';
import { pageTitle } from './listing';
import { type Backdrop, LIMITS, type Page, SHEET_MAX, SHEET_MIN } from './model';
import { assets, pageNow, pageOf, useDoc, useView } from './store';
import { S } from './strings';

const SIZES = {
  wide: { w: 1400, h: 900 },
  tall: { w: 1000, h: 1400 },
  square: { w: 1200, h: 1200 },
} as const;
type SizeId = keyof typeof SIZES;

const NO_IDS: readonly string[] = [];

/** 填滿或整張放進去：置中 */
function fitBackdrop(page: Page, b: Backdrop, cover: boolean): Partial<Backdrop> {
  const kx = page.w / b.image.width;
  const ky = page.h / b.image.height;
  const scale = cover ? Math.max(kx, ky) : Math.min(kx, ky);
  return {
    scale,
    x: Math.round((page.w - b.image.width * scale) / 2),
    y: Math.round((page.h - b.image.height * scale) / 2),
  };
}

function BackdropSection({ page }: { page: Page }) {
  const toast = useToast();
  const b = page.backdrop;
  const { missing } = useAssetBitmaps(assets, b ? [b.image.id] : NO_IDS);
  const patch = (v: Partial<Backdrop>) => {
    if (b) patchPage(page.id, { backdrop: { ...b, ...v } });
  };
  const load = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    const id = pageNow().id;
    try {
      await loadBackdrop(file, ({ ref, persisted }) => {
        const base: Backdrop = { image: ref, x: 0, y: 0, scale: 1, opacity: 1, secret: false };
        patchPage(id, { backdrop: { ...base, ...fitBackdrop(page, base, true) } });
        if (!persisted) toast({ title: S.backdrop.notSaved, tone: 'warning' });
      });
    } catch (e) {
      toast({
        title: S.backdrop.failed(e instanceof ImageLoadError ? e.fileName : file.name),
        tone: 'danger',
      });
    }
  };
  return (
    <Section title={S.backdrop.title} persistKey="point-map:backdrop">
      <FileDrop
        accept={IMAGE_ACCEPT}
        multiple={false}
        compact
        label={b ? b.image.name || S.backdrop.replace : S.backdrop.drop}
        buttonLabel={b ? S.backdrop.replace : S.backdrop.choose}
        aria-label={S.backdrop.title}
        onFiles={load}
      />
      {b ? (
        <>
          {missing.length ? <Notice tone="warning">{S.backdrop.missing}</Notice> : null}
          <SliderField
            label={S.backdrop.opacity}
            value={Math.round(b.opacity * 100)}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => patch({ opacity: v / 100 })}
          />
          <SliderField
            label={S.backdrop.scale}
            value={Math.round(b.scale * 100)}
            min={5}
            max={400}
            unit="%"
            onChange={(v) => {
              /* 以圖的中心縮放 */
              const scale = v / 100;
              const cx = b.x + (b.image.width * b.scale) / 2;
              const cy = b.y + (b.image.height * b.scale) / 2;
              patch({
                scale,
                x: Math.round(cx - (b.image.width * scale) / 2),
                y: Math.round(cy - (b.image.height * scale) / 2),
              });
            }}
          />
          <FieldRow columns={2}>
            <NumberField
              label={S.place.x}
              value={b.x}
              min={-SHEET_MAX}
              max={SHEET_MAX}
              unit="px"
              onChange={(x) => patch({ x })}
            />
            <NumberField
              label={S.place.y}
              value={b.y}
              min={-SHEET_MAX}
              max={SHEET_MAX}
              unit="px"
              onChange={(y) => patch({ y })}
            />
          </FieldRow>
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" onClick={() => patch(fitBackdrop(page, b, true))}>
              {S.backdrop.cover}
            </Button>
            <Button size="sm" onClick={() => patch(fitBackdrop(page, b, false))}>
              {S.backdrop.contain}
            </Button>
            <Button
              size="sm"
              icon={<Trash2 />}
              onClick={() => patchPage(page.id, { backdrop: null })}
            >
              {S.backdrop.remove}
            </Button>
          </div>
          <Switch
            label={S.backdrop.secret}
            checked={b.secret}
            onChange={(secret) => patch({ secret })}
          />
        </>
      ) : null}
    </Section>
  );
}

export function PageTab() {
  const pages = useDoc((s) => s.data.pages);
  const pageId = useView((s) => s.data.pageId);
  const page = useDoc((s) => pageOf(s.data, pageId));
  const confirm = useConfirm();
  const toast = useToast();
  const index = pages.indexOf(page);
  const size =
    (Object.keys(SIZES) as SizeId[]).find((k) => SIZES[k].w === page.w && SIZES[k].h === page.h) ??
    'custom';
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title={S.page.title} fixed>
        <Field label={S.page.name}>
          <TextField
            value={page.name}
            max={LIMITS.name}
            placeholder={S.page.namePlaceholder}
            onChange={(name) => patchPage(page.id, { name })}
            data-testid="page-name"
          />
        </Field>
        <Field label={S.page.text}>
          <TextField
            rows={2}
            value={page.text}
            max={LIMITS.text}
            onChange={(text) => patchPage(page.id, { text })}
          />
        </Field>
        <Field label={S.page.memo}>
          <TextField
            rows={2}
            value={page.memo}
            max={LIMITS.text}
            onChange={(memo) => patchPage(page.id, { memo })}
          />
        </Field>
        <Switch
          label={S.page.secret}
          checked={page.secret}
          onChange={(secret) => patchPage(page.id, { secret })}
        />
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            icon={<ArrowLeft />}
            disabled={index <= 0}
            onClick={() => movePage(page.id, -1)}
          >
            {S.page.up}
          </Button>
          <Button
            size="sm"
            icon={<ArrowRight />}
            disabled={index >= pages.length - 1}
            onClick={() => movePage(page.id, 1)}
          >
            {S.page.down}
          </Button>
          <Button
            size="sm"
            icon={<Copy />}
            onClick={() => {
              const reason = duplicatePage();
              if (reason) toast({ title: reason, tone: 'warning', replace: true });
            }}
          >
            {S.page.duplicate}
          </Button>
          <Button
            size="sm"
            icon={<Trash2 />}
            disabled={pages.length < 2}
            onClick={async () => {
              const ok =
                !page.places.length ||
                (await confirm({
                  title: S.page.removeAsk,
                  description: S.page.removeText(pageTitle(page, index), page.places.length),
                  confirmLabel: S.item.remove,
                  danger: true,
                }));
              if (ok) removePage(page.id);
            }}
          >
            {S.page.remove}
          </Button>
        </div>
      </Section>
      <Section
        title={S.page.size}
        persistKey="point-map:sheet"
        summary={`${page.w} × ${page.h} px`}
      >
        <Segmented
          aria-label={S.page.size}
          value={size}
          onValueChange={(v) => {
            if (v !== 'custom') setSheet(page.id, SIZES[v].w, SIZES[v].h);
          }}
          options={[
            ...(Object.keys(SIZES) as SizeId[]).map((v) => ({ value: v, label: S.page.sizes[v] })),
            ...(size === 'custom'
              ? [{ value: 'custom' as const, label: S.page.sizes.custom }]
              : []),
          ]}
        />
        <FieldRow columns={2}>
          <NumberField
            label={S.page.width}
            value={page.w}
            min={SHEET_MIN}
            max={SHEET_MAX}
            unit="px"
            onChange={(w) => setSheet(page.id, w, page.h)}
          />
          <NumberField
            label={S.page.height}
            value={page.h}
            min={SHEET_MIN}
            max={SHEET_MAX}
            unit="px"
            onChange={(h) => setSheet(page.id, page.w, h)}
          />
        </FieldRow>
      </Section>
      <BackdropSection key={page.id} page={page} />
    </div>
  );
}
