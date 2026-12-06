/**
 * 指派問題（方陣）的最小成本完美配對：匈牙利法（Kuhn–Munkres，帶勢能的最短增廣路，O(n³)）。
 *
 * 每一列依序加進來：從新的列出發，以「成本扣掉兩邊的勢能」當距離找到第一個還沒配對的行，
 * 沿著路徑把配對翻過來，同時調整勢能讓已經配好的邊距離維持 0。成本用整數時勢能也一直是整數（結果精確）。
 * 純計算、不依賴 DOM；單元測試和暴力法（所有排列）比對。
 */

export interface AssignmentSolution {
  /** 第 i 列配到第幾行 */
  rowToCol: number[];
  /** 總成本 */
  total: number;
}

export function solveAssignment(cost: readonly (readonly number[])[]): AssignmentSolution {
  const n = cost.length;
  if (n === 0) return { rowToCol: [], total: 0 };
  for (const row of cost) {
    if (row.length !== n) throw new Error('成本矩陣要是方陣');
  }
  /* 1 起算；第 0 行是「新加進來的列」暫放的位置 */
  const rowPot = new Float64Array(n + 1);
  const colPot = new Float64Array(n + 1);
  /** colOwner[j]：配到第 j 行的列（1 起算；0＝還沒有） */
  const colOwner = new Int32Array(n + 1);
  /** 最短路徑上第 j 行的前一行 */
  const prevCol = new Int32Array(n + 1);
  const dist = new Float64Array(n + 1);
  const done = new Uint8Array(n + 1);

  for (let row = 1; row <= n; row++) {
    colOwner[0] = row;
    dist.fill(Number.POSITIVE_INFINITY);
    done.fill(0);
    let col = 0;
    while (colOwner[col] !== 0) {
      done[col] = 1;
      const r = colOwner[col];
      const line = cost[r - 1];
      let best = Number.POSITIVE_INFINITY;
      let next = 0;
      for (let j = 1; j <= n; j++) {
        if (done[j]) continue;
        const reduced = line[j - 1] - rowPot[r] - colPot[j];
        if (reduced < dist[j]) {
          dist[j] = reduced;
          prevCol[j] = col;
        }
        if (dist[j] < best) {
          best = dist[j];
          next = j;
        }
      }
      for (let j = 0; j <= n; j++) {
        if (done[j]) {
          rowPot[colOwner[j]] += best;
          colPot[j] -= best;
        } else {
          dist[j] -= best;
        }
      }
      col = next;
    }
    /* 沿著路徑往回把配對翻過來 */
    while (col !== 0) {
      const back = prevCol[col];
      colOwner[col] = colOwner[back];
      col = back;
    }
  }

  const rowToCol = new Array<number>(n).fill(-1);
  let total = 0;
  for (let j = 1; j <= n; j++) {
    const r = colOwner[j];
    if (r > 0) {
      rowToCol[r - 1] = j - 1;
      total += cost[r - 1][j - 1];
    }
  }
  return { rowToCol, total };
}
