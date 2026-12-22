/** 換成範例：本站自己寫的虛構的團與空白的一份（縮圖就是開場的畫面） */
import { Dialog, TemplateGallery, type TemplateItem, useToast } from '@/ui';
import { type Pack, specOf } from './model';
import { SceneThumb } from './SceneThumb';
import { SAMPLES } from './samples';
import { usePack } from './store';
import { S } from './strings';

const CARDS: readonly TemplateItem<Pack>[] = SAMPLES.map((x) => ({
  id: x.id,
  name: x.name,
  description: x.description,
  thumbnail: <SceneThumb spec={specOf(x.pack, 'opening')} />,
  data: x.pack,
}));

export function ExamplesDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const toast = useToast();
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={S.examples.title}
      description={S.examples.lead}
      size="lg"
    >
      <TemplateGallery<Pack>
        aria-label={S.examples.title}
        templates={CARDS}
        filter={false}
        confirm={S.examples.confirm}
        onApply={(t) => {
          usePack.getState().replace(t.data);
          onOpenChange(false);
          toast({ title: S.examples.applied(t.name), tone: 'success', replace: true });
        }}
      />
    </Dialog>
  );
}
