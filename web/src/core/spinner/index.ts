/**
 * core/spinner：載入圖示（loading spinner）的動畫庫。90 多種，分成圓環、漣漪、圓點、長條、方塊、軌跡、小物件、跑團、骨架畫面。
 *
 * - `drawSpinner(ctx, id, phase, options)`：以 (0, 0) 為中心畫一格；phase 是第幾輪（取小數），同一輪的頭尾相同，
 *   所以整數輪的動畫首尾無縫。先 `ctx.translate` 到要放的位置。
 * - `spinnerBox(id, size)`：外框的寬高（size＝標準的高；寬的圖示會比較寬）。
 * - `SPINNERS`、`SPINNER_GROUPS`：名稱、分組、自然速度下一輪的秒數，給選單用。
 *
 * 動作參考 9 個開源的載入動畫庫（MIT；名單與授權在 tools/loading-maker/UPSTREAM_LICENSE），全部重新用畫布寫；跑團主題是本站設計的。
 */
export {
  drawSpinner,
  SPINNER_GROUPS,
  SPINNER_IDS,
  SPINNERS,
  type SpinnerGroupId,
  type SpinnerId,
  type SpinnerOptions,
  spinnerBox,
  spinnerGroup,
} from './catalog';
export type { SpinnerColors, SpinnerDef } from './pen';
