/**
 * 角色卡的紙面（規格 F40）：基本資料、能力值、奇妙・思念・夢・回憶、緣分（雙向一列）、基本特技、
 * 追加特技與弱點、介紹與備忘。預覽、列印、PNG 都用這一份（樣式 sheetCss.ts）。
 * 空的表格留幾列空白，印出來可以手寫。
 */
import {
  type Character,
  connectionName,
  DEPTH_MAX,
  RESOURCE_KEYS,
  type Rules,
  STAT_KEYS,
  settlement,
} from './model';
import { RESOURCE_LABELS, SHEET, STAT_LABELS } from './strings';

/** 空白列的最少列數 */
const MIN_ROWS = { connections: 6, powers: 4, extras: 2 };

function Dots({ depth }: { depth: number }) {
  return (
    <span className="ys-dots" role="img" aria-label={`${SHEET.depth} ${depth}`}>
      {Array.from({ length: DEPTH_MAX }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 固定 5 個點
        <i key={i} className={i < depth ? 'on' : undefined} />
      ))}
    </span>
  );
}

function blanks(n: number, cols: number, prefix: string) {
  return Array.from({ length: Math.max(0, n) }, (_, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: 空白列
    <tr key={`${prefix}${i}`} data-blank="">
      {Array.from({ length: cols }, (_, j) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 空白列
        <td key={j} />
      ))}
    </tr>
  ));
}

export function SheetView({
  character: c,
  characters,
  rules,
}: {
  character: Character;
  characters: readonly Character[];
  rules: Rules;
}) {
  const s = settlement(c, rules);
  return (
    <div className="ys-page" data-testid="sheet-page">
      <header className="ys-band">
        <span className="ys-title">{SHEET.title}</span>
      </header>
      <section className="ys-box ys-info">
        <div className="ys-name">
          <span className="ys-lab">{SHEET.name}</span>
          <span className="ys-v" data-testid="sheet-name">
            {c.name}
          </span>
        </div>
        <div className="ys-irow">
          {(
            [
              [SHEET.trueForm, c.trueForm],
              [SHEET.age, c.age],
              [SHEET.gender, c.gender],
              [SHEET.player, c.player],
            ] as const
          ).map(([label, v]) => (
            <div className="ys-ifield" key={label}>
              <span className="ys-lab">{label}</span>
              <span className="ys-v">{v}</span>
            </div>
          ))}
        </div>
      </section>
      <div className="ys-row2">
        <section className="ys-box">
          <div className="ys-head">{SHEET.stats}</div>
          <div className="ys-cells">
            {STAT_KEYS.map((k) => (
              <div className="ys-cell" key={k}>
                <b>{STAT_LABELS[k]}</b>
                <span className="ys-num" data-testid={`sheet-stat-${k}`}>
                  {c.stats[k]}
                </span>
              </div>
            ))}
          </div>
        </section>
        <section className="ys-box">
          <div className="ys-head">{SHEET.resources}</div>
          <div className="ys-cells">
            {RESOURCE_KEYS.map((k) => (
              <div className="ys-cell" key={k}>
                <b>{RESOURCE_LABELS[k]}</b>
                <span className="ys-num" data-testid={`sheet-res-${k}`}>
                  {c.resources[k]}
                </span>
              </div>
            ))}
          </div>
          <div className="ys-next">
            {SHEET.settleNext(s.wonder + s.bonus, s.feelings + s.bonus)}
          </div>
        </section>
      </div>
      <section className="ys-box">
        <div className="ys-head">{SHEET.connections}</div>
        <table data-testid="sheet-connections">
          <colgroup>
            <col style={{ width: '20%' }} />
            <col style={{ width: '14%' }} />
            <col style={{ width: '13%' }} />
            <col style={{ width: '14%' }} />
            <col style={{ width: '13%' }} />
            <col style={{ width: '26%' }} />
          </colgroup>
          <thead>
            <tr>
              <th>{SHEET.target}</th>
              <th>
                <span className="ys-arrow">{SHEET.mine}</span>
                {SHEET.content}
              </th>
              <th>{SHEET.depth}</th>
              <th>
                <span className="ys-arrow">{SHEET.theirs}</span>
                {SHEET.content}
              </th>
              <th>{SHEET.depth}</th>
              <th>{SHEET.memo}</th>
            </tr>
          </thead>
          <tbody>
            {c.connections.map((conn) => (
              <tr key={conn.id} className={conn.town ? 'ys-town' : undefined}>
                <td>
                  {connectionName(conn, characters)}
                  {conn.mine.depth === DEPTH_MAX && conn.theirs.depth === DEPTH_MAX ? (
                    <span className="ys-tight">★</span>
                  ) : null}
                </td>
                <td>{conn.mine.content}</td>
                <td>
                  <Dots depth={conn.mine.depth} />
                </td>
                <td>{conn.theirs.content}</td>
                <td>
                  <Dots depth={conn.theirs.depth} />
                </td>
                <td>{conn.memo}</td>
              </tr>
            ))}
            {blanks(MIN_ROWS.connections - c.connections.length, 6, 'c')}
          </tbody>
        </table>
      </section>
      <section className="ys-box">
        <div className="ys-head">{SHEET.powers}</div>
        <table data-testid="sheet-powers">
          <colgroup>
            <col style={{ width: '24%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '66%' }} />
          </colgroup>
          <thead>
            <tr>
              <th>{SHEET.powerName}</th>
              <th>{SHEET.cost}</th>
              <th>{SHEET.effect}</th>
            </tr>
          </thead>
          <tbody>
            {c.powers.map((p) => (
              <tr key={p.id}>
                <td className="ys-pname">{p.name}</td>
                <td className="ys-c">{p.cost}</td>
                <td>{p.effect}</td>
              </tr>
            ))}
            {blanks(MIN_ROWS.powers - c.powers.length, 3, 'p')}
          </tbody>
        </table>
      </section>
      <section className="ys-box">
        <div className="ys-head">{SHEET.extras}</div>
        <table data-testid="sheet-extras">
          <colgroup>
            <col style={{ width: '17%' }} />
            <col style={{ width: '8%' }} />
            <col style={{ width: '31%' }} />
            <col style={{ width: '15%' }} />
            <col style={{ width: '29%' }} />
          </colgroup>
          <thead>
            <tr>
              <th>{SHEET.extra}</th>
              <th>{SHEET.cost}</th>
              <th>{SHEET.effect}</th>
              <th>{SHEET.weakness}</th>
              <th>{SHEET.effect}</th>
            </tr>
          </thead>
          <tbody>
            {c.extras.map((x) => (
              <tr key={x.id}>
                <td className="ys-pname">{x.name}</td>
                <td className="ys-c">{x.cost}</td>
                <td>{x.effect}</td>
                <td className="ys-pname ys-weak">{x.weakness}</td>
                <td className="ys-weak">{x.weaknessEffect}</td>
              </tr>
            ))}
            {blanks(MIN_ROWS.extras - c.extras.length, 5, 'x')}
          </tbody>
        </table>
      </section>
      <div className="ys-notes">
        <section className="ys-box">
          <div className="ys-head">{SHEET.intro}</div>
          <div className="ys-text">{c.intro}</div>
        </section>
        <section className="ys-box">
          <div className="ys-head">{SHEET.notes}</div>
          <div className="ys-text">{c.memo}</div>
        </section>
      </div>
    </div>
  );
}
