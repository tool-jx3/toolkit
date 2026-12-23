import { Copy, Plus, X } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { celFrames, effectName, FPS, isLoop, isWipe } from '@/core/sakugafx';
import { Button, IconButton, LayerList, Section } from '@/ui';
import { posterOf } from './draw';
import {
  addLayer,
  inDuo,
  layerOf,
  MAX_LAPS,
  MAX_LAYERS,
  MAX_START,
  posterFrame,
  recipeName,
  tool,
} from './model';
import { F, type Focus } from './shared';

const seconds = (frames: number) => `${(frames / FPS).toFixed(2).replace(/\.?0+$/, '')} 秒`;
export function LayerTab({ focus }: { focus: Focus }) {
  const { id } = focus;
  const layers = tool.use((d) => d.layers);
  const duo = tool.use((d) => d.duo);
  const later = useDeferredValue(layers);
  const posters = useMemo(
    () =>
      new Map(
        later.map((l) => {
          const alone = [{ ...l, recipe: inDuo(l.recipe, duo), start: 0, x: 0, y: 0, scale: 1 }];
          return [l.id, posterOf(alone, posterFrame(alone))];
        }),
      ),
    [later, duo],
  );
  const { recipe } = tool.use((d) => layerOf(d, id));
  const full = layers.length >= MAX_LAYERS;
  /* 清單的最上面＝畫面的最前面 */
  const at = (row: number) => layers.length - 1 - row;
  const add = (copy: boolean) => {
    /* 從存好的資料拿：正在修改的 d 是代理物件，不能直接複製 */
    const from = copy ? layerOf(tool.now(), id) : undefined;
    let next = id;
    tool.edit((d) => {
      next = addLayer(d, from);
    });
    focus.set(next);
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`圖層（${layers.length}／${MAX_LAYERS}）`} persistKey="sakuga-fx:layers">
        <LayerList
          aria-label="圖層"
          items={[...layers].reverse().map((l) => ({
            id: String(l.id),
            name: effectName(l.recipe.effect),
            thumbnail: posters.get(l.id) ?? null,
            meta: `${recipeName(l.recipe)}・第 ${l.start + 1}～${l.start + celFrames(l)} 格`,
          }))}
          selectedId={String(id)}
          onSelect={(v) => focus.set(Number(v))}
          thumbSize={{ width: 80, height: 45 }}
          moveButtons={{ up: '往前一層', down: '往後一層' }}
          onMoveStart={tool.gesture.begin}
          onMoveEnd={tool.gesture.commit}
          onMove={(from, to) =>
            tool.edit((d) => {
              const [l] = d.layers.splice(at(from), 1);
              if (l) d.layers.splice(at(to), 0, l);
            })
          }
          renderActions={(item) => (
            <IconButton
              size="sm"
              label={`拿掉：${item.name}`}
              icon={<X />}
              disabled={layers.length < 2}
              onClick={() => {
                const gone = Number(item.id);
                tool.edit((d) => {
                  d.layers = d.layers.filter((l) => l.id !== gone);
                });
                if (gone === id) focus.set(tool.now().layers.at(-1)!.id);
              }}
            />
          )}
        />
        <div className="flex flex-wrap gap-2">
          <Button disabled={full} onClick={() => add(false)}>
            <Plus className="size-4" aria-hidden="true" />
            加一層
          </Button>
          <Button disabled={full} onClick={() => add(true)}>
            <Copy className="size-4" aria-hidden="true" />
            複製這一層
          </Button>
        </div>
      </Section>
      <Section title={`這一層：${effectName(recipe.effect)}`} persistKey="sakuga-fx:place">
        <F.Slide
          label="從第幾格開始"
          hint={`每秒 ${FPS} 格。`}
          min={1}
          max={MAX_START + 1}
          unit="格"
          get={(d) => layerOf(d, id).start + 1}
          set={(d, v) => {
            layerOf(d, id).start = v - 1;
          }}
        />
        {isLoop(recipe.effect) && (
          <F.Slide
            label="重複幾輪"
            hint={`一輪 ${seconds(recipe.frames)}。`}
            min={1}
            max={MAX_LAPS}
            unit="輪"
            get={(d) => layerOf(d, id).laps}
            set={(d, v) => {
              layerOf(d, id).laps = v;
            }}
          />
        )}
        {!isWipe(recipe.effect) && (
          <>
            <F.Slide
              label="左右位置"
              min={-200}
              max={200}
              get={(d) => Math.round(layerOf(d, id).x * 100)}
              set={(d, v) => {
                layerOf(d, id).x = v / 100;
              }}
            />
            <F.Slide
              label="上下位置"
              min={-200}
              max={200}
              get={(d) => Math.round(layerOf(d, id).y * 100)}
              set={(d, v) => {
                layerOf(d, id).y = v / 100;
              }}
            />
            <F.Slide
              label="縮放"
              min={10}
              max={300}
              unit="%"
              get={(d) => Math.round(layerOf(d, id).scale * 100)}
              set={(d, v) => {
                layerOf(d, id).scale = v / 100;
              }}
            />
          </>
        )}
      </Section>
    </div>
  );
}
