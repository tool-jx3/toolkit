/** 匯出那一頁：圖片（幾種圖 × 角度 × 時刻）、會動的圖、3D 檔、提示詞。 */
import { Copy } from 'lucide-react';
import { useState } from 'react';
import type { MapKind } from '@/core/doll/stage';
import { copyImage } from '@/core/files';
import { canvasToBlob } from '@/core/image';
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
import { bestTurn, isReady, momentNow, shoot } from './actions';
import { ANGLE_IDS, type AngleId } from './angles';
import {
  exportModel,
  exportMoving,
  exportPictures,
  MAX_CELLS,
  movieSeconds,
  movieSize,
  timesOf,
} from './exporting';
import { ASPECTS, clipNow, frameSize, shotAt, tool } from './model';
import { promptOf } from './prompt';
import { getStage, patchView, playerBox, savingBox, useView, viewNow } from './session';
import type { HandStage } from './stage';
import { ANGLE_LABEL, ASPECT_LABEL, KIND_HINT, KIND_LABEL, KINDS, S } from './strings';

const F = createDocFields(tool);
const needStage = (): HandStage => {
  const s = getStage();
  if (!s) throw new Error(S.noWebgl);
  if (!isReady(tool.now())) throw new Error('手的模型還沒下載好，請等一下再試。');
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
  const steps = v.moments === 'now' ? 1 : v.moments === 'beats' ? clipNow(d).beats.length : v.count;
  const count = v.angles.length * v.kinds.length * steps;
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
            items={ANGLE_IDS.map((value) => ({ value, label: ANGLE_LABEL[value] }))}
            values={v.angles}
            onPick={(a) => patchView({ angles: toggle(v.angles, a as AngleId, ANGLE_IDS) })}
          />
        </Field>
        <Field label="哪些時刻">
          <Segmented
            fullWidth
            value={v.moments}
            onValueChange={(moments) => patchView({ moments })}
            options={[
              { value: 'now' as const, label: '現在這一刻' },
              { value: 'beats' as const, label: '分解動作' },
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
      <Section title="畫面" persistKey="hand-motion:frame">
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
              stage,
              doc,
              {
                kinds: now.kinds,
                angles: now.angles,
                times: timesOf(doc, now.moments, now.count, momentNow()),
                look: stage.getLook(),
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
  return (
    <>
      <Section title="錄什麼" fixed>
        <Field label="內容">
          <Segmented
            fullWidth
            value={v.movie}
            onValueChange={(movie) => patchView({ movie })}
            options={[
              { value: 'motion' as const, label: '整段動作' },
              { value: 'spin' as const, label: '停住轉一圈' },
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
        {v.movie === 'spin' ? (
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
          用預覽現在的角度，長度 {movieSeconds(d, { what: v.movie, seconds: v.seconds }).toFixed(1)}{' '}
          秒。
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
        baseSize={movieSize(d)}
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
              { what: now.movie, kind: now.kind, look: stage.getLook(), at, seconds: now.seconds },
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
      <Section title="3D 檔" fixed description="現在這一刻的手和道具存成一個檔，顏色也在裡面。">
        <F.Text label="檔名" placeholder="沒填就用動作的名稱" maxLength={40} {...F.on('title')} />
      </Section>
      <ExportPanel
        copyable={false}
        formats={[
          {
            id: 'glb',
            label: 'GLB',
            description:
              '給 Blender、CLIP STUDIO PAINT 這類能讀 3D 的軟體；沒有骨架，手指不能再彎。',
            sized: false,
          },
        ]}
        settings={set}
        onSettingsChange={setSet}
        resetKey={d}
        headerShortcut
        onExport={() => saving(() => exportModel(needStage(), tool.now(), momentNow()))}
      />
    </>
  );
}

function Prompt() {
  const d = tool.use((v) => v);
  const v = useView((s) => s.data);
  const toast = useToast();
  const text = isReady(d) ? promptOf(d, d.at, v.kind, v.look ?? bestTurn(d), v.english, v.who) : '';
  const copy = async () => {
    const stage = needStage();
    const now = tool.now();
    const canvas = shoot(now, {
      kind: v.kind,
      look: stage.getLook(),
      ...frameSize(now),
      shot: shotAt(now, momentNow()),
    });
    const r = await copyImage(canvasToBlob(canvas, 'image/png'));
    toast(
      r.ok
        ? { title: `已複製${KIND_LABEL[v.kind]}` }
        : { title: '沒辦法複製圖片，請到「圖片」存成 PNG。', tone: 'warning' },
    );
  };
  return (
    <Section
      title="給畫圖 AI"
      fixed
      description="AI 常常畫錯手指。先貼圖、再貼提示詞，手指的數量和彎法會準很多。"
    >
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
      <Field label="誰的手" hint="選填。">
        <TextInput
          value={v.who}
          maxLength={200}
          placeholder="例：戴著皮手套的獵人"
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
          { value: 'prompt' as const, label: '提示詞' },
        ]}
      />
      {output === 'image' ? (
        <Pictures />
      ) : output === 'movie' ? (
        <Movies />
      ) : output === 'model' ? (
        <Model />
      ) : (
        <Prompt />
      )}
    </div>
  );
}
