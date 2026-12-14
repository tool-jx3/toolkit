/**
 * 開頁的範本畫面（介面質感第四批，規格 D 項）：第一次造訪、「新的空白魔法陣」之後，預覽區先顯示這個畫面——
 * 範本卡（古典、盧恩輪、簽名）、空白的畫布、開啟專案檔、上次的作業（新的空白魔法陣之前的作品）。
 * 選了任何一個，或在設定裡改了作品，就換成平常的編輯畫面（store.ts 的 startScreen）。
 */
import { TemplateStart } from '@/ui';
import { applyTemplateById } from './actions';
import { useTemplateItems } from './CanvasPanel';
import { projectNow, startScreen, usePrefs } from './store';
import { S } from './strings';

/** 選了範本之後編輯畫面才掛上：播放頭放在範本的結尾（和在畫布分頁套用時一樣） */
function playheadToEnd() {
  const D = projectNow().animation.duration;
  usePrefs.getState().update((d) => {
    d.playhead = D;
  });
}

export function Start({ onOpenFile }: { onOpenFile: () => void }) {
  const { previous } = startScreen.use();
  const items = useTemplateItems().filter((t) => t.data !== 'blank');
  return (
    <TemplateStart
      eyebrow={S.start.eyebrow}
      title={S.start.title}
      lead={S.start.lead}
      steps={S.start.steps}
      templates={items}
      gallery={{ filter: false, 'aria-label': S.templates.label }}
      onApply={(t) => {
        applyTemplateById(t.data);
        playheadToEnd();
      }}
      blank={{
        label: S.start.blank,
        onSelect: () => {
          applyTemplateById('blank');
          playheadToEnd();
        },
      }}
      onOpenFile={onOpenFile}
      resume={previous ? { savedAt: previous.savedAt, onResume: startScreen.resume } : null}
    />
  );
}
