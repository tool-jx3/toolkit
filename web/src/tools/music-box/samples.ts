/** 做好的音樂盒：曲子、聲音、樣子一整套。 */
import { compose, type MoodId } from './compose';
import { initialDoc, type MusicBoxDoc } from './model';
import { fitComb } from './music';
import { SONGS, songTune } from './songs';

type Look = Partial<Omit<MusicBoxDoc, 'sound' | 'play'>> & {
  sound?: Partial<MusicBoxDoc['sound']>;
  play?: Partial<MusicBoxDoc['play']>;
};
export interface Sample {
  id: string;
  name: string;
  description: string;
  /** 現成的曲子，或隨機作曲的心情與編號 */
  song: string | [MoodId, number];
  look: Look;
}
export const SAMPLES: readonly Sample[] = [
  {
    id: 'snow',
    name: '平安夜',
    description: '下雪的晚上，聖誕樹慢慢轉。',
    song: 'silent',
    look: {
      wood: 'red',
      figure: 'tree',
      back: 'snow',
      lid: 'roses',
      velvet: '#1f4a3a',
      starColor: '#fff0b8',
    },
  },
  {
    id: 'ballet',
    name: '公主的珠寶盒',
    description: '白漆描金，芭蕾舞者跳天鵝湖。',
    song: 'swan',
    look: {
      wood: 'white',
      metal: 'rose',
      figure: 'dancer',
      back: 'room',
      lid: 'mirror',
      velvet: '#c9798c',
      star: 'petal',
      starColor: '#ffc4d0',
    },
  },
  {
    id: 'attic',
    name: '閣樓裡的遺物',
    description: '燒過的盒子，斷了幾根齒，曲子從後面彈回來。',
    song: ['eerie', 7],
    look: {
      wood: 'burnt',
      metal: 'bronze',
      figure: 'skull',
      back: 'attic',
      velvet: '#3a1620',
      star: 'firefly',
      starColor: '#9be0b4',
      sound: {
        kind: 'eternal',
        room: 'hall',
        reverb: 75,
        vibrato: 25,
        gears: 45,
        broken: [67, 79, 84],
      },
      stopAt: 80,
      play: {
        intro: '蓋子內側刻著一個名字，被人刮掉了。',
        done: '音樂停了。閣樓的門，在你身後關上。',
      },
    },
  },
  {
    id: 'astro',
    name: '占星師的盒子',
    description: '深藍星空的圓盒，月亮底下掛著星星。',
    song: 'moonlight',
    look: {
      shape: 'round',
      wood: 'navy',
      metal: 'silver',
      figure: 'moon',
      back: 'night',
      lid: 'stars',
      velvet: '#26305f',
      starColor: '#cfe0ff',
      sound: { kind: 'antique', room: 'hall', reverb: 60 },
    },
  },
  {
    id: 'cat',
    name: '黑貓的八音盒',
    description: '八角木盒，走音的老曲子。',
    song: 'greensleeves',
    look: {
      shape: 'octagon',
      wood: 'cherry',
      figure: 'cat',
      back: 'dusk',
      velvet: '#2f3a63',
      star: 'note',
      sound: { kind: 'vintage', vibrato: 30 },
    },
  },
  {
    id: 'love',
    name: '心形的禮物',
    description: '生日快樂，兔子拿著領結。',
    song: 'birthday',
    look: {
      shape: 'heart',
      wood: 'red',
      figure: 'rabbit',
      back: 'plain',
      backColor: '#f3dde0',
      velvet: '#f1b8c4',
      handle: 'crank',
      star: 'note',
      starColor: '#ff8fa8',
      end: 'stop',
    },
  },
  {
    id: 'forest',
    name: '森林裡撿到的',
    description: '薄荷綠的盒子，螢火蟲跟著音飛起來。',
    song: ['fairy', 3],
    look: {
      wood: 'mint',
      figure: 'castle',
      back: 'forest',
      velvet: '#355c4b',
      star: 'firefly',
      starColor: '#e9ff9a',
      end: 'loop',
    },
  },
  {
    id: 'glass',
    name: '透明的手搖盒',
    description: '看得到齒輪的 30 音手搖音樂盒。',
    song: 'canon',
    look: {
      wood: 'glass',
      metal: 'gold',
      figure: 'none',
      handle: 'crank',
      back: 'plain',
      backColor: '#dfe6ea',
      velvet: '#e8e2d4',
      comb: 'n30',
      zoom: 106,
      sound: { room: 'none', gears: 50 },
    },
  },
];
export function sampleDoc(s: Sample): MusicBoxDoc {
  const d = initialDoc();
  const t =
    typeof s.song === 'string'
      ? songTune(SONGS.find((x) => x.id === s.song)!)
      : compose(s.song[0], s.song[1]);
  const { sound, play, ...look } = s.look;
  return {
    ...d,
    title: t.title,
    notes: look.comb ? fitComb(t.notes, look.comb).notes : t.notes,
    beats: t.beats,
    bar: t.bar,
    bpm: t.bpm,
    ...look,
    sound: { ...d.sound, ...sound },
    play: { ...d.play, ...play },
  };
}
