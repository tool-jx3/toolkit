/** 首頁卡片的圖示（工具 id → lucide 圖示）；沒有列的用扳手 */
import {
  AudioLines,
  Badge,
  Blend,
  BookHeart,
  BookOpen,
  Box,
  BrickWall,
  Building2,
  Calculator,
  CalendarDays,
  CalendarRange,
  Camera,
  CassetteTape,
  ChartGantt,
  ChartNoAxesColumnIncreasing,
  ChartScatter,
  CircleUser,
  Clapperboard,
  ClipboardList,
  Coins,
  Compass,
  Contact,
  Crop,
  createLucideIcon,
  Dices,
  Drama,
  Earth,
  Eraser,
  Feather,
  FileArchive,
  FileImage,
  Film,
  FlaskConical,
  FlipHorizontal2,
  Flower,
  FolderArchive,
  Footprints,
  Frame,
  Gamepad2,
  Gauge,
  Grid2x2,
  Grid2x2Check,
  Grid3x3,
  Headphones,
  HeartHandshake,
  Highlighter,
  House,
  IdCard,
  IdCardLanyard,
  Images,
  Keyboard,
  KeyRound,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  Loader,
  LockKeyhole,
  type LucideIcon,
  Mail,
  Map as MapIcon,
  MapPinned,
  MessageCircleMore,
  MessageSquareHeart,
  MessageSquareText,
  MessagesSquare,
  MicVocal,
  MousePointerClick,
  Music,
  Network,
  Newspaper,
  NotebookPen,
  NotebookTabs,
  Orbit,
  Palette,
  PanelBottom,
  PlayingCardsFan,
  PrinterCheck,
  Puzzle,
  QrCode,
  Rabbit,
  Route,
  Ruler,
  Scaling,
  ScanEye,
  ScanFace,
  ScanSearch,
  ScrollText,
  ShieldHalf,
  ShieldUser,
  Smartphone,
  Smile,
  Sparkles,
  Spline,
  Sprout,
  SquareMousePointer,
  SquareTerminal,
  SquareUser,
  Stamp,
  Subtitles,
  Sunset,
  Sword,
  Swords,
  Table,
  Telescope,
  TextQuote,
  Ticket,
  ToyBrick,
  TrainFront,
  TreeDeciduous,
  Trophy,
  UserCog,
  Users,
  UsersRound,
  VenetianMask,
  Voicemail,
  WandSparkles,
  Waves,
  Wrench,
  Zap,
} from 'lucide-react';

/** 房間版面設計（本站自己畫）：房間的外框、挖出來的前景窗、上面的標題線、下面兩個立繪位的名牌 */
const RoomLayout = createLucideIcon('room-layout', [
  ['rect', { x: '2', y: '3', width: '20', height: '18', rx: '2', key: 'frame' }],
  ['rect', { x: '6', y: '8', width: '12', height: '6.5', rx: '1', key: 'window' }],
  ['path', { d: 'M9 5.5h6', key: 'title' }],
  ['path', { d: 'M4.5 17.5h4', key: 'slot-l' }],
  ['path', { d: 'M15.5 17.5h4', key: 'slot-r' }],
]);

/**
 * 線條抖動產生器（line-boil）的圖示（本站自己畫，lucide 的 24 × 24 線條規格）：
 * 手繪的歪圓、裡面一道波浪線，四個角的短線表示一直在抖。
 */
const LineBoil = createLucideIcon('line-boil', [
  [
    'path',
    {
      d: 'M12 5.5c3.8-.2 6.6 2.7 6.4 6.3-.2 3.7-3 6.5-6.6 6.4-3.7-.1-6.4-3-6.3-6.6.1-3.4 2.8-6 6.5-6.1Z',
      key: 'outline',
    },
  ],
  ['path', { d: 'M9.3 12c.9-1 1.8-1 2.7 0s1.8 1 2.7 0', key: 'wave' }],
  ['path', { d: 'm4.3 5.3-1.5-1.5', key: 'tl' }],
  ['path', { d: 'm19.7 5.3 1.5-1.5', key: 'tr' }],
  ['path', { d: 'm4.3 18.7-1.5 1.5', key: 'bl' }],
  ['path', { d: 'm19.7 18.7 1.5 1.5', key: 'br' }],
]);

