/**
 * 角色的欄位與技能：名稱、讀表格時認得的標題、寫到 Roll20 的哪個屬性。
 * 屬性名稱照 Roll20/roll20-character-sheets（MIT）的兩份角色卡，2026-12-23 讀的版本：
 * 「Call of Cthulhu 7th Edition」（v4.0.0）與「Call of Cthulhu 7th Edition (Chinese Traditional)」。
 */

export type FieldGroup = 'info' | 'stat' | 'derived' | 'story' | 'memo';

export interface FieldDef {
  key: string;
  label: string;
  group: FieldGroup;
  /** 讀表格、備註時認得的其他寫法 */
  heads: readonly string[];
  /** 要多行的格子 */
  rows?: number;
}

const f = (
  group: FieldGroup,
  key: string,
  label: string,
  heads: string,
  rows?: number,
): FieldDef => ({ key, label, group, heads: heads.split('|').filter(Boolean), rows });

/** key 就是 Roll20 的屬性名稱；memo 除外（看角色卡與方法決定放哪裡） */
export const FIELDS = [
  f('info', 'name', '姓名', '名稱|名字|角色|角色名|角色名稱|name|名前|이름|캐릭터 이름'),
  f('info', 'player', '玩家', 'PL|player|プレイヤー|플레이어'),
  f('info', 'occupation', '職業', 'occupation|job|직업'),
  f('info', 'age', '年齡', '年齢|歲數|age|나이'),
  f('info', 'sex', '性別', 'sex|gender|성별'),
  f('info', 'residence', '居住地', '住處|現居地|residence|住所|거주지'),
  f('info', 'birthplace', '出生地', '出身地|故鄉|birthplace|출생지'),
  f('stat', 'str', 'STR 力量', 'STR|力量|근력'),
  f('stat', 'con', 'CON 體質', 'CON|體質|건강'),
  f('stat', 'siz', 'SIZ 體型', 'SIZ|體型|크기'),
  f('stat', 'dex', 'DEX 敏捷', 'DEX|敏捷|민첩성|민첩'),
  f('stat', 'app', 'APP 外貌', 'APP|外貌|외모'),
  f('stat', 'int', 'INT 智力', 'INT|智力|靈感智力|지능'),
  f('stat', 'pow', 'POW 意志', 'POW|意志|정신력|정신'),
  f('stat', 'edu', 'EDU 教育', 'EDU|教育|교육'),
  f('derived', 'hp', 'HP', '生命|生命值|體力|耐久力|체력'),
  f('derived', 'mp', 'MP', '魔力|魔法值|魔法點數|마력'),
  f('derived', 'san', 'SAN', '理智|理智值|正気度|正氣度|이성'),
  f('derived', 'san_start', '起始 SAN', '開場 SAN|初始 SAN|SAN 起始|시작 이성'),
  f('derived', 'luck', '幸運', 'LUCK|LUK|幸運值|운'),
  f('derived', 'mov', '移動力', 'MOV|移動|이동력'),
  f('derived', 'damage_bonus', '傷害加值', 'DB|傷害加成|피해 보너스'),
  f('derived', 'build', '體格', 'BUILD|BLD|ビルド|체구'),
  f('story', 'personal_description', '外貌描述', '個人描述|겉보기', 2),
  f('story', 'ideaology_beliefs', '思想／信念', '思想與信念|信念|사상과 신념', 2),
  f('story', 'significant_people', '重要之人', '重要人物|중요한 사람들', 2),
  f('story', 'meaningful_locations', '意義非凡之地', '重要地點|의미있는 장소', 2),
  f('story', 'treasured_posessions', '寶貴之物', '珍視之物|소중한 물건', 2),
  f('story', 'traits', '特質', '個性|성격', 2),
  f('story', 'injuries_scars', '傷口、疤痕', '傷口和疤痕|부상과 흉터', 2),
  f('story', 'phobias_manias', '恐懼症、躁狂症', '恐懼症和躁狂症|공포·집착증', 2),
  f('story', 'tomes_spells_artifacts', '魔法書、咒文、神器', '典籍、咒文和神器|책·주문·유물', 2),
  f('story', 'encounters_with_strange_entities', '遭遇過的超自然存在', '神祕遭遇|기이한 만남', 2),
  f('story', 'gear_and_posessions', '裝備與隨身物品', '隨身物品|裝備|持有物|소지품1', 2),
  f('story', 'spending_level', '消費水準', '花費水平|소비 수준'),
  f('story', 'cash', '現金', '현금'),
  f('story', 'assets', '資產', '자산'),
  f('memo', 'memo', '備註', '筆記|說明|memo|note|notes|メモ|비고', 3),
] as const satisfies readonly FieldDef[];

