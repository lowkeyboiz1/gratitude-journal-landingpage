import { screens, type Screen } from '@landingpage/app/content'

export const BRAND_NAME = 'Grati Memo' as const
export const DEFAULT_APP_URL = 'https://gratimemo.app' as const
export const KEEPSAKE_FILENAME = 'grati-memo-sanctuary-keepsake.png' as const
export const MAX_DRAFT_LENGTH = 160
export const MAX_BASKET_STARS = 30
export const INITIAL_STAR_COUNT = 6

export const STAGE_STATUS = {
  IDLE: 'idle',
  LIVE: 'live',
  STATIC: 'static'
} as const

export type StageStatus = (typeof STAGE_STATUS)[keyof typeof STAGE_STATUS]

export const CHAPTER_ID = {
  BASKET: 'gio-cam-ta',
  WRITING: 'viet-cam-ta',
  MEMORIES: 'hop-nhac-ky-uc',
  WATERFALL: 'vuon-thac-ngoc',
  LANTERNS: 'ben-den-troi',
  KEEPSAKE: 'xuong-luu-giu'
} as const

export type ChapterId = (typeof CHAPTER_ID)[keyof typeof CHAPTER_ID]

export const FAQ_SECTION_ID = 'h4-faq' as const

export const PANEL_SIDE = {
  LEFT: 'left',
  RIGHT: 'right'
} as const

export type PanelSide = (typeof PANEL_SIDE)[keyof typeof PANEL_SIDE]

export const ATMOSPHERE_MODE = {
  AUTO: 'auto',
  JADE_MORNING: 'jade_morning',
  CORAL_DUSK: 'coral_dusk',
  STARLIGHT_LAGOON: 'starlight_lagoon'
} as const

export type AtmosphereMode = (typeof ATMOSPHERE_MODE)[keyof typeof ATMOSPHERE_MODE]

export const MOOD_WEATHER_ID = {
  SUNBURST: 'sunburst',
  JADE_BREEZE: 'jade_breeze',
  WARM_CLOUD: 'warm_cloud',
  AMBER_TWILIGHT: 'amber_twilight',
  COMFORT_RAIN: 'comfort_rain'
} as const

export type MoodWeatherId = (typeof MOOD_WEATHER_ID)[keyof typeof MOOD_WEATHER_ID]

export const GARDEN_SPECIES = {
  SUNFLOWER: 'sunflower',
  DAISY: 'daisy',
  TULIP: 'tulip'
} as const

export type GardenSpecies = (typeof GARDEN_SPECIES)[keyof typeof GARDEN_SPECIES]

export const SEAL_THEME = {
  DAISY: 'daisy',
  STAR: 'star',
  CLOUD: 'cloud'
} as const

export type SealTheme = (typeof SEAL_THEME)[keyof typeof SEAL_THEME]

export const PAPER_PALETTE = {
  ALABASTER: 'alabaster',
  JADE_SILK: 'jade_silk',
  MIDNIGHT_GOLD: 'midnight_gold'
} as const

export type PaperPalette = (typeof PAPER_PALETTE)[keyof typeof PAPER_PALETTE]

export const CARD_SIDE = {
  FRONT: 'front',
  BACK: 'back'
} as const

export type CardSide = (typeof CARD_SIDE)[keyof typeof CARD_SIDE]

export const INTERACTIVE_TARGET = {
  NONE: 'none',
  BASKET: 'basket',
  LAMB: 'lamb',
  JOURNAL: 'journal',
  MEMORY_CARD: 'memory_card',
  PHONE: 'phone',
  WATERFALL: 'waterfall',
  LANTERN_PIER: 'lantern_pier',
  KEEPSAKE_CARD: 'keepsake_card'
} as const

export type InteractiveTarget = (typeof INTERACTIVE_TARGET)[keyof typeof INTERACTIVE_TARGET]

export const TOAST_KIND = {
  STAR_DROPPED: 'star_dropped',
  NOTE_SENT: 'note_sent',
  LAMB_GREETED: 'lamb_greeted',
  MEMORY_FOCUSED: 'memory_focused',
  WATERFALL_MISTED: 'waterfall_misted',
  LANTERN_LAUNCHED: 'lantern_launched',
  KEEPSAKE_SAVED: 'keepsake_saved',
  FREE_ORBIT_ON: 'free_orbit_on',
  FREE_ORBIT_OFF: 'free_orbit_off'
} as const