/**
 * 雙時代地圖謎題（era-map-puzzle）的圖示（本站自己畫，lucide 的 24 × 24 線條規格）：
 * 前面一張地圖、後面露出另一張（另一個時代），前面那張上有一張地點牌與一行字。
 */
const EraMapPuzzle = createLucideIcon('era-map-puzzle', [
  ['rect', { x: '3', y: '7', width: '13', height: '14', rx: '1.5', key: 'front' }],
  ['path', { d: 'M8 7V4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-4', key: 'back' }],
  ['rect', { x: '6', y: '10', width: '7', height: '4', rx: '0.5', key: 'card' }],
  ['path', { d: 'M6 17.5h4', key: 'line' }],
]);

/**
 * 直播畫面包產生器（stream-pack）的圖示（本站自己畫，lucide 的 24 × 24 線條規格）：
 * 疊在一起的兩個畫面（一整包），前面那張有直播的圓點、標題線與一排鏡頭框。
 */
const StreamPack = createLucideIcon('stream-pack', [
  ['rect', { x: '2', y: '7', width: '17', height: '13', rx: '2', key: 'front' }],
  ['path', { d: 'M6 4h14a2 2 0 0 1 2 2v10', key: 'back' }],
  ['circle', { cx: '5.7', cy: '10.6', r: '0.8', key: 'live' }],
  ['path', { d: 'M9 10.6h5', key: 'title' }],
  ['path', { d: 'M5 14.5h3v2.5H5zM13 14.5h3v2.5h-3zM9 14.5h3v2.5H9z', key: 'cams' }],
]);

/**
 * 謎題紙產生器（puzzle-sheet）的圖示（本站自己畫，lucide 的 24 × 24 線條規格）：
 * 一張方格紙，裡面有一段迷宮的牆，右下角的格子圈起來（答案格）。
 */
const PuzzleSheet = createLucideIcon('puzzle-sheet', [
  ['rect', { x: '3', y: '3', width: '18', height: '18', rx: '2', key: 'sheet' }],
  ['path', { d: 'M3 9h6v6', key: 'wall-a' }],
  ['path', { d: 'M9 3v2', key: 'wall-b' }],
  ['path', { d: 'M14 3v6h3', key: 'wall-c' }],
  ['path', { d: 'M3 15h2', key: 'wall-d' }],
  ['circle', { cx: '15.5', cy: '15.5', r: '2.5', key: 'answer' }],
]);

/**
 * 地點關係圖產生器（point-map）的圖示（本站自己畫，lucide 的 24 × 24 線條規格）：
 * 三個不同外形的地點，用路線接起來；其中一條是虛線（還沒公開的路）。
 */
const PointMap = createLucideIcon('point-map', [
  ['rect', { x: '2.5', y: '3', width: '8', height: '6', rx: '1', key: 'a' }],
  ['circle', { cx: '18', cy: '10', r: '3.5', key: 'b' }],
  ['path', { d: 'm7 15 3.5 3L7 21l-3.5-3Z', key: 'c' }],
  ['path', { d: 'M10.5 6.8 14.7 8.7', key: 'ab' }],
  ['path', { d: 'M6.8 9v6', key: 'ac' }],
  ['path', { d: 'M10.8 17.4l.9-.7', key: 'd1' }],
  ['path', { d: 'm13.3 15.4.9-.7', key: 'd2' }],
]);

