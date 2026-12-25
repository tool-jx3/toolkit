/** 頭髮模型轉髮絲。規格 docs/refactor/specs/hair-strands.md */
import { Dices } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Button,
  Chips,
  Field,
  FileDrop,
  Notice,
  Section,
  Select,
  Slider,
  Tabs,
  useToast,
} from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { playbackShortcuts } from '@/ui/playbackShortcuts';
import { TemplateGallery } from '@/ui/TemplateGallery';
import { ExportArea } from './ExportArea';
import { bakedBox, fibersBox, hairBox, loadedBox, rolesOf, shellBox, statusBox } from './engine';
import { ROLES, UPS } from './load';
import { assets, fileIds, type HairDoc, HEADS, RANGE, tool } from './model';
import { MOTIONS, type MotionId } from './motion';
import { frame, Preview, setLook } from './Preview';
import { HUES, type Preset, presetOf, STYLES } from './presets';
import { SAMPLES } from './samples';
import { getStage, patchView, playerBox, type TabId, useView, viewNow } from './session';
import { PARTS } from './solve/flow';
import { KINDS } from './solve/groom';
import { FRONTS } from './solve/head';
import { BACKS } from './stage';
import {
  BACK_LABEL,
  FRONT_LABEL,
  HEAD_LABEL,
  KIND_LABEL,
  MOTION_LABEL,
  PARTING_LABEL,
  ROLE_LABEL,
  S,
  UP_LABEL,
} from './strings';
import { thumbUrl } from './thumbs';

const F = createDocFields(tool);
const files = docAssets(tool, assets, fileIds);
const range = (k: keyof typeof RANGE) => ({ min: RANGE[k][0], max: RANGE[k][1] });
const options = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const apply = (p: Preset) =>
  tool.edit((d) => {
    Object.assign(d, p.set);
  });

/* ---------- 模型 ---------- */

