/** 「揭開」分頁：揭開或蓋住的方式與大小、邊緣與淡入、整張、一間一間的房間。 */
import { Eye, EyeOff } from 'lucide-react';
import { useMemo } from 'react';
import { Button, Field, IconButton, Section, Slider, useConfirm } from '@/ui';
import { paintRooms, revealAll } from './actions';
import { isRoomShown, useEngine } from './engine';
import { type MapDoc, PLAY_RANGE } from './model';
import { edit, gesture, patchView, useDoc, useView, VIEW_RANGE } from './store';
import { S } from './strings';

function RoomList({ map }: { map: MapDoc }) {
  const rev = useEngine((s) => s.rev);
  const ready = useEngine((s) => s.status === 'ready' && s.map === map.id);
  // biome-ignore lint/correctness/useExhaustiveDependencies: rev 變了才要重算
  const shown = useMemo(
    () => map.rooms.map((r) => ready && isRoomShown(r)),
    [map.rooms, rev, ready],
  );
  const n = shown.filter(Boolean).length;
  return (
    <Section
      title={S.rooms.title}
      persistKey="reveal-map:rooms"
      summary={map.rooms.length ? S.rooms.count(n, map.rooms.length) : undefined}
    >
      {map.rooms.length ? (
        <ul
          className="m-0 flex max-h-80 list-none flex-col gap-1 overflow-y-auto p-0"
          data-testid="rooms"
        >
          {map.rooms.map((r, i) => {
            const name = r.name || S.board.unnamedRoom;
            return (
              <li key={r.id} className="flex min-w-0 items-center gap-2" data-shown={shown[i]}>
                <span className="min-w-0 flex-1 truncate text-sm">
                  {name}
                  {r.gm ? (
                    <span className="ml-1.5 rounded-sm bg-warning-soft px-1 text-xs text-warning">
                      {S.rooms.gm}
                    </span>
                  ) : null}
                </span>
                <span className={shown[i] ? 'text-xs text-success' : 'text-xs text-muted'}>
                  {shown[i] ? S.rooms.shown : S.rooms.hidden}
                </span>
                <IconButton
                  size="sm"
                  variant="ghost"
                  disabled={!ready}
                  label={shown[i] ? S.rooms.hide(name) : S.rooms.show(name)}
                  icon={shown[i] ? <EyeOff /> : <Eye />}
                  onClick={() => paintRooms(map, [r], !shown[i])}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 text-xs text-muted">{S.rooms.none}</p>
      )}
    </Section>
  );
}

export function RevealTab({ map }: { map: MapDoc | undefined }) {
  const play = useDoc((s) => s.data.play);
  const brush = useView((s) => s.data.brush);
  const around = useView((s) => s.data.around);
  const dim = useView((s) => s.data.dim);
  const ready = useEngine((s) => s.status === 'ready');
  const confirm = useConfirm();
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title={S.reveal.title} persistKey="reveal-map:how">
        <Field label={S.reveal.around}>
          <Slider
            value={around}
            onChange={(v) => patchView({ around: v })}
            min={VIEW_RANGE.around[0]}
            max={VIEW_RANGE.around[1]}
            step={1}
            unit={S.reveal.ringUnit}
          />
        </Field>
        <Field label={S.reveal.brush}>
          <Slider
            value={brush}
            onChange={(v) => patchView({ brush: v })}
            min={VIEW_RANGE.brush[0]}
            max={12}
            inputMax={VIEW_RANGE.brush[1]}
            step={0.2}
            unit={S.reveal.cellUnit}
          />
        </Field>
        <Field label={S.reveal.whole}>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              icon={<Eye />}
              disabled={!map || !ready}
              onClick={async () => {
                if (
                  await confirm({
                    title: S.reveal.allTitle,
                    description: S.reveal.allDesc,
                    confirmLabel: S.reveal.allOk,
                  })
                )
                  revealAll(true);
              }}
              data-testid="reveal-all"
            >
              {S.reveal.all}
            </Button>
            <Button
              size="sm"
              icon={<EyeOff />}
              disabled={!map || !ready}
              onClick={() => revealAll(false)}
              data-testid="hide-all"
            >
              {S.reveal.none}
            </Button>
          </div>
        </Field>
      </Section>
      <Section title={S.reveal.edge} persistKey="reveal-map:edge">
        <Field label={S.reveal.soft} hint={S.reveal.softHint}>
          <Slider
            value={play.soft}
            onChange={gesture.live((v: number) =>
              edit((d) => {
                d.play.soft = v;
              }),
            )}
            onCommit={gesture.commit}
            min={PLAY_RANGE.soft[0]}
            max={PLAY_RANGE.soft[1]}
            step={0.05}
            unit={S.reveal.cellUnit}
          />
        </Field>
        <Field label={S.reveal.fade}>
          <Slider
            value={play.fade}
            onChange={gesture.live((v: number) =>
              edit((d) => {
                d.play.fade = v;
              }),
            )}
            onCommit={gesture.commit}
            min={PLAY_RANGE.fade[0]}
            max={PLAY_RANGE.fade[1]}
            step={0.1}
            unit={S.reveal.fadeUnit}
          />
        </Field>
        <Field label={S.reveal.dim}>
          <Slider
            value={Math.round(dim * 100)}
            onChange={(v) => patchView({ dim: v / 100 })}
            min={VIEW_RANGE.dim[0] * 100}
            max={VIEW_RANGE.dim[1] * 100}
            step={5}
            unit="%"
          />
        </Field>
      </Section>
      {map ? <RoomList map={map} /> : null}
    </div>
  );
}
