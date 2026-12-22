/** 開頁的範本畫面（第一次造訪、全部重來之後）。 */
import { type TemplateItem, TemplateStart } from '@/ui';
import type { Doc } from './model';
import { SAMPLES } from './samples';
import { openDoc, startScreen } from './store';
import { S } from './strings';
import { SampleThumb } from './thumbs';

const ITEMS: TemplateItem<Doc>[] = SAMPLES.map((s) => ({
  id: s.id,
  name: s.name,
  description: s.description,
  thumbnail: <SampleThumb id={s.id} />,
  data: s.doc,
}));

export function Start({ onOpenFile }: { onOpenFile: () => void }) {
  const { previous } = startScreen.use();
  return (
    <TemplateStart
      eyebrow={S.start.eyebrow}
      title={S.start.title}
      lead={S.start.lead}
      steps={S.start.steps}
      templates={ITEMS}
      gallery={{ 'aria-label': S.start.gallery }}
      onApply={(item) => {
        openDoc(structuredClone(item.data));
        startScreen.start();
      }}
      blank={{ label: S.start.blank, onSelect: startScreen.start }}
      onOpenFile={onOpenFile}
      resume={previous ? { savedAt: previous.savedAt, onResume: startScreen.resume } : null}
    />
  );
}
