/** 寫實人體的滑桿：身體、臉、眉毛與睫毛。資料是本站自己的檔案（MakeHuman 的 CC0 資料），用到了才下載。 */
import { Dices, ScanFace } from 'lucide-react';
import { lazy, Suspense, useRef, useState } from 'react';
import { Button, Chips, Notice, ProgressBar, Section, Segmented, TextInput } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { ImageChoice } from '@/ui/ImageChoice';
import { REAL_BROWS, REAL_LASHES } from './avatar';
import { type AvatarDoc, tool } from './model';
import {
  BODY_DETAILS,
  DETAIL_LABEL,
  FACE_DETAILS,
  FACE_KEYS,
  MAIN_LABEL,
  PEOPLE,
  randomFace,
  SHAPE_LABEL,
} from './real/people';
import { type DetailKey, FACE_SHAPES, type MainKey, REAL_LIMITS } from './real/sizes';
import { openReal, useReal } from './real/store';
import { thumbUrl } from './thumbs';

/** 連著臉部特徵點的表，用到了才載入 */
const FacePhoto = lazy(() => import('./FacePhoto'));
const F = createDocFields(tool);
const K = (k: string) => `avatar-studio:real-${k}`;
const sizes = (d: AvatarDoc) => d.now.loaded.real.sizes;

const HINT: Partial<Record<MainKey, string>> = {
  gender: '往左女性、往右男性；停在中間就是中性的樣子。',
  ideal: '往右頭小、腿長，像模特兒。',
};
function Main({ keys }: { keys: readonly MainKey[] }) {
  return keys.map((k) => {
    const [, min, max] = REAL_LIMITS[k];
    return (
      <F.Slide
        key={k}
        label={MAIN_LABEL[k]}
        hint={HINT[k]}
        min={min}
        max={max}
        unit={k === 'height' ? '公分' : k === 'age' ? '歲' : '%'}
        get={(d) => sizes(d)[k]}
        set={(d, v) => {
          sizes(d)[k] = v;
        }}
      />
    );
  });
}
function Details({ keys }: { keys: readonly DetailKey[] }) {
  return keys.map((k) => (
    <F.Slide
      key={k}
      label={DETAIL_LABEL[k]}
      min={-100}
      max={100}
      get={(d) => sizes(d).more[k] ?? 0}
      set={(d, v) => {
        if (v) sizes(d).more[k] = v;
        else delete sizes(d).more[k];
      }}
    />
  ));
}

/** 還沒下載好時說明狀況；好了就不出現 */
export function RealState() {
  const state = useReal((s) => s.state);
  if (state === 'busy') return <ProgressBar label="正在準備寫實人體" value={null} />;
  if (state !== 'failed') return null;
  return (
    <Notice tone="warning">
      <span className="flex flex-col items-start gap-2">
        寫實人體的資料下載不了，請確認網路。
        <Button size="sm" onClick={() => void openReal()}>
          再試一次
        </Button>
      </span>
    </Notice>
  );
}

/** 身體分頁 */
export function RealBodyPart() {
  const female = tool.use((d) => sizes(d).gender < 100);
  const now = tool.use((d) => JSON.stringify(sizes(d)));
  return (
    <>
      <Section title="現成的樣子" persistKey={K('people')}>
        <Chips
          aria-label="現成的樣子"
          size="md"
          items={PEOPLE.map((p) => ({ value: p.id, label: p.name }))}
          value={PEOPLE.find((p) => JSON.stringify(p.sizes) === now)?.id ?? null}
          onPick={(id) =>
            tool.edit((d) => {
              const p = PEOPLE.find((v) => v.id === id);
              if (p) d.now.loaded.real.sizes = structuredClone(p.sizes);
            })
          }
        />
      </Section>
      <Section title="整個人" persistKey={K('main')}>
        <Main keys={['gender', 'age', 'height', 'weight', 'muscle', 'ideal']} />
        {female ? <Main keys={['bust', 'firm']} /> : null}
      </Section>
      <Section
        title="長相像哪裡的人"
        description="三項照比例混在一起，膚色也會跟著變。"
        persistKey={K('race')}
      >
        <Main keys={['asian', 'european', 'african']} />
      </Section>
      {BODY_DETAILS.map((g) => (
        <Section key={g.title} title={g.title} persistKey={K(g.title)} defaultOpen={false}>
          <Details keys={g.keys} />
        </Section>
      ))}
    </>
  );
}

