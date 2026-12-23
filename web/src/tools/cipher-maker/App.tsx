/**
 * 密碼與符號謎題：打一句話，做成密碼或符號的道具圖，附解答、對照表與三層提示。
 * 規格：docs/refactor/specs/cipher-maker.md。
 */
import { Copy, Dices } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { copyText } from '@/core/files';
import {
  Button,
  Chips,
  Field,
  FieldRow,
  type IssueItem,
  IssueList,
  Section,
  Segmented,
  Tabs,
  useToast,
} from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { type CipherId, canGroup, encode, keyLetters, NUMBER_MODES, verify } from './ciphers';
import { isGraphic } from './glyphs';
import { applySample, type CipherDoc, LIMITS, PLAIN_MAX, SAMPLES, THEMES, tool } from './model';
import { composePicture, type PictureKind } from './picture';
import { CIPHER_GROUPS, CIPHER_INFO, gmText, hintsOf, NUMBER_LABELS } from './strings';
import { type LoadedBook, useTelegraph } from './telegraph';

const F = createDocFields(tool);
const range = (k: keyof typeof LIMITS) => ({ min: LIMITS[k][0], max: LIMITS[k][1], step: 1 });

const USAGE = [
  '「密碼」分頁選一種密碼、打上要藏的話；中文用注音鍵盤、中文電碼、換行抄寫、柵欄、挖洞的格板。',
  '預覽上方切換「謎題」「解答」「對照表」；挖洞的格板的對照表就是要剪下來的那張。',
  '「外觀」分頁改紙的顏色、大小與外框，也可以把對照表一起印在謎題上。',
  '「主持人」分頁有三層提示，玩家卡住時由淺到深給。',
  '「匯出」存目前這張圖，或把謎題、解答、對照表和提示打包成 ZIP。',
];

function useResult() {
  const now = tool.use((d) => d);
  const d = useDeferredValue(now);
  const { book, failed } = useTelegraph(d.params.cipher === 'telegraph', d.params.telegraphBook);
  return useMemo(() => {
    const e = encode(d.plain, d.params, book);
    if (failed) e.error = '電碼本下載失敗，請重新整理頁面再試一次。';
    return { d, e, book, ok: !e.error && verify(d.plain, d.params, e, book) };
  }, [d, book, failed]);
}
type Result = ReturnType<typeof useResult>;

function CipherTab() {
  const p = tool.use((d) => d.params);
  const info = CIPHER_INFO[p.cipher];
  const c = p.cipher;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="範例" persistKey="cipher-maker:samples">
        <Chips
          aria-label="範例"
          items={SAMPLES.map((s) => ({ value: s.id, label: s.label }))}
          onPick={(id) => {
            const s = SAMPLES.find((x) => x.id === id);
            if (s) applySample(s);
          }}
        />
      </Section>
      <Section title="密碼" persistKey="cipher-maker:cipher">
        <F.Pick<CipherId>
          label="種類"
          hint={info.accepts}
          testId="cipher-kind"
          get={(d) => d.params.cipher}
          set={(d, v) => {
            d.params.cipher = v;
          }}
          options={CIPHER_GROUPS.map((g) => ({
            label: g.label,
            options: g.ids.map((id) => ({
              value: id,
              label: CIPHER_INFO[id].name,
              description: CIPHER_INFO[id].desc,
            })),
          }))}
        />
        <F.Text
          label="要藏的話"
          testId="cipher-plain"
          rows={3}
          maxLength={PLAIN_MAX}
          get={(d) => d.plain}
          set={(d, v) => {
            d.plain = v;
          }}
        />
        {c === 'caesar' ? (
          <F.Slide
            label="往後移幾格"
            {...range('shift')}
            get={(d) => d.params.shift}
            set={(d, v) => {
              d.params.shift = v;
            }}
          />
        ) : null}
        {c === 'vigenere' || c === 'autokey' || c === 'columns' ? (
          <F.Text
            label="鑰匙字"
            hint={
              c === 'columns'
                ? '英文字母，可以不填。填了就用它的字數當欄數，照字母順序決定先抄哪一欄。'
                : '英文字母；空白與其他字會略過。'
            }
            maxLength={30}
            get={(d) => d.params.key}
            set={(d, v) => {
              d.params.key = v;
            }}
          />
        ) : null}
        {c === 'columns' ? (
          <F.Slide
            label="一排幾個字"
            {...range('columns')}
            disabled={!!keyLetters(p.key)}
            get={(d) => d.params.columns}
            set={(d, v) => {
              d.params.columns = v;
            }}
          />
        ) : null}
        {c === 'rail' ? (
          <F.Slide
            label="幾條線"
            {...range('rails')}
            get={(d) => d.params.rails}
            set={(d, v) => {
              d.params.rails = v;
            }}
          />
        ) : null}
        {c === 'number' ? (
          <F.Pick
            label="編法"
            get={(d) => d.params.numberMode}
            set={(d, v) => {
              d.params.numberMode = v;
            }}
            options={NUMBER_MODES.map((m) => ({ value: m, label: NUMBER_LABELS[m] }))}
          />
        ) : null}
        {c === 'zhuyin' ? (
          <F.Seg
            label="方向"
            get={(d) => d.params.zhuyinMode}
            set={(d, v) => {
              d.params.zhuyinMode = v;
            }}
            options={[
              { value: 'keys', label: '注音變英數' },
              { value: 'zhuyin', label: '英數變注音' },
            ]}
          />
        ) : null}
        {c === 'telegraph' ? (
          <F.Seg
            label="電碼本"
            hint="兩地的電碼本不同，道具寫清楚是哪一本。"
            get={(d) => d.params.telegraphBook}
            set={(d, v) => {
              d.params.telegraphBook = v;
            }}
            options={[
              { value: 'tw', label: '台灣' },
              { value: 'cn', label: '中國大陸' },
            ]}
          />
        ) : null}
        {c === 'grille' ? (
          <>
            <F.Slide
              label="格板大小"
              hint={`${p.grilleSize} × ${p.grilleSize} 格`}
              {...range('grilleSize')}
              get={(d) => d.params.grilleSize}
              set={(d, v) => {
                d.params.grilleSize = v;
              }}
            />
            <F.Text
              label="用來混淆的字"
              hint="沒有洞的格子從這裡隨機挑。貼一段日記或菜單，看起來更自然。"
              rows={3}
              maxLength={1000}
              get={(d) => d.params.filler}
              set={(d, v) => {
                d.params.filler = v;
              }}
            />
            <Button
              icon={<Dices />}
              onClick={() =>
                tool.edit((d) => {
                  d.params.seed = (d.params.seed + 1) % 1e9;
                })
              }
            >
              重新排洞的位置
            </Button>
          </>
        ) : null}
        {canGroup(c) ? (
          <F.Slide
            label="每幾個字空一格"
            hint="0 是照原本的詞；分成固定的組，玩家就看不出詞的長短。"
            {...range('group')}
            get={(d) => d.params.group}
            set={(d, v) => {
              d.params.group = v;
            }}
          />
        ) : null}
      </Section>
    </div>
  );
}

