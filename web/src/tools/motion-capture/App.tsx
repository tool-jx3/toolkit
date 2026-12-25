/** 影片動作捕捉：從影片抓全身的動作，套到人偶或自己的 VRM 角色，存成動圖、影片、動作檔。規格：docs/refactor/specs/motion-capture.md */
import { useEffect, useMemo, useRef, useState } from 'react';
import { BODIES, bodyId } from '@/core/doll/bodies';
import type { Held } from '@/core/doll/props';
import { STANDARD } from '@/core/doll/skeleton';
import { CROPS, type Crop, FOV } from '@/core/doll/stage';
import {
  Button,
  Chips,
  Field,
  FileDrop,
  Notice,
  playbackShortcuts,
  Section,
  Segmented,
  Slider,
  Tabs,
  Toggle,
  usePlayback,
  useToast,
} from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { HandoffInbox } from '@/ui/HandoffInbox';
import { frame, START_ANGLE } from './camera';
import { ExportArea } from './ExportArea';
import { FilmTab } from './FilmTab';
import { assets, BODY_RANGE, fileIds, SHADES, TOOL_ID, tool } from './model';
import { type Clip, lengthOf } from './motion';
import { Preview } from './Preview';
import { patchLive, patchView, type TabId, useLive, useView } from './session';
import { CROP_LABEL, HELD_GROUP, HELD_LABEL, S, SHADE_LABEL } from './strings';
import { type Motion, playLength, useCharacter, useMotion } from './useMotion';
import type { VrmAbout } from './vrm';

const F = createDocFields(tool);
const files = docAssets(tool, assets, fileIds);
const live = tool.gesture.live;
const commit = tool.gesture.commit;
const sec = (v: number) => Math.round(v * 100) / 100;

/* ---------- 動作 ---------- */

function MotionTab({ motion }: { motion: Motion }) {
  const d = tool.use((v) => v);
  const { full, clip } = motion;
  const long = full ? sec(lengthOf(full)) : 1;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="剪頭尾" fixed>
        <Field label="從第幾秒">
          <Slider
            min={0}
            max={Math.max(0.1, sec(long - 0.1))}
            step={0.05}
            unit="秒"
            value={Math.min(d.start, long)}
            onChange={live((v: number) =>
              tool.edit((x) => {
                x.start = v;
                if (x.end && x.end < v + 0.1) x.end = Math.min(long, v + 0.1);
              }),
            )}
            onCommit={commit}
          />
        </Field>
        <Field label="到第幾秒">
          <Slider
            min={0.1}
            max={Math.max(0.2, long)}
            step={0.05}
            unit="秒"
            value={d.end || long}
            onChange={live((v: number) =>
              tool.edit((x) => {
                x.end = v >= long ? 0 : v;
                if (x.start > v - 0.1) x.start = Math.max(0, v - 0.1);
              }),
            )}
            onCommit={commit}
          />
        </Field>
        <F.Slide label="速度" min={25} max={300} step={5} unit="%" {...F.on('speed')} />
        <p className="m-0 text-sm text-muted tabular-nums" data-testid="motion-length">
          播一輪 {playLength(clip, d).toFixed(2)} 秒。
        </p>
      </Section>
      <Section title="循環" fixed>
        <F.Switch
          label="頭尾接起來"
          hint="結尾慢慢變回開頭的樣子，一直播也看不出接縫。"
          {...F.on('loop')}
        />
        {d.loop ? (
          <F.Slide
            label="用幾秒接"
            hint="頭尾的姿勢差很多時長一點。這一段會重疊，所以總長會變短。"
            min={0}
            max={2}
            step={0.05}
            unit="秒"
            {...F.on('blend')}
          />
        ) : null}
      </Section>
      <Section title="走動" fixed>
        <F.Seg<'stay' | 'move'>
          label="位置"
          get={(x) => (x.stay ? 'stay' : 'move')}
          set={(x, v) => {
            x.stay = v === 'stay';
          }}
          options={[
            { value: 'stay', label: '留在原地' },
            { value: 'move', label: '照影片走' },
          ]}
        />
        <F.Switch label="左右相反" {...F.on('mirror')} />
      </Section>
      {d.take ? (
        <Section title="整理" persistKey="motion-capture:clean">
          <F.Slide
            label="平滑"
            hint="會抖就調高；快的動作糊掉就調低。"
            min={0}
            max={100}
            {...F.on('smooth')}
          />
          <F.Switch label="腳踩著時不滑" {...F.on('lock')} />
          <F.Switch label="跳起來時離地" hint="人沒跳卻飄起來時關掉。" {...F.on('jump')} />
          <F.Switch label="手指照影片" hint="看不清楚的地方會放鬆。" {...F.on('fingers')} />
          <F.Switch
            label="自己判斷鏡頭的高低"
            hint={
              motion.pitch === null
                ? undefined
                : `人看起來往前倒或往後仰時，關掉自己調。現在判斷是 ${motion.pitch}°。`
            }
            {...F.on('autoPitch')}
          />
          {!d.autoPitch ? (
            <F.Slide
              label="鏡頭往下拍的角度"
              hint="從高處往下拍是正的。"
              min={-60}
              max={80}
              unit="°"
              {...F.on('pitch')}
            />
          ) : null}
        </Section>
      ) : null}
    </div>
  );
}

