/** 3D 角色檢視器：在瀏覽器直接打開 DAZ 的角色（也收 VRM、GLB、FBX），換衣服、擺姿勢、受重力影響。規格：docs/refactor/specs/figure-viewer.md */

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Download } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Vector3 } from 'three';
import { downloadBlob } from '@/core/files';
import {
  Button,
  ExportPanel,
  type ExportSettings,
  Field,
  IconButton,
  playbackShortcuts,
  Section,
  Slider,
  Tabs,
  TextInput,
  usePlayback,
  useToast,
  useWebpSupport,
} from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { HandoffInbox } from '@/ui/HandoffInbox';
import { SpinPageButton } from '@/ui/SpinPageButton';
import type { Dial } from './body';
import { frame, START } from './camera';
import { takeFiles, useCast, useMotionFile } from './crew';
import { DazBody } from './daz/body';
import { exportScreen, nameOf, saveGlb, saveVrm, spinAround } from './exporting';
import { MoveTab } from './MoveTab';
import { ASPECTS, assets, fileIds, LIGHTS, sizeOf, TOOL_ID, tool } from './model';
import type { Move } from './moves';
import { Preview } from './Preview';
import { live, patchView, type TabId, useLive, useView } from './session';
import { ASPECT_LABEL, LIGHT_LABEL, S } from './strings';
import { useMove } from './useMove';
import { WhoTab } from './WhoTab';

const F = createDocFields(tool);
const files = docAssets(tool, assets, fileIds);

/* ---------- 體型與表情 ---------- */

function DialRow({ dial }: { dial: Dial }) {
  const body = useLive((s) => s.body);
  const value = tool.use((d) => d.dials[dial.id]) ?? body?.first(dial.id) ?? 0;
  return (
    <Field label={dial.label}>
      <Slider
        min={Math.round(dial.min * 100)}
        max={Math.round(dial.max * 100)}
        unit="%"
        value={Math.round(value * 100)}
        onChange={tool.gesture.live((v: number) =>
          tool.edit((d) => {
            d.dials[dial.id] = v / 100;
          }),
        )}
        onCommit={tool.gesture.commit}
      />
    </Field>
  );
}
function ShapeTab() {
  const body = useLive((s) => s.body);
  useLive((s) => s.turn);
  const busy = useLive((s) => s.busy);
  const dials = tool.use((d) => d.dials);
  const [query, setQuery] = useState('');
  const all = body?.dials ?? [];
  const q = query.trim().toLowerCase();
  const list = q
    ? all.filter((d) => `${d.label} ${d.group} ${d.id}`.toLowerCase().includes(q))
    : all;
  const groups = new Map<string, Dial[]>();
  for (const d of list) groups.set(d.group, [...(groups.get(d.group) ?? []), d]);
  const changed = Object.keys(dials).length;
  if (!all.length)
    return (
      <p className="m-0 text-sm text-muted">
        {busy ||
          '這個角色沒有體型或表情的滑桿。DAZ 的角色要連素材裡 data 資料夾的變形檔一起放才有。'}
      </p>
    );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {all.length > 12 ? (
        <TextInput
          aria-label="找滑桿"
          placeholder={`在 ${all.length} 個滑桿裡找`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      ) : null}
      {changed ? (
        <Button
          size="sm"
          className="self-start"
          onClick={() =>
            tool.edit((d) => {
              d.dials = {};
            })
          }
        >
          全部回到原本的樣子
        </Button>
      ) : null}
      {[...groups].slice(0, 60).map(([name, rows], i) => (
        <Section
          key={`${name}${q}`}
          title={name}
          summary={`${rows.length} 個`}
          defaultOpen={i === 0 || !!q}
          fixed={groups.size === 1}
        >
          {rows.slice(0, 80).map((d) => (
            <DialRow key={d.id} dial={d} />
          ))}
          {rows.length > 80 ? (
            <p className="m-0 text-sm text-muted">還有 {rows.length - 80} 個，用上面的欄位找。</p>
          ) : null}
        </Section>
      ))}
      {!list.length ? <p className="m-0 text-sm text-muted">找不到這個滑桿。</p> : null}
    </div>
  );
}

