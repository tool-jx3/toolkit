/**
 * 帶團時最常用的一排：目前的地圖、開啟玩家視窗、黑畫面。
 * 玩家視窗優先開成獨立的視窗（好拖到第二個螢幕）；被瀏覽器擋住時說明，旁邊另有「在新分頁開啟」的連結（不會被擋）。
 */
import { EyeOff, MonitorPlay, SquareArrowOutUpRight } from 'lucide-react';
import { useState } from 'react';
import { mirrorSupported } from '@/core/mirror';
import { Button, buttonClass, Notice, Select } from '@/ui';
import { openMap } from './actions';
import type { MapDoc } from './model';
import { patchLive, useDoc, useLive } from './store';
import { S } from './strings';

/** 開成獨立的視窗；玩家視窗拿不到 GM 的視窗（opener 拿掉）。回傳有沒有開成 */
export function openPlayerWindow(): boolean {
  let w: Window | null = null;
  try {
    w = window.open(
      `${location.pathname}${location.search}#player`,
      '_blank',
      'popup,width=1280,height=760',
    );
  } catch {
    w = null;
  }
  if (w) w.opener = null;
  return !!w;
}

export function LiveBar({ map }: { map: MapDoc | undefined }) {
  const maps = useDoc((s) => s.data.maps);
  const black = useLive((s) => s.data.black);
  const [blocked, setBlocked] = useState(false);
  const supported = mirrorSupported();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-2" data-testid="live-bar">
        {map && maps.length > 1 ? (
          <div className="min-w-36 max-w-64 flex-1">
            <Select
              aria-label={S.live.map}
              size="sm"
              value={map.id}
              onValueChange={openMap}
              options={maps.map((m) => ({ value: m.id, label: m.name || S.maps.namePlaceholder }))}
              data-testid="map-select"
            />
          </div>
        ) : null}
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="primary"
            icon={<MonitorPlay />}
            disabled={!supported}
            onClick={() => setBlocked(!openPlayerWindow())}
            data-testid="open-player"
          >
            {S.live.open}
          </Button>
          {supported ? (
            <a
              href="#player"
              target="_blank"
              rel="noopener"
              title={S.live.openTab}
              aria-label={S.live.openTab}
              className={buttonClass('secondary', 'sm', 'px-2')}
              data-testid="open-player-tab"
            >
              <SquareArrowOutUpRight aria-hidden className="size-4" />
            </a>
          ) : null}
        </div>
        <Button
          size="sm"
          icon={<EyeOff />}
          pressed={black}
          onClick={() => patchLive({ black: !black })}
          data-testid="black"
        >
          {S.live.black}
        </Button>
        {black ? (
          <span className="text-xs text-warning" role="status" data-testid="black-on">
            {S.live.blackOn}
          </span>
        ) : null}
      </div>
      {!supported ? <Notice tone="warning">{S.live.unsupported}</Notice> : null}
      {blocked ? (
        <div data-testid="player-blocked">
          <Notice tone="warning">{S.live.blocked}</Notice>
        </div>
      ) : null}
    </div>
  );
}
