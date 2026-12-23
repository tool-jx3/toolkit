/** 選到的元素的設定：依種類顯示用得到的欄位 */
import type { ReactNode } from 'react';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { Button, Field, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { LIVE_HUDS } from './draw/hud';
import { elsOf, findEl, patchEl } from './elements';
import {
  ALIGNS,
  ARRANGES,
  BLENDS,
  CAST_MAX,
  type El,
  ENTERS,
  el,
  FADES,
  FONT_ROLES,
  type Hud,
  type Kind,
  LAYERS,
  LOOKS,
  MASKS,
  MOVES,
  NAME_POS,
  noPic,
  POSES,
  type SetDoc,
  SRCS,
  type Src,
} from './model';
import { PicField } from './PicPicker';
import { SlotField, StyleField } from './StylePicker';
import {
  ALIGN_LABEL,
  ARRANGE_LABEL,
  BLEND_LABEL,
  ENTER_LABEL,
  FADE_LABEL,
  FONT_LABEL,
  KIND_LABEL,
  LAYER_LABEL,
  LOOK_LABEL,
  MASK_LABEL,
  MOVE_LABEL,
  NAME_LABEL,
  POSE_LABEL,
  SRC_LABEL,
  STYLE_LABEL,
  TOKENS,
} from './strings';
import { tool } from './themes';

const F = createDocFields(tool);
const FALLBACK = el({ kind: 'shape' });
/** 這個元素的一個欄位 */
const bind = <K extends keyof El>(id: string, key: K) => ({
  get: (d: SetDoc): El[K] => (findEl(d, id) ?? FALLBACK)[key],
  set: (d: SetDoc, v: El[K]): void => {
    const e = elsOf(d).find((x) => x.id === id);
    if (e) e[key] = v;
  },
});
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));

const COLORS: Partial<Record<Kind, readonly [string, string?, string?]>> = {
  photo: ['暗的地方', '亮的地方', '外框'],
  item: ['暗的地方', '亮的地方', '外框'],
  shape: ['顏色', '第二個顏色', '第三個顏色'],
  screen: ['框', '底', '重點'],
  panels: ['框', '底', '重點'],
  person: ['框', '底', '重點'],
  title: ['字', '第二個顏色', '重點'],
  prop: ['主要', '第二個顏色', '重點'],
  text: ['字', '底色或描邊'],
  hud: ['主要', '第二個顏色', '重點'],
  emblem: ['圖案', '線'],
  net: ['線', '', '圓點'],
  fall: ['顏色', '', '第二個顏色'],
  smoke: ['顏色'],
  wash: ['顏色'],
};
const PICTURE: readonly Kind[] = ['photo', 'item', 'screen'];
const PEOPLE: readonly Kind[] = ['panels', 'person'];

function Group({ title, k, children }: { title: string; k: string; children: ReactNode }) {
  return (
    <Section title={title} persistKey={`collage:el:${k}`} defaultOpen={k !== 'effect'}>
      {children}
    </Section>
  );
}

function Picture({ e }: { e: El }) {
  const pic = tool.use((d) =>
    e.src === 'own' || !(e.src in d.pics) ? null : d.pics[e.src as 'p1'],
  );
  const title = e.kind === 'title';
  if (title && e.style !== 'photo') return null;
  const on = <K extends keyof El>(key: K) => bind(e.id, key);
  return (
    <Group title="圖片" k="pic">
      <F.Pick label="用哪一張" {...on('src')} options={opts<Src>(SRCS, SRC_LABEL)} />
      {e.src === 'own' ? (
        <PicField
          label="圖片"
          prefer={e.kind === 'item' ? 'item' : 'photo'}
          value={e.pic}
          onChange={(v) => patchEl(e.id, { pic: v })}
        />
      ) : pic ? (
        <PicField
          label={SRC_LABEL[e.src]}
          prefer={e.src.startsWith('i') ? 'item' : 'photo'}
          value={pic}
          onChange={(v) =>
            tool.edit((d) => {
              d.pics[e.src as 'p1'] = v;
            })
          }
        />
      ) : null}
      {e.src === 'cast' ? (
        <>
          <Who e={e} />
          <F.Pick label="哪一張圖" {...on('pose')} options={opts(POSES, POSE_LABEL)} />
        </>
      ) : null}
      {e.kind === 'screen' || title ? (
        <F.Pick label="質感" {...on('look')} options={opts(LOOKS, LOOK_LABEL)} />
      ) : null}
      <F.Slide label="放大" min={50} max={500} unit="%" {...on('zoom')} />
      <F.Slide label="左右" min={0} max={100} unit="%" {...on('px')} />
      <F.Slide label="上下" min={0} max={100} unit="%" {...on('py')} />
      <F.Slide label="亮度" min={-100} max={100} {...on('light')} />
      <F.Slide label="對比" min={-100} max={100} {...on('contrast')} />
      <F.Slide
        label="模糊"
        hint="前景放大再模糊，就有鏡頭的景深。"
        min={0}
        max={100}
        unit="%"
        {...on('blur')}
      />
      <F.Slide label="顆粒" min={0} max={100} unit="%" {...on('grain')} />
    </Group>
  );
}
function Who({ e }: { e: El }) {
  const cast = tool.use((d) => d.cast);
  return (
    <F.Pick
      label="哪一位"
      get={(d) => String((findEl(d, e.id) ?? FALLBACK).who)}
      set={(d, v) => bind(e.id, 'who').set(d, Number(v))}
      options={[
        { value: '0', label: '現在這一位' },
        { value: '-1', label: '下一位' },
        ...Array.from({ length: CAST_MAX }, (_, i) => ({
          value: String(i + 1),
          label: `第 ${i + 1} 位${cast[i]?.name ? `：${cast[i].name}` : ''}`,
        })),
      ]}
    />
  );
}

