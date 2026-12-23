/**
 * 繁中卡「JSON 匯入」讀的全部欄位（Roll20/roll20-character-sheets，MIT，2026-12-23 的版本）。
 * 匯入時沒寫到的欄位會被清成空的，所以每一格都要寫：這裡是角色卡原本的預設值。
 */
export const CHINESE_DEFAULTS: Readonly<Record<string, string>> = {
  str: '50',
  dex: '50',
  pow: '50',
  con: '50',
  app: '50',
  edu: '50',
  siz: '50',
  int: '50',
  san_start: '0',
  psychology: '10',
  persuade: '10',
  fast_talk: '5',
  intimidate: '15',
  charm: '15',
  navigate: '10',
  survival_name: '生存(10%)',
  survival01: '10',
  jump: '20',
  climb: '20',
  swim: '20',
  drive_auto: '20',
  drive_other01_name: '駕駛(1%)',
  drive_other01: '1',
  ride: '5',
  stealth: '20',
  track: '10',
  disguise: '5',
  locksmith: '1',
  sleight_of_hand: '10',
  language_other_name: '語言(1%) ',
  language_other01: '1',
  accounting: '5',
  law: '5',
  occult: '5',
  history: '5',
  natural_world: '10',
  anthropology: '1',
  archaeology: '1',
  compute_use: '5',
  acting: '5',
  mech_repair: '10',
  elec_repair: '10',
  op_hv_machine: '1',
  spot_hidden: '25',
  listen: '20',
  library_use: '20',
  appraise: '5',
  cthulhu_mythos: '0',
  first_aid: '30',
  medicine: '1',
  pharmacy: '1',
  psychoanalysis: '1',
  fighting_brawl: '25',
  throw: '20',
  firearms_handgun: '20',
  firearms_rifle: '25',
  submachine_gun: '15',
  machine_gun: '10',
  weapon0_extdamage: '[[3]]',
  auto_weapon1_skill: '@{submachine_gun}',
  auto_weapon1_damage: '(1d10+2)+(1d10+2)(每彈幕四發)',
  auto_weapon1_damage2: '(1d10+2)+(1d10+2)+(1d10+2)(每彈幕六發)',
  auto_weapon1_extdamage: '[[(1d10+2+12)+(1d10+2+12)(每彈幕四發)]]',
  auto_weapon1_extdamage2: '[[(1d10+2+12)+(1d10+2+12)+(1d10+2+12)(每彈幕六發)]]',
  weapon1_skill: '@{fighting_brawl}',
  weapon1_db: '+0',
  weapon2_skill: '@{fighting_brawl}',
  weapon2_db: '+0',
  weapon3_skill: '@{fighting_brawl}',
  weapon3_db: '+0',
  weapon4_skill: '@{fighting_brawl}',
  weapon4_db: '+0',
  weapon5_skill: '@{fighting_brawl}',
  weapon5_db: '+0',
};

/** 預設是空白的欄位 */
export const CHINESE_BLANKS: readonly string[] = `
  character_name name player occupation sex age birthplace residence luck hp armor san mp
  credit_rating language_own dodge otherskill1 otherskill1_name otherskill2 otherskill2_name
  otherskill3 otherskill3_name otherskill4 otherskill4_name otherskill5 otherskill5_name
  otherskill6 otherskill6_name auto_weapon1_name auto_weapon1_range auto_weapon1_attacks
  auto_weapon1_ammo auto_weapon1_malf weapon1_name weapon1_damage weapon1_extdamage weapon1_range
  weapon1_attacks weapon1_ammo weapon1_malf weapon2_name weapon2_damage weapon2_extdamage
  weapon2_range weapon2_attacks weapon2_ammo weapon2_malf weapon3_name weapon3_damage
  weapon3_extdamage weapon3_range weapon3_attacks weapon3_ammo weapon3_malf weapon4_name
  weapon4_damage weapon4_extdamage weapon4_range weapon4_attacks weapon4_ammo weapon4_malf
  weapon5_name weapon5_damage weapon5_extdamage weapon5_range weapon5_attacks weapon5_ammo
  weapon5_malf gear_and_posessions spending_level cash assets personal_description
  ideaology_beliefs significant_people meaningful_locations treasured_posessions traits
  injuries_scars phobias_manias tomes_spells_artifacts encounters_with_strange_entities
  key_connection charchest_traits charchest_exp other_back_story fellow_investigators
  investigators_notes ima_coc ima_coc_san ima_coc1 ima_coc1_fum ima_coc1_fail ima_coc1_succ
  ima_coc1_hard ima_coc1_ext ima_coc1_crit ima_coc1_san ima_coc1_san_fum ima_coc1_san_fail
  ima_coc1_san_succ ima_coc1_san_hard ima_coc1_san_ext ima_coc1_san_crit ima_att_coc ima_coc_att1
  ima_coc_att1_fum ima_coc_att1_fail ima_coc_att1_succ ima_coc_att1_hard ima_coc_att1_ext
  ima_coc_att1_crit ima_auto_att1_gray ima_auto_att1_green ima_coc2 ima_coc2_fail ima_coc2_succ
  ima_coc2_hard ima_coc2_ext ima_coc_url ima_coc_san_url ima_coc1_url ima_coc1_fum_url
  ima_coc1_fail_url ima_coc1_succ_url ima_coc1_hard_url ima_coc1_ext_url ima_coc1_crit_url
  ima_coc1_san_url ima_coc1_san_fum_url ima_coc1_san_fail_url ima_coc1_san_succ_url
  ima_coc1_san_hard_url ima_coc1_san_ext_url ima_coc1_san_crit_url ima_att_coc_url
  ima_coc_att1_url ima_coc_att1_fum_url ima_coc_att1_fail_url ima_coc_att1_succ_url
  ima_coc_att1_hard_url ima_coc_att1_ext_url ima_coc_att1_crit_url ima_auto_att1_gray_url
  ima_auto_att1_green_url ima_coc2_url ima_coc2_fail_url ima_coc2_succ_url ima_coc2_hard_url
  ima_coc2_ext_url
`
  .trim()
  .split(/\s+/);
