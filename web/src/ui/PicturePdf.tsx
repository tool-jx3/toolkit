/** 「存成 PDF」的按鈕（2026-12-23，賓果卡、紙立牌）：每張向量圖一頁，紙張大小照公釐（`@/core/vector/pdf`） */
import { FileDown } from 'lucide-react';
import { useState } from 'react';
import { downloadBlob, safeFileName } from '@/core/files';
import { type PdfPage, picturesPdf } from '@/core/vector/pdf';
import { Button } from './Button';
import { useToast } from './Toast';

export function PicturePdfButton({
  label,
  name,
  size,
  build,
  dpi,
  disabled,
  testId,
}: {
  label: string;
  /** 檔名（不含副檔名），也是 PDF 的標題 */
  name: string;
  /** 紙張（公釐） */
  size: { width: number; height: number };
  /** 按下時才算 */
  build: () => PdfPage[];
  dpi?: number;
  /** 不能匯出的原因 */
  disabled?: string | null;
  testId?: string;
}) {
  const toast = useToast();
  const [step, setStep] = useState<string | null>(null);
  return (
    <Button
      variant="primary"
      icon={<FileDown />}
      loading={step !== null}
      disabled={step !== null || !!disabled}
      title={disabled ?? undefined}
      data-testid={testId}
      wrap
      onClick={async () => {
        setStep('');
        try {
          const blob = await picturesPdf(build(), size, { dpi, title: name }, (done, total) =>
            setStep(`${done} / ${total} 頁`),
          );
          const file = `${safeFileName(name)}.pdf`;
          downloadBlob(blob, file);
          toast({ title: `已下載 ${file}`, tone: 'success' });
        } catch (e) {
          toast({
            title: '存成 PDF 失敗',
            description: e instanceof Error ? e.message : undefined,
            tone: 'danger',
          });
        } finally {
          setStep(null);
        }
      }}
    >
      {step || label}
    </Button>
  );
}
