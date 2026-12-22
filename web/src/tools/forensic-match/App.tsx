/** 鑑識比對：從嫌疑人的樣本裡找出現場的證據是誰的。規格：docs/refactor/specs/forensic-match.md */
import { Dices } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Button, Section, Segmented, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { forensicPicture } from './art';
import {
  type ForensicDoc,
  KINDS,
  LEVELS,
  MAX_SUSPECTS,
  MIN_SUSPECTS,
  suspectName,
  tool,
  uid,
} from './model';
import { KIND_LABEL, LEVEL_HINT, LEVEL_LABEL, S } from './strings';

const F = createDocFields(tool);

function CaseTab() {
  const list = tool.use((d) => d.suspects);
  const culprit = tool.use((d) => d.culprit);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(list, id);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="嫌疑人" persistKey="forensic-match:suspects">
        <PickList
          aria-label="嫌疑人"
          items={list}
          selectedId={list[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) =>
            tool.edit((d) => {
              fn(d.suspects);
              if (!d.suspects.some((s) => s.id === d.culprit)) d.culprit = '';
            })
          }
          create={() => ({ id: uid(), name: '', note: '' })}
          name={suspectName}
          meta={(s) => (s.id === culprit ? '犯人' : '')}
          min={MIN_SUSPECTS}
          max={MAX_SUSPECTS}
          addLabel="加一位"
          removeLabel="拿掉這位"
        />
        <F.Text
          label="名字"
          maxLength={16}
          get={(d) => d.suspects[i]?.name ?? ''}
          set={(d, v) => {
            d.suspects[i]!.name = v;
          }}
        />
        <F.Text
          label="說明"
          maxLength={24}
          get={(d) => d.suspects[i]?.note ?? ''}
          set={(d, v) => {
            d.suspects[i]!.note = v;
          }}
        />
        <F.Pick
          label="犯人是誰"
          get={(d) => d.culprit || 'none'}
          set={(d, v) => {
            d.culprit = v === 'none' ? '' : v;
          }}
          options={[
            ...list.map((s, k) => ({ value: s.id, label: suspectName(s, k) })),
            { value: 'none', label: '都不是' },
          ]}
        />
      </Section>
      <Section title="報告上的字" persistKey="forensic-match:text">
        <F.Text label="標題" maxLength={30} {...F.on('title')} />
        <F.Text label="案號" maxLength={30} {...F.on('caseNo')} />
        <F.Text label="證據從哪裡來" maxLength={40} {...F.on('evidence')} />
      </Section>
    </div>
  );
}

function SampleTab() {
  const kind = tool.use((d) => d.kind);
  return (
    <Section title="樣本" persistKey="forensic-match:sample">
      <F.Seg
        label="比對什麼"
        {...F.on('kind')}
        options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
      />
      <F.Seg
        label="難度"
        hint={LEVEL_HINT[kind]}
        {...F.on('level')}
        options={LEVELS.map((v) => ({ value: v, label: LEVEL_LABEL[v] }))}
      />
      <F.Slide label="殘缺" unit="%" min={0} max={80} {...F.on('loss')} />
      <F.Slide label="髒污" unit="%" min={0} max={100} {...F.on('dirt')} />
      <F.Slide label="歪斜" unit="°" min={0} max={60} {...F.on('tilt')} />
      <Button
        icon={<Dices />}
        variant="primary"
        data-testid="forensic-again"
        onClick={() =>
          tool.edit((d) => {
            d.seed = (d.seed % 99999) + 1;
          })
        }
      >
        換一組樣本
      </Button>
    </Section>
  );
}

export function App() {
  const live = tool.use((d) => d);
  const d: ForensicDoc = useDeferredValue(live);
  const [side, setSide] = useState<'puzzle' | 'answer'>('puzzle');
  const tick = usePictureFonts(
    [['LXGW WenKai TC', 400]],
    d.evidence + d.suspects.map((s) => s.note).join(''),
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（tick）之後要重畫
  const pics = useMemo(
    () => ({ puzzle: forensicPicture(d, false), answer: forensicPicture(d, true) }),
    [d, tick],
  );
  const name = `${S.name}-${KIND_LABEL[d.kind]}`;
  const nameOf = (v: 'puzzle' | 'answer') => `${name}-${v === 'puzzle' ? '給玩家' : '主持人解答'}`;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="sample"
          items={[
            { value: 'sample', label: '樣本', content: <SampleTab /> },
            { value: 'case', label: '嫌疑人', content: <CaseTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureExport
                  current={{ name: nameOf(side), picture: pics[side] }}
                  bundle={{
                    label: '給玩家的圖和解答（ZIP）',
                    name,
                    build: () => ({
                      pictures: (['puzzle', 'answer'] as const).map((v) => ({
                        name: nameOf(v),
                        picture: pics[v],
                      })),
                    }),
                  }}
                />
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<'puzzle' | 'answer'>
            aria-label="預覽"
            value={side}
            onValueChange={setSide}
            options={[
              { value: 'puzzle', label: '給玩家' },
              { value: 'answer', label: '解答' },
            ]}
          />
          <PictureStage picture={pics[side]} label="比對圖預覽" testId="forensic-canvas" />
        </div>
      }
    />
  );
}
