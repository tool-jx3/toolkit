/**
 * 怎麼做、要準備什麼（規格 3.10）：680 個動作照動作的樣子分成幾十種，一種寫一份步驟，手上拿什麼再填進去。
 * 步驟是本站自己寫的一般做法。純計算。
 */
import { type Clip, TOOLS } from './catalog';

const has = (c: Clip, tool: string) => c.tools.some((i) => TOOLS[i] === tool);
/** 編號與中文名稱放在一起找 */
const keyOf = (c: Clip) => `${c.id} ${c.name}`;

/* ---------- 手上的東西 ---------- */

/** 深蹲、弓步的重量放在哪裡；空的＝徒手 */
function load(c: Clip): string {
  const k = keyOf(c);
  if (/suspension-lunge/.test(k)) return '';
  if (has(c, '懸吊帶')) return '兩手握住懸吊帶，身體稍微往後靠';
  if (/overhead-squat/.test(k)) return '重量舉過頭，手肘打直';
  if (/zercher/.test(k)) return '槓鈴夾在兩邊的手肘彎裡，靠著肚子';
  if (/belt-squat/.test(k)) return '重量用腰帶掛在兩腿中間';
  if (/barbell-hack/.test(k)) return '槓鈴拿在身體後面，手臂伸直';
  if (/dumbbell-sumo/.test(k)) return '兩手拿著啞鈴的一頭，垂在兩腿中間';
  if (/goblet|plate-/.test(k)) return '重量直立抱在胸口前面，手肘靠近身體';
  if (/front-squat|front-rack|thruster/.test(k))
    return has(c, '啞鈴') || has(c, '壺鈴')
      ? '重量架在兩邊肩膀上，手肘朝前'
      : '槓放在肩膀前側，手肘抬高朝前';
  if (has(c, '機器') || has(c, '槓鈴')) return '槓放在上背的肌肉上，不要壓到脖子';
  if (/assisted/.test(k)) return '一手扶著穩的東西';
  if (has(c, '啞鈴') || has(c, '壺鈴')) return '重量拿在身體兩側，手臂自然垂下';
  if (has(c, '彈力帶')) return '彈力帶踩在腳下，另一頭拉到肩膀';
  return '';
}
const GRIPS: readonly (readonly [string, string])[] = [
  ['啞鈴', '啞鈴'],
  ['壺鈴', '壺鈴'],
  ['槓鈴', '槓'],
  ['懸吊帶', '握把'],
  ['彈力帶', '彈力帶'],
  ['滑輪', '握把'],
  ['機器', '握把'],
];
const grip = (c: Clip) => GRIPS.find(([t]) => has(c, t))?.[1] ?? '重量';

/* ---------- 步驟 ---------- */

/** 一種動作：[…] 裡的只有拿著重量才寫；{拿} 是重量放在哪裡，{物} 是手上的東西 */
interface Way {
  id: string;
  when: RegExp;
  steps: readonly string[];
}
const way = (id: string, when: RegExp, ...steps: string[]): Way => ({ id, when, steps });

