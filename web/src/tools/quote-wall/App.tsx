/** 語錄拼貼圖：把一次團的名言塞滿一張圖。規格：docs/refactor/specs/quote-wall.md */

import { Dices } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { parseCcfoliaLog } from '@/ccfolia';
import { decodeText } from '@/core/files';
import { Button, Field, FileDrop, Section, TextInput, useToast } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { estimate, KAI, type Measure, quoteCount, wallPicture } from './art';
import {
  FONTS,
  LOOKS,
  MAX_QUOTE,
  MAX_QUOTES,
  NAMES,
  type QuoteDoc,
  RATIOS,
  type Ratio,
  TINTS,
  tool,
} from './model';
import {
  countLine,
  FONT_LABEL,
  LOOK_LABEL,
  NAME_LABEL,
  RATIO_LABEL,
  S,
  TINT_LABEL,
} from './strings';

const F = createDocFields(tool);
const FONT_LIST = [
  ['Noto Sans TC', 900],
  ['Noto Sans TC', 500],
  ['Noto Serif TC', 900],
  [KAI, 700],
] as const;

/** 用瀏覽器的字型量寬度（量不到就估計） */
function createMeasure(): Measure {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return estimate;
  const seen = new Map<string, number>();
  return (t, f) => {
    const key = `${f.weight} ${f.family} ${t}`;
    let w = seen.get(key);
    if (w === undefined) {
      ctx.font = `${f.weight} 100px ${f.family}`;
      w = ctx.measureText(t).width || estimate(t, f);
      seen.set(key, w);
    }
    return w;
  };
}

function TextTab() {
  const n = tool.use(quoteCount);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="句子" persistKey="quote-wall:lines">
        <F.Text
          label="一行一句"
          hint={`最前面加 ★ 會變大（最多三個）。${countLine(n, MAX_QUOTES)}`}
          rows={14}
          maxLength={12000}
          {...F.on('lines')}
        />
        <F.Seg
          label="「名字：內容」"
          {...F.on('names')}
          options={NAMES.map((v) => ({ value: v, label: NAME_LABEL[v] }))}
        />
      </Section>
      <Section title="標題與落款" persistKey="quote-wall:title">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="落款" hint="劇本名稱、日期。" maxLength={40} {...F.on('credit')} />
      </Section>
    </div>
  );
}
interface Said {
  id: string;
  who: string;
  text: string;
}
const SHOWN = 60;
function LogTab() {
  const toast = useToast();
  const [said, setSaid] = useState<Said[]>([]);
  const [find, setFind] = useState('');
  const key = find.trim().toLowerCase();
  const hits = useMemo(
    () => (key ? said.filter((s) => `${s.who} ${s.text}`.toLowerCase().includes(key)) : said),
    [said, key],
  );
  const read = async (files: File[]) => {
    try {
      const out: Said[] = [];
      for (const f of files) {
        const { text } = decodeText(new Uint8Array(await f.arrayBuffer()));
        for (const m of parseCcfoliaLog(text).messages) {
          const line = m.text.replace(/\s+/g, ' ').trim();
          if (line && !m.system && !m.roll && [...line].length <= MAX_QUOTE)
            out.push({ id: `${out.length}`, who: m.speaker.trim(), text: line });
        }
      }
      setSaid(out);
      if (!out.length)
        toast({
          title: '沒有讀到發言',
          description: '要放 CCFOLIA 匯出的日誌（HTML）。',
          tone: 'warning',
        });
    } catch {
      toast({ title: '讀不了這個檔案', tone: 'danger' });
    }
  };
  return (
    <Section title="從日誌挑句子" persistKey="quote-wall:log">
      <FileDrop
        label="拖放 CCFOLIA 的日誌（HTML）"
        accept=".html,.htm,text/html"
        multiple
        mineFiles="log"
        compact
        onFiles={read}
      />
      {said.length ? (
        <>
          <Field label="找" hint={`讀到 ${said.length} 句（80 字以內），點一下加進圖裡。`}>
            <TextInput
              value={find}
              placeholder="名字或內容"
              onChange={(e) => setFind(e.target.value)}
            />
          </Field>
          <ul
            className="flex max-h-96 min-w-0 flex-col gap-1 overflow-y-auto"
            data-testid="quote-log"
          >
            {hits.slice(0, SHOWN).map((s) => (
              <li key={s.id} className="min-w-0">
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-auto w-full justify-start py-1 text-left whitespace-normal"
                  onClick={() => {
                    tool.edit((d) => {
                      const row = s.who ? `${s.who}：${s.text}` : s.text;
                      d.lines = `${d.lines.replace(/\s+$/, '')}\n${row}`.replace(/^\n/, '');
                    });
                    toast({ title: '加進圖裡了', tone: 'success' });
                  }}
                >
                  {s.who ? `${s.who}：` : ''}
                  {s.text}
                </Button>
              </li>
            ))}
          </ul>
          {hits.length > SHOWN ? (
            <p className="text-sm text-muted">還有 {hits.length - SHOWN} 句，打字縮小範圍。</p>
          ) : null}
        </>
      ) : null}
    </Section>
  );
}
function LookTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="排法" persistKey="quote-wall:layout">
        <F.Pick<Ratio>
          label="圖的比例"
          {...F.on('ratio')}
          options={RATIOS.map((v) => ({ value: v, label: RATIO_LABEL[v] }))}
        />
        <F.Slide label="大小差距" unit="%" min={0} max={100} {...F.on('contrast')} />
        <F.Slide label="間隔" unit="px" min={0} max={40} {...F.on('gap')} />
        <F.Switch label="打亂順序" {...F.on('shuffle')} />
        <Button
          icon={<Dices />}
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一種排法
        </Button>
      </Section>
      <Section title="樣子" persistKey="quote-wall:look">
        <F.Seg
          label="底"
          columns={3}
          {...F.on('look')}
          options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
        />
        <F.Seg
          label="字型"
          {...F.on('font')}
          options={FONTS.map((v) => ({ value: v, label: FONT_LABEL[v] }))}
        />
        <F.Seg
          label="上色"
          hint="照名字上色時，每一行要寫「名字：內容」。"
          {...F.on('tint')}
          options={TINTS.map((v) => ({ value: v, label: TINT_LABEL[v] }))}
        />
        <F.Color label="強調色" {...F.on('accent')} />
      </Section>
    </div>
  );
}
export function App() {
  const d: QuoteDoc = useDeferredValue(usePictureDoc(tool));
  const tick = usePictureFonts(FONT_LIST, d.lines + d.title + d.credit);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型讀好了要重量
  const measure = useMemo(createMeasure, [tick]);
  const views = useMemo(
    () => [{ value: 'wall', label: '拼貼圖', picture: () => wallPicture(d, measure) }],
    [d, measure],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="quote"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'text', label: '句子', content: <TextTab /> },
        { value: 'log', label: '從紀錄挑', content: <LogTab /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      views={views}
    />
  );
}
