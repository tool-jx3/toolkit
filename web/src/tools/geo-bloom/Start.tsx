/**
 * 開頁的範本畫面（介面質感第四批，規格 D 項）：第一次造訪、「全部重設」之後，預覽區先顯示這個畫面——
 * 範本卡、用預設值開始、開啟專案檔、上次的作業（全部重設之前的設定）。
 * 選了任何一個，或在設定裡改了東西，就換成平常的預覽（store.ts 的 startScreen）。
 */
import { TemplateStart } from '@/ui';
import { TEMPLATE_ITEMS } from './Panels';
import { applyTemplate, startScreen } from './store';
import { S } from './strings';

export function Start({ onOpenFile }: { onOpenFile: () => void }) {
  const { previous } = startScreen.use();
  return (
    <TemplateStart
      eyebrow={S.start.eyebrow}
      title={S.start.title}
      lead={S.start.lead}
      steps={S.start.steps}
      templates={TEMPLATE_ITEMS}
      gallery={{ 'aria-label': S.templatesLabel }}
      onApply={(item) => applyTemplate(item.data)}
      blank={{ label: S.start.blank, onSelect: startScreen.start }}
      onOpenFile={onOpenFile}
      resume={previous ? { savedAt: previous.savedAt, onResume: startScreen.resume } : null}
    />
  );
}