/** 由上往下找，先對到的先用：特別的寫在前面 */
export const WAYS: readonly Way[] = [
  /* 有氧與運動 */
  way(
    'swim-kick',
    /swim-kick/,
    '兩手扶著浮板往前伸直，臉可以放進水裡。',
    '從髖部帶動，兩腿交替上下打水，膝蓋只微微彎。',
    '腳踝放鬆，腳尖往後；水花小、頻率穩定就好。',
    '轉頭或抬頭換氣，不要憋氣。',
  ),
  way(
    'swim',
    /swim/,
    '身體浮平，從頭頂到腳跟拉成一直線。',
    '手入水之後先伸長，再往後推水推到大腿旁邊。',
    '手划水的時候腿照節奏踢，不要停。',
    '固定幾下換一次氣，在水裡慢慢吐氣。',
  ),
  way(
    'ride',
    /cycling|steady-state-ride|assault-bike|spin-bike/,
    '調座墊：踩到最低點時膝蓋還有一點彎。',
    '背拉長、肩膀放鬆，手輕輕扶著把手。',
    '用整隻腳掌踩圓圈，不要只往下踩。',
    '先輕鬆踩幾分鐘，再慢慢加阻力或速度。',
  ),
  way(
    'erg',
    /rowing-machine|rowing-intervals|rowing-sprint/,
    '綁好腳，手握把手，膝蓋彎、背挺直，身體稍微往前。',
    '先用腿推，腿快伸直了身體再往後，最後才把把手拉到肋骨下面。',
    '照相反的順序回去：手先伸直，身體往前，膝蓋再彎。',
    '出力快、回去慢，拉的時候吐氣。',
  ),
  way(
    'ski',
    /ski-erg/,
    '站在機器前，兩手握把手舉到頭的高度，膝蓋微彎。',
    '肚子收緊，用背和肚子把把手往下拉到大腿旁邊，髖部跟著往後坐。',
    '站直、手再舉高，回到開始的樣子。',
    '往下拉的時候吐氣，節奏固定。',
  ),
  way(
    'climb-machine',
    /elliptical|arc-trainer|stair-climber|versaclimber/,
    '站穩，手輕輕扶著就好，不要把重量壓在手上。',
    '整隻腳掌踩，用腿和屁股出力。',
    '身體站直往前看，步伐均勻。',
    '用還能講短句的強度，慢慢加時間。',
  ),
  way(
    'ropes',
    /battle-ropes/,
    '兩手各拿一條繩尾，腳和肩膀差不多寬，微微蹲低。',
    '肚子收緊，兩手快速上下甩，讓波浪傳到繩子另一頭。',
    '身體不要跟著晃，肩膀放鬆。',
    '呼吸不要停，累了先放慢再停。',
  ),
  way(
    'sled-pull',
    /sled-pull(?!-push)|(?<!push-)pull.*拉雪橇/,
    '拉緊繩子，微微蹲低，背挺直。',
    '一步一步往後退，用大腿前側把雪橇拉過來。',
    '步伐小而穩，不要用背去扯。',
  ),
  way(
    'sled',
    /sled/,
    '手扶在雪橇上，身體往前傾，背挺直。',
    '一腳一腳往後蹬，把雪橇推出去；拉的時候蹲低往後退。',
    '步伐小而穩，肚子一直收緊。',
  ),
  way(
    'boxing',
    /shadow-boxing/,
    '前後腳站開，膝蓋微彎，兩手舉到臉頰旁邊。',
    '從腳和髖部轉動帶出拳頭，打出去之後馬上收回來。',
    '另一手一直護著臉，肩膀放鬆。',
    '邊打邊移動腳步，出拳時短短吐氣。',
  ),
  way(
    'jump-rope',
    /jump-rope/,
    '手肘靠近身體，用手腕轉繩子。',
    '腳尖輕輕跳，離地一點點就好。',
    '膝蓋微彎落地，聲音越小越好。',
  ),
  way(
    'high-knees',
    /high-knees|knee-hugs/,
    '站直，肚子收緊。',
    '抬起一邊膝蓋到腰的高度；走路的那種，用兩手把膝蓋抱向胸口停一下。',
    '放下來換另一邊，站著的那隻腳踮起來或踩穩。',
    '身體不要往後倒。',
  ),
  way(
    'walk',
    /treadmill-walk|hiking/,
    '身體挺直，坡度大的時候從腳踝稍微往前傾，不要彎腰。',
    '腳跟先著地，再用腳掌往後蹬。',
    '手自然擺動，不要一直抓著扶手。',
    '用還能講話的速度走。',
  ),
  way(
    'run',
    /-run\b|run\b|running|hill-climb|bounds|lunge-sprint/,
    '身體站直，從腳踝稍微往前傾，眼睛看前面。',
    '腳落在身體正下方，不要跨太大步。',
    '手肘彎九十度往前後擺，不要越過身體中線。',
    '先慢後快；講得出一句話的速度，就是輕鬆跑的速度。',
  ),
  way(
    'toe-walk',
    /heel-and-toe-walks/,
    '站直，先用腳跟走十步，腳尖離地。',
    '換成用腳尖走十步，腳跟抬到最高。',
    '步伐小一點，慢慢走。',
  ),

  /* 爆發與跳躍 */
  way(
    'jack',
    /jumping-jack/,
    '站直，兩手放在身體兩側。',
    '跳起來，兩腳張開，兩手從旁邊舉過頭。',
    '再跳一下收回來。腳尖先落地，膝蓋微彎。',
    '保持一樣的節奏，不要憋氣。',
  ),
  way(
    'burpee',
    /burpee|squat-thrust|devil-press|man-maker/,
    '站直，蹲下去，兩手放在地上[（握著{物}）]。',
    '兩腳往後跳或踩，變成手撐的棒式，背打直。',
    '有伏地挺身或划船的在這裡做，再把腳收回手的旁邊。',
    '站起來，有跳或推舉的接著做。累了就用踩的，不要用跳的。',
  ),
  way(
    'landing',
    /snap-down|2-to-1-landing/,
    '站高，手舉起來。',
    '很快地蹲下去停住，或跳起來落地停住。',
    '膝蓋和腳尖同一個方向，不要往內夾，停兩秒站穩。',
  ),
  way(
    'hop',
    /(?<!c)hop|single-leg-bound|skater/,
    '膝蓋微彎站好，肚子收緊。',
    '用腳踝和小腿把身體彈起來，碰到地面馬上再起跳。',
    '輕輕落地，膝蓋對準腳尖。',
    '姿勢開始歪就停下來休息。',
  ),
  way(
    'jump',
    /(?<!push-up-depth-)jump/,
    '腳和髖部差不多寬，手往後擺，稍微蹲下去。',
    '腳往地上用力蹬，手往前上方擺，跳起來。',
    '用腳掌輕輕落地，馬上彎膝蓋吸收衝擊。',
    '站直、站穩再做下一下；跳箱的用走的下來。',
  ),
  way(
    'clean',
    /clean|jerk/,
    '重量貼近小腿，背挺直，胸口打開。',
    '腳用力推地，重量過膝蓋之後髖部快速伸直，聳肩把重量往上帶。',
    '手肘很快地轉到前面，在肩膀前面接住，膝蓋微彎。',
    '站直；有推舉的，膝蓋再微彎一下，用腿的力量推過頭。',
    '從很輕的重量學起，最好有人在旁邊看。',
  ),
  way(
    'snatch',
    /snatch(?!-grip-deadlift)|high-pull/,
    '重量貼近身體，背挺直；槓鈴握得比肩膀寬很多。',
    '腳用力推地，重量過膝蓋之後髖部快速伸直。',
    '聳肩、手肘往上帶，讓重量貼著身體往上飛。',
    '有舉過頭的，鑽到重量下面用伸直的手接住，再站直。',
    '從很輕的重量學起，最好有人在旁邊看。',
  ),
  way(
    'get-up',
    /turkish/,
    '躺下，一手把{物}舉直，同一邊的膝蓋彎起來。',
    '另一邊的手肘撐地，再換成手掌，把身體撐起來。',
    '髖部抬高，把伸直的那隻腳收到後面，變成跪姿。',
    '站起來；眼睛一直看著{物}，照相反的順序躺回去。',
  ),
  way(
    'windmill',
    /windmill/,
    '一手把{物}舉過頭，腳站得比肩膀寬，腳尖稍微轉開。',
    '髖部往舉重量的那一邊推，另一手沿著腿往下滑。',
    '眼睛看著{物}，手臂一直垂直。',
    '用側腹和屁股把身體帶回來。',
  ),
  way(
    'swing',
    /swing\b(?!s)/,
    '壺鈴放在前面一步，屁股往後坐，背挺直，兩手握住。',
    '把壺鈴往兩腿中間甩，前臂碰到大腿內側。',
    '屁股快速往前推，讓壺鈴自己飛到胸口的高度，手只是繩子。',
    '等它落下來再把屁股往後坐，不要用手去舉。',
  ),
  way(
    'throw',
    /medicine-ball-throw|wall-ball/,
    '兩手把球抱在胸口，腳和肩膀差不多寬。',
    '牆球先蹲下去再站起來，順著力把球往上丟；胸前丟的直接往前推出去。',
    '接住球的時候膝蓋跟著彎，順勢做下一下。',
  ),

  /* 活動與伸展 */
  way(
    'arm-circles',
    /arm-circles/,
    '站直，兩手往旁邊平舉。',
    '先畫小圈，再慢慢畫大。',
    '往前轉完換往後，肩膀不要聳起來。',
  ),
  way(
    'dislocates',
    /dislocates|pass-throughs/,
    '兩手拿著彈力帶或木棍的兩端，握得很寬，手肘打直。',
    '從前面慢慢舉過頭，再繞到背後。',
    '照原路繞回來。會卡住或會痛就再握寬一點。',
  ),
  way(
    'leg-swing',
    /leg-swings/,
    '一手扶著牆，站直。',
    '一腳伸直往前後擺，越擺越高，不要硬甩。',
    '身體不要跟著前後晃。做完換另一腳。',
  ),
  way(
    'hip-circles',
    /hip-circles|fire-hydrants/,
    '四足跪姿：手在肩膀下面，膝蓋在髖部下面。',
    '膝蓋維持彎著，把一腳往旁邊抬起來；繞圈的再往後畫一個圓。',
    '背不要塌、身體不要倒向另一邊。',
    '慢慢回來，做完換另一邊。',
  ),
  way(
    'cat',
    /cat-camel/,
    '四足跪姿：手在肩膀下面，膝蓋在髖部下面。',
    '吐氣，把背往天花板拱起來，頭放鬆往下。',
    '吸氣，肚子往下沉，胸口往前打開。',
    '兩個姿勢慢慢來回。',
  ),
  way(
    'thoracic',
    /thoracic-rotation|open-book/,
    '四足跪姿一手放在頭後面；側躺的兩手往前伸直疊在一起。',
    '手肘或上面那隻手往上打開，胸口跟著轉向天花板。',
    '眼睛看著手，停一次呼吸再回來。',
    '下半身不要跟著轉。做完換另一邊。',
  ),
  way(
    '90-90',
    /90-90|hip-rotation-range/,
    '坐在地上（或椅子上），兩腳打開，膝蓋彎九十度。',
    '兩邊膝蓋一起往同一側倒，慢慢靠近地面。',
    '再轉到另一側，身體盡量坐直。',
    '覺得緊就用手撐在後面。',
  ),
  way(
    'shoulder-rolls',
    /shoulder-rolls/,
    '坐直，手放在大腿上。',
    '肩膀往上、往後、往下畫圓。',
    '往後的時候把兩邊肩胛骨夾在一起，停一下。',
  ),
  way(
    'ankle-circles',
    /ankle-circles/,
    '坐著，抬起一隻腳。',
    '用腳尖在空中慢慢畫大圈，小腿不要動。',
    '兩個方向都轉，換另一腳。',
  ),
  way(
    'pelvic-tilt',
    /pelvic-tilt/,
    '坐直，兩腳踩穩，手放在骨盆兩邊。',
    '骨盆往前倒，下背拱起來一點。',
    '再往後倒，下背變圓。上半身盡量不動。',
  ),
  way(
    'squat-to-stand',
    /squat-to-stand/,
    '彎腰用手抓住腳尖，膝蓋可以彎。',
    '抓著腳尖蹲下去，胸口打開。',
    '屁股往上抬、腿慢慢伸直，感覺大腿後側拉開。',
    '再蹲回去，慢慢重複。',
  ),
  way(
    'chin-tuck',
    /chin-tuck/,
    '坐直，眼睛看前面。',
    '下巴平平地往後收，像做出雙下巴，頭不要低下去。',
    '停五秒放鬆，再做下一次。',
  ),
  way(
    'neck-side',
    /neck-flexion-hold/,
    '坐直，肩膀放鬆往下。',
    '頭慢慢倒向一邊，耳朵靠近肩膀。',
    '手可以輕輕放在頭上，不要用力拉。',
    '停住慢慢呼吸，換另一邊。',
  ),
  way(
    'neck',
    /neck-curl|neck-extension/,
    '在椅子上躺好或趴好，頭在椅子外面。',
    '用脖子的力量，慢慢把頭抬到和身體一直線再多一點。',
    '慢慢放下來。只用頭的重量，不要急著加重。',
  ),
  way(
    'wrist-stretch',
    /wrist-(extensor|flexor)-stretch/,
    '坐著，一手往前伸直。',
    '用另一手把手掌往下壓（拉手背側）或往上扳（拉手掌側）。',
    '感覺前臂拉開就停住，慢慢呼吸，換另一手。',
  ),
  way(
    'chest-stretch',
    /shoulder-opening|suspension-chest-stretch/,
    '手撐在牆上，或兩手握著懸吊帶往旁邊打開。',
    '身體慢慢往前，讓胸口和肩膀前面拉開。',
    '肩膀往下放，不要聳起來。',
    '停住慢慢呼吸；會麻、會刺痛就退回來一點。',
  ),
  way(
    'adductor',
    /adductor-groin|frog-rock/,
    '腳往兩邊打開，背拉長。',
    '身體慢慢往前，或屁股往腳跟的方向坐，感覺大腿內側拉開。',
    '停住或慢慢前後搖，不要彈。',
  ),
  way(
    'lunge-stretch',
    /spiderman|worlds-greatest/,
    '一腳往前跨一大步，兩手放在前腳內側的地上。',
    '後腳伸直，髖部往下沉。',
    '有轉身的，把靠前腳那邊的手往天花板打開，眼睛跟著看。',
    '停一兩次呼吸，換另一邊。',
  ),
  way(
    'hip-flexor',
    /hip-flexor|thomas-test/,
    '半跪，或在椅子邊緣躺下，讓一腳垂在外面。',
    '把屁股夾緊、骨盆往後收，身體再往前一點點。',
    '後面那隻腿的大腿前面會拉開；下背不要拱。',
    '停住或慢慢前後搖，換另一邊。',
  ),
  way(
    'ankle-mobility',
    /ankle-dorsiflexion/,
    '前腳離牆一個拳頭，整隻腳掌踩平。',
    '膝蓋往前推，去碰牆，腳跟不要離地。',
    '碰得到就再退遠一點，兩腳都做。',
  ),
  way(
    'abs-stretch',
    /abdominals-stretch|prone-press-up/,
    '趴下來，手撐在肩膀旁邊的地上。',
    '慢慢把上半身撐起來，髖部留在地上，肚子拉長。',
    '手不用完全伸直，下背覺得擠就低一點。',
    '停住慢慢呼吸，再放下來。',
  ),
  way(
    'side-stretch',
    /mermaid/,
    '側坐，兩腿收在同一邊。',
    '一手撐地，另一手舉過頭，往撐地的那一邊彎。',
    '從腰到手指拉成一條弧線，停住呼吸。',
    '慢慢回來，換另一邊。',
  ),
  way(
    'upper-back',
    /thoracic-extension/,
    '坐在椅子上，或把滾筒放在上背後面躺下。',
    '手扶著頭，胸口往天花板打開，上背往後彎。',
    '只彎上背，下背和脖子不要用力往後折。',
  ),
  way(
    'hamstring-stretch',
    /hamstring-sweeps|suspension-hamstring-stretch/,
    '一腳往前，腳跟著地、腳尖勾起來。',
    '背打直，屁股往後坐，讓大腿後側拉開。',
    '掃地的那種，兩手順勢從地面往前掃上來。',
    '慢慢做，換另一腳。',
  ),
  way(
    'range',
    /range-of-motion|flexion-test/,
    '躺好，全身放鬆。',
    '慢慢把手舉過頭，或把膝蓋彎到底再伸直。',
    '走到自己最大的範圍停一下，不要借力，也不要憋氣。',
  ),
  way(
    'balance',
    /single-leg-balance/,
    '站直，一腳離地。',
    '膝蓋微彎，腳掌踩穩，眼睛看固定的一點。',
    '有伸手的，慢慢往前伸再回來。',
    '站穩之後換另一腳。',
  ),

  /* 核心 */
  way(
    'side-plank',
    /side-plank|copenhagen/,
    '側躺，手肘在肩膀正下方，兩腳疊在一起或前後放；哥本哈根的把上面的腳放在椅子上。',
    '把髖部抬起來，從頭到腳一直線。',
    '髖部不要往下掉，也不要往前轉。',
    '停住、正常呼吸，換另一邊。',
  ),
  way(
    'slide-plank',
    /body-saw|kneeling-rollout/,
    '手肘或手撐好，肚子和屁股夾緊。',
    '身體慢慢往前或往後移，背一直是平的。',
    '只走到下背不會塌的距離，再收回來。',
  ),
  way(
    'plank',
    /plank(?!.*row)/,
    '手肘（或手掌）放在肩膀正下方，腳尖踩地。',
    '把身體撐起來，肚子和屁股夾緊，從頭到腳一直線。',
    '髖部不要掉下去，也不要翹起來。',
    '正常呼吸，撐到姿勢快跑掉就停。',
  ),
  way(
    'knee-tuck',
    /mountain-climber|knee-tuck|suspension-pike/,
    '手撐在肩膀正下方，身體一直線；用懸吊帶的把腳背掛在帶子裡。',
    '用肚子的力量把膝蓋往胸口收；屈體的腿伸直，把屁股往上抬。',
    '慢慢或快速交替，屁股不要忽高忽低。',
  ),
  way(
    'sprint-start',
    /sprinter/,
    '背對固定點，握住懸吊帶，手臂伸直，身體往前傾成一直線。',
    '一腳往前抬膝到腰的高度，像要起跑。',
    '踩回後面換另一腳；身體維持前傾，屁股不要翹起來。',
  ),
  way(
    'bird-dog',
    /bird-dog|bear-crawl/,
    '四足跪姿：手在肩膀下面，膝蓋在髖部下面。',
    '肚子收緊，對角的手和腳一起伸出去（熊爬的一起往前走）。',
    '背像桌子一樣平，不要左右晃。',
    '慢慢收回來，換另一邊。',
  ),
  way(
    'dead-bug',
    /dead-bug/,
    '躺下，兩手往上伸直[（拿著{物}）]，膝蓋抬到髖部正上方。',
    '下背貼住地面，對角的手和腳慢慢往外伸。',
    '伸到下背快離地就停，再收回來換另一邊。',
    '往外伸的時候吐氣。',
  ),
  way(
    'hollow',
    /hollow|dragon-flag/,
    '躺下，下背貼住地面或椅面。',
    '肩膀和腿一起離地，手往頭的方向伸；龍旗的手抓住椅子，身體整條抬起來。',
    '腿越低越難，下背離開地面就把腿抬高一點。',
  ),
  way(
    'twist',
    /russian-twist|torso-rotation/,
    '坐著，身體稍微往後靠，背打直[，手拿{物}]。',
    '從肋骨轉向一邊，停一下，再轉到另一邊。',
    '是胸口在轉，不是只有手在動。',
  ),
  way(
    'chop',
    /chop/,
    '側對著固定點站好，兩手握住握把，手伸直。',
    '肚子收緊，斜斜地把握把拉過身體前面。',
    '髖部和胸口一起轉，後腳跟可以離地。',
    '慢慢回來。做完換另一邊。',
  ),
  way(
    'anti-twist',
    /pallof|resisted-rotation/,
    '側對著固定點站好，兩手把握把抱在胸口。',
    '往正前方推出去，手伸直。',
    '握把會想把你拉歪，肚子用力，不要讓身體轉。',
    '停一下再收回來。做完換另一邊。',
  ),
  way(
    'side-bend',
    /side-bend/,
    '站直或在羅馬椅上側躺好[，一手拿{物}]。',
    '身體往旁邊彎下去，不要往前倒。',
    '用另一邊的側腹把身體拉回來，再換邊。',
  ),
  way(
    'leg-raise',
    /leg-raise|knee-raise|toes-to-bar|l-sit-hold/,
    '掛在單槓上、撐在雙槓上，或躺在地上，肩膀往下壓。',
    '用肚子把膝蓋或腿往上帶，骨盆跟著往上捲。',
    '慢慢放下來，不要甩。',
    '腿伸直太難就彎著膝蓋做。',
  ),
  way(
    'reverse-crunch',
    /reverse-crunch|v-up/,
    '躺下，下背貼住地面。',
    '膝蓋往胸口收，讓屁股稍微離地；V 字的手和腿同時往中間靠。',
    '慢慢放回去，腿不要重重落地。',
  ),
  way(
    'cable-crunch',
    /cable-crunch|machine-crunch/,
    '把握把固定在頭的兩邊，髖部不要動。',
    '肚子往內捲，把手肘帶向大腿。',
    '停一下，慢慢回來。是肚子在彎，不是用手拉。',
  ),
  way(
    'sit-up',
    /sit-up|situp/,
    '躺下，膝蓋彎，腳踩穩[，{物}抱在胸口]。',
    '肚子用力，把上半身整個帶起來，坐直。',
    '一節一節慢慢躺回去。',
  ),
  way(
    'crunch',
    /crunch/,
    '躺下，膝蓋彎，手輕輕放在耳朵旁邊[，拿{物}的放在頭後面]。',
    '肚子用力，讓肩膀離開地面；單車式的把手肘帶向對側的膝蓋。',
    '停一下，慢慢躺回去。',
    '手不要拉脖子，下巴和胸口留一個拳頭的距離。',
  ),

  /* 懸吊、撐體、提著走 */
  way(
    'carry',
    /carry/,
    '蹲下去用腿把{物}提起來，站直。',
    '肩膀往後往下，肚子收緊，小步往前走。',
    '身體不要倒向一邊，走完再蹲下去放好。',
  ),
  way(
    'hang',
    /dead-hang|towel-hang/,
    '握住單槓（或毛巾），比肩膀稍寬。',
    '腳離地，手臂伸直，肩膀不要縮到耳朵旁邊。',
    '正常呼吸，握不住之前就下來，不要用掉的。',
  ),
  way(
    'scapular',
    /scapular-pull-up/,
    '掛在單槓上，手臂伸直。',
    '手肘不要彎，只用背把肩膀往下壓，身體會上升一點點。',
    '停一下，再慢慢放回去。',
  ),
  way(
    'muscle-up',
    /muscle-up/,
    '掛在單槓上，胸口稍微打開。',
    '用力把胸口拉到槓的高度，手肘很快地翻到槓上面。',
    '把身體撐到手伸直，再慢慢下來。',
    '引體向上和雙槓撐體都做得穩，再開始練這個。',
  ),
  way(
    'support',
    /support-hold/,
    '兩手撐在雙槓上，手肘打直，把身體撐起來。',
    '肩膀往下壓，胸口打開。',
    '停住正常呼吸，累了就踩下來。',
  ),
  way(
    'dips',
    /dips/,
    '兩手撐好，手肘打直，肩膀往下壓。',
    '手肘往後彎，身體往下，到上手臂差不多和地面平行。',
    '把身體推回去。',
    '肩膀前面會痛就不要下那麼低；椅上撐體的膝蓋彎著比較輕鬆。',
  ),
  way(
    'pull-up',
    /pull-up|chin-up/,
    '握住單槓，手臂伸直，肚子收緊。',
    '先把肩膀往下壓，再用手肘往下帶，把胸口拉向槓。',
    '下巴過槓停一下，慢慢放到手伸直。',
    '拉不上去就用彈力帶、輔助機，或先練慢慢放下來。',
  ),

  /* 推 */
  way(
    'plus',
    /push-up-plus/,
    '手撐棒式，手在肩膀正下方，身體一直線。',
    '做一下伏地挺身，手伸直之後再把上背往天花板推一點。',
    '手肘不要彎，讓肩胛骨夾回來，再做下一下。',
  ),
  way(
    'pike',
    /pike-push|inverted-shoulder/,
    '手撐地，屁股抬高，身體像倒過來的 V。',
    '手肘彎，頭頂往兩手前面的地面靠近。',
    '用肩膀把身體推回去，屁股一直是高的。',
  ),
  way(
    'push-up',
    /push-up/,
    '手比肩膀稍寬撐好，身體從頭到腳一直線，肚子收緊。',
    '手肘往斜後方彎，胸口慢慢靠近地面（或手撐的地方）。',
    '用手掌把身體推回去，手肘不要鎖死。',
    '太難就跪著，或把手放在椅子、桌子上；腳墊高會更難。',
  ),
  way(
    'fly',
    /chest-fly|pec-fly|split-fly|low-fly|high-fly|cable-fly|fly-with-twist/,
    '兩手握{物}往前伸，手肘微彎，肩膀往下。',
    '兩手慢慢往旁邊打開，到胸口有拉開的感覺。',
    '像抱一棵大樹那樣合起來，胸口夾緊。',
    '手肘彎的角度從頭到尾一樣。',
  ),
  way(
    'chest-press',
    /(?<!dumbbell-single-arm-)chest-press|clock-press/,
    '調好位置，把手對著胸口中間，肩胛骨往後夾。',
    '吐氣把{物}往前推，手肘快伸直就停。',
    '慢慢回來，到胸口有拉開的感覺。',
    '肩膀不要往前跑，手腕打直。',
  ),
  way(
    'bench',
    /bench-press|floor-press|jm-press|dumbbell-single-arm-chest-press/,
    '躺好，腳踩穩，肩胛骨往後夾緊，胸口挺起來。',
    '{物}對準胸口上方，手腕打直。',
    '慢慢放到胸口旁邊，手肘和身體大約四十五度；地板臥推放到手肘碰地。',
    '吐氣推回去。槓鈴重的時候旁邊要有人或有安全架。',
  ),
  way(
    'landmine-press',
    /landmine-press/,
    '兩手（或單手）握住槓的一端，放在胸口前面，膝蓋微彎。',
    '往前上方推出去，肚子收緊，下背不要往後仰。',
    '慢慢收回胸口。',
  ),
  way(
    'cuban',
    /cuban-press|anti-gravity/,
    '拿很輕的重量，手肘抬到肩膀的高度。',
    '前臂往上轉，讓手到頭的旁邊，再往上（或往前）推出去。',
    '照原路慢慢回來，肩膀不要聳起來。',
  ),
  way(
    'press-hold',
    /overhead-hold/,
    '把重量推過頭，手肘打直，手在肩膀正上方。',
    '肚子和屁股夾緊，下背不要往後仰。',
    '停住正常呼吸，放下來的時候用腿緩衝。',
  ),
  way(
    'press',
    /overhead-press|military|z-press|shoulder-press|neck-press|bradford|arnold|push-press|neutral-overhead/,
    '{物}放在肩膀的高度，手腕打直，肚子和屁股夾緊。',
    '吐氣往上推過頭；阿諾推舉邊推邊把手掌轉向前，借力推舉先微蹲再用腿帶。',
    '手快伸直就停，重量在肩膀正上方。',
    '慢慢放回肩膀，下背不要往後仰。',
  ),

  /* 肩膀 */
  way(
    'shrug',
    /shrug/,
    '站直或坐直，手拿{物}，手臂伸直。',
    '肩膀直直往耳朵的方向聳，停一下。',
    '慢慢放下來。不要轉圈，手肘不要彎。',
  ),
  way(
    'upright-row',
    /upright-row/,
    '站直，{物}放在大腿前面。',
    '手肘帶頭往上拉，{物}貼著身體，到胸口的高度就好。',
    '慢慢放下來。肩膀不舒服就拉低一點、握寬一點。',
  ),
  way(
    'rear-fly',
    /rear-delt-fly|reverse-fly|reverse-pec|rear-lateral|t-fly|w-fly|y-raise|i-raise|y-t-raises|scarecrow/,
    '身體往前彎、趴好，或面對機器的墊子坐好，背打直，手肘微彎。',
    '手往旁邊（或斜上方）打開，把肩胛骨往中間夾。',
    '停一下，慢慢放回去。',
    '用很輕的重量，不要用甩的，脖子放鬆。',
  ),
  way(
    'face-pull',
    /face-pull/,
    '{物}固定在臉的高度，兩手握好往後退一步。',
    '往臉的方向拉，手肘往外打開，手拉到耳朵旁邊。',
    '肩胛骨夾緊停一下，慢慢放回去。',
  ),
  way(
    'front-raise',
    /front-raise(?!-and-pull)/,
    '站直，{物}放在大腿前面，手肘微彎。',
    '慢慢往前舉到肩膀的高度；接側平舉的再往旁邊打開。',
    '停一下慢慢放下來，身體不要往後仰去借力。',
  ),
  way(
    'lateral-raise',
    /lateral-raise/,
    '手拿{物}放在身體旁邊，手肘微彎。',
    '手肘帶頭往旁邊舉，到肩膀的高度就停。',
    '慢慢放下來，比舉起來的時候慢。',
    '肩膀不要聳起來，舉不起來就換輕一點，不要用甩的。',
  ),
  way(
    'rotation',
    /external-rotation|internal-rotation/,
    '手肘夾在身體旁邊，彎九十度，手握{物}。',
    '手肘不動，前臂慢慢往外（或往內）轉。',
    '停一下慢慢回來，用很輕的阻力。',
  ),
  way(
    'halo',
    /halo/,
    '站直，兩手握著{物}放在臉前面，肚子收緊。',
    '貼著頭慢慢繞一圈，手肘不要往外飛。',
    '身體不要跟著晃，繞完換方向。',
  ),

  /* 手臂 */
  way(
    'wrist',
    /wrist-curl|wrist-extension|wrist-flexor|wrist-extensor|pronation|wrist-roller/,
    '前臂放在大腿或椅子上固定好，手腕在外面，手拿{物}。',
    '只動手腕：往上彎、慢慢放，或左右轉。',
    '範圍做滿，速度慢，用很輕的重量。',
  ),
  way(
    'pinch',
    /plate-pinch/,
    '用手指和大拇指捏住槓片光滑的那一面。',
    '站直，手臂垂在身體旁邊，捏住停著。',
    '快滑掉之前先放下來，腳要離遠一點。',
  ),
  way(
    'kickback-arm',
    /tricep-kickback/,
    '身體往前彎，背打直，手肘抬到和身體一樣高。',
    '手肘固定，前臂往後伸直，停一下。',
    '慢慢彎回來，上手臂不要跟著掉下去。',
  ),
  way(
    'pushdown',
    /pushdown|push-downs|machine-tricep|cross-body-cable/,
    '面對機器站好，手肘夾在身體旁邊。',
    '只動前臂，把{物}往下壓到手伸直。',
    '停一下，慢慢放回胸口的高度。',
    '手肘不要往前跑，身體不要壓上去。',
  ),
  way(
    'overhead-tricep',
    /overhead.*(extension|tricep)|overhead-cable|single-arm-tricep/,
    '{物}舉過頭，上手臂靠近耳朵。',
    '只彎手肘，讓{物}往頭後面放下去。',
    '用手臂後側伸直，手肘不要往外打開。',
    '肚子收緊，下背不要往後仰。',
  ),
  way(
    'skullcrusher',
    /skullcrusher|tate-press|triceps-extension/,
    '躺好（或身體往前靠在懸吊帶上），手伸直，{物}在肩膀上方。',
    '上手臂不動，只彎手肘，慢慢放到額頭上方或頭後面。',
    '用手臂後側推回去，手肘不要往外打開。',
  ),
  way(
    'preacher',
    /preacher|spider|concentration/,
    '上手臂靠在墊子（或大腿內側）上固定好，手拿{物}。',
    '手肘不動，把{物}往肩膀的方向彎。',
    '停一下慢慢放，手快伸直就好，不要一下子放掉。',
  ),
  way(
    'curl-hold',
    /isometric-curl/,
    '一腳踩住毛巾中間，兩手握住兩端，手肘彎九十度。',
    '用力往上拉，毛巾不會動，手臂要一直出力。',
    '停住正常呼吸，肩膀不要聳起來。',
  ),
  way(
    'curl',
    /(biceps|hammer|bar|dumbbell|kettlebell|band|zottman|drag|goblet|grip|arm|bayesian|incline|backpack|alternating|body|seated-dumbbell)[a-z-]*-curls?\b(?<!leg-curl)(?<!wrist-curl)(?<!jefferson-curl)(?<!hamstring-curl)/,
    '站直或坐好，手拿{物}，手肘靠在身體旁邊。',
    '手肘不動，把{物}往肩膀的方向彎；錘式的手掌一直相對。',
    '在上面停一下，慢慢放到手快伸直。',
    '身體不要前後晃去借力。',
  ),

  /* 拉 */
  way(
    'pullover',
    /(?<!cable-rope-)pullover/,
    '躺好或站好，手肘微彎，{物}在胸口（或臉）的前上方。',
    '手臂像畫弧線一樣往頭的方向，到背的兩側有拉開的感覺。',
    '用背把手臂帶回來，手肘的角度不要變。',
    '下背不要跟著拱起來。',
  ),
  way(
    'straight-pulldown',
    /straight-arm|cable-rope-pullover/,
    '面對滑輪站，身體稍微往前，手臂伸直握住握把。',
    '手肘不要彎，用背把握把壓到大腿前面。',
    '停一下，慢慢讓手回到臉的高度。',
  ),
  way(
    'pulldown',
    /pulldown/,
    '坐好固定大腿，兩手握住握把往上伸直，胸口挺起來。',
    '先把肩膀往下壓，再用手肘往下帶，拉到鎖骨的高度。',
    '停一下，慢慢放回手伸直。',
    '身體只稍微往後，不要用甩的。',
  ),
  way(
    'squat-row',
    /squat-row/,
    '兩手握住懸吊帶，手臂伸直，身體稍微往後靠。',
    '屁股往後往下坐，手臂一直伸直。',
    '站起來的同時手肘往後拉，肩胛骨夾緊。',
    '慢慢把手放直，接著蹲下一下。',
  ),
  way(
    'body-row',
    /inverted-row|doorframe-row|suspension-(row|single-arm-row|power-pull)/,
    '握好（桌緣、門框上的毛巾、低的槓或懸吊帶），身體往後靠成一直線。',
    '把胸口拉向手，肩胛骨往中間夾。',
    '停一下，慢慢放到手伸直。',
    '身體越平越難；先確認東西夠穩，撐得住體重。',
  ),
  way(
    'supported-row',
    /chest-supported|seal-row|lying-cambered|incline-row|t-bar-row$|plate-loaded-t-bar/,
    '胸口靠在墊子上，手拿{物}往下伸直。',
    '手肘往後拉，把肩胛骨往中間夾。',
    '停一下慢慢放下來，胸口一直貼著墊子。',
  ),
  way(
    'one-arm-row',
    /(?<!cable-seated-)single-arm-row|row-unilateral|row-single|meadows|landmine-row|renegade|gorilla/,
    '身體往前彎，背打直，一手撐著椅子、大腿或地上的壺鈴。',
    '另一手拿{物}，手肘往後拉到腰的旁邊。',
    '停一下慢慢放下來，肩膀不要跟著轉。',
    '做完換另一邊。',
  ),
  way(
    'seated-row',
    /cable.*row|row.*cable|(?<!smith-)machine-.*row|hammer-strength|bench-mid-row|standing-row|high-row/,
    '坐好或站好，背挺直，兩手往前伸直握住握把。',
    '把握把往肚子（高位的往胸口）拉，手肘往後，肩胛骨夾緊。',
    '停一下，慢慢放回手伸直。',
    '身體不要前後晃去借力。',
  ),
  way(
    'row',
    /row/,
    '屁股往後坐，身體往前彎，背打直，手拿{物}往下垂。',
    '手肘往後拉，把{物}帶到肚子或肋骨下面。',
    '肩胛骨夾緊停一下，慢慢放下來。',
    '背一直是平的，不要用身體去抬。',
  ),

  /* 臀與小腿 */
  way(
    'tibialis',
    /tibialis/,
    '背靠牆，腳跟離牆一步；坐著的把重量放在腳背上。',
    '腳跟不動，把腳尖往上勾到最高。',
    '停一下慢慢放下來，感覺小腿前面在出力。',
  ),
  way(
    'calf',
    /(?<!squat-to-)calf|soleus/,
    '前腳掌踩穩，有台階的讓腳跟懸在外面；可以扶著牆。',
    '腳跟抬到最高，停一下。',
    '慢慢放下來，放到小腿有拉開的感覺。',
    '重量在大拇趾那邊，腳踝不要往外倒。',
  ),
  way(
    'abduction',
    /abduction|clamshell|monster-walk/,
    '站好、側躺或坐好，骨盆擺正。',
    '用屁股外側把腿（或膝蓋）往外打開；怪獸走路的一步一步往旁邊走。',
    '停一下慢慢回來，不要讓彈力帶或重量把腿拉回去。',
    '身體不要倒向另一邊。',
  ),
  way(
    'adduction',
    /adduction|adductor-slide/,
    '坐好或站好，兩腳打開。',
    '用大腿內側把腿往中間夾。',
    '停一下，慢慢打開。',
  ),
  way(
    'kickback',
    /kickback|bent-knee-hip-extension/,
    '扶好或四足跪姿，肚子收緊。',
    '一腳往後（往上）推，用屁股出力。',
    '停一下慢慢回來，下背不要跟著拱。',
    '做完換另一邊。',
  ),
  way(
    'superman',
    /superman/,
    '趴下來，兩手往前伸直，眼睛看地面。',
    '手和腳同時離地一點點，屁股夾緊。',
    '停兩秒慢慢放下來，脖子不要往後仰。',
  ),
  way(
    'back-extension',
    /back-extension|hyperextension/,
    '髖部剛好在墊子邊緣，腳固定好。',
    '背打直，從髖部慢慢往下彎（反向的是腿往下）。',
    '用屁股把身體（或腿）抬回一直線就停，不要再往後仰。',
  ),
  way(
    'bridge',
    /glute-bridge|hip-press|frog-pump/,
    '躺下，膝蓋彎，腳跟靠近屁股[，{物}放在髖部上]。',
    '用腳跟推地，把屁股抬起來，到膝蓋和肩膀一直線。',
    '屁股夾緊停一下，慢慢放下來。',
    '肋骨往下收，不要用下背去頂。',
  ),
  way(
    'thrust',
    /hip-thrust/,
    '上背靠在椅子邊緣，膝蓋彎，腳踩穩[，{物}放在髖部上]。',
    '用腳跟推地，把髖部抬到和肩膀、膝蓋一樣高。',
    '屁股夾緊停一下，下巴收著，慢慢放下來。',
    '在最上面小腿差不多垂直，下背不要往後仰。',
  ),

  /* 腿部器械 */
  way(
    'nordic',
    /nordic/,
    '跪著，腳踝讓人壓住或卡好，身體一直線。',
    '身體慢慢往前倒，用大腿後側撐住。',
    '撐不住就用手接住地面，再推回來。',
  ),
  way(
    'slide-curl',
    /slide-leg-curl|slider-leg-curl|ball-leg-curl|suspension-hamstring-curl/,
    '躺下，腳跟放在毛巾、滑盤、抗力球或懸吊帶上，把屁股抬起來。',
    '腳跟往屁股的方向拉，屁股不要掉下去。',
    '慢慢伸直回去。',
  ),
  way(
    'leg-curl',
    /leg-curl|hamstring-curl/,
    '調好機器或固定好重量，膝蓋對準轉軸。',
    '用大腿後側把腳跟往屁股的方向彎。',
    '停一下，慢慢伸直。',
    '髖部不要離開墊子。',
  ),
  way(
    'leg-extension',
    /leg-extension/,
    '坐好，膝蓋對準機器的轉軸，腳踝勾在墊子後面。',
    '把腿往前伸直，大腿用力停一下。',
    '慢慢放下來，不要讓重量撞在一起。',
  ),
  way(
    'leg-press',
    /leg-press/,
    '背和屁股貼好椅子，腳和肩膀差不多寬踩在板子上。',
    '膝蓋慢慢彎，到屁股快離開椅子之前停。',
    '用整隻腳掌推回去，膝蓋不要鎖死，也不要往內夾。',
  ),
  way(
    'sissy',
    /sissy/,
    '扶著東西站好，腳跟抬起來。',
    '膝蓋往前，身體往後倒，從膝蓋到肩膀一直線。',
    '用大腿前側把自己帶回來。膝蓋會痛就不要做這個。',
  ),
  way(
    'hack',
    /machine-hack|reverse-hack|pendulum/,
    '背（或胸口）靠好墊子，腳踩在板子中間，肩膀頂住。',
    '打開安全鎖，慢慢蹲下去。',
    '用整隻腳掌推回來，膝蓋對準腳尖。',
    '做完記得把安全鎖扣回去。',
  ),

  /* 硬舉 */
  way(
    'jefferson',
    /jefferson/,
    '站在矮箱上，腿伸直[，拿很輕的{物}]。',
    '從頭開始，一節一節往下捲，讓背慢慢變圓。',
    '停一次呼吸，再從下背開始一節一節站起來。',
    '這是伸展，重量要很輕；背受過傷先不要做。',
  ),
  way(
    'pull-through',
    /pull-through/,
    '背對著滑輪或固定點，從兩腿中間握住握把，往前走一步。',
    '屁股往後坐，背打直，手跟著往後。',
    '屁股往前推站直，手只是連著，不出力。',
  ),
  way(
    'hinge-one',
    /single-leg.*(deadlift|hinge)|suspension-assisted-single-leg-hinge/,
    '站在一隻腳上，膝蓋微彎[，手拿{物}]。',
    '屁股往後推，身體往前倒，另一腳往後伸直。',
    '背打直，身體和後腳差不多一直線。',
    '用屁股把自己帶回來。站不穩就扶著牆，做完換另一腳。',
  ),
  way(
    'hinge',
    /romanian|stiff-leg|good-morning|hip-hinge|bodyweight-deadlift/,
    '站直，膝蓋微彎[，手拿{物}貼著大腿]；早安式的槓放在上背。',
    '屁股往後推，身體往前倒，背一直打直。',
    '大腿後側拉緊了就停，不用碰到地面。',
    '屁股往前推站直，不要往後仰。',
  ),
  way(
    'deadlift',
    /deadlift|rack-pull/,
    '{物}靠近小腿，腳和髖部差不多寬（相撲的站得很寬），蹲下去握住。',
    '背打直、胸口打開，手臂先拉緊。',
    '腳往地上推，{物}貼著腿往上，髖部和膝蓋一起伸直。',
    '站直就好，不要往後仰；照原路放回去。',
  ),

  /* 深蹲與弓步 */
  way(
    'wall-sit',
    /wall-sit/,
    '背貼著牆，腳往前走兩步。',
    '往下滑到大腿和地面差不多平行，膝蓋在腳踝正上方。',
    '停住正常呼吸，手不要撐在大腿上。',
  ),
  way(
    'step-down',
    /step-down/,
    '站在台階邊緣，一腳懸空。',
    '站著的那隻腳慢慢彎，讓另一腳的腳跟輕輕碰地。',
    '用站著的腳推回去，膝蓋不要往內夾。做完換邊。',
  ),
  way(
    'step-up',
    /step-up/,
    '面對穩的箱子或台階[，{拿}]。',
    '一腳整個踩上去，用這隻腳把身體帶上去。',
    '站直；有抬膝的把另一邊膝蓋抬到腰的高度。',
    '慢慢踩下來，不要用後腳去蹬。做完換邊。',
  ),
  way(
    'bulgarian',
    /bulgarian|suspension-lunge/,
    '後腳的腳背放在椅子（或懸吊帶）上，前腳往前站一步[，{拿}]。',
    '直直往下蹲，後面的膝蓋靠近地面。',
    '用前腳推回來，重量大部分在前腳。',
    '膝蓋對準腳尖。做完換邊。',
  ),
  way(
    'side-lunge',
    /lateral-lunge|cossack/,
    '腳站得很寬[，{拿}]。',
    '往一邊蹲下去，屁股往後坐，另一腳伸直。',
    '蹲的那隻腳踩平，膝蓋對準腳尖。',
    '推回中間，換另一邊。',
  ),
  way(
    'curtsy',
    /curtsy|crossing-balance/,
    '站直[，{拿}]。',
    '一腳往斜後方跨，像行屈膝禮，兩邊膝蓋都彎。',
    '骨盆朝正前方，前腳的膝蓋不要往內倒。',
    '用前腳推回來，換另一邊。',
  ),
  way(
    'split',
    /split-squat/,
    '一前一後站開[，{拿}]，後腳踮起來。',
    '直直往下蹲，兩邊膝蓋都彎到大約九十度。',
    '用前腳推回來；停留的就停在下面正常呼吸。',
    '身體挺直，做完換邊。',
  ),
  way(
    'lunge',
    /lunge/,
    '站直[，{拿}]。',
    '一腳跨一大步（往前或往後），兩邊膝蓋都彎到大約九十度。',
    '後面的膝蓋靠近地面就停，前腳的腳跟踩穩。',
    '用前腳推回來，或直接接下一步。身體保持挺直。',
  ),
  way(
    'pistol',
    /pistol|single-leg-barbell-squat|single-leg-squat/,
    '站在一隻腳上，另一腳往前伸直。',
    '屁股往後坐，慢慢蹲下去，手往前伸保持平衡。',
    '腳跟踩穩，用整隻腳掌推回來。',
    '太難就坐到椅子上再站起來，或扶著東西。',
  ),
  way(
    'squat-hold',
    /prying/,
    '抱著重量蹲到底，腳跟踩穩。',
    '用手肘把膝蓋輕輕往外撐開，胸口挺起來。',
    '慢慢左右移動重心，正常呼吸。',
  ),
  way(
    'thruster',
    /thruster/,
    '腳和肩膀差不多寬，{拿}。',
    '蹲下去，手肘不要掉下來。',
    '用力站起來，順著這股力把重量推過頭。',
    '收回肩膀，接著蹲下一下。',
  ),
  way(
    'squat',
    /squat/,
    '腳和肩膀差不多寬，腳尖稍微朝外[；{拿}]。',
    '屁股往後往下坐，膝蓋跟著腳尖的方向，背打直。',
    '蹲到大腿和地面差不多平行，或自己站得穩的深度。',
    '用整隻腳掌推地站起來，吐氣。',
  ),
];