/* ---------- 重力 ---------- */

function GravityTab({ play }: { play: () => void }) {
  const d = tool.use((v) => v);
  const human = useLive((s) => !!s.body?.human.size);
  const vrm = useLive((s) => s.body?.source === 'vrm');
  /** 照畫面的方向推 */
  const push = (x: number, z: number) => {
    const yaw = ((live().stage?.getLook().yaw ?? 0) * Math.PI) / 180;
    live().stage?.push(
      new Vector3(
        x * Math.cos(yaw) + z * Math.sin(yaw),
        0.25,
        -x * Math.sin(yaw) + z * Math.cos(yaw),
      ).multiplyScalar(2.6),
    );
    play();
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="身體" fixed>
        <F.Switch
          label="受重力影響"
          hint={human ? '身體有重量，靠肌力撐住現在的動作。' : '認不出人的骨架，用不了。'}
          disabled={!human}
          {...F.on('gravity')}
        />
        {d.gravity && human ? (
          <>
            <F.Slide
              label="肌力"
              hint="100 撐得住整個動作，越小越往下垂，0 會癱倒在地上。"
              min={0}
              max={100}
              unit="%"
              {...F.on('muscle')}
            />
            <Field label="推一下" hint="也可以直接在畫面上按住身體拉。">
              <div className="flex flex-wrap items-center gap-1.5">
                <IconButton label="往左推" icon={<ArrowLeft />} onClick={() => push(-1, 0)} />
                <IconButton label="往右推" icon={<ArrowRight />} onClick={() => push(1, 0)} />
                <IconButton label="往後推" icon={<ArrowUp />} onClick={() => push(0, -1)} />
                <IconButton label="往前推" icon={<ArrowDown />} onClick={() => push(0, 1)} />
                <Button
                  onClick={() => {
                    live().stage?.backToPose();
                    play();
                  }}
                >
                  站回來
                </Button>
              </div>
            </Field>
          </>
        ) : null}
      </Section>
      <Section
        title="頭髮和裙子"
        fixed
        description={
          vrm
            ? 'VRM 照檔案裡寫好的方式晃，只能開關。'
            : '離身體遠的地方會晃：長頭髮、裙襬、寬袖子。貼身的衣服不會。'
        }
      >
        <F.Switch label="會晃" {...F.on('sway')} />
        {d.sway && !vrm ? (
          <>
            <F.Slide label="多柔軟" min={0} max={100} unit="%" {...F.on('soft')} />
            <F.Slide label="風" min={0} max={100} unit="%" {...F.on('wind')} />
          </>
        ) : null}
      </Section>
    </div>
  );
}

/* ---------- 畫面 ---------- */

function SceneTab({ move }: { move: Move }) {
  const l = useView((s) => s.data.look) ?? START;
  const turn = (yaw: number) => ((((yaw + 180) % 360) + 360) % 360) - 180;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="燈光" fixed>
        <F.Pick
          label="哪一種光"
          {...F.on('light')}
          options={LIGHTS.map((value) => ({ value, label: LIGHT_LABEL[value] }))}
        />
        <F.Slide label="光的方向" min={-180} max={180} unit="°" {...F.on('sun')} />
        <F.Slide label="光的高度" min={5} max={90} unit="°" {...F.on('sunHeight')} />
        <F.Slide label="光多強" min={20} max={200} unit="%" {...F.on('sunPower')} />
        <F.Switch label="地上的影子" {...F.on('shadow')} />
        <F.Switch label="地上的格線" {...F.on('grid')} />
      </Section>
      <Section
        title="鏡頭"
        fixed
        description="也可以直接在預覽上拖：拖曳轉動，滾輪縮放，右鍵拖曳平移。"
      >
        <Field label="左右">
          <Slider
            min={-180}
            max={180}
            unit="°"
            value={Math.round(turn(l.yaw))}
            onChange={(yaw) => frame(move, { yaw })}
          />
        </Field>
        <Field label="上下">
          <Slider
            min={-85}
            max={85}
            unit="°"
            value={Math.round(l.pitch)}
            onChange={(pitch) => frame(move, { pitch })}
          />
        </Field>
        <Field label="透視" hint="小的比較平，像立繪；大的比較誇張。">
          <Slider
            min={8}
            max={90}
            unit="°"
            value={Math.round(l.fov)}
            onChange={(fov) => frame(move, { fov })}
          />
        </Field>
      </Section>
    </div>
  );
}

