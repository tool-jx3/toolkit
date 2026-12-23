/** 網頁道具：搜尋結果、瀏覽紀錄、百科條目、新聞、被刪掉的頁面。規格：docs/refactor/specs/browser-page.md */
import { useDeferredValue, useMemo } from 'react';
import { Button, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { pagePicture } from './art';
import { DEVICES, KINDS, type PageDoc, PRESET, tool } from './model';
import {
  BODY_HINT,
  DEVICE_LABEL,
  KIND_LABEL,
  S,
  SIDE_LABEL,
  SUB_LABEL,
  TITLE_LABEL,
} from './strings';

const F = createDocFields(tool);

function PageTab() {
  const kind = tool.use((d) => d.kind);
  const side = SIDE_LABEL[kind];
  return (
    <Section title="內容" persistKey="browser-page:page">
      <F.Pick
        label="頁面"
        hint="換一種會換上整份範例。"
        get={(d) => d.kind}
        set={(d, v) => {
          if (v !== d.kind) Object.assign(d, PRESET[v], { kind: v });
        }}
        options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
        testId="page-kind"
      />
      <F.Text label={TITLE_LABEL[kind]} maxLength={60} testId="page-title" {...F.on('title')} />
      <F.Text label={SUB_LABEL[kind]} maxLength={100} {...F.on('sub')} />
      <F.Text
        label="內容"
        hint={BODY_HINT[kind]}
        rows={10}
        maxLength={2000}
        testId="page-body"
        {...F.on('body')}
      />
      {side && (
        <F.Text
          label={side}
          hint={kind === 'wiki' ? '一行一格：欄位｜內容。' : '一行一個。'}
          rows={4}
          maxLength={400}
          {...F.on('side')}
        />
      )}
      {(kind === 'wiki' || kind === 'news') && (
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一張照片
        </Button>
      )}
    </Section>
  );
}
function BrowserTab() {
  const phone = tool.use((d) => d.device === 'phone');
  return (
    <Section title="瀏覽器" persistKey="browser-page:browser">
      <F.Seg
        label="裝置"
        {...F.on('device')}
        options={DEVICES.map((v) => ({ value: v, label: DEVICE_LABEL[v] }))}
      />
      <F.Switch label="深色" {...F.on('dark')} />
      <F.Text label="網站名稱" maxLength={20} {...F.on('site')} />
      <F.Text label="網址" maxLength={120} {...F.on('url')} />
      <F.Text
        label="分頁"
        hint={phone ? '手機只顯示有幾個分頁。' : '一行一個，第一個是正在看的。'}
        rows={3}
        maxLength={200}
        {...F.on('tabs')}
      />
      <F.Color label="網站的顏色" {...F.on('accent')} />
      {phone && (
        <>
          <F.Text label="時間" maxLength={12} {...F.on('time')} />
          <F.Slide label="電量" unit="%" min={0} max={100} {...F.on('battery')} />
        </>
      )}
    </Section>
  );
}
export function App() {
  const d: PageDoc = useDeferredValue(tool.use((v) => v));
  const views = useMemo(
    () => [{ value: 'page', label: '網頁', picture: () => pagePicture(d) }],
    [d],
  );
  return (
    <PictureToolShell
      tool={tool}
      id="page"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'page', label: '內容', content: <PageTab /> },
        { value: 'browser', label: '瀏覽器', content: <BrowserTab /> },
      ]}
      views={views}
    />
  );
}
