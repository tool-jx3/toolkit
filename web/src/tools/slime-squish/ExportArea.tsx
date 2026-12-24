/** 匯出那一頁：圖片與動畫、整組動作、玩家的網頁。 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Checkbox,
  Dialog,
  ExportPanel,
  type ExportSettings,
  Field,
  Section,
  Segmented,
  Select,
  Toggle,
  useWebpSupport,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { MountedPlay, PlayerHtmlButton } from '@/ui/PlayerHtml';
import { useZipJob } from '@/ui/useZipJob';
import { exportSet, exportView, isMoving, type SetOptions, viewSize } from './exporting';
import { ASPECTS, ORDERS, tool } from './model';
import { TOOLS } from './play';
import { buildHtml, htmlFileName, mountHere, pictureUrl, playConfig, playCss } from './playHtml';
import { getRig, lease, type OutputKind, patchView, type Rig, useView, viewNow } from './session';
import { ASPECT_LABEL, MOVE_LABEL, S, TOOL_LABEL } from './strings';

const F = createDocFields(tool);
const need = (): Rig => {
  const r = getRig();
  if (!r) throw new Error(S.noWebgl);
  return r;
};
const NO_WEBP = '這個瀏覽器不支援輸出 WebP。';

function ViewOutput() {
  const d = tool.use((v) => v);
  const webp = useWebpSupport();
  const [set, setSet] = useState<ExportSettings>({
    format: 'png',
    fps: 20,
    plays: 0,
    scale: 1,
    quantize: false,
  });
  const moving = isMoving(set.format);
  const formats = useMemo(
    () => [
      { id: 'png', label: 'PNG', description: '現在的樣子，按住戳著也可以存。' },
      { id: 'jpeg', label: 'JPEG', description: '檔案小，沒有透明。' },
      {
        id: 'webp',
        label: '動態 WebP',
        description: '會動、半透明也留著，檔案小；CCFOLIA 可以用。',
        animated: true,
        supportsLoop: true,
        disabled: !webp,
        disabledReason: webp ? undefined : NO_WEBP,
      },
      {
        id: 'apng',
        label: 'APNG',
        description: '會動、半透明也留著，最清楚，檔案最大。',
        animated: true,
        supportsLoop: true,
      },
      {
        id: 'gif',
        label: 'GIF',
        description: '會動，哪裡都能貼；沒有半透明，透光的身體請配背景色。',
        animated: true,
        supportsLoop: true,
      },
      { id: 'mp4', label: 'MP4', description: '影片，沒有透明。', animated: true },
    ],
    [webp],
  );
  return (
    <>
      <Section title="畫面" description="角度和預覽一樣。" persistKey="slime-squish:frame">
        <F.Seg
          label="比例"
          {...F.on('aspect')}
          options={ASPECTS.map((value) => ({ value, label: ASPECT_LABEL[value] }))}
        />
        {moving && (
          <>
            <F.Seg
              label="動什麼"
              hint={d.take ? undefined : '按預覽下面的「錄影」自己玩一段，就可以存你錄的。'}
              {...F.on('from')}
              options={[
                { value: 'move', label: `動作：${MOVE_LABEL[d.move]}` },
                {
                  value: 'take',
                  label: d.take ? `錄影 ${(d.take.ticks / 60).toFixed(1)} 秒` : '錄影',
                  disabled: !d.take,
                },
              ]}
            />
            {(d.from === 'move' || !d.take) && (
              <F.Slide label="循環幾次" min={1} max={6} step={1} unit="次" {...F.on('laps')} />
            )}
            <F.Switch
              label="自動留邊"
              hint="整段都放得進畫面，跳起來也不會被切掉。"
              {...F.on('fit')}
            />
          </>
        )}
      </Section>
      <ExportPanel
        formats={formats}
        settings={set}
        onSettingsChange={setSet}
        baseSize={viewSize(d, set.format)}
        fpsOptions={[10, 12, 15, 20, 24, 30]}
        scaleOptions={moving ? [0.5, 0.75, 1, 1.5, 2] : [0.5, 1, 1.5, 2]}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) => exportView(need(), tool.now(), s, ctx)}
      />
    </>
  );
}

const SIDES = [240, 320, 400, 480] as const;
function SetOutput() {
  const zip = useZipJob();
  const webp = useWebpSupport();
  const [o, setO] = useState<SetOptions>({ format: 'webp', side: 320, fps: 15, moods: true });
  const format = !webp && o.format === 'webp' ? 'apng' : o.format;
  return (
    <Section
      title="整組動作"
      description="待機、攻擊、被打、倒下各一個檔，鏡頭都一樣，換圖時身體不會跳。"
      fixed
    >
      <Field label="格式">
        <Segmented<SetOptions['format']>
          value={format}
          onValueChange={(v) => setO({ ...o, format: v })}
          options={[
            { value: 'webp', label: '動態 WebP', disabled: !webp },
            { value: 'apng', label: 'APNG' },
            { value: 'gif', label: 'GIF' },
          ]}
        />
      </Field>
      <Field label="大小" hint="CCFOLIA 一張最多 1 MB，太大就選小一點。">
        <Select
          value={String(o.side)}
          onValueChange={(v) => setO({ ...o, side: Number(v) })}
          options={SIDES.map((v) => ({ value: String(v), label: `長邊 ${v} px` }))}
        />
      </Field>
      <Checkbox
        checked={o.moods}
        onCheckedChange={(v) => setO({ ...o, moods: v })}
        label="再附六張表情差分（PNG）"
      />
      {zip.notice}
      <Button
        variant="primary"
        disabled={zip.busy}
        loading={zip.busy}
        onClick={() =>
          void zip.run('set', (p) => exportSet(need(), tool.now(), { ...o, format }, p))
        }
        data-testid="slime-set"
      >
        下載 ZIP
      </Button>
    </Section>
  );
}

function TryOut({ onClose }: { onClose: () => void }) {
  const d = tool.use((v) => v);
  const [picture, setPicture] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void pictureUrl(tool.now()).then((u) => live && setPicture(u));
    lease.busy = true;
    return () => {
      live = false;
      lease.busy = false;
    };
  }, []);
  const config = useMemo(
    () => (picture === null ? null : playConfig(d, viewNow().cam, picture)),
    [d, picture],
  );
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title="試玩" size="lg">
      {config && (
        <div className="bg-white [--sq-high:min(66vh,620px)]">
          <MountedPlay
            id="slime-play"
            css={playCss}
            mount={mountHere}
            config={config}
            testId="slime-play"
          />
        </div>
      )}
    </Dialog>
  );
}
function PlayOutput() {
  const d = tool.use((v) => v);
  const [trying, setTrying] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const build = useCallback(() => buildHtml(tool.now(), viewNow().cam), []);
  const buildObs = useCallback(() => buildHtml(tool.now(), viewNow().cam, true), []);
  return (
    <>
      <Section
        title="玩家的網頁"
        description="一個 HTML 檔，打開就能自己戳。"
        persistKey="slime-squish:play"
      >
        <F.Text
          label="戳了會說的話"
          hint="一行一句；空著就不說話。"
          rows={4}
          maxLength={2000}
          get={(v) => v.play.lines}
          set={(v, x) => {
            v.play.lines = x;
          }}
          testId="slime-lines"
        />
        <F.Seg
          label="說話的順序"
          get={(v) => v.play.order}
          set={(v, x) => {
            v.play.order = x;
          }}
          options={ORDERS.map((value) => ({
            value,
            label: value === 'order' ? '照順序' : '隨機',
          }))}
        />
        <F.Num
          label="戳滿幾下"
          hint="滿了就跳出下面那段文字；0 是不用。"
          min={0}
          max={999}
          unit="下"
          get={(v) => v.play.goal}
          set={(v, x) => {
            v.play.goal = x;
          }}
        />
        {d.play.goal > 0 && (
          <F.Text
            label="戳滿之後"
            rows={2}
            maxLength={300}
            get={(v) => v.play.goalText}
            set={(v, x) => {
              v.play.goalText = x;
            }}
          />
        )}
        <Field label="可以用的手勢">
          <fieldset className="m-0 flex min-w-0 flex-wrap gap-x-4 gap-y-1 border-0 p-0">
            {TOOLS.map((t) => (
              <Checkbox
                key={t}
                checked={d.play.tools.includes(t)}
                disabled={d.play.tools.length === 1 && d.play.tools[0] === t}
                onCheckedChange={(on) =>
                  tool.edit((v) => {
                    v.play.tools = TOOLS.filter((x) => (x === t ? on : v.play.tools.includes(x)));
                  })
                }
                label={TOOL_LABEL[t]}
              />
            ))}
          </fieldset>
        </Field>
        <F.Switch
          label="動作的按鈕"
          get={(v) => v.play.moves}
          set={(v, x) => {
            v.play.moves = x;
          }}
        />
        <F.Switch
          label="聲音"
          hint="戳下去會「啵」一聲，玩家可以關掉。"
          get={(v) => v.play.sound}
          set={(v, x) => {
            v.play.sound = x;
          }}
        />
        <F.Color
          label="按鈕的顏色"
          get={(v) => v.play.accent}
          set={(v, x) => {
            v.play.accent = x;
          }}
        />
      </Section>
      <div className="flex flex-wrap gap-2">
        <Button ref={trigger} onClick={() => setTrying(true)}>
          試玩
        </Button>
        <PlayerHtmlButton
          build={build}
          fileName={htmlFileName(d)}
          note="把檔案傳給玩家，用瀏覽器打開。"
          testId="slime-html"
        />
        <PlayerHtmlButton
          build={buildObs}
          fileName={htmlFileName(d, true)}
          note="放進 OBS 的瀏覽器來源：背景透明，照選的動作一直動。"
          testId="slime-obs"
          label="OBS 用的 HTML"
        />
      </div>
      {trying && (
        <TryOut
          onClose={() => {
            setTrying(false);
            trigger.current?.focus();
          }}
        />
      )}
    </>
  );
}

const KINDS: readonly { value: OutputKind; label: string }[] = [
  { value: 'view', label: '圖片、動畫' },
  { value: 'set', label: '整組動作' },
  { value: 'play', label: '玩家的網頁' },
];
export function ExportArea() {
  const kind = useView((s) => s.data.output);
  const clear = tool.use((d) => d.look.backdrop === 'none');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented<OutputKind>
        aria-label="要匯出什麼"
        columns={3}
        value={kind}
        onValueChange={(output) => patchView({ output })}
        options={KINDS}
      />
      <Field label="背景透明" hint="關掉就用「畫面」裡的背景。" layout="inline">
        <Toggle
          checked={clear}
          onCheckedChange={(on) =>
            tool.edit((d) => {
              d.look.backdrop = on ? 'none' : 'fade';
            })
          }
        />
      </Field>
      {kind === 'view' ? <ViewOutput /> : kind === 'set' ? <SetOutput /> : <PlayOutput />}
    </div>
  );
}
