import { readableTextColor } from '@/core/color';
import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { playerKit } from '@/core/interactive/playerKit';
import { openSealed, sealText } from '@/core/interactive/seal';
import { drawPicture } from '@/core/vector';
import { openingSvg } from '@/core/vector/openings';
import { filePicture, type Images, SKIN, TIER_COLOR, tierName } from './art';
import { type FileConfig, mountFile, type Shown } from './engine';
import { type FileDoc, stageOf } from './model';
import { barWidths, inkOut, parseFacts, tidyCode } from './rules';
import { S, stageName } from './strings';

export const libs = { kit: playerKit, tidy: tidyCode, open: openSealed };

/** 影像（從檔案的圖裁下來，所以沒有放圖時也有紋樣） */
function photo(d: FileDoc, images: Images): string {
  const c = document.createElement('canvas');
  c.width = c.height = 420;
  const g = c.getContext('2d');
  if (!g) return '';
  g.translate(-76, -318);
  drawPicture(g, { ...filePicture({ ...d, look: 'lab', parts: [] }, 'all', images) }, 1);
  return c.toDataURL('image/jpeg', 0.86);
}
/** 第 stage 階才看得到的東西 */
function shownAt(d: FileDoc, stage: number, image: string): Shown {
  const at = (n: number) => stageOf(d, n) === stage;
  const out: Shown = {};
  if (at(d.nameStage)) out.name = d.name.trim();
  if (at(d.imageStage)) out.image = image;
  if (at(d.factsStage))
    out.facts = parseFacts(d.facts)
      .map((f) => inkOut(f.value, false))
      .join('\n');
  d.parts.forEach((p, i) => {
    if (!at(p.stage)) return;
    out[`t${i}`] = p.title.trim();
    out[`p${i}`] = inkOut(p.text, false);
  });
  return out;
}
export function playConfig(d: FileDoc, images: Images): FileConfig {
  const image = photo(d, images);
  return {
    title: `${d.org.trim()}\n${d.code.trim()}`.trim(),
    intro: d.intro.trim(),
    opening: openingSvg(d.opening),
    accent: TIER_COLOR[d.tier],
    org: d.org.trim(),
    code: d.code.trim() || '—',
    tier: ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'][Number(d.tier) - 1]!,
    tierText: tierName(d),
    stamp: d.stamp.trim(),
    parts: d.parts.map((p) => ({
      title: d.titles || !stageOf(d, p.stage) ? p.title.trim() : '',
      stage: stageName(stageOf(d, p.stage)),
      bars: barWidths(p.text, 40),
    })),
    facts: parseFacts(d.facts).map((f) => ({ label: f.label, bars: barWidths(f.value, 18, 3) })),
    open: shownAt(d, 0, image),
    sealed: [],
    plain: d.stages.map((s, i) => ({ code: tidyCode(s.code), shown: shownAt(d, i + 1, image) })),
    labels: { ...S.player },
  };
}
export const playCss =
  (d: Pick<FileDoc, 'look' | 'tier'>) =>
  (s: string): string => {
    const P = SKIN[d.look];
    const tier = TIER_COLOR[d.tier];
    const mono = 'ui-monospace,Consolas,"Noto Sans TC",monospace';
    return [
      playerCss(s, { max: 860, bg: '#202226' }),
      `${s} .pz-go{color:${readableTextColor(tier)}}${s} .pz-title{white-space:pre-line}`,
      `${s} .af-page{overflow:hidden;padding-bottom:18px;border-radius:4px;background:${P.bg};color:${P.ink};box-shadow:0 10px 30px #000a;${d.look === 'terminal' ? `font-family:${mono}` : ''}}`,
      `${s} .af-head{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 16px;padding:12px 22px;border-bottom:6px solid ${tier};background:${P.head};color:${P.headInk};font-weight:700}`,
      `${s} .af-top{display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px;padding:18px 22px 6px}`,
      `${s} .af-id{flex:1 1 240px;min-width:0}${s} .af-code{margin:0;font-family:${mono};font-size:40px;line-height:1.2;overflow-wrap:anywhere}`,
      `${s} .af-name{margin:0;font-size:24px;font-weight:700;overflow-wrap:anywhere}${s} .af-dim{color:${P.soft};font-weight:400}`,
      `${s} .af-stamp{padding:2px 14px;border:4px solid #c0332b;border-radius:6px;color:${d.look === 'terminal' ? '#ff8a80' : '#c0332b'};font-size:24px;font-weight:900;transform:rotate(-9deg)}`,
      `${s} .af-tier{display:flex;width:92px;height:92px;flex-direction:column;align-items:center;justify-content:center;margin:0;background:${tier};color:#fff;line-height:1.2;text-align:center;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)}${s} .af-tier b{font-size:28px}`,
      `${s} .af-info{display:grid;grid-template-columns:minmax(0,240px) minmax(0,1fr);gap:18px;padding:12px 22px}`,
      `${s} .af-pic{display:flex;aspect-ratio:1;align-items:center;justify-content:center;margin:0;border:2px solid ${P.ink};background:#15171a;color:#d3d6db}${s} .af-pic img{display:block;width:100%;height:100%;object-fit:cover}`,
      `${s} .af-facts{display:grid;grid-template-columns:auto minmax(0,1fr);align-content:start;gap:0 14px;margin:0}${s} .af-facts dt,${s} .af-facts dd{margin:0;padding:6px 0;border-bottom:1px solid ${P.rule};overflow-wrap:anywhere}${s} .af-facts dt{color:${P.soft};font-weight:700}`,
      `${s} .af-part{padding:10px 22px}${s} .af-part h2{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;margin:0 0 6px;padding-left:12px;border-left:5px solid ${tier};font-size:19px}${s} .af-part h2 span{flex:1 1 auto}${s} .af-part h2 small{color:${P.soft};font-size:14px;font-weight:400}${s} .af-part p{margin:0;white-space:pre-line;overflow-wrap:anywhere}`,
      `${s} .af-bars{display:flex;flex:1 1 60px;flex-direction:column;gap:9px;padding:5px 0}${s} .af-bars i{display:block;height:17px;background:${P.bar}}`,
      `${s} .af-new{animation:af-in 1.6s}@keyframes af-in{0%,40%{background:${tier}55}}`,
      `${s} .af-form{position:sticky;bottom:10px;z-index:1;width:fit-content;max-width:100%;margin:16px auto 0;padding:10px;border-radius:14px;background:#202226ee}`,
      `${s} .af-input{width:11em;max-width:100%;min-height:44px;padding:6px 14px;border:2px solid ${tier};border-radius:9px;background:#fff;color:#17181b;font:inherit;font-size:18px;text-align:center}`,
      `${s} .af-no{animation:af-no .35s}@keyframes af-no{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}`,
      `@media (max-width:560px){${s}{--pz-pad:10px}${s} .af-info{grid-template-columns:minmax(0,1fr)}${s} .af-pic{max-width:240px}${s} .af-code{font-size:32px}}`,
    ].join('\n');
  };
export async function buildHtml(d: FileDoc, images: Images): Promise<InteractiveHtml> {
  const { plain, ...config } = playConfig(d, images);
  /* 沒寫授權碼的那一階用猜不到的亂數鎖起來 */
  const secret = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), String).join('.');
  const sealed = await Promise.all(
    plain!.map((p) => sealText(p.code || secret(), JSON.stringify(p.shown))),
  );
  return mountedHtml({
    name: S.name,
    prefix: 'af',
    title: d.code,
    css: playCss(d),
    mount: mountFile,
    config: { ...config, plain: null, sealed },
    libs,
  });
}
export const htmlFileName = (d: FileDoc): string => interactiveFileName(S.name, d.code);
