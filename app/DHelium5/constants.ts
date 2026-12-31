import { screens, type Screen } from '@landingpage/app/content'

export const BRAND_NAME = 'Grati Memo' as const
export const DEFAULT_APP_URL = 'https://gratimemo.app' as const
export const KEEPSAKE_FILENAME = 'grati-memo-ve-bay-cam-ta.png' as const
export const MAX_DRAFT_LENGTH = 160
export const INITIAL_STAR_COUNT = 5
export const MAX_VISIBLE_BASKET_STARS = 28

export const STAGE_STATUS = {
  IDLE: 'idle',
  LIVE: 'live',
  STATIC: 'static'
} as const
export type StageStatus = (typeof STAGE_STATUS)[keyof typeof STAGE_STATUS]

export const SKY_THEME = {
  DAY: 'day',
  DUSK: 'dusk',
  NIGHT: 'night'
} as const
export type SkyTheme = (typeof SKY_THEME)[keyof typeof SKY_THEME]

export const CHAPTER_ID = {
  BASKET: 'gio-may',
  GRATITUDE: 'viet-cam-ta',
  MEMORIES: 'buu-thiep-gio',
  PRAYER: 'den-troi-dem',
  KEEPSAKE: 've-luu-giu'
} as const
export type ChapterId = (typeof CHAPTER_ID)[keyof typeof CHAPTER_ID]

export const FAQ_SECTION_ID = 'dh5-faq' as const

export const PANEL_SIDE = {
  LEFT: 'left',
  RIGHT: 'right'
} as const
export type PanelSide = (typeof PANEL_SIDE)[keyof typeof PANEL_SIDE]

export const MOOD_WEATHER_ID = {
  SUNBEAM: 'sunbeam',
  BREEZE: 'breeze',
  HONEY: 'honey',
  TWILIGHT: 'twilight',
  RAIN: 'rain'
} as const
export type MoodWeatherId = (typeof MOOD_WEATHER_ID)[keyof typeof MOOD_WEATHER_ID]

export const SEAL_THEME = {
  DAISY: 'daisy',
  STAR: 'star',
  CLOUD: 'cloud'
} as const
export type SealTheme = (typeof SEAL_THEME)[keyof typeof SEAL_THEME]

export const PAPER_PALETTE = {
  IVORY: 'ivory',
  SKY: 'sky',
  MIDNIGHT: 'midnight'
} as const
export type PaperPalette = (typeof PAPER_PALETTE)[keyof typeof PAPER_PALETTE]

export const CARD_SIDE = {
  FRONT: 'front',
  BACK: 'back'
} as const
export type CardSide = (typeof CARD_SIDE)[keyof typeof CARD_SIDE]

export const TOAST_KIND = {
  INFO: 'info',
  STAR: 'star',
  WISH: 'wish',
  SAVED: 'saved',
  LAMB: 'lamb'
} as const
export type ToastKind = (typeof TOAST_KIND)[keyof typeof TOAST_KIND]

export const BASKET_DROP_MODE = {
  DROP: 'drop',
  WISH: 'wish'
} as const
export type BasketDropMode = (typeof BASKET_DROP_MODE)[keyof typeof BASKET_DROP_MODE]

export const BASKET_NOTE_ORIGIN = {
  GRATITUDE: 'gratitude',
  PRAYER: 'prayer',
  STAR_TAP: 'star_tap'
} as const
export type BasketNoteOrigin = (typeof BASKET_NOTE_ORIGIN)[keyof typeof BASKET_NOTE_ORIGIN]

export interface BasketNoteItem {
  readonly id: string
  readonly text: string
  readonly moodLabel: string
  readonly dateLabel: string
  readonly origin: BasketNoteOrigin
}

export interface ChapterStopConfig {
  readonly id: ChapterId
  readonly code: string
  readonly label: string
  readonly altitude: string
  readonly cue: string
  readonly side: PanelSide
}

