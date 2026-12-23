/** 規則怪談：守則紙，有劃掉、塗黑、後來加上的條目。規格：docs/refactor/specs/rule-notice.md */
import { useDeferredValue, useMemo } from 'react';
import { HAND_FONT } from '@/core/vector/paper';
import { Button, Section, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { noticePicture, noticeText } from './art';
import { LOOKS, MAX_RULES, type NoticeDoc, NUMBERS, PRESET, tool } from './model';
import { LOOK_LABEL, NUMBER_LABEL, S } from './strings';

const F = createDocFields(tool);

function TextTab() {
  return (
    <Section title="內容" persistKey="rule-notice:text">
      <F.Pick
        label="樣子"
        hint="換一種會換上整份範例。"
        get={(d) => d.look}
        set={(d, v) => {
          Object.assign(d, PRESET[v], { look: v });
        }}
        options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
        testId="notice-look"
      />
      <F.Text label="標題" maxLength={40} testId="notice-title" {...F.on('title')} />
      <F.Text label="開頭" rows={2} maxLength={200} {...F.on('intro')} />
      <F.Text
        label="規則"
        hint={`一行一條，最多 ${MAX_RULES} 條。空一行跳過一個號碼；行首「-」劃掉、「+」手寫加上的；[[塗黑]]、((紅字))。`}
        rows={12}
        maxLength={3000}
        testId="notice-rules"
        {...F.on('rules')}
      />
      <F.Text label="結尾" rows={2} maxLength={200} {...F.on('outro')} />
      <F.Text label="誰公布的" maxLength={40} {...F.on('issuer')} />
      <F.Text label="日期" maxLength={40} {...F.on('date')} />
      <F.Text label="最下面潦草的字" maxLength={40} {...F.on('scrawl')} />
    </Section>
  );
}
function LookTab() {
  return (
    <Section title="樣子" persistKey="rule-notice:look">
      <F.Seg
        label="號碼"
        columns={2}
        {...F.on('numbering')}
        options={NUMBERS.map((v) => ({ value: v, label: NUMBER_LABEL[v] }))}
      />
      <F.Color label="紙（看板的底色）" {...F.on('paper')} />
      <F.Color label="字" {...F.on('ink')} />
      <F.Color label="重點與印章" {...F.on('accent')} />
      <F.Switch label="蓋章" {...F.on('seal')} />
      <F.Switch label="指印" {...F.on('print')} />
      <F.Slide label="多舊" unit="%" min={0} max={100} {...F.on('wear')} />
      <Button
        onClick={() =>
          tool.edit((d) => {
            d.seed = (d.seed % 99999) + 1;
          })
        }
      >
        換一種破損
      </Button>
    </Section>
  );
}
export function App() {
  const d: NoticeDoc = useDeferredValue(usePictureDoc(tool));
  const tick = usePictureFonts(
    [[HAND_FONT, 400]],
    d.look === 'note' ? noticeText(d) : d.rules + d.scrawl,
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型讀好了要重畫
  const views = useMemo(
    () => [{ value: 'paper', label: '守則', picture: () => noticePicture(d) }],
    [d, tick],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="notice"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'text', label: '內容', content: <TextTab /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      views={views}
      output={
        <TextOutputPanel
          title="文字版"
          hint="可以直接貼到聊天室，塗黑的字換成 █。"
          text={noticeText(d)}
        />
      }
    />
  );
}
