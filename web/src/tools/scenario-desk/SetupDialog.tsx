/** 劇本設定：標題、說話者、送出的地方（Discord）、複製的寫法 */
import { ImagePlus, Plus, Send, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { addImageFile } from '@/core/assets';
import { pickFiles } from '@/core/files';
import { pageImageSaves } from '@/core/storage';
import {
  Button,
  Dialog,
  Field,
  FieldRow,
  IconButton,
  Notice,
  SECTION_TITLE_CLASS,
  Select,
  Tabs,
  TextInput,
  Toggle,
  useToast,
} from '@/ui';
import { hookKey } from './actions';
import { LIMITS, newId, type Speaker, TINTS } from './model';
import { TINT_NAMES } from './palette';
import { isWebhook, postDiscord, SEND_ERRORS, SendError, usePrefs } from './send';
import { assets } from './storage';
import { editWork, useWork, workGesture } from './store';

export type SetupTab = 'work' | 'speakers' | 'channels';

export function SetupDialog({
  tab,
  onTab,
  onClose,
}: {
  tab: SetupTab | null;
  onTab: (t: SetupTab) => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={!!tab}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title="劇本設定"
      placement="right"
      size="md"
    >
      <Tabs<SetupTab>
        aria-label="劇本設定的分類"
        value={tab ?? 'work'}
        onValueChange={onTab}
        items={[
          { value: 'work', label: '劇本', content: <WorkTab /> },
          { value: 'speakers', label: '說話者', content: <SpeakersTab /> },
          { value: 'channels', label: '送出的地方', content: <ChannelsTab /> },
        ]}
      />
    </Dialog>
  );
}

/** 一次打字算一步復原 */
const typing = { onFocus: workGesture.begin, onBlur: workGesture.commit };

function WorkTab() {
  const { title, system, folder } = useWork((s) => s.data);
  return (
    <div className="flex flex-col gap-3">
      <Field label="標題">
        <TextInput
          value={title}
          maxLength={LIMITS.name}
          {...typing}
          onChange={(e) =>
            editWork((d) => {
              d.title = e.target.value;
            })
          }
        />
      </Field>
      <Field label="規則" hint="例如 CoC 7 版、忍神。">
        <TextInput
          value={system}
          maxLength={LIMITS.name}
          {...typing}
          onChange={(e) =>
            editWork((d) => {
              d.system = e.target.value;
            })
          }
        />
      </Field>
      <Field label="資料夾" hint="同一個名字的劇本在劇本庫裡放在一起，例如「自己寫的」。">
        <TextInput
          value={folder}
          maxLength={LIMITS.name}
          {...typing}
          onChange={(e) =>
            editWork((d) => {
              d.folder = e.target.value.trimStart();
            })
          }
        />
      </Field>
    </div>
  );
}

function Portrait({
  speaker,
  onChange,
}: {
  speaker: Speaker;
  onChange: (id: string | null) => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const toast = useToast();
  useEffect(() => {
    let alive = true;
    setUrl(null);
    if (speaker.image)
      void assets.url(speaker.image).then(
        (u) => alive && setUrl(u ?? null),
        () => {},
      );
    return () => {
      alive = false;
    };
  }, [speaker.image]);
  const pick = async () => {
    const [file] = await pickFiles({ accept: 'image/*' });
    if (!file) return;
    const work = addImageFile(assets, file, { maxSide: 1200 });
    void pageImageSaves().track(work);
    try {
      onChange((await work).ref.id);
    } catch {
      toast({ title: `讀不了「${file.name}」這張圖`, tone: 'danger' });
    }
  };
  const who = speaker.name || '這個說話者';
  return (
    <span className="relative shrink-0">
      <button
        type="button"
        aria-label={`${speaker.image ? '換掉' : '放'}「${who}」的立繪`}
        onClick={() => void pick()}
        className="grid size-16 place-items-center overflow-hidden rounded-md border border-border-strong border-dashed bg-surface-2 text-muted hover:text-fg focus-visible:focus-ring"
      >
        {url ? (
          <img src={url} alt="" className="size-full object-cover object-top" />
        ) : (
          <ImagePlus className="size-5" />
        )}
      </button>
      {speaker.image ? (
        <IconButton
          size="sm"
          className="absolute -top-2 -right-2"
          label={`拿掉「${who}」的立繪`}
          icon={<X />}
          onClick={() => onChange(null)}
        />
      ) : null}
    </span>
  );
}

function SpeakersTab() {
  const speakers = useWork((s) => s.data.speakers);
  const edit = (id: string, patch: Partial<Speaker>) =>
    editWork((d) => {
      const s = d.speakers.find((x) => x.id === id);
      if (s) Object.assign(s, patch);
    });
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">
        卡片選了說話者，送到 Discord 時就用這個名字發言，存成 CCFOLIA 劇本文字時會帶上名字與立繪。
      </p>
      {speakers.map((s) => (
        <section
          key={s.id}
          aria-label={s.name || '說話者'}
          className="flex gap-3 rounded-md border border-border p-3"
        >
          <Portrait speaker={s} onChange={(image) => edit(s.id, { image })} />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <FieldRow>
              <Field label="名字">
                <TextInput
                  value={s.name}
                  maxLength={80}
                  {...typing}
                  onChange={(e) => edit(s.id, { name: e.target.value })}
                />
              </Field>
              <Field label="顏色">
                <Select
                  value={s.tint}
                  onValueChange={(tint) => edit(s.id, { tint })}
                  options={TINTS.map((t) => ({ value: t, label: TINT_NAMES[t] }))}
                />
              </Field>
            </FieldRow>
            <Field
              label="Discord 頭像網址"
              hint="Discord 只收網址，不能用左邊的立繪。留白就用 Webhook 的頭像。"
              error={
                s.avatar && !/^https:\/\/\S+$/.test(s.avatar)
                  ? '要用 https:// 開頭的網址。'
                  : undefined
              }
            >
              <TextInput
                type="url"
                value={s.avatar}
                {...typing}
                onChange={(e) => edit(s.id, { avatar: e.target.value.trim() })}
              />
            </Field>
          </div>
          <IconButton
            size="sm"
            variant="ghost"
            label={`刪除「${s.name || '說話者'}」`}
            icon={<Trash2 />}
            onClick={() =>
              editWork((d) => {
                d.speakers = d.speakers.filter((x) => x.id !== s.id);
              })
            }
          />
        </section>
      ))}
      <Button
        icon={<Plus />}
        disabled={speakers.length >= LIMITS.speakers}
        onClick={() =>
          editWork((d) => {
            d.speakers.push({
              id: newId('k'),
              name: '',
              tint: TINTS[1 + (d.speakers.length % (TINTS.length - 1))],
              image: null,
              avatar: '',
            });
          })
        }
      >
        加說話者
      </Button>
    </div>
  );
}

function ChannelsTab() {
  const channels = useWork((s) => s.data.channels);
  const { hooks, nameInCopy, rubyInCopy } = usePrefs((s) => s.data);
  const patch = usePrefs((s) => s.patch);
  const toast = useToast();
  const [testing, setTesting] = useState('');
  const last = useRef<HTMLInputElement>(null);
  const setHook = (id: string, url: string) =>
    patch({ hooks: { ...hooks, [hookKey(id)]: url.trim() } });
  /** 別份劇本的同一個地方最後設定的網址 */
  const before = (id: string) =>
    Object.entries(hooks)
      .reverse()
      .find(([k, v]) => k.endsWith(`:${id}`) && k !== hookKey(id) && isWebhook(v))?.[1];
  const test = async (id: string) => {
    setTesting(id);
    try {
      await postDiscord(hooks[hookKey(id)], {
        text: '劇本主持台的測試訊息：這個頻道可以收到卡片。',
      });
      toast({ title: '送出去了，到 Discord 看看有沒有收到', tone: 'success' });
    } catch (e) {
      toast({ title: SEND_ERRORS[e instanceof SendError ? e.kind : 'refused'], tone: 'danger' });
    } finally {
      setTesting('');
    }
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">
        填了 Discord 的 Webhook，卡片就會多一顆「送出」。沒有填的地方按「複製」，再到 CCFOLIA
        的聊天欄貼上。
      </p>
      {channels.map((c, i) => {
        const url = hooks[hookKey(c.id)] ?? '';
        const other = url ? undefined : before(c.id);
        const good = isWebhook(url);
        return (
          <section
            key={c.id}
            aria-label={c.name || '送出的地方'}
            className="flex flex-col gap-2 rounded-md border border-border p-3"
          >
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <Field label="名稱">
                  <TextInput
                    ref={i === channels.length - 1 ? last : undefined}
                    value={c.name}
                    maxLength={80}
                    {...typing}
                    onChange={(e) =>
                      editWork((d) => {
                        d.channels[i].name = e.target.value;
                      })
                    }
                  />
                </Field>
              </div>
              <IconButton
                variant="ghost"
                label={`刪除「${c.name || '送出的地方'}」`}
                icon={<Trash2 />}
                disabled={channels.length === 1}
                onClick={() =>
                  editWork((d) => {
                    d.channels.splice(i, 1);
                  })
                }
              />
            </div>
            <Field
              label="Discord Webhook 網址"
              error={url && !good ? '這不是 Discord 的 Webhook 網址。' : undefined}
            >
              <div className="flex gap-2">
                <TextInput
                  type="url"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="https://discord.com/api/webhooks/…"
                  value={url}
                  onChange={(e) => setHook(c.id, e.target.value)}
                />
                <Button
                  icon={<Send />}
                  disabled={!good}
                  loading={testing === c.id}
                  onClick={() => void test(c.id)}
                >
                  測試
                </Button>
              </div>
            </Field>
            {other ? (
              <Button size="sm" className="self-start" onClick={() => setHook(c.id, other)}>
                用上一份劇本的網址
              </Button>
            ) : null}
          </section>
        );
      })}
      <Button
        icon={<Plus />}
        disabled={channels.length >= LIMITS.channels}
        onClick={() => {
          editWork((d) => {
            d.channels.push({ id: newId('c'), name: '' });
          });
          requestAnimationFrame(() => last.current?.focus());
        }}
      >
        加一個地方
      </Button>
      <Notice>
        在 Discord 的頻道設定，「整合」裡可以建立
        Webhook。拿到網址的人都能在那個頻道發言，所以網址只存在這個瀏覽器，不會放進備份。
      </Notice>
      <h3 className={SECTION_TITLE_CLASS}>複製的時候</h3>
      <Field label="前面加說話者的名字" layout="inline">
        <Toggle checked={nameInCopy} onCheckedChange={(v) => patch({ nameInCopy: v })} />
      </Field>
      <Field label="注音放在括號裡" layout="inline" hint="關掉就只複製本文。">
        <Toggle checked={rubyInCopy} onCheckedChange={(v) => patch({ rubyInCopy: v })} />
      </Field>
    </div>
  );
}
