/** 模擬畫像：選零件、拖滑桿拼出一張臉，用鉛筆、炭筆畫出來。規格：docs/refactor/specs/photofit.md */
import { Dices, RotateCcw, Shuffle } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Button, Checkbox, Field, Section, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { facePicture, lineupPicture, nameOf, seenBy, sheetPicture, wordsOf } from './art';
import {
  type FitDoc,
  MARKS,
  MOODS,
  type NumKey,
  PARTS,
  type PartKey,
  plainFace,
  randomFace,
  SHEETS,
  STYLES,
  tool,
} from './model';
import {
  MARK_LABEL,
  MOOD_LABEL,
  NUM_LABEL,
  PART_LABEL,
  S,
  SHEET_HEADING,
  SHEET_LABEL,
  STYLE_LABEL,
  VALUE_LABEL,
} from './strings';
import { mistakes } from './words';

const F = createDocFields(tool);
const nextSeed = (n: number) => ((n * 7919 + 104729) % 99999) + 1;
function Num({ k }: { k: NumKey }) {
  return (
    <F.Slide
      label={NUM_LABEL[k]}
      min={0}
      max={100}
      get={(d) => d.face[k]}
      set={(d, v) => {
        d.face[k] = v;
      }}
    />
  );
}
function Part({ k, columns = 3 }: { k: PartKey; columns?: 2 | 3 | 4 }) {
  return (
    <F.Seg
      label={PART_LABEL[k]}
      columns={columns}
      get={(d) => d.face[k] as string}
      set={(d, v) => {
        (d.face as Record<string, unknown>)[k] = v;
      }}
      options={PARTS[k].map((v) => ({ value: v as string, label: VALUE_LABEL[k][v]! }))}
    />
  );
}
function FaceTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="整張臉" persistKey="photofit:face">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            icon={<Dices />}
            data-testid="fit-random"
            onClick={() =>
              tool.edit((d) => {
                d.seed = nextSeed(d.seed);
                d.face = randomFace(d.seed);
              })
            }
          >
            隨機一張臉
          </Button>
          <Button
            icon={<RotateCcw />}
            onClick={() =>
              tool.edit((d) => {
                d.face = plainFace();
              })
            }
          >
            從普通的臉開始
          </Button>
        </div>
        <F.Seg
          label="畫法"
          columns={3}
          {...F.on('style')}
          options={STYLES.map((v) => ({ value: v, label: STYLE_LABEL[v] }))}
        />
        <F.Num
          label="編號"
          hint="換一個編號，頭髮和筆觸會重畫，臉不變。"
          min={1}
          max={99999}
          {...F.on('seed')}
        />
      </Section>
      <Section title="臉型" persistKey="photofit:shape">
        {(['faceW', 'faceL', 'jaw', 'chin', 'cheek', 'skin', 'age', 'neck'] as const).map((k) => (
          <Num key={k} k={k} />
        ))}
      </Section>
    </div>
  );
}
function FeaturesTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="眼睛和眉毛" persistKey="photofit:eyes">
        <Part k="eyes" />
        <Num k="eyeSize" />
        <Num k="eyeGap" />
        <Num k="eyeTilt" />
        <Part k="brows" />
        <Num k="browH" />
        <Num k="browTilt" />
        <Num k="browThick" />
      </Section>
      <Section title="鼻子、嘴巴、耳朵" persistKey="photofit:nose">
        <Part k="nose" />
        <Num k="noseL" />
        <Num k="noseW" />
        <Part k="mouth" />
        <Num k="mouthW" />
        <Num k="lipT" />
        <Num k="mouthCurve" />
        <Num k="earSize" />
      </Section>
    </div>
  );
}
function HairTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="頭髮和鬍子" persistKey="photofit:hair">
        <Part k="hair" />
        <Num k="hairTone" />
        <Part k="beard" columns={4} />
      </Section>
      <Section title="戴的和穿的" persistKey="photofit:wear">
        <Part k="glasses" columns={4} />
        <Part k="hat" />
        <Part k="cover" />
        <Part k="clothes" />
      </Section>
      <Section title="特徵" persistKey="photofit:marks">
        <div className="grid grid-cols-2 gap-2">
          {MARKS.map((m) => (
            <MarkBox key={m} m={m} />
          ))}
        </div>
      </Section>
    </div>
  );
}
function MarkBox({ m }: { m: (typeof MARKS)[number] }) {
  const on = tool.use((d) => d.face.marks.includes(m));
  return (
    <Checkbox
      label={MARK_LABEL[m]}
      checked={on}
      onCheckedChange={(v) =>
        tool.edit((d) => {
          d.face.marks = MARKS.filter((x) => (x === m ? v : d.face.marks.includes(x)));
        })
      }
    />
  );
}
function WitnessTab() {
  const d = useDeferredValue(tool.use((v) => v));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {d.witnesses.map((w, i) => {
        const wrong = mistakes(d.face, seenBy(d, i));
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: 固定三個人，不會換順序
          <Section key={i} title={nameOf(d, i)} persistKey={`photofit:witness-${i}`}>
            <F.Text
              label="身分"
              maxLength={20}
              get={(v) => v.witnesses[i]!.name}
              set={(v, t) => {
                v.witnesses[i]!.name = t;
              }}
            />
            <F.Slide
              label="記得多準"
              hint="100 完全正確，越小記錯越多。"
              min={0}
              max={100}
              get={(v) => v.witnesses[i]!.memory}
              set={(v, n) => {
                v.witnesses[i]!.memory = n;
              }}
            />
            <F.Seg
              label="印象"
              get={(v) => v.witnesses[i]!.mood}
              set={(v, m) => {
                v.witnesses[i]!.mood = m;
              }}
              options={MOODS.map((v) => ({ value: v, label: MOOD_LABEL[v] }))}
            />
            <F.Text
              label="證詞"
              hint="空著就照他記得的樣子自動寫。"
              rows={4}
              maxLength={300}
              placeholder={w.words ? undefined : wordsOf(d, i)}
              get={(v) => v.witnesses[i]!.words}
              set={(v, t) => {
                v.witnesses[i]!.words = t;
              }}
            />
            <Field label="哪裡記錯了" hint="只有你看得到，不會畫在圖上。">
              <ul className="flex flex-col gap-1 text-sm" data-testid={`fit-wrong-${i}`}>
                {(wrong.length ? wrong : ['都沒有記錯']).map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </Field>
          </Section>
        );
      })}
      <Button
        icon={<Shuffle />}
        onClick={() =>
          tool.edit((v) => {
            v.seed = nextSeed(v.seed);
          })
        }
      >
        換一種記錯的方式
      </Button>
    </div>
  );
}
function SheetTab() {
  const kind = tool.use((d) => d.sheet);
  return (
    <Section title="畫像單" persistKey="photofit:sheet">
      <F.Seg
        label="樣子"
        {...F.on('sheet')}
        options={SHEETS.map((v) => ({ value: v, label: SHEET_LABEL[v] }))}
      />
      <F.Text label="標題" placeholder={SHEET_HEADING[kind]} maxLength={20} {...F.on('heading')} />
      <F.Text label="對象" maxLength={30} {...F.on('who')} />
      <F.Text
        label="資料"
        hint="一行一個，寫成「項目：內容」。"
        rows={5}
        maxLength={400}
        {...F.on('info')}
      />
      <F.Text label="備註" rows={3} maxLength={300} {...F.on('note')} />
      <F.Text label="案件編號" maxLength={24} {...F.on('caseNo')} />
      <F.Text
        label={kind === 'missing' ? '聯絡方式' : '簽名'}
        hint={kind === 'missing' ? '印在下面一條一條可以撕走的紙上。' : undefined}
        maxLength={16}
        {...F.on('sign')}
      />
      {kind === 'missing' ? null : <F.Switch label="蓋章" {...F.on('stamp')} />}
      <F.Switch label="舊舊的紙" {...F.on('worn')} />
    </Section>
  );
}
const recordOf = (d: FitDoc): string =>
  d.witnesses.map((_, i) => `【${nameOf(d, i)}】\n${wordsOf(d, i)}`).join('\n\n');
