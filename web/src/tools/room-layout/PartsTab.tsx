/**
 * 「部件」分頁（規格 F40～F49）：內建部件 9 種、加入圖片（也可以拖進視窗、貼上）。
 */
import { ImagePlus } from 'lucide-react';
import { pickFiles } from '@/core/files';
import { Button, cn, Section, useToast } from '@/ui';
import { MyPicsButton } from '@/ui/MyPicsButton';
import { addPart } from './actions';
import { type AddImagesResult, addImagesFromFiles } from './imageActions';
import { IMAGE_ACCEPT } from './images';
import { ITEM_MAX } from './model';
import { PART_KINDS } from './parts';
import { S } from './strings';

/** 加圖之後的通知 */
export function imagesToast(r: AddImagesResult): {
  title: string;
  description?: string;
  tone: 'success' | 'warning' | 'danger';
} {
  const lines = [
    r.apng ? S.toast.apngKept(r.apng) : null,
    r.failed.length ? S.toast.imagesFailed(r.failed.join('、')) : null,
    r.notImages ? S.toast.notImages : null,
    r.full ? S.toast.full : null,
    r.notPersisted ? S.project.notSaved : null,
  ].filter(Boolean) as string[];
  if (!r.added)
    return {
      title: lines[0] ?? S.toast.notImages,
      description: lines.slice(1).join('\n') || undefined,
      tone: 'danger',
    };
  return {
    title: S.toast.imagesAdded(r.added),
    description: lines.join('\n') || undefined,
    tone: r.failed.length || r.notPersisted || r.full ? 'warning' : 'success',
  };
}

export function PartsTab() {
  const toast = useToast();
  /** picked：從「我的圖」選的 */
  const choose = async (picked?: File) => {
    const files = picked ? [picked] : await pickFiles({ accept: IMAGE_ACCEPT, multiple: true });
    if (!files.length) return;
    toast(imagesToast(await addImagesFromFiles(files)));
  };
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section
        title={S.parts.addTitle}
        persistKey="room-layout:parts"
        description={S.parts.addHint}
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PART_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              data-part={k}
              onClick={() => {
                if (!addPart(k)) toast({ title: S.parts.full(ITEM_MAX), tone: 'warning' });
              }}
              className={cn(
                'flex min-w-0 flex-col items-start gap-0.5 rounded-md border border-border bg-surface px-3 py-2 text-left focus-visible:focus-ring hover:bg-surface-3',
              )}
            >
              <span className="text-sm font-semibold text-fg">{S.parts.kinds[k].label}</span>
              <span className="text-xs text-muted">{S.parts.kinds[k].desc}</span>
            </button>
          ))}
        </div>
      </Section>
      <Section
        title={S.parts.imagesTitle}
        persistKey="room-layout:images"
        description={S.parts.imagesHint}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" icon={<ImagePlus />} onClick={() => void choose()}>
            {S.parts.chooseImages}
          </Button>
          <MyPicsButton accept={IMAGE_ACCEPT} multiple onFile={(f) => void choose(f)} />
        </div>
      </Section>
    </div>
  );
}
