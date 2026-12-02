/**
 * 角色卡紙面（A4 寬、高度跟著內容）的樣式：畫面上的預覽、列印用的 iframe、匯出 PNG（SVG foreignObject）都用這一份。
 * 所有規則都在 `.ys-sheet` 底下；字型只用電腦上的字型（匯出 PNG 時讀不到網頁字型）。尺寸用 mm。
 */
export const SHEET_ROOT_CLASS = 'ys-sheet';

/** 一頁 A4 的高度（mm）；內容比這個高時列印會分頁 */
export const PAGE_HEIGHT_MM = 297;

export const SHEET_CSS = `
.ys-sheet{--ink:#2a1f1a;--line:#6b4a3a;--rule:#cdb3a3;--soft:#fbefe6;--band:#a3472a;--band2:#e7a15e;--muted:#7a6255;--dot:#c4552f}
.ys-sheet .ys-page{box-sizing:border-box;width:210mm;min-height:297mm;padding:9mm 10mm;background:#fff;color:var(--ink);display:flex;flex-direction:column;gap:2.6mm;position:relative;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei","Heiti TC","Noto Sans CJK TC","Source Han Sans TC",sans-serif;font-size:8.5pt;line-height:1.35;-webkit-print-color-adjust:exact;print-color-adjust:exact;text-align:left}
.ys-sheet .ys-page *{box-sizing:border-box}
.ys-sheet .ys-band{display:flex;align-items:center;justify-content:space-between;gap:3mm;padding:2mm 3.5mm;border-radius:1.6mm;background:linear-gradient(90deg,var(--band),var(--band2));color:#fff}
.ys-sheet .ys-title{font-size:12pt;font-weight:700;letter-spacing:.3em}
.ys-sheet .ys-band small{font-size:7.5pt;opacity:.95;letter-spacing:.05em;white-space:nowrap}
.ys-sheet .ys-box{border:.3mm solid var(--line);border-radius:1.6mm;overflow:hidden;background:#fff;min-width:0;break-inside:avoid}
.ys-sheet .ys-head{background:var(--soft);color:var(--band);font-weight:700;font-size:8.5pt;letter-spacing:.2em;padding:.8mm 2.6mm;border-bottom:.25mm solid var(--rule);white-space:nowrap}
.ys-sheet .ys-body{padding:1.6mm 2.6mm}
.ys-sheet .ys-lab{font-size:7pt;font-weight:700;color:var(--muted);white-space:nowrap}
.ys-sheet .ys-info{display:flex;flex-direction:column;gap:1.6mm;padding:2mm 2.6mm}
.ys-sheet .ys-name{display:flex;align-items:baseline;gap:2mm;border-bottom:.25mm solid var(--rule);padding-bottom:.6mm}
.ys-sheet .ys-name .ys-v{font-size:16pt;font-weight:700;min-height:7mm;overflow-wrap:anywhere}
.ys-sheet .ys-irow{display:grid;grid-template-columns:1.4fr 1fr .7fr 1fr;gap:3mm}
.ys-sheet .ys-ifield{display:flex;align-items:baseline;gap:1.4mm;border-bottom:.25mm solid var(--rule);min-width:0;padding-bottom:.4mm}
.ys-sheet .ys-ifield .ys-v{font-size:9.5pt;overflow-wrap:anywhere;min-height:4.6mm}
.ys-sheet .ys-row2{display:grid;grid-template-columns:1fr 1fr;gap:2.6mm}
.ys-sheet .ys-cells{display:grid;grid-template-columns:repeat(4,1fr);gap:1.6mm;padding:1.8mm 2.2mm}
.ys-sheet .ys-cell{display:flex;flex-direction:column;align-items:center;gap:.6mm;min-width:0}
.ys-sheet .ys-cell b{font-size:7.5pt;color:var(--muted);white-space:nowrap}
.ys-sheet .ys-num{display:flex;align-items:center;justify-content:center;width:100%;height:10mm;border:.3mm solid var(--line);border-radius:2.4mm;font-size:15pt;font-weight:700;font-variant-numeric:tabular-nums}
.ys-sheet .ys-next{font-size:7pt;color:var(--muted);padding:0 2.6mm 1.6mm;text-align:right}
.ys-sheet table{width:100%;border-collapse:collapse;table-layout:fixed}
.ys-sheet th{font-size:7pt;color:var(--muted);font-weight:700;text-align:left;padding:.8mm 1.4mm;border-bottom:.25mm solid var(--rule);background:#fff;white-space:nowrap;overflow:hidden}
.ys-sheet td{padding:1mm 1.4mm;border-bottom:.2mm solid var(--rule);vertical-align:top;overflow-wrap:anywhere;height:6.4mm}
.ys-sheet tr{break-inside:avoid}
.ys-sheet tbody tr:last-child td{border-bottom:0}
.ys-sheet td.ys-c{text-align:center;font-variant-numeric:tabular-nums}
.ys-sheet .ys-arrow{color:var(--muted);font-size:6.5pt;margin-right:.8mm}
.ys-sheet .ys-dots{display:inline-flex;gap:.7mm;vertical-align:middle}
.ys-sheet .ys-dots i{display:inline-block;width:2.6mm;height:2.6mm;border-radius:50%;border:.25mm solid var(--dot);background:#fff}
.ys-sheet .ys-dots i.on{background:var(--dot)}
.ys-sheet .ys-town td:first-child{font-weight:700}
.ys-sheet .ys-tight{color:var(--band);font-weight:700;font-size:7pt;margin-left:1mm}
.ys-sheet .ys-pname{font-weight:700}
.ys-sheet .ys-weak{background:#fdf7f3}
.ys-sheet .ys-notes{display:grid;grid-template-columns:1fr 1fr;gap:2.6mm}
.ys-sheet .ys-text{white-space:pre-wrap;overflow-wrap:anywhere;min-height:24mm;padding:1.6mm 2.6mm}
`;