export const CHAPTER_STOPS: readonly ChapterStopConfig[] = [
  {
    id: CHAPTER_ID.BASKET,
    code: '01',
    label: 'Giỏ mây',
    altitude: '120 m',
    cue: 'Chạm giỏ mây 3D để thả sao sáng hoặc kéo ngang để xoay ngắm khinh khí cầu',
    side: PANEL_SIDE.LEFT
  },
  {
    id: CHAPTER_ID.GRATITUDE,
    code: '02',
    label: 'Cảm tạ',
    altitude: '380 m',
    cue: 'Đổi tâm trạng để đổi thời tiết biển mây và ánh đèn giỏ mây',
    side: PANEL_SIDE.RIGHT
  },
  {
    id: CHAPTER_ID.MEMORIES,
    code: '03',
    label: 'Bưu thiếp',
    altitude: '720 m',
    cue: 'Chạm phong thư bay để xoay vòng ký ức hoặc chạm điện thoại để xem lớn',
    side: PANEL_SIDE.LEFT
  },
  {
    id: CHAPTER_ID.PRAYER,
    code: '04',
    label: 'Đêm sao',
    altitude: '1.200 m',
    cue: 'Chạm giỏ mây để thắp sáng và thả một chiếc đèn trời lên bầu trời cực quang',
    side: PANEL_SIDE.RIGHT
  },
  {
    id: CHAPTER_ID.KEEPSAKE,
    code: '05',
    label: 'Lưu giữ',
    altitude: 'Hành trình',
    cue: 'Chạm tấm vé bay 3D để lật xem cả hai mặt và tải về lưu niệm',
    side: PANEL_SIDE.LEFT
  }
] as const

export const TOTAL_CHAPTERS = CHAPTER_STOPS.length

export interface SkyAtmosphereConfig {
  readonly id: MoodWeatherId | 'prayer_night'
  readonly label: string
  readonly weatherLabel: string
  readonly hint: string
  readonly skyTheme: SkyTheme
  readonly skyZenith: string
  readonly skyMid: string
  readonly skyHorizon: string
  readonly skyNadir: string
  readonly sunColor: string
  readonly sunDirection: readonly [number, number, number]
  readonly sunGlowStrength: number
  readonly fogColor: string
  readonly fogDensity: number
  readonly keyColor: string
  readonly keyIntensity: number
  readonly rimColor: string
  readonly rimIntensity: number
  readonly hemiSky: string
  readonly hemiGround: string
  readonly hemiIntensity: number
  readonly cloudTop: string
  readonly cloudBottom: string
  readonly lanternGlow: number
  readonly starStrength: number
  readonly auroraStrength: number
  readonly petalStrength: number
  readonly rainStrength: number
  readonly fireflyStrength: number
  readonly exposure: number
  readonly bloomStrength: number
}