/* ---------- 角色 ---------- */

function About({ about }: { about: VrmAbout }) {
  return (
    <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm" data-testid="vrm-about">
      <dt className="text-muted">名字</dt>
      <dd className="m-0">{about.name || '（沒寫）'}</dd>
      <dt className="text-muted">作者</dt>
      <dd className="m-0">{about.author || '（沒寫）'}</dd>
      <dt className="text-muted">作者的條件</dt>
      <dd className="m-0">{about.notes.length ? about.notes.join('、') : '沒有特別限制'}</dd>
    </dl>
  );
}
/** 別的工具送來的 VRM，由下面的角色那一段打開 */
const arrived: { open: ((file: File) => Promise<void>) | null } = { open: null };
function VrmSection() {
  const ref = tool.use((d) => d.vrm);
  const character = useLive((s) => s.character);
  const toast = useToast();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [about, setAbout] = useState<VrmAbout | null>(null);
  const who = character && character.id === ref?.id ? character.who : null;
  useEffect(() => {
    let on = true;
    setAbout(null);
    if (who)
      void import('./vrm').then((m) => {
        if (on) setAbout(m.aboutVrm(who));
      });
    return () => {
      on = false;
    };
  }, [who]);
  const open = async (file: File) => {
    setError('');
    setBusy(true);
    try {
      const m = await import('./vrm');
      const made = await m.readVrm(await file.arrayBuffer());
      const saved = await assets.add(file);
      patchLive({ character: { id: saved.id, who: made }, vrmError: '' });
      tool.edit((d) => {
        d.vrm = { id: saved.id, name: file.name.replace(/\.[^.]+$/, '') };
        d.actor = 'vrm';
      });
      if (!saved.persisted)
        toast({ title: '這個角色沒存進瀏覽器，重新整理後要再放一次', tone: 'warning' });
    } catch {
      setError(S.badVrm);
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    arrived.open = open;
  });
  return (
    <Section
      title="自己的角色"
      fixed
      description="放 VRM 檔（VRoid Studio 匯出的、BOOTH 上買的都可以）。檔案留在這個瀏覽器裡，不會傳出去。"
    >
      <FileDrop
        label={ref ? '換一個角色' : '拖放 .vrm 檔到這裡'}
        buttonLabel="選擇 VRM 檔"
        accept=".vrm,.glb"
        compact
        mine={false}
        onFiles={(list) => list[0] && open(list[0])}
        onReject={() => setError(S.badVrm)}
      />
      {busy ? <p className="m-0 text-sm text-muted">正在讀角色…</p> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {about ? <About about={about} /> : null}
    </Section>
  );
}
const HELD_OPTIONS = [
  { value: 'none' as const, label: '沒有' },
  ...HELD_GROUP.map((g) => ({
    label: g.label,
    options: g.kinds.map((value) => ({ value, label: HELD_LABEL[value] })),
  })),
];
const BODY_ROWS = [
  ['height', '身高', 'cm'],
  ['head', '頭的大小', '%'],
  ['shoulder', '肩寬', '%'],
  ['arm', '手臂長度', '%'],
  ['leg', '腿長', '%'],
  ['limb', '手腳粗細', '%'],
] as const;
function ActorTab() {
  const d = tool.use((v) => v);
  const body = bodyId(d.body);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <F.Seg
        label="誰來演"
        {...F.on('actor')}
        options={[
          { value: 'doll', label: '人偶' },
          { value: 'vrm', label: '自己的 VRM 角色', disabled: !d.vrm },
        ]}
      />
      <VrmSection />
      {d.actor === 'vrm' ? (
        <Section title="表情" fixed>
          <F.Slide
            label="表情放大多少"
            hint="影片有抓表情時才有。0 就是沒有表情。"
            min={0}
            max={200}
            step={5}
            unit="%"
            {...F.on('face')}
          />
          <F.Switch label="沒抓到表情時自己眨眼" {...F.on('blink')} />
        </Section>
      ) : (
        <>
          <Section title="體型" fixed>
            <Chips
              aria-label="體型"
              items={BODIES.map((b) => ({ value: b.id, label: b.name }))}
              value={body}
              onPick={(id) =>
                tool.edit((x) => {
                  x.body = { ...(BODIES.find((b) => b.id === id)?.body ?? STANDARD) };
                })
              }
            />
            {BODY_ROWS.map(([key, label, unit]) => (
              <F.Slide
                key={key}
                label={label}
                min={BODY_RANGE[key][0]}
                max={BODY_RANGE[key][1]}
                unit={unit}
                get={(x) => x.body[key]}
                set={(x, v) => {
                  x.body[key] = v;
                }}
              />
            ))}
          </Section>
          <Section title="手上的東西" persistKey="motion-capture:held">
            <F.Pick<Held | 'none'> label="右手" {...F.on('heldR')} options={HELD_OPTIONS} />
            <F.Pick<Held | 'none'> label="左手" {...F.on('heldL')} options={HELD_OPTIONS} />
            {d.heldL !== 'none' || d.heldR !== 'none' ? (
              <F.Color label="東西的顏色" {...F.on('propColor')} />
            ) : null}
          </Section>
          <Section title="畫法" persistKey="motion-capture:shade">
            <F.Seg
              label="人偶"
              {...F.on('shade')}
              options={SHADES.map((value) => ({ value, label: SHADE_LABEL[value] }))}
            />
            <F.Color label="顏色" {...F.on('color')} />
            <F.Switch label="線條" {...F.on('lines')} />
          </Section>
        </>
      )}
      <Section title="光和地面" persistKey="motion-capture:light">
        <F.Slide label="光的方向" min={0} max={360} unit="°" {...F.on('sun')} />
        <F.Slide label="光的高度" min={5} max={90} unit="°" {...F.on('sunHeight')} />
        <F.Slide label="光多強" min={20} max={200} unit="%" {...F.on('sunPower')} />
        <F.Switch label="地上的影子" {...F.on('shadow')} />
        <F.Switch label="地上的格線" {...F.on('grid')} />
      </Section>
    </div>
  );
}