const ITEMS = SAMPLES.map((s) => ({
  id: s.id,
  name: s.name,
  thumbnail: thumbUrl(s.id),
  tags: [KIND_LABEL[s.kind]],
  data: s,
}));
function ModelTab() {
  const file = tool.use((d) => d.file);
  const sample = tool.use((d) => d.sample);
  const kind = tool.use((d) => d.kind);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const open = async (f: File) => {
    setBusy(true);
    try {
      const saved = await assets.add(f);
      tool.edit((d) => {
        d.file = { id: saved.id, name: f.name.slice(0, 120) };
        d.roles = [];
        d.up = 'y';
        d.front = 'auto';
        d.source = 100;
      });
      if (!saved.persisted)
        toast({ title: '這個模型沒存進瀏覽器，重新整理後要再放一次', tone: 'warning' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="自己的頭髮模型"
        fixed
        description="雕刻出來的、AI 做的、一片一片的都可以；整個角色也行，會自動找出頭髮。檔案留在這個瀏覽器裡，不會傳出去。"
      >
        <FileDrop
          label={file ? '換一個模型' : '拖放模型到這裡'}
          buttonLabel="選擇模型檔"
          hint="GLB、VRM、FBX、OBJ"
          accept=".glb,.gltf,.vrm,.fbx,.obj"
          compact
          mine={false}
          disabled={busy}
          onFiles={(list) => list[0] && open(list[0])}
          onReject={() => toast({ title: '只能放 GLB、VRM、FBX、OBJ', tone: 'warning' })}
        />
        {file && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  d.file = null;
                  d.kind = SAMPLES.find((s) => s.id === d.sample)?.kind ?? 'hair';
                })
              }
            >
              改用內建的
            </Button>
          </div>
        )}
      </Section>
      {file ? (
        <Pieces />
      ) : (
        <Section title="內建的頭髮" fixed>
          <TemplateGallery
            aria-label="內建的頭髮"
            templates={ITEMS}
            activeId={sample}
            confirm={false}
            size="sm"
            onApply={(t) =>
              tool.edit((d) => {
                d.sample = t.data.id;
                d.kind = t.data.kind;
              })
            }
          />
        </Section>
      )}
      <Section title="長出髮絲" persistKey="hair-strands:grow">
        {file && <F.Seg label="長的是" {...F.on('kind')} options={options(KINDS, KIND_LABEL)} />}
        <F.Slide
          label="長幾根"
          hint="越多越密，也算得越久。每一根還會再分成好幾根（「造型」的「一根分成」）。"
          {...range('count')}
          step={500}
          unit="根"
          {...F.on('count')}
        />
        {kind === 'hair' ? (
          <F.Pick
            label="分線"
            hint="從正面看的左右。"
            {...F.on('parting')}
            options={options(PARTS, PARTING_LABEL)}
          />
        ) : (
          <F.Slide
            label="鬍子一根多長"
            hint="和臉的寬度比。"
            {...range('length')}
            unit="%"
            {...F.on('length')}
          />
        )}
        <F.Slide
          label="髮流整齊"
          hint="低的照模型上的每一條紋路，高的比較順。"
          {...range('smooth')}
          unit="%"
          {...F.on('smooth')}
        />
        <F.Slide
          label="往裡面塞"
          hint="0 只長在表面；高的裡面也有頭髮，比較厚實。"
          {...range('depth')}
          unit="%"
          {...F.on('depth')}
        />
        <Button
          icon={<Dices />}
          onClick={() =>
            tool.edit((d) => {
              d.seed = 1 + Math.floor(Math.random() * 999);
            })
          }
        >
          換一批亂數
        </Button>
      </Section>
    </div>
  );
}
/** 自己的檔案：每一塊是什麼、方向 */
function Pieces() {
  const loaded = loadedBox.use();
  const d = tool.use((v) => v);
  if (!loaded) return null;
  const roles = rolesOf(d, loaded);
  /* 頭髮排最前面，再來是頭 */
  const order = loaded.parts
    .map((p, i) => ({ p, i }))
    .sort((a, b) => ROLES.indexOf(a.p.role) - ROLES.indexOf(b.p.role));
  const set = (i: number, role: HairDoc['roles'][number]) =>
    tool.edit((v) => {
      v.roles = roles.map((r, k) => (k === i ? role : r));
    });
  return (
    <Section
      title="模型裡的每一塊"
      fixed
      description="照名稱先猜好了，猜錯就改。「頭」用來擋住後面的頭髮，也讓頭髮不會穿進去。"
    >
      <ul className="m-0 flex max-h-80 list-none flex-col gap-2 overflow-y-auto p-0">
        {order.map(({ p, i }) => (
          <li key={i} className="flex min-w-0 items-center gap-2">
            <span className="min-w-0 flex-1 text-sm">
              <span className="block truncate" title={p.name}>
                {p.name}
              </span>
              <span className="text-xs text-muted">{p.faces.toLocaleString()} 面</span>
            </span>
            <div className="w-28 shrink-0">
              <Select
                aria-label={`${p.name}是什麼`}
                value={roles[i]!}
                onValueChange={(v) => set(i, v)}
                options={options(ROLES, ROLE_LABEL)}
              />
            </div>
          </li>
        ))}
      </ul>
      {!roles.includes('hair') && <Notice tone="warning">還沒有選哪一塊是頭髮。</Notice>}
      <F.Pick label="模型躺著或顛倒" {...F.on('up')} options={options(UPS, UP_LABEL)} />
      <F.Pick
        label="臉朝哪邊"
        hint="正面看到的是後腦勺時，換一個方向。"
        {...F.on('front')}
        options={options(FRONTS, FRONT_LABEL)}
      />
    </Section>
  );
}

/* ---------- 造型 ---------- */

