/** 會轉身的像素小人：用方塊堆的角色，可以從任何方向看，會走會跳。規格：docs/refactor/specs/voxel-walker.md */
import { Dices } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Field, Section, Select, Tabs, TemplateGallery, type TemplateItem } from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';

import { LoopThumb, ThumbChoice } from '@/ui/ThumbChoice';
import { randomLook } from './dress';
import { ExportArea } from './ExportArea';
import {
  BACKS,
  BOTTOMS,
  BUILDS,
  COLOR_KEYS,
  EARS,
  FACES,
  HAIRS,
  HATS,
  HOLDS,
  type Look,
  TOPS,
} from './look';
import { type Char, FORMS, MAX_CHARS, normalizeDoc, TURNS, tool, type WalkerDoc } from './model';
import { Preview } from './Preview';
import { ACTIONS, type Action } from './rig';
import { drawChar, drawScene } from './Shots';
import { CHARS, type CharSample, PARTIES, type Party, partyDoc } from './samples';
import { lengthOf } from './scene';
import { patchView, type TabId, useView } from './session';
import {
  ACTION_LABEL,
  BACK_LABEL,
  BOTTOM_LABEL,
  BUILD_LABEL,
  COLOR_LABEL,
  EARS_LABEL,
  FACE_LABEL,
  FORM_LABEL,
  HAIR_LABEL,
  HAT_LABEL,
  HOLD_LABEL,
  S,
  TOP_LABEL,
  TURN_LABEL,
} from './strings';

