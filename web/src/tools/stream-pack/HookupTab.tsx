/** 「接上」分頁：CCFOLIA 聊天視窗、Discord 通話立繪（場景群組裡多一個瀏覽器來源） */
import { ExternalLink } from 'lucide-react';
import { getTool, hrefToTool } from '@/registry';
import { Checkbox, Field, Notice, Section, TextArea } from '@/ui';
import { hookupBox, hookupUrl } from './exporting';
import { TextField } from './fields';
import { type Hookup, LIVE_IDS, PASTE_CSS_MAX, URL_MAX } from './model';
import { edit, gesture, usePack } from './store';
import { S } from './strings';

type Kind = 'chat' | 'voice';
const TOOL_OF: Record<Kind, string> = { chat: 'chat-window', voice: 'obs-tachie' };

function HookupSection({ kind }: { kind: Kind }) {
  const data = usePack((s) => s.data);
  const h = data[kind];
  const W = S.hookup[kind];
  const change = (f: (x: Hookup) => void) => edit((d) => f(d[kind]));
  const url = hookupUrl(kind, h);
  const bad = h.url.trim() !== '' && !url;
  const tool = getTool(TOOL_OF[kind]);
  const scenes = LIVE_IDS.filter((id) => data.on[id]);
  const places = scenes.filter((id) => h[id]).map((id) => ({ id, box: hookupBox(data, kind, id) }));
  return (
    <Section title={W.title} persistKey={`stream-pack:hookup-${kind}`}>
      <Field label={W.url} error={bad ? W.urlBad : undefined}>
        <TextField
          value={h.url}
          max={URL_MAX}
          type="url"
          autoComplete="off"
          spellCheck={false}
          placeholder={W.urlPlaceholder}
          invalid={bad}
          onChange={(v) =>
            change((x) => {
              x.url = v;
            })
          }
        />
      </Field>
      <Field label={W.css}>
        <TextArea
          value={h.css}
          rows={4}
          spellCheck={false}
          maxLength={PASTE_CSS_MAX}
          placeholder={S.hookup.cssPlaceholder}
          className="font-mono text-xs"
          onFocus={gesture.begin}
          onBlur={gesture.commit}
          onChange={(e) =>
            change((x) => {
              x.css = e.target.value;
            })
          }
        />
      </Field>
      {tool ? (
        <a
          href={hrefToTool(tool)}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex w-fit items-center gap-1 text-sm text-accent underline"
        >
          {W.tool}
          <ExternalLink aria-hidden className="size-3.5" />
        </a>
      ) : null}
      <fieldset className="m-0 flex flex-wrap items-center gap-x-4 gap-y-2 border-0 p-0">
        <legend className="float-left mr-4 p-0 text-sm font-medium text-fg">
          {S.hookup.where}
        </legend>
        {scenes.map((id) => (
          <Checkbox
            key={id}
            label={S.scenes[id]}
            checked={h[id]}
            onCheckedChange={(v) =>
              change((x) => {
                x[id] = v;
              })
            }
          />
        ))}
      </fieldset>
      <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-xs text-muted">
        {places.map(({ id, box }) => (
          <li key={id}>
            {box
              ? S.hookup.size(S.scenes[id], box.w, box.h)
              : S.hookup.noArea(S.scenes[id], W.area)}
          </li>
        ))}
        {places.some((p) => p.box) ? <li>{S.hookup.sizeHint}</li> : null}
        {kind === 'chat' ? <li>{S.hookup.login}</li> : null}
        <li>{S.hookup.privacy(W.url)}</li>
      </ul>
      {url && places.some((p) => p.box) ? (
        <Notice tone="success" className="text-xs">
          {S.hookup.ready}
        </Notice>
      ) : null}
      {kind === 'chat' && url && !h.css.trim() ? (
        <Notice tone="warning" className="text-xs">
          {S.hookup.noCss}
        </Notice>
      ) : null}
    </Section>
  );
}

export function HookupTab() {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="m-0 text-sm text-muted">{S.hookup.lead}</p>
      <HookupSection kind="chat" />
      <HookupSection kind="voice" />
    </div>
  );
}
