/** 匯出那一頁：圖片與動畫、道具卡、3D 檔、給玩家種的網頁。 */
import { useCallback, useMemo, useRef, useState } from 'react';
import type { Picture } from '@/core/vector';
import {
  Button,
  Dialog,
  ExportPanel,
  type ExportSettings,
  Field,
  Notice,
  Section,
  Segmented,
  Select,
  useWebpSupport,
} from '@/ui';
import { PictureExport } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { MountedPlay, PlayerHtmlButton } from '@/ui/PlayerHtml';
import type { GemEngine } from './engine';
import { baseName, exportModel, exportView, isMoving, viewSize } from './exporting';
import { ASPECTS, CARDS, type GardenDoc, kindsOf, MOVES, playKinds, tool } from './model';
import { OwnGems } from './OwnGems';
import { buildHtml, htmlFileName, mountHere, playConfig, playCss } from './playHtml';
import { getEngine, type OutputKind, patchView, useView } from './session';
import { SEEDS } from './species';
import { ASPECT_LABEL, CARD_LABEL, MOVE_LABEL, S, SEED_LABEL } from './strings';

const F = createDocFields(tool);
const start = (format: string): ExportSettings => ({
  format,
  fps: 20,
  plays: 0,
  scale: 1,
  quantize: false,
});
const needEngine = (): GemEngine => {
  const e = getEngine();
  if (!e) throw new Error(S.noWebgl);
  return e;
};
const NO_WEBP = '這個瀏覽器不支援輸出 WebP。';

function ViewOutput() {
  const d = tool.use((v) => v);
  const webp = useWebpSupport();
  const [set, setSet] = useState(start('png'));
  const moving = isMoving(set.format);
  const formats = useMemo(
    () => [
      { id: 'png', label: 'PNG', description: '最清楚；關掉底色就是透明的。' },
      { id: 'jpeg', label: 'JPEG', description: '檔案小，不能透明。' },
      {
        id: 'webp',
        label: '動態 WebP',
        description: '會動，檔案小、顏色完整；CCFOLIA 可以用。',
        animated: true,
        supportsLoop: true,
        disabled: !webp,
        disabledReason: webp ? undefined : NO_WEBP,
      },
      {
        id: 'gif',
        label: 'GIF',
        description: '會動，哪裡都能貼；最多 256 色。',
        animated: true,
        supportsLoop: true,
      },
      {
        id: 'apng',
        label: 'APNG',
        description: '會動，最清楚，檔案最大。',
        animated: true,
        supportsLoop: true,
      },
      { id: 'mp4', label: 'MP4', description: '影片，不能透明。', animated: true },
    ],
    [webp],
  );
  return (
    <>
      <Section title="畫面" persistKey="mineral-garden:frame">
        <F.Seg
          label="比例"
          {...F.on('aspect')}
          options={ASPECTS.map((value) => ({ value, label: ASPECT_LABEL[value] }))}
        />
        <F.Switch
          label="有底色"
          hint="顏色在「光線」那一頁改；關掉就是透明的。"
          {...F.on('backdrop')}
        />
        {moving && (
          <>
            <F.Seg
              label="怎麼動"
              {...F.on('move')}
              options={MOVES.map((value) => ({ value, label: MOVE_LABEL[value] }))}
            />
            <F.Slide label="一輪幾秒" min={2} max={12} step={0.5} unit="秒" {...F.on('seconds')} />
          </>
        )}
      </Section>
      <ExportPanel
        formats={formats}
        settings={set}
        onSettingsChange={setSet}
        baseSize={viewSize(d, set.format)}
        fpsOptions={[10, 12, 15, 20, 24, 30]}
        scaleOptions={moving ? [0.5, 0.75, 1, 1.5, 2] : [0.5, 1, 1.5, 2, 2.5]}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) => exportView(needEngine(), tool.now(), s, ctx)}
      />
    </>
  );
}

