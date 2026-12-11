/**
 * 屬性欄的修改怎麼算一步（規格 F186；2026-12-10 內部改善，D73）：
 * - 按下（滑鼠、觸控）到放開算一步：共用的 GestureScope（拖滑桿、拖色盤、點選項、點開關）。
 *   中間停多久、事件處理得多晚都一樣（以前是同名的修改停 0.5 秒才記，重畫慢時會拆成好幾步）。
 * - 鍵盤：焦點在輸入欄（數字欄、色碼）或滑桿（含色盤的平面）上時，從第一個修改到離開那個控制項或按 Enter 算一步。
 * - 其他（吸管取的色、上傳的圖樣、用鍵盤切開關與選單）一下一步（MapEngine.pushLive）。
 *
 * 在屬性欄裡按下之前，有焦點的輸入欄先失去焦點：它在離開時才確定的值（夾到範圍、色碼）記在它自己那一步，
 * 不會併進這次按下的手勢（瀏覽器在 pointerdown 之後、mousedown 時才移動焦點）。
 */
import type { PointerEvent, ReactNode } from 'react';
import { GestureScope, isEditableTarget } from '@/ui';
import { getEngine } from '../runtime';

const pointerGesture = {
  begin: () => getEngine()?.beginGesture('pointer'),
  commit: () => getEngine()?.endGesture('pointer'),
};

/** 鍵盤的手勢的對象：輸入欄（文字、數字欄）與滑桿（色盤的飽和度／亮度平面也是 role=slider） */
function isKeyTarget(t: EventTarget | null): t is HTMLElement {
  return t instanceof HTMLElement && (isEditableTarget(t) || t.getAttribute('role') === 'slider');
}

/**
 * 按下之前，有焦點的輸入欄（不是按下的那一個）先失去焦點。文字編輯用的隱藏輸入欄（Fabric）除外（同畫布的 D35）；
 * 觸控也除外：手指按下可能是要捲動面板，那時瀏覽器不會移動焦點，先失去焦點的話手機的鍵盤會收起來。
 */
function blurField(e: PointerEvent) {
  if (e.pointerType === 'touch') return;
  const a = document.activeElement;
  const t = e.target as Node;
  if (
    a instanceof HTMLElement &&
    a !== t &&
    !a.contains(t) &&
    isEditableTarget(a) &&
    a.getAttribute('data-fabric') !== 'textarea'
  )
    a.blur();
}

export function PropScope({ children }: { children: ReactNode }) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 只接住裡面的控制項冒上來的按下、焦點與 Enter（一次修改算一步復原），本身不操作
    <div
      className="contents"
      onPointerDownCapture={blurField}
      onFocus={(e) => getEngine()?.setKeyTarget(isKeyTarget(e.target) ? e.target : null)}
      onBlur={() => getEngine()?.setKeyTarget(null)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') getEngine()?.endGesture('key');
      }}
    >
      <GestureScope gesture={pointerGesture}>{children}</GestureScope>
    </div>
  );
}
