/** 秘匿信封：每個人用自己的密碼拆自己的信。規格：docs/refactor/specs/secret-letter.md */
import { RefreshCw } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Button, Field, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { TextOutputPanel } from '@/ui/TextOutputPanel';
import { envelopePicture, tablePicture } from './art';
import { type LettersConfig, mountLetters } from './engine';
import { buildHtml, htmlFileName, libs, playConfig, playCss } from './exportHtml';
import { type LettersDoc, MAX_LETTERS, PAPERS, tool, WAYS } from './model';
import { codeProblem, makeCodes, tidyCode } from './rules';
import { PAPER_LABEL, S, tableText, WAY_LABEL } from './strings';

const F = createDocFields(tool);
const mount = (root: HTMLElement, config: LettersConfig) => mountLetters(root, config, libs);

function LettersTab({
  picked,
  setPicked,
}: {
  picked: string | null;
  setPicked: (id: string) => void;
}) {
  const letters = tool.use((d) => d.letters);
  const i = pickedIndex(letters, picked);
  const problem = codeProblem(letters, i);
  const at = <K extends 'name' | 'code' | 'text'>(key: K) => ({
    get: (d: LettersDoc) => d.letters[i]?.[key] ?? '',
    set: (d: LettersDoc, v: string) => {
      const l = d.letters[i];
      if (l) l[key] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="信" persistKey="secret-letter:letters">
        <PickList
          aria-label="信"
          data-testid="letter-list"
          items={letters}
          selectedId={picked}
          onSelect={setPicked}
          onItems={(fn) => tool.edit((d) => fn(d.letters))}
          create={() => ({
            id: crypto.randomUUID(),
            name: '',
            code: makeCodes(1, Math.floor(Math.random() * 1e6))[0]!,
            text: '',
          })}
          name={(l) => l.name.trim() || S.noName}
          meta={(l) => l.code}
          max={MAX_LETTERS}
          min={1}
          addLabel="加一封"
          removeLabel="刪掉這封"
        />
        <F.Text label="給誰" maxLength={24} testId="letter-name" {...at('name')} />
        <F.Text
          label="密碼"
          hint="不分大小寫，空白不算。"
          error={problem ? S[problem] : undefined}
          maxLength={24}
          testId="letter-code"
          {...at('code')}
        />
        <F.Text label="內容" rows={7} maxLength={2000} testId="letter-text" {...at('text')} />
        <Button
          icon={<RefreshCw />}
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
              for (const [k, c] of makeCodes(
                d.letters.length,
                d.seed * 7919 + Date.now(),
              ).entries())
                d.letters[k]!.code = c;
            })
          }
        >
          密碼全部重新產生
        </Button>
      </Section>
    </div>
  );
}
function LookTab() {
  const emblem = tool.use((d) => d.emblem);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="玩家的網頁" persistKey="secret-letter:page">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="開始前" rows={3} maxLength={300} {...F.on('intro')} />
        <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
        <F.Seg
          label="怎麼拆"
          {...F.on('way')}
          options={WAYS.map((v) => ({ value: v, label: WAY_LABEL[v] }))}
        />
      </Section>
      <Section title="信封" persistKey="secret-letter:look">
        <F.Seg
          label="紙"
          columns={2}
          {...F.on('paper')}
          options={PAPERS.map((v) => ({ value: v, label: PAPER_LABEL[v] }))}
        />
        <F.Color label="封蠟" {...F.on('wax')} />
        <Field label="封蠟的圖案">
          <EmblemPicker
            value={emblem}
            onChange={(v) =>
              tool.edit((d) => {
                if (v) d.emblem = v;
              })
            }
          />
        </Field>
        <F.Text label="右下角的字" maxLength={20} {...F.on('mark')} />
      </Section>
    </div>
  );
}
const fileOf = (name: string) => `信封-${name.trim() || S.noName}`;
export function App() {
  const d: LettersDoc = useDeferredValue(tool.use((v) => v));
  const [picked, setPicked] = useState<string | null>(null);
  const config = useMemo(() => playConfig(d), [d]);
  const { paper } = d;
  const css = useMemo(() => playCss({ paper }), [paper]);
  const one = d.letters[pickedIndex(d.letters, picked)]!;
  const views = useMemo(
    () => [
      {
        value: 'envelope',
        label: '信封',
        name: fileOf(one.name),
        picture: () => envelopePicture(d, one),
      },
      { value: 'table', label: '密碼表', picture: () => tablePicture(d) },
    ],
    [d, one],
  );
  const build = useCallback(() => buildHtml(tool.now()), []);
  const ready = d.letters.filter((l) => tidyCode(l.code)).length;
  return (
    <PictureToolShell
      tool={tool}
      id="letter"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        {
          value: 'letters',
          label: '信',
          content: <LettersTab picked={picked} setPicked={setPicked} />,
        },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      play={{
        config,
        css,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '同一個檔案傳給所有人，每個人只拆得開自己的那一封。',
        disabled: !ready,
      }}
      views={views}
      bundle={{
        label: '每個人的信封和密碼表（ZIP）',
        pictures: () => [
          ...d.letters.map((l) => ({ name: fileOf(l.name), picture: envelopePicture(d, l) })),
          { name: '主持人-密碼表', picture: tablePicture(d) },
        ],
      }}
      below={`${d.letters.length} 封信${ready < d.letters.length ? `，其中 ${d.letters.length - ready} 封沒有密碼` : ''}。`}
      output={
        <TextOutputPanel
          title="密碼表"
          text={tableText(d.title, d.letters)}
          hint="主持人自己留著。"
        />
      }
    />
  );
}