const percent = (k: keyof typeof RANGE) => ({ ...range(k), unit: '%', ...F.on(k) });
function StyleTab() {
  const now = tool.use((d) => presetOf(STYLES, d));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="現成的造型" fixed>
        <Chips
          aria-label="現成的造型"
          size="md"
          items={STYLES.map((p) => ({ value: p.id, label: p.name }))}
          value={now}
          onPick={(id) => apply(STYLES.find((p) => p.id === id)!)}
        />
      </Section>
      <Section title="疏密與長短" persistKey="hair-strands:amount">
        <F.Slide
          label="一根分成"
          hint="每一根旁邊再長幾根細的。"
          {...range('children')}
          unit="根"
          {...F.on('children')}
        />
        <F.Slide label="分開多遠" {...percent('spread')} />
        <F.Slide label="留多長" {...percent('keep')} />
        <F.Slide label="髮尾不齊" {...percent('ragged')} />
        <F.Slide label="蓬鬆" hint="負的是壓平。" {...percent('loft')} />
      </Section>
      <Section title="紋理" persistKey="hair-strands:texture">
        <F.Slide label="聚成一束" hint="高的像濕髮，髮尾尖尖的。" {...percent('clump')} />
        <F.Slide label="毛躁" {...percent('frizz')} />
        <F.Slide label="亂翹的頭髮" {...percent('stray')} />
        <F.Slide label="波浪" {...percent('wave')} />
        <F.Slide label="波浪多密" hint="高的變成小捲。" {...percent('curl')} />
      </Section>
    </div>
  );
}

/* ---------- 顏色 ---------- */

function ColorTab() {
  const now = tool.use((d) => presetOf(HUES, d));
  const source = tool.use((d) => d.source);
  const head = tool.use((d) => d.head);
  const back = tool.use((d) => d.back);
  const toon = tool.use((d) => d.toon);
  /* 沒有貼圖也沒有顏色的模型：只能用自己選的 */
  const hair = hairBox.use();
  const plain = !!hair && !hair.strands.tint;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="髮色"
        fixed
        {...(plain ? { description: '這個模型沒有顏色，用下面選的。' } : {})}
      >
        <Chips
          aria-label="現成的髮色"
          size="md"
          items={HUES.filter((p) => !plain || p.set.root).map((p) => ({
            value: p.id,
            label: p.name,
            ...(p.set.root
              ? {
                  icon: (
                    <span
                      aria-hidden
                      className="block size-3.5 rounded-full border border-border"
                      style={{
                        background: `linear-gradient(${p.set.root}, ${p.set.mid}, ${p.set.tip})`,
                      }}
                    />
                  ),
                }
              : {}),
          }))}
          value={now}
          onPick={(id) => apply(HUES.find((p) => p.id === id)!)}
        />
        {(plain || source < 100) && (
          <>
            <F.Color label="髮根" {...F.on('root')} />
            <F.Color label="中間" {...F.on('mid')} />
            <F.Color label="髮尾" {...F.on('tip')} />
          </>
        )}
        {!plain && (
          <F.Slide
            label="用多少模型原本的顏色"
            hint="100％ 照模型的貼圖，0％ 只用上面三個顏色。"
            {...percent('source')}
          />
        )}
        <F.Slide label="鮮豔" {...percent('saturation')} />
        <F.Slide label="每一根深淺不同" {...percent('vary')} />
        <F.Slide label="髮根暗一點" {...percent('rootDark')} />
      </Section>
      <Section title="光澤與粗細" persistKey="hair-strands:gloss">
        <F.Seg
          label="畫法"
          get={(d) => (d.toon ? 'toon' : 'real')}
          set={(d, v) => {
            d.toon = v === 'toon';
          }}
          options={[
            { value: 'real', label: '寫實' },
            { value: 'toon', label: '動漫（亮暗兩塊）' },
          ]}
        />
        <F.Slide
          label="一根多粗"
          hint="和頭比。真的頭髮很細，畫面上粗一點比較好看。"
          {...range('width')}
          {...F.on('width')}
        />
        <F.Slide label="髮尾變細" {...percent('taper')} />
        <F.Slide label="光澤強弱" {...percent('shine')} />
        {!toon && <F.Slide label="光澤範圍" hint="小的是一條細細的亮帶。" {...percent('gloss')} />}
      </Section>
      <Section title="光與影子" persistKey="hair-strands:light">
        <F.Slide
          label="光從哪裡來"
          hint="0 是正面，負的從左邊，正的從右邊。"
          {...range('sun')}
          step={5}
          unit="°"
          {...F.on('sun')}
        />
        <F.Slide label="光的高度" {...range('sunHeight')} unit="°" {...F.on('sunHeight')} />
        <F.Slide label="光的強弱" {...percent('sunPower')} />
        <F.Slide label="暗的地方多亮" {...percent('ambient')} />
        <F.Color label="光的顏色" {...F.on('sunColor')} />
        <F.Slide label="影子" {...percent('shadow')} />
        <F.Slide label="裡層變暗" {...percent('deep')} />
      </Section>
      <Section title="頭與背景" persistKey="hair-strands:back">
        <F.Seg
          label="頭"
          hint={head === 'mask' ? '頭的地方是空的，方便疊在自己的角色圖上。' : undefined}
          {...F.on('head')}
          options={options(HEADS, HEAD_LABEL)}
        />
        {head === 'show' && <F.Color label="頭的顏色" {...F.on('headColor')} />}
        <F.Seg label="背景" {...F.on('back')} options={options(BACKS, BACK_LABEL)} />
        {back !== 'clear' && <F.Color label="背景的顏色" {...F.on('backColor')} />}
      </Section>
    </div>
  );
}

