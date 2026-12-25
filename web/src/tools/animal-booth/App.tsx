/** 動物玩偶拍貼機：捏玩偶、穿衣服、擺姿勢拍四格、畫塗鴉貼貼紙。規格：docs/refactor/specs/animal-booth.md */
import { type ReactNode, useState } from 'react';
import { ExportPanel, type ExportSettings, Section, Tabs, useWebpSupport } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { DollPanel } from './DollPanel';
import { baseSize, copiesOf, exportBooth, isMoving } from './exporting';
import { assets, imageIds, tool } from './model';
import { PhotoPanel } from './PhotoPanel';
import { Preview } from './Preview';
import { ShootPanel } from './ShootPanel';
import { getRoom, patchView, type TabId, useView } from './session';
import { WearPanel } from './WearPanel';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const Col = ({ children }: { children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-4">{children}</div>
);

function Output() {
  const d = tool.use((v) => v);
  const cut = useView((s) => s.data.cut);
  const webp = useWebpSupport();
  const [set, setSet] = useState<ExportSettings>({
    format: 'png',
    fps: 16,
    plays: 0,
    scale: 1,
    quantize: false,
  });
  const moving = isMoving(set.format);
  return (
    <Col>
      {moving ? (
        <Section title="會動的" persistKey="animal-booth:moving">
          <F.Slide
            label="幾秒循環一次"
            hint="姿勢選「舞蹈」的會跳舞，其他的會輕輕晃、眨眼。"
            min={1}
            max={8}
            step={0.5}
            unit="秒"
            {...F.on('seconds')}
          />
        </Section>
      ) : null}
      <ExportPanel
        formats={[
          { id: 'png', label: 'PNG', description: '整張相紙，最清楚。' },
          { id: 'jpeg', label: 'JPEG', description: '整張相紙，檔案小，傳訊息用。' },
          {
            id: 'print',
            label: '4×6 沖洗',
            description:
              copiesOf(d) === 2
                ? '一張 4×6 吋放兩份，拿去沖洗後從中間剪開。'
                : '一張 4×6 吋，拿去沖洗。',
            sized: false,
          },
          {
            id: 'zip',
            label: '每一格分開',
            description: '每一格各一張 PNG（含畫在上面的塗鴉），放在一個 ZIP。',
          },
          {
            id: 'alpha',
            label: '去背',
            description: `第 ${cut + 1} 格的玩偶，透明背景的 PNG，可以當貼圖或立繪。要換一格就到「拍照」選。`,
          },
          {
            id: 'webp',
            label: '動態 WebP',
            description: '會動的整張相紙，顏色完整。',
            animated: true,
            supportsLoop: true,
            disabled: !webp,
            disabledReason: webp ? undefined : '這個瀏覽器不支援輸出 WebP。',
          },
          {
            id: 'gif',
            label: 'GIF',
            description: '會動的整張相紙，哪裡都能用。',
            animated: true,
            supportsLoop: true,
          },
          {
            id: 'apng',
            label: 'APNG',
            description: '會動的整張相紙，顏色完整，檔案比較大。',
            animated: true,
            supportsLoop: true,
          },
          { id: 'mp4', label: 'MP4', description: '影片，沒有聲音。', animated: true },
        ]}
        settings={set}
        onSettingsChange={setSet}
        baseSize={baseSize(d, set.format, cut)}
        fpsOptions={[8, 10, 12, 16, 20, 24, 30]}
        scaleOptions={[0.5, 0.75, 1, 1.5, 2]}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) => {
          const room = getRoom();
          if (!room) throw new Error('3D 畫面還沒準備好，請等一下再試。');
          return exportBooth(room, tool.now(), s, cut, ctx);
        }}
      />
    </Col>
  );
}

const USAGE = [
  '在「玩偶」挑一個範例，或自己選動物、改臉和毛色；最多四隻。',
  '在「衣服」換一整套，或一件一件挑、換顏色和花樣。',
  '在「拍照」選每一格的姿勢、表情、道具、背景，拖曳畫面可以換角度。',
  '按「開拍」倒數 3、2、1，拍完會把相片印出來。',
  '在「相片」換版面、寫字、拿筆畫、貼貼紙。',
  '在「匯出」存成圖片、沖洗用的 4×6，或會動的 GIF 與影片。',
];
export function App() {
  const { tab } = useView((s) => s.data);
  useAssetCleanup(tool, assets, imageIds);
  return (
    <DocToolShell
      tool={tool}
      usage={USAGE}
      pictureFonts={false}
      getFiles={files.getFiles}
      beforeLoad={files.beforeLoad}
      onReset={() => patchView({ doll: 0, cut: 0, mark: null })}
      settings={
        <Tabs<TabId>
          aria-label="設定分類"
          value={tab}
          onValueChange={(v) => patchView({ tab: v, show: false })}
          items={[
            { value: 'doll', label: '玩偶', content: <DollPanel /> },
            { value: 'wear', label: '衣服', content: <WearPanel /> },
            { value: 'shoot', label: '拍照', content: <ShootPanel /> },
            { value: 'photo', label: '相片', content: <PhotoPanel /> },
            { value: 'output', label: '匯出', content: <Output /> },
          ]}
        />
      }
      preview={<Preview />}
    />
  );
}