export const STATS = ['str', 'con', 'siz', 'dex', 'app', 'int', 'pow', 'edu'] as const;
export type StatKey = (typeof STATS)[number];

/* ---------- 技能 ---------- */

/** 三種欄位：英文卡 1920 年代、英文卡現代、繁中卡 */
export type Layout = 'classic' | 'modern' | 'chinese';

export interface SkillDef {
  key: string;
  label: string;
  names: readonly string[];
  attrs: Partial<Record<Layout, string>>;
}

/** 三種都有的：現代的屬性名稱加 _mdr */
const common = (key: string, names: string): SkillDef => {
  const list = names.split('|');
  return {
    key,
    label: list[0]!,
    names: list,
    attrs: { classic: key, modern: `${key}_mdr`, chinese: key },
  };
};
const some = (key: string, names: string, attrs: SkillDef['attrs']): SkillDef => ({
  ...common(key, names),
  attrs,
});

export const SKILLS: readonly SkillDef[] = [
  common('spot_hidden', '偵查|偵察|目星|Spot Hidden|관찰력'),
  common('listen', '聆聽|聞き耳|Listen|듣기'),
  common('library_use', '圖書館使用|圖書館|図書館|Library Use|자료조사'),
  common('psychology', '心理學|心理学|Psychology|심리학'),
  common('dodge', '閃避|迴避|回避|Dodge|회피'),
  common(
    'fighting_brawl',
    '鬥毆|格鬥(鬥毆)|鬥毆/空手|格鬥|徒手|拳擊|近接戦闘(格闘)|近接戦闘|こぶし|こぶし（パンチ）|Fighting(Brawl)|Brawl|근접전(격투)',
  ),
  common(
    'firearms_handgun',
    '手槍|射擊(手槍)|射撃(拳銃)|拳銃|Firearms(Handgun)|Handgun|사격(권총)',
  ),
  common(
    'firearms_rifle',
    '步槍|霰彈槍|步槍/霰彈槍|射擊(步槍/霰彈槍)|射擊(步槍)|射擊(霰彈槍)|射撃(ライフル/ショットガン)|ライフル|ショットガン|Firearms(Rifle/Shotgun)|Rifle|Shotgun|사격(라/산)',
  ),
  common('throw', '投擲|投擲術|投てき|Throw|투척'),
  common('stealth', '潛行|隱密|隠密|Stealth|은밀행동'),
  common('persuade', '說服|説得|Persuade|설득'),
  common('fast_talk', '話術|快速交談|言いくるめ|Fast Talk|말재주'),
  common('charm', '魅惑|取悅|Charm|매혹'),
  common('intimidate', '恐嚇|威圧|Intimidate|위협'),
  common('first_aid', '急救|応急手当|First Aid|응급처치'),
  common('medicine', '醫學|医学|Medicine|의료'),
  common('psychoanalysis', '精神分析|Psychoanalysis|정신분석'),
  common('occult', '神秘學|神祕學|オカルト|Occult|오컬트'),
  common('cthulhu_mythos', '克蘇魯神話|クトゥルフ神話|Cthulhu Mythos|크툴루 신화'),
  common('credit_rating', '信用評級|信譽|信用|Credit Rating|재력'),
  common('accounting', '會計|経理|Accounting|회계'),
  common('anthropology', '人類學|人類学|Anthropology|인류학'),
  common('appraise', '估價|鑑定|Appraise|감정'),
  common('archaeology', '考古學|考古学|Archaeology|고고학'),
  common('climb', '攀爬|登攀|Climb|오르기'),
  common('disguise', '喬裝|變裝|変装|Disguise|변장'),
  common(
    'drive_auto',
    '汽車駕駛|駕駛(汽車)|駕駛汽車|駕駛|運転(自動車)|運転|Drive Auto|자동차 운전',
  ),
  common('elec_repair', '電氣維修|電器維修|電気修理|Electrical Repair|Elec. Repair|전기수리'),
  common('history', '歷史|歴史|History|역사'),
  common('jump', '跳躍|跳躍力|Jump|도약'),
  common('language_own', '母語|語言(母語)|母国語|Language(Own)|언어(모국어)'),
  common('law', '法律|Law|법률'),
  common('locksmith', '鎖匠|開鎖|鍵開け|Locksmith|열쇠공'),
  common('mech_repair', '機械維修|機械修理|Mechanical Repair|Mech. Repair|기계수리'),
  common('natural_world', '博物學|自然學|自然|博物学|Natural World|자연'),
  common('navigate', '導航|領航|ナビゲート|Navigate|항법'),
  common('op_hv_machine', '操作重型機械|操作重機|重機械操作|Operate Heavy Machinery|중장비 조작'),
  common('ride', '騎術|騎乘|乗馬|Ride|승마'),
  common('sleight_of_hand', '妙手|手上功夫|手さばき|Sleight of Hand|손놀림'),
  common('swim', '游泳|水泳|Swim|수영'),
  common('track', '追蹤|追跡|Track|추적'),
  some('computer_use', '電腦使用|電腦|コンピューター|Computer Use', {
    modern: 'computer_use_mdr',
    chinese: 'compute_use',
  }),
  some('electronics', '電子學|電子工学|Electronics', { modern: 'electronics_mdr' }),
  some('smg', '衝鋒槍|射擊(衝鋒槍)|サブマシンガン|射撃(サブマシンガン)|Submachine Gun|SMG', {
    modern: 'firearms_smg_mdr',
    chinese: 'submachine_gun',
  }),
  some('machine_gun', '機槍|射擊(機槍)|マシンガン|射撃(マシンガン)|Machine Gun', {
    chinese: 'machine_gun',
  }),
  some('acting', '表演|藝術/手藝(表演)|演技|Acting', { chinese: 'acting' }),
  some('pharmacy', '藥學|科學(藥學)|薬学|Pharmacy', { chinese: 'pharmacy' }),
];

