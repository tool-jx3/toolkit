/** 匯出那一頁：圖片、會動的圖、髮絲（.abc）、髮片與貼圖。 */
import { useState } from 'react';
import { canvasToBlob } from '@/core/image';
import {
  Chips,
  ExportPanel,
  type ExportSettings,
  Field,
  Section,
  Segmented,
  Select,
  Slider,
  Toggle,
  useWebpSupport,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import {
  bakedBox,
  fibersBox,
  hairBox,
  shellBox,
  shellOptions,
  statusBox,
  wantShell,
} from './engine';
import {
  curvesSize,
  exportCurves,
  exportMoving,
  exportPictures,
  exportScalp,
  exportShell,
  movieSize,
  nameOf,
  shellCanvas,
} from './exporting';
import { ASPECTS, frameSize, POINTS, RANGE, tool } from './model';
import {
  ANGLES,
  type AngleId,
  getStage,
  patchView,
  playerBox,
  savingBox,
  TARGETS,
  type Target,
  useView,
  viewNow,
} from './session';
import { SHELLS } from './shell';
import { ANGLE_LABEL, ASPECT_LABEL, S, SHELL_LABEL, TARGET_HINT, TARGET_LABEL } from './strings';

const F = createDocFields(tool);
/** 現在這一份：髮絲長好、造型也做好了 */
function ready() {
  const stage = getStage();
  if (!stage) throw new Error(S.noWebgl);
  const made = fibersBox.get();
  if (!made || statusBox.get().phase !== 'ready' || hairBox.get() !== made.hair)
    throw new Error(S.notReady);
  return { stage, ...made };
}
/** 存檔時預覽停住 */
async function saving<T>(run: () => Promise<T>): Promise<T> {
  savingBox.set(true);
  try {
    return await run();
  } finally {
    savingBox.set(false);
  }
}
/** 照現在的設定做好的髮片（還沒做就等它） */
async function shellNow() {
  const made = ready();
  const d = tool.now();
  const fits = () => {
    const s = shellBox.get();
    const o = shellOptions(d);
    return s?.fibers === made.fibers && s.shell.kind === o.kind && s.made === JSON.stringify(o)
      ? s
      : null;
  };
  if (!fits()) {
    await wantShell({ hair: made.hair, fibers: made.fibers, d });
    for (let i = 0; i < 300 && !fits(); i++) await new Promise((r) => setTimeout(r, 50));
  }
  const s = fits();
  if (!s) throw new Error(S.notReady);
  return s;
}
const settings = (format: string, fps: number): ExportSettings => ({
  format,
  fps,
  plays: 0,
  scale: 1,
  quantize: false,
});
const Title = () => (
  <F.Text label="檔名" placeholder="沒填就用模型的名稱" maxLength={40} {...F.on('title')} />
);
const Shape = () => (
  <F.Pick
    label="比例"
    {...F.on('aspect')}
    options={ASPECTS.map((value) => ({ value, label: ASPECT_LABEL[value] }))}
  />
);
const Clear = () => (
  <F.Switch
    label="透明背景"
    hint="「顏色」的「頭」選「只擋住後面」，就只剩頭髮，可以疊在角色圖上。"
    get={(d) => d.back === 'clear'}
    set={(d, v) => {
      d.back = v ? 'clear' : 'studio';
    }}
  />
);

function Pictures() {
  const d = tool.use((v) => v);
  const v = useView((s) => s.data);
  const webp = useWebpSupport();
  const [set, setSet] = useState(settings('png', 1));
  const many = v.angles.length > 1;
  const pick = (a: AngleId) => {
    const next = v.angles.includes(a) ? v.angles.filter((x) => x !== a) : [...v.angles, a];
    patchView({ angles: next.length ? ANGLES.filter((x) => next.includes(x)) : [a] });
  };
  return (
    <>
      <Section title="畫面" fixed>
        <Field label="哪幾個角度" hint="可以選好幾個。">
          <Chips
            aria-label="哪幾個角度"
            size="md"
            items={ANGLES.map((value) => ({ value, label: ANGLE_LABEL[value] }))}
            values={v.angles}
            onPick={(a) => pick(a as AngleId)}
          />
        </Field>
        {many && (
          <Field label="放法">
            <Segmented
              fullWidth
              value={v.sheet ? 'sheet' : 'files'}
              onValueChange={(x) => patchView({ sheet: x === 'sheet' })}
              options={[
                { value: 'sheet', label: '排成一張' },
                { value: 'files', label: '一張一個檔' },
              ]}
            />
          </Field>
        )}
        <Shape />
        <F.Num
          label="長邊"
          min={RANGE.long[0]}
          max={RANGE.long[1]}
          step={100}
          unit="px"
          {...F.on('long')}
        />
        <Clear />
        <Title />
      </Section>
      <ExportPanel
        copyable={!many || v.sheet}
        formats={[
          { id: 'png', label: 'PNG', description: '最清楚，可以透明。' },
          { id: 'jpeg', label: 'JPEG', description: '檔案小，不能透明。' },
          {
            id: 'webp',
            label: 'WebP',
            description: '檔案最小，可以透明；CCFOLIA 可以用。',
            disabled: !webp,
            disabledReason: webp ? undefined : '這個瀏覽器不支援輸出 WebP。',
          },
        ]}
        settings={set}
        onSettingsChange={setSet}
        baseSize={frameSize(d)}
        scaleOptions={[0.5, 1, 1.5, 2]}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) =>
          saving(async () => {
            const { stage } = ready();
            const now = viewNow();
            return exportPictures(
              stage,
              tool.now(),
              {
                angles: now.angles,
                look: stage.getLook(),
                sheet: now.sheet,
                density: now.density / 100,
              },
              s,
              ctx,
            );
          })
        }
      />
    </>
  );
}