export function CardFields() {
  return (
    <>
      <F.Seg
        label="樣子"
        {...F.on('card')}
        options={CARDS.map((value) => ({ value, label: CARD_LABEL[value] }))}
      />
      <F.Color label="強調色" {...F.on('cardColor')} />
      <F.Text label="署名" hint="印在右下角，可以不寫。" maxLength={30} {...F.on('maker')} />
    </>
  );
}
function CardOutput({ picture }: { picture: Picture }) {
  const d = tool.use((v) => v);
  return (
    <>
      <Section
        title="道具卡"
        description="文字在「說明」那一頁改。"
        persistKey="mineral-garden:card"
      >
        <CardFields />
      </Section>
      <PictureExport current={{ name: `${baseName(d)}_道具卡`, picture }} />
    </>
  );
}
function ModelOutput() {
  const d = tool.use((v) => v);
  const [set, setSet] = useState(start('glb'));
  const loose = d.gem.look.arrange === 'float';
  return (
    <>
      <Section title="3D 檔" persistKey="mineral-garden:model">
        <F.Num label="高度" min={20} max={250} unit="mm" {...F.on('mm')} />
        {set.format === 'stl' && loose ? (
          <Notice tone="warning">「飄浮」的排法沒有連在一起，不能直接列印。</Notice>
        ) : null}
      </Section>
      <ExportPanel
        formats={[
          {
            id: 'glb',
            label: 'GLB',
            description: '晶體會透光，石頭有顏色；給 Blender 等 3D 軟體用。',
            sized: false,
          },
          {
            id: 'stl',
            label: 'STL',
            description: '給 3D 列印：晶體和石頭，沒有顏色。',
            sized: false,
          },
        ]}
        settings={set}
        onSettingsChange={setSet}
        resetKey={d}
        headerShortcut
        onExport={(s) => exportModel(tool.now(), s.format)}
      />
    </>
  );
}

