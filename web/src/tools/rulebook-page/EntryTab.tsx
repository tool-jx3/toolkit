/** 職業：清單、文字、能力值、立繪 */
import { Copy, RotateCcw } from 'lucide-react';
import { Button, Field, Section } from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList } from '@/ui/PickList';
import { F, onEntry } from './fields';
import {
  assets,
  copyEntry,
  type Entry,
  MAX_ENTRIES,
  makeEntry,
  type RuleDoc,
  type SampleId,
  tool,
} from './model';
import { keysOf, LAYOUTS, type LayoutId } from './parts';

export function EntryTab({
  entryId,
  onEntry: select,
}: {
  entryId: string;
  onEntry: (id: string) => void;
}) {
  const entries = tool.use((d) => d.entries);
  const intro = tool.use((d) => d.words.intro);
  const e = entries.find((x) => x.id === entryId);
  const on = onEntry(entryId);
  const edit = (fn: (e: Entry, d: RuleDoc) => void) =>
    tool.edit((d) => {
      const x = d.entries.find((v) => v.id === entryId);
      if (x) fn(x, d);
    });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="職業清單" persistKey="rulebook-page:entries">
        <PickList
          aria-label="職業"
          data-testid="rule-entries"
          items={entries}
          selectedId={entryId}
          onSelect={select}
          onItems={(fn) => tool.edit((d) => fn(d.entries))}
          create={makeEntry}
          name={(x) => x.name || '沒有名字'}
          meta={(x) => `${x.skills.length} 個技能`}
          max={MAX_ENTRIES}
          addLabel="加一個職業"
          removeLabel="刪掉選取的"
          empty="還沒有職業。"
        />
        {e && (
          <Button
            size="sm"
            icon={<Copy />}
            disabled={entries.length >= MAX_ENTRIES}
            onClick={() => {
              const c = copyEntry(e);
              tool.edit((d) => {
                d.entries.splice(entries.indexOf(e) + 1, 0, c);
              });
              select(c.id);
            }}
          >
            複製這個職業
          </Button>
        )}
      </Section>
      {e && (
        <>
          <Section title="文字" persistKey="rulebook-page:text">
            <F.Text label="名字" maxLength={24} testId="rule-name" {...on('name')} />
            <F.Text label="外文名" maxLength={40} {...on('latin')} />
            <F.Text label="一句話" maxLength={60} {...on('tagline')} />
            <F.Text
              label="介紹"
              hint="前後加兩個星號會變粗：**重點**。"
              rows={7}
              maxLength={3000}
              testId="rule-intro"
              {...on('intro')}
            />
            <F.Text
              label="介紹的標題"
              hint={`空著就是「${e.name || '名字'}${intro ? `的${intro}` : ''}」。`}
              maxLength={30}
              {...on('introTitle')}
            />
            <F.Text
              label="能力值"
              hint="一行一個，寫成「體力 9」，最多 12 行。"
              rows={4}
              maxLength={400}
              testId="rule-stats"
              {...on('stats')}
            />
            <F.Text
              label="分類"
              hint="印在側邊。空著就用「紙張」裡設定的。"
              maxLength={12}
              {...on('category')}
            />
          </Section>
          <Section title="立繪" persistKey="rulebook-page:portrait">
            <DocImage
              cutout
              assets={assets}
              value={e.image}
              maxSide={2200}
              label="拖放或貼上去背的立繪"
              onChange={(v) =>
                edit((x) => {
                  x.image = v;
                  if (v) Object.assign(x, { px: 0, py: 0, scale: 100 });
                })
              }
            />
            {!e.image && (
              <F.Pick<SampleId | 'none'>
                label="範例立繪"
                hint="本站零件拼的圖，可以自由使用。"
                get={(d) => (d.entries.find((x) => x.id === entryId)?.sample || 'none') as SampleId}
                set={(d, v) => {
                  const x = d.entries.find((o) => o.id === entryId);
                  if (x) x.sample = v === 'none' ? '' : v;
                }}
                options={[
                  { value: 'none', label: '不放' },
                  { value: 'lamp', label: '帽子與熱茶' },
                  { value: 'bone', label: '兜帽與手套' },
                  { value: 'bell', label: '報童帽與辮子' },
                  { value: 'tide', label: '髮簪與魚鰭耳' },
                ]}
              />
            )}
            {(e.image || e.sample || e.emblem) && (
              <>
                <F.Slide
                  label="大小"
                  hint="位置直接在頁面上拖曳。"
                  min={20}
                  max={400}
                  unit="%"
                  {...on('scale')}
                />
                <F.Switch label="左右翻" {...on('flip')} />
              </>
            )}
            <Field label="紋章" hint="沒有立繪時代替立繪；有些風格會印在立繪後面。">
              <EmblemPicker
                none="沒有"
                value={e.emblem || null}
                onChange={(v) =>
                  edit((x) => {
                    x.emblem = v ?? '';
                  })
                }
              />
            </Field>
            <Button
              size="sm"
              icon={<RotateCcw />}
              disabled={!e.px && !e.py && !e.tx && !e.ty && e.scale === 100}
              onClick={() =>
                edit((x) => {
                  Object.assign(x, { px: 0, py: 0, tx: 0, ty: 0, scale: 100 });
                })
              }
            >
              立繪和名字放回原位
            </Button>
          </Section>
          <Section
            title="只有這個職業換版面"
            persistKey="rulebook-page:own-layout"
            defaultOpen={false}
          >
            <F.Pick<LayoutId | 'all'>
              label="版面"
              get={(d) => (d.entries.find((x) => x.id === entryId)?.layout || 'all') as LayoutId}
              set={(d, v) => {
                const x = d.entries.find((o) => o.id === entryId);
                if (x) x.layout = v === 'all' ? '' : v;
              }}
              options={[
                { value: 'all', label: '和其他職業一樣' },
                ...keysOf(LAYOUTS).map((value) => ({ value, label: LAYOUTS[value] })),
              ]}
            />
          </Section>
        </>
      )}
    </div>
  );
}
