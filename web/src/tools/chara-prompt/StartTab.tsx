/** 「現成」分頁：現成角色、隨機、留下來的（規格 3.2、3.3）。 */
import { BookmarkPlus, Dices, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Button, Chips, Field, IconButton, Section, Select, TextInput } from '@/ui';
import { THUMB_GRID, ThumbButton } from '@/ui/ChibiFields';
import { createDocFields } from '@/ui/docFields';
import { useToast } from '@/ui/Toast';
import { keysOf, SEX } from './catalog';
import type { Sex } from './figure/body';
import { GARMENT_BY_ID } from './figure/clothes';
import { EXTRA_BY_ID } from './figure/extras';
import { HAIR_BY_ID, RACE_BY_ID } from './figure/head';
import { type Chara, LOCKS, MAX_KEPT, PARTS, type PartId, takeFrom, tool } from './model';
import { PRESETS, type Preset, THEMES, type Theme } from './presets';
import { roll } from './random';
import { patchView, useView } from './session';
import { LOCK_LABEL, PART_LABEL } from './strings';
import { drawChara, THUMB_W, thumbHeight } from './thumbs';

const F = createDocFields(tool);

function CharaButton({
  chara,
  label,
  onClick,
}: {
  chara: Chara;
  label: string;
  onClick: () => void;
}) {
  const draw = useCallback((ctx: CanvasRenderingContext2D) => drawChara(ctx, chara), [chara]);
  return (
    <ThumbButton
      label={label}
      draw={draw}
      onClick={onClick}
      width={THUMB_W}
      height={thumbHeight('whole')}
    />
  );
}
function load(p: Preset, part: PartId): void {
  const now = part === 'shot' ? null : takeFrom(tool.now().now, p.chara, part);
  tool.edit((d) => {
    if (now) d.now = now;
    if (part === 'look' || part === 'wear') return;
    Object.assign(d.shot, { pose: p.pose, staged: null, light: p.light, tone: p.tone });
    /* 立繪這類用素色背景的不換 */
    if (d.shot.aim === 'scene' || d.shot.aim === 'cast') d.shot.backdrop = p.backdrop;
    else d.shot.light = 'none';
  });
}
/** 找名字、分類、身上的東西 */
const wordsOf = (p: Preset): string =>
  [
    p.chara.name,
    p.theme,
    HAIR_BY_ID.get(p.chara.hair)?.zh,
    RACE_BY_ID.get(p.chara.race)?.zh,
    ...Object.values(p.chara.wear).map((w) => w && GARMENT_BY_ID.get(w.id)?.zh),
    ...p.chara.extras.map((e) => EXTRA_BY_ID.get(e.id)?.zh),
  ].join(' ');
const INDEX = PRESETS.map((p) => ({ p, words: wordsOf(p).toLowerCase() }));

