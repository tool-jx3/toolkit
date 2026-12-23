/** 鎖定畫面的示意：時鐘、日期、下面兩顆按鈕。只在預覽，不會存進圖裡 */
export function LockScreen({ w, h }: { w: number; h: number }) {
  const s = w / 720;
  const icon = (x: number) => (
    <circle cx={x} cy={h - 120 * s} r={46 * s} fill="#000" fillOpacity={0.35} />
  );
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label="鎖定畫面的示意：時鐘和按鈕的位置"
      data-testid="toile-lock"
      className="pointer-events-none absolute inset-0 size-full"
      fill="#fff"
      textAnchor="middle"
      style={{ fontFamily: 'system-ui, sans-serif' }}
    >
      <rect
        x={w / 2 - 112 * s}
        y={22 * s}
        width={224 * s}
        height={62 * s}
        rx={31 * s}
        fill="#000"
      />
      <text x={w / 2} y={h * 0.125} fontSize={40 * s} fontWeight={600} opacity={0.92}>
        12月24日　星期四
      </text>
      <text x={w / 2} y={h * 0.125 + 168 * s} fontSize={182 * s} fontWeight={600} opacity={0.94}>
        21:07
      </text>
      {icon(108 * s)}
      {icon(w - 108 * s)}
      <rect
        x={w / 2 - 130 * s}
        y={h - 24 * s}
        width={260 * s}
        height={9 * s}
        rx={4.5 * s}
        opacity={0.9}
      />
    </svg>
  );
}