/* ---------- 匯出 ---------- */

function OutputTab({ move }: { move: Move }) {
  const d = tool.use((v) => v);
  const body = useLive((s) => s.body);
  const webp = useWebpSupport();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const size = sizeOf(d);
  const [set, setSet] = useState<ExportSettings>(() => ({
    format: 'png',
    fps: 20,
    plays: 0,
    scale: 1,
    quantize: false,
  }));
  const formats = useMemo(
    () => [
      { id: 'png', label: 'PNG', description: '現在畫面上的這一格。' },
      {
        id: 'webp',
        label: 'WebP',
        description: '檔案小，可以透明；CCFOLIA 可以用。',
        animated: true,
        supportsLoop: true,
        disabled: !webp,
        disabledReason: webp ? undefined : '這個瀏覽器不支援輸出 WebP。',
      },
      {
        id: 'apng',
        label: 'APNG',
        description: '最清楚，可以透明；檔案最大。',
        animated: true,
        supportsLoop: true,
        supportsQuantize: true,
      },
      {
        id: 'gif',
        label: 'GIF',
        description: '哪裡都能貼；最多 256 色，透明的邊會有鋸齒。',
        animated: true,
        supportsLoop: true,
      },
      {
        id: 'webm',
        label: 'WebM',
        description: '可以透明的影片，放進 OBS 的媒體來源。',
        animated: true,
      },
      {
        id: 'mp4',
        label: 'MP4',
        description: '影片，貼到 X 或給影片 AI；不能透明，會鋪上底色。',
        animated: true,
      },
      { id: 'zip', label: '連番 PNG', description: '每一格一張，給影片軟體用。', animated: true },
    ],
    [webp],
  );
  const [author, setAuthor] = useState('');
  const model = async (kind: 'GLB' | 'VRM') => {
    setSaving(true);
    try {
      const f = await (kind === 'VRM' ? saveVrm(tool.now(), author) : saveGlb(tool.now()));
      downloadBlob(f.blob, f.fileName);
      toast({ title: `已下載 ${f.fileName}`, tone: 'success' });
    } catch (e) {
      toast({
        title: `沒辦法存成 ${kind}`,
        description: e instanceof Error ? e.message : undefined,
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="圖片" fixed>
        <F.Pick
          label="比例"
          {...F.on('aspect')}
          options={ASPECTS.map((value) => ({ value, label: ASPECT_LABEL[value] }))}
        />
        <F.Num
          label="長邊"
          hint="越大檔案越大。CCFOLIA 的立繪 640 左右就夠清楚。"
          min={128}
          max={1920}
          step={32}
          unit="px"
          {...F.on('long')}
        />
        <F.Switch label="有底色" hint="關掉就是透明的。" {...F.on('backdrop')} />
        {d.backdrop || set.format === 'mp4' ? (
          <F.Color label="底色" {...F.on('background')} />
        ) : null}
        <F.Text
          label="檔名"
          placeholder={nameOf({ title: '' })}
          maxLength={40}
          {...F.on('title')}
        />
      </Section>
      <ExportPanel
        formats={formats}
        settings={set}
        onSettingsChange={setSet}
        baseSize={size}
        fpsOptions={[10, 12, 15, 20, 24, 30, 60]}
        scaleOptions={[0.5, 0.75, 1, 1.5, 2]}
        estimate={
          set.format === 'png'
            ? null
            : {
                width: Math.round(size.width * set.scale),
                height: Math.round(size.height * set.scale),
                frames: Math.max(2, Math.round(move.seconds * set.fps)),
                duration: move.seconds,
              }
        }
        pixelBudget={{ max: 2.5e9 }}
        resetKey={move}
        headerShortcut
        onExport={(s, ctx) => exportScreen(tool.now(), move, s, ctx)}
      />
      <SpinPageButton
        from="figure-viewer"
        title={nameOf(d)}
        disabled={!body}
        around={(make) => spinAround(tool.now(), make)}
      />
      {body instanceof DazBody ? (
        <Section
          title="存成一個 GLB"
          fixed
          description={`現在的體型和衣服合成一個檔案，下次直接放這個檔就會打開，不用再找一次素材。${S.licence}`}
        >
          <Button
            icon={<Download />}
            className="self-start"
            disabled={saving}
            onClick={() => void model('GLB')}
          >
            {saving ? '正在存…' : '下載 GLB'}
          </Button>
        </Section>
      ) : null}
      {d.who.kind === 'file' && d.who.bones && body?.human.size ? (
        <Section
          title="存成有骨架的檔案"
          fixed
          description="VRM 給 VTuber 軟體、站內的「影片動作捕捉」用；GLB 給 Blender 和遊戲引擎。手指沒有骨頭，會跟著手掌一起動。"
        >
          <Field
            label="模型的作者"
            hint="寫在 VRM 裡。檔案會註明只有作者能用、不能再散布；別人的模型請照原本的條款。"
          >
            <TextInput value={author} maxLength={60} onChange={(e) => setAuthor(e.target.value)} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              icon={<Download />}
              disabled={saving}
              onClick={() => void model('VRM')}
            >
              {saving ? '正在存…' : '下載 VRM'}
            </Button>
            <Button icon={<Download />} disabled={saving} onClick={() => void model('GLB')}>
              下載 GLB
            </Button>
          </div>
        </Section>
      ) : null}
    </div>
  );
}

export function App() {
  useAssetCleanup(tool, assets, fileIds);
  useCast();
  useMotionFile();
  const move = useMove();
  const tab = useView((s) => s.data.tab);
  const exporting = useLive((s) => s.exporting);
  const playback = usePlayback({ duration: move.seconds, loop: true });
  const { toggle, onPlayingChange, onTimeChange } = playback;
  useEffect(() => {
    if (exporting) onPlayingChange(false);
  }, [exporting, onPlayingChange]);
  /* 換了動作就從頭播 */
  const shown = useRef(move.key);
  useEffect(() => {
    if (shown.current === move.key) return;
    shown.current = move.key;
    onTimeChange(0);
    onPlayingChange(true);
  }, [move.key, onTimeChange, onPlayingChange]);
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
            ask="會換成送來的角色。"
            onHandoff={(h) => {
              patchView({ tab: 'who' });
              void takeFiles([new File([h.blob], h.name)]);
              return `收到角色「${h.name.replace(/\.[^.]+$/, '')}」了`;
            }}
          />
          <Tabs<TabId>
            aria-label="設定分類"
            value={tab}
            onValueChange={(v) => patchView({ tab: v })}
            keepMounted
            items={[
              { value: 'who', label: '角色', content: <WhoTab /> },
              { value: 'shape', label: '體型與表情', content: <ShapeTab /> },
              { value: 'move', label: '動作', content: <MoveTab /> },
              {
                value: 'gravity',
                label: '重力',
                content: <GravityTab play={() => onPlayingChange(true)} />,
              },
              { value: 'scene', label: '畫面', content: <SceneTab move={move} /> },
              { value: 'output', label: '匯出', content: <OutputTab move={move} /> },
            ]}
          />
        </>
      }
      preview={<Preview move={move} playback={playback} />}
    />
  );
}
