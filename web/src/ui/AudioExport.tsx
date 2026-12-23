/** 下載算出來的聲音：MP3 或 WAV（2026-12-23，旋律謎題、音效板） */
import { Download, FileArchive } from 'lucide-react';
import { useState } from 'react';
import { type PcmAudio, wavBlob } from '@/core/audio';
import { encodeMp3 } from '@/core/audio/mp3';
import { downloadBlob, safeFileName, type ZipEntry, zipFiles } from '@/core/files';
import { Button } from './Button';
import { Field } from './Field';
import { Segmented } from './Segmented';
import { useToast } from './Toast';

export interface NamedAudio {
  name: string;
  build: () => PcmAudio | Promise<PcmAudio>;
  /** 首尾接得起來的循環：WAV 會寫進循環點 */
  loop?: boolean;
}
type Format = 'mp3' | 'wav';
async function encode(a: PcmAudio, format: Format, loop?: boolean): Promise<Blob> {
  if (format === 'wav') return wavBlob(a, { loop });
  return new Blob([(await encodeMp3(a, { kbps: 192 })) as BlobPart], { type: 'audio/mpeg' });
}
export function AudioExport({
  current,
  bundle,
  disabled,
  testId,
}: {
  current: NamedAudio;
  /** 整組打包（函式：按下時才算） */
  bundle?: { label: string; name: string; build: () => NamedAudio[] };
  disabled?: boolean;
  testId: string;
}) {
  const [format, setFormat] = useState<Format>('mp3');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const run = async (go: () => Promise<void>) => {
    setBusy(true);
    try {
      await go();
    } catch (e) {
      toast({
        title: '聲音匯出失敗',
        description: e instanceof Error ? e.message : undefined,
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Field label="格式">
        <Segmented<Format>
          value={format}
          onValueChange={setFormat}
          fullWidth
          options={[
            { value: 'mp3', label: 'MP3' },
            { value: 'wav', label: 'WAV' },
          ]}
        />
      </Field>
      <Button
        icon={<Download />}
        loading={busy}
        disabled={busy || disabled}
        data-testid={testId}
        onClick={() =>
          run(async () =>
            downloadBlob(
              await encode(await current.build(), format, current.loop),
              `${safeFileName(current.name)}.${format}`,
            ),
          )
        }
      >
        下載「{current.name}」
      </Button>
      {bundle && (
        <Button
          icon={<FileArchive />}
          loading={busy}
          disabled={busy || disabled}
          data-testid={`${testId}-zip`}
          onClick={() =>
            run(async () => {
              const files: ZipEntry[] = [];
              for (const [i, a] of bundle.build().entries())
                files.push({
                  name: `${String(i + 1).padStart(2, '0')}-${safeFileName(a.name)}.${format}`,
                  data: new Uint8Array(
                    await (await encode(await a.build(), format, a.loop)).arrayBuffer(),
                  ),
                  level: 0,
                });
              downloadBlob(
                new Blob([zipFiles(files)], { type: 'application/zip' }),
                `${safeFileName(bundle.name)}.zip`,
              );
            })
          }
        >
          {bundle.label}
        </Button>
      )}
    </div>
  );
}
