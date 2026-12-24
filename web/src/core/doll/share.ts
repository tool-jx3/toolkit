/**
 * 人物姿勢參考（pose-doll）和角色提示詞（chara-prompt）互相送東西；布料皺褶（cloth-folds）收姿勢（2026-12-24）。
 * 送擺好的樣子（人偶、家具、鏡頭）與角色的說明；怎麼送見 `@/core/handoff`。
 */
import { beginHandoff, handoffHref, sendHandoff } from '@/core/handoff';
import { asArray, asNumber, asOneOf, asRecord, asText } from '@/core/storage';
import { getTool, hrefToTool } from '@/registry';
import { type Figure, figureOf, normalizeDoc, type Thing } from './doc';
import { CROPS, type Crop } from './stage';

export const POSE_DOLL_ID = 'pose-doll';
export const CHARA_PROMPT_ID = 'chara-prompt';
export const CLOTH_FOLDS_ID = 'cloth-folds';
export const AVATAR_STUDIO_ID = 'avatar-studio';
const FORMAT = 'trpg-toolkit:pose';

/** 擺好的樣子 */
export interface Staged {
  figures: Figure[];
  things: Thing[];
  yaw: number;
  pitch: number;
  crop: Crop;
}
export interface PosePacket {
  staged: Staged;
  /** 角色的樣子（一句話） */
  who: string;
}
/** 沒有人偶時是 null；壞掉的值補成預設 */
export function stagedOf(raw: unknown): Staged | null {
  const r = asRecord(raw);
  const list = asArray(r.figures);
  if (!list.length) return null;
  const d = normalizeDoc({ figures: list.map(figureOf), things: r.things });
  return {
    figures: d.figures,
    things: d.things,
    yaw: asNumber(r.yaw, 25, -360, 360),
    pitch: asNumber(r.pitch, 6, -90, 90),
    crop: asOneOf(r.crop, CROPS, 'full'),
  };
}
export const encodePacket = (p: PosePacket): string =>
  JSON.stringify({ format: FORMAT, version: 1, ...p });
export function parsePacket(text: string): PosePacket | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const r = asRecord(raw);
  if (r.format !== FORMAT) return null;
  const staged = stagedOf(r.staged);
  return staged && { staged, who: asText(r.who, '', 200) };
}

/** 在點擊的當下呼叫：開新分頁，再把資料寫好。opened＝分頁開了沒（被擋住時一天內打開那個工具就會問） */
export async function sendPose(
  to:
    | typeof POSE_DOLL_ID
    | typeof CHARA_PROMPT_ID
    | typeof CLOTH_FOLDS_ID
    | typeof AVATAR_STUDIO_ID,
  from: string,
  packet: PosePacket,
): Promise<{ opened: boolean; sent: boolean }> {
  const href = hrefToTool(getTool(to)!);
  const id = beginHandoff(to);
  let opened = false;
  try {
    opened = !!window.open(handoffHref(href, id), '_blank');
  } catch {
    opened = false;
  }
  const blob = new Blob([encodePacket(packet)], { type: 'application/json' });
  return { opened, sent: await sendHandoff({ to, from, name: packet.who, blob, id }) };
}
