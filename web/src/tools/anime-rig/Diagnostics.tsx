/**
 * 模型資訊與診斷（規格 F89）：部件數、擺動部件數、尺寸、去雜訊，必要圖層的檢查清單與警告。
 */
import { CircleAlert, CircleCheck, Sparkles, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { depthMapOf } from './actions';
import { isFrontArm } from './arms';
import { baseName, isBlushName, isExpressionCue } from './rigger';
import { warningText } from './rigText';
import type { SeeThroughSetting } from './runtime';
import { type ModelInfo, useEdit, useSession } from './store';
import { S } from './strings';

export type DiagLevel = 'ok' | 'warn' | 'bad' | 'auto';

export interface DiagItem {
  level: DiagLevel;
  text: string;
  note?: string;
}

/**
 * 檢查清單（順序、判斷照原作）。see-through 相容（規格 1.15）的項目放在最後，只有用到時才出現：
 * 名稱已分好左右的圖層、左右名稱和位置相反的警告、深度。
 */
export function diagnose(m: ModelInfo, seeThrough: SeeThroughSetting | null = null): DiagItem[] {
  const out: DiagItem[] = [];
  const real = (bn: string) => m.layers.filter((l) => l.bn === bn && !l.synthetic);
  const synth = (bn: string) => m.layers.some((l) => l.bn === bn && l.synthetic);
  const sides = (bn: string) =>
    new Set(
      real(bn)
        .map((l) => l.side)
        .filter(Boolean),
    ).size;
  const add = (level: DiagLevel, text: string, note?: string) => out.push({ level, text, note });
  const eyePart = (bn: string, label: string, required: boolean) => {
    const n = sides(bn);
    if (n >= 2) add('ok', label);
    else if (n === 1) add('warn', label, S.diag.oneSide);
    else add(required ? 'bad' : 'warn', label, S.diag.missing);
  };
  const hasFace = real('face').length > 0;
  add(hasFace ? 'ok' : 'bad', S.diag.face, hasFace ? undefined : S.diag.faceGuess);
  eyePart('eyewhite', S.diag.eyewhite, true);
  eyePart('irides', S.diag.irides, true);
  eyePart('eyelash', S.diag.eyelash, false);
  if (sides('eye_close') >= 2) add('ok', S.diag.eyeClose);
  else if (synth('eye_close')) add('auto', S.diag.eyeCloseShort, S.diag.eyeCloseAuto);
  else add('warn', S.diag.eyeClose, S.diag.eyeCloseNone);
  if (m.layers.some((l) => l.bn === 'eye_close2')) add('ok', S.diag.eyeClose2);
  eyePart('eyebrow', S.diag.eyebrow, false);
  const hasOpen = real('mouth_open').length > 0;
  add(hasOpen ? 'ok' : 'bad', S.diag.mouthOpen, hasOpen ? undefined : S.diag.noLipSync);
  if (real('mouth_close').length) add('ok', S.diag.mouthClose);
  else if (synth('mouth_close')) add('auto', S.diag.mouthCloseShort, S.diag.mouthCloseAuto);
  else add('warn', S.diag.mouthClose, S.diag.missing);
  const strands = (bn: string) =>
    m.layers.filter((l) => l.bn === bn).reduce((s, l) => s + l.strands, 0);
  const hair = ['front hair', 'side hair', 'ahoge', 'back hair'].filter((bn) =>
    m.layers.some((l) => l.bn === bn),
  );
  if (hair.length)
    add(
      'ok',
      S.diag.hair,
      hair.map((bn) => S.diag.hairStrands(S.roles[bn] ?? bn, strands(bn))).join('、'),
    );
  else add('warn', S.diag.hair, S.diag.hairNone);
  const unknown = m.layers.filter((l) => l.unknown && !l.plain);
  if (unknown.length)
    add(
      'warn',
      S.diag.unknown(unknown.length),
      S.diag.unknownNote(unknown.map((l) => l.source || l.name).join('、')),
    );
  for (const w of m.warnings) {
    if (w.code === 'emptyLayer' || w.code === 'eyeAnchor') add('warn', warningText(w));
  }
  if (m.presplit) add('ok', S.diag.presplit, S.diag.presplitNote(m.presplit));
  for (const w of m.warnings) {
    if (w.code !== 'sideSwapped') continue;
    const [stem = '', actual = ''] = w.args;
    add('warn', S.diag.sideSwapped(stemLabel(stem, actual), actual));
  }
  still2rigItems(m, add);
  if (seeThrough) {
    const map = depthMapOf(m, seeThrough);
    const n = Object.keys(seeThrough.values).length;
    if (map.reason) add('warn', S.diag.depth, S.depth.mapFailed(S.depth.reasons[map.reason]));
    else if (!seeThrough.on) add('ok', S.diag.depth, S.diag.depthOff);
    else
      add(
        'ok',
        S.diag.depth,
        S.diag.depthNote(n, m.layers.filter((l) => !l.synthetic).length, map.scale ?? 0),
      );
  }
  return out;
}

/**
 * still2rig-psd 的手臂與表情圖層（規格 1.16、F115；只有用到時才出現）：會轉的手臂數、找不到肩膀的手臂、
 * 只有一邊的「手放在身前」、表情圖層、照舊一直顯示的臉紅／眼淚／汗／生氣符號（D17）、會擺動的小物（D28）。
 */
function still2rigItems(
  m: ModelInfo,
  add: (level: DiagLevel, text: string, note?: string) => void,
) {
  const has = (bn: string) => m.layers.some((l) => l.bn === bn);
  const hanging = has('arm_right') || has('arm_left');
  const fronts = has('arm_right_front') || has('arm_left_front');
  const r = m.limbs;
  if (m.arms) add('ok', S.diag.arms, S.diag.armsNote(m.arms, m.expr.parts.has('arm_front')));
  else if (hanging) add('warn', S.diag.arms, S.diag.armsNone);
  else if (fronts) add('warn', S.diag.frontOnly, S.diag.frontOnlyNote);
  for (const f of r.faults)
    add('warn', S.diag.limbFault(stemLabel(f.bn, f.side ?? ''), f.fault, isFrontArm(f.bn)));
  const frontSides = new Set(r.frontSides);
  if (m.expr.parts.has('arm_front') && frontSides.size === 1) {
    const [only] = frontSides;
    if (r.hangSides.some((s) => s !== only)) add('warn', S.diag.frontOneSide(only));
  }
  const expr = [...new Set(m.layers.map((l) => l.bn))].filter((bn) => m.expr.parts.has(bn));
  if (expr.length) add('ok', S.diag.expression, expr.map((bn) => S.roles[bn] ?? bn).join('、'));
  /* 沒有表情的眼或嘴圖層時，單獨的 blush、tears、sweat、anger_mark 照舊一直顯示 */
  const cued = [...m.expr.parts].some((p) => isExpressionCue(p));
  if (!cued) {
    const plain = new Set<string>();
    for (const l of m.layers) {
      if (l.bn === 'facedetail' && isBlushName(l.source)) plain.add('blush');
      else if (l.plain) plain.add(l.plain);
    }
    for (const bn of ['blush', 'tears', 'sweat', 'anger_mark'])
      if (plain.has(bn)) add('ok', S.diag.overlayPlain(S.roles[bn] ?? bn, bn));
  }
  const sways = ['sleeve', 'hair ribbon', 'neck ribbon'].filter(has);
  if (sways.length) add('ok', S.diag.sways, sways.map((bn) => S.roles[bn]).join('、'));
}

/** 部位（`handwear_1` 等）在介面上的名稱：中文部位名＋編號（＋單層時的左右） */
export function stemLabel(stem: string, side = ''): string {
  const bn = baseName(stem);
  const num = stem.slice(bn.length).replace(/^_/, '');
  const role = S.roles[bn] ?? bn;
  const lr = side === 'L' ? ` · ${S.sideL}` : side === 'R' ? ` · ${S.sideR}` : '';
  return `${role}${num ? ` ${num}` : ''}${lr}`;
}

const ICON: Record<DiagLevel, ReactNode> = {
  ok: <CircleCheck aria-hidden className="size-4 text-success" />,
  warn: <TriangleAlert aria-hidden className="size-4 text-warning" />,
  bad: <CircleAlert aria-hidden className="size-4 text-danger" />,
  auto: <Sparkles aria-hidden className="size-4 text-accent" />,
};

export function DiagnosticsPanel() {
  const m = useSession((s) => s.model);
  const seeThrough = useEdit((s) => s.data.seeThrough);
  if (!m) return <p className="m-0 text-sm text-muted">{S.infoNone}</p>;
  const nStrands = m.layers.reduce((s, l) => s + l.strands, 0);
  return (
    <div className="flex flex-col gap-2" data-testid="rig-info">
      <p className="m-0 text-sm text-fg">
        {S.modelLabel(m.name)}
        <br />
        {S.infoSummary(m.layers.length, nStrands)}
        <br />
        {S.infoSize(m.width, m.height)}
        {m.noise ? (
          <>
            <br />
            {S.infoNoise(m.noise.noisy, m.noise.layers)}
          </>
        ) : null}
      </p>
      <ul className="m-0 flex list-none flex-col gap-1 p-0" aria-label={S.diagAria}>
        {diagnose(m, seeThrough).map((d) => (
          <li
            key={`${d.text}|${d.note ?? ''}`}
            className="flex items-start gap-1.5 text-sm"
            data-level={d.level}
          >
            <span className="mt-0.5 shrink-0">{ICON[d.level]}</span>
            <span className="sr-only">{S.diagLevels[d.level]}：</span>
            <span className="min-w-0">
              {d.text}
              {d.note ? <span className="text-xs text-muted">：{d.note}</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