function Ready() {
  const { theme, sex, part } = useView((s) => s.data);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const list = useMemo(
    () =>
      (q
        ? INDEX.filter((v) => q.split(/\s+/).every((w) => v.words.includes(w)))
        : INDEX.filter((v) => !theme || v.p.theme === theme)
      )
        .map((v) => v.p)
        .filter((p) => !sex || p.chara.sex === sex),
    [q, theme, sex],
  );
  return (
    <Section
      title="現成的角色"
      persistKey="chara-prompt:ready"
      description={`${PRESETS.length} 個，套用後每一件都可以再換。`}
    >
      <TextInput
        value={query}
        aria-label="找角色"
        placeholder="找角色或身上的東西：偵探、斗篷、眼鏡…"
        onChange={(e) => setQuery(e.target.value)}
      />
      {!q && (
        <Chips
          aria-label="哪一類"
          size="md"
          items={[
            { value: '', label: '全部' },
            ...THEMES.map((value) => ({ value, label: value })),
          ]}
          value={theme}
          onPick={(v) => patchView({ theme: v as Theme | '' })}
        />
      )}
      <Chips
        aria-label="性別"
        size="md"
        items={[
          { value: '', label: '不分性別' },
          ...keysOf(SEX).map((value) => ({ value, label: SEX[value].zh })),
        ]}
        value={sex}
        onPick={(v) => patchView({ sex: v as Sex | '' })}
      />
      <Field label="點角色時拿" hint="挑這個人的頭髮、那個人的衣服，混成自己的角色。">
        <Chips
          aria-label="點角色時拿"
          size="md"
          items={PARTS.map((value) => ({ value, label: PART_LABEL[value] }))}
          value={part}
          onPick={(v) => patchView({ part: v as PartId })}
        />
      </Field>
      {list.length ? (
        <ul className={THUMB_GRID} data-testid="chara-ready">
          {list.map((p) => (
            <li key={p.id} className="min-w-0">
              <CharaButton chara={p.chara} label={p.chara.name} onClick={() => load(p, part)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted">找不到。換個詞，或先挑一個接近的再改。</p>
      )}
    </Section>
  );
}
function Kept() {
  const kept = tool.use((d) => d.kept);
  const part = useView((s) => s.data.part);
  const toast = useToast();
  if (!kept.length) return null;
  return (
    <Section title={`留下來的（${kept.length}）`} persistKey="chara-prompt:kept">
      <ul className={THUMB_GRID} data-testid="chara-kept">
        {kept.map((c, i) => {
          const name = c.name || `第 ${i + 1} 個`;
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: 同一個人可以留兩次，只有位置分得出來
            <li key={i} className="relative min-w-0">
              <CharaButton
                chara={c}
                label={name}
                onClick={() => {
                  if (part === 'shot') {
                    toast({ title: '留下來的角色沒有存姿勢與場景', tone: 'warning' });
                    return;
                  }
                  const now = takeFrom(tool.now().now, c, part);
                  tool.edit((d) => {
                    d.now = now;
                  });
                }}
              />
              <span className="absolute top-0 right-0">
                <IconButton
                  size="sm"
                  label={`拿掉${name}`}
                  icon={<X />}
                  onClick={() =>
                    tool.edit((d) => {
                      d.kept.splice(i, 1);
                    })
                  }
                />
              </span>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
export function StartTab() {
  const locks = tool.use((d) => d.locks);
  const from = useView((s) => s.data.from);
  const toast = useToast();
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="隨機搭一個" persistKey="chara-prompt:roll">
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="primary"
            icon={<Dices />}
            data-testid="chara-roll"
            onClick={() => {
              const d = tool.now();
              const next = roll({ chara: d.now, shot: d.shot }, from, d.locks);
              tool.edit((v) => {
                v.now = next.chara;
                v.shot = next.shot;
              });
            }}
          >
            隨機一個
          </Button>
          <Button
            icon={<BookmarkPlus />}
            data-testid="chara-keep"
            onClick={() => {
              const d = tool.now();
              if (d.kept.length >= MAX_KEPT) {
                toast({ title: `最多留 ${MAX_KEPT} 個`, tone: 'warning' });
                return;
              }
              tool.edit((v) => {
                v.kept.push(structuredClone(d.now));
              });
              toast({ title: '留下來了', tone: 'success' });
            }}
          >
            留下來
          </Button>
        </div>
        <Field label="從哪一類挑">
          <Select<Theme | 'all'>
            value={from || 'all'}
            onValueChange={(v) => patchView({ from: v === 'all' ? '' : v })}
            options={[
              { value: 'all', label: '全部' },
              ...THEMES.map((value) => ({ value, label: value })),
            ]}
          />
        </Field>
        <Field label="隨機時不換">
          <Chips
            aria-label="隨機時不換"
            size="md"
            items={LOCKS.map((value) => ({ value, label: LOCK_LABEL[value] }))}
            values={locks}
            onPick={(v) =>
              tool.edit((d) => {
                d.locks = LOCKS.filter((k) => (k === v) !== d.locks.includes(k));
              })
            }
          />
        </Field>
        <F.Text
          label="名字"
          hint="寫在設定圖上，也是檔名；不會寫進提示詞。"
          maxLength={40}
          get={(d) => d.now.name}
          set={(d, v) => {
            d.now.name = v;
          }}
        />
      </Section>
      <Ready />
      <Kept />
    </div>
  );
}