/** 三視錯視立體：方塊的三個面各有不同的記號（圓、一橫、三角） */
const ThreeViewCube = createLucideIcon('three-view-cube', [
  ['path', { d: 'M12 2.5 20.5 7.2v9.6L12 21.5l-8.5-4.7V7.2Z', key: 'tv1' }],
  ['path', { d: 'M3.5 7.2 12 12l8.5-4.8', key: 'tv2' }],
  ['path', { d: 'M12 12v9.5', key: 'tv3' }],
  ['path', { d: 'M10 7.2h4', key: 'tv4' }],
  ['circle', { cx: '7.7', cy: '14.4', r: '1.3', key: 'tv5' }],
  ['path', { d: 'm14.9 16.3 1.5-3.7 1.4 2.1Z', key: 'tv6' }],
]);

/**
 * 地圖揭露台（reveal-map）的圖示（本站自己畫，lucide 的 24 × 24 線條規格）：
 * 一張折起來的地圖，左上揭開（看得到路線與目的地），右下還蓋著（虛線的格子）。
 */
const RevealMap = createLucideIcon('reveal-map', [
  ['path', { d: 'M13 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7', key: 'sheet' }],
  ['path', { d: 'M6.5 16.5c0-3.5 5-2.5 5-6', key: 'path' }],
  ['path', { d: 'm10 6 3 3', key: 'x1' }],
  ['path', { d: 'm13 6-3 3', key: 'x2' }],
  ['path', { d: 'M15 15h.01', key: 'd1' }],
  ['path', { d: 'M18 15h.01', key: 'd2' }],
  ['path', { d: 'M21 15h.01', key: 'd3' }],
  ['path', { d: 'M18 18h.01', key: 'd4' }],
  ['path', { d: 'M21 18h.01', key: 'd5' }],
  ['path', { d: 'M21 21h.01', key: 'd6' }],
  ['path', { d: 'M18 21h.01', key: 'd7' }],
]);

/**
 * 懷舊招牌產生器（retro-sign）的圖示（本站自己畫，lucide 的 24 × 24 線條規格）：
 * 從牆上伸出來的直式招牌：牆、鐵臂與斜撐，牌子裡一顆星、兩行字。
 */
const RetroSign = createLucideIcon('retro-sign', [
  ['path', { d: 'M3 2v20', key: 'wall' }],
  ['path', { d: 'M3 6h15', key: 'arm' }],
  ['path', { d: 'M3 2.5 15 6', key: 'tie' }],
  ['path', { d: 'M3 18h6', key: 'low' }],
  ['rect', { x: '9', y: '6', width: '11', height: '16', rx: '1.5', key: 'board' }],
  ['circle', { cx: '14.5', cy: '10.5', r: '1.8', key: 'mark' }],
  ['path', { d: 'M12 15h5', key: 'line-a' }],
  ['path', { d: 'M12 18.5h5', key: 'line-b' }],
]);

