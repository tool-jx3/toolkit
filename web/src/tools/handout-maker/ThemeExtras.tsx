/**
 * 主題專用的新欄位（2026-12-07）：
 * - 古文書・手記（F52、F54）：編號標籤、日期、署名、直書、格線、朱字；
 * - 報紙直書（F56）：直書、小標、照片說明；
 * - 簡訊的演出（F58～F61）：手機畫面（時間、訊號、電量、副標、輸入欄、外框、裂痕、雜訊、畫面主題）與逐則編輯。
 */
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import {
  Button,
  ColorField,
  Field,
  FieldRow,
  GestureScope,
  IconButton,
  NumberInput,
  Section,
  Segmented,
  Slider,
  TextArea,
  TextInput,
  Toggle,
} from '@/ui';
import {
  BATTERY_RANGE,
  CHAT_MSG_MAX,
  CHAT_MSG_TEXT_MAX,
  CHAT_NAME_MAX,
  CHAT_SCREENS,
  CHAT_SIDES,
  CHAT_SIGNALS,
  CHAT_TEXT_MAX,
  CHAT_TIME_MAX,
  type ChatScreen,
  type ChatSide,
  type ChatSignal,
  DOC_RULES,
  DOC_TEXT_MAX,
  type DocRule,
  NEWS_TEXT_MAX,
  type NewsFigure,
  newChatSettings,
  newDocFields,
  newNewsFields,
} from './evidence';
import { clipChars, normalizeColor } from './model';
import {
  addMessage,
  editChat,
  editDoc,
  editMessage,
  editNews,
  gesture,
  moveMessage,
  removeMessage,
  setChatList,
  setChatScreen,
  setVertical,
  useActiveSel,
} from './store';
import { S } from './strings';

const textGesture = { onFocus: gesture.begin, onBlur: gesture.commit };
const oneLine = (v: string, max: number) => clipChars(v.replace(/[\r\n]/g, ' '), max);

/* ---------- 古文書・手記 ---------- */

export function ManuscriptFields() {
  const h = useActiveSel((x) => ({ doc: x.doc, vertical: !!x.vertical }));
  const d = h.doc ?? newDocFields();
  const text = (k: 'tag' | 'date' | 'signature', label: string, ph: string) => (
    <Field label={label}>
      <TextInput
        value={d[k]}
        placeholder={ph}
        data-field={`doc-${k}`}
        {...textGesture}
        onChange={(e) =>
          editDoc((x) => {
            x[k] = oneLine(e.target.value, DOC_TEXT_MAX);
          })
        }
      />
    </Field>
  );
  return (
    <>
      <FieldRow columns={2}>
        {text('tag', S.docTag, S.docTagPlaceholder)}
        {text('date', S.docDate, S.docDatePlaceholder)}
      </FieldRow>
      {text('signature', S.docSignature, S.docSignaturePlaceholder)}
      <Field label={S.vertical} layout="inline" hint={S.verticalHint}>
        <Toggle checked={h.vertical} onCheckedChange={setVertical} />
      </Field>
      <Field label={S.docRule}>
        <Segmented<DocRule>
          value={d.rule}
          onValueChange={(v) =>
            editDoc((x) => {
              x.rule = v;
            })
          }
          options={DOC_RULES.map((r) => ({ value: r, label: S.docRules[r] }))}
          fullWidth
        />
      </Field>
      <Field label={S.docRubric} layout="inline" hint={S.docRubricHint}>
        <Toggle
          checked={d.rubric}
          onCheckedChange={(v) =>
            editDoc((x) => {
              x.rubric = v;
            })
          }
        />
      </Field>
    </>
  );
}

/* ---------- 報紙：號數・版面、剪影（2026-12-07 補充）、直書 ---------- */