/** 臉的分頁 */
export function RealFacePart() {
  const [find, setFind] = useState('');
  const [photo, setPhoto] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const shape = tool.use((d) => sizes(d).shape);
  const brow = tool.use((d) => d.now.loaded.real.brow);
  const lash = tool.use((d) => d.now.loaded.real.lash);
  const hits = FACE_KEYS.filter((k) => DETAIL_LABEL[k].includes(find.trim()));
  return (
    <>
      <Section title="臉型與五官" persistKey={K('face')}>
        <Chips
          aria-label="臉型"
          size="md"
          items={FACE_SHAPES.map((v) => ({ value: v, label: SHAPE_LABEL[v] }))}
          value={shape}
          onPick={(v) =>
            tool.edit((d) => {
              sizes(d).shape = FACE_SHAPES.find((s) => s === v) ?? 'none';
            })
          }
        />
        <div className="flex flex-wrap gap-2">
          <Button ref={opener} size="sm" icon={<ScanFace />} onClick={() => setPhoto(true)}>
            從照片對臉型
          </Button>
          <Button
            size="sm"
            icon={<Dices />}
            onClick={() =>
              tool.edit((d) => {
                d.now.loaded.real.sizes = randomFace(sizes(d));
              })
            }
          >
            隨機一張臉
          </Button>
          <Button
            size="sm"
            onClick={() =>
              tool.edit((d) => {
                const s = sizes(d);
                s.shape = 'none';
                for (const k of FACE_KEYS) delete s.more[k];
              })
            }
          >
            臉回到原本的樣子
          </Button>
        </div>
        {photo ? (
          <Suspense fallback={<ProgressBar label="正在準備" value={null} />}>
            <FacePhoto onClose={() => setPhoto(false)} returnFocus={opener.current} />
          </Suspense>
        ) : null}
        <TextInput
          aria-label="找滑桿"
          placeholder="找滑桿，例如：鼻"
          value={find}
          onChange={(e) => setFind(e.target.value)}
        />
        {find.trim() ? (
          hits.length ? (
            <Details keys={hits} />
          ) : (
            <p className="m-0 text-sm text-muted">沒有符合的滑桿。</p>
          )
        ) : (
          FACE_DETAILS.map((g) => (
            <Section
              key={g.title}
              title={g.title}
              persistKey={K(`face-${g.title}`)}
              defaultOpen={false}
            >
              <Details keys={g.keys} />
            </Section>
          ))
        )}
      </Section>
      <Section title="眉毛與睫毛" persistKey={K('hair')}>
        <ImageChoice
          label="眉毛"
          value={brow}
          options={[
            { value: 'none', label: '沒有' },
            ...REAL_BROWS.map((v, i) => ({
              value: v,
              label: `${i + 1}`,
              image: thumbUrl('brow', v),
            })),
          ]}
          onChange={(v) =>
            tool.edit((d) => {
              d.now.loaded.real.brow = v;
            })
          }
        />
        <Segmented
          aria-label="睫毛"
          fullWidth
          value={lash}
          options={REAL_LASHES.map((v) => ({
            value: v as string,
            label: { none: '沒有睫毛', lash1: '自然', lash2: '濃密' }[v],
          }))}
          onValueChange={(v) =>
            tool.edit((d) => {
              d.now.loaded.real.lash = v;
            })
          }
        />
      </Section>
    </>
  );
}
