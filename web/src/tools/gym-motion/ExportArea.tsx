/** 匯出那一頁：圖片（幾種圖 × 角度 × 時刻）、會動的圖、3D 檔、給 AI 與別的工具。 */
import { Copy, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import {
  AVATAR_STUDIO_ID,
  CHARA_PROMPT_ID,
  CLOTH_FOLDS_ID,
  POSE_DOLL_ID,
  sendPose,
} from '@/core/doll/share';
import type { MapKind } from '@/core/doll/stage';
import { encodeTrack } from '@/core/doll/track';
import { copyImage } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { getTool } from '@/registry';
import {
  Button,
  Chips,
  ExportPanel,
  type ExportSettings,
  Field,
  Section,
  Segmented,
  Slider,
  TextInput,
  Toggle,
  useToast,
  useWebpSupport,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { TextOutputPanel } from '@/ui/TextOutputPanel';
import { useSendOver } from '@/ui/useSendOver';
import { isReady, kitNow, momentNow, shoot } from './actions';
import {
  exportModel,
  exportMoving,
  exportPictures,
  MAX_CELLS,
  type MovieKind,
  movieSeconds,
  movieSize,
  timesOf,
} from './exporting';
import { ASPECTS, frameSize, mistakeNow, shotAt, TOOL_ID, tool } from './model';
import { promptOf } from './prompt';
import {
  type AngleId,
  getStage,
  patchView,
  playerBox,
  savingBox,
  useView,
  viewNow,
} from './session';
import type { GymStage } from './stage';
import { ANGLE_LABEL, ANGLES, ASPECT_LABEL, KIND_HINT, KIND_LABEL, KINDS, S } from './strings';

const F = createDocFields(tool);
const needStage = (): GymStage => {
  const s = getStage();
  if (!s) throw new Error(S.noWebgl);
  if (!isReady(tool.now())) throw new Error(S.notReady);
  return s;
};
/** 存檔時預覽停住 */
async function saving<T>(run: () => Promise<T>): Promise<T> {
  savingBox.set(true);
  try {
    return await run();
  } finally {
    savingBox.set(false);
  }
}
/** 至少留一個 */
const toggle = <V,>(list: readonly V[], v: V, order: readonly V[]): V[] => {
  const next = list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
  return next.length ? order.filter((x) => next.includes(x)) : [v];
};
const settings = (format: string, fps: number): ExportSettings => ({
  format,
  fps,
  plays: 0,
  scale: 1,
  quantize: false,
});
const kindItems = KINDS.map((k) => ({ value: k, label: KIND_LABEL[k], title: KIND_HINT[k] }));

const Frame = () => (
  <>
    <F.Text label="檔名" placeholder="沒填就用動作的名稱" maxLength={40} {...F.on('title')} />
    <F.Pick
      label="比例"
      {...F.on('aspect')}
      options={ASPECTS.map((value) => ({ value, label: ASPECT_LABEL[value] }))}
    />
  </>
);

function Pictures() {
  const d = tool.use((v) => v);
  const v = useView((s) => s.data);
  const webp = useWebpSupport();
  const [set, setSet] = useState(settings('png', 1));
  const mistake = mistakeNow(d);
  /* 「看錯誤的角度」只有正在看錯誤時才有 */
  const order: AngleId[] = mistake ? [...ANGLES, 'guide'] : [...ANGLES];
  const angles = v.angles.filter((a) => order.includes(a));
  const picked = angles.length ? angles : (['now'] as AngleId[]);
  const steps = v.moments === 'now' ? 1 : v.moments === 'ends' ? 2 : v.count;
  const both = v.both && !!mistake;
  const count = picked.length * v.kinds.length * steps * (both ? 2 : 1);
  return (
    <>
      <Section title="存什麼" fixed>
        <Field label="哪幾種圖" hint="可以選好幾種。">
          <Chips
            aria-label="哪幾種圖"
            size="md"
            items={kindItems}
            values={v.kinds}
            onPick={(k) => patchView({ kinds: toggle(v.kinds, k as MapKind, KINDS) })}
          />
        </Field>
        <Field label="哪幾個角度" hint="可以選好幾個；除了現在的角度，其他都會自動取景。">
          <Chips
            aria-label="哪幾個角度"
            size="md"
            items={order.map((value) => ({ value, label: ANGLE_LABEL[value] }))}
            values={picked}
            onPick={(a) => patchView({ angles: toggle(picked, a as AngleId, order) })}
          />
        </Field>
        <Field label="哪些時刻">
          <Segmented
            fullWidth
            value={v.moments}
            onValueChange={(moments) => patchView({ moments })}
            options={[
              { value: 'now' as const, label: '現在這一刻' },
              { value: 'ends' as const, label: '起點與最遠點' },
              { value: 'even' as const, label: '平均分' },
            ]}
          />
        </Field>
        {v.moments === 'even' && (
          <Field label="分成幾格">
            <Slider
              min={2}
              max={24}
              unit="格"
              value={v.count}
              onChange={(n) => patchView({ count: n })}
            />
          </Field>
        )}
        {mistake && (
          <Field label="正確和錯誤都存" layout="inline">
            <Toggle checked={v.both} onCheckedChange={(x) => patchView({ both: x })} />
          </Field>
        )}
        {count > 1 && (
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
        {count > 1 && v.sheet && (
          <Field label="寫上名稱" layout="inline">
            <Toggle checked={v.names} onCheckedChange={(names) => patchView({ names })} />
          </Field>
        )}
      </Section>
      <Section title="畫面" persistKey="gym-motion:frame">
        <Frame />
        <F.Num
          label="長邊"
          hint="AI 常用 1024、1216、1344 或 1536。"
          min={256}
          max={4096}
          step={64}
          unit="px"
          {...F.on('long')}
        />
        <F.Switch label="有底色" hint="關掉就是透明的（PNG、WebP）。" {...F.on('backdrop')} />
        {v.kinds.includes('line') && (
          <F.Seg
            label="線稿的顏色"
            {...F.on('lineart')}
            options={[
              { value: 'black', label: '白底黑線' },
              { value: 'white', label: '黑底白線' },
            ]}
          />
        )}
        {v.kinds.includes('depth') && (
          <F.Slide
            label="深度圖最遠的地方多亮"
            hint="0 是黑的，和背景一樣。"
            min={0}
            max={80}
            unit="%"
            {...F.on('depthFar')}
          />
        )}
        {v.kinds.includes('bones') && (
          <F.Slide label="骨架的粗細" min={40} max={250} step={5} unit="%" {...F.on('boneWidth')} />
        )}
      </Section>
      <ExportPanel
        copyable={count === 1 || v.sheet}
        formats={[
          { id: 'png', label: 'PNG', description: '最清楚；給 AI 用的選這個。' },
          { id: 'jpeg', label: 'JPEG', description: '檔案小，不能透明。' },
          {
            id: 'webp',
            label: 'WebP',
            description: '檔案最小，可以透明。',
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
        extra={
          count > 1 ? (
            <p className={`m-0 text-sm ${count > MAX_CELLS ? 'text-warning' : 'text-muted'}`}>
              {count > MAX_CELLS
                ? `選了 ${count} 張，一次最多 ${MAX_CELLS} 張。`
                : v.sheet
                  ? `${count} 格排成一張。`
                  : `會存 ${count} 個檔。`}
            </p>
          ) : null
        }
        onExport={(s, ctx) =>
          saving(async () => {
            const stage = needStage();
            const now = viewNow();
            const doc = tool.now();
            return exportPictures(
              doc,
              {
                kinds: now.kinds,
                angles: picked,
                times: timesOf(doc, now.moments, now.count, momentNow()),
                look: stage.getLook(),
                both: now.both,
                sheet: now.sheet,
                names: now.names,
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
  const mistake = mistakeNow(d);
  const what: MovieKind = v.movie === 'pair' && !mistake ? 'motion' : v.movie;
  return (
    <>
      <Section title="錄什麼" fixed>
        <Field
          label="內容"
          hint={mistake ? undefined : '到「肌肉與錯誤」選一種錯誤，就能存正確與錯誤並排的動圖。'}
        >
          <Segmented<MovieKind>
            fullWidth
            value={what}
            onValueChange={(movie) => patchView({ movie })}
            options={[
              { value: 'motion', label: '整段動作' },
              { value: 'spin', label: '停住轉一圈' },
              ...(mistake ? [{ value: 'pair' as const, label: '正確與錯誤並排' }] : []),
            ]}
          />
        </Field>
        <Field label="哪一種圖">
          <Chips
            aria-label="哪一種圖"
            items={kindItems}
            value={v.kind}
            onPick={(k) => patchView({ kind: k as MapKind })}
          />
        </Field>
        {what === 'spin' ? (
          <Field label="轉一圈幾秒">
            <Slider
              min={1}
              max={12}
              step={0.5}
              unit="秒"
              value={v.seconds}
              onChange={(seconds) => patchView({ seconds })}
            />
          </Field>
        ) : (
          <F.Slide label="播放速度" min={20} max={200} step={10} unit="%" {...F.on('speed')} />
        )}
        <p className="m-0 text-sm text-muted">
          用預覽現在的角度，長度 {movieSeconds(d, { what, seconds: v.seconds }).toFixed(1)} 秒
          {what === 'motion' ? '，接起來會一直重複' : ''}。
        </p>
        <Frame />
        <F.Switch label="有底色" hint="關掉就是透明的（MP4 不能透明）。" {...F.on('backdrop')} />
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
        baseSize={movieSize(d, what)}
        fpsOptions={[10, 12, 15, 20, 30]}
        scaleOptions={[0.5, 0.75, 1, 1.5]}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) =>
          saving(async () => {
            const stage = needStage();
            const now = viewNow();
            const at = momentNow();
            playerBox.get()?.pause();
            return exportMoving(
              stage,
              tool.now(),
              { what, kind: now.kind, look: stage.getLook(), at, seconds: now.seconds },
              s,
              ctx,
            );
          })
        }
      />
    </>
  );
}

function Model() {
  const [set, setSet] = useState(settings('glb', 1));
  const d = tool.use((v) => v);
  return (
    <>
      <Section
        title="3D 檔"
        fixed
        description="現在的身體、器材、肌肉的顏色都在裡面；正在看錯誤的話，存的就是錯誤的做法。"
      >
        <F.Text label="檔名" placeholder="沒填就用動作的名稱" maxLength={40} {...F.on('title')} />
      </Section>
      <ExportPanel
        copyable={false}
        formats={[
          {
            id: 'glb',
            label: 'GLB（整段動作）',
            description: '有骨架、會動。給 Blender、Unity、Godot 這類讀得到動作的軟體。',
            sized: false,
          },
          {
            id: 'still',
            label: 'GLB（這一刻）',
            description: '停住的模型，沒有骨架。給 CLIP STUDIO PAINT 這類擺著看的軟體。',
            sized: false,
          },
          {
            id: 'bvh',
            label: 'BVH（只有動作）',
            description: '沒有身體，只有骨架怎麼動；套到自己的角色上用。',
            sized: false,
          },
        ]}
        settings={set}
        onSettingsChange={setSet}
        resetKey={d}
        headerShortcut
        onExport={(s) => saving(() => exportModel(needStage(), tool.now(), s.format, momentNow()))}
      />
    </>
  );
}

const TARGETS = [POSE_DOLL_ID, CHARA_PROMPT_ID, CLOTH_FOLDS_ID, AVATAR_STUDIO_ID] as const;
function Send() {
  const d = tool.use((v) => v);
  const v = useView((s) => s.data);
  const toast = useToast();
  const text = promptOf(d, v.kind, v.look ?? { yaw: 42, pitch: 10 }, v.english, v.who);
  const copy = async () => {
    const stage = needStage();
    const now = tool.now();
    const canvas = shoot(now, {
      kind: v.kind,
      look: stage.getLook(),
      ...frameSize(now),
      shot: shotAt(now, kitNow(now)!, momentNow()),
    });
    const r = await copyImage(canvasToBlob(canvas, 'image/png'));
    toast(
      r.ok
        ? { title: `已複製${KIND_LABEL[v.kind]}` }
        : { title: '沒辦法複製圖片，請到「圖片」存成 PNG。', tone: 'warning' },
    );
  };
  const { send: sendOver, busy: sending } = useSendOver(TOOL_ID);
  const bake = async () => {
    const now = tool.now();
    const kit = kitNow(now)!;
    const { trackFrom } = await import('./send');
    const track = trackFrom(now, kit);
    return {
      blob: new Blob([encodeTrack(track)], { type: 'application/json' }),
      name: track.name,
    };
  };
  const send = async (to: (typeof TARGETS)[number]) => {
    const stage = needStage();
    const now = tool.now();
    const { figureFrom } = await import('./send');
    const { figure, yaw, pitch } = figureFrom(
      shotAt(now, kitNow(now)!, momentNow()),
      stage.getLook(),
    );
    const r = await sendPose(to, TOOL_ID, {
      staged: { figures: [figure], things: [], yaw, pitch, crop: 'full' },
      who: '',
    });
    if (!r.sent) toast({ title: '沒辦法送過去，這個瀏覽器可能關掉了儲存空間。', tone: 'warning' });
    else if (!r.opened)
      toast({
        title: '新分頁被瀏覽器擋住了',
        description: `打開「${getTool(to)?.name ?? ''}」就會收到。`,
        tone: 'warning',
      });
  };
  return (
    <>
      <Section
        title="送到別的工具"
        fixed
        description="把現在這一刻的姿勢換成木頭人偶，可以再改手腳、幫它穿衣服。器材不會跟著送。"
      >
        <div className="flex flex-wrap gap-2">
          {TARGETS.map((id) => (
            <Button key={id} icon={<ExternalLink />} onClick={() => void send(id)}>
              {getTool(id)?.name}
            </Button>
          ))}
        </div>
      </Section>
      <Section
        title="整段動作送給捏好的角色"
        fixed
        description="立體捏角色裡的角色會照著做這個動作，可以存成動圖。器材不會跟著送。"
      >
        <Button
          icon={<ExternalLink />}
          loading={sending}
          className="self-start"
          onClick={() => sendOver(AVATAR_STUDIO_ID, bake)}
        >
          送到{getTool(AVATAR_STUDIO_ID)?.name}
        </Button>
      </Section>
      <Section title="給畫圖 AI" fixed description="先貼圖、再貼提示詞，姿勢和器材會準很多。">
        <Field label="給哪一種圖" hint={KIND_HINT[v.kind]}>
          <Chips
            aria-label="給哪一種圖"
            items={kindItems}
            value={v.kind}
            onPick={(k) => patchView({ kind: k as MapKind })}
          />
        </Field>
        <Button icon={<Copy />} variant="primary" onClick={copy}>
          複製這張圖
        </Button>
        <Field label="語言">
          <Segmented
            fullWidth
            value={v.english ? 'en' : 'zh'}
            onValueChange={(x) => patchView({ english: x === 'en' })}
            options={[
              { value: 'zh', label: '中文' },
              { value: 'en', label: '英文' },
            ]}
          />
        </Field>
        <Field label="畫誰" hint="選填。">
          <TextInput
            value={v.who}
            maxLength={200}
            placeholder="例：綁馬尾的女騎士"
            onChange={(e) => patchView({ who: e.target.value })}
          />
        </Field>
        <TextOutputPanel
          title="提示詞"
          text={text}
          copyLabel="複製提示詞"
          count={(t) => `${t.length} 字`}
        />
      </Section>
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
        onValueChange={(v) => patchView({ output: v })}
        options={[
          { value: 'image' as const, label: '圖片' },
          { value: 'movie' as const, label: '會動的圖' },
          { value: 'model' as const, label: '3D 檔' },
          { value: 'send' as const, label: '給 AI、別的工具' },
        ]}
      />
      {output === 'image' ? (
        <Pictures />
      ) : output === 'movie' ? (
        <Movies />
      ) : output === 'model' ? (
        <Model />
      ) : (
        <Send />
      )}
    </div>
  );
}