export function NewsFields() {
  const h = useActiveSel((x) => ({ news: x.news, vertical: !!x.vertical }));
  const n = h.news ?? newNewsFields();
  const fig = n.figure ?? 'none';
  return (
    <>
      <Field label={S.newsIssue} hint={S.newsIssueHint}>
        <TextInput
          value={n.issue ?? ''}
          placeholder={S.newsIssuePlaceholder}
          data-field="news-issue"
          {...textGesture}
          onChange={(e) =>
            editNews((x) => {
              x.issue = oneLine(e.target.value, NEWS_TEXT_MAX);
            })
          }
        />
      </Field>
      <Field label={S.newsFigure} layout="inline" hint={S.newsFigureHint}>
        <Toggle
          checked={fig !== 'none'}
          onCheckedChange={(v) =>
            editNews((x) => {
              x.figure = v ? 'person' : 'none';
            })
          }
        />
      </Field>
      {fig !== 'none' ? (
        <Field label={S.newsFigureKind}>
          <Segmented<Exclude<NewsFigure, 'none'>>
            value={fig}
            onValueChange={(v) =>
              editNews((x) => {
                x.figure = v;
              })
            }
            options={(['person', 'scene'] as const).map((k) => ({
              value: k,
              label: S.newsFigures[k],
            }))}
            fullWidth
          />
        </Field>
      ) : null}
      <Field label={S.vertical} layout="inline" hint={S.newsVerticalHint}>
        <Toggle checked={h.vertical} onCheckedChange={setVertical} />
      </Field>
      {h.vertical ? (
        <>
          <Field label={S.newsSubhead}>
            <TextInput
              value={n.subhead}
              placeholder={S.newsSubheadPlaceholder}
              data-field="news-subhead"
              {...textGesture}
              onChange={(e) =>
                editNews((x) => {
                  x.subhead = oneLine(e.target.value, NEWS_TEXT_MAX);
                })
              }
            />
          </Field>
          <Field label={S.newsCaption}>
            <TextInput
              value={n.caption}
              placeholder={S.newsCaptionPlaceholder}
              data-field="news-caption"
              {...textGesture}
              onChange={(e) =>
                editNews((x) => {
                  x.caption = oneLine(e.target.value, NEWS_TEXT_MAX);
                })
              }
            />
          </Field>
        </>
      ) : null}
    </>
  );
}

/* ---------- 簡訊的演出 ---------- */

export function PhoneSection() {
  const c = useActiveSel((x) => x.chat) ?? newChatSettings();
  const field = (k: 'time' | 'sub' | 'input', label: string, ph: string, max = CHAT_TEXT_MAX) => (
    <Field label={label}>
      <TextInput
        value={c[k]}
        placeholder={ph}
        data-field={`chat-${k}`}
        {...textGesture}
        onChange={(e) =>
          editChat((x) => {
            x[k] = oneLine(e.target.value, max);
          })
        }
      />
    </Field>
  );
  const slider = (k: 'crack' | 'noise', label: string) => (
    <Field label={label}>
      <Slider
        value={c[k]}
        min={0}
        max={100}
        onChange={gesture.live((v: number) =>
          editChat((x) => {
            x[k] = Math.round(v);
          }),
        )}
        onCommit={gesture.commit}
      />
    </Field>
  );
  return (
    <Section title={S.secPhone}>
      <p className="m-0 text-xs text-muted">{S.phoneHint}</p>
      <FieldRow columns={2}>
        {field('time', S.chatTime, S.chatTimePlaceholder, CHAT_TIME_MAX)}
        <Field label={S.chatBattery}>
          <NumberInput
            value={c.battery}
            min={BATTERY_RANGE.min}
            max={BATTERY_RANGE.max}
            unit={S.percentUnit}
            onChange={(v) =>
              editChat((x) => {
                x.battery = Math.round(v);
              })
            }
          />
        </Field>
      </FieldRow>
      <Field label={S.chatSignal}>
        <Segmented<ChatSignal>
          value={c.signal}
          onValueChange={(v) =>
            editChat((x) => {
              x.signal = v;
            })
          }
          options={CHAT_SIGNALS.map((v) => ({ value: v, label: S.chatSignals[v] }))}
          fullWidth
        />
      </Field>
      {field('sub', S.chatSub, S.chatSubPlaceholder)}
      {field('input', S.chatInput, S.chatInputPlaceholder)}
      <Field label={S.chatScreen} hint={S.chatScreenHint}>
        <Segmented<ChatScreen>
          value={c.screen}
          onValueChange={setChatScreen}
          options={CHAT_SCREENS.map((v) => ({ value: v, label: S.chatScreens[v] }))}
          fullWidth
        />
      </Field>
      <Field label={S.chatFrame} layout="inline">
        <Toggle
          checked={c.frame}
          onCheckedChange={(v) =>
            editChat((x) => {
              x.frame = v;
            })
          }
        />
      </Field>
      {slider('crack', S.chatCrack)}
      {slider('noise', S.chatNoise)}
      <Field label={S.chatList} layout="inline" hint={S.chatListHint}>
        <Toggle checked={c.list} onCheckedChange={setChatList} />
      </Field>
      {c.list ? <MessageList /> : null}
    </Section>
  );
}

