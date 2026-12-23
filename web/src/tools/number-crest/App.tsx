/** 數字家紋：一串數字照固定的規則變成對稱的紋章。規格：docs/refactor/specs/number-crest.md */

import { Dices } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { Button, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import {
  crestClip,
  crestPicture,
  listPicture,
  quizPicture,
  routePicture,
  rulePicture,
} from './art';
import { CORES, type CrestDoc, FRAMES, type Frame, MAX_LIST, STYLES, tool } from './model';
import { CORE_LABEL, FOLD_LABEL, FRAME_LABEL, S, STYLE_LABEL } from './strings';
import { FOLDS, type Fold, MAX_DIGITS, toDigits } from './walk';

const F = createDocFields(tool);

function NumberTab() {
  const digits = tool.use((d) => toDigits(d.number));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="數字" persistKey="number-crest:number">
        <F.Text
          label="數字或名字"
          hint={`最多 ${MAX_DIGITS} 位；現在是 ${digits || '空的'}。`}
          maxLength={40}
          {...F.on('number')}
        />
        <Button
          icon={<Dices />}
          onClick={() =>
            tool.edit((d) => {
              d.number = Array.from({ length: 8 }, () => Math.floor(Math.random() * 10)).join('');
            })
          }
        >
          隨機八位數
        </Button>
        <F.Text label="標題" hint="當檔名用。" maxLength={40} {...F.on('title')} />
      </Section>
      <Section title="一次做很多個" persistKey="number-crest:list">
        <F.Text
          label="一行一個"
          hint={`最多 ${MAX_LIST} 個；題目卷也從這裡出題。`}
          rows={8}
          maxLength={2000}
          {...F.on('list')}
        />
        <F.Slide label="題目卷出幾題" min={1} max={6} {...F.on('questions')} />
        <Button
          icon={<Dices />}
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一組選項
        </Button>
      </Section>
    </div>
  );
}
function LookTab() {
  const frame = tool.use((d) => d.frame);
  return (
    <Section title="樣子" persistKey="number-crest:look">
      <F.Pick<Fold>
        label="對稱"
        hint="換了對稱，走的範圍也會換，同一個數字會是不同的紋章。"
        {...F.on('fold')}
        options={FOLDS.map((v) => ({ value: v, label: FOLD_LABEL[v] }))}
      />
      <F.Seg
        label="線條"
        {...F.on('style')}
        options={STYLES.map((v) => ({ value: v, label: STYLE_LABEL[v] }))}
      />
      <F.Pick<Frame>
        label="外框"
        {...F.on('frame')}
        options={FRAMES.map((v) => ({ value: v, label: FRAME_LABEL[v] }))}
      />
      <F.Seg
        label="正中間"
        hint="只是裝飾，和數字無關。"
        {...F.on('core')}
        options={CORES.map((v) => ({ value: v, label: CORE_LABEL[v] }))}
      />
      <F.Slide label="粗細" min={8} max={60} {...F.on('weight')} />
      <F.Slide label="轉角圓滑" unit="%" min={0} max={100} {...F.on('round')} />
      <F.Color label="紋章的顏色" {...F.on('ink')} />
      <F.Color label="底色" {...F.on('paper')} />
      <F.Switch label="外框裡面塗滿" {...F.on('invert')} disabled={frame === 'none'} />
      <F.Switch label="背景透明" {...F.on('clear')} />
      <F.Switch label="寫出數字" {...F.on('caption')} />
    </Section>
  );
}
export function App() {
  const d: CrestDoc = useDeferredValue(usePictureDoc(tool));
  const clip = useMemo(() => crestClip(d), [d]);
  const views = useMemo(
    () => [
      { value: 'crest', label: '紋章', picture: () => crestPicture(d) },
      { value: 'list', label: '一整排', picture: () => listPicture(d) },
      { value: 'rule', label: '規則說明', picture: () => rulePicture(d) },
      { value: 'route', label: '走法', picture: () => routePicture(d) },
      { value: 'quiz', label: '題目卷', picture: () => quizPicture(d, false) },
      { value: 'answer', label: '解答', picture: () => quizPicture(d, true) },
    ],
    [d],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="crest"
      name={S.name}
      title={d.title}
      usage={S.usage}
      start="crest"
      tabs={[
        { value: 'number', label: '數字', content: <NumberTab /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      motion={{ label: '動畫', clip, fps: 24 }}
      views={views}
    />
  );
}
