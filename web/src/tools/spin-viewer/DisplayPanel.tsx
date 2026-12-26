/** 「展示」分頁：現成搭配、罩子、底座與名牌、背板、佈景 */
import { useMemo } from 'react';
import { paintStage } from '@/core/spin/stage';
import { SCENE_OPTIONS, TIME_OPTIONS } from '@/core/vector/scenery';
import { Field, Notice, Section } from '@/ui';
import { ThumbButton } from '@/ui/ChibiFields';
import { DocImage } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { usesFrames } from './art';
import {
  BASES,
  BITS,
  CARDS,
  COVERS,
  type Display,
  LOOKS,
  layOut,
  RATIOS,
  ROOMS,
  SHOTS,
  TOPS,
  wear,
} from './display';
import { assets, type SpinDoc, tool } from './model';
import type { Canvas } from './pictures';
import { paintSkin } from './skin';
import { NAMES } from './strings';

const F = createDocFields(tool);
const on = <K extends keyof Display>(k: K) => ({
  get: (d: SpinDoc): Display[K] => d.display[k],
  set: (d: SpinDoc, v: Display[K]) => {
    d.display[k] = v;
  },
});
const options = <V extends string>(list: readonly V[], names: Record<V, string>) =>
  list.map((value) => ({ value, label: names[value] }));
const use = <K extends keyof Display>(k: K) => tool.use((d) => d.display[k]);

