/**
 * 世界地圖產生器：畫地形（陸地、森林、山地、沙漠、雪原、濕地）、國與路線、城鎮等素材與地名，
 * 自動產生世界，匯出公開用／GM 用的 PNG，或送到地圖演出產生器。
 */
import { referencedAssetIds, useStaleAssetCleanup } from '@/core/assets';
import { useSaveError, useSaveStatus } from '@/core/storage';
import { ProjectMenu, ToolShell } from '@/ui';
import { assets } from './draw/images';
import * as act from './editor/actions';
import { notify } from './editor/actions';
import { Editor } from './editor/Editor';
import {
  openForeign,
  openProject,
  PROJECT_ACCEPT,
  projectFileName,
  projectImages,
} from './editor/files';
import { SHORTCUT_HELP } from './editor/keys';
import { DATA_VERSION, docNow, TOOL_ID, useDoc, useEditor } from './editor/store';
import { S } from './strings';
import { Usage } from './Usage';

export function App() {
  useStaleAssetCleanup(() =>
    assets.gcStale(referencedAssetIds(useDoc, (d) => d.images.map((v) => v.id))),
  );
  const savedAt = useSaveStatus(TOOL_ID);
  const saveFailed = !!useSaveError(TOOL_ID);
  /* 公開預覽（只能看）：會換掉內容的開啟、重設停用，存檔照常（全站的 PL 檢視規則，2026-12-10；同劇本時間表、家系圖） */
  const withImages = useDoc((s) => s.data.images.length > 0);
  const player = useEditor((s) => s.audience === 'player');
  return (
    <ToolShell
      toolId={TOOL_ID}
      pictureFonts
      usage={<Usage />}
      shortcuts={SHORTCUT_HELP}
      headerActions={
        <ProjectMenu
          toolId={TOOL_ID}
          version={DATA_VERSION}
          getData={docNow}
          saveFileName={projectFileName}
          confirmOpen={false}
          openAccept={PROJECT_ACCEPT}
          onNotify={(n) => {
            if (n.kind === 'saved') notify(S.msg.saved(n.fileName ?? ''), 'success');
            else if (n.kind === 'open-failed')
              notify(S.project.openFailed, 'danger', { description: n.message });
            else if (n.kind === 'opened') notify(S.project.opened, 'success');
          }}
          getFiles={withImages ? projectImages : undefined}
          onLoad={(data, _file, files) => openProject(data, files)}
          onForeignFile={(_file, bytes) => openForeign(bytes)}
          onReset={act.newBlank}
          openDisabled={player}
          resetDisabled={player}
          savedAt={savedAt}
          statusText={saveFailed ? S.project.saveFailed : undefined}
          resetText={{
            label: S.project.resetLabel,
            title: S.project.resetTitle,
            description: S.project.resetText,
            confirmLabel: S.project.resetConfirm,
          }}
        />
      }
      body={<Editor />}
    />
  );
}
