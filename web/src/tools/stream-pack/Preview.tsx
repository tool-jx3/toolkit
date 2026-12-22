/** 預覽欄：選場景、舞台（同一份畫面程式）、倒數的狀態、匯出、瀏覽器來源的網址 */
import { RotateCw } from 'lucide-react';
import { useMemo, useState, useSyncExternalStore } from 'react';
import {
  Button,
  ExportPanel,
  type ExportSettings,
  Field,
  Notice,
  Section,
  Segmented,
  Stage,
  type StageAnyBackgroundKind,
} from '@/ui';
import { SourceUrlField } from '@/ui/CssExport';
import { exportCollection, exportOffline, exportPngs, sceneUrl } from './exporting';
import { TextField } from './fields';
import { useImageUrls } from './images';
import {
  enabledScenes,
  FOLDER_MAX,
  type FullSceneId,
  hasOwnImages,
  packImageIds,
  sceneImages,
  specOf,
} from './model';
import { desktopSystem, folderPath } from './obs';
import { type Hold, SceneView } from './SceneView';
import { isLiveScene, SCENE_IDS, type SceneId, STAGE_H, STAGE_W } from './scene/spec';
import { edit, type FormatId, packNow, patchView, usePack, useView } from './store';
import { S } from './strings';

/** 透明的場景：示意場景（後面有東西的樣子）、棋盤格、黑、白；整面的場景蓋滿，選哪個都看不到 */
const BACKGROUNDS = [
  'scene',
  'checker',
  'dark',
  'light',
] as const satisfies readonly StageAnyBackgroundKind[];
const HOLDS: readonly Hold[] = ['run', 'start', 'mid', 'end'];

/** 重新播放的次數（快捷鍵也用） */
export const replay: { current: () => void } = { current: () => undefined };

/** 系統設定「減少動態」：只管這一頁的預覽，不管給 OBS 的畫面（規格 D16） */
const REDUCED = '(prefers-reduced-motion: reduce)';
const useReducedMotion = () =>
  useSyncExternalStore(
    (notify) => {
      const query = matchMedia(REDUCED);
      query.addEventListener('change', notify);
      return () => query.removeEventListener('change', notify);
    },
    () => matchMedia(REDUCED).matches,
  );

function Screen() {
  const data = usePack((s) => s.data);
  const scene = useView((s) => s.data.scene);
  const hold = useView((s) => s.data.hold);
  const [replayKey, setReplayKey] = useState(0);
  replay.current = () => setReplayKey((n) => n + 1);
  const { urlOf, missing } = useImageUrls(packImageIds(data));
  const reduced = useReducedMotion();
  const spec = useMemo(() => {
    const full = specOf(data, scene);
    return reduced ? { ...full, motion: false } : full;
  }, [data, scene, reduced]);
  const images = useMemo(() => sceneImages(data, scene, urlOf), [data, scene, urlOf]);
  const counting = !isLiveScene(scene) && data.full[scene as FullSceneId].count.mode !== 'off';
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Segmented<SceneId>
        fullWidth
        aria-label={S.preview.scene}
        value={scene}
        onValueChange={(v) => patchView({ scene: v })}
        options={SCENE_IDS.map((id) => ({ value: id, label: S.scenes[id] }))}
      />
      {/* 素色：畫面疊在直播畫面上、蓋滿整個螢幕，不是放在桌上的一張紙（DESIGN 第 1 節） */}
      <Stage<(typeof BACKGROUNDS)[number]>
        surface="plain"
        width={STAGE_W}
        height={STAGE_H}
        backgrounds={BACKGROUNDS}
        defaultBackground={{ kind: 'scene' }}
        toolbarExtra={
          <Button size="sm" icon={<RotateCw />} onClick={() => replay.current()}>
            {S.preview.replay}
          </Button>
        }
      >
        <SceneView
          spec={spec}
          images={images}
          hold={hold}
          replayKey={replayKey}
          label={S.preview.label(S.scenes[scene])}
        />
      </Stage>
      {reduced && data.motion ? (
        <p className="m-0 text-xs text-muted">{S.preview.reduced}</p>
      ) : null}
      {counting ? (
        <Field label={S.preview.count}>
          <Segmented<Hold>
            fullWidth
            size="sm"
            value={hold}
            onValueChange={(v) => {
              patchView({ hold: v });
              if (v === 'run') replay.current();
            }}
            options={HOLDS.map((h) => ({ value: h, label: S.preview.holds[h] }))}
          />
        </Field>
      ) : null}
      {data.on[scene] ? null : (
        <Notice tone="info" className="text-xs">
          {S.preview.off}
        </Notice>
      )}
      {missing ? <Notice tone="warning">{S.images.missing}</Notice> : null}
    </div>
  );
}

