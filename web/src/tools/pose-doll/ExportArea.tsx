/** 匯出那一頁：存圖（幾種圖 × 幾個角度）、提示詞。 */
import { Copy, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { ANGLE_IDS, type AngleId } from '@/core/doll/angles';
import {
  AVATAR_STUDIO_ID,
  CHARA_PROMPT_ID,
  CLOTH_FOLDS_ID,
  POSE_DOLL_ID,
  sendPose,
} from '@/core/doll/share';
import { type DollStage, KINDS, type MapKind } from '@/core/doll/stage';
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
  TextArea,
  TextInput,
  Toggle,
  useToast,
  useWebpSupport,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { TextOutputPanel } from '@/ui/TextOutputPanel';
import { currentFigure } from './actions';
import { exportPictures } from './exporting';
import { filmMoves } from './film';
import { exportFilm, filmSize } from './filmExport';
import { ASPECTS, frameSize, tool } from './model';
import { PROMPTS, type PromptKind, promptOf } from './prompt';
import { getStage, patchView, useView, viewNow, whileRecording } from './session';
import {
  ANGLE_LABEL,
  ASPECT_LABEL,
  KIND_HINT,
  KIND_LABEL,
  PROMPT_HINT,
  PROMPT_LABEL,
  S,
} from './strings';

const F = createDocFields(tool);
const needStage = (): DollStage => {
  const s = getStage();
  if (!s) throw new Error(S.noWebgl);
  return s;
};
/** 正面、斜前、側面、俯視、仰視 */
const USUAL_ANGLES: readonly AngleId[] = ['front', 'quarter', 'side', 'high', 'low'];
/** 至少留一個 */
const toggle = <V,>(list: readonly V[], v: V, order: readonly V[]): V[] => {
  const next = list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
  return next.length ? order.filter((x) => next.includes(x)) : [v];
};

function Pictures() {
  const d = tool.use((v) => v);
  const v = useView((s) => s.data);
  const webp = useWebpSupport();
  const [set, setSet] = useState<ExportSettings>({
    format: 'png',
    fps: 1,
    plays: 0,
    scale: 1,
    quantize: false,
  });
  const json = set.format === 'json';
  const count = v.angles.length * (json ? 1 : v.kinds.length) * (v.mirror ? 2 : 1);
  const size = frameSize(d);
  return (
    <>
      <Section title="存什麼" fixed>
        {!json && (
          <Field label="哪幾種圖" hint="可以選好幾種。">
            <Chips
              aria-label="哪幾種圖"
              size="md"
              items={KINDS.map((value) => ({
                value,
                label: KIND_LABEL[value],
                title: KIND_HINT[value],
              }))}
              values={v.kinds}
              onPick={(k) => patchView({ kinds: toggle(v.kinds, k as MapKind, KINDS) })}
            />
          </Field>
        )}
        <Field label="哪幾個角度" hint="可以選好幾個；除了現在的角度，其他都會自動取景。">
          <Chips
            aria-label="哪幾個角度"
            size="md"
            items={ANGLE_IDS.map((value) => ({ value, label: ANGLE_LABEL[value] }))}
            values={v.angles}
            onPick={(a) => patchView({ angles: toggle(v.angles, a as AngleId, ANGLE_IDS) })}
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => patchView({ angles: [...USUAL_ANGLES] })}>
            選常用的五個角度
          </Button>
          <Button
            size="sm"
            disabled={v.angles.length === 1 && v.angles[0] === 'now'}
            onClick={() => patchView({ angles: ['now'] })}
          >
            只要現在的角度
          </Button>
        </div>
        <Field label="左右相反的也存一份" hint="人換邊擺，骨架的左右手也是對的。" layout="inline">
          <Toggle checked={v.mirror} onCheckedChange={(mirror) => patchView({ mirror })} />
        </Field>
        {v.angles.some((a) => a !== 'now' && a !== 'front' && a !== 'back' && a !== 'top') && (
          <Field label="從另一邊看" layout="inline">
            <Toggle checked={v.flip} onCheckedChange={(flip) => patchView({ flip })} />
          </Field>
        )}
        {!json && count > 1 && (
          <>
            <Field label="放法">
              <Segmented
                fullWidth
                value={v.sheet ? 'sheet' : 'files'}
                onValueChange={(x) => patchView({ sheet: x === 'sheet' })}
                options={[
                  { value: 'files', label: '一張一個檔' },
                  { value: 'sheet', label: '排成一張' },
                ]}
              />
            </Field>
            {v.sheet && (
              <Field label="寫上名稱" layout="inline">
                <Toggle checked={v.names} onCheckedChange={(names) => patchView({ names })} />
              </Field>
            )}
          </>
        )}
        <F.Text label="檔名" placeholder={S.file} maxLength={40} {...F.on('title')} />
      </Section>
      <Section title="畫面" persistKey="pose-doll:frame">
        <F.Pick
          label="比例"
          {...F.on('aspect')}
          options={ASPECTS.map((value) => ({ value, label: ASPECT_LABEL[value] }))}
        />
        <F.Num
          label="長邊"
          hint="AI 常用 1024、1216、1344 或 1536。"
          min={256}
          max={4096}
          step={64}
          unit="px"
          {...F.on('long')}
        />
        <F.Switch label="人偶有底色" hint="關掉就是透明的（PNG、WebP）。" {...F.on('backdrop')} />
        <F.Switch
          label="深度圖和線稿也畫出道具、家具"
          hint="只要身體的姿勢時關掉。"
          {...F.on('props')}
        />
        {v.kinds.includes('depth') && (
          <F.Slide label="深度圖最遠的地方多亮" min={0} max={80} unit="%" {...F.on('depthFar')} />
        )}
        {v.kinds.includes('depth') && <F.Switch label="深度圖有地板" {...F.on('depthFloor')} />}
        {v.kinds.includes('line') && (
          <F.Seg
            label="線稿的顏色"
            {...F.on('lineart')}
            options={[
              { value: 'white', label: '黑底白線' },
              { value: 'black', label: '白底黑線' },
            ]}
          />
        )}
        {(v.kinds.includes('bones') || json) && (
          <F.Switch label="骨架有手指" {...F.on('boneHands')} />
        )}
        {(v.kinds.includes('bones') || json) && (
          <F.Switch
            label="看不到的臉也畫"
            hint="照規矩，轉到背面時眼睛和鼻子不畫。"
            {...F.on('boneHidden')}
          />
        )}
        {v.kinds.includes('bones') && (
          <F.Slide label="骨架的粗細" min={40} max={250} unit="%" {...F.on('boneWidth')} />
        )}
      </Section>
      <ExportPanel
        copyable={false}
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
          {
            id: 'json',
            label: '骨架 JSON',
            description: 'OpenPose 的座標檔，給 ComfyUI 的骨架編輯器。',
            sized: false,
          },
        ]}
        settings={set}
        onSettingsChange={setSet}
        baseSize={size}
        scaleOptions={[0.5, 1, 1.5, 2]}
        resetKey={d}
        headerShortcut
        extra={
          count > 1 ? (
            <p className="m-0 text-sm text-muted">
              {v.sheet && !json ? `${count} 格排成一張。` : `會存 ${count} 個檔。`}
            </p>
          ) : null
        }
        onExport={(s, ctx) => {
          const stage = needStage();
          return exportPictures(stage, tool.now(), { ...viewNow(), look: stage.getLook() }, s, ctx);
        }}
      />
    </>
  );
}