const [TW, TH] = [120, 150];
/** 一種搭配的縮圖：目前角色的正面，轉一點點看得到側面 */
function drawLook(ctx: CanvasRenderingContext2D, d: Display, front: Canvas | null): void {
  const [w, h] = front ? [front.width, front.height] : [40, 100];
  const at = layOut({ ...d, ratio: '4:5' }, w, h, TH, null);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, TW, TH);
  ctx.clip();
  paintStage(ctx, at.width, TH, at.stage, paintSkin(d, '', at, undefined, true), 24, (g) => {
    if (front) g.drawImage(front, at.box.x, at.box.y, at.box.w, at.box.h);
  });
  ctx.restore();
}
function Looks({ front }: { front: Canvas | null }) {
  const draws = useMemo(
    () =>
      LOOKS.map((l) => {
        const d = wear(tool.now().display, l.look);
        return (ctx: CanvasRenderingContext2D) => drawLook(ctx, d, front);
      }),
    [front],
  );
  const now = tool.use((d) =>
    LOOKS.findIndex((l) =>
      Object.entries(l.look).every(([k, v]) => d.display[k as keyof Display] === v),
    ),
  );
  return (
    <Section
      title="整套換"
      description="一次換掉罩子、底座和佈景，再慢慢改。"
      persistKey="spin-viewer:looks"
    >
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2 p-0">
        {LOOKS.map((l, i) => (
          <li key={l.id} className="min-w-0">
            <ThumbButton
              label={l.name}
              draw={draws[i]!}
              width={TW}
              height={TH}
              pressed={i === now}
              onClick={() =>
                tool.edit((d) => {
                  d.display = wear(d.display, l.look);
                })
              }
            />
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Cover() {
  const cover = use('cover');
  const rainbow = use('rainbow');
  const boxed = cover !== 'off' && cover !== 'none';
  return (
    <Section title="罩子" persistKey="spin-viewer:cover" summary={NAMES.cover[cover]}>
      <F.Seg
        label="種類"
        hint="「只有角色」是透明背景，適合疊在別的畫面上。"
        columns={3}
        {...on('cover')}
        options={options(COVERS, NAMES.cover)}
      />
      {boxed && (
        <>
          <F.Slide label="罩子多大" unit="%" min={90} max={160} {...on('room')} />
          <F.Switch label="極光彩虹" hint="轉的時候顏色會跟著變。" {...on('rainbow')} />
          {!rainbow && <F.Color label="壓克力的顏色" {...on('tint')} />}
          <F.Slide label="顏色多濃" unit="%" min={0} max={100} {...on('tone')} />
          <F.Slide label="反光" unit="%" min={0} max={100} {...on('shine')} />
        </>
      )}
      {cover === 'none' && <F.Slide label="轉台多大" unit="%" min={90} max={160} {...on('room')} />}
    </Section>
  );
}
function Base() {
  const base = use('base');
  const top = use('top');
  const plate = use('plate');
  const led = use('led');
  const colored = base !== 'gold' && base !== 'silver';
  return (
    <Section title="底座與名牌" persistKey="spin-viewer:base" summary={NAMES.base[base]}>
      <F.Pick label="材質" {...on('base')} options={options(BASES, NAMES.base)} />
      {base !== 'none' && (
        <>
          {colored && <F.Color label="底座的顏色" {...on('baseColor')} />}
          <F.Pick label="上面的圖案" {...on('top')} options={options(TOPS, NAMES.top)} />
          {top === 'emblem' && <Emblem />}
          <F.Color label="圖案與字的顏色" {...on('trim')} />
          <F.Switch label="名牌" {...on('plate')} />
          {plate && (
            <>
              <F.Text
                label="名字"
                placeholder="寫了名字才會有名牌"
                maxLength={40}
                {...F.on('title')}
              />
              <F.Text label="第二行" placeholder="職業、系統、日期" maxLength={40} {...on('sub')} />
            </>
          )}
          <F.Slide label="倒影" unit="%" min={0} max={100} {...on('mirror')} />
          <F.Switch label="底座發光" {...on('led')} />
          {led && <F.Color label="光的顏色" {...on('ledColor')} />}
        </>
      )}
    </Section>
  );
}
function Emblem() {
  const value = use('emblem');
  return (
    <Field label="圖案">
      <EmblemPicker
        value={value}
        onChange={(v) =>
          tool.edit((d) => {
            if (v) d.display.emblem = v;
          })
        }
      />
    </Field>
  );
}
function Picture({ k, label }: { k: 'cardImage' | 'sceneImage'; label: string }) {
  const value = use(k);
  return (
    <Field label={label} hint="會放大到填滿，超出的部分裁掉。">
      <DocImage
        assets={assets}
        value={value}
        library="photo"
        onChange={(v) =>
          tool.edit((d) => {
            d.display[k] = v;
          })
        }
      />
    </Field>
  );
}
function Card() {
  const card = use('card');
  const cover = use('cover');
  if (cover === 'none') return null;
  return (
    <Section
      title="盒子裡的背板"
      description="貼在角色後面的一張圖，轉到背後時會看穿過去。"
      persistKey="spin-viewer:card"
      defaultOpen={card !== 'none'}
      summary={NAMES.card[card]}
    >
      <F.Pick label="背板" {...on('card')} options={options(CARDS, NAMES.card)} />
      {card === 'view' && (
        <>
          <F.Pick label="風景" {...on('cardView')} options={SCENE_OPTIONS} />
          <F.Pick label="天色" {...on('cardTime')} options={TIME_OPTIONS} />
        </>
      )}
      {card === 'own' && <Picture k="cardImage" label="背板的圖" />}
      {card !== 'none' && card !== 'view' && card !== 'own' && (
        <F.Color label="背板的顏色" {...on('cardColor')} />
      )}
    </Section>
  );
}
function Room() {
  const scene = use('scene');
  const bits = use('bits');
  return (
    <Section title="佈景" persistKey="spin-viewer:scene" summary={NAMES.scene[scene]}>
      <F.Pick label="後面是" {...on('scene')} options={options(ROOMS, NAMES.scene)} />
      {scene === 'view' && (
        <>
          <F.Pick label="風景" {...on('sceneView')} options={SCENE_OPTIONS} />
          <F.Pick label="天色" {...on('sceneTime')} options={TIME_OPTIONS} />
        </>
      )}
      {scene === 'own' && <Picture k="sceneImage" label="佈景的圖" />}
      {(scene === 'view' || scene === 'own') && (
        <F.Slide
          label="糊一點"
          hint="後面糊了，角色比較明顯。"
          unit="%"
          min={0}
          max={100}
          {...on('blur')}
        />
      )}
      {scene === 'none' && (
        <>
          <F.Switch label="後面加底色" {...F.on('backOn')} />
          <BackColor />
        </>
      )}
      <F.Pick label="飄著的東西" {...on('bits')} options={options(BITS, NAMES.bits)} />
      {bits !== 'none' && <F.Color label="它的顏色" {...on('bitColor')} />}
    </Section>
  );
}
function BackColor() {
  return tool.use((d) => d.backOn) ? <F.Color label="底色" {...F.on('back')} /> : null;
}
export function DisplayTab({ front }: { front: Canvas | null }) {
  const off = use('cover') === 'off';
  const stuck = tool.use((d) => usesFrames(d) && d.frames.solidBack);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {stuck && (
        <Notice tone="warning">
          影片的背景沒有去掉，角色放不進盒子裡。請換成單一顏色的背景再放一次。
        </Notice>
      )}
      <Looks front={front} />
      <Cover />
      {!off && (
        <>
          <Base />
          <Card />
          <Room />
        </>
      )}
      <Section title="取景" persistKey="spin-viewer:shot">
        <F.Seg
          label="拍哪裡"
          hint="檢視器打開時、動圖和停住的圖都照這個。"
          {...F.on('shot')}
          options={options(SHOTS, NAMES.shot)}
        />
        {!off && (
          <>
            <F.Seg
              label="畫面的比例"
              columns={5}
              {...on('ratio')}
              options={options(RATIOS, NAMES.ratio)}
            />
            <F.Slide
              label="從多高往下看"
              hint="角色是平面的圖，太高會不自然。"
              unit="°"
              min={3}
              max={18}
              {...on('pitch')}
            />
          </>
        )}
      </Section>
    </div>
  );
}
