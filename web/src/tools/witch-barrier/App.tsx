/** 魔女結界：剪紙拼貼的異空間，一格一格抖。規格：docs/refactor/specs/witch-barrier.md */
import { Hand } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { type ArtKind, artGroups } from '@/core/artlib/gallery';
import { parsePlate } from '@/core/artlib/photo';
import { loadArt, useArts } from '@/core/artlib/sources';
import { downloadBlob, safeFileName, zipFiles } from '@/core/files';
import { canvasToBlob, makeCanvas } from '@/core/image';
import { createRandom } from '@/core/vector/kit';
import { PROP_GROUPS } from '@/core/vector/papercutCatalog';
import type { PropId } from '@/core/vector/papercuts';
import { Button, Notice, Section, Segmented, Tabs, useToast } from '@/ui';
import { ArtGallery } from '@/ui/ArtGallery';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import {
  type PictureClip,
  PictureMotionExport,
  PictureMotionStage,
  useClipPlayback,
} from '@/ui/PictureMotion';
import { clipSample, polishTab, usePictureDoc, usePolishedClip } from '@/ui/Polish';
import { ThumbToggles } from '@/ui/ThumbToggles';
import type { Playback } from '@/ui/usePlayback';
import { ArrangeBar, ArrangeLayer } from './Arrange';
import { ALL_PIECES, artOf, type PieceId, pieceOfArt, randomPieces } from './arts';
import { barrierClip } from './draw';
import { artsIn, kindsIn } from './layout';
import {
  DOODLE_IDS,
  type Kind,
  LAYERS,
  LAYOUTS,
  type LayerDoc,
  type LayerId,
  PALETTES,
  PAPERS,
  type Part,
  SIZES,
  THEMES,
  tool,
  type View,
  viewOf,
} from './model';
import { useDoodleDraw, usePaperDraw, usePieceDraw, usePropDraw } from './PropPalette';
import { pieceName, themeProps } from './props';
import {
  COLOR_LABEL,
  DOODLE_LABEL,
  KIND_LABEL,
  KIND_UNIT,
  LAYER_LABEL,
  LAYOUT_LABEL,
  PAPER_LABEL,
  PART_LABEL,
  S,
  SIZE_LABEL,
  THEME_LABEL,
  VIEW_LABEL,
} from './strings';

const F = createDocFields(tool);
/** 正在編輯的那一層的一個欄位 */
const ofLayer = <K extends keyof LayerDoc>(key: K) => ({
  get: (d: { layer: LayerId; back: LayerDoc; front: LayerDoc }) => d[d.layer][key],
  set: (d: { layer: LayerId; back: LayerDoc; front: LayerDoc }, v: LayerDoc[K]) => {
    d[d.layer][key] = v;
  },
});
const useLayer = <R,>(pick: (l: LayerDoc) => R): R => tool.use((d) => pick(d[d.layer]));
const editLayer = (recipe: (l: LayerDoc) => void) => tool.edit((d) => recipe(d[d.layer]));

/** 看哪一層（匯出的也是這個） */
function ViewPick({ label }: { label: string }) {
  return (
    <Segmented<View>
      aria-label={label}
      value={tool.use(viewOf)}
      onValueChange={(v) =>
        tool.edit((d) => {
          d.both = v === 'both';
          if (v !== 'both') d.layer = v;
        })
      }
      options={([...LAYERS, 'both'] as const).map((v) => ({ value: v, label: VIEW_LABEL[v] }))}
    />
  );
}
/** 設定改的是哪一層；沒有合起來看的時候，畫面跟著換過去 */
function EditPick() {
  return (
    <F.Seg
      label="編輯哪一層"
      {...F.on('layer')}
      options={LAYERS.map((v) => ({ value: v, label: LAYER_LABEL[v] }))}
    />
  );
}

function SceneTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="結界" persistKey="barrier:scene">
        <F.Pick
          label="主題"
          get={(d) => d.theme}
          set={(d, v) => {
            d.theme = v;
            d.colors = [...PALETTES[v]];
          }}
          options={THEMES.map((v) => ({ value: v, label: THEME_LABEL[v] }))}
        />
        <F.Pick
          label="背景的空間"
          get={(d) => d.layout}
          set={(d, v) => {
            d.layout = v;
            /* 換空間就是換一整組花紋紙 */
            d.back.sheets = null;
          }}
          options={LAYOUTS.map((v) => ({ value: v, label: LAYOUT_LABEL[v] }))}
        />
        <F.Pick
          label="尺寸"
          {...F.on('canvas')}
          options={SIZES.map((v) => ({ value: v, label: SIZE_LABEL[v] }))}
        />
        <div className="flex flex-wrap gap-2">
          {LAYERS.map((v) => (
            <Button
              key={v}
              variant={v === 'back' ? 'primary' : undefined}
              onClick={() =>
                tool.edit((d) => {
                  const l = d[v];
                  l.seed = (l.seed % 99999) + 1;
                  /* 自己挑的：拿掉的就不再留位置，用剩下的補滿 */
                  if (l.source === 'pick' && l.skip.length) {
                    l.props = l.props.filter((id) => !l.skip.includes(id));
                    l.skip = [];
                  }
                  if (!d.both) d.layer = v;
                })
              }
            >
              {LAYER_LABEL[v]}換一種排法
            </Button>
          ))}
        </div>
      </Section>
      <Section title="顏色" persistKey="barrier:colors">
        {COLOR_LABEL.map((label, i) => (
          <F.Color
            key={label}
            label={label}
            get={(d) => d.colors[i]!}
            set={(d, v) => {
              d.colors[i] = v;
            }}
          />
        ))}
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.colors = [...PALETTES[d.theme]];
            })
          }
        >
          改回這個主題的顏色
        </Button>
      </Section>
    </div>
  );
}
const THUMB = 96;
/** 有就拿掉、沒有就加上（照 all 的順序放） */
const toggled = <V extends string>(list: readonly V[], v: V, all: readonly V[]): V[] =>
  all.filter((x) => (x === v ? !list.includes(v) : list.includes(x)));
/** 自己挑的一種：選了就拿掉（位置先留著，其他的才不會動），沒選就加上 */
const togglePick = (d: LayerDoc, id: PieceId) => {
  if (d.skip.includes(id)) {
    d.skip = d.skip.filter((v) => v !== id);
    if (!d.props.includes(id)) d.props = toggled(d.props, id, ALL_PIECES);
  } else if (d.props.includes(id)) d.skip = toggled(d.skip, id, ALL_PIECES);
  else d.props = toggled(d.props, id, ALL_PIECES);
};
/** 整類全部選、全部不選 */
const pickAll = (d: LayerDoc, ids: readonly PieceId[], on: boolean) => {
  d.props = ALL_PIECES.filter((id) => (ids.includes(id) ? on : d.props.includes(id)));
  d.skip = d.skip.filter((id) => !ids.includes(id));
};
/** 挑了而且沒拿掉的 */
const usePicked = (): PieceId[] => {
  const props = useLayer((l) => l.props);
  const skip = useLayer((l) => l.skip);
  return useMemo(() => props.filter((id) => !skip.includes(id)), [props, skip]);
};

