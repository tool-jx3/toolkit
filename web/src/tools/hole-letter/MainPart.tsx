/** 挖洞密信：信和挖了洞的紙板，疊起來才讀得到。規格：docs/refactor/specs/hole-letter.md */
import { Shuffle } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo } from 'react';
import { withKit } from '@/core/interactive/playerKit';
import { Button, Section, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PicturePdfButton } from '@/ui/PicturePdf';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { answerPicture, letterPicture, maskPicture, printPages } from './art';
import { mountHoles } from './engine';
import { buildHtml, htmlFileName, planOf, playConfig, playCss } from './exportHtml';
import { type HoleDoc, MASKS, MODES, PAPERS, SHAPES, tool } from './model';
import { coordinates, type Plan } from './rules';
import { MASK_LABEL, MODE_LABEL, PAPER_LABEL, S, SHAPE_LABEL } from './strings';

const F = createDocFields(tool);
const mount = withKit(mountHoles);

function LetterTab({ plan }: { plan: Plan }) {
  const mode = tool.use((d) => d.mode);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="密語" persistKey="hole-letter:secret">
        <F.Text
          label="要藏的話"
          hint="標點和空白不算。"
          error={plan.missing.length ? S.missing(plan.missing) : undefined}
          maxLength={60}
          testId="hole-secret"
          {...F.on('secret')}
        />
        <F.Seg
          label="藏在"
          {...F.on('mode')}
          options={MODES.map((v) => ({ value: v, label: MODE_LABEL[v] }))}
        />
        {mode === 'letter' && (
          <F.Text
            label="信"
            hint={plan.inOrder || plan.missing.length ? '要藏的字，信裡都要有。' : S.order}
            rows={12}
            maxLength={900}
            testId="hole-letter"
            {...F.on('letter')}
          />
        )}
        <Button
          icon={<Shuffle />}
          data-testid="hole-next"
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一種挖法
        </Button>
      </Section>
    </div>
  );
}
function LookTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="信紙" persistKey="hole-letter:paper">
        <F.Slide label="一列幾個字" min={8} max={30} {...F.on('cols')} />
        <F.Switch label="直書" {...F.on('vertical')} />
        <F.Seg
          label="紙"
          {...F.on('paper')}
          options={PAPERS.map((v) => ({ value: v, label: PAPER_LABEL[v] }))}
        />
        <F.Slide label="做舊" unit="%" min={0} max={100} {...F.on('wear')} />
      </Section>
      <Section title="紙板" persistKey="hole-letter:mask">
        <F.Seg
          label="材質"
          {...F.on('mask')}
          options={MASKS.map((v) => ({ value: v, label: MASK_LABEL[v] }))}
        />
        <F.Seg
          label="洞"
          {...F.on('shape')}
          options={SHAPES.map((v) => ({ value: v, label: SHAPE_LABEL[v] }))}
        />
      </Section>
      <Section title="玩家的網頁" persistKey="hole-letter:page">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="開始前" rows={3} maxLength={300} {...F.on('intro')} />
        <F.Text label="對準之後" rows={2} maxLength={300} {...F.on('win')} />
        <F.Switch label="紙板一開始是顛倒的" {...F.on('turned')} />
      </Section>
    </div>
  );
}
export function App() {
  const d: HoleDoc = useDeferredValue(tool.use((v) => v));
  const plan = useMemo(() => planOf(d), [d]);
  const config = useMemo(() => playConfig(d, plan), [d, plan]);
  const views = useMemo(
    () => [
      { value: 'letter', label: '信', picture: () => letterPicture(d, plan) },
      { value: 'mask', label: '紙板', picture: () => maskPicture(d, plan) },
      { value: 'answer', label: '疊起來', picture: () => answerPicture(d, plan) },
    ],
    [d, plan],
  );
  const build = useCallback(() => buildHtml(tool.now()), []);
  const { size } = printPages(d, plan);
  return (
    <PictureToolShell
      tool={tool}
      id="hole"
      name={S.name}
      title={d.title}
      usage={S.usage}
      start="answer"
      tabs={[
        { value: 'letter', label: '信', content: <LetterTab plan={plan} /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      play={{
        config,
        css: playCss,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '玩家拖著紙板對準信紙；密語沒有直接寫在裡面，但看得懂原始碼的人找得到洞的位置。',
        disabled: plan.missing.length > 0 || !plan.holes.length,
      }}
      views={views}
      below={
        plan.missing.length
          ? S.missing(plan.missing)
          : `挖 ${plan.holes.length} 個洞${plan.inOrder ? '，由上往下讀就是密語' : '，照號碼讀'}。`
      }
      output={
        <>
          <Section title="印出來" persistKey="hole-letter:pdf">
            <PicturePdfButton
              label="信和紙板（PDF，A4 兩頁）"
              name={`${d.title.trim() || S.name}-列印`}
              size={size}
              build={() =>
                printPages(tool.now(), planOf(tool.now())).pictures.map((picture) => ({ picture }))
              }
              testId="hole-pdf"
            />
          </Section>
          <TextOutputPanel
            title="字的位置"
            hint="第幾列、第幾個字，照密語的順序；直書時是第幾行。"
            text={coordinates(plan)}
          />
        </>
      }
    />
  );
}