export function Inspector({ id }: { id: string }) {
  const e = tool.use((d) => findEl(d, id));
  const board = tool.use((d) => d.board);
  if (!e) return null;
  const on = <K extends keyof El>(key: K) => bind(id, key);
  const { kind, style } = e;
  const letters = kind === 'title' || kind === 'text';
  const people = PEOPLE.includes(kind);
  const framed = kind === 'screen' || (people && style !== 'cut');
  const live =
    kind === 'fall' || kind === 'smoke' || (kind === 'hud' && LIVE_HUDS.includes(style as Hud));
  const colors = COLORS[kind] ?? ['顏色'];
  const slots = ['a', 'b', 'c'] as const;
  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="collage-inspector">
      <h2 className="m-0 text-sm font-semibold">
        {KIND_LABEL[kind]}
        <span className="font-normal text-muted">：{STYLE_LABEL[kind][style]}</span>
      </h2>
      <StyleField e={e} />
      {kind === 'emblem' ? (
        <Field label="圖案">
          <EmblemPicker
            value={
              (EMBLEM_IDS as readonly string[]).includes(e.pic.art)
                ? (e.pic.art as EmblemId)
                : EMBLEM_IDS[0]!
            }
            onChange={(v) => patchEl(id, { pic: noPic(v ?? '') })}
          />
        </Field>
      ) : null}
      {letters || kind === 'screen' || kind === 'hud' ? (
        <F.Text
          label={letters ? '文字' : '寫在上面的字'}
          rows={letters ? 3 : undefined}
          maxLength={1000}
          hint={letters ? `可以用代號：${TOKENS.join('')}；{名字2} 是第 2 位。` : undefined}
          {...on('text')}
        />
      ) : null}
      {letters ? (
        <>
          <F.Seg label="字型" {...on('font')} options={opts(FONT_ROLES, FONT_LABEL)} />
          {kind === 'text' ? (
            <F.Num label="字的大小" min={6} max={600} unit="px" {...on('size')} />
          ) : null}
          <F.Seg label="對齊" {...on('align')} options={opts(ALIGNS, ALIGN_LABEL)} />
          <F.Slide label="字距" min={-40} max={200} unit="%" {...on('track')} />
          <F.Switch label="直排" {...on('vertical')} />
          <F.Switch label="斜體" {...on('italic')} />
          {kind === 'title' ? (
            <>
              <F.Switch label="拉到剛好填滿" {...on('stretch')} />
              <F.Slide
                label="切掉一部分"
                hint="正的切掉下面，負的切掉上面。"
                min={-80}
                max={80}
                unit="%"
                {...on('crop')}
              />
            </>
          ) : null}
        </>
      ) : null}
      {people ? (
        <>
          {kind === 'panels' ? (
            <>
              <F.Slide label="幾個框" min={1} max={CAST_MAX} unit="個" {...on('count')} />
              <F.Pick label="排法" {...on('arrange')} options={opts(ARRANGES, ARRANGE_LABEL)} />
              <F.Slide label="間隔" min={-200} max={400} unit="px" {...on('gap')} />
              <F.Pick label="名字寫在哪裡" {...on('name')} options={opts(NAME_POS, NAME_LABEL)} />
              <F.Num label="名字的大小" min={6} max={200} unit="px" {...on('size')} />
            </>
          ) : (
            <Who e={e} />
          )}
          <F.Pick label="放哪一張圖" {...on('pose')} options={opts(POSES, POSE_LABEL)} />
          <F.Pick label="圖的質感" {...on('look')} options={opts(LOOKS, LOOK_LABEL)} />
        </>
      ) : null}
      {kind === 'photo' || kind === 'shape' || framed ? (
        <F.Pick label="外形" {...on('mask')} options={opts(MASKS, MASK_LABEL)} />
      ) : null}
      {slots.map((k, i) =>
        colors[i] ? (
          <SlotField
            key={k}
            label={colors[i] === '顏色' ? '顏色' : `顏色：${colors[i]}`}
            value={e[k]}
            onChange={(v) => patchEl(id, { [k]: v })}
          />
        ) : null,
      )}
      {kind === 'fall' || kind === 'smoke' || kind === 'wash' ? null : (
        <F.Slide label="線的粗細" min={0} max={60} step={0.5} unit="px" {...on('line')} />
      )}
      {PICTURE.includes(kind) ||
      kind === 'text' ||
      kind === 'emblem' ||
      kind === 'person' ? null : (
        <F.Slide
          label={kind === 'title' ? '效果的強弱' : '多少'}
          min={0}
          max={100}
          unit="%"
          {...on('amount')}
        />
      )}
      {kind === 'title' || kind === 'shape' ? (
        <F.Slide label="斑駁" min={0} max={100} unit="%" {...on('grain')} />
      ) : null}
      {kind === 'fall' ? <F.Slide label="風" min={0} max={100} unit="%" {...on('power')} /> : null}
      <div>
        <Button size="sm" onClick={() => patchEl(id, { seed: (e.seed % 9999) + 1 })}>
          換一種長相
        </Button>
      </div>
      {PICTURE.includes(kind) || kind === 'title' ? <Picture e={e} /> : null}
      <Group title="層次與效果" k="layer">
        <F.Seg label="哪一層" {...on('layer')} options={opts(LAYERS, LAYER_LABEL)} />
        <F.Slide label="不透明度" min={0} max={100} unit="%" {...on('opacity')} />
        <F.Pick label="疊法" {...on('blend')} options={opts(BLENDS, BLEND_LABEL)} />
        <F.Slide label="陰影" min={0} max={100} unit="%" {...on('shadow')} />
        <F.Pick label="邊緣淡出" {...on('fade')} options={opts(FADES, FADE_LABEL)} />
        {e.fade === 'none' ? null : (
          <F.Slide label="淡出多寬" min={0} max={100} unit="%" {...on('fadeSize')} />
        )}
      </Group>
      <Group title="動態" k="move">
        <F.Pick label="一直動" {...on('move')} options={opts(MOVES, MOVE_LABEL)} />
        {e.move !== 'none' || live ? (
          <F.Slide label="一輪動幾次" min={1} max={12} unit="次" {...on('times')} />
        ) : null}
        {e.move !== 'none' && kind !== 'fall' ? (
          <F.Slide label="幅度" min={0} max={100} unit="%" {...on('power')} />
        ) : null}
        {board === 'cutin' ? (
          <>
            <F.Pick label="登場" {...on('enter')} options={opts(ENTERS, ENTER_LABEL)} />
            {e.enter === 'none' ? null : (
              <F.Slide label="什麼時候登場" min={0} max={90} unit="%" {...on('delay')} />
            )}
          </>
        ) : null}
      </Group>
      <Group title="位置與大小" k="place">
        <div className="grid grid-cols-2 gap-3">
          <F.Num label="中心 X" min={-4000} max={6000} unit="px" {...on('x')} />
          <F.Num label="中心 Y" min={-4000} max={6000} unit="px" {...on('y')} />
          <F.Num label="寬" min={4} max={6000} unit="px" {...on('w')} />
          <F.Num label="高" min={4} max={6000} unit="px" {...on('h')} />
        </div>
        <F.Slide label="角度" min={-180} max={180} unit="°" {...on('turn')} />
        <F.Switch label="左右翻" {...on('flip')} />
      </Group>
    </div>
  );
}