function TryOut({ onClose }: { onClose: () => void }) {
  const d: GardenDoc = tool.use((v) => v);
  const config = useMemo(() => ({ ...playConfig(d), save: 'trpg-mineral-garden:try' }), [d]);
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title="試玩" size="lg">
      <MountedPlay
        id="garden-play"
        css={playCss}
        mount={mountHere}
        config={config}
        testId="garden-play"
      />
    </Dialog>
  );
}
function PlayOutput() {
  const d = tool.use((v) => v);
  const [trying, setTrying] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const kinds = playKinds(d);
  const build = useCallback(async () => buildHtml(tool.now()), []);
  const goals = kindsOf(d.own);
  const goal = goals.find((k) => k.id === d.play.goal);
  const missing = goal && !kinds.includes(goal) && !kinds.some((k) => k.id === goal.id);
  const costly = goal && grownNeed(goal.need) > d.play.days;
  const seedsLeft = d.play.seeds.filter(
    (s) => !kinds.some((k) => (!k.seed || k.seed === s) && grownNeed(k.need) === 0),
  );
  return (
    <>
      <Section
        title="玩家的網頁"
        description="一個 HTML 檔，玩家打開就能自己種。"
        persistKey="mineral-garden:play"
      >
        <F.Text
          label="標題"
          maxLength={30}
          get={(v) => v.play.title}
          set={(v, x) => {
            v.play.title = x;
          }}
        />
        <F.Text
          label="開頭的話"
          rows={3}
          maxLength={200}
          get={(v) => v.play.intro}
          set={(v, x) => {
            v.play.intro = x;
          }}
        />
        <F.Slide
          label="種幾天"
          min={3}
          max={7}
          unit="天"
          get={(v) => v.play.days}
          set={(v, x) => {
            v.play.days = x;
          }}
        />
        <F.Seg
          label="種得出什麼"
          get={(v) => v.play.pool}
          set={(v, x) => {
            v.play.pool = x;
          }}
          options={[
            { value: 'all', label: '圖鑑和我的' },
            { value: 'own', label: '只有我的' },
          ]}
        />
        <Field label="有哪些種子">
          <fieldset aria-label="有哪些種子" className="m-0 grid grid-cols-4 gap-1.5 border-0 p-0">
            {SEEDS.map((s) => {
              const on = d.play.seeds.includes(s);
              return (
                <Button
                  key={s}
                  size="sm"
                  pressed={on}
                  disabled={on && d.play.seeds.length === 1}
                  onClick={() =>
                    tool.edit((v) => {
                      v.play.seeds = SEEDS.filter((x) =>
                        x === s ? !on : v.play.seeds.includes(x),
                      );
                    })
                  }
                >
                  {SEED_LABEL[s]}
                </Button>
              );
            })}
          </fieldset>
        </Field>
        <F.Switch
          label="圖鑑裡給提示"
          hint="沒種出來的會寫要用什麼養分。"
          get={(v) => v.play.hints}
          set={(v, x) => {
            v.play.hints = x;
          }}
        />
      </Section>
      <Section
        title="目標"
        description="種出這一種，就會顯示你寫的話。"
        persistKey="mineral-garden:goal"
      >
        <Field label="要種出哪一種">
          <Select
            value={d.play.goal || 'none'}
            onValueChange={(x) =>
              tool.edit((v) => {
                v.play.goal = x === 'none' ? '' : x;
              })
            }
            options={[
              { value: 'none', label: '沒有目標' },
              ...goals.map((k) => ({
                value: k.id,
                label: k.own ? `${k.gem.name}（我的）` : k.gem.name,
              })),
            ]}
          />
        </Field>
        {d.play.goal ? (
          <F.Text
            label="顯示的話"
            rows={3}
            maxLength={200}
            get={(v) => v.play.goalText}
            set={(v, x) => {
              v.play.goalText = x;
            }}
          />
        ) : null}
        {missing ? (
          <Notice tone="warning">現在的種子種不出這個目標，請把它的種子打開。</Notice>
        ) : null}
        {costly ? <Notice tone="warning">這個目標要的養分比天數多，玩家種不出來。</Notice> : null}
      </Section>
      <Section title="我的礦石" persistKey="mineral-garden:own">
        <OwnGems />
      </Section>
      {d.play.pool === 'own' && seedsLeft.length ? (
        <Notice tone={kinds.length ? 'info' : 'warning'}>
          {kinds.length
            ? `養分不對時什麼都不會長出來的種子：${seedsLeft.map((s) => SEED_LABEL[s]).join('、')}。`
            : '還沒有「我的礦石」，玩家什麼都種不出來。'}
        </Notice>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <PlayerHtmlButton
          build={build}
          fileName={htmlFileName(d)}
          note="玩家用瀏覽器打開就能種，手機也可以；圖鑑存在他自己的瀏覽器裡。"
          testId="garden-html"
        />
        <Button ref={trigger} onClick={() => setTrying(true)}>
          試玩
        </Button>
      </div>
      {trying ? (
        <TryOut
          onClose={() => {
            setTrying(false);
            trigger.current?.focus();
          }}
        />
      ) : null}
    </>
  );
}
const grownNeed = (n: Record<string, number | undefined>) =>
  Object.values(n).reduce<number>((a, b) => a + (b ?? 0), 0);

const KINDS: readonly { value: OutputKind; label: string }[] = [
  { value: 'view', label: '圖片動畫' },
  { value: 'card', label: '道具卡' },
  { value: 'model', label: '3D 檔' },
  { value: 'play', label: '玩家種' },
];
export function ExportArea({ card }: { card: Picture }) {
  const kind = useView((s) => s.data.output);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented<OutputKind>
        aria-label="要匯出什麼"
        fullWidth
        value={kind}
        onValueChange={(output) => patchView({ output })}
        options={KINDS}
      />
      {kind === 'view' ? (
        <ViewOutput />
      ) : kind === 'card' ? (
        <CardOutput picture={card} />
      ) : kind === 'model' ? (
        <ModelOutput />
      ) : (
        <PlayOutput />
      )}
    </div>
  );
}
