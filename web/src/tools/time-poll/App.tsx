/** 約團時段：列日期 → 傳連結給玩家勾 → 貼回回覆碼 → 看哪一段人最齊。規格：docs/refactor/specs/time-poll.md */
import { ClipboardPaste, Link, Plus, RotateCcw, Trash2, UserPlus } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { clearShareHash, shareTooLong } from '@/core/share';
import { useShareHash } from '@/core/share/react';
import {
  Button,
  Field,
  IconButton,
  Notice,
  Section,
  TextArea,
  TextInput,
  TextOutputPanel,
  ToolShell,
  useConfirm,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { ShareLinkDialog } from '@/ui/InteractiveHtmlDialog';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { heatPicture, peoplePicture } from './art';
import { DatePicker } from './DatePicker';
import { FormView } from './FormView';
import { MarkGrid } from './MarkGrid';
import { type PollDoc, samplePeople, TOOL_ID, today, tool } from './model';
import {
  encodeForm,
  FORM_MAX,
  findReplies,
  LEN,
  MAX_PEOPLE,
  MAX_SLOTS,
  merge,
  newId,
  type Person,
  ranked,
  readForm,
  scores,
} from './rules';
import { bestText, S, scoreNote, slotLabel, slotName } from './strings';

const F = createDocFields(tool);

function AskTab() {
  const d = tool.use((v) => v);
  const [open, setOpen] = useState(false);
  const url = useMemo(() => {
    if (!open || !d.formId) return null;
    const u = new URL(`${location.origin}${location.pathname}${location.search}`);
    u.hash = encodeForm(d).slice(1);
    return u.toString();
  }, [open, d]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="要問什麼" persistKey="time-poll:ask">
        <F.Text label="標題" maxLength={LEN.title} testId="poll-title" {...F.on('title')} />
        <F.Text label="給玩家的話" rows={2} maxLength={LEN.note} {...F.on('note')} />
        <Field label={`日期（選了 ${d.dates.length} 天）`} hint="點星期可以選整欄。">
          <DatePicker
            dates={d.dates}
            today={today()}
            onChange={(v) =>
              tool.edit((x) => {
                x.dates = v;
              })
            }
          />
        </Field>
        <Field label="時段" hint="玩家看到的字；時間照群組平常講的寫就好。">
          <div className="flex flex-col gap-1.5">
            {d.slots.map((s, i) => (
              <div key={s.id} className="flex items-center gap-1.5">
                <TextInput
                  value={s.name}
                  maxLength={LEN.slot}
                  aria-label={`第 ${i + 1} 個時段`}
                  onFocus={tool.gesture.begin}
                  onBlur={tool.gesture.commit}
                  onChange={(e) =>
                    tool.edit((x) => {
                      x.slots[i]!.name = e.target.value;
                    })
                  }
                />
                <IconButton
                  label={`拿掉「${slotName(s.name, i)}」`}
                  icon={<Trash2 />}
                  disabled={d.slots.length < 2}
                  onClick={() =>
                    tool.edit((x) => {
                      x.slots.splice(i, 1);
                    })
                  }
                />
              </div>
            ))}
            <Button
              size="sm"
              icon={<Plus />}
              disabled={d.slots.length >= MAX_SLOTS}
              onClick={() =>
                tool.edit((x) => {
                  /* 拿掉過的代號不再用：舊的回覆才不會算到新的時段 */
                  x.slots.push({ id: newId().slice(0, 3), name: '' });
                })
              }
            >
              加一個時段
            </Button>
          </div>
        </Field>
        <Button
          variant="primary"
          icon={<Link />}
          disabled={!d.dates.length}
          data-testid="poll-link"
          onClick={() => {
            if (!d.formId)
              tool.edit((x) => {
                x.formId = newId();
              });
            setOpen(true);
          }}
        >
          給玩家填的連結
        </Button>
        <F.Color label="圖的顏色" {...F.on('color')} />
      </Section>
      <ShareLinkDialog
        open={open}
        onOpenChange={setOpen}
        url={url}
        tooLong={!!url && shareTooLong(new URL(url).hash, FORM_MAX)}
        maxLength={FORM_MAX}
        returnFocus={null}
        data-testid="poll-link-dialog"
        strings={{
          title: '給玩家填的連結',
          lead: '傳到群組。玩家打開就能勾時段，不用註冊。',
          note: '玩家填完會拿到一段文字，請他們貼回群組，再整段複製到「收回覆」。之後改了日期或時段，要重新傳一次連結。',
          generating: '正在做連結…',
          tooLong: '連結太長了。少選幾天，或把給玩家的話寫短一點。',
          link: '連結',
          copy: '複製',
          copied: '已複製',
          count: (n, max) => `內容 ${n.toLocaleString()} 字（上限 ${max.toLocaleString()} 字）`,
          open: '開啟連結',
        }}
      />
    </div>
  );
}
function ReplyTab() {
  const d = tool.use((v) => v);
  const confirm = useConfirm();
  const [paste, setPaste] = useState('');
  const [told, setTold] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);
  const [id, setId] = useState<string | null>(null);
  const person = d.people[pickedIndex(d.people, id)];
  const patch = (fn: (p: Person) => void) =>
    tool.edit((x) => {
      const p = x.people.find((v) => v.id === person?.id);
      if (p) fn(p);
    });
  const take = () => {
    const { replies, broken } = findReplies(paste);
    if (!replies.length) {
      setTold({
        tone: 'warning',
        text: broken
          ? '回覆的代碼不完整，請對方再複製一次。'
          : '沒有找到回覆的代碼（TIME1- 開頭的那一行）。',
      });
      return;
    }
    const r = merge(d.people, replies, d.formId);
    if (r.added.length || r.updated.length)
      tool.edit((x) => {
        x.people = r.people;
      });
    const bad = r.other + broken + r.full.length;
    setTold({
      tone: bad ? 'warning' : 'success',
      text: [
        r.added.length && `加了 ${r.added.join('、')}。`,
        r.updated.length && `更新了 ${r.updated.join('、')}。`,
        r.other && `有 ${r.other} 則是別份調查的，沒有加進來。`,
        broken && `有 ${broken} 則不完整，請對方再複製一次。`,
        r.full.length && `最多 ${MAX_PEOPLE} 人，${r.full.join('、')}加不進來。`,
      ]
        .filter(Boolean)
        .join(''),
    });
    if (!bad) setPaste('');
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="收回覆" persistKey="time-poll:collect">
        <Field label="玩家貼回來的文字" hint="整段貼上就好，可以一次貼好幾個人的。">
          <TextArea
            rows={4}
            value={paste}
            data-testid="poll-paste"
            onChange={(e) => setPaste(e.target.value)}
          />
        </Field>
        <Button
          variant="primary"
          icon={<ClipboardPaste />}
          disabled={!paste.trim()}
          data-testid="poll-take"
          onClick={take}
        >
          加進來
        </Button>
        {told && <Notice tone={told.tone}>{told.text}</Notice>}
      </Section>
      <Section title={`${d.people.length} 個人`} persistKey="time-poll:people">
        {d.people.length > 0 ? (
          <PickList
            aria-label="回覆的人"
            data-testid="poll-people"
            items={d.people}
            selectedId={person!.id}
            onSelect={setId}
            onItems={(fn) => tool.edit((x) => fn(x.people))}
            create={() => ({ id: newId(), name: '', marks: {}, note: '', must: false })}
            name={(p) => p.name || '（沒有名字）'}
            meta={(p) => (p.must ? '必到' : '')}
            max={MAX_PEOPLE}
            min={0}
            addLabel="自己加一個人"
            removeLabel="拿掉"
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              icon={<UserPlus />}
              onClick={() =>
                tool.edit((x) => {
                  x.people.push({ id: newId(), name: '主持人', marks: {}, note: '', must: true });
                })
              }
            >
              先填自己的
            </Button>
            <Button
              data-testid="poll-sample"
              onClick={() =>
                tool.edit((x) => {
                  x.people = samplePeople(x);
                })
              }
            >
              看有人回覆的樣子
            </Button>
          </div>
        )}
        {person && (
          <>
            <Field label="名字">
              <TextInput
                value={person.name}
                maxLength={LEN.name}
                onFocus={tool.gesture.begin}
                onBlur={tool.gesture.commit}
                onChange={(e) =>
                  patch((p) => {
                    p.name = e.target.value;
                  })
                }
              />
            </Field>
            <F.Switch
              label="少了這個人不開團"
              get={() => person.must}
              set={(x, v) => {
                const p = x.people.find((y) => y.id === person.id);
                if (p) p.must = v;
              }}
            />
            {person.note.trim() && <p className="m-0 text-sm text-fg">補充：{person.note}</p>}
            <MarkGrid
              dates={d.dates}
              slots={d.slots}
              marks={person.marks}
              onChange={(marks) =>
                patch((p) => {
                  p.marks = marks;
                })
              }
            />
          </>
        )}
        {(d.people.length > 0 || d.formId) && (
          <Button
            variant="ghost"
            icon={<RotateCcw />}
            onClick={async () => {
              const ok = await confirm({
                title: '開始新的一份？',
                description: '回覆的人會清空，之前傳出去的連結不能再收。日期與時段會留著。',
                confirmLabel: '清空',
                danger: true,
              });
              if (ok)
                tool.edit((x) => {
                  x.people = [];
                  x.formId = '';
                });
            }}
          >
            清空回覆，開始新的一份
          </Button>
        )}
      </Section>
    </div>
  );
}
function Editor({ broken }: { broken: boolean }) {
  const d: PollDoc = useDeferredValue(tool.use((v) => v));
  const list = useMemo(() => scores(d.dates, d.slots, d.people), [d.dates, d.slots, d.people]);
  const best = useMemo(() => ranked(list), [list]);
  const views = useMemo(
    () => [
      { value: 'heat', label: '哪天人最齊', picture: () => heatPicture(d, list, best) },
      { value: 'people', label: '誰可以', picture: () => peoplePicture(d, best) },
    ],
    [d, list, best],
  );
  const one = best[0];
  return (
    <PictureToolShell
      tool={tool}
      id="poll"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'ask', label: '問', content: <AskTab /> },
        { value: 'reply', label: '收回覆', content: <ReplyTab /> },
      ]}
      views={views}
      below={
        broken
          ? '這個連結讀不出來，可能沒有複製完整。請主持人再傳一次。'
          : one
            ? `最齊的是 ${slotLabel(one)}。${scoreNote(one)}。`
            : '傳連結給玩家，把他們貼回來的文字收進來，這裡就會說哪天人最齊。'
      }
      output={
        <TextOutputPanel title="公布用的文字" text={bestText(d.title, best, d.people.length)} />
      }
    />
  );
}
export function App() {
  const form = useShareHash(readForm);
  const [left, setLeft] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換了別的連結就重新顯示填寫頁
  useEffect(() => {
    setLeft(false);
  }, [form]);
  if (typeof form === 'object' && !left)
    return (
      <ToolShell
        toolId={TOOL_ID}
        body={
          <FormView
            form={form}
            onExit={() => {
              clearShareHash();
              setLeft(true);
            }}
          />
        }
      />
    );
  return <Editor broken={form === 'broken'} />;
}
