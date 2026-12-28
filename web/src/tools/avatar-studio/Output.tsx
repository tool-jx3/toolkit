/** 匯出：圖片、表情差分、動圖、3D 檔 */
import { ExternalLink, Pause, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { GAITS, gaitAt, gaitName, SPEED } from '@/core/doll/gaits';
import { motionOf } from '@/core/doll/motions';
import { keepThings } from '@/core/mine/shelf';
import { getTool, hrefToToolId } from '@/registry';
import {
  Button,
  Chips,
  ExportPanel,
  type ExportPanelProps,
  type ExportSettings,
  Field,
  Notice,
  Section,
  Segmented,
  useWebpSupport,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { SpinPageButton } from '@/ui/SpinPageButton';
import { useSendOver } from '@/ui/useSendOver';
import {
  exportImage,
  exportMaking,
  exportModel,
  exportMoods,
  exportMotion,
  sizeOf,
  spinAround,
} from './exporting';
import { CreditBox, useLoadedBody } from './LoadBody';
import { TermsLine, useWornPieces } from './LoadPieces';
import {
  ASPECTS,
  type AvatarDoc,
  CAMERA_MOTIONS,
  type CameraMotion,
  DOLL_MOTIONS,
  dollOf,
  type Motion,
  TOOL_ID,
  tool,
} from './model';
import { MOODS } from './moods';
import { getStudio, type OutputKind, patchView, useView } from './session';
import { GAIT_LABEL, MOTION_HINT, MOTION_LABEL, OUTPUT_LABEL, S } from './strings';
import type { Studio } from './studio';
import { FACES } from './thin';
import { useTrack } from './tracks';

const F = createDocFields(tool);
const KINDS = [
  'image',
  'moods',
  'motion',
  'making',
  'model',
] as const satisfies readonly OutputKind[];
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
      <SpinPageButton
        from="avatar-studio"
        title={d.now.name}
        around={(make) => spinAround(studio(), tool.now(), make)}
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
function ToolLink({ id }: { id: string }) {
  return (
    <a href={hrefToToolId(id)} target="_blank" rel="noreferrer">
      {getTool(id)?.name}
    </a>
  );
}
/** 會動的檔案格式 */
function useMoving(): ExportPanelProps['formats'] {
  const webp = useWebpSupport();
  const moving = { animated: true, supportsLoop: true };
  return [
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
  ];
}
/** 動作的選單：待機與鏡頭、人自己動、送來的 */
const motionOptions = (track: AvatarDoc['track']) => [
  {
    label: '待機與鏡頭',
    options: CAMERA_MOTIONS.map((value) => ({ value, label: MOTION_LABEL[value] })),
  },
  {
    label: '人自己動',
    options: [
      { value: 'gait' as const, label: GAIT_LABEL },
      ...DOLL_MOTIONS.map((id) => ({ value: `doll:${id}` as const, label: motionOf(id).name })),
    ],
  },
  ...(track
    ? [{ label: '送來的動作', options: [{ value: 'own' as const, label: track.name }] }]
    : []),
];
/** 走多快：六種步伐按一下就到，中間的速度也可以 */
function PaceFields({ set }: { set: (v: AvatarDoc, pace: number) => void }) {
  const pace = tool.use((d) => d.pace);
  return (
    <>
      <Field label="步伐" hint="腳踩著的時候不會打滑，跑得越快身體越往前傾，頭髮和衣服往後飄。">
        <Chips
          aria-label="步伐"
          items={GAITS.map((g) => ({ value: String(g.speed), label: g.name }))}
          value={String(GAITS.find((g) => g.name === gaitName(pace))?.speed)}
          onPick={(v) => tool.edit((d) => set(d, Number(v)))}
        />
      </Field>
      <F.Slide
        label="速度"
        min={SPEED.min}
        max={SPEED.max}
        step={0.05}
        unit="公尺／秒"
        get={(v) => v.pace}
        set={set}
      />
    </>
  );
}
function MotionOut() {
  const track = useTrack();
  const d = tool.use((v) => v);
  const [set, setSet] = useState(start('webp'));
  return (
    <>
      <Section title="動作" persistKey="avatar-studio:motion">
        <F.Pick<Motion>
          label="怎麼動"
          hint={
            MOTION_HINT[d.motion as CameraMotion] ??
            (d.motion === 'own'
              ? undefined
              : '從現在的姿勢動起來；走路、跳舞這些整個身體都會換掉。')
          }
          get={(v) => v.motion}
          set={(v, x) => {
            const id = dollOf(x);
            if (id) v.seconds = motionOf(id).seconds;
            else if (x === 'gait') v.seconds = gaitAt(v.pace).cycle;
            v.motion = x;
          }}
          options={motionOptions(d.track)}
        />
        {track === 'missing' && d.motion === 'own' ? (
          <Notice tone="warning">送來的動作不見了，請再送一次。</Notice>
        ) : null}
        {d.motion === 'gait' ? (
          <PaceFields
            set={(v, x) => {
              v.pace = x;
              v.seconds = gaitAt(x).cycle;
            }}
          />
        ) : (
          <F.Slide
            label="一圈多久"
            min={0.5}
            max={30}
            step={0.1}
            unit="秒"
            get={(v) => v.seconds}
            set={(v, x) => {
              v.seconds = x;
            }}
          />
        )}
        <p className="m-0 text-sm text-muted">
          還要別的動作：
          <ToolLink id="gym-motion" />
          （680 個動作）、
          <ToolLink id="motion-capture" />
          （從影片抓）做好之後，按「送到立體捏角色」就會出現在這裡。
        </p>
      </Section>
      <Frame />
      <ExportPanel
        formats={useMoving()}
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
function MakingOut() {
  const track = useTrack();
  const d = tool.use((v) => v);
  const busy = useView((s) => s.data.busy);
  const play = useView((s) => s.data.play);
  const [set, setSet] = useState({ ...start('mp4'), fps: 24 });
  const formats = useMoving();
  return (
    <>
      <Section
        title="建模過程"
        description="從線框開始，越來越細，塑形、上色，最後動起來。線框是真的用這個角色減面做的。"
        persistKey="avatar-studio:making"
      >
        <Button icon={play ? <Pause /> : <Play />} onClick={() => patchView({ play: !play })}>
          {play ? '停下來' : '在預覽裡播放'}
        </Button>
        <F.Slide
          label="建模的部分"
          min={3}
          max={20}
          step={0.5}
          unit="秒"
          get={(v) => v.making.build}
          set={(v, x) => {
            v.making.build = x;
          }}
        />
        <F.Pick<Motion>
          label="最後怎麼動"
          get={(v) => v.making.motion}
          set={(v, x) => {
            v.making.motion = x;
          }}
          options={motionOptions(d.track)}
        />
        {d.making.motion === 'gait' ? (
          <PaceFields
            set={(v, x) => {
              v.pace = x;
              if (v.motion === 'gait') v.seconds = gaitAt(x).cycle;
            }}
          />
        ) : null}
        {track === 'missing' && d.making.motion === 'own' ? (
          <Notice tone="warning">送來的動作不見了，請再送一次。</Notice>
        ) : null}
        <F.Slide
          label="動多久"
          min={1}
          max={20}
          step={0.5}
          unit="秒"
          get={(v) => v.making.dance}
          set={(v, x) => {
            v.making.dance = x;
          }}
        />
        <F.Switch
          label="寫上步驟與面數"
          get={(v) => v.making.words}
          set={(v, x) => {
            v.making.words = x;
          }}
        />
      </Section>
      <Frame />
      <ExportPanel
        formats={formats.map((f) => ({
          ...f,
          disabled: f.disabled || busy,
          disabledReason: busy ? S.building : f.disabledReason,
        }))}
        settings={set}
        onSettingsChange={setSet}
        baseSize={sizeOf(d.scene.aspect, 'motion')}
        fpsOptions={[10, 12, 15, 20, 24, 30]}
        scaleOptions={[0.5, 0.75, 1, 1.5, 2]}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) => exportMaking(studio(), tool.now(), s, ctx)}
      />
    </>
  );
}
function ModelOut() {
  const { send, busy: sending } = useSendOver(TOOL_ID);
  const d = tool.use((v) => v);
  const busy = useView((s) => s.data.busy);
  const own = useLoadedBody();
  const borrowed = useWornPieces().length > 0;
  const [set, setSet] = useState(start('vrm'));
  const [most, setMost] = useState(0);
  /* 角色或面數改了，之前的結果就不算數 */
  const state = useMemo(() => [d, most], [d, most]);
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
      <Section
        title="面數"
        description="越少越順。手機、遊戲和多人連線的平台常常有上限；臉會留多一點。"
        persistKey="avatar-studio:faces"
      >
        <Segmented
          aria-label="三角形的數量"
          fullWidth
          value={`${most}`}
          onValueChange={(v) => setMost(Number(v))}
          options={FACES.map((n) => ({
            value: `${n}`,
            label: n ? `${n / 10_000} 萬以內` : '照原本',
          }))}
        />
      </Section>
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
        resetKey={state}
        headerShortcut
        onExport={(s, ctx) => exportModel(studio(), tool.now(), s.format, ctx, most)}
      />
      <Section
        title="在別的工具用這個角色"
        fixed
        description="把 VRM 直接送過去，會開新分頁。到那裡可以套動作、抓影片裡的動作、看布娃娃重力。"
      >
        <div className="flex flex-wrap gap-2">
          {(['figure-viewer', 'motion-capture'] as const).map((id) => (
            <Button
              key={id}
              icon={<ExternalLink />}
              disabled={busy || sending}
              onClick={() =>
                send(id, async () => {
                  const r = await exportModel(studio(), tool.now(), 'vrm', {
                    signal: new AbortController().signal,
                    onProgress: () => {},
                  });
                  keepThings([{ blob: r.blob, name: r.fileName }], true);
                  return { blob: r.blob, name: r.fileName };
                })
              }
            >
              送到{getTool(id)?.name}
            </Button>
          ))}
        </div>
      </Section>
      {own || borrowed ? null : (
        <Notice tone="info">
          用這個工具做的角色是你的，要改、要放進直播或遊戲都可以。VRM 檔裡寫的也是這樣。
        </Notice>
      )}
    </>
  );
}
export function Output() {
  const kind = useView((s) => s.data.output);
  const own = useLoadedBody();
  const pieces = useWornPieces();
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented<OutputKind>
        aria-label="要匯出什麼"
        fullWidth
        value={kind}
        onValueChange={(output) =>
          patchView({
            output,
            ...(output === 'making' || kind === 'making' ? { play: output === 'making' } : {}),
          })
        }
        options={KINDS.map((value) => ({ value, label: OUTPUT_LABEL[value] }))}
      />
      {kind === 'image' ? (
        <ImageOut />
      ) : kind === 'moods' ? (
        <MoodsOut />
      ) : kind === 'motion' ? (
        <MotionOut />
      ) : kind === 'making' ? (
        <MakingOut />
      ) : (
        <ModelOut />
      )}
      {own ? (
        <Section title="動漫人體的使用條件" fixed>
          <p className="m-0 text-sm text-fg">
            {kind === 'model'
              ? '這個 3D 檔裡有 anime-body 的模型，照作者的條款：可以改、可以用在自己的作品、直播和遊戲；不可以把 3D 檔本身賣掉，或放到別人能下載的地方。檔案裡已經寫好出處和條款。'
              : '圖片和影片可以公開，要附上出處。'}
          </p>
          <CreditBox />
        </Section>
      ) : null}
      {pieces.length ? (
        <Section title="載入的髮型與服裝的使用條件" fixed>
          <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm text-fg">
            {pieces.map((p) => (
              <li key={p.id}>
                {p.name}：<TermsLine piece={p} />
              </li>
            ))}
          </ul>
          {kind === 'model' ? (
            <p className="m-0 text-sm text-fg">
              這個 3D 檔裡有別人做的模型，除非作者允許，不要放到別人能下載的地方。
            </p>
          ) : null}
        </Section>
      ) : null}
    </div>
  );
}
