/** 城市：座標（度）與 IANA 時區 */
export interface Place {
  id: string;
  name: string;
  group: string;
  lat: number;
  lng: number;
  zone: string;
}
const p = (
  group: string,
  rows: [id: string, name: string, lat: number, lng: number, zone: string][],
): Place[] => rows.map(([id, name, lat, lng, zone]) => ({ id, name, group, lat, lng, zone }));
export const PLACES: readonly Place[] = [
  ...p('台灣與東亞', [
    ['taipei', '台北', 25.04, 121.56, 'Asia/Taipei'],
    ['taichung', '台中', 24.15, 120.67, 'Asia/Taipei'],
    ['kaohsiung', '高雄', 22.63, 120.3, 'Asia/Taipei'],
    ['hualien', '花蓮', 23.98, 121.6, 'Asia/Taipei'],
    ['hongkong', '香港', 22.3, 114.17, 'Asia/Hong_Kong'],
    ['shanghai', '上海', 31.23, 121.47, 'Asia/Shanghai'],
    ['beijing', '北京', 39.9, 116.4, 'Asia/Shanghai'],
    ['tokyo', '東京', 35.68, 139.77, 'Asia/Tokyo'],
    ['kyoto', '京都', 35.01, 135.77, 'Asia/Tokyo'],
    ['sapporo', '札幌', 43.06, 141.35, 'Asia/Tokyo'],
    ['seoul', '首爾', 37.57, 126.98, 'Asia/Seoul'],
  ]),
  ...p('亞洲與非洲', [
    ['singapore', '新加坡', 1.29, 103.85, 'Asia/Singapore'],
    ['bangkok', '曼谷', 13.75, 100.5, 'Asia/Bangkok'],
    ['delhi', '德里', 28.61, 77.21, 'Asia/Kolkata'],
    ['istanbul', '伊斯坦堡', 41.01, 28.98, 'Europe/Istanbul'],
    ['cairo', '開羅', 30.04, 31.24, 'Africa/Cairo'],
    ['capetown', '開普敦', -33.92, 18.42, 'Africa/Johannesburg'],
  ]),
  ...p('歐洲', [
    ['london', '倫敦', 51.51, -0.13, 'Europe/London'],
    ['paris', '巴黎', 48.86, 2.35, 'Europe/Paris'],
    ['berlin', '柏林', 52.52, 13.4, 'Europe/Berlin'],
    ['prague', '布拉格', 50.08, 14.43, 'Europe/Prague'],
    ['rome', '羅馬', 41.9, 12.5, 'Europe/Rome'],
    ['moscow', '莫斯科', 55.76, 37.62, 'Europe/Moscow'],
    ['reykjavik', '雷克雅維克', 64.15, -21.94, 'Atlantic/Reykjavik'],
    ['tromso', '特羅姆瑟', 69.65, 18.96, 'Europe/Oslo'],
  ]),
  ...p('美洲', [
    ['boston', '波士頓', 42.36, -71.06, 'America/New_York'],
    ['newyork', '紐約', 40.71, -74.01, 'America/New_York'],
    ['chicago', '芝加哥', 41.88, -87.63, 'America/Chicago'],
    ['neworleans', '紐奧良', 29.95, -90.07, 'America/Chicago'],
    ['sanfrancisco', '舊金山', 37.77, -122.42, 'America/Los_Angeles'],
    ['mexico', '墨西哥城', 19.43, -99.13, 'America/Mexico_City'],
    ['lima', '利馬', -12.05, -77.04, 'America/Lima'],
    ['buenosaires', '布宜諾斯艾利斯', -34.6, -58.38, 'America/Argentina/Buenos_Aires'],
  ]),
  ...p('大洋洲與南極', [
    ['sydney', '雪梨', -33.87, 151.21, 'Australia/Sydney'],
    ['auckland', '奧克蘭', -36.85, 174.76, 'Pacific/Auckland'],
    ['mcmurdo', '麥克默多站（南極）', -77.85, 166.67, 'Antarctica/McMurdo'],
  ]),
];
export const PLACE_IDS = PLACES.map((v) => v.id);
export const placeOf = (id: string): Place => PLACES.find((v) => v.id === id) ?? PLACES[0]!;
