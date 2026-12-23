/** 分級表製作：拖曳排級、匯出圖片。規格：docs/refactor/specs/tier-list.md */
import { Plus } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { addImageFiles, useAssetBitmaps } from '@/core/assets';
import { Button, Field, Section, Segmented, Tabs, TextArea, TextOutputPanel } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { ImageDrop } from '@/ui/ImageDrop';
import { PickList, pickedIndex } from '@/ui/PickList';
import { useToast } from '@/ui/Toast';
import { tierPicture } from './art';
import { Board } from './Board';
import {
  assets,
  type Item,
  imageIds,
  listText,
  MAX_ITEMS,
  MAX_TIERS,
  newItem,
  newTier,
  type Tier,
  type TierDoc,
  tool,
} from './model';
import { S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);

function ItemsTab({ id, setId }: { id: string | null; setId: (id: string | null) => void }) {
  const [text, setText] = useState('');
  const toast = useToast();
  const items = tool.use((d) => d.items);
  const names = text
    .split('\n')
    .map((t) => t.trim().slice(0, 24))
    .filter(Boolean);
  const room = MAX_ITEMS - items.length;
  const i = items.findIndex((x) => x.id === id);
  const picked = items[i];
  const on = <K extends keyof Item>(k: K) => ({
    get: (d: TierDoc) => (d.items[i] ?? newItem())[k],
    set: (d: TierDoc, v: Item[K]) => {
      const x = d.items[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="加東西" persistKey="tier-list:add">
        <Field label="一行一個" hint={`最多 ${MAX_ITEMS} 個，還能加 ${room} 個。`}>
          <TextArea
            rows={4}
            value={text}
            placeholder={'深潛者\n修格斯\n鄰居的狗'}
            data-testid="tier-add"
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
        <Button
          icon={<Plus />}
          variant="primary"
          disabled={!names.length || !room}
          onClick={() => {
            tool.edit((d) => {
              d.items.push(...names.slice(0, room).map((t) => newItem(t)));
            });
            setText('');
          }}
        >
          加這 {Math.min(names.length, room)} 個
        </Button>
        <ImageDrop
          library="item"
          label="拖放或貼上圖片"
          hint="可以一次很多張，檔名會變成名字。"
          compact
          multiple
          onFiles={async (list) => {
            const { loaded, failed } = await addImageFiles(assets, list.slice(0, room), {
              maxSide: 480,
            });
            tool.edit((d) => {
              for (const l of loaded)
                d.items.push(newItem(l.file.name.replace(/\.[^.]+$/, '').slice(0, 24), l.ref));
            });
            if (failed.length) toast({ title: `讀不了 ${failed.length} 張圖`, tone: 'danger' });
          }}
        />
      </Section>
      {picked ? (
        <Section title="選取的東西" persistKey="tier-list:item">
          <F.Text label="名字" maxLength={24} testId="tier-name" {...on('text')} />
          {picked.image ? null : <F.Color label="底色" {...on('color')} />}
          <Button
            onClick={() => {
              tool.edit((d) => {
                d.items = d.items.filter((x) => x.id !== picked.id);
              });
              setId(null);
            }}
          >
            拿掉「{picked.text.trim() || '這個'}」
          </Button>
        </Section>
      ) : (
        <p className="m-0 text-sm text-muted">在右邊點一個東西，就能改名字和顏色。</p>
      )}
    </div>
  );
}
function TiersTab() {
  const tiers = tool.use((d) => d.tiers);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(tiers, id);
  const on = <K extends keyof Tier>(k: K) => ({
    get: (d: TierDoc) => (d.tiers[i] ?? newTier(0))[k],
    set: (d: TierDoc, v: Tier[K]) => {
      const x = d.tiers[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="級別" persistKey="tier-list:tiers">
        <PickList
          aria-label="級別"
          items={tiers}
          selectedId={tiers[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) =>
            tool.edit((d) => {
              fn(d.tiers);
              /* 那一級被拿掉了：裡面的東西回到「還沒排」 */
              for (const x of d.items)
                if (x.tier && !d.tiers.some((t) => t.id === x.tier)) x.tier = null;
            })
          }
          create={() => newTier(tiers.length)}
          name={(t) => t.name.trim() || '（沒有名字）'}
          max={MAX_TIERS}
          min={1}
          addLabel="加一級"
          removeLabel="拿掉這級"
        />
        <F.Text label="名字" maxLength={16} {...on('name')} />
        <F.Color label="顏色" {...on('color')} />
      </Section>
      <Section title="外觀" persistKey="tier-list:look">
        <F.Text label="標題" maxLength={60} {...F.on('title')} />
        <F.Text label="右下角的字" maxLength={60} {...F.on('footer')} />
        <F.Slide label="每格多大" unit="px" min={64} max={180} step={4} {...F.on('size')} />
        <F.Switch label="圖片上寫名字" {...F.on('captions')} />
        <F.Switch label="深色底" {...F.on('dark')} />
      </Section>
    </div>
  );
}
export function App() {
  useAssetCleanup(tool, assets, imageIds);
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const [id, setId] = useState<string | null>(null);
  const [view, setView] = useState<'edit' | 'picture'>('edit');
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(live).filter((x): x is string => !!x),
  );
  const picture = useMemo(() => tierPicture(d, bitmaps), [d, bitmaps]);
  const name = d.title.trim() || S.name;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="items"
          items={[
            { value: 'items', label: '東西', content: <ItemsTab id={id} setId={setId} /> },
            { value: 'tiers', label: '級別與外觀', content: <TiersTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <PictureExport current={{ name, picture }} />
                  <TextOutputPanel title="文字版" text={listText(d)} />
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented
            aria-label="預覽"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'edit', label: '排' },
              { value: 'picture', label: '匯出的圖' },
            ]}
          />
          {view === 'edit' ? (
            <Board doc={live} srcOf={(x) => bitmaps.get(x)} selected={id} onSelect={setId} />
          ) : (
            <PictureStage picture={picture} label="分級表預覽" testId="tier-canvas" />
          )}
        </div>
      }
    />
  );
}