export const MOOD_SKIES: readonly SkyAtmosphereConfig[] = [
  {
    id: MOOD_WEATHER_ID.SUNBEAM,
    label: 'Vui vẻ',
    weatherLabel: 'Nắng sớm vàng',
    hint: 'Biển mây hồng cam & cánh hoa cúc bay lượn trong gió mai',
    skyTheme: SKY_THEME.DAY,
    skyZenith: '#215ea3',
    skyMid: '#5a9ed6',
    skyHorizon: '#ffd8a8',
    skyNadir: '#bfd0e2',
    sunColor: '#ffe8b0',
    sunDirection: [-0.52, 0.36, -0.78],
    sunGlowStrength: 0.72,
    fogColor: '#ebd9c8',
    fogDensity: 0.0052,
    keyColor: '#fff1d8',
    keyIntensity: 1.48,
    rimColor: '#8ec4ff',
    rimIntensity: 0.72,
    hemiSky: '#b7dafc',
    hemiGround: '#b88f6a',
    hemiIntensity: 0.68,
    cloudTop: '#fffaf0',
    cloudBottom: '#a7b4d2',
    lanternGlow: 0.25,
    starStrength: 0.0,
    auroraStrength: 0.0,
    petalStrength: 1.0,
    rainStrength: 0.0,
    fireflyStrength: 0.12,
    exposure: 0.94,
    bloomStrength: 0.12
  },
  {
    id: MOOD_WEATHER_ID.BREEZE,
    label: 'Bình an',
    weatherLabel: 'Gió ngọc trong',
    hint: 'Trời xanh ngọc bích nhẹ nhàng & những làn mây bồng bềnh yên ả',
    skyTheme: SKY_THEME.DAY,
    skyZenith: '#1d567a',
    skyMid: '#4c99ab',
    skyHorizon: '#d8ecea',
    skyNadir: '#9abbc4',
    sunColor: '#fff5d8',
    sunDirection: [0.46, 0.42, -0.78],
    sunGlowStrength: 0.56,
    fogColor: '#c9e0df',
    fogDensity: 0.0056,
    keyColor: '#fff6e2',
    keyIntensity: 1.42,
    rimColor: '#79c9d0',
    rimIntensity: 0.68,
    hemiSky: '#aadcd9',
    hemiGround: '#9f8e76',
    hemiIntensity: 0.72,
    cloudTop: '#f8fbfa',
    cloudBottom: '#8eb1bc',
    lanternGlow: 0.28,
    starStrength: 0.04,
    auroraStrength: 0.0,
    petalStrength: 0.55,
    rainStrength: 0.0,
    fireflyStrength: 0.08,
    exposure: 0.94,
    bloomStrength: 0.12
  },
  {
    id: MOOD_WEATHER_ID.HONEY,
    label: 'Bình thường',
    weatherLabel: 'Chiều mật ong',
    hint: 'Ánh nắng hổ phách dịu dàng trải dài trên lụa vàng và mây chiều',
    skyTheme: SKY_THEME.DAY,
    skyZenith: '#33487a',
    skyMid: '#8a6f99',
    skyHorizon: '#f2b880',
    skyNadir: '#7f6d86',
    sunColor: '#ffc878',
    sunDirection: [-0.66, 0.22, -0.71],
    sunGlowStrength: 0.85,
    fogColor: '#d9b9a3',
    fogDensity: 0.0058,
    keyColor: '#ffd8a4',
    keyIntensity: 1.48,
    rimColor: '#c994b8',
    rimIntensity: 0.74,
    hemiSky: '#dfc2bd',
    hemiGround: '#876045',
    hemiIntensity: 0.68,
    cloudTop: '#fae6cf',
    cloudBottom: '#8c7491',
    lanternGlow: 0.68,
    starStrength: 0.14,
    auroraStrength: 0.0,
    petalStrength: 0.42,
    rainStrength: 0.0,
    fireflyStrength: 0.35,
    exposure: 0.95,
    bloomStrength: 0.16
  },
  {
    id: MOOD_WEATHER_ID.TWILIGHT,
    label: 'Mệt mỏi',
    weatherLabel: 'Hoàng hôn đèn ấm',
    hint: 'Đèn đồng bên giỏ mây bừng sáng, đom đóm sưởi ấm sau ngày dài',
    skyTheme: SKY_THEME.DUSK,
    skyZenith: '#18244b',
    skyMid: '#524075',
    skyHorizon: '#e59572',
    skyNadir: '#262140',
    sunColor: '#ffb36c',
    sunDirection: [0.68, 0.14, -0.72],
    sunGlowStrength: 1.25,
    fogColor: '#4e3c5e',
    fogDensity: 0.0092,
    keyColor: '#ffc88f',
    keyIntensity: 1.65,
    rimColor: '#8d99eb',
    rimIntensity: 1.2,
    hemiSky: '#7d6b9f',
    hemiGround: '#4a3122',
    hemiIntensity: 0.78,
    cloudTop: '#d9a89d',
    cloudBottom: '#3c3158',
    lanternGlow: 1.25,
    starStrength: 0.68,
    auroraStrength: 0.16,
    petalStrength: 0.1,
    rainStrength: 0.0,
    fireflyStrength: 0.92,
    exposure: 1.05,
    bloomStrength: 0.20
  },
  {
    id: MOOD_WEATHER_ID.RAIN,
    label: 'Buồn',
    weatherLabel: 'Mưa dịu & vòm ấm',
    hint: 'Mưa bụi lấp lánh ngoài mạn giỏ, ánh đèn đồng ôm lấy chú cừu nhỏ',
    skyTheme: SKY_THEME.DUSK,
    skyZenith: '#16273c',
    skyMid: '#2d4760',
    skyHorizon: '#708fa8',
    skyNadir: '#1e2c3e',
    sunColor: '#cde2f4',
    sunDirection: [-0.25, 0.56, -0.78],
    sunGlowStrength: 0.35,
    fogColor: '#364f67',
    fogDensity: 0.0112,
    keyColor: '#b8d4ed',
    keyIntensity: 1.28,
    rimColor: '#7baad0',
    rimIntensity: 0.95,
    hemiSky: '#6b8da8',
    hemiGround: '#39322c',
    hemiIntensity: 0.85,
    cloudTop: '#8da3b8',
    cloudBottom: '#2d3f54',
    lanternGlow: 1.45,
    starStrength: 0.32,
    auroraStrength: 0.08,
    petalStrength: 0.0,
    rainStrength: 1.0,
    fireflyStrength: 0.55,
    exposure: 1.03,
    bloomStrength: 0.18
  }
] as const