const set =
  <K extends keyof CipherDoc>(k: K) =>
  (d: CipherDoc, v: CipherDoc[K]) => {
    d[k] = v;
  };

function StyleTab() {
  const cipher = tool.use((d) => d.params.cipher);
  const theme = tool.use(
    (d) => THEMES.find((t) => t.paper === d.paper && t.ink === d.ink && t.accent === d.accent)?.id,
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="紙張" persistKey="cipher-maker:paper">
        <Field label="配色">
          <Chips
            aria-label="配色"
            value={theme ?? null}
            items={THEMES.map((t) => ({ value: t.id, label: t.label }))}
            onPick={(id) => {
              const t = THEMES.find((x) => x.id === id);
              if (t)
                tool.edit((d) => {
                  d.paper = t.paper;
                  d.ink = t.ink;
                  d.accent = t.accent;
                });
            }}
          />
        </Field>
        <FieldRow columns={2}>
          <F.Color label="紙" get={(d) => d.paper} set={set('paper')} />
          <F.Color label="墨水" get={(d) => d.ink} set={set('ink')} />
        </FieldRow>
        <F.Color label="解答與對照表的字" get={(d) => d.accent} set={set('accent')} />
        <F.Switch
          label="透明背景"
          hint="只留下符號，疊到自己的圖上用。"
          get={(d) => d.transparent}
          set={set('transparent')}
        />
        <F.Seg
          label="外框"
          get={(d) => d.frame}
          set={set('frame')}
          options={[
            { value: 'none', label: '沒有' },
            { value: 'line', label: '單線' },
            { value: 'double', label: '雙線' },
            { value: 'corner', label: '四角' },
          ]}
        />
      </Section>
      <Section title="大小" persistKey="cipher-maker:size">
        <F.Num
          label="圖的寬度"
          {...range('width')}
          unit="px"
          get={(d) => d.width}
          set={set('width')}
        />
        <F.Slide
          label={isGraphic(cipher) ? '符號大小' : '字的大小'}
          {...range('size')}
          unit="px"
          get={(d) => d.size}
          set={set('size')}
        />
        <F.Slide label="間距" {...range('gap')} unit="px" get={(d) => d.gap} set={set('gap')} />
        <F.Seg
          label="字型"
          get={(d) => d.font}
          set={set('font')}
          options={[
            { value: 'serif', label: '明體' },
            { value: 'sans', label: '黑體' },
            { value: 'mono', label: '等寬' },
          ]}
        />
        {cipher === 'braille' ? (
          <F.Switch
            label="畫出沒有凸起的點"
            get={(d) => d.brailleEmpty}
            set={set('brailleEmpty')}
          />
        ) : null}
      </Section>
      <Section title="印在謎題上的字" persistKey="cipher-maker:text">
        <F.Text label="標題" maxLength={60} get={(d) => d.title} set={set('title')} />
        <F.Text
          label="說明"
          hint="印在密文下面，玩家看得到。"
          rows={2}
          maxLength={300}
          get={(d) => d.note}
          set={set('note')}
        />
        {cipher !== 'grille' ? (
          <F.Switch
            label="把對照表也印上去"
            hint="第一次玩解謎的玩家可以直接查。"
            get={(d) => d.showKey}
            set={set('showKey')}
          />
        ) : null}
      </Section>
    </div>
  );
}

