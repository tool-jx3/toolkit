/** 一次加很多頁、從 CCFOLIA 的角色建立 */
import { useMemo, useState } from 'react';
import { parseCharacterClipboard } from '@/ccfolia';
import { splitJson } from '@/tools/pc-roster/read';
import { Button, Dialog, Field, Select, TextArea, Toggle, useToast } from '@/ui';
import {
  cleanTitle,
  findTitle,
  KIND_NAMES,
  KINDS,
  type Kind,
  MAX,
  newPage,
  type Page,
  titleKey,
} from './model';
import { pageFromCcfolia } from './share';
import { goTo, tool } from './store';

/** 名字和現有的頁一樣時，後面加編號 */
function unique(page: Page, used: Set<string>): Page {
  let title = page.title;
  for (let n = 2; used.has(titleKey(title)); n++) title = `${page.title} ${n}`;
  used.add(titleKey(title));
  return { ...page, title };
}
/** 加進來；傳回加了幾頁 */
export function addPages(list: readonly Page[]): number {
  const { pages } = tool.now();
  const used = new Set(pages.map((x) => titleKey(x.title)));
  const made = list.slice(0, MAX.pages - pages.length).map((x) => unique(x, used));
  if (!made.length) return 0;
  tool.edit((d) => {
    d.pages.push(...made);
  });
  goTo(`p:${made[0]?.id}`);
  return made.length;
}

export function ManyDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [text, setText] = useState('');
  const [kind, setKind] = useState<Kind>('chara');
  const [fields, setFields] = useState(true);
  const pages = tool.use((d) => d.pages);
  const names = [
    ...new Map(
      text
        .split('\n')
        .map((l) => cleanTitle(l).trim())
        .filter(Boolean)
        .map((l) => [titleKey(l), l]),
    ).values(),
  ];
  const fresh = names.filter((n) => !findTitle(pages, n));
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title="一次加很多頁"
      description="一行一個名字。已經有的頁會跳過。"
      footer={
        <Button
          variant="primary"
          disabled={!fresh.length}
          onClick={() => {
            const n = addPages(fresh.map((t) => newPage(t, kind, !fields)));
            toast({ title: `加了 ${n} 頁`, tone: 'success' });
            setText('');
            onClose();
          }}
        >
          {fresh.length ? `加 ${fresh.length} 頁` : '加進來'}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label="名字">
          <TextArea
            rows={8}
            value={text}
            placeholder={'林小滿\n陳以寧\n老師'}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
        <Field label="分類">
          <Select
            value={kind}
            onValueChange={setKind}
            options={KINDS.map((k) => ({ value: k, label: KIND_NAMES[k] }))}
          />
        </Field>
        <Field label="放進這一類常用的欄位與標題" layout="inline">
          <Toggle checked={fields} onCheckedChange={setFields} />
        </Field>
      </div>
    </Dialog>
  );
}

export function CcfoliaDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [text, setText] = useState('');
  const people = useMemo(
    () =>
      splitJson(text).flatMap((t) => {
        const r = parseCharacterClipboard(t);
        return r.ok ? [r.character] : [];
      }),
    [text],
  );
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title="從 CCFOLIA 的角色建立"
      description="在 CCFOLIA 的角色按右鍵選「複製」，貼到這裡。可以一次貼好幾個。"
      footer={
        <Button
          variant="primary"
          disabled={!people.length}
          onClick={() => {
            const n = addPages(people.map(pageFromCcfolia));
            toast({ title: `加了 ${n} 個角色`, tone: 'success' });
            setText('');
            onClose();
          }}
        >
          {people.length ? `加 ${people.length} 個角色` : '加進來'}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <Field
          label="角色資料"
          error={
            text.trim() && !people.length
              ? '讀不到角色。請確認貼的是 CCFOLIA 複製出來的資料。'
              : null
          }
        >
          <TextArea
            rows={8}
            value={text}
            placeholder={'{"kind":"character","data":{…}}'}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
        {people.length ? (
          <p className="m-0 text-sm">讀到：{people.map((c) => c.name || '沒有名字').join('、')}</p>
        ) : null}
        <p className="m-0 text-xs text-muted">
          狀態放進資料表，參數變成能力圖，備註放進內文。圖片要自己放。
        </p>
      </div>
    </Dialog>
  );
}
