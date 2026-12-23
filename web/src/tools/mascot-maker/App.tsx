/** 契約吉祥物：選零件拼一隻、九種表情。規格：docs/refactor/specs/mascot-maker.md */
import { ClipboardCopy, Dices, Plus, X } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { copyText } from '@/core/files';
import { charmOptions } from '@/core/vector/charms';
import { Button, IconButton, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { useToast } from '@/ui/Toast';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { onePicture, ROUND_FONT, sheetPicture } from './art';
import {
  BODIES,
  COATS,
  EARS,
  EYES,
  FACES,
  HATS,
  MARKS,
  MAX_LINES,
  PATTERNS,
  shuffle,
  TAILS,
  tool,
  WEARS,
  WINGS,
} from './model';
import {
  BODY_LABEL,
  ccfoliaMascot,
  EAR_LABEL,
  EYE_LABEL,
  FACE_LABEL,
  HAT_LABEL,
  MARK_LABEL,
  PATTERN_LABEL,
  S,
  TAIL_LABEL,
  WEAR_LABEL,
  WING_LABEL,
} from './strings';

const F = createDocFields(tool);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));

function LookTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="外形" persistKey="mascot-maker:shape">
        <Button icon={<Dices />} data-testid="mascot-shuffle" onClick={() => tool.edit(shuffle)}>
          隨機來一隻
        </Button>
        <F.Seg label="身體" {...F.on('body')} options={opts(BODIES, BODY_LABEL)} />
        <F.Seg label="耳朵" columns={4} {...F.on('ears')} options={opts(EARS, EAR_LABEL)} />
        <F.Seg label="尾巴" columns={3} {...F.on('tail')} options={opts(TAILS, TAIL_LABEL)} />
        <F.Seg label="翅膀" {...F.on('wings')} options={opts(WINGS, WING_LABEL)} />
        <F.Seg
          label="花紋"
          columns={3}
          {...F.on('pattern')}
          options={opts(PATTERNS, PATTERN_LABEL)}
        />
        <F.Seg label="眼睛" {...F.on('eyes')} options={opts(EYES, EYE_LABEL)} />
      </Section>
      <Section title="顏色" persistKey="mascot-maker:color">
        <F.Pick<string>
          label="現成的毛色"
          get={(d) =>
            COATS.find(
              ([, a, b, c, e]) => a === d.fur && b === d.second && c === d.accent && e === d.iris,
            )?.[0] ?? 'custom'
          }
          set={(d, v) => {
            const p = COATS.find(([name]) => name === v);
            if (p) [, d.fur, d.second, d.accent, d.iris] = p;
          }}
          options={[
            ...COATS.map(([name]) => ({ value: name, label: name })),
            { value: 'custom', label: '自訂' },
          ]}
        />
        <F.Color label="毛" {...F.on('fur')} />
        <F.Color label="花紋與耳朵裡面" {...F.on('second')} />
        <F.Color label="飾品" {...F.on('accent')} />
        <F.Color label="眼睛" {...F.on('iris')} />
      </Section>
      <Section title="飾品" persistKey="mascot-maker:wear">
        <F.Seg label="脖子" columns={3} {...F.on('wear')} options={opts(WEARS, WEAR_LABEL)} />
        <F.Seg label="頭上" columns={3} {...F.on('hat')} options={opts(HATS, HAT_LABEL)} />
        <F.Seg label="契約的印記" {...F.on('mark')} options={opts(MARKS, MARK_LABEL)} />
        <F.Pick label="象徵" {...F.on('charm')} options={charmOptions()} />
        <F.Switch label="貼紙白邊" {...F.on('outline')} />
      </Section>
    </div>
  );
}
function TalkTab() {
  const count = tool.use((d) => d.lines.length);
  const toast = useToast();
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="表情" persistKey="mascot-maker:face">
        <F.Seg label="現在的表情" columns={3} {...F.on('face')} options={opts(FACES, FACE_LABEL)} />
      </Section>
      <Section title="台詞" persistKey="mascot-maker:lines">
        <F.Text label="名字" maxLength={16} testId="mascot-name" {...F.on('name')} />
        <F.Text
          label="語尾"
          hint="自動加在每一句的最後，標點前面。"
          maxLength={6}
          {...F.on('ending')}
        />
        {Array.from({ length: count }, (_, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: 台詞用位置分
            key={i}
            className="flex min-w-0 items-end gap-2"
          >
            <div className="min-w-0 flex-1">
              <F.Text
                label={`第 ${i + 1} 句`}
                maxLength={40}
                get={(d) => d.lines[i] ?? ''}
                set={(d, v) => {
                  d.lines[i] = v;
                }}
              />
            </div>
            <IconButton
              label={`刪掉第 ${i + 1} 句`}
              icon={<X />}
              onClick={() => tool.edit((d) => void d.lines.splice(i, 1))}
            />
          </div>
        ))}
        <Button
          icon={<Plus />}
          disabled={count >= MAX_LINES}
          onClick={() => tool.edit((d) => void d.lines.push(''))}
        >
          加一句
        </Button>
        <Button
          icon={<ClipboardCopy />}
          data-testid="mascot-ccfolia"
          onClick={async () => {
            const ok = await copyText(ccfoliaMascot(tool.now())).then(
              (v) => v !== false,
              () => false,
            );
            toast(
              ok
                ? { title: '複製好了，到 CCFOLIA 房間貼上', tone: 'success' }
                : { title: '複製失敗，瀏覽器擋住了剪貼簿', tone: 'danger' },
            );
          }}
        >
          複製成棋子
        </Button>
      </Section>
    </div>
  );
}
export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  const fonts = usePictureFonts(
    [[ROUND_FONT, 400]],
    `？${d.name}${Object.values(FACE_LABEL).join('')}`,
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const views = useMemo(
    () => [
      { value: 'one', label: '這一隻', picture: () => onePicture(d) },
      { value: 'sheet', label: '表情表', picture: () => sheetPicture(d) },
    ],
    [d, fonts],
  );
  const base = d.name.trim() || S.name;
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="mascot"
      name={S.name}
      title={d.name}
      usage={S.usage}
      tabs={[
        { value: 'look', label: '外形', content: <LookTab /> },
        { value: 'talk', label: '表情與台詞', content: <TalkTab /> },
      ]}
      views={views}
      bundle={{
        label: `九種表情各一張，加上表情表（ZIP）`,
        pictures: () => [
          ...FACES.map((f) => ({ name: `${base}-${FACE_LABEL[f]}`, picture: onePicture(d, f) })),
          { name: `${base}-表情表`, picture: sheetPicture(d) },
        ],
      }}
    />
  );
}
