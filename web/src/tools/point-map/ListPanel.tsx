/** 地點清單（規格 F50～F54）與檢查（F55） */
import { ClipboardCopy, Download, SquarePen } from 'lucide-react';
import { useMemo } from 'react';
import { copyText } from '@/core/files';
import { Button, Field, Section, Segmented, useToast } from '@/ui';
import { goPlace } from './boardHandle';
import { checkDoc } from './checks';
import { editionOf, hasPlaces } from './edition';
import { downloadList, listText, noPlacesText, sendToEditor } from './exporting';
import { AudienceField } from './fields';
import { LIST_FORMATS, type ListFormat, patchView, select, useDoc, useView } from './store';
import { S } from './strings';

const T = S.list;

export function CheckPanel() {
  const doc = useDoc((s) => s.data);
  const issues = useMemo(() => checkDoc(doc), [doc]);
  const warnings = issues.filter((i) => i.level === 'warning').length;
  if (!doc.pages.some((p) => p.places.length)) return null;
  return (
    <Section
      title={S.checks.title}
      persistKey="point-map:checks"
      summary={issues.length ? S.checks.count(issues.length) : S.checks.ok}
    >
      {issues.length ? (
        <ul
          className="m-0 flex max-h-72 list-none flex-col gap-1 overflow-y-auto p-0"
          data-testid="checks"
          data-warnings={warnings}
        >
          {issues.map((i) => (
            <li
              key={`${i.code}${i.message}`}
              className="flex min-w-0 items-start gap-2 text-sm"
              data-code={i.code}
            >
              <span
                className={`mt-px shrink-0 rounded-sm px-1.5 text-xs ${
                  i.level === 'warning' ? 'bg-warning-soft text-warning' : 'bg-surface-3 text-muted'
                }`}
              >
                {i.level === 'warning' ? S.checks.warning : S.checks.info}
              </span>
              <span className="min-w-0 flex-1 break-words text-fg">{i.message}</span>
              {i.ids.length ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    goPlace(i.ids[0]);
                    select(i.ids);
                    patchView({ tab: 'item', audience: 'gm' });
                  }}
                >
                  {S.checks.go}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted" data-testid="checks-ok">
          {S.checks.ok}
        </p>
      )}
    </Section>
  );
}

export function ListPanel() {
  const doc = useDoc((s) => s.data);
  const audience = useView((s) => s.data.listAudience);
  const format = useView((s) => s.data.listFormat);
  const toast = useToast();
  const ed = useMemo(() => editionOf(doc, audience), [doc, audience]);
  const any = hasPlaces(ed);
  const text = useMemo(() => (any ? listText(ed, format) : ''), [ed, format, any]);
  return (
    <Section title={T.section} persistKey="point-map:list" description={T.lead}>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <AudienceField
          testId="list-audience"
          value={audience}
          onChange={(listAudience) => patchView({ listAudience })}
        />
        <Field label={T.format}>
          <Segmented<ListFormat>
            value={format}
            onValueChange={(listFormat) => patchView({ listFormat })}
            options={LIST_FORMATS.map((v) => ({ value: v, label: T[v] }))}
          />
        </Field>
      </div>
      {any ? (
        <section aria-label={T.preview} className="min-w-0">
          <pre
            className="m-0 max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-md border border-border bg-surface-2 p-2 font-ui text-sm text-fg"
            // biome-ignore lint/a11y/noNoninteractiveTabindex: 可捲動的區域要能用鍵盤聚焦捲動
            tabIndex={0}
            data-testid="list-text"
          >
            {text}
          </pre>
        </section>
      ) : (
        <p className="m-0 text-sm text-muted">{noPlacesText(doc)}</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          icon={<ClipboardCopy />}
          disabled={!any}
          onClick={async () => {
            const ok = await copyText(text);
            toast({
              title: ok ? T.copied : T.sendFailed,
              tone: ok ? 'success' : 'warning',
              replace: true,
            });
          }}
        >
          {T.copy}
        </Button>
        <Button
          icon={<Download />}
          disabled={!any}
          onClick={() =>
            toast({ title: T.downloaded(downloadList(ed, format)), tone: 'success', replace: true })
          }
        >
          {T.download}
        </Button>
        <Button
          icon={<SquarePen />}
          disabled={!any}
          title={T.editorHint}
          wrap
          onClick={async () => {
            const r = await sendToEditor(ed);
            if (r === 'failed') toast({ title: T.sendFailed, tone: 'warning', replace: true });
            else
              toast({
                title: r === 'ok' ? T.sent : T.sentBlocked,
                description: T.editorHint,
                tone: 'success',
                replace: true,
              });
          }}
          data-testid="send-editor"
        >
          {T.send}
        </Button>
      </div>
    </Section>
  );
}