function Films() {
  const d = tool.use((v) => v);
  const kind = useView((s) => s.data.kind);
  const webp = useWebpSupport();
  const [set, setSet] = useState<ExportSettings>({
    format: webp ? 'webp' : 'gif',
    fps: 20,
    plays: 0,
    scale: 1,
    quantize: false,
  });
  return (
    <>
      <Section title="錄什麼" fixed description="照「動畫」那一頁的設定，用預覽現在的角度錄一輪。">
        {!filmMoves(d.film) && (
          <p className="m-0 text-sm text-warning">
            現在不會動。先到「動畫」接上兩個以上的姿勢，或選一個現成的動作。
          </p>
        )}
        <Field label="哪一種圖" hint={KIND_HINT[kind]}>
          <Segmented<MapKind>
            fullWidth
            value={kind}
            onValueChange={(v) => patchView({ kind: v })}
            options={KINDS.map((value) => ({ value, label: KIND_LABEL[value] }))}
          />
        </Field>
        <F.Pick
          label="比例"
          {...F.on('aspect')}
          options={ASPECTS.map((value) => ({ value, label: ASPECT_LABEL[value] }))}
        />
        {kind === 'doll' && (
          <F.Switch
            label="人偶有底色"
            hint="關掉就是透明的（MP4 不能透明）。"
            {...F.on('backdrop')}
          />
        )}
        <F.Text label="檔名" placeholder={S.file} maxLength={40} {...F.on('title')} />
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
            id: 'mp4',
            label: 'MP4',
            description: '影片，不能透明；給影片 AI 當動作參考用這個。',
            animated: true,
          },
          {
            id: 'zip',
            label: '連番 PNG',
            description: '每一格一張 PNG，打包成 ZIP；給影片剪輯軟體、ComfyUI。',
            animated: true,
          },
        ]}
        settings={set}
        onSettingsChange={setSet}
        baseSize={filmSize(d)}
        fpsOptions={[10, 12, 15, 20, 24, 30]}
        scaleOptions={[0.5, 0.75, 1, 1.5, 2]}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) => {
          const stage = needStage();
          const look = stage.getLook();
          return whileRecording(() =>
            exportFilm(stage, tool.now(), { kind: viewNow().kind, look }, s, ctx),
          );
        }}
      />
    </>
  );
}

