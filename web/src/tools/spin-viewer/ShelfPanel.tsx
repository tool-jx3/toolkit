/** 「展示架」分頁：把做好的角色一個一個放上去、排順序、選架子；右邊的檢視器、動圖、圖片 */
import { GripVertical, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { interactiveFileName } from '@/core/interactive';
import { spinRules } from '@/core/spin/rules';
import { mountShelf, paintShelf, type ShelfConfig, type ShelfLive } from '@/core/spin/shelf';
import { paintStage } from '@/core/spin/stage';
import { Button, Notice, Section, useToast } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { pickedIndex } from '@/ui/PickList';
import type { PictureView, PlayView } from '@/ui/PictureToolShell';
import { SortableList } from '@/ui/SortableList';
import { useFacesVersion } from '@/ui/usePictureFaces';
import type { Shown } from './art';
import { assets, type SpinDoc, tool, uid } from './model';
import {
  paintRack,
  rackOf,
  shelfClip,
  shelfConfig,
  shelfCss,
  shelfHtml,
  shelfSkins,
  shelfStill,
  snapFigure,
} from './shelf';
import { MAX_SHELF, RACKS, type Shelf } from './shelfDoc';
import type { Skin } from './skin';
import { NAMES, S } from './strings';

const F = createDocFields(tool);
const on = <K extends keyof Shelf>(k: K) => ({
  get: (d: SpinDoc): Shelf[K] => d.shelf[k],
  set: (d: SpinDoc, v: Shelf[K]) => {
    d.shelf[k] = v;
  },
});

export function ShelfTab({ snap, ready }: { snap: () => Promise<Shown>; ready: boolean }) {
  const toast = useToast();
  const { items, rack } = tool.use((d) => d.shelf);
  const [id, setId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const n = pickedIndex(items, id);
  const item = items[n];
  /** at 有給就換掉那一個，不然加在最後 */
  const place = async (at?: string) => {
    setBusy(true);
    try {
      const v = await snap();
      const made = await snapFigure(v, tool.now().display, tool.now().title.trim(), at ?? uid());
      tool.edit((d) => {
        const old = d.shelf.items.findIndex((x) => x.id === at);
        if (old >= 0) d.shelf.items[old] = { ...made, size: d.shelf.items[old]!.size };
        else if (d.shelf.items.length < MAX_SHELF) d.shelf.items.push(made);
      });
      setId(made.id);
    } catch (e) {
      toast({
        title: '沒有放上展示架',
        description: e instanceof Error ? e.message : '請再試一次。',
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };
  const wait = busy || !ready;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="架子上的角色"
        description="做好一個就放上來，再換下一個角色。"
        persistKey="spin-viewer:shelf"
      >
        <Button
          variant="primary"
          icon={<Plus />}
          disabled={wait || items.length >= MAX_SHELF}
          onClick={() => void place()}
        >
          {busy ? '正在拍一圈…' : ready ? '把現在的角色放上去' : '角色還沒做好…'}
        </Button>
        {items.length >= MAX_SHELF && <Notice>一個架子最多放 {MAX_SHELF} 個。</Notice>}
        <SortableList
          aria-label="架子上的角色"
          items={items}
          getId={(x) => x.id}
          mode="drop"
          selectedId={item?.id ?? null}
          onSelect={setId}
          onMove={(a, b) =>
            tool.edit((d) => {
              const [x] = d.shelf.items.splice(a, 1);
              if (x) d.shelf.items.splice(b, 0, x);
            })
          }
          empty={<p className="m-0 text-sm text-muted">架子還是空的。</p>}
          renderItem={(x, { index }) => (
            <div className="flex min-w-0 items-center gap-2 py-1 pr-2">
              <GripVertical
                data-drag-handle
                aria-hidden
                className="size-4 shrink-0 touch-none text-muted"
              />
              <span className="min-w-0 flex-1 truncate text-sm">
                {x.name || `第 ${index + 1} 個（沒有名字）`}
              </span>
            </div>
          )}
        />
        {item && (
          <>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                icon={<RefreshCw />}
                disabled={wait}
                onClick={() => void place(item.id)}
              >
                換成現在的角色
              </Button>
              <Button
                size="sm"
                icon={<Trash2 />}
                onClick={() =>
                  tool.edit((d) => {
                    d.shelf.items.splice(n, 1);
                  })
                }
              >
                拿下來
              </Button>
            </div>
            <F.Text
              label="名字"
              maxLength={40}
              get={(d) => d.shelf.items[n]?.name ?? ''}
              set={(d, v) => {
                if (d.shelf.items[n]) d.shelf.items[n].name = v;
              }}
            />
            <F.Slide
              label="多大"
              unit="%"
              min={50}
              max={150}
              get={(d) => d.shelf.items[n]?.size ?? 100}
              set={(d, v) => {
                if (d.shelf.items[n]) d.shelf.items[n].size = v;
              }}
            />
          </>
        )}
      </Section>
      <Section title="架子" persistKey="spin-viewer:rack" summary={NAMES.rack[rack]}>
        <F.Seg
          label="樣子"
          columns={4}
          {...on('rack')}
          options={RACKS.map((value) => ({ value, label: NAMES.rack[value] }))}
        />
        {rack === 'wood' && <F.Color label="木頭的顏色" {...on('color')} />}
        <F.Slide label="一層放幾個" hint="0 是自動排。" min={0} max={6} {...on('row')} />
        <F.Switch label="名牌" {...on('names')} />
      </Section>
    </div>
  );
}

const live: ShelfLive = { sheets: [], skins: [], back: null };
const libs = { rules: spinRules, paint: paintShelf, stage: paintStage, live };
const mount = (root: HTMLElement, c: ShelfConfig) => mountShelf(root, c, libs);

/** 架子上有角色時右邊要看的；空的是 null */
export function useShelfViews(
  d: SpinDoc,
): { play: PlayView<never>; clip: ReturnType<typeof shelfClip>; views: PictureView[] } | null {
  const { shelf, seconds, auto, page, clipSeconds } = d;
  const ids = useMemo(() => shelf.items.map((x) => x.image.id), [shelf.items]);
  const { bitmaps } = useAssetBitmaps(assets, ids);
  const faces = useFacesVersion();
  const rack = useMemo(() => rackOf(shelf), [shelf]);
  const some = shelf.items.length > 0;
  // biome-ignore lint/correctness/useExhaustiveDependencies: faces：換了字型、字載好時重畫
  const back = useMemo(() => (some ? paintRack(shelf, rack) : null), [some, shelf, rack, faces]);
  const sheets = useMemo(() => ids.map((id) => bitmaps.get(id) ?? null), [ids, bitmaps]);
  const [skins, setSkins] = useState<Skin[]>([]);
  useEffect(() => {
    let alive = true;
    /* 打名字、拖滑桿時不要每動一下就重畫 */
    const t = setTimeout(async () => {
      const made = await shelfSkins(shelf, rack, faces).catch(() => null);
      if (alive && made) setSkins(made);
    }, 60);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [shelf, rack, faces]);
  const now = useMemo(() => ({ sheets, skins, back }), [sheets, skins, back]);
  Object.assign(live, now);
  const config = useMemo(
    () => shelfConfig({ seconds, auto, page }, rack),
    [seconds, auto, page, rack],
  );
  const clip = useMemo(() => shelfClip(clipSeconds, rack, now), [clipSeconds, rack, now]);
  const views = useMemo(
    () => [
      {
        value: 'still',
        label: '停住的圖',
        name: S.shelf,
        picture: () => {
          const c = shelfStill(rack, now, 0);
          const { width: w, height: h } = c;
          return {
            width: w,
            height: h,
            items: [{ type: 'image' as const, source: c, x: 0, y: 0, w, h }],
          };
        },
      },
    ],
    [rack, now],
  );
  const build = useCallback(() => shelfHtml(tool.now()), []);
  if (!some) return null;
  const play: PlayView<ShelfConfig> = {
    label: '檢視器',
    config,
    css: shelfCss,
    mount,
    build,
    fileName: interactiveFileName(S.name, S.shelf),
    note: '一個檔案就能看，不用連網，每一個角色都可以拖著轉。放進 OBS 的瀏覽器來源時只有角色，背景透明。',
    words: { section: '可以轉的網頁', button: '展示架 HTML' },
  };
  return { play: play as unknown as PlayView<never>, clip, views };
}