/* ---------- 鏡頭 ---------- */

function CameraTab({ clip }: { clip: Clip }) {
  const v = useView((s) => s.data);
  const now = v.look ?? { ...START_ANGLE, far: 420, at: [0, 86, 0] as [number, number, number] };
  const turn = (yaw: number) => ((((yaw + 180) % 360) + 360) % 360) - 180;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="看哪裡"
        fixed
        description="也可以直接在預覽上拖：拖曳轉動，滾輪縮放，右鍵拖曳平移。"
      >
        <Field label="範圍">
          <Segmented<Crop>
            fullWidth
            value={v.crop}
            onValueChange={(crop) => frame(clip, { crop })}
            options={CROPS.map((value) => ({ value, label: CROP_LABEL[value] }))}
          />
        </Field>
        <Field label="跟著人走" hint="人走遠時鏡頭跟上去。留在原地的動作不用開。" layout="inline">
          <Toggle checked={v.follow} onCheckedChange={(follow) => frame(clip, { follow })} />
        </Field>
        <Button className="self-start" onClick={() => frame(clip)}>
          整段剛好放進畫面
        </Button>
      </Section>
      <Section title="角度" fixed>
        <Field label="左右">
          <Slider
            min={-180}
            max={180}
            unit="°"
            value={Math.round(turn(now.yaw))}
            onChange={(yaw) => frame(clip, { yaw })}
          />
        </Field>
        <Field label="上下">
          <Slider
            min={-85}
            max={85}
            unit="°"
            value={Math.round(now.pitch)}
            onChange={(pitch) => frame(clip, { pitch })}
          />
        </Field>
        <Field label="透視" hint="小的比較平，像立繪；大的比較誇張。">
          <Slider
            min={8}
            max={90}
            unit="°"
            value={Math.round(now.fov ?? FOV)}
            onChange={(fov) => frame(clip, { fov })}
          />
        </Field>
      </Section>
    </div>
  );
}

