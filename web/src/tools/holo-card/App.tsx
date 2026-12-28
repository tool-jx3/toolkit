/** 角色閃卡：一張會反光的角色收藏卡。規格：docs/refactor/specs/holo-card.md */

import { Eye } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { faceFrame } from '@/core/image/face';
import { playerKit } from '@/core/interactive/playerKit';
import { Button, Field, Section, Segmented, Slider, TextOutputPanel } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { FaceButton } from '@/ui/FaceButton';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { backPicture, CARD_H, CARD_W, frontPicture, PLACE, WINDOW } from './art';
import { type CardConfig, mountCard } from './engine';
import { backSheet, buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import { glazed, tiltClip } from './foil';
import { foilGlaze } from './glaze';
import { LayerPanel } from './LayerPanel';
import {
  assets,
  type CardDoc,
  type FoilLayer,
  FRAMES,
  imageIds,
  MAX_PICKS,
  type Move,
  tool,
} from './model';
import { type Mode, Overlay } from './Overlay';
import { ctxOf, type Sheet } from './region';
import { FACE_K, useSheets } from './sheets';
import { cardText, FRAME_LABEL, S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const mount = (root: HTMLElement, config: CardConfig) =>
  mountCard(root, config, { kit: playerKit, glaze: foilGlaze });
const options = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const moveOn = (i: 0 | 1, k: keyof Move) => ({
  get: (d: CardDoc) => d.moves[i][k],
  set: (d: CardDoc, v: string) => {
    d.moves[i][k] = v;
  },
});

function PictureTab() {
  const image = tool.use((d) => d.image);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="圖" persistKey="holo-card:image">
        <DocImage
          cutout
          library="item"
          assets={assets}
          value={image}
          onChange={(v) =>
            tool.edit((d) => {
              d.image = v;
              d.cut = null;
            })
          }
        />
        <FaceButton
          assets={assets}
          id={image?.id}
          onFace={(face, size) =>
            tool.edit((d) => {
              const { w, h } = WINDOW[d.frame];
              const p = faceFrame(face, size, { width: w, height: h }, { maxZoom: 4 });
              d.zoom = Math.round(p.zoom * 100);
              d.px = Math.round(p.x * PLACE);
              d.py = Math.round(p.y * PLACE);
            })
          }
        />
        <F.Slide label="圖的大小" unit="%" min={30} max={400} {...F.on('zoom')} />
        <F.Slide label="圖的左右" min={-100} max={100} {...F.on('px')} />
        <F.Slide label="圖的上下" min={-100} max={100} {...F.on('py')} />
      </Section>
      <Section title="卡框" persistKey="holo-card:frame">
        <F.Seg label="樣式" columns={3} {...F.on('frame')} options={options(FRAMES, FRAME_LABEL)} />
        <F.Color label="主色" {...F.on('color')} />
        <F.Color label="金屬與字的顏色" {...F.on('sub2')} />
      </Section>
    </div>
  );
}
function TextTab() {
  const mark = tool.use((d) => d.mark);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="角色" persistKey="holo-card:who">
        <F.Text label="名字" maxLength={20} {...F.on('name')} />
        <F.Text label="稱號" maxLength={24} {...F.on('sub')} />
        <div className="grid grid-cols-2 gap-3">
          <F.Text label="稀有度" placeholder="SSR、UR、N" maxLength={5} {...F.on('rarity')} />
          <F.Text label="SAN" hint="只有「標準」會寫。" maxLength={6} {...F.on('hp')} />
        </div>
        <F.Slide label="星星" unit="顆" min={0} max={8} {...F.on('stars')} />
        <Field label="屬性的圖案">
          <EmblemPicker
            value={mark}
            onChange={(v) =>
              tool.edit((d) => {
                if (v) d.mark = v;
              })
            }
          />
        </Field>
      </Section>
      <Section title="招式" persistKey="holo-card:moves">
        <F.Switch label="寫招式與說明" {...F.on('text')} />
        {([0, 1] as const).map((i) => (
          <div key={i} className="flex min-w-0 flex-col gap-3">
            <div className="grid grid-cols-[2fr_1fr] gap-3">
              <F.Text label={`招式 ${i + 1}`} maxLength={16} {...moveOn(i, 'name')} />
              <F.Text label="數值" maxLength={6} {...moveOn(i, 'power')} />
            </div>
            <F.Text label={`招式 ${i + 1} 的效果`} rows={2} maxLength={60} {...moveOn(i, 'text')} />
          </div>
        ))}
        <F.Text label="一句話" rows={2} maxLength={80} {...F.on('flavor')} />
        <div className="grid grid-cols-2 gap-3">
          <F.Text label="編號" maxLength={16} {...F.on('serial')} />
          <F.Text label="系列（也印在背面）" maxLength={20} {...F.on('backTitle')} />
        </div>
      </Section>
    </div>
  );
}
const cardImage = (source: CanvasImageSource) => ({
  width: CARD_W,
  height: CARD_H,
  items: [{ type: 'image' as const, source, x: 0, y: 0, w: CARD_W, h: CARD_H }],
});
/** 卡面上那一點的顏色（5 × 5 的平均） */
function colorAt(front: Sheet, x: number, y: number): string {
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 1;
  const g = ctxOf(c, true);
  const s = 5 * FACE_K;
  g.drawImage(front, x * FACE_K - s / 2, y * FACE_K - s / 2, s, s, 0, 0, 1, 1);
  const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
  return `#${[r, gr, b].map((v) => v!.toString(16).padStart(2, '0')).join('')}`;
}
const PAINT = [
  { value: 'look', label: '不塗' },
  { value: 'add', label: '補上' },
  { value: 'erase', label: '擦掉' },
] as const;
/** 預覽下面的筆：塗的時候手不用離開卡片太遠 */
function PaintBar({
  mode,
  setMode,
  brush,
  setBrush,
  show,
  setShow,
}: {
  mode: Mode;
  setMode: (m: Mode) => void;
  brush: number;
  setBrush: (v: number) => void;
  show: boolean;
  setShow: (v: boolean) => void;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
      <Segmented<Exclude<Mode, 'pick'>>
        aria-label="在卡片上塗"
        value={mode === 'pick' ? 'look' : mode}
        onValueChange={setMode}
        options={PAINT}
      />
      <Button size="sm" icon={<Eye />} pressed={show} onClick={() => setShow(!show)}>
        顯示範圍
      </Button>
      {mode === 'add' || mode === 'erase' ? (
        <div className="min-w-56 flex-1">
          <Field label="筆的粗細">
            <Slider value={brush} min={4} max={300} unit="px" onChange={setBrush} />
          </Field>
        </div>
      ) : null}
    </div>
  );
}

