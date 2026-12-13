/**
 * 「故事」分頁（規格 F80～F83）：導入、結局（兩人共用或各自）、最後一段提示、GM 備忘。
 * 第二批的 PL 用 HTML 會用到導入與結局；這一批寫進 GM 台本。
 */
import { Field, Section, Segmented } from '@/ui';
import { setEnding, setSeparateEndings, setStory } from './actions';
import { TextField } from './fields';
import { LIMITS, SIDES, sideLetter } from './model';
import { useDoc } from './store';
import { S } from './strings';

export function StoryTab() {
  const st = useDoc((s) => s.data.story);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="m-0 text-xs text-muted">{S.story.lead}</p>
      <Section title={S.story.storyTitle} persistKey="era-map-puzzle:story">
        <Field label={S.story.intro} hint={S.story.introHint}>
          <TextField
            rows={4}
            value={st.intro}
            max={LIMITS.story}
            onChange={(v) => setStory('intro', v)}
          />
        </Field>
        <Field label={S.story.endingMode}>
          <Segmented<'shared' | 'separate'>
            value={st.separateEndings ? 'separate' : 'shared'}
            onValueChange={(v) => setSeparateEndings(v === 'separate')}
            options={[
              { value: 'shared', label: S.story.endingShared },
              { value: 'separate', label: S.story.endingSeparate },
            ]}
            fullWidth
          />
        </Field>
        {st.separateEndings ? (
          SIDES.map((s) => (
            <Field key={s} label={S.story.endingFor(sideLetter(s))}>
              <TextField
                rows={3}
                value={st.endings[s]}
                max={LIMITS.story}
                onChange={(v) => setEnding(s, v)}
              />
            </Field>
          ))
        ) : (
          <Field label={S.story.ending}>
            <TextField
              rows={3}
              value={st.ending}
              max={LIMITS.story}
              onChange={(v) => setStory('ending', v)}
            />
          </Field>
        )}
      </Section>
      <Section title={S.story.gmTitle} persistKey="era-map-puzzle:gm">
        <Field label={S.story.hint} hint={S.story.hintHint}>
          <TextField
            rows={2}
            value={st.hint}
            max={LIMITS.story}
            onChange={(v) => setStory('hint', v)}
          />
        </Field>
        <Field label={S.story.notes} hint={S.story.notesHint}>
          <TextField
            rows={3}
            value={st.notes}
            max={LIMITS.story}
            onChange={(v) => setStory('notes', v)}
          />
        </Field>
      </Section>
    </div>
  );
}
