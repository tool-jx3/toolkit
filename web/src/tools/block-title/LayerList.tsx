/** 每一段字、每一個圖案的清單；每個分頁上面都有，隨時可以換一段來改。 */
import { Copy, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/ui';
import { PickList } from '@/ui/PickList';
import { change, usePicked } from './bind';
import { layerName } from './layerName';
import { type LayerDoc, layerFrom, MAX_LAYERS, newId, type TitleDoc, tool } from './model';
import { patchView } from './session';
import { PLACE_LABEL } from './strings';

/** 新的一段用哪種材質：照順序挑一種還沒用過的 */
const NEXT = ['gold', 'ice', 'crystal', 'gradient', 'iron', 'leaf'] as const;
export function newText(d: Pick<TitleDoc, 'layers'>): LayerDoc {
  const has = d.layers.some((l) => l.kind === 'text' && l.place === 'main');
  const used = new Set(d.layers.map((l) => l.tex));
  return layerFrom({
    text: has ? '副標' : '標題',
    place: has ? 'sub' : 'main',
    tex: NEXT.find((t) => !used.has(t)) ?? 'gold',
  });
}
const copyOf = (l: LayerDoc): LayerDoc => {
  const c = structuredClone(l);
  return {
    ...c,
    id: newId('l'),
    finish: c.finish.map((f) => ({ ...f, id: newId('f') })),
    ...(l.kind === 'shape' || l.place === 'free' ? { x: l.x + 20, y: l.y - 20 } : {}),
  };
};
export function LayerList({ tools = false }: { tools?: boolean }) {
  const layers = tool.use((d) => d.layers);
  const l = usePicked();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <PickList<LayerDoc>
        aria-label="標題的每一段"
        items={layers}
        selectedId={l?.id ?? null}
        onSelect={(id) => patchView({ layer: id })}
        onItems={(fn) => tool.edit((d) => fn(d.layers))}
        create={() => newText(tool.now())}
        name={(v) => (v.hidden ? `${layerName(v)}（隱藏）` : layerName(v))}
        meta={(v) => (v.kind === 'text' ? PLACE_LABEL[v.place] : '圖案')}
        max={MAX_LAYERS}
        min={1}
        addLabel="加一段字"
        removeLabel="刪掉選取的"
        data-testid="layer-list"
      />
      {tools && l && (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            icon={l.hidden ? <Eye /> : <EyeOff />}
            onClick={() =>
              change((v) => {
                v.hidden = !v.hidden;
              })
            }
          >
            {l.hidden ? '顯示出來' : '先隱藏'}
          </Button>
          <Button
            size="sm"
            icon={<Copy />}
            disabled={layers.length >= MAX_LAYERS}
            onClick={() => {
              const c = copyOf(l);
              tool.edit((d) => {
                d.layers.splice(d.layers.findIndex((v) => v.id === l.id) + 1, 0, c);
              });
              patchView({ layer: c.id });
            }}
          >
            複製一份
          </Button>
        </div>
      )}
    </div>
  );
}