export const NIGHT_PRAYER_SKY: SkyAtmosphereConfig = {
  id: 'prayer_night',
  label: 'Đêm cực quang',
  weatherLabel: 'Đêm sao & đèn trời',
  hint: 'Dải cực quang ngọc – vàng lướt qua bầu trời sao trên đỉnh biển mây',
  skyTheme: SKY_THEME.NIGHT,
  skyZenith: '#050c21',
  skyMid: '#0d1d42',
  skyHorizon: '#1e3566',
  skyNadir: '#081024',
  sunColor: '#ffe4ad',
  sunDirection: [-0.4, 0.42, -0.82],
  sunGlowStrength: 0.28,
  fogColor: '#0e1936',
  fogDensity: 0.0062,
  keyColor: '#ffc57a',
  keyIntensity: 1.18,
  rimColor: '#58d4cf',
  rimIntensity: 1.22,
  hemiSky: '#33538c',
  hemiGround: '#241812',
  hemiIntensity: 0.56,
  cloudTop: '#2e4170',
  cloudBottom: '#0f172e',
  lanternGlow: 1.75,
  starStrength: 1.0,
  auroraStrength: 1.0,
  petalStrength: 0.0,
  rainStrength: 0.0,
  fireflyStrength: 1.0,
  exposure: 1.02,
  bloomStrength: 0.24
}

export const QUICK_GRATITUDE_CHIPS: readonly {
  readonly id: string
  readonly label: string
  readonly text: string
}[] = [
  {
    id: 'chip-dinner',
    label: 'Bữa cơm nhà',
    text: 'Tối nay cả nhà quây quần bên mâm cơm nóng, nghe mẹ cười giòn tan.'
  },
  {
    id: 'chip-tea',
    label: 'Tách trà sáng',
    text: 'Sớm nay mở cửa thấy nắng nhẹ trên bàn, nhấp ngụm trà ấm thấy lòng dịu hẳn.'
  },
  {
    id: 'chip-call',
    label: 'Cuộc gọi ấm',
    text: 'Giữa buổi chiều nhiều việc, nhận được tin nhắn hỏi thăm từ người thương.'
  }
] as const

export const QUICK_PRAYER_CHIPS: readonly {
  readonly id: string
  readonly label: string
  readonly text: string
}[] = [
  {
    id: 'chip-peace',
    label: 'Lòng bình an',
    text: 'Xin cho con giữ được sự dịu dàng và bình an khi đi qua những ngày chông chênh.'
  },
  {
    id: 'chip-family-prayer',
    label: 'Bình an gia đình',
    text: 'Xin gìn giữ gia đình con luôn khỏe mạnh và ấm áp bên nhau mỗi ngày.'
  },
  {
    id: 'chip-tomorrow',
    label: 'Ngày mai nhẹ hơn',
    text: 'Xin cho sáng mai thức dậy lòng nhẹ tênh và tìm thấy một niềm vui nhỏ.'
  }
] as const

export const WEEKLY_MOOD_STRIP: readonly {
  readonly id: string
  readonly day: string
  readonly dateNum: string
  readonly filled: boolean
  readonly today?: boolean
}[] = [
  { id: 'd-mon', day: 'T2', dateNum: '28', filled: true },
  { id: 'd-tue', day: 'T3', dateNum: '29', filled: true },
  { id: 'd-wed', day: 'T4', dateNum: '30', filled: true, today: true },
  { id: 'd-thu', day: 'T5', dateNum: '31', filled: false },
  { id: 'd-fri', day: 'T6', dateNum: '1', filled: false },
  { id: 'd-sat', day: 'T7', dateNum: '2', filled: false },
  { id: 'd-sun', day: 'CN', dateNum: '3', filled: false }
] as const

export interface MemorySlipItem {
  readonly id: string
  readonly screen: Screen
  readonly title: string
  readonly subtitle: string
  readonly dateLabel: string
  readonly moodLabel: string
  readonly quote: string
  readonly stampCode: string
  readonly accentHex: string
}