const cache = new Map<string, Way | null>();
/** 這個動作是哪一種 */
export function wayOf(c: Clip): Way | null {
  let w = cache.get(c.id);
  if (w === undefined) {
    w = WAYS.find((x) => x.when.test(c.id)) ?? null;
    cache.set(c.id, w);
  }
  return w;
}
/** 一步一步怎麼做 */
export function stepsOf(c: Clip): string[] {
  const hold = load(c);
  const loaded = c.tools.some((i) => !['徒手', '其他'].includes(TOOLS[i]!));
  return (wayOf(c)?.steps ?? []).map((s) =>
    s
      .replace(/\[(.*?)\]/g, (_, inside: string) =>
        (inside.includes('{拿}') ? hold : loaded) ? inside : '',
      )
      .replaceAll('{拿}', hold)
      .replaceAll('{物}', grip(c)),
  );
}
/** 一次只做一邊：次數是每邊的 */
export const oneSide = (c: Clip): boolean =>
  /single|unilateral|split-squat|lunge(?!-sprint)|dead-bug|step-up|step-down|side-plank|side-bend|copenhagen|pistol|kneeling-hip-flexor|open-book|mermaid|quadruped|bird-dog|curtsy|concentration|meadows|windmill|get-up|suitcase|clamshell|fire-hydrants|chop|pallof|knee-to-wall|leg-swings|hip-circles|knee-hugs|spiderman|worlds-greatest|wrist-(ex|fl)|lateral-neck|cossack|kickback(?!s)|hip-abduction|side-hop/.test(
    c.id,
  ) && !/machine-hip-abduction|dumbbell-tricep-kickback/.test(c.id);
