/**
 * 放一題謎題的欄位（2026-12-25，遊戲書、ink 分支劇情）：收各謎題工具下載的「給玩家的 HTML」，
 * 按過下載的直接從「我的謎題」選。HTML 存進 `assets`，文件裡記 `PuzzleRef`；玩的時候用 `@/core/interactive/puzzleFrame`。
 *
 *   <PuzzleField assets={assets} value={part.puzzle} onChange={(v) => …} />
 *   const htmls = usePuzzleHtml(assets, ids);   // id → HTML，交給 playPuzzle()
 */
import { Puzzle, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AssetStore } from '@/core/assets';
import { hasSolved } from '@/core/interactive/puzzleFrame';
import { Button } from './Button';
import { Field } from './Field';
import { FileDrop } from './ImageDrop';
import type { PuzzleRef } from './puzzleRef';
import { useToast } from './Toast';
import { Toggle } from './Toggle';

const MAX_BYTES = 8 * 1024 * 1024;

export function PuzzleField({
  assets,
  value,
  onChange,
}: {
  assets: AssetStore;
  value: PuzzleRef | null;
  onChange: (v: PuzzleRef | null) => void;
}) {
  const toast = useToast();
  const load = async ([file]: File[]) => {
    if (!file) return;
    if (file.size > MAX_BYTES) {
      toast({ title: '這個檔案太大了', description: '謎題最大 8 MB。', tone: 'danger' });
      return;
    }
    const html = await file.text();
    if (!/<script/i.test(html)) {
      toast({
        title: '這不是給玩家玩的謎題',
        description: '請放謎題工具「玩家的 HTML」下載的檔案。',
        tone: 'danger',
      });
      return;
    }
    const { id } = await assets.add(new Blob([html], { type: 'text/html' }));
    const gate = hasSolved(html);
    onChange({ id, name: file.name.replace(/\.html?$/i, '').slice(0, 80), gate });
    if (!gate)
      toast({
        title: '放進來了，但不會擋路',
        description: '這一份沒有「解開了」的時候，當成道具給玩家看。',
        tone: 'warning',
      });
  };
  if (!value)
    return (
      <FileDrop
        accept=".html,.htm,text/html"
        mineFiles="puzzle"
        onFiles={(f) => void load(f)}
        paste="focus"
        compact
        icon={<Puzzle />}
        label="把謎題的 HTML 拖到這裡"
        buttonLabel="選擇謎題"
        hint="滑塊、密碼鎖、拆彈、管線、迷宮等工具的「玩家的 HTML」，下載過的在「我的謎題」。"
        aria-label="把謎題的 HTML 拖到這裡"
      />
    );
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="puzzle-field">
      <div className="flex min-w-0 items-center gap-2 rounded-md border border-border bg-surface-2 px-2.5 py-1.5">
        <Puzzle aria-hidden className="size-4 shrink-0 text-muted" />
        <span className="min-w-0 flex-1 truncate text-sm">{value.name}</span>
        <Button size="sm" variant="ghost" icon={<Trash2 />} onClick={() => onChange(null)}>
          拿掉
        </Button>
      </div>
      <Field label="解開才能往下走" layout="inline">
        <Toggle checked={value.gate} onCheckedChange={(gate) => onChange({ ...value, gate })} />
      </Field>
    </div>
  );
}

/** 讀出用到的謎題（試玩用；匯出時用 `readPuzzles` 直接讀） */
export function usePuzzleHtml(
  assets: AssetStore,
  ids: readonly (string | undefined)[],
): ReadonlyMap<string, string> {
  const key = [...new Set(ids.filter(Boolean))].join('|');
  const [map, setMap] = useState<ReadonlyMap<string, string>>(new Map());
  useEffect(() => {
    let on = true;
    void readPuzzles(assets, key ? key.split('|') : []).then((m) => {
      if (on && (m.size || key === '')) setMap((old) => (old.size || m.size ? m : old));
    });
    return () => {
      on = false;
    };
  }, [assets, key]);
  return map;
}
export async function readPuzzles(
  assets: AssetStore,
  ids: readonly (string | undefined)[],
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const id of new Set(ids)) {
    const blob = id ? await assets.get(id) : null;
    if (id && blob) out.set(id, await blob.text());
  }
  return out;
}