export const MEMORY_SLIPS: readonly MemorySlipItem[] = [
  {
    id: 'mem-dinner',
    screen: 'memory',
    title: screens.memory.title,
    subtitle: 'Chạm phong thư bay để rút lại một trang ấm áp từng cất giữ.',
    dateLabel: '29 tháng 12',
    moodLabel: 'Bình an',
    quote: 'Cả nhà ngồi ăn cùng nhau bên ánh đèn vàng, chẳng ai phải vội đi đâu.',
    stampCode: 'GM · 12',
    accentHex: '#c97e38'
  },
  {
    id: 'mem-past',
    screen: 'past',
    title: screens.past.title,
    subtitle: 'Tìm lại đúng một ngày xa theo từ khóa hoặc cảm xúc bạn nhớ.',
    dateLabel: '20 tháng 12',
    moodLabel: 'Vui vẻ',
    quote: 'Mẹ kể lại chuyện hồi bé, cả bàn cười mãi tới lúc hết ấm trà.',
    stampCode: 'GM · 20',
    accentHex: '#4f8f82'
  },
  {
    id: 'mem-journey',
    screen: 'journey',
    title: screens.journey.title,
    subtitle: 'Nhìn lại bức tranh cảm xúc dịu dàng của bạn qua từng tháng.',
    dateLabel: 'Tháng 12',
    moodLabel: 'Bình thường',
    quote: 'Những ngày mệt nhất hóa ra vẫn có người lặng lẽ mang cho mình ly nước ấm.',
    stampCode: 'GM · 30',
    accentHex: '#5979a8'
  }
] as const

export interface PrayerStepItem {
  readonly id: string
  readonly code: string
  readonly screen: Screen
  readonly title: string
  readonly detail: string
}

export const PRAYER_STEPS: readonly PrayerStepItem[] = [
  {
    id: 'ps-write',
    code: '01',
    screen: 'writer',
    title: 'Viết lời cầu nguyện',
    detail: '“Xin cho gia đình con có thêm những bữa cơm bình an bên nhau.”'
  },
  {
    id: 'ps-basket',
    code: '02',
    screen: 'basket',
    title: 'Cất vào giỏ cầu nguyện',
    detail: 'Phân loại gọn gàng trong thư mục Gia đình để mỗi tối dễ mở ra.'
  },
  {
    id: 'ps-progress',
    code: '03',
    screen: 'prayer',
    title: 'Ghi thêm diễn tiến',
    detail: '“Anh Hai vừa gọi về. Tối nay anh sẽ về kịp bữa cơm.”'
  },
  {
    id: 'ps-answer',
    code: '04',
    screen: 'answer',
    title: 'Đánh dấu đã nhậm lời',
    detail: 'Viết đôi dòng cảm tạ và lưu thẳng vào trang Biết ơn hôm nay.'
  }
] as const

export interface SealThemeConfig {
  readonly id: SealTheme
  readonly label: string
  readonly subtitle: string
  readonly accentHex: string
  readonly waxHex: string
  readonly softHex: string
  readonly inkHex: string
}

export const SEAL_THEMES: readonly SealThemeConfig[] = [
  {
    id: SEAL_THEME.DAISY,
    label: 'Cúc trắng',
    subtitle: 'Dấu hoa sớm mai',
    accentHex: '#d98f22',
    waxHex: '#c8732e',
    softHex: '#fff3d4',
    inkHex: '#7d4910'
  },
  {
    id: SEAL_THEME.STAR,
    label: 'Sao vàng',
    subtitle: 'Dấu sao biết ơn',
    accentHex: '#c97a16',
    waxHex: '#b8821d',
    softHex: '#fce8be',
    inkHex: '#693c08'
  },
  {
    id: SEAL_THEME.CLOUD,
    label: 'Mây êm',
    subtitle: 'Dấu gió bình an',
    accentHex: '#3f7c8c',
    waxHex: '#43798c',
    softHex: '#e3f1f5',
    inkHex: '#204d5c'
  }
] as const

export interface PaperPaletteConfig {
  readonly id: PaperPalette
  readonly label: string
  readonly topHex: string
  readonly bottomHex: string
  readonly inkHex: string
  readonly mutedHex: string
  readonly borderHex: string
  readonly ruleHex: string
  readonly isDark: boolean
}

