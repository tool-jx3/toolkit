/**
 * 基本資料（規格 F10～F12）：名字、真身、年齡、性別、PL 名、參加夢的分配、介紹、備忘。
 */
import { Field, FieldRow, Toggle } from '@/ui';
import { setDreamShare, setName, setText } from './actions';
import { Area, Text } from './controls';
import type { Character } from './model';
import { S } from './strings';

export function InfoTab({ character: c }: { character: Character }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Field label={S.info.name}>
        <Text
          value={c.name}
          placeholder={S.info.namePlaceholder}
          onChange={(e) => setName(c.id, e.target.value)}
        />
      </Field>
      <FieldRow columns={2}>
        <Field label={S.info.trueForm}>
          <Text
            value={c.trueForm}
            placeholder={S.info.trueFormPlaceholder}
            onChange={(e) => setText('trueForm', e.target.value)}
          />
        </Field>
        <Field label={S.info.player}>
          <Text value={c.player} onChange={(e) => setText('player', e.target.value)} />
        </Field>
      </FieldRow>
      <FieldRow columns={2}>
        <Field label={S.info.age}>
          <Text value={c.age} onChange={(e) => setText('age', e.target.value)} />
        </Field>
        <Field label={S.info.gender}>
          <Text value={c.gender} onChange={(e) => setText('gender', e.target.value)} />
        </Field>
      </FieldRow>
      <Field label={S.info.dreamShare} hint={S.info.dreamShareHint} layout="inline">
        <Toggle checked={c.dreamShare} onCheckedChange={setDreamShare} />
      </Field>
      <Field label={S.info.intro} hint={S.info.introHint}>
        <Area value={c.intro} rows={4} onChange={(e) => setText('intro', e.target.value)} />
      </Field>
      <Field label={S.info.memo} hint={S.info.memoHint}>
        <Area value={c.memo} rows={4} onChange={(e) => setText('memo', e.target.value)} />
      </Field>
    </div>
  );
}