function MessageList() {
  const list = useActiveSel((x) => x.chat?.messages ?? []);
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="message-list">
      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {list.map((m, i) => (
          <MessageItem key={m.id} id={m.id} index={i} last={i === list.length - 1} />
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          icon={<Plus />}
          disabled={list.length >= CHAT_MSG_MAX}
          data-testid="message-add"
          onClick={addMessage}
        >
          {S.msgAdd}
        </Button>
        {list.length >= CHAT_MSG_MAX ? (
          <span className="text-xs text-muted">{S.msgFull(CHAT_MSG_MAX)}</span>
        ) : null}
      </div>
    </div>
  );
}

function MessageItem({ id, index, last }: { id: string; index: number; last: boolean }) {
  const m = useActiveSel((x) => x.chat?.messages.find((it) => it.id === id) ?? null);
  if (!m) return null;
  const n = index + 1;
  const set = (recipe: Parameters<typeof editMessage>[1]) => editMessage(id, recipe);
  const flag = (k: 'read' | 'recalled' | 'corrupt', label: string) => (
    <Toggle
      checked={m[k]}
      label={label}
      onCheckedChange={(v) =>
        set((x) => {
          x[k] = v;
        })
      }
    />
  );
  return (
    <li
      className="flex min-w-0 flex-col gap-2 rounded-md border border-border p-2"
      data-message={m.id}
      data-side={m.side}
    >
      <div className="flex min-w-0 items-center gap-1">
        <span className="min-w-0 flex-1 text-xs font-medium text-muted">{S.msgLabel(n)}</span>
        <IconButton
          size="sm"
          variant="ghost"
          label={S.msgUp(n)}
          icon={<ArrowUp />}
          disabled={index === 0}
          onClick={() => moveMessage(id, -1)}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label={S.msgDown(n)}
          icon={<ArrowDown />}
          disabled={last}
          onClick={() => moveMessage(id, 1)}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label={S.msgRemove(n)}
          icon={<Trash2 />}
          onClick={() => removeMessage(id)}
        />
      </div>
      <Segmented<ChatSide>
        value={m.side}
        onValueChange={(v) =>
          set((x) => {
            x.side = v;
          })
        }
        options={CHAT_SIDES.map((v) => ({
          value: v,
          label: S.msgSides[v],
          ariaLabel: `${S.msgLabel(n)}：${S.msgSides[v]}`,
        }))}
        fullWidth
        size="sm"
      />
      {m.side === 'other' ? (
        <FieldRow columns={2}>
          <Field label={S.msgName}>
            <TextInput
              value={m.name}
              {...textGesture}
              onChange={(e) =>
                set((x) => {
                  x.name = oneLine(e.target.value, CHAT_NAME_MAX);
                })
              }
            />
          </Field>
          <Field label={S.msgColor}>
            <GestureScope gesture={gesture}>
              <ColorField
                value={m.color}
                onChange={(v) =>
                  set((x) => {
                    x.color = normalizeColor(v.slice(0, 7), x.color);
                  })
                }
              />
            </GestureScope>
          </Field>
        </FieldRow>
      ) : null}
      <Field label={m.side === 'system' ? S.msgTextSystem : S.msgText}>
        <TextArea
          value={m.text}
          rows={2}
          data-field="message-text"
          {...textGesture}
          onChange={(e) =>
            set((x) => {
              x.text = clipChars(e.target.value.replace(/\r\n?/g, '\n'), CHAT_MSG_TEXT_MAX);
            })
          }
        />
      </Field>
      {m.side === 'system' ? null : (
        <>
          <Field label={S.msgTime}>
            <TextInput
              value={m.time}
              {...textGesture}
              onChange={(e) =>
                set((x) => {
                  x.time = oneLine(e.target.value, CHAT_TIME_MAX);
                })
              }
            />
          </Field>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {m.side === 'self' ? flag('read', S.msgRead) : null}
            {flag('recalled', S.msgRecalled)}
            {flag('corrupt', S.msgCorrupt)}
          </div>
          {m.corrupt ? (
            <Field label={S.msgGarbled} hint={S.msgGarbledHint}>
              <TextArea
                value={m.garbled}
                rows={2}
                {...textGesture}
                onChange={(e) =>
                  set((x) => {
                    x.garbled = clipChars(
                      e.target.value.replace(/\r\n?/g, '\n'),
                      CHAT_MSG_TEXT_MAX,
                    );
                  })
                }
              />
            </Field>
          ) : null}
        </>
      )}
    </li>
  );
}