export type ToastKind = (typeof TOAST_KIND)[keyof typeof TOAST_KIND]

export const TOAST_MESSAGES: Record<ToastKind, string> = {
  [TOAST_KIND.STAR_DROPPED]: 'Một ngôi sao vàng vừa ngân vang và tỏa sóng trên mặt hồ ngọc',
  [TOAST_KIND.NOTE_SENT]: 'Lời cảm tạ đã hóa thành ngôi sao bay qua cầu gỗ vào giỏ',
  [TOAST_KIND.LAMB_GREETED]: 'Bé cừu bông khẽ nghiêng đầu vẫy tai chào bạn',
  [TOAST_KIND.MEMORY_FOCUSED]: 'Vòng hộp nhạc vừa xoay sang mẩu ký ức tiếp theo',
  [TOAST_KIND.WATERFALL_MISTED]: 'Làn sương ánh sáng vừa đánh thức ba tầng hoa bên thác ngọc',
  [TOAST_KIND.LANTERN_LAUNCHED]: 'Ngọn đèn trời mang lời cầu nguyện vừa bay lên bầu trời sao',
  [TOAST_KIND.KEEPSAKE_SAVED]: 'Đã lưu tấm thẻ cảm tạ độ phân giải cao về thiết bị',
  [TOAST_KIND.FREE_ORBIT_ON]: 'Khám phá 360° · Kéo để xoay quanh đảo, cuộn để thu phóng và chạm vào từng vật thể',
  [TOAST_KIND.FREE_ORBIT_OFF]: 'Đã quay lại hành trình cuộn theo từng chương'
}

export interface ChapterSpec {
  readonly id: ChapterId
  readonly code: string
  readonly label: string
  readonly eyebrow: string
  readonly side: PanelSide
  readonly defaultAtmosphere: Exclude<AtmosphereMode, typeof ATMOSPHERE_MODE.AUTO>
}

export const CHAPTER_STOPS: readonly ChapterSpec[] = [
  {
    id: CHAPTER_ID.BASKET,
    code: '01',
    label: 'Giỏ cảm tạ',
    eyebrow: 'Quảng trường hồ ngọc',
    side: PANEL_SIDE.LEFT,
    defaultAtmosphere: ATMOSPHERE_MODE.JADE_MORNING
  },
  {
    id: CHAPTER_ID.WRITING,
    code: '02',
    label: 'Viết cảm tạ',
    eyebrow: 'Trạm gỗ hinoki',
    side: PANEL_SIDE.RIGHT,
    defaultAtmosphere: ATMOSPHERE_MODE.JADE_MORNING
  },
  {
    id: CHAPTER_ID.MEMORIES,
    code: '03',
    label: 'Ký ức',
    eyebrow: 'Hộp nhạc thời gian',
    side: PANEL_SIDE.LEFT,
    defaultAtmosphere: ATMOSPHERE_MODE.JADE_MORNING
  },
  {
    id: CHAPTER_ID.WATERFALL,
    code: '04',
    label: 'Vườn thác',
    eyebrow: 'Thềm hoa ba tầng',
    side: PANEL_SIDE.RIGHT,
    defaultAtmosphere: ATMOSPHERE_MODE.CORAL_DUSK
  },
  {
    id: CHAPTER_ID.LANTERNS,
    code: '05',
    label: 'Đêm sao',
    eyebrow: 'Bến đèn trời phát quang',
    side: PANEL_SIDE.LEFT,
    defaultAtmosphere: ATMOSPHERE_MODE.STARLIGHT_LAGOON
  },
  {
    id: CHAPTER_ID.KEEPSAKE,
    code: '06',
    label: 'Lưu giữ',
    eyebrow: 'Xưởng thẻ bình minh',
    side: PANEL_SIDE.RIGHT,
    defaultAtmosphere: ATMOSPHERE_MODE.CORAL_DUSK
  }
] as const

export const TOTAL_CHAPTERS = CHAPTER_STOPS.length

