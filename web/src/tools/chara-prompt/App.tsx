/** 角色提示詞：挑髮型、衣服、配件、姿勢，畫成設定圖，拼成給畫圖 AI 的中英文提示詞。規格：docs/refactor/specs/chara-prompt.md */
import { useDeferredValue, useMemo } from 'react';
import { CHARA_PROMPT_ID, parsePacket } from '@/core/doll/share';
import { Chips, Field, Section } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { HandoffInbox } from '@/ui/HandoffInbox';
import { PictureToolShell, type PictureView } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { AIM_POSED, keysOf, LAYOUT, LAYOUT_HINT, type LayoutId } from './catalog';
import { cardPicture } from './layouts';
import { type CharaDoc, tool } from './model';
import { PersonTab } from './PersonTab';
import { assets, imageIds, useBoard } from './pics';
import { RefsTab } from './RefsTab';
import { PromptPanel, ShotTab } from './ShotTab';
import { StartTab } from './StartTab';
import { patchView, useView } from './session';
import { viewPicture } from './sheet';
import { usePoseImage } from './stage';
import { S } from './strings';
import { ExtrasTab, WearTab } from './WearTab';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
type Sheet = CharaDoc['sheet'];
const of = <K extends keyof Sheet>(k: K) => ({
  get: (d: CharaDoc) => d.sheet[k],
  set: (d: CharaDoc, v: Sheet[K]) => {
    d.sheet[k] = v;
  },
});

/** 匯出分頁：設定圖上要有什麼 */
function SheetFields() {
  const items = tool.use((d) => d.sheet.items);
  const layout = tool.use((d) => d.sheet.layout);
  const own = layout === 'outfit';
  const plain = layout === 'studio' || layout === 'lineup';
  return (
    <Section title="設定圖上有什麼" persistKey="chara-prompt:sheet">
      <Field label="版型" hint={LAYOUT_HINT[layout]}>
        <Chips
          aria-label="版型"
          size="md"
          items={keysOf(LAYOUT).map((value) => ({ value, label: LAYOUT[value].zh }))}
          value={layout}
          onPick={(v) =>
            tool.edit((d) => {
              d.sheet.layout = v as LayoutId;
            })
          }
        />
      </Field>
      {own && (
        <F.Seg
          label="方向"
          get={(d) => (d.sheet.tall ? 'tall' : 'wide')}
          set={(d, v: 'tall' | 'wide') => {
            d.sheet.tall = v === 'tall';
          }}
          options={[
            { value: 'wide', label: '橫式' },
            { value: 'tall', label: '直式' },
          ]}
        />
      )}
      {!plain && <F.Switch label="側面" {...of('side')} />}
      {own && <F.Switch label="頭部放大" {...of('heads')} />}
      {own && <F.Switch label="每一件分開畫" {...of('items')} />}
      {own && items && (
        <F.Switch
          label="衣服的背面與細節"
          hint="每件衣服畫正面和背面，領口、袖口、下襬放大。"
          {...of('detail')}
        />
      )}
      {own && <F.Switch label="寫上英文名稱" {...of('english')} />}
      {!plain && <F.Switch label="配色" {...of('colors')} />}
      {own && <F.Switch label="姿勢" {...of('pose')} />}
      {!plain && <F.Color label="紙的顏色" {...of('paper')} />}
      {!plain && <F.Color label="標題的顏色" {...of('accent')} />}
      {layout === 'classic' && (
        <p className="m-0 text-sm text-muted">個人資料欄的內容在「人物」分頁的「個人資料」填。</p>
      )}
    </Section>
  );
}

function receive(text: string): string | null {
  const p = parsePacket(text);
  if (!p) return null;
  tool.edit((d) => {
    d.shot.staged = p.staged;
    d.shot.angle = 'pose';
    d.shot.crop = 'auto';
    if (!AIM_POSED.includes(d.shot.aim)) d.shot.aim = 'swap';
  });
  patchView({ tab: 'shot' });
  return '收到姿勢了';
}

export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  const { tab, view } = useView((s) => s.data);
  const { now, sheet, shot } = d;
  const pose = usePoseImage(
    shot,
    sheet.layout === 'outfit' && sheet.pose && AIM_POSED.includes(shot.aim),
  );
  const board = useBoard(d);
  const hasRefs = board.list.length > 0;
  useAssetCleanup(tool, assets, imageIds);
  const views = useMemo<PictureView[]>(
    () => [
      { value: 'sheet', label: '設定圖', picture: () => cardPicture(now, sheet, pose) },
      { value: 'front', label: '正面', picture: () => viewPicture(now, 'front') },
      { value: 'side', label: '側面', picture: () => viewPicture(now, 'side') },
      { value: 'back', label: '背面', picture: () => viewPicture(now, 'back') },
      ...(hasRefs ? [{ value: 'refs', label: '參考圖', picture: board.picture }] : []),
    ],
    [now, sheet, pose, hasRefs, board.picture],
  );
  return (
    <PictureToolShell
      tool={tool}
      id="chara"
      name={S.name}
      title={d.now.name}
      usage={S.usage}
      polish={POLISH}
      files={files}
      tab={tab}
      onTab={(v) => patchView({ tab: v })}
      view={view}
      onView={(v) => patchView({ view: v })}
      stage={{ sharp: true, maxViewportHeight: 'min(48dvh, 560px)' }}
      views={views}
      options={<SheetFields />}
      tabs={[
        { value: 'start', label: '現成', content: <StartTab /> },
        { value: 'person', label: '人物', content: <PersonTab /> },
        { value: 'wear', label: '衣服', content: <WearTab /> },
        { value: 'extras', label: '配件', content: <ExtrasTab /> },
        { value: 'shot', label: '畫面', content: <ShotTab /> },
        { value: 'refs', label: '參考', content: <RefsTab /> },
      ]}
      strip={
        <>
          <HandoffInbox
            tool={CHARA_PROMPT_ID}
            ask="會換掉這裡的姿勢，角色和衣服不變。"
            onReceive={receive}
          />
          <PromptPanel />
        </>
      }
    />
  );
}
