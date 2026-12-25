/** 角色名冊：把自己的探索者排在一起比能力值與身高。規格：docs/refactor/specs/pc-roster.md */

import { FileDown } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { addImageFile, useAssetBitmaps } from '@/core/assets';
import { toCsv } from '@/core/csv';
import { decodeText, downloadBlob, safeFileName } from '@/core/files';
import type { Bitmap } from '@/core/vector/kit';
import { Button, Checkbox, Field, FileDrop, Section, TextArea, useToast } from '@/ui';
import { CharacterPickButton } from '@/ui/CharacterPickButton';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { OptionalNumberInput } from '@/ui/OptionalNumberInput';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { bestPicture, heightPicture, listOf, radarPicture, rankPicture, tablePicture } from './art';
import {
  assets,
  BODIES,
  blankPc,
  imageIds,
  MAX_PEOPLE,
  type Pc,
  pcFrom,
  type RosterDoc,
  TOOL_ID,
  tool,
  UNITS,
} from './model';
import { readAny, rowsOf } from './read';
import { KEYS, SORT_KEYS, type SortKey } from './stats';
import { BODY_LABEL, KEY_LABEL, S, UNIT_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const sortOptions = SORT_KEYS.map((value) => ({ value, label: KEY_LABEL[value] }));

function ReadTab() {
  const toast = useToast();
  const [text, setText] = useState('');
  const load = (t: string) => {
    const now = tool.now().people.length;
    const { people, bad } = readAny(t, now);
    if (!people.length) {
      toast({
        title: '沒有讀到角色',
        description: '要貼 CCFOLIA 複製的角色，或第一列有「名字」的表格。',
        tone: 'warning',
      });
      return false;
    }
    const room = MAX_PEOPLE - now;
    tool.edit((d) => {
      d.people.push(...people.slice(0, room).map((p): Pc => ({ ...p, image: null, body: 'coat' })));
    });
    const more = [
      people.length > room ? `最多 ${MAX_PEOPLE} 人，後面的沒有放進來。` : '',
      bad ? `有 ${bad} 段看不懂，跳過了。` : '',
    ].join('');
    toast({
      title: `讀進 ${Math.min(room, people.length)} 個角色`,
      description: more || undefined,
      tone: more ? 'warning' : 'success',
    });
    return true;
  };
  return (
    <Section title="讀進來" persistKey="pc-roster:read">
      <Field label="貼上角色" hint="CCFOLIA 的角色可以一次貼很多個；也可以從試算表複製貼上。">
        <TextArea
          rows={6}
          value={text}
          data-testid="roster-paste"
          onChange={(e) => setText(e.target.value)}
        />
      </Field>
      <Button
        variant="primary"
        disabled={!text.trim()}
        onClick={() => {
          if (load(text)) setText('');
        }}
      >
        加進名冊
      </Button>
      <FileDrop
        label="或放檔案（CSV、TXT、JSON）"
        accept=".csv,.tsv,.txt,.json,text/*,application/json"
        multiple
        compact
        paste="off"
        onFiles={async (list) => {
          for (const f of list) load(decodeText(new Uint8Array(await f.arrayBuffer())).text);
        }}
      />
      <Button
        onClick={() =>
          tool.edit((d) => {
            d.people = [];
          })
        }
      >
        清空名冊
      </Button>
    </Section>
  );
}
function PeopleTab() {
  const people = tool.use((d) => d.people);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(people, id);
  const one = people[i];
  const on = <K extends keyof Pc>(k: K) => ({
    get: (d: RosterDoc) => (d.people[i] ?? blankPc())[k],
    set: (d: RosterDoc, v: Pc[K]) => {
      const p = d.people[i];
      if (p) p[k] = v;
    },
  });
  const change = (fn: (p: Pc) => void) =>
    tool.edit((d) => {
      const p = d.people[i];
      if (p) fn(p);
    });
  return (
    <Section title="角色" persistKey="pc-roster:people">
      <PickList
        aria-label="角色"
        items={people}
        selectedId={one?.id ?? null}
        onSelect={setId}
        onItems={(fn) => tool.edit((d) => fn(d.people))}
        create={blankPc}
        name={(p) => p.name.trim() || '沒有名字'}
        meta={(p) => p.job}
        max={MAX_PEOPLE}
        addLabel="加一個"
        removeLabel="拿掉這個"
        empty="名冊是空的。"
      />
      <CharacterPickButton
        tool={TOOL_ID}
        fills="名字、立繪、職業、年齡、身高、代表色與能力值"
        multiple
        disabled={people.length >= MAX_PEOPLE}
        onPick={async (who, file) => {
          const image = file ? (await addImageFile(assets, file, { maxSide: 1200 })).ref : null;
          const made = pcFrom(who, image);
          tool.edit((d) => {
            if (d.people.length < MAX_PEOPLE) d.people.push(made);
          });
          setId(made.id);
        }}
      />
      {one ? (
        <>
          <F.Text label="名字" maxLength={40} {...on('name')} />
          <F.Text label="職業" maxLength={20} {...on('job')} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="年齡">
              <OptionalNumberInput
                value={one.age}
                min={0}
                max={99999}
                onChange={(v) =>
                  change((p) => {
                    p.age = v;
                  })
                }
              />
            </Field>
            <Field label="身高（公分）">
              <OptionalNumberInput
                value={one.height}
                min={0}
                max={9999}
                step={0.1}
                onChange={(v) =>
                  change((p) => {
                    p.height = v;
                  })
                }
              />
            </Field>
          </div>
          <F.Seg
            label="能力值是"
            {...on('edition')}
            options={[
              { value: '7', label: '七版（15～90）' },
              { value: '6', label: '六版（3～18）' },
            ]}
          />
          <div className="grid grid-cols-3 gap-3">
            {KEYS.map((k) => (
              <Field key={k} label={k}>
                <OptionalNumberInput
                  value={one.values[k] ?? null}
                  min={0}
                  max={9999}
                  onChange={(v) =>
                    change((p) => {
                      if (v === null) delete p.values[k];
                      else p.values[k] = v;
                    })
                  }
                />
              </Field>
            ))}
          </div>
          <F.Color label="代表色" {...on('color')} />
          <F.Seg
            label="沒有圖時的小人"
            {...on('body')}
            options={BODIES.map((v) => ({ value: v, label: BODY_LABEL[v] }))}
          />
          <Field label="立繪或頭像">
            <DocImage
              cutout
              assets={assets}
              value={one.image}
              maxSide={1200}
              onChange={(v) =>
                change((p) => {
                  p.image = v;
                })
              }
            />
          </Field>
        </>
      ) : null}
    </Section>
  );
}
function CompareTab() {
  const people = tool.use((d) => d.people);
  const picked = tool.use((d) => d.picked);
  const cols = tool.use((d) => d.cols);
  const sort = tool.use((d) => d.sort);
  const here = picked.filter((id) => people.some((p) => p.id === id));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="一覽表" persistKey="pc-roster:table">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Pick<SortKey | 'none'>
          label="照什麼排"
          {...F.on('sort')}
          options={[{ value: 'none', label: '照名冊的順序' }, ...sortOptions]}
        />
        <F.Switch label="大的在前面" {...F.on('down')} disabled={sort === 'none'} />
        <F.Seg
          label="六版與七版"
          {...F.on('unit')}
          options={UNITS.map((v) => ({ value: v, label: UNIT_LABEL[v] }))}
        />
        <Field label="表上的欄位">
          <div className="grid grid-cols-3 gap-1">
            {SORT_KEYS.map((k) => (
              <Checkbox
                key={k}
                label={KEY_LABEL[k].split(' ')[0]}
                checked={cols.includes(k)}
                onCheckedChange={(on) =>
                  tool.edit((d) => {
                    d.cols = SORT_KEYS.filter((c) => (c === k ? on : d.cols.includes(c)));
                  })
                }
              />
            ))}
          </div>
        </Field>
        <F.Switch label="寫出職業" {...F.on('jobs')} />
      </Section>
      <Section title="排行與能力比較" persistKey="pc-roster:rank">
        <F.Pick<SortKey> label="排行看哪一項" {...F.on('rank')} options={sortOptions} />
        <Field label="能力比較的人" hint={`選 2～4 個；現在 ${here.length} 個。`}>
          <div className="flex max-h-60 flex-col gap-1 overflow-y-auto">
            {people.map((p) => (
              <Checkbox
                key={p.id}
                label={p.name.trim() || '沒有名字'}
                checked={here.includes(p.id)}
                disabled={here.length >= 4 && !here.includes(p.id)}
                onCheckedChange={(on) =>
                  tool.edit((d) => {
                    d.picked = on ? [...here, p.id] : here.filter((x) => x !== p.id);
                  })
                }
              />
            ))}
          </div>
        </Field>
      </Section>
      <Section title="顏色" persistKey="pc-roster:color">
        <F.Color label="強調色" {...F.on('accent')} />
        <F.Switch label="深色底" {...F.on('dark')} />
      </Section>
    </div>
  );
}
export function App() {
  const d: RosterDoc = useDeferredValue(usePictureDoc(tool));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const images = useMemo(
    () =>
      new Map<string, Bitmap>(
        [...bitmaps].map(([k, b]) => [k, { source: b, width: b.width, height: b.height }]),
      ),
    [bitmaps],
  );
  const views = useMemo(
    () => [
      { value: 'table', label: '一覽表', picture: () => tablePicture(d, images) },
      { value: 'height', label: '身高', picture: () => heightPicture(d, images) },
      { value: 'rank', label: '排行', picture: () => rankPicture(d, images) },
      { value: 'best', label: '各項第一名', picture: () => bestPicture(d, images) },
      { value: 'radar', label: '能力比較', picture: () => radarPicture(d, images) },
    ],
    [d, images],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="roster"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'read', label: '讀進來', content: <ReadTab /> },
        { value: 'people', label: '角色', content: <PeopleTab /> },
        { value: 'compare', label: '比較', content: <CompareTab /> },
      ]}
      views={views}
      files={files}
      output={
        <Section title="表格" persistKey="pc-roster:csv">
          <Button
            icon={<FileDown />}
            data-testid="roster-csv"
            onClick={() =>
              downloadBlob(
                new Blob([toCsv(rowsOf(listOf(tool.now())), { bom: true, guard: true })], {
                  type: 'text/csv;charset=utf-8',
                }),
                `${safeFileName(d.title.trim() || S.name)}.csv`,
              )
            }
          >
            下載 CSV
          </Button>
        </Section>
      }
    />
  );
}