/** 素材庫的館藏圖與景：和剪紙一樣可以挑好幾種 */
const ART_KINDS: readonly [ArtKind, string][] = [
  ['item', '館藏物品'],
  ['photo', '老照片與景'],
  ['print', '古典版畫'],
];
/** 同一種景不管第幾種長相，都算同一格 */
const plain = (id: PieceId): PieceId => {
  const p = parsePlate(id);
  return p ? `plate:${p.id}:1` : id;
};
function ArtGroups() {
  const props = usePicked();
  return ART_KINDS.map(([kind, title]) => {
    const ids = artGroups(kind).flatMap((g) => g.items.map((q) => pieceOfArt(q.art)));
    const on = ids.filter((id) => props.includes(id)).length;
    return (
      <Section
        key={kind}
        title={title}
        persistKey={`barrier:arts:${kind}`}
        defaultOpen={false}
        summary={on ? `挑了 ${on} 種` : `${ids.length} 種`}
      >
        <ArtGallery
          kind={kind}
          now={props.map(artOf).filter((v) => v !== null)}
          onPick={(art) => editLayer((d) => togglePick(d, plain(pieceOfArt(art))))}
        />
        <Button size="sm" onClick={() => editLayer((d) => pickAll(d, ids, on < ids.length))}>
          {on < ids.length ? '這一類全部選' : '這一類全部不選'}
        </Button>
      </Section>
    );
  });
}
const isProp = (id: PieceId): id is PropId => artOf(id) === null;
function PropGroups() {
  const chosen = usePicked();
  const props = useMemo(() => chosen.filter(isProp), [chosen]);
  const draw = usePropDraw(THUMB);
  return (
    <>
      {PROP_GROUPS.map((g) => {
        const ids = g.items.map((q) => q.id);
        const on = ids.filter((id) => props.includes(id)).length;
        return (
          <Section
            key={g.label}
            title={g.label}
            persistKey={`barrier:props:${g.label}`}
            defaultOpen={g === PROP_GROUPS[0]}
            summary={on ? `挑了 ${on} 種` : `${ids.length} 種`}
          >
            <ThumbToggles
              aria-label={g.label}
              values={props}
              onToggle={(id) => editLayer((d) => togglePick(d, id))}
              draw={draw}
              size={THUMB}
              options={g.items.map((q) => ({ value: q.id, label: q.label }))}
            />
            <Button size="sm" onClick={() => editLayer((d) => pickAll(d, ids, on < ids.length))}>
              {on < ids.length ? '這一類全部選' : '這一類全部不選'}
            </Button>
          </Section>
        );
      })}
    </>
  );
}
/** 這一種是自己擺的：自動排的設定用不到 */
function ManualNote({ kind, count }: { kind: Kind; count: number }) {
  return (
    <Notice
      action={
        <Button
          size="sm"
          onClick={() =>
            editLayer((d) => {
              d[kind] = null;
            })
          }
        >
          改回自動排
        </Button>
      }
    >
      這一層的 {count} {KIND_UNIT[kind]}
      {KIND_LABEL[kind]}是自己擺的，換主題或排法都不會動到位置。
    </Notice>
  );
}
/** 畫面上有哪幾類東西，整類打開或關掉 */
function PartSwitches() {
  const layer = tool.use((d) => d.layer);
  const layout = tool.use((d) => d.layout);
  const papered = useLayer((d) => !!d.sheets?.length);
  const noText = useLayer((d) => !d.runes.trim());
  const parts: Part[] =
    layer === 'back'
      ? [
          'sheets',
          ...(layout === 'stage' ? (['window', 'floor'] as const) : []),
          'pieces',
          'scribbles',
          'strips',
          'gloom',
          'grain',
        ]
      : [...(papered ? (['sheets'] as const) : []), 'pieces', 'scribbles', 'strips'];
  return (
    <Section title={`${LAYER_LABEL[layer]}有哪些東西`} persistKey="barrier:parts">
      {parts.map((p) => (
        <F.Switch
          key={p}
          label={PART_LABEL[p]}
          hint={p === 'strips' && noText ? '「細節」的魔女文字空著，現在沒有紙條。' : undefined}
          get={(d) => !d[d.layer].hide.includes(p)}
          set={(d, v) => {
            const l = d[d.layer];
            l.hide = l.hide.filter((q) => q !== p);
            if (!v) l.hide.push(p);
          }}
        />
      ))}
    </Section>
  );
}
/** 現在畫面上的每一種剪紙：點一下拿掉，其他的不動 */
function UsedPieces() {
  const d = useDeferredValue(tool.use((v) => v));
  const kinds = useMemo(() => kindsIn(d, d.layer), [d]);
  const skip = useLayer((l) => l.skip);
  const manual = useLayer((l) => l.pieces !== null);
  const draw = usePieceDraw(THUMB, kinds);
  const on = manual ? kinds : kinds.filter((id) => !skip.includes(id));
  if (!kinds.length) return null;
  return (
    <Section
      title="畫面上的剪紙"
      persistKey="barrier:used"
      description={
        manual ? '點一下，把同一種全部拿掉。' : '點一下拿掉，其他的位置不會變；再點一下就回來。'
      }
      summary={`${on.length} 種`}
    >
      <ThumbToggles
        aria-label="畫面上的剪紙"
        values={on}
        onToggle={(id) =>
          editLayer((l) => {
            if (l.pieces) l.pieces = l.pieces.filter((p) => p.id !== id);
            else l.skip = toggled(l.skip, id, ALL_PIECES);
          })
        }
        draw={draw}
        size={THUMB}
        options={kinds.map((id) => ({ value: id, label: pieceName(id) }))}
      />
      {!manual && on.length < kinds.length ? (
        <Button
          size="sm"
          onClick={() =>
            editLayer((l) => {
              l.skip = l.skip.filter((id) => !kinds.includes(id));
            })
          }
        >
          拿掉的全部放回來
        </Button>
      ) : null}
    </Section>
  );
}
function PickTab() {
  const layer = tool.use((d) => d.layer);
  const source = useLayer((d) => d.source);
  const count = usePicked().length;
  const manual = useLayer((d) => d.pieces?.length ?? null);
  const papers = tool.use((d) => d.papers);
  const doodles = useLayer((d) => d.doodles);
  const scribbles = useLayer((d) => d.scribbles?.length ?? null);
  const sheets = useLayer((d) => d.sheets?.length ?? null);
  const picking = manual === null && source === 'pick';
  const drawPaper = usePaperDraw(THUMB);
  const drawDoodle = useDoodleDraw(THUMB);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <EditPick />
      <PartSwitches />
      <Section title={`${LAYER_LABEL[layer]}的剪紙`} persistKey="barrier:source">
        {manual === null ? (
          <F.Seg
            label="用哪些"
            get={(d) => d[d.layer].source}
            set={(d, v) => {
              const l = d[d.layer];
              l.source = v;
              if (v === 'pick' && !l.props.length) l.props = themeProps(d.theme, l.mix);
            }}
            options={[
              { value: 'theme', label: '主題的' },
              { value: 'pick', label: '自己挑' },
            ]}
          />
        ) : (
          <ManualNote kind="pieces" count={manual} />
        )}
        {manual === null && source === 'theme' ? (
          <F.Switch
            label="混進老照片與館藏物品"
            hint="真的雕像、面具、鐘錶與風景，換成這個主題的顏色。"
            {...ofLayer('mix')}
          />
        ) : null}
        {picking ? (
          <>
            <p className="text-sm text-muted" data-testid="barrier-count">
              {count ? `挑了 ${count} 種` : '一種都沒挑，畫面上不會有剪紙。'}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() =>
                  tool.edit((d) => {
                    const l = d[d.layer];
                    l.props = themeProps(d.theme, l.mix);
                    l.skip = [];
                  })
                }
              >
                換成主題的
              </Button>
              <Button
                data-testid="barrier-random"
                onClick={() =>
                  editLayer((d) => {
                    d.seed = (d.seed % 99999) + 1;
                    const got = randomPieces(createRandom(`pick-${d.seed}`), 14);
                    d.props = ALL_PIECES.filter((id) => got.includes(id));
                    d.skip = [];
                  })
                }
              >
                隨機挑 14 種
              </Button>
              <Button
                disabled={!count}
                onClick={() =>
                  editLayer((d) => {
                    d.props = [];
                    d.skip = [];
                  })
                }
              >
                全部不選
              </Button>
            </div>
          </>
        ) : null}
      </Section>
      <UsedPieces />
      {picking ? <ArtGroups /> : null}
      {picking ? <PropGroups /> : null}
      {layer === 'back' ? (
        <Section title="花紋紙" persistKey="barrier:papers" summary={`${papers.length} 種`}>
          {sheets !== null ? <ManualNote kind="sheets" count={sheets} /> : null}
          {papers.length ? null : (
            <p className="m-0 text-sm text-muted">一種都沒選，背景只剩底色。</p>
          )}
          <ThumbToggles
            aria-label="花紋紙"
            values={papers}
            onToggle={(v) =>
              tool.edit((d) => {
                d.papers = toggled(d.papers, v, PAPERS);
              })
            }
            draw={drawPaper}
            size={THUMB}
            options={PAPERS.map((v) => ({ value: v, label: PAPER_LABEL[v] }))}
          />
        </Section>
      ) : null}
      <Section title="蠟筆塗鴉" persistKey="barrier:doodles" summary={`${doodles.length} 種`}>
        {scribbles !== null ? <ManualNote kind="scribbles" count={scribbles} /> : null}
        <ThumbToggles
          aria-label="蠟筆塗鴉"
          values={doodles}
          onToggle={(v) =>
            editLayer((d) => {
              d.doodles = toggled(d.doodles, v, DOODLE_IDS);
            })
          }
          draw={drawDoodle}
          size={THUMB}
          options={DOODLE_IDS.map((v) => ({ value: v, label: DOODLE_LABEL[v] }))}
        />
      </Section>
    </div>
  );
}
/** 調了它的設定，就是要看到它 */
const show = (d: { layer: LayerId; back: LayerDoc; front: LayerDoc }, p: Part) => {
  const l = d[d.layer];
  l.hide = l.hide.filter((q) => q !== p);
};
function DetailTab() {
  const layer = tool.use((d) => d.layer);
  const boil = tool.use((d) => d.boil);
  const manual = useLayer((d) => d.pieces?.length ?? null);
  const scribbles = useLayer((d) => d.scribbles?.length ?? null);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <EditPick />
      <Section title={`${LAYER_LABEL[layer]}的東西`} persistKey="barrier:cut">
        {manual === null ? (
          <>
            <F.Slide label="數量" min={20} max={200} unit="%" {...ofLayer('amount')} />
            <F.Slide label="大小" min={50} max={200} unit="%" {...ofLayer('size')} />
          </>
        ) : (
          <ManualNote kind="pieces" count={manual} />
        )}
        <F.Slide
          label="中間留空"
          hint="立繪站在中間時留大一點。"
          min={0}
          max={80}
          unit="%"
          {...ofLayer('clear')}
        />
        {scribbles === null ? (
          <F.Slide
            label="蠟筆塗鴉"
            min={0}
            max={200}
            unit="%"
            get={(d) => d[d.layer].scribble}
            set={(d, v) => {
              d[d.layer].scribble = v;
              show(d, 'scribbles');
            }}
          />
        ) : (
          <ManualNote kind="scribbles" count={scribbles} />
        )}
        {layer === 'back' ? (
          <F.Slide
            label="四周變暗"
            min={0}
            max={100}
            unit="%"
            get={(d) => d.gloom}
            set={(d, v) => {
              d.gloom = v;
              show(d, 'gloom');
            }}
          />
        ) : null}
        <F.Text
          label="魔女文字"
          hint="英文字母與數字；空著就不貼紙條。"
          maxLength={80}
          get={(d) => d[d.layer].runes}
          set={(d, v) => {
            d[d.layer].runes = v;
            show(d, 'strips');
          }}
        />
      </Section>
      <Section title="抖動" persistKey="barrier:boil">
        <F.Slide label="幅度" hint="0 就完全不動。" min={0} max={100} unit="%" {...F.on('boil')} />
        {boil ? (
          <>
            <F.Slide label="一秒換幾次" min={2} max={12} unit="次" {...F.on('rate')} />
            <F.Slide label="一輪" min={1} max={6} unit="秒" {...F.on('seconds')} />
          </>
        ) : null}
      </Section>
    </div>
  );
}
/** 背景與前景各存一張（CCFOLIA 的背景、前景各放一張） */
function LayerZip({ playback, name }: { playback: Playback; name: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      const entries = [];
      await Promise.all(artsIn(tool.now()).map(loadArt));
      for (const v of LAYERS) {
        const clip = barrierClip(tool.now(), v);
        const canvas = makeCanvas(clip.width, clip.height);
        const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | null;
        if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
        clip.render?.(ctx, playback.clock.time);
        const blob = await canvasToBlob(canvas);
        entries.push({
          name: `${safeFileName(`${name}-${LAYER_LABEL[v]}`)}.png`,
          data: new Uint8Array(await blob.arrayBuffer()),
          level: 0 as const,
        });
      }
      const file = `${safeFileName(name)}.zip`;
      downloadBlob(new Blob([zipFiles(entries)], { type: 'application/zip' }), file);
      toast({ title: `已下載 ${file}`, tone: 'success' });
    } catch (e) {
      toast({
        title: '打包失敗',
        description: e instanceof Error ? e.message : undefined,
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button
      wrap
      loading={busy}
      disabled={busy}
      onClick={() => void save()}
      data-testid="barrier-zip"
    >
      背景、前景各一張 PNG（ZIP）
    </Button>
  );
}
function OutputTab({
  clip,
  playback,
  pending,
}: {
  clip: PictureClip;
  playback: Playback;
  /** 還沒下載好的館藏圖有幾張 */
  pending: number;
}) {
  const theme = tool.use((d) => d.theme);
  const rate = tool.use((d) => d.rate);
  const view = tool.use(viewOf);
  const name = `${S.name}-${THEME_LABEL[theme]}`;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="匯出哪一層" persistKey="barrier:which">
        <ViewPick label="匯出哪一層" />
        <p className="m-0 text-sm text-muted">{S.layerNote[view]}</p>
        <LayerZip playback={playback} name={name} />
      </Section>
      {pending ? (
        <p className="m-0 text-sm text-muted">還有 {pending} 張圖在準備，好了就可以匯出…</p>
      ) : (
        <PictureMotionExport
          clip={clip}
          name={`${name}-${VIEW_LABEL[view]}`}
          playback={playback}
          format="webp"
          fps={rate}
          fpsOptions={[rate]}
        />
      )}
    </div>
  );
}
export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  const [arranging, setArranging] = useState(false);
  const [kind, setKind] = useState<Kind>('pieces');
  const [selected, setSelected] = useState<number | null>(null);
  const select = (i: number | null, k: Kind = kind) => {
    setKind(k);
    setSelected(i);
  };
  const picked = { kind, selected, onSelect: select };
  const arts = useArts(useMemo(() => artsIn(d), [d]));
  // biome-ignore lint/correctness/useExhaustiveDependencies: 館藏圖下載好一張就重畫一次
  const raw = useMemo(() => barrierClip(d), [d, arts.tick]);
  /* 自己擺的時候停住不抖，框才對得準 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: 同上
  const still = useMemo(
    () => (arranging ? barrierClip(d, undefined, true) : null),
    [d, arranging, arts.tick],
  );
  const clip = usePolishedClip(
    raw,
    tool.use((v) => v.polish),
  );
  const sample = useMemo(() => clipSample(raw), [raw]);
  const playback = useClipPlayback(clip);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="scene"
          items={[
            { value: 'scene', label: '結界', content: <SceneTab /> },
            { value: 'pick', label: '元素', content: <PickTab /> },
            { value: 'detail', label: '細節', content: <DetailTab /> },
            polishTab(tool, sample),
            {
              value: 'output',
              label: '匯出',
              content: <OutputTab clip={clip} playback={playback} pending={arts.pending} />,
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <ViewPick label="看哪一層" />
            <Button
              icon={<Hand />}
              variant={arranging ? 'primary' : undefined}
              aria-pressed={arranging}
              data-testid="barrier-arrange"
              onClick={() => {
                setArranging(!arranging);
                setSelected(null);
                playback.onPlayingChange(arranging);
              }}
            >
              {arranging ? '擺好了' : '自己擺元素'}
            </Button>
          </div>
          {/* 整個畫面的動畫，不是一張紙 */}
          <PictureMotionStage
            clip={still ?? clip}
            playback={playback}
            label={`${S.name}預覽`}
            testId="barrier-canvas"
            surface="plain"
            transport={!arranging}
          >
            {arranging ? <ArrangeLayer {...picked} /> : null}
          </PictureMotionStage>
          {arts.failed ? (
            <Notice
              tone="warning"
              action={
                <Button size="sm" onClick={() => location.reload()}>
                  重新整理
                </Button>
              }
            >
              有館藏的圖沒有下載成功，請檢查網路。
            </Notice>
          ) : arts.pending ? (
            <p className="m-0 text-sm text-muted">還有 {arts.pending} 張圖在準備…</p>
          ) : null}
          {arranging ? <ArrangeBar {...picked} /> : null}
        </div>
      }
    />
  );
}
