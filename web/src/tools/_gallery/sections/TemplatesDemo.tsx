import { useState } from 'react';
import { Section, TemplateGallery, type TemplateItem, TemplateStart, Toggle, useToast } from '@/ui';
import type { DemoSettings } from '../demo';
import { useDemo } from '../store';

type Preset = Partial<DemoSettings>;

const swatch = (a: string, b: string, text: string, color: string) => (
  <span
    className="flex size-full items-center justify-center text-base font-bold"
    style={{ background: `linear-gradient(135deg, ${a}, ${b})`, color }}
  >
    {text}
  </span>
);

const TEMPLATES: TemplateItem<Preset>[] = [
  {
    id: 'crit',
    name: '大成功',
    description: '金色文字、紫色骰子',
    tags: ['判定'],
    thumbnail: swatch('#b79ce0', '#5a3e88', '大成功', '#f0c36d'),
    data: {
      text: '大成功！',
      textColor: '#f0c36d',
      die: {
        kind: 'linear',
        angle: 135,
        stops: [
          { offset: 0, color: '#b79ce0' },
          { offset: 1, color: '#5a3e88' },
        ],
      },
      ease: 'bounce',
    },
  },
  {
    id: 'fumble',
    name: '大失敗',
    description: '紅色文字、灰色骰子',
    tags: ['判定'],
    thumbnail: swatch('#9a9a9a', '#3a3a3a', '大失敗', '#f2877e'),
    data: {
      text: '大失敗……',
      textColor: '#f2877e',
      die: {
        kind: 'linear',
        angle: 135,
        stops: [
          { offset: 0, color: '#9a9a9a' },
          { offset: 1, color: '#3a3a3a' },
        ],
      },
      ease: 'snap',
      sparkles: false,
    },
  },
  {
    id: 'sanity',
    name: 'SAN 檢定',
    description: '青綠色、彈簧落下',
    tags: ['CoC'],
    thumbnail: swatch('#7fcf9a', '#1d7340', 'SAN', '#ffffff'),
    data: {
      text: 'SAN 檢定',
      textColor: '#ffffff',
      die: {
        kind: 'radial',
        angle: 0,
        stops: [
          { offset: 0, color: '#7fcf9a' },
          { offset: 1, color: '#1d7340' },
        ],
      },
      ease: 'spring',
    },
  },
];

/** 開頁的範本畫面（預覽區的空狀態）：範本卡、空白開始、開啟專案檔、上次的作業 */
function TemplateStartDemo() {
  const toast = useToast();
  const [resume, setResume] = useState(true);
  return (
    <Section title="開頁的範本畫面 TemplateStart" defaultOpen={false}>
      <Toggle label="有上次的作業" checked={resume} onCheckedChange={setResume} />
      <div data-testid="gallery-template-start">
        <TemplateStart
          eyebrow="元件展示"
          title="要做什麼樣的判定演出？"
          lead="先挑一個範本，再改文字與顏色。"
          steps={['選範本', '調整文字與顏色', '匯出']}
          templates={TEMPLATES}
          onApply={(t) => toast({ title: `選了範本「${t.name}」` })}
          blank={{ onSelect: () => toast({ title: '空白開始' }) }}
          onOpenFile={() => toast({ title: '開啟專案檔（示範）' })}
          resume={
            resume
              ? {
                  savedAt: new Date(2026, 11, 13, 14, 5).getTime(),
                  onResume: () => toast({ title: '回到上次的作業' }),
                }
              : null
          }
        />
      </div>
    </Section>
  );
}

/** 範本庫：套用前確認，套用後可以復原 */
export function TemplatesDemo() {
  const update = useDemo((s) => s.update);
  const text = useDemo((s) => s.data.text);
  const active = TEMPLATES.find((t) => t.data.text === text)?.id ?? null;
  return (
    <div className="flex flex-col gap-3">
      <TemplateGallery
        aria-label="示範動畫範本"
        templates={TEMPLATES}
        activeId={active}
        onApply={(t) =>
          update((d) => {
            Object.assign(d, t.data);
          })
        }
      />
      <TemplateStartDemo />
    </div>
  );
}