function FolderField() {
  const folder = usePack((s) => s.data.folder);
  const path = folderPath(folder);
  const bad = path === null;
  const system = desktopSystem();
  return (
    <>
      <Field
        label={S.export.folder}
        hint={S.export.folderHint}
        error={bad ? S.export.folderBad : undefined}
      >
        <TextField
          value={folder}
          max={FOLDER_MAX}
          placeholder={S.export.folderPlaceholder[system ?? 'windows']}
          spellCheck={false}
          autoComplete="off"
          invalid={bad}
          className="font-mono text-xs"
          onChange={(v) =>
            edit((d) => {
              d.folder = v;
            })
          }
        />
      </Field>
      {/* 這兩個系統的 OBS 不會把「./檔名」換成完整的路徑（obs.ts） */}
      {path === '' && (system === 'macos' || system === 'linux') ? (
        <Notice tone="warning" className="text-xs">
          {S.export.folderNeeded(system)}
        </Notice>
      ) : null}
    </>
  );
}

function ExportArea() {
  const data = usePack((s) => s.data);
  const chosen = useView((s) => s.data.format);
  const scene = useView((s) => s.data.scene);
  const hold = useView((s) => s.data.hold);
  const own = hasOwnImages(data);
  /* 有自己的圖時場景群組停用：直接換成離線包 */
  const format = own && chosen === 'collection' ? 'offline' : chosen;
  const settings: ExportSettings = { format, fps: 10, plays: 0, scale: 1, quantize: false };
  const formats = useMemo(
    () => [
      {
        id: 'collection',
        label: S.export.collection,
        description: S.export.collectionDesc,
        sized: false,
        disabled: own,
        disabledReason: own ? S.links.blocked : undefined,
      },
      { id: 'offline', label: S.export.offline, description: S.export.offlineDesc, sized: false },
      { id: 'png', label: S.export.png, description: S.export.pngDesc },
      { id: 'pngs', label: S.export.pngs, description: S.export.pngsDesc },
    ],
    [own],
  );
  return (
    <ExportPanel
      title={S.export.title}
      headerShortcut
      formats={formats}
      settings={settings}
      onSettingsChange={(n) => patchView({ format: n.format as FormatId })}
      resetKey={`${format} ${scene} ${hold} ${JSON.stringify(data)}`}
      extra={format === 'offline' ? <FolderField /> : undefined}
      onExport={async (s, ctx) => {
        const d = packNow();
        if (s.format === 'offline') return exportOffline(d, ctx);
        if (s.format === 'png') return exportPngs(d, [scene], hold, ctx);
        if (s.format === 'pngs') return exportPngs(d, enabledScenes(d), hold, ctx);
        return exportCollection(d);
      }}
    />
  );
}

function LinkList() {
  const data = usePack((s) => s.data);
  const own = hasOwnImages(data);
  return (
    <Section
      title={S.links.title}
      persistKey="stream-pack:urls"
      description={S.links.lead}
      defaultOpen={false}
    >
      {own ? (
        <Notice tone="warning">{S.links.blocked}</Notice>
      ) : (
        <div className="flex min-w-0 flex-col gap-3" data-testid="scene-urls">
          {enabledScenes(data).map((id) => (
            <Field key={id} label={S.scenes[id]}>
              <SourceUrlField
                url={sceneUrl(data, id)}
                copiedMessage={S.links.copied(S.scenes[id])}
              />
            </Field>
          ))}
        </div>
      )}
    </Section>
  );
}

export function Preview() {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Screen />
      <ExportArea />
      <LinkList />
    </div>
  );
}
