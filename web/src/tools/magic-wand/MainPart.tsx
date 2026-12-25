/** 魔杖與變身道具：配零件、發動的樣子、設定卡。規格：docs/refactor/specs/magic-wand.md */

import { Dices, Plus, X } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { wearMagic } from '@/core/magic';
import { charmOptions, METAL_LABEL, METALS } from '@/core/vector/charms';
import {
  ITEM_FRAME_LABEL,
  ITEM_FRAMES,
  ITEM_KINDS,
  ITEM_LABEL,
  ITEM_PALETTES,
  ITEM_WING_LABEL,
  ITEM_WINGS,
} from '@/core/vector/magicItems';
import { Button, IconButton, Section, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { MagicPickButton } from '@/ui/MagicPickButton';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { cardPicture, itemPicture, ROUND_FONT, setPicture } from './art';
import { MAX_NOTES, shuffle, tool } from './model';
import { S, wandText } from './strings';

const F = createDocFields(tool);

function ItemTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="形狀" persistKey="magic-wand:shape">
        <MagicPickButton
          tool="magic-wand"
          fills="顏色、象徵、持有者與口令；形狀不變"
          onPick={(m) =>
            tool.edit((d) => {
              wearMagic(d, m);
              d.gem = m.main;
              if (m.name) d.owner = m.name.slice(0, 16);
              if (m.phrase) d.phrase = m.phrase.slice(0, 40);
            })
          }
        />
        <F.Seg
          label="種類"
          columns={3}
          {...F.on('kind')}
          options={ITEM_KINDS.map((v) => ({ value: v, label: ITEM_LABEL[v] }))}
        />
        <F.Seg
          label="外框"
          columns={3}
          {...F.on('frame')}
          options={ITEM_FRAMES.map((v) => ({ value: v, label: ITEM_FRAME_LABEL[v] }))}
        />
        <F.Pick label="象徵" {...F.on('charm')} options={charmOptions()} />
        <F.Seg
          label="翅膀"
          {...F.on('wings')}
          options={ITEM_WINGS.map((v) => ({ value: v, label: ITEM_WING_LABEL[v] }))}
        />
        <F.Switch label="皇冠" {...F.on('crown')} />
        <F.Switch label="蝴蝶結" {...F.on('ribbon')} />
        <F.Switch label="發動" hint="發光的樣子。" {...F.on('lit')} />
        <Button icon={<Dices />} data-testid="wand-shuffle" onClick={() => tool.edit(shuffle)}>
          隨機配一個
        </Button>
      </Section>
      <Section title="顏色" persistKey="magic-wand:color">
        <F.Pick<string>
          label="現成的配色"
          get={(d) =>
            ITEM_PALETTES.find(([, m, s, g]) => m === d.main && s === d.sub && g === d.gem)?.[0] ??
            'custom'
          }
          set={(d, v) => {
            const p = ITEM_PALETTES.find(([name]) => name === v);
            if (p) [, d.main, d.sub, d.gem, d.metal] = p;
          }}
          options={[
            ...ITEM_PALETTES.map(([name]) => ({ value: name, label: name })),
            { value: 'custom', label: '自訂' },
          ]}
        />
        <F.Color label="主色" {...F.on('main')} />
        <F.Color label="配色" hint="蝴蝶結、翅膀與小寶石。" {...F.on('sub')} />
        <F.Color label="寶石" {...F.on('gem')} />
        <F.Seg
          label="金屬"
          {...F.on('metal')}
          options={METALS.map((v) => ({ value: v, label: METAL_LABEL[v] }))}
        />
      </Section>
    </div>
  );
}
function CardTab() {
  const count = tool.use((d) => d.notes.length);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="名字" persistKey="magic-wand:name">
        <F.Text label="道具的名字" maxLength={16} testId="wand-name" {...F.on('name')} />
        <F.Text label="持有者" maxLength={16} {...F.on('owner')} />
        <F.Text label="變身的口令" maxLength={40} {...F.on('phrase')} />
        <F.Switch label="深色的卡片" {...F.on('dark')} />
      </Section>
      <Section title="說明" persistKey="magic-wand:notes">
        {Array.from({ length: count }, (_, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: 說明用位置分
            key={i}
            className="flex min-w-0 items-end gap-2"
          >
            <div className="w-24 shrink-0">
              <F.Text
                label={`標籤 ${i + 1}`}
                maxLength={6}
                get={(d) => d.notes[i]?.label ?? ''}
                set={(d, v) => {
                  d.notes[i]!.label = v;
                }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <F.Text
                label={`內容 ${i + 1}`}
                maxLength={60}
                get={(d) => d.notes[i]?.text ?? ''}
                set={(d, v) => {
                  d.notes[i]!.text = v;
                }}
              />
            </div>
            <IconButton
              label={`刪掉第 ${i + 1} 則說明`}
              icon={<X />}
              onClick={() => tool.edit((d) => void d.notes.splice(i, 1))}
            />
          </div>
        ))}
        <Button
          icon={<Plus />}
          disabled={count >= MAX_NOTES}
          onClick={() => tool.edit((d) => void d.notes.push({ label: '', text: '' }))}
        >
          加一則
        </Button>
      </Section>
    </div>
  );
}
export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  const fonts = usePictureFonts(
    [[ROUND_FONT, 400]],
    `持有者「」？${d.name}${d.owner}${d.phrase}${d.notes.map((n) => n.label).join('')}`,
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const views = useMemo(
    () => [
      { value: 'item', label: '道具', picture: () => itemPicture(d) },
      { value: 'card', label: '設定卡', picture: () => cardPicture(d) },
      { value: 'set', label: '一整套', picture: () => setPicture(d) },
    ],
    [d, fonts],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="wand"
      name={S.name}
      title={d.name}
      usage={S.usage}
      tabs={[
        { value: 'item', label: '道具', content: <ItemTab /> },
        { value: 'card', label: '設定卡', content: <CardTab /> },
      ]}
      views={views}
      bundle={{
        label: '五種道具平常與發動各一張，加上設定卡（ZIP）',
        pictures: () => [
          { name: '設定卡', picture: cardPicture(d) },
          ...ITEM_KINDS.flatMap((kind) =>
            [false, true].map((lit) => ({
              name: `${ITEM_LABEL[kind]}-${lit ? '發動' : '平常'}`,
              picture: itemPicture({ ...d, kind, lit }),
            })),
          ),
        ],
      }}
      output={<TextOutputPanel title="設定卡的文字" text={wandText(d)} />}
    />
  );
}