const F = createDocFields(tool);
const newId = () => `c${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));

/** 選到的那個人，和改他的方法 */
function usePicked() {
  const chars = tool.use((d) => d.chars);
  const picked = useView((s) => s.data.picked);
  const i = pickedIndex(chars, picked);
  const char = chars[i];
  const change = useCallback(
    (fn: (c: Char) => void) =>
      tool.edit((d) => {
        const c = d.chars[i];
        if (c) fn(c);
      }),
    [i],
  );
  return { chars, char, i, change };
}

/* ---------- 角色 ---------- */

const thumb =
  (draw: (ctx: CanvasRenderingContext2D, t: number) => void, period: number) =>
  ({ playing }: { playing: boolean }) => (
    <LoopThumb
      width={256}
      height={144}
      draw={draw}
      playing={playing}
      stillTime={0.05}
      period={period}
    />
  );
const CHAR_TEMPLATES: TemplateItem<CharSample>[] = CHARS.map((s) => ({
  id: s.id,
  name: s.name,
  tags: [s.tag],
  thumbnail: thumb((ctx, t) => drawChar(ctx, s.look, s.action, t), 1.2),
  data: s,
}));
const blank = normalizeDoc({ grain: 3, shadow: 0, inner: false });
const PARTY_TEMPLATES: TemplateItem<Party>[] = PARTIES.map((p) => {
  const d = { ...partyDoc(p, blank), grain: 3 };
  return {
    id: p.id,
    name: p.name,
    description: p.members.map((id) => CHARS.find((c) => c.id === id)?.name).join('、'),
    thumbnail: thumb((ctx, t) => drawScene(ctx, d, t), lengthOf(d)),
    data: p,
  };
});
const SAMPLE_LOOKS = new Set(CHARS.map((c) => JSON.stringify(c.look)));
/** 自己改過的角色（現成的角色不算，連著看幾個不用一直確認） */
const isOwn = (c: Char) => !SAMPLE_LOOKS.has(JSON.stringify(c.look));

function CharsTab() {
  const { chars, char, change } = usePicked();
  const own = isOwn(char);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`角色（${chars.length}）`} fixed>
        <PickList<Char>
          aria-label="角色"
          items={chars}
          selectedId={char.id}
          onSelect={(id) => patchView({ picked: id })}
          onItems={(fn) => tool.edit((d) => fn(d.chars))}
          create={() => {
            const s = CHARS[Math.floor(Math.random() * CHARS.length)];
            return {
              id: newId(),
              name: s.name,
              look: structuredClone(s.look),
              action: char.action,
            };
          }}
          name={(c) => c.name || '（沒有名字）'}
          meta={(c) => ACTION_LABEL[c.action]}
          max={MAX_CHARS}
          min={1}
          addLabel="加一個人"
          removeLabel="拿掉選取的"
        />
        <F.Text
          label="名字"
          hint="檔名會用到，不會畫在圖上。"
          maxLength={20}
          get={(d) => d.chars.find((c) => c.id === char.id)?.name ?? ''}
          set={(d, v) => {
            const c = d.chars.find((x) => x.id === char.id);
            if (c) c.name = v;
          }}
        />
      </Section>
      <Section
        title="換成現成的角色"
        description="換掉上面選取的那個人。"
        persistKey="voxel-walker:samples"
      >
        <Button
          icon={<Dices />}
          onClick={() =>
            change((c) => {
              c.look = randomLook();
            })
          }
        >
          隨機一個
        </Button>
        <TemplateGallery
          aria-label="現成的角色"
          size="sm"
          templates={CHAR_TEMPLATES}
          confirm={own ? '會換掉選取的角色現在的樣子（可以復原）。' : false}
          onApply={(t) =>
            change((c) => {
              c.look = structuredClone(t.data.look);
              c.name = t.data.name;
              c.action = t.data.action;
            })
          }
        />
      </Section>
      <Section title="整隊換掉" persistKey="voxel-walker:parties">
        <TemplateGallery
          aria-label="隊伍"
          size="sm"
          templates={PARTY_TEMPLATES}
          confirm={chars.some(isOwn) ? '會換掉現在所有的角色（可以復原）。' : false}
          onApply={(t) => {
            tool.replace(normalizeDoc(partyDoc(t.data, tool.now())));
            patchView({ picked: null });
          }}
        />
      </Section>
    </div>
  );
}

/* ---------- 零件 ---------- */

const PARTS = {
  hair: { label: '頭髮', list: HAIRS, names: HAIR_LABEL, zoom: 'head' },
  hat: { label: '帽子、頭飾', list: HATS, names: HAT_LABEL, zoom: 'head' },
  ears: { label: '耳朵、角', list: EARS, names: EARS_LABEL, zoom: 'head' },
  face: { label: '臉', list: FACES, names: FACE_LABEL, zoom: 'head', heading: 12 },
  top: { label: '衣服', list: TOPS, names: TOP_LABEL },
  bottom: { label: '褲子、裙子', list: BOTTOMS, names: BOTTOM_LABEL, zoom: 'feet' },
  back: { label: '背上', list: BACKS, names: BACK_LABEL, heading: 205 },
  right: { label: '右手', list: HOLDS, names: HOLD_LABEL, heading: 320 },
  left: { label: '左手', list: HOLDS, names: HOLD_LABEL, heading: 40 },
} as const satisfies Partial<
  Record<
    keyof Look,
    {
      label: string;
      list: readonly string[];
      names: Record<string, string>;
      zoom?: 'head' | 'feet';
      heading?: number;
    }
  >
>;
type PartKey = keyof typeof PARTS;
const PART_KEYS = Object.keys(PARTS) as PartKey[];

function PartsTab() {
  const { char, change } = usePicked();
  const [key, setKey] = useState<PartKey>('hair');
  const { look } = char;
  const p: {
    label: string;
    list: readonly string[];
    names: Record<string, string>;
    zoom?: 'head' | 'feet';
    heading?: number;
  } = PARTS[key];
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, value: string, t: number) =>
      drawChar(ctx, { ...look, [key]: value } as Look, 'walk', t, {
        heading: p.heading,
        zoom: p.zoom,
      }),
    [look, key, p],
  );
  const options = useMemo(() => p.list.map((value) => ({ value, label: p.names[value] })), [p]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`${char.name || '這個角色'}的樣子`} fixed>
        <F.Seg
          label="體型"
          get={(d) => (d.chars.find((c) => c.id === char.id) ?? char).look.build}
          set={(d, v) => {
            const c = d.chars.find((x) => x.id === char.id);
            if (c) c.look.build = v;
          }}
          options={opts(BUILDS, BUILD_LABEL)}
        />
        <Field label="換哪裡">
          <Select<PartKey>
            value={key}
            onValueChange={setKey}
            options={PART_KEYS.map((k) => ({
              value: k,
              label: `${PARTS[k].label}：${(PARTS[k].names as Record<string, string>)[look[k]]}`,
            }))}
          />
        </Field>
        <ThumbChoice
          key={key}
          aria-label={p.label}
          options={options}
          value={look[key] as string}
          draw={draw}
          stillTime={0.05}
          thumbWidth={144}
          thumbHeight={144}
          minItemWidth={76}
          onValueChange={(v) =>
            change((c) => {
              Object.assign(c.look, { [key]: v });
            })
          }
        />
      </Section>
      <Section title="顏色" persistKey="voxel-walker:colors">
        {COLOR_KEYS.map((k) => (
          <F.Color
            key={k}
            label={COLOR_LABEL[k]}
            get={(d) => (d.chars.find((c) => c.id === char.id) ?? char).look.colors[k]}
            set={(d, v) => {
              const c = d.chars.find((x) => x.id === char.id);
              if (c) c.look.colors[k] = v;
            }}
          />
        ))}
      </Section>
    </div>
  );
}

/* ---------- 動作 ---------- */

function MovesTab() {
  const { chars, char, change } = usePicked();
  const { form, turn } = tool.use((d) => d);
  const { look } = char;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, a: Action, t: number) =>
      drawChar(ctx, look, a, t, { heading: 40 }),
    [look],
  );
  const options = useMemo(() => opts(ACTIONS, ACTION_LABEL), []);
  const around = turn === 'spin' || form === 'ring';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`${char.name || '這個角色'}做什麼`} fixed>
        <ThumbChoice<Action>
          aria-label="動作"
          options={options}
          value={char.action}
          draw={draw}
          stillTime={0.3}
          thumbWidth={144}
          thumbHeight={144}
          minItemWidth={76}
          onValueChange={(a) =>
            change((c) => {
              c.action = a;
            })
          }
        />
        {chars.length > 1 && (
          <Button
            onClick={() =>
              tool.edit((d) => {
                for (const c of d.chars) c.action = char.action;
              })
            }
          >
            大家都{ACTION_LABEL[char.action]}
          </Button>
        )}
      </Section>
      <Section title="隊形與轉身" fixed>
        <F.Seg label="隊形" {...F.on('form')} options={opts(FORMS, FORM_LABEL)} />
        {(chars.length > 1 || form === 'ring') && (
          <F.Slide label="離多遠" min={14} max={50} {...F.on('gap')} />
        )}
        {form !== 'ring' && (
          <F.Seg label="轉身" {...F.on('turn')} options={opts(TURNS, TURN_LABEL)} />
        )}
        {around && (
          <F.Slide
            label="轉一圈多久"
            hint="越大轉得越慢，圈也越大。"
            min={1}
            max={12}
            {...F.on('loops')}
          />
        )}
        <F.Slide label="速度" min={40} max={220} step={5} unit="%" {...F.on('speed')} />
      </Section>
    </div>
  );
}

/* ---------- 畫面 ---------- */

function ViewTab() {
  const { edge, backdrop, form } = tool.use((d) => d);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="從哪裡看" fixed>
        <F.Slide
          label={form === 'ring' ? '從圓圈的哪裡開始' : '朝哪裡'}
          hint={form === 'ring' ? undefined : '0° 是正面，90° 是畫面右邊，180° 是背面。'}
          min={0}
          max={360}
          step={5}
          unit="°"
          {...F.on('heading')}
        />
        <F.Slide
          label="高度"
          hint="0° 是平視，越大越像從上面看；一般的 RPG 大約 30～45°。"
          min={0}
          max={80}
          unit="°"
          {...F.on('tilt')}
        />
      </Section>
      <Section title="像素" fixed>
        <F.Slide
          label="一顆方塊多大"
          hint="越小越粗糙、越像以前的遊戲。"
          min={1}
          max={8}
          unit="px"
          {...F.on('grain')}
        />
        <F.Switch label="外框線" {...F.on('edge')} />
        {edge && <F.Color label="外框線的顏色" {...F.on('edgeColor')} />}
        <F.Switch label="手腳的暗邊" hint="手腳疊在身上時比較分得開。" {...F.on('inner')} />
        <F.Slide label="影子" min={0} max={100} unit="%" {...F.on('shadow')} />
      </Section>
      <Section title="背景" fixed>
        <F.Switch label="有底色" hint="關掉就是透明的。" {...F.on('backdrop')} />
        {backdrop && <F.Color label="底色" {...F.on('back')} />}
      </Section>
    </div>
  );
}

/* ---------- 整頁 ---------- */

declare global {
  interface Window {
    /** 測試用 */
    __walker?: { doc: () => WalkerDoc; edit: typeof tool.edit; replace: typeof tool.replace };
  }
}

export function App() {
  const tab = useView((s) => s.data.tab);
  useEffect(() => {
    window.__walker = { doc: tool.now, edit: tool.edit, replace: tool.replace };
    return () => {
      window.__walker = undefined;
    };
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(t) => patchView({ tab: t })}
          items={[
            { value: 'chars', label: '角色', content: <CharsTab /> },
            { value: 'parts', label: '零件', content: <PartsTab /> },
            { value: 'moves', label: '動作', content: <MovesTab /> },
            { value: 'view', label: '畫面', content: <ViewTab /> },
            { value: 'output', label: '匯出', content: <ExportArea /> },
          ]}
        />
      }
      preview={<Preview />}
    />
  );
}
