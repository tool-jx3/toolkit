/** 「玩家視窗」分頁：停在哪裡、玩家看到的樣子、換地圖時的黑畫面。 */
import { Crop, Scan } from 'lucide-react';
import { Button, ColorField, Field, GestureScope, Section, Select, Toggle, useToast } from '@/ui';
import { gmRectNow } from './Board';
import type { MapDoc, PlaySettings } from './model';
import { PLAYER_VIEWS, type PlayerView } from './scene';
import { edit, editMap, gesture, patchLive, patchView, useDoc, useLive, useView } from './store';
import { S } from './strings';

const setPlay = (patch: Partial<PlaySettings>) =>
  edit((d) => {
    Object.assign(d.play, patch);
  });

export function PlayerTab({ map }: { map: MapDoc | undefined }) {
  const play = useDoc((s) => s.data.play);
  const view = useView((s) => s.data.playerView);
  const tool = useView((s) => s.data.tool);
  const blackOnSwitch = useLive((s) => s.data.blackOnSwitch);
  const toast = useToast();
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title={S.player.title} persistKey="reveal-map:camera" summary={S.player.views[view]}>
        <Field
          label={S.player.view}
          hint={view === 'frame' && map && !map.frame ? S.player.noFrame : S.player.viewHints[view]}
        >
          <Select<PlayerView>
            value={view}
            onValueChange={(v) => patchView({ playerView: v })}
            options={PLAYER_VIEWS.map((v) => ({ value: v, label: S.player.views[v] }))}
            data-testid="player-view-select"
          />
        </Field>
        {view === 'frame' ? (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              icon={<Crop />}
              disabled={!map}
              pressed={tool === 'frame'}
              onClick={() => patchView({ tool: tool === 'frame' ? 'hand' : 'frame' })}
              data-testid="tool-frame"
            >
              {S.player.frame}
            </Button>
            <Button
              size="sm"
              icon={<Scan />}
              disabled={!map}
              onClick={() => {
                const r = map && gmRectNow(map);
                if (!r) {
                  toast({ title: S.player.noFrame, tone: 'warning' });
                  return;
                }
                editMap((m) => {
                  m.frame = r;
                });
              }}
              data-testid="frame-now"
            >
              {S.player.frameNow}
            </Button>
          </div>
        ) : null}
      </Section>
      <Section title={S.player.look} persistKey="reveal-map:look">
        <GestureScope gesture={gesture}>
          <Field label={S.player.fogColor}>
            <ColorField value={play.fogColor} onChange={(v) => setPlay({ fogColor: v })} />
          </Field>
        </GestureScope>
        <Field label={S.player.showGrid} layout="inline">
          <Toggle checked={play.showGrid} onCheckedChange={(v) => setPlay({ showGrid: v })} />
        </Field>
        <GestureScope gesture={gesture}>
          <Field label={S.player.gridColor}>
            <ColorField value={play.gridColor} alpha onChange={(v) => setPlay({ gridColor: v })} />
          </Field>
        </GestureScope>
      </Section>
      <Section title={S.player.switching} persistKey="reveal-map:switch">
        <Field label={S.player.blackOnSwitch} hint={S.player.blackOnSwitchHint} layout="inline">
          <Toggle
            checked={blackOnSwitch}
            onCheckedChange={(v) => patchLive({ blackOnSwitch: v })}
          />
        </Field>
      </Section>
    </div>
  );
}