function Movies() {
  const d = tool.use((v) => v);
  const v = useView((s) => s.data);
  const webp = useWebpSupport();
  const [set, setSet] = useState(settings('webp', 20));
  return (
    <>
      <Section title="錄什麼" fixed>
        <Field label="內容">
          <Segmented
            fullWidth
            value={v.movie}
            onValueChange={(movie) => patchView({ movie })}
            options={[
              { value: 'motion' as const, label: '晃動一輪' },
              { value: 'spin' as const, label: '轉一圈' },
            ]}
          />
        </Field>
        {v.movie === 'spin' ? (
          <Field label="轉一圈幾秒">
            <Slider
              min={2}
              max={12}
              step={0.5}
              unit="秒"
              value={v.spin}
              onChange={(spin) => patchView({ spin })}
            />
          </Field>
        ) : (
          d.motion === 'still' && <p className="m-0 text-sm text-warning">{S.noMotion}</p>
        )}
        <Shape />
        <Clear />
        <Title />
        <p className="m-0 text-sm text-muted">用預覽現在的角度，頭尾接得起來。</p>
      </Section>
      <ExportPanel
        copyable={false}
        formats={[
          {
            id: 'webp',
            label: '動態 WebP',
            description: '檔案小、顏色完整；CCFOLIA 可以用。',
            animated: true,
            supportsLoop: true,
            disabled: !webp,
            disabledReason: webp ? undefined : '這個瀏覽器不支援輸出 WebP。',
          },
          {
            id: 'gif',
            label: 'GIF',
            description: '哪裡都能貼；最多 256 色。',
            animated: true,
            supportsLoop: true,
          },
          {
            id: 'apng',
            label: 'APNG',
            description: '最清楚，檔案最大。',
            animated: true,
            supportsLoop: true,
          },
          {
            id: 'zip',
            label: '一格一張 PNG',
            description: '打包成 ZIP，給剪輯軟體。',
            animated: true,
          },
          { id: 'mp4', label: 'MP4', description: '影片，不能透明。', animated: true },
        ]}
        settings={set}
        onSettingsChange={setSet}
        baseSize={movieSize(d)}
        fpsOptions={[10, 12, 15, 20, 30]}
        scaleOptions={[0.5, 0.75, 1, 1.5]}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) =>
          saving(async () => {
            const { stage } = ready();
            const now = viewNow();
            return exportMoving(
              stage,
              tool.now(),
              bakedBox.get(),
              {
                what: now.movie,
                look: stage.getLook(),
                spin: now.spin,
                at: playerBox.get()?.time() ?? 0,
                density: now.density / 100,
              },
              s,
              ctx,
            );
          })
        }
      />
    </>
  );
}

