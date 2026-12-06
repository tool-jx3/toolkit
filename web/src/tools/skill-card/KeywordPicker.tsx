/** 「插入關鍵字」的對話框（規格 F41）：自己的關鍵字、硬幣 1～9、素材包的狀態效果（可以搜尋） */
import { useMemo, useState } from 'react';
import { Dialog, TextInput } from '@/ui';
import { markKey } from './markup';
import { RefIcon } from './parts';
import { activePack, packStatusOf, useDoc, useLibrary } from './store';
import { S } from './strings';

const PACK_MAX = 200;

function Item({
  label,
  onPick,
  children,
}: {
  label: string;
  onPick: () => void;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      className="flex min-w-0 items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2 py-1 text-sm hover:bg-surface-3 focus-visible:focus-ring"
    >
      {children}
      <span className="truncate">{label}</span>
    </button>
  );
}

export function KeywordPicker({
  open,
  onOpenChange,
  onPick,
  returnFocus,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onPick: (name: string) => void;
  /** 關閉後焦點回到這個元素（打開對話框的按鈕） */
  returnFocus?: HTMLElement | null;
}) {
  const keywords = useDoc((s) => s.data.keywords);
  const lib = useLibrary((l) => l.data);
  const pack = activePack(lib);
  const [query, setQuery] = useState('');
  const q = markKey(query);
  const status = useMemo(() => [...packStatusOf(pack).values()], [pack]);
  const mine = keywords.filter((k) => k.name.trim() && (!q || markKey(k.name).includes(q)));
  const coins = Array.from({ length: 9 }, (_, i) => S.picker.coinName(i + 1)).filter(
    (n) => !q || markKey(n).includes(q),
  );
  const packShown = status.filter((s) => !q || markKey(s.name).includes(q));
  const pick = (name: string) => {
    onPick(name);
    onOpenChange(false);
    setQuery('');
  };
  const none = !mine.length && !coins.length && !packShown.length;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={S.picker.title}
      size="lg"
      returnFocus={returnFocus ?? null}
    >
      <div className="flex min-w-0 flex-col gap-3">
        <TextInput
          type="search"
          aria-label={S.picker.search}
          placeholder={S.picker.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {mine.length ? (
          <section aria-label={S.picker.mine} className="flex min-w-0 flex-col gap-1.5">
            <h3 className="m-0 text-sm font-bold text-muted">{S.picker.mine}</h3>
            <div className="flex flex-wrap gap-1.5">
              {mine.map((k) => (
                <Item key={k.id} label={k.name} onPick={() => pick(k.name)}>
                  <RefIcon value={k.icon} color={k.color} size={18} />
                </Item>
              ))}
            </div>
          </section>
        ) : null}
        {coins.length ? (
          <section aria-label={S.picker.coins} className="flex min-w-0 flex-col gap-1.5">
            <h3 className="m-0 text-sm font-bold text-muted">{S.picker.coins}</h3>
            <div className="flex flex-wrap gap-1.5">
              {coins.map((n) => (
                <Item key={n} label={n} onPick={() => pick(n)} />
              ))}
            </div>
          </section>
        ) : null}
        {packShown.length ? (
          <section aria-label={S.picker.pack} className="flex min-w-0 flex-col gap-1.5">
            <h3 className="m-0 text-sm font-bold text-muted">{S.picker.pack}</h3>
            <div className="flex flex-wrap gap-1.5">
              {packShown.slice(0, PACK_MAX).map((st) => (
                <Item key={st.key} label={st.name} onPick={() => pick(st.name)}>
                  <RefIcon value={`pack:${st.key}`} size={18} />
                </Item>
              ))}
            </div>
            {packShown.length > PACK_MAX ? (
              <p className="m-0 text-xs text-muted">
                {S.picker.packMore(PACK_MAX, packShown.length)}
              </p>
            ) : null}
          </section>
        ) : null}
        {none ? <p className="m-0 text-sm text-muted">{S.picker.none}</p> : null}
      </div>
    </Dialog>
  );
}