export interface AtmosphereVisual {
  readonly id: Exclude<AtmosphereMode, typeof ATMOSPHERE_MODE.AUTO>
  readonly label: string
  readonly skyZenith: string
  readonly skyMid: string
  readonly skyHorizon: string
  readonly skyNadir: string
  readonly sunColor: string
  readonly sunDir: readonly [number, number, number]
  readonly fogColor: string
  readonly fogDensity: number
  readonly waterShallow: string
  readonly waterDeep: string
  readonly waterSpecular: string
  readonly keyColor: string
  readonly keyIntensity: number
  readonly rimColor: string
  readonly rimIntensity: number
  readonly hemiSky: string
  readonly hemiGround: string
  readonly hemiIntensity: number
  readonly envIntensity: number
  readonly bloomStrength: number
  readonly exposure: number
  readonly starOpacity: number
  readonly fireflyOpacity: number
  readonly godRayOpacity: number
  readonly cloudTint: string
  readonly uiTone: 'light' | 'dusk' | 'dark'
}

export const ATMOSPHERE_VISUALS: Record<Exclude<AtmosphereMode, typeof ATMOSPHERE_MODE.AUTO>, AtmosphereVisual> = {
  [ATMOSPHERE_MODE.JADE_MORNING]: {
    id: ATMOSPHERE_MODE.JADE_MORNING,
    label: 'Nắng ngọc',
    skyZenith: '#3b8fb8',
    skyMid: '#8ad3dc',
    skyHorizon: '#fff1d6',
    skyNadir: '#5fb6ba',
    sunColor: '#fff5d8',
    sunDir: [-0.54, 0.56, -0.63],
    fogColor: '#bfe2e2',
    fogDensity: 0.0078,
    waterShallow: '#38c7be',
    waterDeep: '#096775',
    waterSpecular: '#fff6da',
    keyColor: '#fff0ce',
    keyIntensity: 2.05,
    rimColor: '#86eee5',
    rimIntensity: 0.92,
    hemiSky: '#d8f3ff',
    hemiGround: '#d4b084',
    hemiIntensity: 0.88,
    envIntensity: 0.52,
    bloomStrength: 0.16,
    exposure: 0.98,
    starOpacity: 0.0,
    fireflyOpacity: 0.28,
    godRayOpacity: 0.26,
    cloudTint: '#fff9ef',
    uiTone: 'light'
  },
  [ATMOSPHERE_MODE.CORAL_DUSK]: {
    id: ATMOSPHERE_MODE.CORAL_DUSK,
    label: 'Hoàng hôn',
    skyZenith: '#2c4875',
    skyMid: '#c47b78',
    skyHorizon: '#ffd29d',
    skyNadir: '#2c4f69',
    sunColor: '#ffd48a',
    sunDir: [-0.72, 0.24, -0.65],
    fogColor: '#dfa792',
    fogDensity: 0.0092,
    waterShallow: '#328b94',
    waterDeep: '#142f4d',
    waterSpecular: '#ffce80',
    keyColor: '#ffc273',
    keyIntensity: 1.95,
    rimColor: '#ff9687',
    rimIntensity: 1.12,
    hemiSky: '#ffccb0',
    hemiGround: '#543c44',
    hemiIntensity: 0.78,
    envIntensity: 0.44,
    bloomStrength: 0.24,
    exposure: 0.98,
    starOpacity: 0.28,
    fireflyOpacity: 0.68,
    godRayOpacity: 0.34,
    cloudTint: '#ffe0c4',
    uiTone: 'dusk'
  },
  [ATMOSPHERE_MODE.STARLIGHT_LAGOON]: {
    id: ATMOSPHERE_MODE.STARLIGHT_LAGOON,
    label: 'Đêm sao',
    skyZenith: '#050c24',
    skyMid: '#0e2348',
    skyHorizon: '#1d4468',
    skyNadir: '#050c1e',
    sunColor: '#dceeff',
    sunDir: [0.46, 0.48, -0.74],
    fogColor: '#0b1b36',
    fogDensity: 0.0105,
    waterShallow: '#13576b',
    waterDeep: '#041022',
    waterSpecular: '#ffe09c',
    keyColor: '#8ec4ff',
    keyIntensity: 1.18,
    rimColor: '#ffd37d',
    rimIntensity: 1.38,
    hemiSky: '#3b649c',
    hemiGround: '#1a2438',
    hemiIntensity: 0.54,
    envIntensity: 0.28,
    bloomStrength: 0.42,
    exposure: 0.98,
    starOpacity: 1.0,
    fireflyOpacity: 1.0,
    godRayOpacity: 0.0,
    cloudTint: '#2b4770',
    uiTone: 'dark'
  }
}

