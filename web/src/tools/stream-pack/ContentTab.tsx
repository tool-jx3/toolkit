/** 「內容」分頁：團與劇本、名單、社群、換成範例 */
import {
  ArrowDown,
  ArrowUp,
  BookOpenText,
  GripVertical,
  ImagePlus,
  Plus,
  Trash2,
  UserPlus,
  UserRound,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { moveItem } from '@/core/compose';
import { Button, Field, IconButton, Section, Select, SortableList } from '@/ui';
import { SessionPickButton } from '@/ui/SessionPickButton';
import { ExamplesDialog } from './ExamplesDialog';
import { TextField, useImageResult } from './fields';
import { chooseImage, useImageUrls } from './images';
import { type CastRow, FACE_MAX_SIDE, fillFrom, type LinkRow, newId } from './model';
import { LINK_KINDS, MAX, ROLES } from './scene/spec';
import { edit, gesture, usePack } from './store';
import { S } from './strings';

function PersonRow({ row, index, count }: { row: CastRow; index: number; count: number }) {
  const placed = useImageResult();
  const { urlOf } = useImageUrls(row.face ? [row.face.id] : []);
  const url = row.face ? urlOf(row.face.id) : undefined;
  const change = (f: (c: CastRow) => void) =>
    edit((d) => {
      const c = d.cast.find((x) => x.id === row.id);
      if (c) f(c);
    });
  const move = (to: number) =>
    edit((d) => {
      d.cast = moveItem(d.cast, index, to);
    });
  const n = index + 1;
  return (
    <div className="flex min-w-0 items-start gap-1.5 p-2" data-testid="cast-row">
      <span
        data-drag-handle
        title={S.content.moveHandle}
        className="mt-1.5 shrink-0 cursor-grab touch-none text-muted"
      >
        <GripVertical aria-hidden className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <Select
            size="sm"
            className="w-[4.75rem] shrink-0"
            aria-label={S.content.role(n)}
            value={row.role}
            onValueChange={(v) =>
              change((c) => {
                c.role = v;
              })
            }
            options={ROLES.map((r) => ({ value: r, label: r }))}
          />
          <TextField
            aria-label={S.content.person(n)}
            placeholder={S.content.personPlaceholder}
            value={row.name}
            max={MAX.person}
            onChange={(v) =>
              change((c) => {
                c.name = v;
              })
            }
            className="min-w-0 flex-1"
          />
        </div>
        <div className="flex min-w-0 items-center gap-1">
          <TextField
            aria-label={S.content.pc(n)}
            placeholder={S.content.pcPlaceholder}
            value={row.pc}
            max={MAX.person}
            onChange={(v) =>
              change((c) => {
                c.pc = v;
              })
            }
            className="mr-0.5 min-w-0 flex-1"
          />
          <IconButton
            size="sm"
            label={S.content.face(n)}
            icon={
              row.face ? (
                url ? (
                  <img src={url} alt="" className="size-5 rounded-full object-cover" />
                ) : (
                  <UserRound />
                )
              ) : (
                <ImagePlus />
              )
            }
            onClick={() =>
              void chooseImage(
                FACE_MAX_SIDE,
                placed((ref) =>
                  change((c) => {
                    c.face = ref;
                  }),
                ),
              )
            }
          />
          {row.face ? (
            <IconButton
              size="sm"
              label={S.content.faceRemove(n)}
              icon={<X />}
              onClick={() =>
                change((c) => {
                  c.face = null;
                })
              }
            />
          ) : null}
          <IconButton
            size="sm"
            label={S.content.up(n)}
            icon={<ArrowUp />}
            disabled={index === 0}
            onClick={() => move(index - 1)}
          />
          <IconButton
            size="sm"
            label={S.content.down(n)}
            icon={<ArrowDown />}
            disabled={index === count - 1}
            onClick={() => move(index + 1)}
          />
          <IconButton
            size="sm"
            label={S.content.remove(n)}
            icon={<Trash2 />}
            onClick={() =>
              edit((d) => {
                d.cast = d.cast.filter((x) => x.id !== row.id);
              })
            }
          />
        </div>
      </div>
    </div>
  );
}

function CastSection() {
  const cast = usePack((s) => s.data.cast);
  return (
    <Section
      title={S.content.cast(cast.length)}
      persistKey="stream-pack:cast"
      description={S.content.castHint}
    >
      <SortableList<CastRow>
        aria-label={S.content.castList}
        items={cast}
        getId={(c) => c.id}
        handleOnly
        onMove={(from, to) =>
          edit((d) => {
            d.cast = moveItem(d.cast, from, to);
          })
        }
        onMoveStart={gesture.begin}
        onMoveEnd={gesture.commit}
        empty={S.content.castEmpty}
        renderItem={(c, st) => <PersonRow row={c} index={st.index} count={cast.length} />}
      />
      <div>
        <Button
          icon={<UserPlus />}
          disabled={cast.length >= MAX.cast}
          onClick={() =>
            edit((d) => {
              d.cast.push({
                id: newId(),
                role: d.cast.length ? 'PL' : 'GM',
                name: '',
                pc: '',
                face: null,
              });
            })
          }
        >
          {S.content.addPerson}
        </Button>
      </div>
    </Section>
  );
}

function LinkSection() {
  const links = usePack((s) => s.data.links);
  const change = (id: string, f: (l: LinkRow) => void) =>
    edit((d) => {
      const l = d.links.find((x) => x.id === id);
      if (l) f(l);
    });
  return (
    <Section
      title={S.content.links(links.length)}
      persistKey="stream-pack:links"
      description={S.content.linksHint}
    >
      {links.length ? (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {links.map((l, i) => (
            <li key={l.id} className="flex min-w-0 items-center gap-1.5">
              <Select
                size="sm"
                className="w-28 shrink-0"
                aria-label={S.content.linkKind(i + 1)}
                value={l.kind}
                onValueChange={(v) =>
                  change(l.id, (x) => {
                    x.kind = v;
                  })
                }
                options={LINK_KINDS.map((k) => ({ value: k, label: S.content.kinds[k] }))}
              />
              <TextField
                aria-label={S.content.linkText(i + 1)}
                placeholder={S.content.linkPlaceholder}
                value={l.text}
                max={MAX.link}
                onChange={(v) =>
                  change(l.id, (x) => {
                    x.text = v;
                  })
                }
                className="min-w-0 flex-1"
              />
              <IconButton
                size="sm"
                label={S.content.linkRemove(i + 1)}
                icon={<Trash2 />}
                onClick={() =>
                  edit((d) => {
                    d.links = d.links.filter((x) => x.id !== l.id);
                  })
                }
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-xs text-muted">{S.content.linksEmpty}</p>
      )}
      <div>
        <Button
          icon={<Plus />}
          disabled={links.length >= MAX.links}
          onClick={() =>
            edit((d) => {
              const next = LINK_KINDS.find((k) => !d.links.some((l) => l.kind === k)) ?? 'web';
              d.links.push({ id: newId(), kind: next, text: '' });
            })
          }
        >
          {S.content.addLink}
        </Button>
      </div>
    </Section>
  );
}

export function ContentTab() {
  const name = usePack((s) => s.data.name);
  const scenario = usePack((s) => s.data.scenario);
  const system = usePack((s) => s.data.system);
  const [examples, setExamples] = useState(false);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button icon={<BookOpenText />} onClick={() => setExamples(true)}>
          {S.examples.button}
        </Button>
        <span className="min-w-0 flex-1 text-xs text-muted">{S.examples.hint}</span>
      </div>
      <ExamplesDialog open={examples} onOpenChange={setExamples} />
      <Section title={S.content.basic} persistKey="stream-pack:basic">
        <Field label={S.content.name}>
          <TextField
            value={name}
            max={MAX.name}
            onChange={(v) =>
              edit((d) => {
                d.name = v;
              })
            }
          />
        </Field>
        <SessionPickButton
          fills="劇本名、系統、名單（同名的人的頭像留著）"
          onPick={(s) => edit((d) => fillFrom(d, s))}
        />
        <Field label={S.content.scenario}>
          <TextField
            value={scenario}
            max={MAX.scenario}
            onChange={(v) =>
              edit((d) => {
                d.scenario = v;
              })
            }
          />
        </Field>
        <Field label={S.content.system} hint={S.content.systemHint}>
          <TextField
            value={system}
            max={MAX.system}
            onChange={(v) =>
              edit((d) => {
                d.system = v;
              })
            }
          />
        </Field>
      </Section>
      <CastSection />
      <LinkSection />
    </div>
  );
}