export function App() {
  const d: CardDoc = useDeferredValue(usePictureDoc(tool));
  const layers = tool.use((v) => v.layers);
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((v): v is string => !!v),
  );
  const pictureOf = useCallback(
    (ref: { id: string } | null) => {
      const raw = ref ? bitmaps.get(ref.id) : undefined;
      return raw ? { source: raw, width: raw.width, height: raw.height } : null;
    },
    [bitmaps],
  );
  const image = useMemo(() => pictureOf(d.image), [pictureOf, d.image]);
  const sheets = useSheets(d, pictureOf);
  const { front, regions } = sheets;

  const [tab, setTab] = useState('picture');
  const [view, setView] = useState('front');
  const [picked, setPicked] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('look');
  const [brush, setBrush] = useState(60);
  const [show, setShow] = useState(false);
  /** 剛按下「點顏色」：第一個點到的取代原本的 */
  const [fresh, setFresh] = useState(true);
  const layer: FoilLayer | null = layers.find((l) => l.id === picked) ?? layers[0] ?? null;
  const editing = tab === 'foil' && !!layer;
  const go = useCallback((m: Mode) => {
    setMode(m);
    if (m !== 'look') setView('front');
  }, []);

  const clip = useMemo(() => tiltClip(d, front, sheets.layers), [d, front, sheets.layers]);
  const back = useMemo(() => backSheet(d), [d]);
  const config = useMemo(
    () => playConfig(d, front, back, sheets.layers),
    [d, front, back, sheets.layers],
  );
  const build = useCallback(() => buildHtml(tool.now(), config), [config]);
  /* 塗、搬動時只換疊在上面的東西，正面不重畫 */
  const shiny = useMemo(
    () => () => cardImage(glazed(d, front, sheets.layers, d.angle / 100, FACE_K)),
    [d, front, sheets.layers],
  );
  const plain = useMemo(() => () => frontPicture(d, image), [d, image]);
  const behind = useMemo(() => () => backPicture(d), [d]);
  const views = [
    {
      value: 'front',
      label: '正面',
      picture: shiny,
      overlay: editing ? (
        <Overlay
          layer={layer}
          region={regions.get(layer.id)}
          mode={mode}
          brush={brush}
          show={show}
          onPick={(x, y) => {
            const c = colorAt(front, x, y);
            tool.edit((v) => {
              const l = v.layers.find((q) => q.id === layer.id);
              if (!l) return;
              /* 第一次點是換掉原本的，之後是再加一個 */
              l.picks = fresh ? [c] : [...l.picks.filter((p) => p !== c), c].slice(-MAX_PICKS);
            });
            setFresh(false);
          }}
        />
      ) : undefined,
    },
    { value: 'plain', label: '不閃的正面', picture: plain },
    { value: 'back', label: '背面', picture: behind },
  ];
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="holo"
      name={S.name}
      title={d.name}
      usage={S.usage}
      view={view}
      onView={(v) => {
        setView(v);
        setMode('look');
      }}
      tab={tab}
      onTab={(v) => {
        setTab(v);
        setMode('look');
      }}
      tabs={[
        { value: 'picture', label: '圖與卡框', content: <PictureTab /> },
        { value: 'text', label: '文字', content: <TextTab /> },
        {
          value: 'foil',
          label: '閃膜',
          content: (
            <LayerPanel
              layer={layer}
              select={(id) => {
                setPicked(id);
                setMode('look');
              }}
              mode={mode}
              setMode={(m) => {
                setFresh(m === 'pick');
                go(m);
              }}
              ground={sheets.ground}
            />
          ),
        },
      ]}
      play={{
        config,
        css: playCss,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '一個檔案就能用，手機也能轉。',
      }}
      motion={{ label: '動畫', clip, fps: 20 }}
      views={views}
      strip={
        editing && view === 'front' ? (
          <PaintBar
            mode={mode}
            setMode={go}
            brush={brush}
            setBrush={setBrush}
            show={show}
            setShow={setShow}
          />
        ) : undefined
      }
      files={files}
      output={<TextOutputPanel title="文字版" text={cardText(d)} />}
    />
  );
}
