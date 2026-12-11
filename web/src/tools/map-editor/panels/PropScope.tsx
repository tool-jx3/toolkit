/**
 * 屬性欄的修改怎麼算一步（規格 F186；2026-12-10 內部改善，D73）：
 * - 按下（滑鼠、觸控）到放開算一步（拖滑桿、拖色盤、點選項、點開關）：做法同共用的 GestureScope
 *   （放開之後等這次放開引起的 click 處理完才結束），另外認 pointerId——屬性欄以外的指標（例：觸控按著滑桿時用滑鼠點畫布）
 *   放開時不結束。中間停多久、事件處理得多晚都一樣（以前是同名的修改停 0.5 秒才記，重畫慢時會拆成好幾步）。
 * - 鍵盤：焦點在輸入欄（數字欄、色碼）或滑桿（含色盤的平面）上時，從第一個修改到離開那個控制項或按 Enter 算一步。
 * - 其他（吸管取的色、上傳的圖樣、用鍵盤切開關與選單）一下一步（MapEngine.pushLive）。
 *
 * 在屬性欄裡按下之前，有焦點的輸入欄先失去焦點：它在離開時才確定的值（夾到範圍、色碼）記在它自己那一步，
 * 不會併進這次按下的手勢（瀏覽器在 pointerdown 之後、mousedown 時才移動焦點）。
 */
import type { PointerEvent, ReactNode } from 'react';
import { isEditableTarget } from '@/ui';
import { getEngine } from '../runtime';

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

/** 在屬性欄裡按下、還沒放開的指標（多個 PropScope 共用：按著一個面板的滑桿時，鍵盤可能在另一個面板） */
const held = new Set<number>();

function onPointerDown(e: PointerEvent) {
  blurField(e);
  /* 主要的指標（滑鼠、第一根手指）按下時，以前按著的都已經放開了（放開沒收到時也從這裡重來） */
  if (e.isPrimary) held.clear();
  if (!held.size) getEngine()?.beginGesture('pointer');
  const id = e.pointerId;
  held.add(id);
  const up = (ev: globalThis.PointerEvent) => {
    if (ev.pointerId !== id) return;
    window.removeEventListener('pointerup', up, true);
    window.removeEventListener('pointercancel', up, true);
    if (!held.delete(id) || held.size) return;
    /* 等這次放開引起的事件（含之後的 click）都處理完再結束：點色票、選選項的變更也算在這一步 */
    setTimeout(() => {
      if (!held.size) getEngine()?.endGesture('pointer');
    }, 0);
  };
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', up, true);
}

/**
 * 放開之後、按下的手勢還沒結束（等這次放開的 click）時就有了鍵盤的輸入（按鍵、焦點移到欄位、輸入）：先結束按下的手勢。
 * 瀏覽器先處理輸入、後處理計時器——點一下開關馬上在欄位裡打字（或 Playwright 的 fill：只有 focus 與 input，沒有按鍵）時，
 * 打的字會被算進點那一下的手勢、和開關併成一步。還按著時不結束（拖到一半按 Ctrl＋Z：復原退的是這個手勢）。
 */
function endReleasedPointer() {
  if (!held.size) getEngine()?.endGesture('pointer');
}

export function PropScope({ children }: { children: ReactNode }) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 只接住裡面的控制項冒上來的按下、按鍵、焦點與 Enter（一次修改算一步復原），本身不操作
    <div
      className="contents"
      onPointerDownCapture={onPointerDown}
      onKeyDownCapture={endReleasedPointer}
      onInputCapture={endReleasedPointer}
      onFocus={(e) => {
        endReleasedPointer();
        getEngine()?.setKeyTarget(isKeyTarget(e.target) ? e.target : null);
      }}
      onBlur={() => getEngine()?.setKeyTarget(null)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') getEngine()?.endGesture('key');
      }}
    >
      {children}
    </div>
  );
}
