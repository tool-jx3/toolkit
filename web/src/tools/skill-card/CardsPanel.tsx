/** 卡片清單（規格 F02～F06）：新增角色卡／奧義卡、複製、刪除、前後移、切換 */
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import { useId } from 'react';
import { IconButton, MenuButton, Section, useConfirm } from '@/ui';
import { CARD_LIMIT } from './model';
import { addCard, duplicateCard, moveCard, removeCard, selectCard, useDoc } from './store';
import { S } from './strings';

export function CardsPanel() {
  const cards = useDoc((s) => s.data.cards);
  const currentId = useDoc((s) => s.data.currentId);
  const confirm = useConfirm();
  const fullHint = useId();
  const full = cards.length >= CARD_LIMIT;
  const cur = cards.findIndex((c) => c.id === currentId);
  const current = cards[cur];
  return (
    <Section
      title={S.cards.title}
      persistKey="skill-card:cards"
      description={S.cards.count(cards.length)}
      actions={
        <MenuButton
          label={S.cards.add}
          icon={<Plus />}
          size="sm"
          variant="secondary"
          /* 滿了時按鈕連到清單下面的「最多 30 張卡。」（2026-12 共用的 MenuButton 轉交 aria 屬性） */
          aria-describedby={full ? fullHint : undefined}
          items={[
            {
              label: S.cards.addCharacter,
              onSelect: () => addCard('character'),
              disabled: full,
              description: full ? S.cards.full(CARD_LIMIT) : undefined,
            },
            {
              label: S.cards.addUltimate,
              onSelect: () => addCard('ultimate'),
              disabled: full,
              description: full ? S.cards.full(CARD_LIMIT) : undefined,
            },
          ]}
        />
      }
    >
      <ul
        aria-label={S.cards.listLabel}
        className="m-0 flex max-h-56 list-none flex-col gap-1 overflow-y-auto p-0"
      >
        {cards.map((c, i) => (
          <li key={c.id}>
            <button
              type="button"
              aria-current={c.id === currentId ? 'true' : undefined}
              onClick={() => selectCard(c.id)}
              className={`flex w-full min-w-0 items-center gap-2 rounded-md border px-2 py-1.5 text-left text-sm focus-visible:focus-ring ${
                c.id === currentId
                  ? 'border-accent bg-accent-soft'
                  : 'border-border bg-surface-2 hover:bg-surface-3'
              }`}
            >
              <span
                className="size-3 shrink-0 rounded-full border border-border-strong"
                style={{ background: c.color }}
              />
              <span className="min-w-0 flex-1 truncate">
                {i + 1}. {c.name.trim() || S.cards.unnamed}
              </span>
              <span className="shrink-0 text-xs text-muted">{S.cards.kinds[c.kind]}</span>
            </button>
          </li>
        ))}
      </ul>
      {full ? (
        <p id={fullHint} className="m-0 text-xs text-warning" data-testid="cards-full">
          {S.cards.full(CARD_LIMIT)}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-1">
        <IconButton
          label={S.cards.duplicate}
          icon={<Copy />}
          size="sm"
          variant="ghost"
          disabled={full}
          aria-describedby={full ? fullHint : undefined}
          onClick={() => duplicateCard()}
        />
        <IconButton
          label={S.cards.moveUp}
          icon={<ArrowUp />}
          size="sm"
          variant="ghost"
          disabled={cur <= 0}
          onClick={() => moveCard(currentId, -1)}
        />
        <IconButton
          label={S.cards.moveDown}
          icon={<ArrowDown />}
          size="sm"
          variant="ghost"
          disabled={cur >= cards.length - 1}
          onClick={() => moveCard(currentId, 1)}
        />
        <IconButton
          label={S.cards.remove}
          icon={<Trash2 />}
          size="sm"
          variant="ghost"
          onClick={async () => {
            if (!current) return;
            const ok = await confirm({
              title: S.cards.removeTitle(current.name.trim() || S.cards.unnamed),
              description: S.cards.removeDesc,
              confirmLabel: S.cards.removeConfirm,
              danger: true,
            });
            if (ok) removeCard(current.id);
          }}
        />
      </div>
    </Section>
  );
}
