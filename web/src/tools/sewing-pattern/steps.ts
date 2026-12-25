/** 縫製順序：照這件衣服真的有的東西列出來，數字從版型算。純資料。 */
import type { Draft, NoteId } from './draft';
import type { Allow } from './finish';
import { cm, cutText } from './sheet';

export interface Step {
  id: string;
  title: string;
  lines: string[];
  /** 圖上畫哪幾片、標出哪幾條邊（片.邊） */
  show: { piece: string; edges: string[] }[];
}
export function stepsOf(v: Draft, a: Allow): Step[] {
  const { d, toy } = v;
  const out: Step[] = [];
  const has = (id: string) => v.pieces.some((p) => p.id === id);
  const add = (
    id: string,
    title: string,
    lines: (string | false | null | undefined)[],
    show: Step['show'] = [],
  ) =>
    out.push({
      id,
      title,
      lines: lines.filter(Boolean) as string[],
      show: show.filter((s) => has(s.piece)),
    });
  const g = (id: string) => v.gathered.find((q) => q.id === id);
  const pull = (q: { from: number; to: number }) =>
    `${cm(q.from)} 公分縮成 ${cm(q.to)} 公分（布是 ${(q.from / q.to).toFixed(1)} 倍）`;
  const rows = '在縫份裡用最大的針距車兩道線，兩端留線頭，拉底線縮起來，皺褶平均撥開';
  const finish = toy ? '布邊塗防綻液' : '布邊拷克或車鋸齒';
  const stiff = v.pieces.filter((p) => p.stiff).map((p) => p.name);

  add('cut', '剪布、做記號', [
    toy
      ? '選薄的布；娃娃的尺寸小，厚的布縫份會擠在一起。'
      : '布先下水、燙平，剪的時候布紋線對著布邊的方向。',
    `照紙型外面那條線剪：${v.pieces.map((p) => `${p.name}${cutText(p).replace(/（.*/, '')}`).join('、')}。`,
    '把合印、褶子、釦子的位置畫到布的反面。單線是前面，雙線是後面。',
    stiff.length > 0 &&
      `${[...new Set(stiff)].join('、')}的反面燙上布襯（兩片一樣的，貼外面那一片就好）。`,
    `${finish}。`,
  ]);

  const top = d.kind === 'top';
  if (top) {
    const F = 'front';
    const yoke = has('frontYoke');
    const dart = v.seams.some((s) => s.id === 'bustDart');
    const tucks = v.cores.filter((c) => (c.id === 'front' || c.id === 'back') && c.tucks);
    if (dart || tucks.length)
      add(
        'dart',
        '縫褶子',
        [
          '布正面相對，沿著褶子中間對摺，兩條線對齊，從寬的那一頭縫到尖端；尖端不回針，線打結。',
          dart && '身側的胸褶往下燙，直的褶子往中心燙。',
        ],
        [
          { piece: 'front', edges: dart ? ['dartA', 'dartB'] : [] },
          { piece: 'back', edges: [] },
        ],
      );
    const chest = g('chest');
    if (yoke && chest)
      add(
        'yoke',
        '抽皺，接肩襠',
        [
          `前片、後片上緣${rows}：整圈 ${pull(chest)}。`,
          '夾在兩層肩襠的中間縫起來，肩襠往上翻、燙平。',
        ],
        [
          { piece: F, edges: ['cut'] },
          { piece: 'frontYoke', edges: ['cut'] },
          { piece: 'back', edges: ['cut'] },
          { piece: 'backYoke', edges: ['cut'] },
        ],
      );
    else if (chest)
      add(
        'chest',
        '領口抽皺',
        [
          `前片、後片的領口${rows}：整圈 ${pull(chest)}。`,
          '皺褶集中在前後中間，靠近肩膀的地方不要抽。',
        ],
        [
          { piece: F, edges: ['neck'] },
          { piece: 'back', edges: ['neck'] },
        ],
      );
    if (d.open === 'slit')
      add(
        'slit',
        '做前開衩',
        [
          `貼邊和前片正面相對，對齊中心，沿著開衩線兩側各 0.3 公分車一圈，長 ${cm(v.opening.len)} 公分。`,
          '從中間剪開到底，底端剪到線的前面，貼邊翻到裡面燙平。',
        ],
        [
          { piece: F, edges: [] },
          { piece: 'slitFacing', edges: [] },
        ],
      );
    if (v.opening.mode === 'lap')
      add(
        'lap',
        toy ? '做後面的開口' : '做前面的門襟',
        [`貼邊沿著摺線往裡面摺、燙平，左右會疊 ${cm(2 * (toy ? 1.9 : 1.6) * v.s)} 公分。`],
        [{ piece: v.opening.side === 'F' ? 'front' : 'back', edges: ['openEdge'] }],
      );
    const sh = yoke ? ['frontYoke', 'backYoke'] : ['front', 'back'];
    add(
      'shoulder',
      '縫肩線',
      ['前片和後片正面相對，縫肩線；縫份往後倒。'],
      sh.map((p) => ({ piece: p, edges: ['shoulder'] })),
    );

    const neckAt = [...(yoke ? ['backYoke', 'frontYoke'] : []), 'back', 'front'].map((p) => ({
      piece: p,
      edges: ['neck'],
    }));
    const round = v.block ? (v.block.neckFront + v.block.neckBack) * 2 : 0;
    const on = `和領口對齊合印縫上去（領口一圈 ${cm(round)} 公分）`;
    if (d.collar === 'none')
      add(
        'neck',
        '處理領口',
        [
          '前後的貼邊先在肩線接起來。',
          '和領口正面相對縫一圈，縫份剪牙口，翻到裡面燙平，在肩線的縫份上固定。',
        ],
        [
          { piece: 'backFacing', edges: ['neck'] },
          { piece: 'frontFacing', edges: ['neck'] },
          ...neckAt,
        ],
      );
    else if (d.collar === 'shirt')
      add(
        'neck',
        '做領子、接領子',
        [
          '兩片領片正面相對，縫外圍三邊，角的縫份剪掉，翻出來燙平。',
          '領片夾在兩片領台的中間縫起來，翻出來。',
          `領台的外面那一層${on}，裡面那一層蓋住縫份再縫一道。`,
        ],
        [
          { piece: 'collar', edges: ['front', 'top'] },
          { piece: 'collarStand', edges: ['neck', 'top'] },
          ...neckAt,
        ],
      );
    else if (d.collar === 'hood')
      add(
        'neck',
        '做帽子、接帽子',
        [
          '左右兩片正面相對，縫後面到頭頂的弧線，縫份剪牙口。',
          '帽子前緣往裡面摺，車一道。',
          `${on[0] === '和' ? '帽子' : ''}${on}，縫份用斜布條包起來。`,
        ],
        [{ piece: 'hood', edges: ['crown', 'neck'] }, ...neckAt],
      );
    else if (d.collar === 'ruffle') {
      const q = g('collar')!;
      add(
        'neck',
        '做荷葉領、接領子',
        ['外緣和兩端摺細邊車好。', `下緣${rows}：${pull(q)}。`, `${on}，縫份用斜布條包起來。`],
        [{ piece: 'collar', edges: ['neck'] }, ...neckAt],
      );
    } else if (d.collar === 'bow')
      add(
        'neck',
        '接領圍布、做蝴蝶結',
        [
          `領圍布${on}，另一邊往裡面摺，蓋住縫份縫起來。`,
          '蝴蝶結、中間、飄帶都對摺縫成筒，翻出來；中間那一條把蝴蝶結束起來，縫在前面。',
        ],
        [
          { piece: 'collar', edges: ['neck'] },
          { piece: 'bow', edges: [] },
          { piece: 'knot', edges: [] },
          { piece: 'tail', edges: [] },
        ],
      );
    else
      add(
        'neck',
        '做領子、接領子',
        [
          d.collar === 'stand'
            ? '兩片領子正面相對，縫上緣和兩端，剪牙口，翻出來燙平。'
            : '兩片領子正面相對，縫外圍，弧線剪牙口、角剪掉縫份，翻出來燙平。',
          d.collar === 'stand'
            ? `外面那一層${on}，裡面那一層蓋住縫份再縫一道。`
            : `疊在衣服的正面，${on}，縫份用斜布條包起來往裡面倒。`,
        ],
        [{ piece: 'collar', edges: ['neck', 'top'] }, ...neckAt],
      );

    const S = v.sleeve;
    if (S) {
      const body = [...(yoke ? ['frontYoke', 'backYoke'] : []), 'front', 'back'].map((p) => ({
        piece: p,
        edges: ['arm'],
      }));
      const cap = g('cap');
      add(
        'sleeve',
        '接袖子',
        [
          '身側還沒縫，袖子攤平接比較容易。',
          cap
            ? `袖山${rows}：${pull(cap)}。`
            : S.capEase > 0.1 &&
              `袖山比袖襱長 ${cm(S.capEase)} 公分，這是縮份：車一道粗針距，稍微縮一點，不要出現皺褶。`,
          '袖山的中點對肩線，單線合印對前面、雙線對後面，正面相對縫起來，縫份往袖子倒。',
        ],
        [{ piece: 'sleeve', edges: ['capB', 'capF'] }, ...body],
      );
      const q = g('cuff');
      const early = toy && d.cuff !== 'hem' && d.sleeve !== 'bell';
      const cuff = () => {
        const kind = d.sleeve === 'bell' ? 'hem' : d.cuff;
        const gather = q && `袖口${rows}：${pull(q)}。`;
        if (kind === 'band')
          add(
            'cuff',
            '接袖口布',
            [
              S.vent && '袖口剪開衩，用細的布條包邊。',
              gather,
              '袖口布對摺，一邊和袖口正面相對縫起來，另一邊蓋住縫份縫好。',
              S.vent && '重疊的地方開釦眼、縫釦子。',
            ],
            [
              { piece: 'sleeve', edges: ['hem'] },
              { piece: 'cuff', edges: ['low'] },
            ],
          );
        else if (kind === 'elastic')
          add(
            'cuff',
            '袖口穿鬆緊帶',
            [`袖口往裡面摺成一條通道，穿 ${cm(S.elastic + 2 * v.s)} 公分的鬆緊帶，兩端縫起來。`],
            [{ piece: 'sleeve', edges: ['hem'] }],
          );
        else if (kind === 'ruffle')
          add(
            'cuff',
            '接袖口荷葉邊',
            [gather, `荷葉邊下緣摺細邊；上緣${rows}：${pull(g('cuffFrill')!)}，和袖口縫起來。`],
            [
              { piece: 'sleeve', edges: ['hem'] },
              { piece: 'cuff', edges: ['top'] },
            ],
          );
        else
          add(
            'cuff',
            '袖口摺邊',
            [`往裡面摺 ${cm(a.hem)} 公分，車一道。`],
            [{ piece: 'sleeve', edges: ['hem'] }],
          );
      };
      if (early) cuff();
      add(
        'side',
        '縫袖下和身側',
        ['正面相對，從袖口一路縫到衣服下面，腋下的十字要對齊。'],
        [
          { piece: 'sleeve', edges: ['sideB', 'sideF'] },
          { piece: 'front', edges: ['side', 'side0', 'side1'] },
          { piece: 'back', edges: ['side'] },
        ],
      );
      if (!early) cuff();
    } else
      add(
        'side',
        '縫身側、處理袖襱',
        ['前後片正面相對縫身側。', '袖襱用斜布條包起來，往裡面摺好車一圈。'],
        [
          { piece: 'front', edges: ['side', 'side0', 'side1', 'arm'] },
          { piece: 'back', edges: ['side', 'arm'] },
        ],
      );
  }

  /* ---------- 裙子 ---------- */
  if (v.skirt) {
    const s = v.skirt;
    const sides = v.cores
      .filter((c) => c.id.startsWith('skirt'))
      .map((c) => ({ piece: c.id, edges: ['side'] }));
    const seams = v.pieces.filter(
      (p) =>
        p.id.startsWith('skirt') && p.edges.some((e) => e.name === 'centre' && e.kind === 'seam'),
    );
    const darts = v.cores.some((c) => c.id.startsWith('skirt') && c.tucks);
    add(
      'skirt',
      '縫裙子',
      [
        darts && '先縫腰上的褶子，往中心燙。',
        seams.length > 0 &&
          `${[...new Set(seams.map((p) => p.name))].join('、')}的中心先縫起來${v.opening.mode === 'zip' ? '，有開口的那一邊縫到止點就停' : ''}。`,
        '前後裙片正面相對，縫兩邊的身側。',
      ],
      sides,
    );
    for (const [i, t] of (s.tiers ?? []).entries())
      if (i)
        add(
          `tier${i + 1}`,
          `接第 ${i + 1} 層`,
          [`第 ${i + 1} 層的上緣${rows}：${pull(t)}，和上一層縫起來，縫份往上倒。`],
          [
            { piece: `skirtF${i > 1 ? i : ''}`, edges: ['hem'] },
            { piece: `skirtF${i + 1}`, edges: ['waist'] },
          ],
        );
    const q = g('skirt');
    if (s.pleat)
      add(
        'pleat',
        '燙褶子',
        [
          `一褶用 ${cm(s.pleat.take)} 公分的布，看得到的寬 ${cm(s.pleat.take / 3)} 公分：紅線是外面的摺邊，虛線是裡面的摺邊，都燙出來，疊成三層。左右兩半的方向相反，正中間會是一片比較寬的褶面。`,
          `腰的地方多疊一點，整圈疊到 ${cm((s.waistF + s.waistB) * 2)} 公分，粗針距固定。`,
        ],
        [{ piece: 'skirtF', edges: ['waist'] }],
      );
    else if (q)
      add(
        'gather',
        '抽裙子的皺',
        [`腰${rows}：${pull(q)}。`],
        [
          { piece: 'skirtF', edges: ['waist'] },
          { piece: 'skirtB', edges: ['waist'] },
        ],
      );
    if (top)
      add(
        'waist',
        '上衣和裙子接起來',
        ['正面相對，身側、前後中心對齊，縫一圈，縫份往上倒。'],
        [
          { piece: 'front', edges: ['hem'] },
          { piece: 'skirtF', edges: ['waist'] },
          { piece: 'back', edges: ['hem'] },
          { piece: 'skirtB', edges: ['waist'] },
        ],
      );
  }
  if (v.pants) {
    add(
      'legs',
      '縫褲管',
      [
        v.cores.some((c) => c.id.startsWith('pants') && c.tucks) && '先縫腰上的褶子，往中心燙。',
        '前後褲片正面相對，縫外側和內側，變成兩條褲管。',
      ],
      [
        { piece: 'pantsF', edges: ['out', 'in'] },
        { piece: 'pantsB', edges: ['out', 'in'] },
      ],
    );
    add(
      'rise',
      '縫褲襠',
      [
        '一條褲管翻到正面，套進另一條裡面，從前面的腰縫到後面的腰，褲襠再縫一次加強。',
        has('band') &&
          `後中心上面留 ${cm(v.needs.find((n) => n.id === 'zip')?.len ?? 0)} 公分裝拉鍊。`,
      ],
      [
        { piece: 'pantsF', edges: ['rise'] },
        { piece: 'pantsB', edges: ['rise'] },
      ],
    );
  }
  if (!top && (v.skirt || v.pants)) {
    const id = v.skirt ? 'skirt' : 'pants';
    const elastic = v.needs.find((n) => n.id === 'elastic');
    if (elastic)
      add(
        'elastic',
        '腰穿鬆緊帶',
        [
          `腰往裡面摺成一條通道，留一個開口，穿 ${cm(elastic.len!)} 公分的鬆緊帶，兩端重疊縫起來，再把開口縫好。`,
        ],
        [
          { piece: `${id}F`, edges: ['waist'] },
          { piece: `${id}B`, edges: ['waist'] },
        ],
      );
    else
      add(
        'band',
        '裝拉鍊、接腰頭',
        [
          '後中心的開口裝拉鍊。',
          '腰頭一邊和腰正面相對縫起來，對摺，兩端縫好翻出來，另一邊蓋住縫份縫好。',
          '重疊的那一端縫上鉤子。',
        ],
        [
          { piece: 'band', edges: ['low'] },
          { piece: `${id}F`, edges: ['waist'] },
          { piece: `${id}B`, edges: ['waist'] },
        ],
      );
  }

  /* ---------- 披風 ---------- */
  if (v.cape) {
    if (
      v.pieces.some(
        (p) => p.part === 'cape' && p.edges.some((e) => e.name === 'centre' && e.kind === 'seam'),
      ) ||
      v.cape.gores > 1
    )
      add(
        'gores',
        '把披風片接起來',
        ['後中心和旁邊的片正面相對縫起來，縫份往兩邊燙開。'],
        v.pieces
          .filter((p) => p.part === 'cape')
          .map((p) => ({ piece: p.id, edges: ['side', 'start', 'centre'] })),
      );
    const cape = v.pieces
      .filter((p) => p.part === 'cape')
      .map((p) => ({ piece: p.id, edges: ['neck'] }));
    if (d.capeNeck === 'hood')
      add(
        'neck',
        '做帽子、接帽子',
        [
          '左右兩片縫後面到頭頂的弧線，剪牙口；前緣摺好車一道。',
          '和披風的領口縫起來，縫份用斜布條包起來。',
          '前面縫上綁帶。',
        ],
        [{ piece: 'hood', edges: ['crown', 'neck'] }, ...cape],
      );
    else if (d.capeNeck === 'stand')
      add(
        'neck',
        '做立領、接立領',
        [
          '兩片領子正面相對，縫上緣和兩端，翻出來燙平。',
          '外面那一層和領口縫起來，裡面那一層蓋住縫份縫好。',
          '前面縫上綁帶。',
        ],
        [{ piece: 'collar', edges: ['neck', 'top'] }, ...cape],
      );
    else add('neck', '處理領口', ['領口用斜布條包起來，兩端留長一點當綁帶。'], cape);
  }

  if (top && v.opening.mode === 'zip')
    add(
      'zip',
      '裝拉鍊',
      [
        `${v.opening.side === 'F' ? '前' : '後'}中心裝 ${cm(v.needs.find((n) => n.id === 'zip')?.len ?? 0)} 公分的拉鍊${d.open === 'zip' && !v.skirt ? '（要整件打開的話買開尾的）' : ''}。`,
      ],
      [{ piece: v.opening.side === 'F' ? 'front' : 'back', edges: ['centre'] }],
    );
  const hems = v.pieces.filter(
    (p) =>
      ['body', 'skirt', 'pants', 'cape'].includes(p.part) &&
      p.edges.some((e) => e.name === 'hem' && e.kind === 'hem'),
  );
  const leg = g('leg');
  add(
    'hem',
    '收下襬',
    [
      leg
        ? `褲腳往裡面摺成通道，穿鬆緊帶：${pull(leg)}。`
        : `往裡面摺，車一道${v.d.skirt === 'flare' || v.cape ? '。圓弧的下襬先掛一天，等布垂下來再修齊' : ''}。`,
    ],
    hems.map((p) => ({ piece: p.id, edges: ['hem'] })),
  );
  const n = v.needs.filter((q) => q.id === 'button').reduce((s, q) => s + (q.n ?? 0), 0);
  if (n && v.opening.mode === 'lap' && !toy)
    add(
      'button',
      '開釦眼、縫釦子',
      ['釦眼開在上面那一片的中心線上，釦子縫在下面那一片。'],
      [{ piece: 'front', edges: [] }],
    );
  if (top && v.opening.mode === 'lap' && toy)
    add(
      'velcro',
      '縫魔鬼氈',
      [
        `重疊的地方縫上薄的魔鬼氈，長 ${cm(v.opening.len * 0.9)} 公分；鉤的那一面朝外，不要碰到娃娃的頭髮。`,
      ],
      [{ piece: v.opening.side === 'F' ? 'front' : 'back', edges: [] }],
    );
  return out;
}
/** 縫起來以前先看一眼的提醒 */
export const noteText = (id: NoteId, a: number, b: number): string =>
  ({
    head: `領口一圈 ${cm(a)} 公分，頭圍 ${cm(b)} 公分，套不進去。`,
    waistPull: `腰一圈 ${cm(a)} 公分，要過得了 ${cm(b)} 公分的肩膀和胸部，套不進去。`,
    armTight: `袖子最寬的地方 ${cm(a)} 公分，上臂 ${cm(b)} 公分，會很緊。`,
  })[id];
