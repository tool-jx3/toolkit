/** 存成 PDF */
import { FileDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { downloadBlob, safeFileName } from '@/core/files';
import { Button, Field, Section, Segmented, useToast } from '@/ui';
import type { Fonts, Measure } from './flow';
import type { RuleDoc } from './model';
import type { Page } from './page';
import type { PdfDpi } from './pdf';
import { S } from './strings';

type Scope = 'all' | 'entry' | 'page';
export function PdfExport({
  doc,
  pages,
  current,
  fonts,
  measure,
  busy,
}: {
  doc: RuleDoc;
  pages: readonly Page[];
  current: number;
  fonts: Fonts;
  measure: Measure;
  busy: string;
}) {
  const toast = useToast();
  const [scope, setScope] = useState<Scope>('all');
  const [bleed, setBleed] = useState('0');
  const [dpi, setDpi] = useState<`${PdfDpi}`>('350');
  const [step, setStep] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  const now = pages[current];
  const list = pages.filter((p, i) =>
    scope === 'all' ? true : scope === 'page' ? i === current : p.entry === now?.entry,
  );
  const save = async () => {
    const a = new AbortController();
    abort.current = a;
    setStep('準備字型');
    try {
      const { rulePdf } = await import('./pdf');
      const r = await rulePdf(
        doc,
        list,
        { fonts, measure },
        {
          dpi: Number(dpi) as PdfDpi,
          bleed: Number(bleed),
          signal: a.signal,
          onProgress: (done, total) => setStep(`${done} / ${total} 頁`),
        },
      );
      const who = scope === 'all' ? '' : `-${doc.entries[now?.entry ?? 0]?.name || '職業'}`;
      const file = `${safeFileName(`${doc.title || S.name}${who}`)}.pdf`;
      downloadBlob(
        new Blob([r.bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }),
        file,
      );
      toast({
        title: `已下載 ${file}`,
        description: r.missing ? `這些字沒有字型，沒印出來：${r.missing}` : undefined,
        tone: r.missing ? 'warning' : 'success',
      });
    } catch (e) {
      if (!a.signal.aborted)
        toast({
          title: '存成 PDF 失敗',
          description: e instanceof Error ? e.message : undefined,
          tone: 'danger',
        });
    } finally {
      setStep(null);
    }
  };
  return (
    <Section title="PDF" persistKey="rulebook-page:pdf">
      <Field label="哪幾頁">
        <Segmented<Scope>
          fullWidth
          value={scope}
          onValueChange={setScope}
          options={[
            { value: 'all', label: '全部' },
            { value: 'entry', label: '這個職業' },
            { value: 'page', label: '這一頁' },
          ]}
        />
      </Field>
      <Field label="出血" hint="送印刷廠時四邊多印的部分，通常是 3 mm。">
        <Segmented
          fullWidth
          value={bleed}
          onValueChange={setBleed}
          options={[
            { value: '0', label: '沒有' },
            { value: '3', label: '3 mm' },
          ]}
        />
      </Field>
      <Field label="圖的解析度" hint="黑白線條要印得利落就用 600。內文是文字，不受影響。">
        <Segmented
          fullWidth
          value={dpi}
          onValueChange={setDpi}
          options={(['200', '350', '600'] as const).map((v) => ({ value: v, label: `${v} dpi` }))}
        />
      </Field>
      <Button
        variant="primary"
        icon={<FileDown />}
        loading={step !== null}
        disabled={step !== null || !!busy || !list.length}
        data-testid="rule-pdf"
        onClick={() => void save()}
      >
        {step ?? (busy || `存成 PDF（${list.length} 頁）`)}
      </Button>
      {step !== null && <Button onClick={() => abort.current?.abort()}>取消</Button>}
    </Section>
  );
}