function Prompts() {
  const d = tool.use((v) => v);
  const v = useView((s) => s.data);
  const toast = useToast();
  const text = promptOf({ ...v, doc: d, look: v.look ?? { yaw: 25, pitch: 6 } });
  const copy = async () => {
    const stage = needStage();
    const r = await copyImage(
      canvasToBlob(
        stage.shoot({
          kind: v.kind,
          doc: tool.now(),
          figures: tool.now().figures,
          look: stage.getLook(),
          ...frameSize(tool.now()),
        }),
        'image/png',
      ),
    );
    toast(
      r.ok
        ? { title: `已複製${KIND_LABEL[v.kind]}` }
        : { title: '沒辦法複製圖片，請到「圖片」存成 PNG。', tone: 'warning' },
    );
  };
  const send = async (
    to: typeof CHARA_PROMPT_ID | typeof CLOTH_FOLDS_ID | typeof AVATAR_STUDIO_ID,
  ) => {
    const now = tool.now();
    const { yaw, pitch } = getStage()?.getLook() ?? { yaw: 25, pitch: 6 };
    const r = await sendPose(to, POSE_DOLL_ID, {
      staged: {
        figures: [currentFigure(now)],
        things: now.things,
        yaw,
        pitch,
        crop: viewNow().crop,
      },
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
      <Section title="圖" fixed description="複製預覽現在的樣子，直接貼進 AI 的對話。">
        <Field label="給哪一種圖" hint={KIND_HINT[v.kind]}>
          <Segmented<MapKind>
            fullWidth
            value={v.kind}
            onValueChange={(kind) => patchView({ kind })}
            options={KINDS.map((value) => ({ value, label: KIND_LABEL[value] }))}
          />
        </Field>
        <Button icon={<Copy />} variant="primary" onClick={copy}>
          複製這張圖
        </Button>
      </Section>
      <Section title="提示詞" fixed>
        <Field label="要做什麼" hint={PROMPT_HINT[v.prompt]}>
          <Segmented<PromptKind>
            fullWidth
            value={v.prompt}
            onValueChange={(prompt) => patchView({ prompt })}
            options={PROMPTS.map((value) => ({ value, label: PROMPT_LABEL[value] }))}
          />
        </Field>
        {v.prompt !== 'tags' && (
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
        )}
        <Field label="角色的樣子" hint="選填。標籤要寫英文。">
          <TextInput
            value={v.who}
            maxLength={200}
            placeholder="例：銀色短髮、穿黑色風衣的偵探"
            onChange={(e) => patchView({ who: e.target.value })}
          />
        </Field>
        <Field label="還有什麼要求" hint="選填。">
          <TextArea
            rows={2}
            value={v.keep}
            maxLength={300}
            placeholder="例：背景是下雨的巷子"
            onChange={(e) => patchView({ keep: e.target.value })}
          />
        </Field>
        <Field
          label="寫出姿勢的名稱"
          hint="照著挑的那個姿勢寫；自己改了很多時關掉，讓 AI 只看圖。"
          layout="inline"
        >
          <Toggle checked={v.pose} onCheckedChange={(pose) => patchView({ pose })} />
        </Field>
        <TextOutputPanel
          title="提示詞"
          text={text}
          copyLabel="複製提示詞"
          count={(t) => `${t.length} 字`}
        />
      </Section>
      <Section
        title="角色還沒想好"
        fixed
        description="到「角色提示詞」挑髮型、衣服、配件，這個姿勢會一起寫進提示詞。"
      >
        <Button
          icon={<ExternalLink />}
          onClick={() => send(CHARA_PROMPT_ID)}
          data-testid="pose-to-chara"
        >
          {d.figures.length > 1 ? '把選到的人送過去' : '把姿勢送過去'}
        </Button>
      </Section>
      <Section
        title="穿上衣服看皺褶"
        fixed
        description="到「布料皺褶參考」，讓這個姿勢穿上衣服，看布怎麼垂、怎麼皺。"
      >
        <Button
          icon={<ExternalLink />}
          onClick={() => send(CLOTH_FOLDS_ID)}
          data-testid="pose-to-cloth"
        >
          穿上衣服看皺褶
        </Button>
      </Section>
      <Section
        title="給立體角色"
        fixed
        description="到「立體捏角色」，讓你捏的角色擺出這個姿勢，再存成立繪、動圖或 3D 檔。"
      >
        <Button
          icon={<ExternalLink />}
          onClick={() => send(AVATAR_STUDIO_ID)}
          data-testid="pose-to-avatar"
        >
          給立體角色
        </Button>
      </Section>
      <Section title="怎麼用" persistKey="pose-doll:how">
        <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5 text-sm">
          <li>打開 ChatGPT、Gemini 這類可以貼圖的 AI。</li>
          <li>先貼角色的圖，再貼上面複製的圖。順序不要反，提示詞是照這個順序寫的。</li>
          <li>貼上提示詞送出。手或臉的方向不對時，換成「深度圖」再試一次。</li>
          <li>
            用 ComfyUI、Stable Diffusion 時，到「圖片」存 PNG：深度圖接 Depth，骨架接
            OpenPose，線稿接 Canny 或 Lineart。預處理器都選「無」，因為圖已經是處理好的。
          </li>
        </ol>
      </Section>
    </>
  );
}

export function ExportArea() {
  const output = useView((s) => s.data.output);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented<'image' | 'film' | 'prompt'>
        aria-label="要匯出什麼"
        fullWidth
        value={output}
        onValueChange={(v) => patchView({ output: v })}
        options={[
          { value: 'image', label: '圖片' },
          { value: 'film', label: '動畫' },
          { value: 'prompt', label: '提示詞' },
        ]}
      />
      {output === 'image' ? <Pictures /> : output === 'film' ? <Films /> : <Prompts />}
    </div>
  );
}
