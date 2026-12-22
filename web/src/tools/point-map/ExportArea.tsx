/** 匯出、列印（規格 F60～F62） */
import { Printer } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Button,
  ExportPanel,
  type ExportSettings,
  Field,
  Section,
  Segmented,
  Toggle,
  useToast,
} from '@/ui';
import { canvasMeasurer } from './draw/page';
import { editionOf, hasContent, hasPlaces } from './edition';
import { exportSize, noPlacesText, printMap, runExport } from './exporting';
import { AudienceField, Switch } from './fields';
import { useFontTick } from './fonts';
import {
  docNow,
  EXPORT_SCALES,
  type ExportFormatId,
  pageOf,
  patchView,
  useDoc,
  useView,
  viewNow,
} from './store';
import { S } from './strings';

const T = S.exports;

export function ExportArea() {
  const doc = useDoc((s) => s.data);
  const v = useView((s) => s.data);
  const tick = useFontTick((s) => s.tick);
  const page = pageOf(doc, v.pageId);
  const editions = useMemo(
    () => ({ gm: editionOf(doc, 'gm'), player: editionOf(doc, 'player') }),
    [doc],
  );
  /* 整組寫玩家版的大小；玩家版是空的時候寫 GM 版的 */
  const shown =
    v.exportFormat === 'gm' || (v.exportFormat === 'bundle' && !hasContent(editions.player))
      ? editions.gm
      : editions.player;
  /** 這一頁在這一版裡的樣子；選了「全部」時尺寸寫第一頁的 */
  const target = v.exportAll
    ? (shown.pages.find((p) => p.id === page.id) ?? shown.pages[0])
    : shown.pages.find((p) => p.id === page.id);
  const size = useMemo(() => {
    void tick;
    const ctx = document.createElement('canvas').getContext('2d');
    if (!target || !ctx) return undefined;
    return exportSize(shown, target, v.crop, canvasMeasurer(ctx, shown.look));
  }, [shown, target, v.crop, tick]);

  const any = hasContent(editions.gm);
  const playerReason = !any
    ? T.empty
    : !hasContent(editions.player)
      ? T.emptyPlayer
      : !v.exportAll && !editions.player.pages.some((p) => p.id === page.id)
        ? T.pageHidden
        : '';
  const reasons: Record<ExportFormatId, string> = {
    player: playerReason,
    gm: any ? '' : T.empty,
    bundle: any ? '' : T.empty,
  };
  const settings: ExportSettings = {
    format: v.exportFormat,
    fps: 10,
    plays: 0,
    scale: v.exportScale,
    quantize: false,
  };
  return (
    <ExportPanel
      title={T.title}
      headerShortcut
      formats={(
        [
          ['player', T.player, T.playerDesc],
          ['gm', T.gm, T.gmDesc],
          ['bundle', T.bundle, T.bundleDesc],
        ] as const
      ).map(([id, label, description]) => ({
        id,
        label,
        description,
        disabled: !!reasons[id],
        disabledReason: reasons[id] || undefined,
        /* 不能匯出時沒有大小可以寫 */
        sized: !reasons[id],
      }))}
      baseSize={size}
      scaleOptions={EXPORT_SCALES}
      settings={settings}
      onSettingsChange={(n) =>
        patchView({ exportFormat: n.format as ExportFormatId, exportScale: n.scale })
      }
      resetKey={doc}
      extra={
        <>
          {doc.pages.length > 1 && v.exportFormat !== 'bundle' ? (
            <Field label={T.range}>
              <Segmented
                value={v.exportAll ? 'all' : 'this'}
                onValueChange={(x) => patchView({ exportAll: x === 'all' })}
                options={[
                  { value: 'all', label: T.rangeAll },
                  { value: 'this', label: T.rangeThis },
                ]}
              />
            </Field>
          ) : null}
          <Field label={T.crop}>
            <Segmented
              value={v.crop}
              onValueChange={(crop) => patchView({ crop })}
              options={[
                { value: 'content', label: T.cropContent },
                { value: 'sheet', label: T.cropSheet },
              ]}
            />
          </Field>
          <Field label={T.clear} layout="inline">
            <Toggle checked={v.clear} onCheckedChange={(clear) => patchView({ clear })} />
          </Field>
        </>
      }
      onExport={(s, ctx) => {
        const now = viewNow();
        const cur = docNow();
        return runExport(
          cur,
          {
            format: s.format as ExportFormatId,
            scale: s.scale,
            clear: now.clear,
            crop: now.crop,
            all: now.exportAll || cur.pages.length === 1,
            pageId: pageOf(cur, now.pageId).id,
          },
          ctx,
        );
      }}
    />
  );
}

export function PrintArea() {
  const doc = useDoc((s) => s.data);
  const v = useView((s) => s.data);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const ready = useMemo(() => hasPlaces(editionOf(doc, v.printAudience)), [doc, v.printAudience]);
  return (
    <Section title={S.print.title} persistKey="point-map:print" defaultOpen={false}>
      <AudienceField
        testId="print-audience"
        value={v.printAudience}
        onChange={(printAudience) => patchView({ printAudience })}
      />
      <Field label={S.print.layout}>
        <Segmented
          value={v.printTall ? 'tall' : 'wide'}
          onValueChange={(x) => patchView({ printTall: x === 'tall' })}
          options={[
            { value: 'tall', label: S.print.portrait },
            { value: 'wide', label: S.print.landscape },
          ]}
        />
      </Field>
      <Switch
        label={S.print.list}
        checked={v.printList}
        onChange={(printList) => patchView({ printList })}
      />
      <Switch
        label={S.print.ink}
        checked={v.printPlain}
        onChange={(printPlain) => patchView({ printPlain })}
      />
      <Button
        className="self-start"
        icon={<Printer />}
        loading={busy}
        disabled={!ready || busy}
        data-testid="print"
        onClick={async () => {
          setBusy(true);
          try {
            await printMap(docNow(), {
              audience: v.printAudience,
              plain: v.printPlain,
              tall: v.printTall,
              list: v.printList,
            });
          } catch (e) {
            toast({
              title: `${S.print.failed}${e instanceof Error ? e.message : String(e)}`,
              tone: 'danger',
            });
          } finally {
            setBusy(false);
          }
        }}
      >
        {S.print.button}
      </Button>
      {ready ? null : <p className="m-0 text-sm text-muted">{noPlacesText(doc)}</p>}
    </Section>
  );
}