export interface AtmosphereChoice {
  readonly id: AtmosphereMode
  readonly label: string
}

export const ATMOSPHERE_CHOICES: readonly AtmosphereChoice[] = [
  { id: ATMOSPHERE_MODE.AUTO, label: 'Tự động' },
  { id: ATMOSPHERE_MODE.JADE_MORNING, label: 'Nắng ngọc' },
  { id: ATMOSPHERE_MODE.CORAL_DUSK, label: 'Hoàng hôn' },
  { id: ATMOSPHERE_MODE.STARLIGHT_LAGOON, label: 'Đêm sao' }
] as const

export interface MoodWeatherMeta {
  readonly id: MoodWeatherId
  readonly weatherLabel: string
  readonly prismColor: string
  readonly glowColor: string
  readonly tintHex: string
}

export const MOOD_WEATHER_META: readonly MoodWeatherMeta[] = [
  {
    id: MOOD_WEATHER_ID.SUNBURST,
    weatherLabel: 'Nắng sớm',
    prismColor: '#ffca4b',
    glowColor: '#ffe38f',
    tintHex: '#f59e0b'
  },
  {
    id: MOOD_WEATHER_ID.JADE_BREEZE,
    weatherLabel: 'Gió ngọc',
    prismColor: '#3ec7b8',
    glowColor: '#9af2e5',
    tintHex: '#0d9488'
  },
  {
    id: MOOD_WEATHER_ID.WARM_CLOUD,
    weatherLabel: 'Mây ấm',
    prismColor: '#f4a962',
    glowColor: '#ffdcb4',
    tintHex: '#d97706'
  },
  {
    id: MOOD_WEATHER_ID.AMBER_TWILIGHT,
    weatherLabel: 'Chiều dịu',
    prismColor: '#e28479',
    glowColor: '#ffc2b5',
    tintHex: '#c26058'
  },
  {
    id: MOOD_WEATHER_ID.COMFORT_RAIN,
    weatherLabel: 'Mưa êm',
    prismColor: '#76b4ea',
    glowColor: '#bfe2ff',
    tintHex: '#3b82f6'
  }
] as const

export interface BasketNoteItem {
  readonly id: string
  readonly text: string
  readonly mood: string
  readonly dateLabel: string
}

export const INITIAL_BASKET_NOTES: readonly BasketNoteItem[] = [
  {
    id: 'note-1',
    text: 'Cả nhà ngồi ăn bữa cơm tối đủ mặt, nghe mẹ kể chuyện hồi nhỏ mà ai cũng cười.',
    mood: 'Bình an',
    dateLabel: 'Hôm nay · 20:15'
  },
  {
    id: 'note-2',
    text: 'Sáng nay trời se lạnh, vừa mở cửa đã thấy nắng chiếu lên chậu hoa cúc ngoài hiên.',
    mood: 'Vui vẻ',
    dateLabel: 'Hôm qua · 07:40'
  },
  {
    id: 'note-3',
    text: 'Cô bán cà phê quen vẫn nhớ mình uống ít đường, còn tặng thêm một nụ cười rất ấm.',
    mood: 'Bình thường',
    dateLabel: '28 Thg 12'
  },
  {
    id: 'note-4',
    text: 'Hôm nay công việc kéo dài nhưng anh đón về sớm, tự dưng thấy lòng nhẹ hẳn đi.',
    mood: 'Mệt mỏi',
    dateLabel: '27 Thg 12'
  },
  {
    id: 'note-5',
    text: 'Cảm ơn vì sau những ngày chông chênh, mình vẫn còn một nơi yên bình để viết ra lòng mình.',
    mood: 'Bình an',
    dateLabel: '26 Thg 12'
  },
  {
    id: 'note-6',
    text: 'Tiếng mưa ngoài cửa sổ và tách trà gừng nóng giúp buổi tối chậm lại thật dễ chịu.',
    mood: 'Buồn',
    dateLabel: '25 Thg 12'
  }
] as const

export const QUICK_GRATITUDE_CHIPS: readonly string[] = [
  'Bữa cơm nóng bên gia đình tối nay',
  'Một tin nhắn hỏi thăm đúng lúc mệt mỏi',
  'Ánh nắng sáng chiếu qua ô cửa sổ',
  'Mình đã kiên nhẫn đi trọn một ngày dài'
] as const