export const PAPER_PALETTES: readonly PaperPaletteConfig[] = [
  {
    id: PAPER_PALETTE.IVORY,
    label: 'Giấy kem',
    topHex: '#f6ebd5',
    bottomHex: '#ead7b4',
    inkHex: '#1d120b',
    mutedHex: '#594230',
    borderHex: '#c2985e',
    ruleHex: '#d4bc93',
    isDark: false
  },
  {
    id: PAPER_PALETTE.SKY,
    label: 'Mây ngọc',
    topHex: '#e3f1ef',
    bottomHex: '#c9e2df',
    inkHex: '#10282b',
    mutedHex: '#35565a',
    borderHex: '#73a39f',
    ruleHex: '#a5ccc8',
    isDark: false
  },
  {
    id: PAPER_PALETTE.MIDNIGHT,
    label: 'Trời đêm',
    topHex: '#1a2748',
    bottomHex: '#0f1830',
    inkHex: '#fff5df',
    mutedHex: '#b8c4de',
    borderHex: '#c99c4e',
    ruleHex: '#32446d',
    isDark: true
  }
] as const

export const CARD_SIDE_OPTIONS: readonly { readonly id: CardSide; readonly label: string }[] = [
  { id: CARD_SIDE.FRONT, label: 'Mặt trước' },
  { id: CARD_SIDE.BACK, label: 'Mặt sau' }
] as const

export const INITIAL_BASKET_NOTES: readonly BasketNoteItem[] = [
  {
    id: 'seed-1',
    text: 'Sáng nay gió mát, bước ra ban công thấy chậu hoa nhỏ vừa nở nụ đầu tiên.',
    moodLabel: 'Bình an',
    dateLabel: '30/12',
    origin: BASKET_NOTE_ORIGIN.GRATITUDE
  },
  {
    id: 'seed-2',
    text: 'Mẹ nấu nồi canh chua nóng hổi đúng món mình thèm suốt cả tuần.',
    moodLabel: 'Vui vẻ',
    dateLabel: '29/12',
    origin: BASKET_NOTE_ORIGIN.GRATITUDE
  },
  {
    id: 'seed-3',
    text: 'Xin cho gia đình luôn bình an, khỏe mạnh và giữ mãi tiếng cười bên nhau.',
    moodLabel: 'Bình an',
    dateLabel: '28/12',
    origin: BASKET_NOTE_ORIGIN.PRAYER
  }
] as const

export const HERO_HIGHLIGHTS: readonly { readonly id: string; readonly label: string; readonly value: string }[] = [
  { id: 'hl-guest', label: 'Chế độ khách', value: 'Viết ngay' },
  { id: 'hl-dual', label: 'Trong một giỏ', value: 'Cảm tạ & Cầu nguyện' },
  { id: 'hl-calm', label: 'Không gian riêng', value: 'Không ồn ào' }
] as const

export const PREVIEW_TOUR: readonly Screen[] = [
  'home',
  'gratitude',
  'memory',
  'past',
  'journey',
  'basket',
  'writer',
  'prayer',
  'answer'
] as const

export const TOAST_MESSAGES = {
  STAR_DROPPED: 'Một ngôi sao biết ơn vừa đáp xuống chiếc giỏ mây',
  NOTE_SENT: 'Đã gấp điều cảm tạ thành sao sáng thả vào giỏ',
  WISH_RELEASED: 'Một chiếc đèn trời vừa bay lên bầu trời cực quang',
  MEMORY_CYCLED: 'Đã xoay sang mẩu ký ức tiếp theo',
  CARD_SAVED: 'Đã lưu vé lưu niệm Grati Memo về máy',
  LAMB_PATTED: 'Bé cừu khẽ vẫy tai chào bạn giữa biển mây'
} as const

export const ALTERNATE_LINKS: readonly { readonly href: string; readonly label: string }[] = [
  { href: '/D', label: 'Bản D' },
  { href: '/DHelium', label: 'Helium' },
  { href: '/DHelium1', label: 'Hành tinh' },
  { href: '/DHelium2', label: 'Thiên văn' },
  { href: '/DHelium3', label: 'Nhà kính' }
] as const

export const SEAL_THEME_MAP: Record<SealTheme, SealThemeConfig> = {
  [SEAL_THEME.DAISY]: SEAL_THEMES[0],
  [SEAL_THEME.STAR]: SEAL_THEMES[1],
  [SEAL_THEME.CLOUD]: SEAL_THEMES[2]
}

export const PAPER_PALETTE_MAP: Record<PaperPalette, PaperPaletteConfig> = {
  [PAPER_PALETTE.IVORY]: PAPER_PALETTES[0],
  [PAPER_PALETTE.SKY]: PAPER_PALETTES[1],
  [PAPER_PALETTE.MIDNIGHT]: PAPER_PALETTES[2]
}
