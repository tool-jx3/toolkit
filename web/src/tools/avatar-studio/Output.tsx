/** 匯出：圖片、表情差分、動圖、3D 檔 */
import { useState } from 'react';
import {
  Chips,
  ExportPanel,
  type ExportSettings,
  Notice,
  Section,
  Segmented,
  useWebpSupport,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { exportImage, exportModel, exportMoods, exportMotion, sizeOf } from './exporting';
import { ASPECTS, MOTIONS, tool } from './model';
import { MOODS } from './moods';
import { getStudio, type OutputKind, patchView, useView } from './session';
import { MOTION_HINT, MOTION_LABEL, OUTPUT_LABEL, S } from './strings';
import type { Studio } from './studio';

const F = createDocFields(tool);
const KINDS = ['image', 'moods', 'motion', 'model'] as const satisfies readonly OutputKind[];
const start = (format: string): ExportSettings => ({
  format,
  fps: 20,
  plays: 0,
  scale: 1,
  quantize: false,
});
const studio = (): Studio => {
  const s = getStudio();
  if (!s) throw new Error(S.noWebgl);
  return s;
};
function Frame() {
  const backdrop = tool.use((d) => d.scene.backdrop);
  return (
    <Section title="畫面" description="角度和遠近照現在的預覽。" persistKey="avatar-studio:frame">
      <F.Seg
        label="比例"
        get={(d) => d.scene.aspect}
        set={(d, v) => {
          d.scene.aspect = v;
        }}
        options={ASPECTS.map((value) => ({ value, label: value }))}
      />
      <F.Switch
        label="有底色"
        hint="關掉就是透明的。"
        get={(d) => d.scene.backdrop}
        set={(d, v) => {
          d.scene.backdrop = v;
        }}
      />
      {backdrop ? (
        <F.Color
          label="底色"
          get={(d) => d.scene.back}
          set={(d, v) => {
            d.scene.back = v;
          }}
        />
      ) : null}
    </Section>
  );
}
function ImageOut() {
  const d = tool.use((v) => v);
  const [set, setSet] = useState(start('png'));
  return (
    <>
      <Frame />
      <ExportPanel
        formats={[
          { id: 'png', label: 'PNG', description: '最清楚；關掉底色就是透明的。' },
          { id: 'jpeg', label: 'JPEG', description: '檔案小，不能透明。' },
        ]}
        settings={set}
        onSettingsChange={setSet}
        baseSize={sizeOf(d.scene.aspect, 'image')}
        scaleOptions={[0.5, 1, 1.5, 2, 2.5]}
        resetKey={d}
        headerShortcut
        onExport={(s) => exportImage(studio(), tool.now(), s)}
      />
    </>
  );
}
function MoodsOut() {
  const d = tool.use((v) => v);
  const [set, setSet] = useState(start('zip'));
  return (
    <>
      <Section title={`要存的表情（${d.set.length} 種）`} persistKey="avatar-studio:moodset">
        <Chips
          aria-label="要存的表情"
          size="md"
          items={MOODS.map((m) => ({ value: m.id, label: m.name }))}
          values={d.set}
          onPick={(id) =>
            tool.edit((v) => {
              /* 照清單的順序，檔案才會照一樣的順序排 */
              const on = v.set.includes(id) ? v.set.filter((k) => k !== id) : [...v.set, id];
              v.set = MOODS.map((m) => m.id).filter((k) => on.includes(k));
            })
          }
        />
      </Section>
      <Frame />
      <ExportPanel
        formats={[
          {
            id: 'zip',
            label: 'ZIP',
            description: '每個表情一張 PNG，位置都一樣，可以直接當立繪差分；另外附一張總覽。',
            disabled: !d.set.length,
            disabledReason: d.set.length ? undefined : '先選要存哪些表情。',
          },
        ]}
        settings={set}
        onSettingsChange={setSet}
        baseSize={sizeOf(d.scene.aspect, 'moods')}
        scaleOptions={[0.5, 1, 1.5, 2]}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) => exportMoods(studio(), tool.now(), s, ctx)}
      />
    </>
  );
}
function MotionOut() {
  const d = tool.use((v) => v);
  const webp = useWebpSupport();
  const [set, setSet] = useState(start('webp'));
  const moving = { animated: true, supportsLoop: true };
  return (
    <>
      <Section title="動作" persistKey="avatar-studio:motion">
        <F.Seg
          label="怎麼動"
          hint={MOTION_HINT[d.motion]}
          get={(v) => v.motion}
          set={(v, x) => {
            v.motion = x;
          }}
          options={MOTIONS.map((value) => ({ value, label: MOTION_LABEL[value] }))}
        />
        <F.Slide
          label="一圈多久"
          min={1}
          max={12}
          step={0.5}
          unit="秒"
          get={(v) => v.seconds}
          set={(v, x) => {
            v.seconds = x;
          }}
        />
      </Section>
      <Frame />
      <ExportPanel
        formats={[
          {
            id: 'webp',
            label: '動態 WebP',
            description: '檔案小、顏色完整；CCFOLIA 可以用。',
            ...moving,
            disabled: !webp,
            disabledReason: webp ? undefined : '這個瀏覽器不支援輸出 WebP。',
          },
          { id: 'gif', label: 'GIF', description: '哪裡都能貼；最多 256 色。', ...moving },
          { id: 'apng', label: 'APNG', description: '最清楚，檔案最大。', ...moving },
          { id: 'mp4', label: 'MP4', description: '影片，不能透明。', animated: true },
        ]}
        settings={set}
        onSettingsChange={setSet}
        baseSize={sizeOf(d.scene.aspect, 'motion')}
        fpsOptions={[10, 12, 15, 20, 24, 30]}
        scaleOptions={[0.5, 0.75, 1, 1.5, 2]}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) => exportMotion(studio(), tool.now(), s, ctx)}
      />
    </>
  );
}
function ModelOut() {
  const d = tool.use((v) => v);
  const busy = useView((s) => s.data.busy);
  const [set, setSet] = useState(start('vrm'));
  return (
    <>
      {set.format === 'vrm' ? (
        <Section title="寫進檔案的資料" persistKey="avatar-studio:meta">
          <F.Text
            label="名字"
            maxLength={24}
            get={(v) => v.now.name}
            set={(v, x) => {
              v.now.name = x;
            }}
          />
          <F.Text
            label="作者"
            hint="可以不填。"
            maxLength={40}
            get={(v) => v.author}
            set={(v, x) => {
              v.author = x;
            }}
          />
        </Section>
      ) : null}
      <ExportPanel
        formats={[
          {
            id: 'vrm',
            label: 'VRM',
            description:
              '有骨架、手指、表情，頭髮和裙子會搖。給 VTuber 軟體和動作軟體；手上拿的東西不會放進去。',
            sized: false,
            disabled: busy,
            disabledReason: busy ? S.building : undefined,
          },
          {
            id: 'glb',
            label: 'GLB',
            description: '照現在的姿勢固定下來，給 Blender 和 3D 檢視器。',
            sized: false,
            disabled: busy,
            disabledReason: busy ? S.building : undefined,
          },
        ]}
        settings={set}
        onSettingsChange={setSet}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) => exportModel(studio(), tool.now(), s.format, ctx)}
      />
      <Notice tone="info">
        用這個工具做的角色是你的，要改、要放進直播或遊戲都可以。VRM 檔裡寫的也是這樣。
      </Notice>
    </>
  );
}
export function Output() {
  const kind = useView((s) => s.data.output);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented<OutputKind>
        aria-label="要匯出什麼"
        fullWidth
        value={kind}
        onValueChange={(output) => patchView({ output })}
        options={KINDS.map((value) => ({ value, label: OUTPUT_LABEL[value] }))}
      />
      {kind === 'image' ? (
        <ImageOut />
      ) : kind === 'moods' ? (
        <MoodsOut />
      ) : kind === 'motion' ? (
        <MotionOut />
      ) : (
        <ModelOut />
      )}
    </div>
  );
}
