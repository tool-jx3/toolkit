/** 復古花紋桌布：銅版畫花紋的布、有顏色的主角、金屬的星星。規格：docs/refactor/specs/toile-maker.md */
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { peekArt, useArts } from '@/core/artlib/sources';
import { useAssetBitmaps } from '@/core/assets';
import type { PictureFinish } from '@/core/vector';
import { Notice } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { type PictureHandle, PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { usePictureFonts } from '@/ui/usePictureFonts';
import type { Ctx } from './draw/base';
import { drawPage, drawTilePage, itemBox, type Pics, tileSize } from './draw/page';
import { LockScreen } from './LockScreen';
import {
  artIds,
  assets,
  FONTS,
  imageIds,
  SIZES,
  type SizeId,
  sizeOf,
  type ToileDoc,
  tool,
} from './model';
import { S } from './strings';
import { GroundTab, HeroTab, PatternTab, PresetTab, StarTab } from './tabs';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const BUNDLE: readonly SizeId[] = ['phone', 'tablet', 'desktop', 'room', 'square'];

/** 主角與星星的把手 */
function handles(d: ToileDoc, pics: Pics): PictureHandle[] {
  const [W, H] = sizeOf(d);
  const s = Math.min(W, H);
  const at = (x: number, y: number) => ({ x: (x / 1000) * W, y: (y / 1000) * H });
  const items = d.items.map((i, n) => {
    const b = itemBox(d, i, pics);
    return { id: i.id, label: `主角 ${n + 1}`, ...at(i.x, i.y), w: b.w * 0.8, h: b.h * 0.8 };
  });
  const stars = d.stars.map((q, n) => ({
    id: `star:${n}`,
    label: `星星 ${n + 1}`,
    ...at(q.x, q.y),
    w: Math.max(s * 0.05, (q.size / 100) * s * 0.7),
    h: Math.max(s * 0.05, (q.size / 100) * s * 0.7),
  }));
  const text = d.text.trim()
    ? [
        {
          id: 'text',
          label: '文字',
          ...at(d.textX, d.textY),
          w: W * 0.6,
          h: (d.textSize * 1.1 * s) / 720,
        },
      ]
    : [];
  /* 小的在上面才點得到 */
  return [...text, ...items, ...stars];
}

export function App() {
  const live = tool.use((v) => v);
  const wanted = useDeferredValue(live);
  const [tab, setTab] = useState('preset');
  const [sel, setSel] = useState<string | null>(null);
  useAssetCleanup(tool, assets, imageIds);
  const arts = useArts(artIds(wanted));
  const { bitmaps } = useAssetBitmaps(assets, imageIds(wanted));
  /* 新的圖下載好之前先留著上一個畫面，花紋才不會來一張就重排一次 */
  const waiting = arts.pending > 0 && !arts.failed;
  const [settled, setSettled] = useState<ToileDoc | null>(null);
  if (!waiting && settled !== wanted) setSettled(wanted);
  const d = waiting ? (settled ?? wanted) : wanted;
  const blank = waiting && !settled;
  const [, family, weight] = FONTS[d.font];
  const fonts = usePictureFonts(d.text.trim() ? [[family, weight]] : [], d.text);
  const pics = useMemo<Pics>(
    () => ({ art: blank ? () => undefined : peekArt, own: (id) => bitmaps.get(id) }),
    [bitmaps, blank],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: 圖或字型載好（tick、fonts 變了）要重畫
  const page = useCallback<PictureFinish>(
    (ctx, k) => drawPage(ctx as Ctx, d, pics, k),
    [d, pics, arts.tick, fonts],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 圖載好（tick 變了）要重畫
  const tile = useCallback<PictureFinish>(
    (ctx, k) => drawTilePage(ctx as Ctx, d, pics, k),
    [d, pics, arts.tick],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 圖載好（tick 變了）大小可能不同
  const views = useMemo(() => {
    const [width, height] = sizeOf(d);
    const picture = () => ({ width, height, background: d.paper, items: [] });
    const base = d.name.trim() || S.name;
    const [tw, th] = tileSize(d, pics);
    return [
      {
        value: 'page',
        label: '桌布',
        name: base,
        picture,
        finish: page,
        overlay: (
          <PictureHandles
            label="主角與星星的位置"
            width={width}
            height={height}
            items={handles(d, pics)}
            selectedId={sel}
            gesture={tool.gesture}
            onSelect={(id) => {
              setSel(id);
              setTab(id.startsWith('i') ? 'hero' : 'star');
            }}
            onMove={(id, x, y) =>
              tool.edit((q) => {
                const nx = Math.round((x / width) * 1000);
                const ny = Math.round((y / height) * 1000);
                if (id === 'text') {
                  q.textX = nx;
                  q.textY = ny;
                  return;
                }
                const o = id.startsWith('star:')
                  ? q.stars[Number(id.slice(5))]
                  : q.items.find((i) => i.id === id);
                if (o) Object.assign(o, { x: nx, y: ny });
              })
            }
          />
        ),
      },
      ...(height > width * 1.5
        ? [
            {
              value: 'lock',
              label: '鎖定畫面',
              name: base,
              picture,
              finish: page,
              overlay: <LockScreen w={width} h={height} />,
            },
          ]
        : []),
      ...(d.layout === 'none'
        ? []
        : [
            {
              value: 'tile',
              label: '無縫拼貼',
              name: `${base}-無縫`,
              picture: () => ({ width: tw, height: th, items: [] }),
              finish: tile,
            },
          ]),
    ];
  }, [d, pics, page, tile, sel, arts.tick]);
  const [w, h] = sizeOf(d);
  const [tw, th] = tileSize(d, pics);
  const star = sel?.startsWith('star:') ? Number(sel.slice(5)) : null;
  return (
    /* 手機桌布很長，預覽高一點 */
    <div className="contents xl:[--stage-max-h:calc(100dvh-16.5rem)]">
      <PictureToolShell
        tool={tool}
        id="toile"
        name={S.name}
        title={d.name}
        usage={S.usage}
        files={files}
        tab={tab}
        onTab={setTab}
        tabs={[
          { value: 'preset', label: '範本', content: <PresetTab /> },
          { value: 'pattern', label: '花紋', content: <PatternTab /> },
          { value: 'ground', label: '布料與顏色', content: <GroundTab /> },
          { value: 'hero', label: '主角', content: <HeroTab sel={sel} onSel={setSel} /> },
          {
            value: 'star',
            label: '星星與文字',
            content: (
              <StarTab star={star} onStar={(i) => setSel(i === null ? null : `star:${i}`)} />
            ),
          },
        ]}
        views={views}
        below={
          arts.pending
            ? `還有 ${arts.pending} 張圖在下載…`
            : `桌布 ${w * 2} × ${h * 2} px${d.layout === 'none' ? '' : `、無縫的一塊 ${tw * 2} × ${th * 2} px`}（匯出 2 倍）。`
        }
        strip={
          arts.failed ? (
            <Notice tone="warning">有幾張版畫下載失敗，先用其他的排。重新整理會再試一次。</Notice>
          ) : undefined
        }
        options={
          d.layout === 'none' ? undefined : (
            <F.Switch
              label="無縫拼貼只要花紋"
              hint="底色透明，可以疊在別的顏色上。"
              {...F.on('clearTile')}
            />
          )
        }
        bundle={{
          label: '五種尺寸（ZIP）',
          pictures: () =>
            BUNDLE.map((size) => {
              const [label, width, height] = SIZES[size];
              const one: ToileDoc = { ...d, size };
              return {
                name: `${label}-${width}x${height}`,
                picture: { width, height, background: d.paper, items: [] },
                finish: (ctx, k) => drawPage(ctx as Ctx, one, pics, k),
              };
            }),
        }}
      />
    </div>
  );
}