/** 繁中卡有名稱可以改的格子：名稱是這些字開頭的第一個技能放進去 */
export const CHINESE_NAMED: readonly { starts: readonly string[]; attr: string; name: string }[] = [
  { starts: ['生存', 'サバイバル', 'Survival'], attr: 'survival01', name: 'survival_name' },
  { starts: ['駕駛', '操縱', '操縦', 'Pilot'], attr: 'drive_other01', name: 'drive_other01_name' },
  {
    starts: ['外語', '其他語言', '語言', '他の言語', 'ほかの言語', 'Language'],
    attr: 'language_other01',
    name: 'language_other_name',
  },
];

/** 比對名稱用：全形半形、大小寫、空白、間隔號不分 */
export const nameKey = (s: string): string =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s・·_]+/g, '');

const SKILL_BY_NAME = new Map(SKILLS.flatMap((s) => s.names.map((n) => [nameKey(n), s] as const)));
export const findSkill = (name: string): SkillDef | undefined => SKILL_BY_NAME.get(nameKey(name));

const FIELD_BY_HEAD = new Map<string, FieldDef>(
  FIELDS.flatMap((d) =>
    [d.label, d.key, ...d.heads].map((h): [string, FieldDef] => [nameKey(h), d]),
  ),
);
export const findField = (head: string): FieldDef | undefined => FIELD_BY_HEAD.get(nameKey(head));

/* ---------- 武器 ---------- */

export const WEAPON_PARTS = [
  { key: 'name', label: '名稱', heads: ['名稱', '名字', '이름'] },
  { key: 'skill', label: '技能', heads: ['技能'] },
  { key: 'damage', label: '傷害', heads: ['傷害', '피해'] },
  { key: 'range', label: '射程', heads: ['射程', '距離', '사거리'] },
  { key: 'attacks', label: '攻擊次數', heads: ['攻擊次數', '次數', '횟수'] },
  { key: 'ammo', label: '裝彈數', heads: ['裝彈數', '裝彈', '彈藥', '탄약'] },
  { key: 'malf', label: '故障', heads: ['故障', '故障值', '고장'] },
] as const;
export type WeaponPart = (typeof WEAPON_PARTS)[number]['key'];
