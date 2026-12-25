/** 別的工具的「檢查年代」：把那邊的文字拿來查，不改內容、不存任何東西 */
import { useMemo, useState } from 'react';
import { Field, FieldRow, Notice, NumberInput, Select } from '@/ui';
import { PLACES, type PlaceId } from './data';
import { Found, foundIn } from './Found';
import { findItems, MAX_YEAR, MIN_YEAR, yearInText } from './lookup';
import { PLACE_LABEL, S } from './strings';

/** 年代考證查詢最後看的地方與年份 */
function lastSeen(): { place: PlaceId; year: number } {
  try {
    const d = JSON.parse(localStorage.getItem('trpg-toolkit:era-check') ?? '')?.state?.data;
    if (PLACES.includes(d.place) && d.year >= MIN_YEAR && d.year <= MAX_YEAR)
      return { place: d.place, year: d.year };
  } catch {
    /* 沒用過 */
  }
  return { place: 'jp', year: 1925 };
}

export function CheckPanel({ text }: { text: string }) {
  const said = useMemo(() => yearInText(text), [text]);
  const [place, setPlace] = useState(() => lastSeen().place);
  const [year, setYear] = useState(() =>
    said ? Math.min(MAX_YEAR, Math.max(MIN_YEAR, said.year)) : lastSeen().year,
  );
  const hits = useMemo(() => findItems(text), [text]);
  const rows = useMemo(() => foundIn(hits, place, year), [hits, place, year]);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <FieldRow columns={2}>
        <Field label="舞台">
          <Select
            value={place}
            onValueChange={(v) => setPlace(v as PlaceId)}
            options={PLACES.map((p) => ({ value: p, label: PLACE_LABEL[p] }))}
          />
        </Field>
        <Field label="年份" hint={said ? `劇本裡寫了「${said.as}」。` : undefined}>
          <NumberInput
            value={year}
            min={MIN_YEAR}
            max={MAX_YEAR}
            precision={0}
            onChange={setYear}
          />
        </Field>
      </FieldRow>
      {rows.length ? (
        <>
          <p role="status" className="m-0 text-sm font-bold">
            {S.text.found(rows.length)}
          </p>
          {rows[0]?.look.state === 'none' ? null : <Notice tone="success">{S.text.ok}</Notice>}
          <Found rows={rows} place={place} year={year} text={text} />
          <p className="m-0 text-sm text-muted">{S.text.limit}</p>
        </>
      ) : (
        <p role="status" className="m-0 text-sm text-muted">
          {S.text.none}
        </p>
      )}
    </div>
  );
}