const answersOf = (d: FitDoc): string =>
  d.witnesses
    .map((_, i) => {
      const wrong = mistakes(d.face, seenBy(d, i));
      return `【${nameOf(d, i)}】\n${wrong.length ? wrong.map((t) => `・${t}`).join('\n') : '都沒有記錯'}`;
    })
    .join('\n\n');

export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const [view, setView] = useState('face');
  const views = useMemo(
    () => [
      { value: 'face', label: '畫像', picture: () => facePicture(d) },
      { value: 'lineup', label: '目擊者', picture: () => lineupPicture(d) },
      { value: 'sheet', label: '畫像單', picture: () => sheetPicture(d) },
    ],
    [d],
  );
  return (
    <PictureToolShell
      tool={tool}
      id="fit"
      name={S.name}
      title={d.who.trim() || S.name}
      usage={S.usage}
      view={view}
      onView={setView}
      onTab={(t) => {
        if (t === 'witness') setView('lineup');
        else if (t === 'sheet') setView('sheet');
        else if (t !== 'output' && view === 'lineup') setView('face');
      }}
      tabs={[
        { value: 'face', label: '臉', content: <FaceTab /> },
        { value: 'features', label: '五官', content: <FeaturesTab /> },
        { value: 'hair', label: '髮型和穿戴', content: <HairTab /> },
        { value: 'witness', label: '目擊者', content: <WitnessTab /> },
        { value: 'sheet', label: '畫像單', content: <SheetTab /> },
      ]}
      views={views}
      output={
        <Section title="文字" persistKey="photofit:text">
          <TextOutputPanel title="三個人的證詞" text={recordOf(d)} />
          <TextOutputPanel title="哪裡記錯了（自己看）" text={answersOf(d)} />
        </Section>
      }
    />
  );
}