/* ---------- 晃動 ---------- */

/** 每一種適合幾秒 */
const SECONDS: Record<MotionId, number> = {
  still: 4,
  breeze: 4,
  wind: 3,
  turn: 3,
  flip: 3,
  nod: 2,
  jump: 1.6,
};
function MoveTab() {
  const id = tool.use((d) => d.motion);
  const windy = id === 'breeze' || id === 'wind';
  const density = useView((s) => s.data.density);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="怎麼動" fixed description="一束一束算過，頭尾接得起來，可以一直重複播。">
        <Chips
          aria-label="怎麼動"
          size="md"
          items={MOTIONS.map((value) => ({ value, label: MOTION_LABEL[value] }))}
          value={id}
          onPick={(v) =>
            tool.edit((d) => {
              d.motion = v as MotionId;
              d.seconds = SECONDS[v as MotionId];
            })
          }
        />
        {id !== 'still' && (
          <>
            <F.Slide label={windy ? '風多大' : '動多大'} {...percent('power')} />
            <F.Slide label="頭髮多軟" hint="低的硬挺，高的飄得久。" {...percent('soft')} />
            {windy && (
              <F.Slide
                label="風從哪裡來"
                hint="0 是正面，負的從左邊，正的從右邊。"
                {...range('from')}
                step={5}
                unit="°"
                {...F.on('from')}
              />
            )}
            <F.Slide
              label="一輪幾秒"
              {...range('seconds')}
              step={0.1}
              unit="秒"
              {...F.on('seconds')}
            />
          </>
        )}
      </Section>
      <Section title="預覽不順時" fixed>
        <Field label="預覽畫幾成" hint="只影響預覽；存檔一律畫全部。">
          <Slider
            min={10}
            max={100}
            step={5}
            unit="%"
            value={density}
            onChange={(v) => patchView({ density: v })}
          />
        </Field>
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

declare global {
  interface Window {
    /** 測試與拍縮圖用 */
    __hair?: unknown;
  }
}
const SHORTCUTS = playbackShortcuts({
  toggle: () => playerBox.get()?.toggle(),
  rewind: () => playerBox.get()?.rewind(),
});

export function App() {
  const tab = useView((s) => s.data.tab);
  useAssetCleanup(tool, assets, fileIds);
  useEffect(() => {
    window.__hair = {
      doc: tool.now,
      edit: tool.edit,
      stage: getStage,
      status: statusBox.get,
      hair: hairBox.get,
      fibers: fibersBox.get,
      baked: bakedBox.get,
      shell: shellBox.get,
      loaded: loadedBox.get,
      view: viewNow,
      patchView,
      frame,
      setLook,
    };
    return () => {
      window.__hair = undefined;
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      shortcuts={SHORTCUTS}
      pictureFonts={false}
      {...files}
      onReset={() => {
        const { tab: here } = viewNow();
        useView.getState().reset();
        patchView({ tab: here });
        requestAnimationFrame(() => frame());
      }}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(t) => patchView({ tab: t })}
          items={[
            { value: 'model', label: '模型', content: <ModelTab /> },
            { value: 'style', label: '造型', content: <StyleTab /> },
            { value: 'color', label: '顏色', content: <ColorTab /> },
            { value: 'move', label: '晃動', content: <MoveTab /> },
            { value: 'output', label: '匯出', content: <ExportArea /> },
          ]}
        />
      }
      preview={<Preview />}
    />
  );
}