export interface MemorySlipItem {
  readonly id: string
  readonly dateLabel: string
  readonly moodLabel: string
  readonly title: string
  readonly excerpt: string
  readonly accent: string
  readonly screen: Screen
}

export const MEMORY_SLIPS: readonly MemorySlipItem[] = [
  {
    id: 'mem-1',
    dateLabel: '30 Thg 12',
    moodLabel: 'Bình an',
    title: 'Bữa cơm tối đủ mặt',
    excerpt: 'Cả nhà quây quần bên mâm cơm nóng, chẳng ai phải vội đi đâu.',
    accent: '#0f8c83',
    screen: 'memory'
  },
  {
    id: 'mem-2',
    dateLabel: '24 Thg 12',
    moodLabel: 'Vui vẻ',
    title: 'Buổi sáng nắng trong',
    excerpt: 'Đạp xe ngang công viên, gió mát và mùi hoa sữa thoang thoảng.',
    accent: '#d4871f',
    screen: 'past'
  },
  {
    id: 'mem-3',
    dateLabel: '18 Thg 12',
    moodLabel: 'Bình thường',
    title: 'Quán quen góc phố',
    excerpt: 'Vẫn chỗ ngồi sát cửa kính, tách trà ấm và vài dòng viết vội.',
    accent: '#3b7ea1',
    screen: 'journey'
  },
  {
    id: 'mem-4',
    dateLabel: '12 Thg 12',
    moodLabel: 'Mệt mỏi',
    title: 'Chuyến xe về sớm',
    excerpt: 'Một ngày dài khép lại bằng cái ôm và lời hỏi han dịu dàng.',
    accent: '#bf6858',
    screen: 'gratitude'
  },
  {
    id: 'mem-5',
    dateLabel: '05 Thg 12',
    moodLabel: 'Bình an',
    title: 'Lời cầu nguyện được nhậm',
    excerpt: 'Điều mình ấp ủ suốt mấy tháng nay cuối cùng đã nở hoa trọn vẹn.',
    accent: '#2c8a72',
    screen: 'answer'
  },
  {
    id: 'mem-6',
    dateLabel: '01 Thg 12',
    moodLabel: 'Vui vẻ',
    title: 'Khởi đầu tháng mới',
    excerpt: 'Giữ lại một ngôi sao nhỏ cho mỗi ngày bình dị đi qua.',
    accent: '#c78c28',
    screen: 'home'
  }
] as const

export interface GardenSpeciesOption {
  readonly id: GardenSpecies
  readonly label: string
  readonly detail: string
  readonly swatch: string
}

export const GARDEN_SPECIES_OPTIONS: readonly GardenSpeciesOption[] = [
  {
    id: GARDEN_SPECIES.SUNFLOWER,
    label: 'Hướng dương',
    detail: 'Nở rực theo mỗi chuỗi ngày biết ơn liên tiếp',
    swatch: '#eab308'
  },
  {
    id: GARDEN_SPECIES.DAISY,
    label: 'Cúc họa mi',
    detail: 'Cánh trắng nhụy vàng thanh khiết bên dòng thác',
    swatch: '#f5f0e4'
  },
  {
    id: GARDEN_SPECIES.TULIP,
    label: 'Tulip san hô',
    detail: 'Sắc san hô dịu ấm mang hơi thở mùa xuân',
    swatch: '#f0746c'
  }
] as const

export interface TerraceLevelSpec {
  readonly index: number
  readonly name: string
  readonly unlockLabel: string
}

export const TERRACE_LEVELS: readonly TerraceLevelSpec[] = [
  { index: 0, name: 'Thềm Suối Ngọc', unlockLabel: 'Tầng 1 · Bắt đầu gieo hạt' },
  { index: 1, name: 'Thềm Sương Mai', unlockLabel: 'Tầng 2 · Nở hoa đều đặn' },
  { index: 2, name: 'Đỉnh Thác Ánh Kim', unlockLabel: 'Tầng 3 · Khu vườn trọn vẹn' }
] as const

export interface PrayerStepItem {
  readonly id: string
  readonly code: string
  readonly title: string
  readonly quote: string
  readonly screen: Screen
}

