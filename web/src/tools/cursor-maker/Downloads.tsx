/** 匯出：Windows、網頁、Linux、一張一張的 PNG */
import { Copy, Download, Package } from 'lucide-react';
import { useState } from 'react';
import { copyText, downloadBlob, safeFileName, zipFiles } from '@/core/files';
import { Button, Field, Notice, ProgressBar, Section, Segmented, Toggle } from '@/ui';
import { useToast } from '@/ui/Toast';
import { type FrameSet, frameSet, type Pixelated } from './frames';
import { titleOf, tool } from './model';
import { linuxPack, type Progress, pngEntries, webCss, windowsCursor, windowsPack } from './pack';
import type { Role } from './parts';
import { SIZES } from './raster';
import { ROLE } from './strings';

const SMALL = SIZES.filter((s) => s <= 64);
/** 瀏覽器的游標圖超過 128 px 不顯示；32 以上的圖太靠邊緣時也會被換掉 */
const WEB_SIZES = [32, 48, 64, 96, 128] as const;

export function Downloads({ images, role }: { images: Pixelated; role: Role }) {
  const toast = useToast();
  const [busy, setBusy] = useState<{ what: string; done: number } | null>(null);
  const [sizes, setSizes] = useState<'all' | 'small'>('all');
  const [force, setForce] = useState(true);
  const [web, setWeb] = useState('64');
  const moving = tool.use((d) => d.anim !== 'none');
  const now = () => {
    const d = tool.now();
    return { d, set: frameSet(d, images), base: safeFileName(titleOf(d)) };
  };
  const list = sizes === 'all' ? SIZES : SMALL;
  const run = async (
    what: string,
    make: (p: Progress) => Promise<{ blob: Blob; name: string }>,
  ) => {
    setBusy({ what, done: 0 });
    try {
      const { blob, name } = await make((done, total) => setBusy({ what, done: done / total }));
      downloadBlob(blob, name);
      toast({ title: `已下載 ${name}`, tone: 'success' });
    } catch (e) {
      toast({
        title: '下載失敗',
        description: e instanceof Error ? e.message : undefined,
        tone: 'danger',
      });
    } finally {
      setBusy(null);
    }
  };
  const save = (data: Uint8Array<ArrayBuffer> | string, name: string, type: string) => {
    downloadBlob(new Blob([data], { type }), name);
    toast({ title: `已下載 ${name}`, tone: 'success' });
  };
  const css = (set: FrameSet) => webCss(tool.now(), set, Number(web), force);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="Windows" persistKey="cursor-maker:windows">
        <Button
          variant="primary"
          icon={<Package />}
          disabled={!!busy}
          data-testid="cursor-windows"
          onClick={() =>
            void run('windows', async (p) => {
              const { d, set, base } = now();
              const entries = await windowsPack(d, set, list, p);
              return {
                blob: new Blob([zipFiles(entries)], { type: 'application/zip' }),
                name: `${base}-Windows游標.zip`,
              };
            })
          }
        >
          下載整組（ZIP）
        </Button>
        {busy?.what === 'windows' && <ProgressBar value={busy.done} label="打包整組游標" />}
        <Field
          label="放哪些大小"
          hint="Windows 會照「指標大小」的設定挑一個。只放小的，檔案比較小，調大時會糊。"
        >
          <Segmented
            value={sizes}
            onValueChange={setSizes}
            fullWidth
            options={[
              { value: 'all', label: '32～128' },
              { value: 'small', label: '32～64' },
            ]}
          />
        </Field>
        <Button
          icon={<Download />}
          disabled={!!busy}
          data-testid="cursor-one"
          onClick={() => {
            const { d, set, base } = now();
            const f = windowsCursor(set, role, list, d.pace);
            save(f.data, `${base}-${ROLE[role]}${f.name.slice(-4)}`, 'application/octet-stream');
          }}
        >
          {`只下載「${ROLE[role]}」`}
        </Button>
        <Notice tone="info">
          解壓縮後在 install.inf 按右鍵選「安裝」，再到「滑鼠內容 →
          指標」選這一組。小人看不清楚時，把「設定 → 協助工具 → 滑鼠指標與觸控」的大小調到 3。
        </Notice>
      </Section>
      <Section
        title="網頁（CSS）"
        description="放進自己的網站，或貼進 Stylus 這類外掛。網頁上的游標不會動。"
        persistKey="cursor-maker:web"
      >
        <Field label="大小">
          <Segmented
            value={web}
            onValueChange={setWeb}
            fullWidth
            options={WEB_SIZES.map((v) => ({ value: String(v), label: String(v) }))}
          />
        </Field>
        <Field
          label="蓋過網站本來的游標"
          hint="貼進外掛時要開著；自己的網站可以關掉。"
          layout="inline"
        >
          <Toggle checked={force} onCheckedChange={setForce} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Button
            icon={<Copy />}
            data-testid="cursor-css-copy"
            onClick={async () => {
              const ok = await copyText(css(now().set));
              toast(
                ok
                  ? { title: '已複製 CSS', tone: 'success' }
                  : { title: '複製失敗，請改用下載', tone: 'danger' },
              );
            }}
          >
            複製 CSS
          </Button>
          <Button
            icon={<Download />}
            data-testid="cursor-css"
            onClick={() => {
              const { set, base } = now();
              save(css(set), `${base}.css`, 'text/css');
            }}
          >
            下載 CSS
          </Button>
        </div>
      </Section>
      <Section title="Linux 與圖片" persistKey="cursor-maker:other" defaultOpen={false}>
        <Button
          icon={<Package />}
          disabled={!!busy}
          data-testid="cursor-linux"
          onClick={() =>
            void run('linux', async (p) => {
              const { d, set, base } = now();
              const data = await linuxPack(d, set, list, p);
              return {
                blob: new Blob([data], { type: 'application/gzip' }),
                name: `${base}-Linux游標.tar.gz`,
              };
            })
          }
        >
          Linux 游標主題（tar.gz）
        </Button>
        {busy?.what === 'linux' && <ProgressBar value={busy.done} label="打包 Linux 游標主題" />}
        <Button
          icon={<Package />}
          disabled={!!busy}
          data-testid="cursor-png"
          onClick={() =>
            void run('png', async () => {
              const { set, base } = now();
              return {
                blob: new Blob([zipFiles(pngEntries(set, 128))], { type: 'application/zip' }),
                name: `${base}-PNG.zip`,
              };
            })
          }
        >
          17 張透明的 PNG（128 px）
        </Button>
        {moving && <p className="m-0 text-xs text-muted">PNG 是每個游標的第一格。</p>}
      </Section>
    </div>
  );
}
