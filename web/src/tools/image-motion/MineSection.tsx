/** 「我的組合」：存現在的動作與效果、套用、改名、刪除、存成檔案、讀回來 */
import { Download, FolderOpen } from 'lucide-react';
import { useMemo } from 'react';
import { downloadText, fileNameWithExt, pickFiles } from '@/core/files';
import { Button, IconButton, Section, useToast } from '@/ui';
import { ItemListEditor } from '@/ui/ItemListEditor';
import { LoopThumb } from '@/ui/ThumbChoice';
import {
  MINE_MAX,
  type MySet,
  mineFile,
  readMine,
  removeMine,
  renameMine,
  saveMine,
  useMine,
} from './mine';
import { type MotionDoc, tool } from './model';
import { applyPart, type Part, partPatch } from './presets';
import type { ThumbPaint } from './scene';
import { EFFECT_LABEL, IN_LABEL, MOTION_LABEL, OUT_LABEL } from './strings';

/** 用了什麼，一行字 */
function gist(p: Part): string {
  const list = [
    ...(p.motions ?? []).map((v) => MOTION_LABEL[v.id]),
    ...(p.effects ?? []).filter((v) => v.on).map((v) => EFFECT_LABEL[v.id]),
    p.inKind && p.inKind !== 'none' ? `登場：${IN_LABEL[p.inKind]}` : '',
    p.outKind && p.outKind !== 'none' ? `退場：${OUT_LABEL[p.outKind]}` : '',
  ].filter(Boolean);
  return list.join('、') || '靜止';
}
/** 新的組合先用第一個動作或效果當名稱 */
const firstName = (d: MotionDoc): string => gist(d).split('、')[0] ?? '';

function Thumb({ set, painter }: { set: MySet; painter: Painter }) {
  const draw = useMemo(() => {
    const paint = painter(() => partPatch(set.part));
    return (ctx: CanvasRenderingContext2D, t: number) => paint(ctx, 'mine', t);
  }, [set.part, painter]);
  return (
    <LoopThumb
      draw={draw}
      width={96}
      height={72}
      playing={false}
      stillTime={0.62}
      period={2}
      className="w-16 rounded-sm"
    />
  );
}
export type Painter = (patch: () => Partial<MotionDoc>) => ThumbPaint<'mine'>;

export function MineSection({ painter }: { painter: Painter }) {
  const items = useMine((s) => s.data.items);
  const toast = useToast();
  const save = (list: readonly MySet[]) =>
    downloadText(
      mineFile(list),
      fileNameWithExt(list.length === 1 ? list[0]?.name || '我的組合' : '我的動態組合', 'json', {
        fallback: 'image-motion',
      }),
      'application/json;charset=utf-8',
    );
  const read = async () => {
    const [file] = await pickFiles({ accept: '.json,application/json' });
    if (!file) return;
    const r = readMine(await file.text());
    if (!r)
      toast({
        title: '讀不懂這個檔案',
        description: '要用這裡存出來的組合檔。',
        tone: 'danger',
      });
    else
      toast({
        title: r.added ? `加進 ${r.added} 組` : '沒有加進來',
        description: r.dropped ? `最多存 ${MINE_MAX} 組，有 ${r.dropped} 組放不下。` : undefined,
        tone: r.dropped ? 'warning' : 'success',
      });
  };
  return (
    <Section
      title="我的組合"
      persistKey="image-motion:mine"
      description="把現在的動作、效果、登場與退場存起來，換一張圖也能用。只存在這個瀏覽器。"
    >
      <ItemListEditor<MySet>
        aria-label="我的組合"
        items={items}
        getId={(v) => v.id}
        getName={(v) => v.name}
        emptyText="還沒有存過。"
        addLabel="存下現在的組合"
        onAdd={() => {
          const d = tool.now();
          if (!saveMine(d, firstName(d)))
            toast({ title: `最多存 ${MINE_MAX} 組，先刪掉幾組。`, tone: 'warning' });
        }}
        onRename={renameMine}
        onRemove={removeMine}
        confirmRemove={(v) => ({
          title: `要刪掉「${v.name || '未命名'}」嗎？`,
          description: '刪掉就找不回來了。',
        })}
        renderLeading={(v) => <Thumb set={v} painter={painter} />}
        renderMeta={(v) => <span className="block truncate">{gist(v.part)}</span>}
        renderActions={(v) => (
          <>
            <Button
              size="sm"
              aria-label={`套用「${v.name || '未命名'}」`}
              onClick={() => tool.edit((d) => applyPart(d, v.part))}
            >
              套用
            </Button>
            <IconButton
              size="sm"
              icon={<Download />}
              label={`把「${v.name || '未命名'}」存成檔案`}
              onClick={() => save([v])}
            />
          </>
        )}
      />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" icon={<FolderOpen />} onClick={() => void read()}>
          讀組合檔
        </Button>
        {items.length > 1 && (
          <Button size="sm" icon={<Download />} onClick={() => save(items)}>
            全部存成一個檔案
          </Button>
        )}
      </div>
    </Section>
  );
}
