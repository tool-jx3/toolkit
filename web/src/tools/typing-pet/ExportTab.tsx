/** 匯出分頁：Typing Pet 的圖包、網頁版、OBS 版、現在看到的這一張 */
import { FileCode2, MonitorPlay, Package } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { downloadBlob, formatBytes, safeFileName } from '@/core/files';
import type { Picture } from '@/core/vector';
import { Button, Notice, Section } from '@/ui';
import { PictureExport } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { type PictureClip, PictureMotionExport } from '@/ui/PictureMotion';
import { ProgressBar } from '@/ui/ProgressBar';
import { useToast } from '@/ui/Toast';
import type { Playback } from '@/ui/usePlayback';
import type { Bitmaps } from './art';
import { keyLabel } from './keys';
import { FPS, H, sameKeys, tool, W } from './model';
import { petHtml, petName, petPack } from './pack';

const F = createDocFields(tool);
type Job = 'pack' | 'page' | 'obs';

const Steps = ({ children }: { children: ReactNode }) => (
  <ol className="m-0 flex list-decimal flex-col gap-1 pl-5 text-sm text-muted">{children}</ol>
);
const LINK = 'text-accent underline underline-offset-2';

export function ExportTab({
  bitmaps,
  picture,
  clip,
  playback,
  name,
}: {
  bitmaps: Bitmaps;
  /** 現在看到的是一張圖時；null 是動畫 */
  picture: Picture | null;
  clip: PictureClip;
  playback: Playback;
  name: string;
}) {
  const toast = useToast();
  const count = tool.use((d) => d.acts.length);
  const twice = tool.use((d) => sameKeys(d).map(keyLabel).join('、'));
  const moving = tool.use((d) => d.pack.moving);
  const [busy, setBusy] = useState<{ job: Job; at: number } | null>(null);
  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);
  const run = async (job: Job) => {
    const c = new AbortController();
    stop.current = c;
    setBusy({ job, at: 0 });
    try {
      const d = tool.now();
      const opts = {
        signal: c.signal,
        onProgress: (n: number, of: number) => setBusy({ job, at: n / of }),
      };
      const base = safeFileName(petName(d));
      if (job === 'pack') {
        const r = await petPack(d, bitmaps, opts);
        const file = `${base}-TypingPet.zip`;
        downloadBlob(r.blob, file);
        toast(
          r.heavy.length
            ? {
                title: `${r.heavy.length} 張超過 Typing Pet 的上限`,
                description: `${r.heavy.join('、')}。把每秒格數調低再試一次。`,
                tone: 'warning',
              }
            : { title: `已下載 ${file}（${formatBytes(r.blob.size)}）`, tone: 'success' },
        );
      } else {
        const blob = await petHtml(d, bitmaps, job, opts);
        const file = `${base}-${job === 'page' ? '網頁版' : 'OBS'}.html`;
        downloadBlob(blob, file);
        toast({ title: `已下載 ${file}（${formatBytes(blob.size)}）`, tone: 'success' });
      }
    } catch (e) {
      if (!c.signal.aborted)
        toast({
          title: '匯出失敗',
          description: e instanceof Error ? e.message : undefined,
          tone: 'danger',
        });
    } finally {
      setBusy(null);
    }
  };
  const bar = (jobs: Job[]) =>
    busy &&
    jobs.includes(busy.job) && (
      <div className="flex min-w-0 flex-col gap-2">
        <ProgressBar value={busy.at} label="匯出進度" />
        <Button onClick={() => stop.current?.abort()} data-testid="pet-stop">
          取消
        </Button>
      </div>
    );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="圖要不要動" persistKey="typing-pet:moving">
        <F.Switch
          label="存成會動的圖"
          hint="圖包、網頁版、OBS 版都照這裡；關掉的話檔案小很多。"
          get={(d) => d.pack.moving}
          set={(d, v) => {
            d.pack.moving = v;
          }}
        />
        {moving && (
          <F.Seg
            label="每秒幾格"
            get={(d) => String(d.pack.fps)}
            set={(d, v) => {
              d.pack.fps = Number(v);
            }}
            options={FPS.map((v) => ({ value: String(v), label: String(v) }))}
          />
        )}
      </Section>
      <Section
        title="Typing Pet 圖包"
        description="Typing Pet 是免費的桌面小程式（Windows、Mac），在任何視窗打字，桌寵都會動。"
        persistKey="typing-pet:pack"
      >
        {twice && (
          <Notice tone="warning">{`${twice} 用在兩張以上，Typing Pet 一個鍵只能設一次。`}</Notice>
        )}
        <Button
          variant="primary"
          icon={<Package />}
          disabled={!!busy}
          data-testid="pet-pack"
          onClick={() => void run('pack')}
        >
          {`下載圖包：${count} 張（ZIP）`}
        </Button>
        {bar(['pack'])}
        <Steps>
          <li>
            到{' '}
            <a
              className={LINK}
              href="https://github.com/swoonqx/TypingPet"
              target="_blank"
              rel="noreferrer"
            >
              Typing Pet 的頁面
            </a>
            下載程式，打開設定的「圖片」。
          </li>
          <li>基本、左手、右手，分別換成 1、2、3 號的圖。</li>
          <li>新增圖案，設定觸發的按鍵，再換成「反應」的圖。檔名裡有寫按鍵。</li>
        </Steps>
        <p className="m-0 text-sm text-muted">
          Typing Pet 沒有公開一次匯入整組的格式，所以圖要一張一張選；放好之後可以在 Typing Pet
          裡存成預設組。
        </p>
      </Section>
      <Section
        title="網頁版"
        description="一個 HTML 檔，用瀏覽器打開就能打字；桌寵只會對這個網頁裡的打字有反應。"
        persistKey="typing-pet:page"
      >
        <F.Slide
          label="反應停多久"
          unit="秒"
          min={0.3}
          max={6}
          step={0.1}
          get={(d) => d.play.stay / 10}
          set={(d, v) => {
            d.play.stay = Math.round(v * 10);
          }}
        />
        <F.Switch
          label="顯示打了幾下"
          get={(d) => d.play.count}
          set={(d, v) => {
            d.play.count = v;
          }}
        />
        <Button
          icon={<FileCode2 />}
          disabled={!!busy}
          data-testid="pet-page"
          onClick={() => void run('page')}
        >
          下載網頁版（HTML）
        </Button>
        {bar(['page'])}
      </Section>
      <Section
        title="OBS 版"
        description="開直播時，在任何視窗打字，畫面上的桌寵都會跟著打。要在 OBS 裝 input-overlay 外掛。"
        persistKey="typing-pet:obs"
      >
        <Button
          icon={<MonitorPlay />}
          disabled={!!busy}
          data-testid="pet-obs"
          onClick={() => void run('obs')}
        >
          下載 OBS 版（HTML）
        </Button>
        {bar(['obs'])}
        <Steps>
          <li>
            安裝{' '}
            <a
              className={LINK}
              href="https://github.com/univrsal/input-overlay/releases"
              target="_blank"
              rel="noreferrer"
            >
              input-overlay
            </a>
            （免費，Windows、Linux），重新打開 OBS。
          </li>
          <li>「工具」→「input-overlay 設定」，打開「WebSocket 伺服器」，再重新打開一次 OBS。</li>
          <li>{`新增「瀏覽器」來源，勾選「本機檔案」，選這個 HTML；寬 ${W}、高 ${H}。`}</li>
        </Steps>
        <F.Switch
          label="還沒接上時自己打字"
          hint="沒有裝外掛也能用，只是不會照你打的字動。"
          get={(d) => d.play.auto}
          set={(d, v) => {
            d.play.auto = v;
          }}
        />
        <F.Num
          label="通訊埠"
          hint="和 input-overlay 設定裡的一樣就好，預設 16899。"
          min={1}
          max={65535}
          get={(d) => d.play.port}
          set={(d, v) => {
            d.play.port = v;
          }}
        />
        <p className="m-0 text-sm text-muted">
          反應的按鍵照 Windows 的鍵盤對；在 Linux 只會跟著打字，不一定認得是哪一個鍵。
        </p>
      </Section>
      <Section
        title="現在看到的這一個"
        description="在預覽上面切換：「這一張」「整組」存成圖片，其他存成動圖。"
        persistKey="typing-pet:now"
      >
        {picture ? (
          <PictureExport current={{ name: safeFileName(name), picture }} />
        ) : (
          <PictureMotionExport clip={clip} name={name} playback={playback} format="webp" />
        )}
      </Section>
    </div>
  );
}
