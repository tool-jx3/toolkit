/** 「關鍵字」分頁（規格 F50～F55）：自己的關鍵字清單（名字、顏色、圖示、說明） */
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  Button,
  ColorField,
  Field,
  GestureScope,
  IconButton,
  Notice,
  Section,
  useConfirm,
  useToast,
} from '@/ui';
import { IconPicker } from './IconPicker';
import { markKey } from './markup';
import { cleanKeywordName, KEYWORD_LIMIT, LEN } from './model';
import { RefIcon, TextF } from './parts';
import {
  activePack,
  addKeyword,
  gesture,
  packStatusOf,
  removeKeyword,
  resetKeywords,
  updateKeyword,
  useDoc,
  useLibrary,
  usePrefs,
} from './store';
import { S } from './strings';

export function KeywordsTab() {
  const keywords = useDoc((s) => s.data.keywords);
  const selPref = usePrefs((p) => p.data.keyword);
  const pack = activePack(useLibrary((l) => l.data));
  const sel = keywords.some((k) => k.id === selPref) ? selPref : (keywords[0]?.id ?? '');
  const kw = keywords.find((k) => k.id === sel);
  const confirm = useConfirm();
  const toast = useToast();
  const dup =
    kw &&
    keywords.some((k) => k.id !== kw.id && markKey(k.name) === markKey(kw.name) && kw.name.trim());
  const status = packStatusOf(pack);
  const packFor = (name: string) => (name.trim() ? (status.get(markKey(name))?.key ?? null) : null);
  const autoIcon = kw && !kw.icon ? packFor(kw.name) : null;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section
        title={S.tabs.keywords}
        description={`${keywords.length}／${KEYWORD_LIMIT}`}
        persistKey="skill-card:keyword-list"
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<Plus />}
            onClick={() => {
              if (!addKeyword()) toast({ title: S.keywords.full(KEYWORD_LIMIT), tone: 'warning' });
            }}
          >
            {S.keywords.add}
          </Button>
        }
      >
        {keywords.length ? (
          <ul
            aria-label={S.keywords.listLabel}
            className="m-0 flex max-h-64 list-none flex-wrap gap-1.5 overflow-y-auto p-0"
          >
            {keywords.map((k) => (
              <li key={k.id}>
                <button
                  type="button"
                  aria-current={k.id === sel ? 'true' : undefined}
                  onClick={() => usePrefs.getState().patch({ keyword: k.id })}
                  className={`flex max-w-[14rem] items-center gap-1.5 rounded-md border px-2 py-1 text-sm focus-visible:focus-ring ${
                    k.id === sel
                      ? 'border-accent bg-accent-soft'
                      : 'border-border bg-surface-2 hover:bg-surface-3'
                  }`}
                >
                  <RefIcon
                    value={k.icon || (packFor(k.name) ? `pack:${packFor(k.name)}` : '')}
                    color={k.color}
                    size={18}
                  />
                  <span className="truncate" style={{ color: k.color }}>
                    {k.name || S.keywords.unnamed}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-sm text-muted">{S.keywords.empty}</p>
        )}
        <div>
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw />}
            onClick={async () => {
              if (
                await confirm({
                  title: S.keywords.resetTitle,
                  description: S.keywords.resetDesc,
                  danger: true,
                })
              )
                resetKeywords();
            }}
          >
            {S.keywords.reset}
          </Button>
        </div>
      </Section>
      {kw ? (
        <Section
          title={kw.name || S.keywords.unnamed}
          persistKey="skill-card:keyword-edit"
          actions={
            <IconButton
              label={S.keywords.remove(kw.name || S.keywords.unnamed)}
              icon={<Trash2 />}
              size="sm"
              variant="ghost"
              onClick={() => removeKeyword(kw.id)}
            />
          }
        >
          <TextF
            label={S.keywords.name}
            hint={S.keywords.nameHint}
            value={kw.name}
            max={LEN.keywordName}
            onChange={(v) =>
              updateKeyword(kw.id, (k) => {
                k.name = cleanKeywordName(v);
              })
            }
          />
          {dup ? <Notice tone="warning">{S.keywords.duplicateName}</Notice> : null}
          <Field label={S.keywords.color}>
            <GestureScope gesture={gesture}>
              <ColorField
                value={kw.color}
                onChange={(v) =>
                  updateKeyword(kw.id, (k) => {
                    k.color = v.slice(0, 7);
                  })
                }
              />
            </GestureScope>
          </Field>
          <IconPicker
            label={S.keywords.icon}
            hint={
              autoIcon ? (
                <span className="inline-flex items-center gap-1">
                  {S.keywords.iconHint}
                  <RefIcon value={`pack:${autoIcon}`} size={16} />
                </span>
              ) : (
                S.keywords.iconHint
              )
            }
            value={kw.icon}
            color={kw.color}
            onChange={(v) =>
              updateKeyword(kw.id, (k) => {
                k.icon = v;
              })
            }
            sources={['shape', 'upload', 'mine', 'pack']}
            packDirs={['status-effect']}
          />
          <TextF
            label={S.keywords.desc}
            hint={S.keywords.descHint}
            value={kw.desc}
            max={LEN.keywordDesc}
            rows={4}
            onChange={(v) =>
              updateKeyword(kw.id, (k) => {
                k.desc = v;
              })
            }
          />
        </Section>
      ) : null}
    </div>
  );
}
