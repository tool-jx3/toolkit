/** 旋律謎題：寫旋律 → 譜的圖、音檔、玩家彈對才解開的網頁。規格：docs/refactor/specs/melody-puzzle.md */
import { useCallback, useDeferredValue, useMemo } from 'react';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Notice, Section, Select } from '@/ui';
import { AudioExport } from '@/ui/AudioExport';
import { createDocFields } from '@/ui/docFields';
import { Field } from '@/ui/Field';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { legendPicture, scorePicture } from './art';
import { type MelodyConfig, mountMelody } from './engine';
import {
  buildHtml,
  htmlFileName,
  libs,
  melodyAudio,
  playConfig,
  playCss,
  secondsOf,
} from './exportHtml';
import {
  KEY_MARKS,
  LISTENS,
  type MelodyDoc,
  PAPERS,
  SCORES,
  SYMBOL_SETS,
  tool,
  VOICES,
} from './model';
import { answerOf, KEYS, MAX_NOTES, parseMelody } from './rules';
import {
  KEY_LABEL,
  LISTEN_LABEL,
  MARK_LABEL,
  PAPER_LABEL,
  S,
  SCORE_LABEL,
  SYMBOL_LABEL,
  TUNES,
  VOICE_LABEL,
} from './strings';

const F = createDocFields(tool);
const mount = (root: HTMLElement, config: MelodyConfig) => mountMelody(root, config, libs);

function ScoreTab() {
  const score = tool.use((d) => d.score);
  const m = useMemo(() => parseMelody(score), [score]);
  const n = m.bars.flat().length;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="旋律" persistKey="melody-puzzle:score">
        <Field label="現成的旋律">
          <Select
            value=""
            placeholder="選一首換上…"
            onValueChange={(v) => {
              const t = TUNES[Number(v)];
              if (t)
                tool.edit((d) => {
                  d.score = t.score;
                  d.bpm = t.bpm;
                });
            }}
            options={TUNES.map((t, i) => ({ value: String(i), label: t.name }))}
          />
        </Field>
        <F.Text
          label="簡譜"
          rows={5}
          maxLength={600}
          hint="1～7 是音、0 是休止；' 高八度、, 低八度；- 多一拍、_ 減半；| 分小節。"
          testId="melody-score"
          {...F.on('score')}
        />
        {m.bad.length > 0 && (
          <Notice tone="warning">
            看不懂，先略過：{[...new Set(m.bad)].slice(0, 8).join('　')}
          </Notice>
        )}
        {n >= MAX_NOTES && (
          <Notice tone="warning">最多 {MAX_NOTES} 個音，後面的沒有放進來。</Notice>
        )}
        <F.Pick
          label="調"
          {...F.on('key')}
          options={KEYS.map((v) => ({ value: v, label: KEY_LABEL[v] }))}
        />
        <F.Slide label="速度" min={40} max={200} unit="拍／分" {...F.on('bpm')} />
        <F.Seg
          label="音色"
          {...F.on('voice')}
          options={VOICES.map((v) => ({ value: v, label: VOICE_LABEL[v] }))}
        />
      </Section>
      <Section title="譜" persistKey="melody-puzzle:paper">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="右上角的小字" maxLength={60} {...F.on('note')} />
        <F.Seg
          label="紙"
          {...F.on('paper')}
          options={PAPERS.map((v) => ({ value: v, label: PAPER_LABEL[v] }))}
        />
        <F.Seg
          label="符號"
          {...F.on('symbols')}
          options={SYMBOL_SETS.map((v) => ({ value: v, label: SYMBOL_LABEL[v] }))}
        />
      </Section>
    </div>
  );
}
function PlayTab() {
  return (
    <Section title="玩家的網頁" persistKey="melody-puzzle:play">
      <F.Text label="開始前" rows={3} maxLength={300} {...F.on('intro')} />
      <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
      <F.Text label="彈對之後" rows={4} maxLength={600} {...F.on('win')} />
      <F.Pick
        label="放哪一種譜"
        {...F.on('clue')}
        options={[
          { value: 'none', label: '不放（譜另外給）' },
          ...SCORES.map((v) => ({ value: v, label: SCORE_LABEL[v] })),
        ]}
      />
      <F.Pick
        label="琴鍵上寫什麼"
        {...F.on('marks')}
        options={KEY_MARKS.map((v) => ({ value: v, label: MARK_LABEL[v] }))}
      />
      <F.Pick
        label="聽旋律"
        hint="可以聽的時候，旋律會直接放在網頁裡。"
        {...F.on('listen')}
        options={LISTENS.map((v) => ({ value: v, label: LISTEN_LABEL[v] }))}
      />
      <F.Switch label="寫出總共幾個音" {...F.on('count')} />
    </Section>
  );
}
export function App() {
  const d: MelodyDoc = useDeferredValue(tool.use((v) => v));
  const config = useMemo(() => playConfig(d), [d]);
  const n = useMemo(() => answerOf(parseMelody(d.score), d.key).length, [d.score, d.key]);
  const views = useMemo(
    () => [
      ...SCORES.map((v) => ({
        value: v,
        label: SCORE_LABEL[v],
        picture: () => scorePicture(d, v),
      })),
      { value: 'legend', label: '對照表', picture: () => legendPicture(d) },
    ],
    [d],
  );
  const build = useCallback(() => buildHtml(tool.now()), []);
  return (
    <PictureToolShell
      tool={tool}
      id="melody"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'score', label: '旋律', content: <ScoreTab /> },
        { value: 'play', label: '玩家', content: <PlayTab /> },
      ]}
      play={{
        config,
        css: playCss,
        mount,
        build,
        fileName: htmlFileName(d),
        disabled: !n,
        note: '玩家用瀏覽器打開就能彈，手機也可以。線索要彈對才解得開。',
      }}
      views={views}
      below={`${n} 個音，大約 ${Math.round(secondsOf(d))} 秒。`}
      output={
        <Section title="聲音" persistKey="melody-puzzle:audio">
          <AudioExport
            current={{ name: d.title.trim() || S.name, build: () => melodyAudio(tool.now()) }}
            disabled={!n}
            testId="melody-audio"
          />
        </Section>
      }
    />
  );
}