const ICONS: Record<string, LucideIcon> = {
  _gallery: LayoutDashboard,
  /* G1 文字演出 */
  'text-fx': Sparkles,
  typewriter: Keyboard,
  cutin: Zap,
  'text-path': Spline,
  'collage-letter': Mail,
  textbox: Table,
  'discord-color': Highlighter,
  'speech-bubble': MessageCircleMore,
  'lyric-fx': Subtitles,
  'rpg-screenshot': Gamepad2,
  /* G2 轉場與動態 */
  'scene-transition': Clapperboard,
  'apng-wipe': Blend,
  'bg-motion': Waves,
  'loading-maker': Loader,
  'screenshot-fx': ScanSearch,
  'char-cutin': Drama,
  /* G3 立繪工作台 */
  'ccfolia-cropper': Crop,
  'portrait-size': Scaling,
  'bg-remover': Eraser,
  'icon-maker': CircleUser,
  'variant-manager': Layers,
  'height-board': ChartNoAxesColumnIncreasing,
  'color-palette': Palette,
  'emotion-maker': Smile,
  'anime-rig': ScanFace,
  'token-maker': Coins,
  'line-boil': LineBoil,
  /* G4 OBS 疊加 */
  'status-bar': Gauge,
  'chat-window': MessagesSquare,
  'message-box': MessageSquareText,
  'obs-tachie': SquareUser,
  'ui-frame': PanelBottom,
  'stream-pack': StreamPack,
  /* G5 CCFOLIA 資料 */
  'character-editor': IdCard,
  'room-zip': FolderArchive,
  'psd-studio': FileImage,
  'foreground-frame': Frame,
  'log-converter': ScrollText,
  'scenario-cards': LayoutGrid,
  'scenario-text': TextQuote,
  'ccfolia-batch': UsersRound,
  'table-buttons': SquareMousePointer,
  'image-split': Grid2x2,
  'room-layout': RoomLayout,
  'retro-sign': RetroSign,
  /* G6 劇本與紀錄 */
  'scenario-editor': BookOpen,
  'coc-typesetter': Newspaper,
  'session-log': NotebookPen,
  'session-report': ClipboardList,
  'review-grid': BookHeart,
  crossword: Puzzle,
  'scratch-card': Ticket,
  'lock-screen': Smartphone,
  'id-ticket': IdCardLanyard,
  'clue-map': MousePointerClick,
  'handout-maker': Stamp,
  'session-calendar': CalendarDays,
  'pdf-compress': FileArchive,
  'scenario-timeline': ChartGantt,
  'plot-deck': PlayingCardsFan,
  'card-print': PrinterCheck,
  'cipher-maker': KeyRound,
  jigsaw: ToyBrick,
  'metro-map': TrainFront,
  'voice-fx': Voicemail,
  'beam-puzzle': FlipHorizontal2,
  'star-map': Telescope,
  'spectro-puzzle': AudioLines,
  'lock-maker': LockKeyhole,
  'terminal-prop': SquareTerminal,
  'seal-maker': Badge,
  'crest-maker': ShieldHalf,
  'world-calendar': CalendarRange,
  'era-map-puzzle': EraMapPuzzle,
  'puzzle-sheet': PuzzleSheet,
  'three-view': ThreeViewCube,
  /* G7 介紹圖與宣傳 */
  'pair-maker': HeartHandshake,
  'character-select': Users,
  'magic-circle': Orbit,
  'acrylic-goods': Box,
  'ai-fail': ScanEye,
  'rank-chart': Trophy,
  'char-chart': ChartScatter,
  polaroid: Camera,
  'relation-chart': Network,
  'prose-card': Feather,
  'captcha-card': Grid2x2Check,
  'social-post': MessageSquareHeart,
  'family-tree': TreeDeciduous,
  'qr-maker': QrCode,
  'pl-profile': ShieldUser,
  'skill-card': Sword,
  /* G8 影像與動圖 */
  'video-anim': Film,
  'gif-combiner': Images,
  'music-frame': Music,
  'geo-bloom': Flower,
  'vhs-frame': CassetteTape,
  'ambience-mixer': Headphones,
  /* G9 跑團輔助 */
  'coc-dice': Dices,
  'coc-npc': UserCog,
  'house-rules': ListChecks,
  'coc-sheet': NotebookTabs,
  'npc-names': Contact,
  'fantasy-gen': WandSparkles,
  'floria-veins': Sprout,
  'yuyake-sheet': Sunset,
  'mystery-cast': VenetianMask,
  'explore-turns': Footprints,
  'coc-chase': Rabbit,
  'trpg-lab': FlaskConical,
  /* G10 地圖與網格 */
  battlemap: MapIcon,
  'map-editor': MapPinned,
  'grid-maker': Grid3x3,
  'range-ruler': Ruler,
  'floor-plan': House,
  'map-fx': Route,
  'world-map': Compass,
  'tile-map': BrickWall,
  'cross-section': Building2,
  'point-map': PointMap,
  'reveal-map': RevealMap,
  'combat-tracker': Swords,
  '5e-calc': Calculator,
  /* 其他網站 */
  jizura: MicVocal,
  'fantasy-map': Earth,
};

export function toolIcon(id: string): LucideIcon {
  return ICONS[id] ?? Wrench;
}
