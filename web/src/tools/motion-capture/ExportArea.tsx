/** 匯出那一頁：動圖與影片、動作檔、停住的一格 */
import { Download, ExternalLink } from 'lucide-react';
import { useMemo, useState } from 'react';
import { BODIES } from '@/core/doll/bodies';
import { AVATAR_STUDIO_ID, CHARA_PROMPT_ID, POSE_DOLL_ID, sendPose } from '@/core/doll/share';
import { bakeTrack, encodeTrack } from '@/core/doll/track';
import { momentOf as actingOf } from '@/core/doll/tween';
import { downloadBlob } from '@/core/files';
import { getTool } from '@/registry';
import {
  Button,
  ExportPanel,
  type ExportSettings,
  Field,
  Section,
  Segmented,
  useToast,
  useWebpSupport,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { useSendOver } from '@/ui/useSendOver';
import { exportScreen, type MotionFile, motionFile, nameOf } from './exporting';
import { ASPECTS, figureAt, sizeOf, TOOL_ID, tool } from './model';
import type { Clip } from './motion';
import { live, patchView, useView, viewNow } from './session';
import { ASPECT_LABEL } from './strings';
import { momentOf, playLength } from './useMotion';

const F = createDocFields(tool);

function Pictures({ clip, time }: { clip: Clip; time: () => number }) {
  const d = tool.use((v) => v);
  const kind = useView((s) => s.data.kind);
  const webp = useWebpSupport();
  const size = sizeOf(d);
  const length = playLength(clip, d);
  const [set, setSet] = useState<ExportSettings>(() => ({
    format: webp ? 'webp' : 'apng',
    fps: 15,
    plays: 0,
    scale: 1,
    quantize: false,
  }));
  const formats = useMemo(
    () => [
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
      {
        id: 'zip',
        label: '連番 PNG',
        description: '每一格一張，給影片軟體用。',
        animated: true,
      },
      { id: 'png', label: 'PNG', description: '現在停住的這一格。' },
    ],
    [webp],
  );
  return (
    <>
      <Section title="畫面" fixed>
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
        {d.actor === 'vrm' || kind === 'doll' ? (
          <>
            <F.Switch label="有底色" hint="關掉就是透明的。" {...F.on('backdrop')} />
            {d.backdrop || set.format === 'mp4' ? (
              <F.Color label="底色" {...F.on('background')} />
            ) : null}
          </>
        ) : null}
        <F.Text
          label="檔名"
          placeholder={nameOf({ ...d, title: '' })}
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
                frames: Math.max(2, Math.round(length * set.fps)),
                duration: length,
              }
        }
        pixelBudget={{ max: 2.5e9 }}
        resetKey={clip}
        headerShortcut
        onExport={(s, ctx) => exportScreen(tool.now(), clip, time(), s, ctx)}
      />
    </>
  );
}

function Files({ clip, time }: { clip: Clip; time: () => number }) {
  const toast = useToast();
  const vrm = tool.use((d) => d.actor === 'vrm');
  const [format, setFormat] = useState<MotionFile>('bvh');
  const save = () => {
    const f = motionFile(tool.now(), clip, format, 30);
    downloadBlob(f.blob, f.fileName);
    toast({ title: `已下載 ${f.fileName}`, tone: 'success' });
  };
  const { send: sendOver, busy: sending } = useSendOver(TOOL_ID);
  const send = async (to: typeof POSE_DOLL_ID | typeof CHARA_PROMPT_ID) => {
    const d = tool.now();
    const l = live().actor?.getLook() ?? { yaw: 25, pitch: 6 };
    const f = figureAt(d, momentOf(clip, d, time()));
    const r = await sendPose(to, TOOL_ID, {
      staged: {
        figures: [{ ...f, x: 0, z: 0, lift: Math.max(0, f.lift) }],
        things: [],
        yaw: l.yaw,
        pitch: l.pitch,
        crop: viewNow().crop,
      },
      who: '',
    });
    if (!r.sent) toast({ title: '沒辦法送過去，這個瀏覽器可能關掉了儲存空間。', tone: 'warning' });
    else if (!r.opened)
      toast({
        title: '新分頁被瀏覽器擋住了',
        description: '打開那個工具就會收到。',
        tone: 'warning',
      });
  };
  return (
    <>
      <Section
        title="動作檔"
        fixed
        description="不是圖，是骨架怎麼動：到 3D 軟體裡套在別的角色上。"
      >
        <Field
          label="格式"
          hint={
            format === 'bvh'
              ? 'Blender、MotionBuilder 讀得到；Unity 要先在 Blender 轉成 FBX。站姿是手平舉的 T 字，單位公分。沒有表情。'
              : 'VRM 角色專用的動作檔，表情也在裡面。給支援 VRMA 的看圖程式或直播軟體用。'
          }
        >
          <Segmented<MotionFile>
            fullWidth
            value={format}
            onValueChange={setFormat}
            options={[
              { value: 'bvh', label: 'BVH' },
              { value: 'vrma', label: 'VRMA' },
            ]}
          />
        </Field>
        <p className="m-0 text-sm text-muted">
          {vrm ? '骨架照現在這個 VRM 角色的身材。' : '骨架用標準身材。'}每秒 30 格。
        </p>
        <Button variant="primary" icon={<Download />} className="self-start" onClick={save}>
          下載動作檔
        </Button>
      </Section>
      <Section
        title="整段動作送給捏好的角色"
        fixed
        description="立體捏角色裡的角色會照著動，可以存成動圖。"
      >
        <Button
          icon={<ExternalLink />}
          loading={sending}
          className="self-start"
          onClick={() =>
            sendOver(AVATAR_STUDIO_ID, () => {
              const d = tool.now();
              const track = bakeTrack(nameOf(d), playLength(clip, d), (t) =>
                actingOf(figureAt({ ...d, body: BODIES[0]!.body }, momentOf(clip, d, t))),
              );
              return {
                blob: new Blob([encodeTrack(track)], { type: 'application/json' }),
                name: track.name,
              };
            })
          }
        >
          送到{getTool(AVATAR_STUDIO_ID)?.name}
        </Button>
      </Section>
      <Section
        title="停住的這一格"
        fixed
        description="把現在的姿勢送到別的工具接著用，會開新分頁。"
      >
        <div className="flex flex-wrap gap-2">
          <Button icon={<ExternalLink />} onClick={() => void send(POSE_DOLL_ID)}>
            送到人物姿勢參考
          </Button>
          <Button icon={<ExternalLink />} onClick={() => void send(CHARA_PROMPT_ID)}>
            送到角色提示詞
          </Button>
        </div>
      </Section>
    </>
  );
}

export function ExportArea(props: { clip: Clip; time: () => number }) {
  const output = useView((s) => s.data.output);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented<'movie' | 'file'>
        aria-label="要匯出什麼"
        fullWidth
        value={output}
        onValueChange={(v) => patchView({ output: v })}
        options={[
          { value: 'movie', label: '動圖與影片' },
          { value: 'file', label: '動作檔與姿勢' },
        ]}
      />
      {output === 'movie' ? <Pictures {...props} /> : <Files {...props} />}
    </div>
  );
}