const Software = () => {
  const target = useView((s) => s.data.target);
  return (
    <Field label="要放進哪個軟體" hint={TARGET_HINT[target]}>
      <Segmented<Target>
        fullWidth
        value={target}
        onValueChange={(v) => patchView({ target: v })}
        options={TARGETS.map((value) => ({ value, label: TARGET_LABEL[value] }))}
      />
    </Field>
  );
};
const Real = () => {
  const real = useView((s) => s.data.real);
  return (
    <Field
      label="換成真人的大小"
      hint="關掉就和原本的模型一樣大、在一樣的位置，直接對得上。"
      layout="inline"
    >
      <Toggle checked={real} onCheckedChange={(v) => patchView({ real: v })} />
    </Field>
  );
};
function Curves() {
  const d = tool.use((v) => v);
  const v = useView((s) => s.data);
  const made = fibersBox.use();
  const [set, setSet] = useState(settings('abc', 1));
  const n = v.strands === 'all' ? (made?.fibers.n ?? 0) : (made?.hair.strands.lead.length ?? 0);
  return (
    <>
      <Section
        title="一根一根的髮絲"
        fixed
        description="Alembic（.abc）：每一根是一條曲線，粗細和顏色也在裡面。"
      >
        <Software />
        <Field
          label="存哪些"
          hint={
            v.strands === 'all'
              ? '每一根都存，和預覽一樣。'
              : '每一束只存一根，檔案很小；到軟體裡再用它長出整頭的頭髮。'
          }
        >
          <Segmented
            fullWidth
            value={v.strands}
            onValueChange={(strands) => patchView({ strands })}
            options={[
              { value: 'all' as const, label: '整頭髮絲' },
              { value: 'guides' as const, label: '只要引導線' },
            ]}
          />
        </Field>
        <Real />
        <Title />
        <p className="m-0 text-sm text-muted">
          {n.toLocaleString()} 根，檔案大約 {Math.max(0.1, curvesSize(n, POINTS)).toFixed(1)}{' '}
          MB。存的是沒有晃動的樣子。
        </p>
      </Section>
      <ExportPanel
        copyable={false}
        formats={[
          { id: 'abc', label: 'ABC', description: 'Blender、Unreal、Maya 都能讀。', sized: false },
        ]}
        settings={set}
        onSettingsChange={setSet}
        resetKey={d}
        headerShortcut
        onExport={async () => {
          const { hair, fibers } = ready();
          const now = viewNow();
          return exportCurves(hair, fibers, tool.now(), {
            target: now.target,
            real: now.real,
            strands: now.strands,
          });
        }}
      />
    </>
  );
}