export const PRAYER_STEPS: readonly PrayerStepItem[] = [
  {
    id: 'pray-write',
    code: '01',
    title: 'Viết lời cầu nguyện',
    quote: '“Xin cho gia đình con luôn bình an và có thêm nhiều bữa cơm sum vầy.”',
    screen: 'writer'
  },
  {
    id: 'pray-basket',
    code: '02',
    title: 'Đặt vào giỏ riêng',
    quote: 'Sắp xếp gọn gàng theo từng thư mục Gia đình, Sức khỏe, Công việc.',
    screen: 'basket'
  },
  {
    id: 'pray-progress',
    code: '03',
    title: 'Ghi thêm diễn tiến',
    quote: '“Anh Hai vừa gọi báo tin vui, tối nay cả nhà sẽ sum họp đông đủ.”',
    screen: 'prayer'
  },
  {
    id: 'pray-answered',
    code: '04',
    title: 'Đánh dấu đã nhậm lời',
    quote: 'Hóa thành ánh vàng cảm tạ và tự động lưu vào phần Biết ơn hôm nay.',
    screen: 'answer'
  }
] as const

export interface SealOption {
  readonly id: SealTheme
  readonly label: string
  readonly waxHex: string
}

export const SEAL_OPTIONS: readonly SealOption[] = [
  { id: SEAL_THEME.DAISY, label: 'Cúc họa mi', waxHex: '#d98a2b' },
  { id: SEAL_THEME.STAR, label: 'Ngôi sao vàng', waxHex: '#c87324' },
  { id: SEAL_THEME.CLOUD, label: 'Đám mây êm', waxHex: '#1c8582' }
] as const

export interface PaperPaletteSpec {
  readonly id: PaperPalette
  readonly label: string
  readonly bgHex: string
  readonly borderHex: string
  readonly inkHex: string
  readonly mutedHex: string
  readonly accentHex: string
}

export const PAPER_PALETTE_LIST: readonly PaperPaletteSpec[] = [
  {
    id: PAPER_PALETTE.ALABASTER,
    label: 'Sứ trắng nắng',
    bgHex: '#fffaf0',
    borderHex: '#d8b67b',
    inkHex: '#251c14',
    mutedHex: '#6c5a46',
    accentHex: '#b46a18'
  },
  {
    id: PAPER_PALETTE.JADE_SILK,
    label: 'Lụa ngọc bích',
    bgHex: '#ebf8f5',
    borderHex: '#5caea5',
    inkHex: '#123331',
    mutedHex: '#466c69',
    accentHex: '#0d7a73'
  },
  {
    id: PAPER_PALETTE.MIDNIGHT_GOLD,
    label: 'Nhung đêm sao',
    bgHex: '#0f1e3a',
    borderHex: '#e6b85c',
    inkHex: '#fff6e3',
    mutedHex: '#b4c6e0',
    accentHex: '#f6c860'
  }
] as const

export const PAPER_PALETTE_MAP: Record<PaperPalette, PaperPaletteSpec> = {
  [PAPER_PALETTE.ALABASTER]: PAPER_PALETTE_LIST[0],
  [PAPER_PALETTE.JADE_SILK]: PAPER_PALETTE_LIST[1],
  [PAPER_PALETTE.MIDNIGHT_GOLD]: PAPER_PALETTE_LIST[2]
}

export const HERO_PILLARS: readonly { readonly title: string; readonly detail: string }[] = [
  { title: 'Chạm trực tiếp 3D', detail: 'Bấm vào giỏ mây để thả sao & tạo sóng hồ ngọc' },
  { title: 'Nhật ký & Vườn thác', detail: 'Lời cảm tạ bay qua cầu gỗ vào giỏ theo thời gian thực' },
  { title: 'Đèn trời đêm sao', detail: 'Gửi lời cầu nguyện và lưu thẻ cảm tạ PNG sắc nét' }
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

export const ALTERNATE_LINKS: readonly { readonly href: string; readonly label: string }[] = [
  { href: '/D', label: 'Bản D' },
  { href: '/DHelium', label: 'Bản DHelium' },
  { href: '/DHelium1', label: 'Bản DHelium1' },
  { href: '/DHelium2', label: 'Bản DHelium2' },
  { href: '/DHelium3', label: 'Bản DHelium3' },
  { href: '/', label: 'Trang gốc' }
] as const

export const screenTitle = (screen: Screen): string => screens[screen].title
