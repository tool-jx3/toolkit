/** 魔法少女服裝：款式、正面與背面的設定圖、隊伍配色。規格：docs/refactor/specs/magic-outfit.md */

import { Dices, Plus, X } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { wearMagic } from '@/core/magic';
import { charmOptions } from '@/core/vector/charms';
import { HAIR_LABEL, HAIRS } from '@/core/vector/heroine';
import { Button, IconButton, Section, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { MagicPickButton } from '@/ui/MagicPickButton';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { parts, ROUND_FONT, sheetPicture, sidePicture, teamPicture } from './art';
import {
  BACKS,
  BOTTOMS,
  COLLARS,
  GLOVES,
  HEADS,
  LEGS,
  MAX_NOTES,
  type OutfitDoc,
  PALETTES,
  paletteOf,
  SLEEVES,
  shuffle,
  TOPS,
  tool,
} from './model';
import {
  BACK_LABEL,
  BOTTOM_LABEL,
  COLLAR_LABEL,
  COLOR_LABEL,
  GLOVE_LABEL,
  HEAD_LABEL,
  LEG_LABEL,
  S,
  SLEEVE_LABEL,
  TOP_LABEL,
} from './strings';

const F = createDocFields(tool);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));

function StyleTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="款式" persistKey="magic-outfit:style">
        <MagicPickButton
          tool="magic-outfit"
          fills="髮型、顏色、象徵、稱號與名字；款式不變"
          onPick={(m) =>
            tool.edit((d) => {
              wearMagic(d, m, { name: 16, title: 20 });
            })
          }
        />
        <Button icon={<Dices />} data-testid="outfit-shuffle" onClick={() => tool.edit(shuffle)}>
          隨機搭一套
        </Button>
        <F.Pick label="領子" {...F.on('collar')} options={opts(COLLARS, COLLAR_LABEL)} />
        <F.Pick label="袖子" {...F.on('sleeve')} options={opts(SLEEVES, SLEEVE_LABEL)} />
        <F.Pick label="上身" {...F.on('top')} options={opts(TOPS, TOP_LABEL)} />
        <F.Pick label="下身" {...F.on('bottom')} options={opts(BOTTOMS, BOTTOM_LABEL)} />
        <F.Pick label="腿" {...F.on('legs')} options={opts(LEGS, LEG_LABEL)} />
        <F.Seg label="手套" {...F.on('gloves')} options={opts(GLOVES, GLOVE_LABEL)} />
      </Section>
      <Section title="飾品與頭髮" persistKey="magic-outfit:extra">
        <F.Pick label="背後" {...F.on('back')} options={opts(BACKS, BACK_LABEL)} />
        <F.Pick label="頭飾" {...F.on('head')} options={opts(HEADS, HEAD_LABEL)} />
        <F.Pick label="象徵" {...F.on('charm')} options={charmOptions()} />
        <F.Pick label="髮型" {...F.on('hair')} options={opts(HAIRS, HAIR_LABEL)} />
        <F.Switch label="背面撥開長髮" hint="頭紗也會變淡，才看得到衣服。" {...F.on('aside')} />
      </Section>
      <Section title="顏色" persistKey="magic-outfit:color">
        <F.Pick<string>
          label="現成的配色"
          get={paletteOf}
          set={(d, v) => {
            const p = PALETTES.find(([name]) => name === v);
            if (p) Object.assign(d, p[1]);
          }}
          options={[
            ...PALETTES.map(([name]) => ({ value: name, label: name })),
            { value: 'custom', label: '自訂' },
          ]}
        />
        {(Object.keys(COLOR_LABEL) as (keyof typeof COLOR_LABEL)[]).map((k) => (
          <F.Color key={k} label={COLOR_LABEL[k]} {...F.on(k)} />
        ))}
      </Section>
    </div>
  );
}
function NoteTab() {
  const count = tool.use((d) => d.notes.length);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="角色" persistKey="magic-outfit:who">
        <F.Text label="稱號" maxLength={20} testId="outfit-title" {...F.on('title')} />
        <F.Text label="名字" maxLength={16} {...F.on('name')} />
        <F.Switch label="寫出色碼" {...F.on('codes')} />
      </Section>
      <Section title="備註" persistKey="magic-outfit:notes">
        {Array.from({ length: count }, (_, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: 備註用位置分
            key={i}
            className="flex min-w-0 items-end gap-2"
          >
            <div className="min-w-0 flex-1">
              <F.Text
                label={`備註 ${i + 1}`}
                maxLength={60}
                get={(d) => d.notes[i] ?? ''}
                set={(d, v) => {
                  d.notes[i] = v;
                }}
              />
            </div>
            <IconButton
              label={`刪掉備註 ${i + 1}`}
              icon={<X />}
              onClick={() => tool.edit((d) => void d.notes.splice(i, 1))}
            />
          </div>
        ))}
        <Button
          icon={<Plus />}
          disabled={count >= MAX_NOTES}
          onClick={() => tool.edit((d) => void d.notes.push(''))}
        >
          加一則
        </Button>
      </Section>
    </div>
  );
}
/** 設定圖的文字版 */
const outfitText = (d: OutfitDoc): string =>
  [
    `【${d.title.trim() || S.name}】${d.name.trim()}`,
    ...parts(d).map(([k, v]) => `${k}：${v}`),
    ...(Object.keys(COLOR_LABEL) as (keyof typeof COLOR_LABEL)[]).map(
      (k) => `${COLOR_LABEL[k]}：${d[k].toUpperCase()}`,
    ),
    ...d.notes.filter((n) => n.trim()).map((n) => `・${n.trim()}`),
  ].join('\n');
export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  const fonts = usePictureFonts([[ROUND_FONT, 400]], `正背面款式色票備註？${d.title}`);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const views = useMemo(
    () => [
      { value: 'sheet', label: '設定圖', picture: () => sheetPicture(d) },
      { value: 'front', label: '正面', picture: () => sidePicture(d, false) },
      { value: 'back', label: '背面', picture: () => sidePicture(d, true) },
      { value: 'team', label: '隊伍配色', picture: () => teamPicture(d) },
    ],
    [d, fonts],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="outfit"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'style', label: '款式', content: <StyleTab /> },
        { value: 'note', label: '說明', content: <NoteTab /> },
      ]}
      views={views}
      output={<TextOutputPanel title="給繪師的文字" text={outfitText(d)} />}
    />
  );
}