export function App() {
  const d = tool.use((v) => v);
  useAssetCleanup(tool, assets, fileIds);
  useCharacter();
  const motion = useMotion();
  const tab = useView((s) => s.data.tab);
  const busy = useLive((s) => s.exporting || s.capturing);
  const playback = usePlayback({ duration: playLength(motion.clip, d), loop: true });
  const { toggle, onPlayingChange, onTimeChange, clock } = playback;
  /* 匯出、抓動作時預覽停下來 */
  useEffect(() => {
    if (busy) onPlayingChange(false);
  }, [busy, onPlayingChange]);
  /* 抓好、換了動作就從頭播 */
  const which = d.take?.id ?? d.sample;
  const shown = useRef(which);
  useEffect(() => {
    if (shown.current === which) return;
    shown.current = which;
    onTimeChange(0);
    onPlayingChange(true);
  }, [which, onTimeChange, onPlayingChange]);
  const shortcuts = useMemo(
    () =>
      playbackShortcuts({
        toggle,
        rewind: () => {
          onPlayingChange(false);
          onTimeChange(0);
        },
      }),
    [toggle, onPlayingChange, onTimeChange],
  );
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      shortcuts={shortcuts}
      pictureFonts={false}
      {...files}
      settings={
        <>
          <HandoffInbox
            tool={TOOL_ID}
            ask="會換成送來的角色；動作不會變。"
            onHandoff={(h) => {
              patchView({ tab: 'actor' });
              void arrived.open?.(new File([h.blob], h.name));
              return `收到角色「${h.name.replace(/\.[^.]+$/, '')}」了`;
            }}
          />
          <Tabs<TabId>
            aria-label="設定分類"
            value={tab}
            onValueChange={(v) => patchView({ tab: v })}
            keepMounted
            items={[
              { value: 'film', label: '影片', content: <FilmTab /> },
              { value: 'motion', label: '動作', content: <MotionTab motion={motion} /> },
              { value: 'actor', label: '角色', content: <ActorTab /> },
              { value: 'camera', label: '鏡頭', content: <CameraTab clip={motion.clip} /> },
              {
                value: 'output',
                label: '匯出',
                content: <ExportArea clip={motion.clip} time={() => clock.time} />,
              },
            ]}
          />
        </>
      }
      preview={<Preview motion={motion} playback={playback} />}
    />
  );
}