function GmTab({ r }: { r: Result }) {
  const toast = useToast();
  const copy = async (text: string, done: string) => {
    const ok = await copyText(text);
    toast(
      ok ? { title: done, tone: 'success' } : { title: '複製失敗，請手動選取', tone: 'warning' },
    );
  };
  if (r.e.error) return <IssueList items={[{ level: 'error', message: r.e.error }]} />;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="密文"
        persistKey="cipher-maker:cipher-text"
        actions={
          <Button size="sm" icon={<Copy />} onClick={() => void copy(r.e.text, '已複製密文')}>
            複製密文
          </Button>
        }
      >
        <p
          className="m-0 max-h-60 overflow-auto whitespace-pre-wrap break-all rounded-md bg-surface-2 p-3 font-mono text-sm"
          data-testid="cipher-text"
        >
          {r.e.text}
        </p>
      </Section>
      <Section title="三層提示" persistKey="cipher-maker:hints">
        <ol className="m-0 flex flex-col gap-2 pl-5">
          {hintsOf(r.d, r.e).map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ol>
        <Button icon={<Copy />} onClick={() => void copy(gmText(r.d, r.e), '已複製主持人資料')}>
          複製全部（明文、密文、提示）
        </Button>
      </Section>
    </div>
  );
}

const KIND_NAME: Record<PictureKind, string> = { puzzle: '謎題', solution: '解答', key: '對照表' };
const kindName = (k: PictureKind, d: CipherDoc) =>
  k === 'key' && d.params.cipher === 'grille' ? '格板' : KIND_NAME[k];

export function App() {
  const r = useResult();
  const [kind, setKind] = useState<PictureKind>('puzzle');
  const picture = useMemo(() => composePicture(r.d, r.e, kind, r.book), [r, kind]);
  return (
    <DocToolShell
      tool={tool}
      usage={USAGE}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="cipher"
          items={[
            { value: 'cipher', label: '密碼', content: <CipherTab /> },
            { value: 'style', label: '外觀', content: <StyleTab /> },
            { value: 'gm', label: '主持人', content: <GmTab r={r} /> },
            { value: 'export', label: '匯出', content: <ExportTab r={r} kind={kind} /> },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<PictureKind>
            aria-label="看哪一張"
            value={kind}
            onValueChange={setKind}
            options={(['puzzle', 'solution', 'key'] as const).map((k) => ({
              value: k,
              label: kindName(k, r.d),
            }))}
          />
          <PictureStage picture={picture} label="預覽" testId="cipher-canvas" />
          <Status r={r} />
        </div>
      }
    />
  );
}

function Status({ r }: { r: Result }) {
  const items: IssueItem[] = [];
  if (r.e.error) items.push({ level: 'error', message: r.e.error });
  if (r.e.unsupported.length)
    items.push({
      level: 'warning',
      message: `這個密碼寫不出「${r.e.unsupported.slice(0, 12).join('')}」，已經略過。${CIPHER_INFO[r.d.params.cipher].accepts}`,
    });
  if (!r.e.error)
    items.push(
      r.ok
        ? { level: 'info', message: '已經照密文解一次，結果和要藏的話相同。' }
        : { level: 'error', message: '照密文解出來和要藏的話不同，請換一種密碼。' },
    );
  return (
    <div data-testid="cipher-status">
      <IssueList items={items} aria-label="檢查結果" />
    </div>
  );
}

function pictures(d: CipherDoc, r: Pick<Result, 'e'> & { book: LoadedBook | null }) {
  return (['puzzle', 'solution', 'key'] as const).map((k, i) => ({
    name: `${i + 1}-${kindName(k, d)}`,
    picture: composePicture(d, r.e, k, r.book),
  }));
}

function ExportTab({ r, kind }: { r: Result; kind: PictureKind }) {
  const picture = useMemo(() => composePicture(r.d, r.e, kind, r.book), [r, kind]);
  const base = r.d.title.trim() || CIPHER_INFO[r.d.params.cipher].name;
  return (
    <PictureExport
      current={{ name: `${base}-${kindName(kind, r.d)}`, picture }}
      disabled={r.e.error}
      bundle={{
        label: '全部打包（ZIP，含提示）',
        name: base,
        build: () => ({
          pictures: pictures(r.d, r),
          files: [{ name: '主持人資料.txt', data: new TextEncoder().encode(gmText(r.d, r.e)) }],
        }),
      }}
    />
  );
}