function Meshes() {
  const d = tool.use((v) => v);
  const v = useView((s) => s.data);
  const hair = hairBox.use();
  const [set, setSet] = useState(settings('glb', 1));
  const format = v.mesh === 'shell' ? 'glb' : v.mesh === 'texture' ? 'png' : 'obj';
  return (
    <>
      <Section
        title="給遊戲用的輕量模型"
        fixed
        description="髮絲太多，遊戲跑不動時用。預覽選「髮片」看得到現在的樣子。"
      >
        <F.Seg
          label="做成"
          {...F.on('shell')}
          options={SHELLS.map((value) => ({ value, label: SHELL_LABEL[value] }))}
          hint={
            d.shell === 'card'
              ? '一片一片帶透明貼圖的面，貼圖上是真的髮絲。'
              : '一根一根實心的髮束，沒有透明，適合動漫角色。'
          }
        />
        <F.Slide
          label="分成幾束"
          min={RANGE.cards[0]}
          max={RANGE.cards[1]}
          step={10}
          unit="束"
          {...F.on('cards')}
        />
        <F.Slide
          label="一束分幾段"
          hint="越多越圓順，面也越多。"
          min={RANGE.rows[0]}
          max={RANGE.rows[1]}
          unit="段"
          {...F.on('rows')}
        />
      </Section>
      <Section title="存什麼" fixed>
        <Field label="內容">
          <Segmented
            fullWidth
            value={v.mesh}
            onValueChange={(mesh) => patchView({ mesh })}
            options={[
              { value: 'shell' as const, label: '模型＋貼圖' },
              { value: 'texture' as const, label: '只要貼圖' },
              { value: 'scalp' as const, label: '頭皮' },
            ]}
          />
        </Field>
        {v.mesh !== 'scalp' ? (
          <Field label="貼圖大小">
            <Select
              value={String(v.texture)}
              onValueChange={(x) => patchView({ texture: Number(x) })}
              options={['1024', '2048', '4096'].map((value) => ({
                value,
                label: `${value} × ${value}`,
              }))}
            />
          </Field>
        ) : (
          <>
            <p className="m-0 text-sm text-muted">
              {hair && !hair.head
                ? S.noScalp
                : '頭上長頭髮的那一塊。在 Unreal 把髮絲綁到頭上時，可以用它當來源。'}
            </p>
            <Software />
          </>
        )}
        {v.mesh === 'shell' && (
          <Field label="頭也一起存" layout="inline">
            <Toggle checked={v.withHead} onCheckedChange={(withHead) => patchView({ withHead })} />
          </Field>
        )}
        {v.mesh !== 'texture' && <Real />}
        <Title />
      </Section>
      <ExportPanel
        copyable={false}
        formats={[
          v.mesh === 'shell'
            ? {
                id: 'glb',
                label: 'GLB',
                description: 'Blender、Unity、Godot 都能讀。',
                sized: false,
              }
            : v.mesh === 'texture'
              ? { id: 'png', label: 'PNG', description: '每一格是一束攤平的髮絲。', sized: false }
              : { id: 'obj', label: 'OBJ', description: '只有形狀和攤平的座標。', sized: false },
        ]}
        settings={{ ...set, format }}
        onSettingsChange={setSet}
        resetKey={d}
        headerShortcut
        onExport={async () => {
          const now = viewNow();
          const doc = tool.now();
          if (now.mesh === 'scalp')
            return exportScalp(ready().hair, doc, { target: now.target, real: now.real });
          const { shell, hair: h, fibers } = await shellNow();
          if (now.mesh === 'shell')
            return exportShell(shell, h, fibers, doc, {
              real: now.real,
              withHead: now.withHead,
              texture: now.texture,
            });
          const c = shellCanvas(shell, h, fibers, doc, now.texture);
          return {
            blob: await canvasToBlob(c, 'image/png'),
            fileName: `${nameOf(doc)}_貼圖.png`,
            width: c.width,
            height: c.height,
          };
        }}
      />
    </>
  );
}

export function ExportArea() {
  const output = useView((s) => s.data.output);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented
        aria-label="要匯出什麼"
        fullWidth
        value={output}
        onValueChange={(v) => patchView({ output: v, ...(v === 'mesh' ? { show: 'shell' } : {}) })}
        options={[
          { value: 'image' as const, label: '圖片' },
          { value: 'movie' as const, label: '會動的圖' },
          { value: 'curves' as const, label: '髮絲檔' },
          { value: 'mesh' as const, label: '髮片' },
        ]}
      />
      {output === 'image' ? (
        <Pictures />
      ) : output === 'movie' ? (
        <Movies />
      ) : output === 'curves' ? (
        <Curves />
      ) : (
        <Meshes />
      )}
    </div>
  );
}