/** 停住不動的動作：算秒數，不算次數 */
export const isHold = (c: Clip): boolean =>
  /plank(?!-lateral)|-hold|dead-hang|towel-hang|wall-sit|isometric|carry|plate-pinch|balance$|stretch(?!-sweeps)|chest-opener|thomas/.test(
    c.id,
  ) && !/renegade|prying/.test(c.id);
/** 用時間算的動作：跑、騎、跳繩… */
export const isTimed = (c: Clip): boolean =>
  c.group === 'cardio' || /jumping-jack|jump-rope|mountain-climber|bear-crawl/.test(c.id);

/* ---------- 要準備什麼 ---------- */

const BENCH = '訓練椅或長凳';
const NEEDS: readonly (readonly [RegExp, string])[] = [
  [/pull-up|chin-up|hang(ing)?-(knee|leg)|dead-hang|towel-hang|toes-to-bar|muscle-up$/, '單槓'],
  [/parallel-bar|dip-bar|captains/, '雙槓或撐體架'],
  [/bench-dips/, '穩的椅子'],
  [/(?<!ball-feet-)(incline-push|elevated-push|decline-push)/, '穩的椅子或桌子'],
  [/bulgarian|step-up|step-down|box-|box$|bench-dragon|copenhagen/, '穩的椅子或箱子'],
  [
    /bench-press|jm-press|tate-press|dumbbell-single-arm-chest-press|seated-barbell|chest-fly|(?<!rope-|lat-)pullover|skullcrusher|dumbbell-incline|incline-(curl|row|lateral|dumbbell)|chest-supported|spider-curl|hip-thrust|preacher|seal-row|seated-(dumbbell|overhead)|dumbbell-seated|dumbbell-single-arm-row|concentration/,
    BENCH,
  ],
  [
    /barbell-(bench|close|incline|high|decline|squat|front|box|overhead)|^(front|pause)-squat|rack-pull/,
    '槓鈴架',
  ],
  [/inverted-row$/, '低的單槓，或撐得住體重的桌子'],
  [/doorframe/, '關緊的門'],
  [/towel/, '毛巾'],
  [/deficit|heels?-elevated|front-foot-elevated|spinal-jefferson/, '穩的矮台或槓片'],
  [/landmine|meadows/, '地雷管（或把槓的一端抵在牆角）'],
  [/^decline-(crunch|sit-up)|dumbbell-decline-crunch/, '下斜的訓練椅'],
  [/backpack/, '裝了書或水的背包'],
  [/foam-roller/, '滾筒'],
  [/stability-ball/, '抗力球'],
  [/slider|body-saw/, '滑盤（地板滑的話用毛巾）'],
  [/broomstick/, '木棍或掃把'],
  [/wrist-roller/, '捲手腕器'],
  [/plate-/, '槓片'],
  [/medicine-ball|wall-ball/, '藥球'],
  [/sled/, '雪橇'],
  [/battle-ropes/, '戰繩'],
  [/jump-rope/, '跳繩'],
  [/swim|backstroke|breaststroke|butterfly/, '泳池'],
  [/^weighted|belt-squat/, '負重腰帶'],
  [/^pallof-press$/, '彈力帶或滑輪'],
  [/wall-/, '一面牆'],
  [
    /plank|crunch|sit-?up|dead-bug|bird-dog|bridge|superman|hollow|leg-raise|v-up|cat-camel|prone|quadruped|open-book|fire-hydrants|clamshell|hip-circles|90-90|abdominals|supine|frog|half-kneeling|mermaid|russian|turkish/,
    '瑜珈墊',
  ],
];
const machineOf = ({ id }: Clip): string =>
  (
    [
      [/smith/, '史密斯機'],
      [/treadmill/, '跑步機'],
      [/cycling|steady-state-ride|assault-bike/, '飛輪或健身腳踏車'],
      [/rowing/, '划船機'],
      [/elliptical|arc-trainer/, '橢圓機'],
      [/stair-climber|versaclimber/, '爬樓梯機'],
      [/ski-erg/, '滑雪機'],
    ] as const
  ).find(([when]) => when.test(id))?.[1] ?? '健身房的這台機器';
/** 要準備的東西；什麼都不用時是空的 */
export function needsOf(c: Clip): string[] {
  const tools = c.tools.map((i) => TOOLS[i]!);
  const out = tools
    .filter((t) => t !== '徒手' && t !== '其他')
    /* 機器上的滑輪不用另外寫 */
    .filter((t) => t !== '滑輪' || !tools.includes('機器'))
    .map((t) => (t === '機器' ? machineOf(c) : t));
  /* 在機器上做的，椅子與架子已經算在裡面 */
  const machine = tools.includes('機器');
  const straps = tools.includes('懸吊帶');
  for (const [when, what] of NEEDS) {
    if (!when.test(c.id)) continue;
    if (machine && [BENCH, '單槓', '槓鈴架', '瑜珈墊', '槓片'].includes(what)) continue;
    if (straps && what !== '瑜珈墊') continue;
    if (/hanging|captains|parallel|dip-bar|decline|bench/.test(c.id) && what === '瑜珈墊') continue;
    if (!out.includes(what)) out.push(what);
  }
  return out;
}
