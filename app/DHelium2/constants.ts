import { screens, type Screen } from '@landingpage/app/content'

export const BRAND_LABEL = 'Grati Memo' as const

export const STAGE_STATUS = {
  IDLE: 'idle',
  LIVE: 'live',
  STATIC: 'static'
} as const

export type StageStatus = (typeof STAGE_STATUS)[keyof typeof STAGE_STATUS]

export const ACT_ID = {
  ORRERY: 'dai-thien-van',
  PRISM: 'cam-ta',
  GALLERY: 'ky-uc',
  TERRARIUM: 'vuon-ba-tang',
  HORIZON: 'dem-sao',
  ATELIER: 'luu-giu'
} as const

export type ActId = (typeof ACT_ID)[keyof typeof ACT_ID]

export const FAQ_SECTION_ID = 'dh2-faq'

export const ATMOSPHERE_MODE = {
  AMBER_DUSK: 'amber_dusk',
  AURORA_NIGHT: 'aurora_night',
  PEARL_DAWN: 'pearl_dawn'
} as const

export type AtmosphereMode = (typeof ATMOSPHERE_MODE)[keyof typeof ATMOSPHERE_MODE]

export interface AtmospherePreset {
  readonly id: AtmosphereMode
  readonly label: string
  readonly skyZenith: string
  readonly skyHorizon: string
  readonly skyNadir: string
  readonly fogColor: string
  readonly fogDensity: number
  readonly keyColor: string
  readonly keyIntensity: number
  readonly keyPos: readonly [number, number, number]
  readonly rimColor: string
  readonly rimIntensity: number
  readonly hemiSky: string
  readonly hemiGround: string
  readonly hemiIntensity: number
  readonly sunGlow: string
  readonly auroraStrength: number
  readonly starVisibility: number
  readonly bloomStrength: number
  readonly exposure: number
  readonly waterDeep: string
  readonly waterGlow: string
  readonly isLightUi: boolean
}

export const ATMOSPHERE_PRESETS: readonly AtmospherePreset[] = [
  {
    id: ATMOSPHERE_MODE.AMBER_DUSK,
    label: 'Hổ phách',
    skyZenith: '#04091d',
    skyHorizon: '#1d1b3b',
    skyNadir: '#040713',
    fogColor: '#090f24',
    fogDensity: 0.0105,
    keyColor: '#ffd699',
    keyIntensity: 1.85,
    keyPos: [-14, 18, 16],
    rimColor: '#7eb6ff',
    rimIntensity: 1.15,
    hemiSky: '#526ca8',
    hemiGround: '#241812',
    hemiIntensity: 0.58,
    sunGlow: '#f2983d',
    auroraStrength: 0.34,
    starVisibility: 0.92,
    bloomStrength: 0.22,
    exposure: 0.96,
    waterDeep: '#040a1c',
    waterGlow: '#e09638',
    isLightUi: false
  },
  {
    id: ATMOSPHERE_MODE.AURORA_NIGHT,
    label: 'Cực quang',
    skyZenith: '#020612',
    skyHorizon: '#0b203f',
    skyNadir: '#02040b',
    fogColor: '#050e20',
    fogDensity: 0.011,
    keyColor: '#b8dcff',
    keyIntensity: 1.45,
    keyPos: [12, 20, -10],
    rimColor: '#4be0b8',
    rimIntensity: 1.25,
    hemiSky: '#2f5f8f',
    hemiGround: '#111626',
    hemiIntensity: 0.56,
    sunGlow: '#52e6bc',
    auroraStrength: 0.95,
    starVisibility: 1.0,
    bloomStrength: 0.26,
    exposure: 0.94,
    waterDeep: '#030a18',
    waterGlow: '#48cfa9',
    isLightUi: false
  },
  {
    id: ATMOSPHERE_MODE.PEARL_DAWN,
    label: 'Sương mai',
    skyZenith: '#1e355c',
    skyHorizon: '#b97e70',
    skyNadir: '#1a2238',
    fogColor: '#3e3952',
    fogDensity: 0.0095,
    keyColor: '#ffe9c6',
    keyIntensity: 1.95,
    keyPos: [-16, 14, 18],
    rimColor: '#ffc9a6',
    rimIntensity: 1.05,
    hemiSky: '#b7c8f2',
    hemiGround: '#4a3b34',
    hemiIntensity: 0.78,
    sunGlow: '#f2c184',
    auroraStrength: 0.06,
    starVisibility: 0.35,
    bloomStrength: 0.16,
    exposure: 0.9,
    waterDeep: '#132542',
    waterGlow: '#e5b880',
    isLightUi: false
  }
] as const

export const ATMOSPHERE_MAP: Record<AtmosphereMode, AtmospherePreset> = {
  [ATMOSPHERE_MODE.AMBER_DUSK]: ATMOSPHERE_PRESETS[0],
  [ATMOSPHERE_MODE.AURORA_NIGHT]: ATMOSPHERE_PRESETS[1],
  [ATMOSPHERE_MODE.PEARL_DAWN]: ATMOSPHERE_PRESETS[2]
}

export const MOOD_THEME = {
  JOY: 'joy',
  PEACE: 'peace',
  CALM: 'calm',
  TIRED: 'tired',
  SAD: 'sad'
} as const

export type MoodTheme = (typeof MOOD_THEME)[keyof typeof MOOD_THEME]

export const MOOD_COLORS: readonly {
  readonly id: MoodTheme
  readonly coreHex: string
  readonly glowHex: string
  readonly rimHex: string
}[] = [
  { id: MOOD_THEME.JOY, coreHex: '#ffcb56', glowHex: '#ff9f2e', rimHex: '#ffe9a8' },
  { id: MOOD_THEME.PEACE, coreHex: '#63d9b5', glowHex: '#2e9f88', rimHex: '#bdf7e5' },
  { id: MOOD_THEME.CALM, coreHex: '#dfd4c0', glowHex: '#b3a38a', rimHex: '#fff9ed' },
  { id: MOOD_THEME.TIRED, coreHex: '#c699eb', glowHex: '#8a5fc4', rimHex: '#ecd9ff' },
  { id: MOOD_THEME.SAD, coreHex: '#6ba4f0', glowHex: '#3566ba', rimHex: '#c4deff' }
] as const

export const RIBBON_THEME = {
  HONEY: 'honey',
  SAGE: 'sage',
  NIGHT: 'night'
} as const

export type RibbonTheme = (typeof RIBBON_THEME)[keyof typeof RIBBON_THEME]

export interface RibbonPalette {
  readonly id: RibbonTheme
  readonly label: string
  readonly accentHex: string
  readonly cardBgTop: string
  readonly cardBgBottom: string
  readonly foilHex: string
  readonly inkHex: string
  readonly mutedHex: string
  readonly checkPrimary: string
  readonly checkSoft: string
  readonly checkBase: string
  readonly swatchClass: string
}

export const RIBBON_PALETTES: readonly RibbonPalette[] = [
  {
    id: RIBBON_THEME.HONEY,
    label: 'Nắng vàng',
    accentHex: '#f5b841',
    cardBgTop: '#f3e7cf',
    cardBgBottom: '#e5cb98',
    foilHex: '#9e6816',
    inkHex: '#1c120a',
    mutedHex: '#594430',
    checkPrimary: '#df9d28',
    checkSoft: '#edd08c',
    checkBase: '#f7efd8',
    swatchClass: 'dh2-swatch-honey'
  },
  {
    id: RIBBON_THEME.SAGE,
    label: 'Ngọc rêu',
    accentHex: '#62c28e',
    cardBgTop: '#f4fbf7',
    cardBgBottom: '#d7eee2',
    foilHex: '#3f8a65',
    inkHex: '#12261c',
    mutedHex: '#466857',
    checkPrimary: '#529b73',
    checkSoft: '#b2ddc4',
    checkBase: '#f7fcf9',
    swatchClass: 'dh2-swatch-sage'
  },
  {
    id: RIBBON_THEME.NIGHT,
    label: 'Đêm sao',
    accentHex: '#ffd878',
    cardBgTop: '#0b1833',
    cardBgBottom: '#162c56',
    foilHex: '#f1c264',
    inkHex: '#fff8ea',
    mutedHex: '#bccbe3',
    checkPrimary: '#1d3a6b',
    checkSoft: '#597db0',
    checkBase: '#e4ecf7',
    swatchClass: 'dh2-swatch-night'
  }
] as const

export const RIBBON_PALETTE_MAP: Record<RibbonTheme, RibbonPalette> = {
  [RIBBON_THEME.HONEY]: RIBBON_PALETTES[0],
  [RIBBON_THEME.SAGE]: RIBBON_PALETTES[1],
  [RIBBON_THEME.NIGHT]: RIBBON_PALETTES[2]
}

export const CARD_SIDE = {
  MESSAGE: 'message',
  COVER: 'cover'
} as const

export type CardSide = (typeof CARD_SIDE)[keyof typeof CARD_SIDE]

export const CARD_SIDE_OPTIONS: readonly { readonly id: CardSide; readonly label: string }[] = [
  { id: CARD_SIDE.MESSAGE, label: 'Lời nhắn' },
  { id: CARD_SIDE.COVER, label: 'Bìa vàng' }
] as const

export const GARDEN_SPECIES = {
  SUNFLOWER: 'sunflower',
  DAISY: 'daisy',
  TULIP: 'tulip'
} as const

export type GardenSpecies = (typeof GARDEN_SPECIES)[keyof typeof GARDEN_SPECIES]

export const GARDEN_SPECIES_OPTIONS: readonly {
  readonly id: GardenSpecies
  readonly label: string
  readonly timeLabel: string
  readonly potLabel: string
  readonly accentHex: string
  readonly dotClass: string
}[] = [
  {
    id: GARDEN_SPECIES.SUNFLOWER,
    label: 'Hướng dương',
    timeLabel: '5p',
    potLabel: 'Chậu Hổ Phách',
    accentHex: '#f7b93c',
    dotClass: 'dh2-dot-sunflower'
  },
  {
    id: GARDEN_SPECIES.DAISY,
    label: 'Cúc sương',
    timeLabel: '2p',
    potLabel: 'Chậu Ngọc Trai',
    accentHex: '#7fd6ff',
    dotClass: 'dh2-dot-daisy'
  },
  {
    id: GARDEN_SPECIES.TULIP,
    label: 'Tulip hồng',
    timeLabel: '10p',
    potLabel: 'Chậu Sứ Lam',
    accentHex: '#f28ca6',
    dotClass: 'dh2-dot-tulip'
  }
] as const

export interface TerraceConfig {
  readonly index: number
  readonly label: string
  readonly subtitle: string
  readonly elevation: number
  readonly angleOffset: number
}

export const TERRACE_TIERS: readonly TerraceConfig[] = [
  { index: 0, label: 'Tầng 1', subtitle: 'Thềm Đá Trăng · Gốc cây pha lê', elevation: 0.4, angleOffset: -0.7 },
  { index: 1, label: 'Tầng 2', subtitle: 'Thềm Gió Mây · Thác nước vàng', elevation: 1.9, angleOffset: 0.35 },
  { index: 2, label: 'Tầng 3', subtitle: 'Thềm Vòm Sao · Đài hoa ánh sáng', elevation: 3.4, angleOffset: 1.4 }
] as const

export interface ActStopConfig {
  readonly id: ActId
  readonly code: string
  readonly label: string
  readonly eyebrow: string
  readonly side: 'left' | 'right' | 'center'
}

export const ACT_STOPS: readonly ActStopConfig[] = [
  { id: ACT_ID.ORRERY, code: '01', label: 'Đài thiên văn', eyebrow: 'Grati Memo', side: 'center' },
  { id: ACT_ID.PRISM, code: '02', label: 'Lăng kính cảm tạ', eyebrow: 'Lăng kính cảm xúc', side: 'left' },
  { id: ACT_ID.GALLERY, code: '03', label: 'Thư viện xoắn ốc', eyebrow: 'Ký ức treo không trung', side: 'right' },
  { id: ACT_ID.TERRARIUM, code: '04', label: 'Vườn ba tầng', eyebrow: 'Đài hoa thác ánh sáng', side: 'left' },
  { id: ACT_ID.HORIZON, code: '05', label: 'Hồ đêm sao', eyebrow: 'Cầu nguyện dưới trăng', side: 'right' },
  { id: ACT_ID.ATELIER, code: '06', label: 'Tấm thẻ 3D', eyebrow: 'Lưu giữ kỷ niệm', side: 'left' }
] as const

export const TOTAL_ACTS = ACT_STOPS.length
export const MAX_ACT_INDEX = TOTAL_ACTS - 1

export const MEMORY_ENTRIES: readonly {
  readonly id: string
  readonly dateLabel: string
  readonly moodLabel: string
  readonly quote: string
  readonly accentHex: string
}[] = [
  {
    id: 'mem-1',
    dateLabel: '29 tháng 12',
    moodLabel: 'Bình an',
    quote: 'Tối nay cả nhà ngồi ăn cùng nhau, không ai phải vội đi đâu.',
    accentHex: '#63d9b5'
  },
  {
    id: 'mem-2',
    dateLabel: '24 tháng 12',
    moodLabel: 'Vui vẻ',
    quote: 'Mẹ kể lại chuyện cũ thời nhỏ khiến hai anh em cười mãi không thôi.',
    accentHex: '#ffcb56'
  },
  {
    id: 'mem-3',
    dateLabel: '18 tháng 12',
    moodLabel: 'Bình thường',
    quote: 'Trời se lạnh nhưng quán quen vẫn nhớ đúng ly trà ấm ít đường.',
    accentHex: '#dfd4c0'
  },
  {
    id: 'mem-4',
    dateLabel: '11 tháng 12',
    moodLabel: 'Mệt mỏi',
    quote: 'Một lời hỏi thăm bất ngờ từ bạn cũ đã kéo nhẹ cả buổi chiều dài.',
    accentHex: '#c699eb'
  },
  {
    id: 'mem-5',
    dateLabel: '04 tháng 12',
    moodLabel: 'Bình an',
    quote: 'Cơn mưa ngang hiên vừa tạnh, nắng vàng chiếu xuyên kẽ lá xanh mướt.',
    accentHex: '#63d9b5'
  },
  {
    id: 'mem-6',
    dateLabel: '28 tháng 11',
    moodLabel: 'Buồn',
    quote: 'Dù lòng còn chênh vênh, vẫn thấy yên hơn khi viết ra thành lời.',
    accentHex: '#6ba4f0'
  },
  {
    id: 'mem-7',
    dateLabel: '20 tháng 11',
    moodLabel: 'Vui vẻ',
    quote: 'Xong sớm việc khó trong ngày, tự thưởng một buổi đi bộ lộng gió.',
    accentHex: '#ffcb56'
  }
] as const

export const QUICK_GRATITUDE_CHIPS: readonly string[] = [
  'Bữa cơm ấm đủ mặt cả nhà',
  'Một lời hỏi thăm đúng lúc',
  'Nắng chiều dịu trên ban công',
  'Đi ngủ sớm và lòng nhẹ hơn'
] as const

export const MAX_DRAFT_LENGTH = 160

export const PRAYER_FLOW_STEPS: readonly {
  readonly id: string
  readonly stepNumber: string
  readonly title: string
  readonly body: string
  readonly screen: Screen
}[] = [
  {
    id: 'pray-1',
    stepNumber: 'I',
    title: 'Thắp ngọn nến đầu tiên',
    body: 'Viết ra lời cầu nguyện khi lòng còn nặng và thả xuống mặt hồ tĩnh lặng.',
    screen: 'writer'
  },
  {
    id: 'pray-2',
    stepNumber: 'II',
    title: 'Mở lối sáng trên nước',
    body: 'Cất gọn vào đúng thư mục Gia đình hoặc Sức khỏe để lần sau quay lại.',
    screen: 'basket'
  },
  {
    id: 'pray-3',
    stepNumber: 'III',
    title: 'Ghi thêm diễn tiến',
    body: 'Mỗi tín hiệu nhỏ đều thắp thêm một vòng hào quang quay trên mặt hồ.',
    screen: 'prayer'
  },
  {
    id: 'pray-4',
    stepNumber: 'IV',
    title: 'Thả đèn trời cảm tạ',
    body: 'Đánh dấu đã nhậm lời và gửi đèn trời bay lên bầu trời cực quang.',
    screen: 'answer'
  }
] as const

export const PREVIEW_TOUR: readonly Screen[] = [
  'home',
  'gratitude',
  'journey',
  'past',
  'memory',
  'basket',
  'writer',
  'prayer',
  'answer'
] as const

export const OBSERVATORY_TOAST = {
  STAR_LAUNCHED: 'star_launched',
  MEMORY_FOCUSED: 'memory_focused',
  GARDEN_MISTED: 'garden_misted',
  LANTERN_RELEASED: 'lantern_released',
  KEEPSAKE_SAVED: 'keepsake_saved',
  FREE_EXPLORE: 'free_explore'
} as const

export type ObservatoryToast = (typeof OBSERVATORY_TOAST)[keyof typeof OBSERVATORY_TOAST]

export const TOAST_TEXT_MAP: Record<ObservatoryToast, string> = {
  [OBSERVATORY_TOAST.STAR_LAUNCHED]: 'Ngôi sao đã bay vào vòm pha lê',
  [OBSERVATORY_TOAST.MEMORY_FOCUSED]: 'Đã xoay vòng xoắn ốc ký ức',
  [OBSERVATORY_TOAST.GARDEN_MISTED]: 'Đã tưới sương ánh sáng cho thềm hoa',
  [OBSERVATORY_TOAST.LANTERN_RELEASED]: 'Một ngọn đèn trời vừa bay lên đêm sao',
  [OBSERVATORY_TOAST.KEEPSAKE_SAVED]: 'Đã tải tấm thẻ lưu giữ PNG về máy',
  [OBSERVATORY_TOAST.FREE_EXPLORE]: 'Chế độ xoay 360° · Kéo và cuộn để ngắm toàn cảnh'
}

export const HERO_METRICS: readonly { readonly value: string; readonly label: string }[] = [
  { value: '06', label: 'Không gian 3D' },
  { value: '03', label: 'Tầng vườn hoa' },
  { value: '360°', label: 'Tự do xoay ngắm' }
] as const

export const NAV_LINKS: readonly { readonly id: ActId | typeof FAQ_SECTION_ID; readonly label: string }[] = [
  { id: ACT_ID.PRISM, label: 'Cảm tạ' },
  { id: ACT_ID.GALLERY, label: 'Ký ức' },
  { id: ACT_ID.TERRARIUM, label: 'Vườn hoa' },
  { id: ACT_ID.HORIZON, label: 'Đêm sao' },
  { id: ACT_ID.ATELIER, label: 'Thẻ 3D' },
  { id: FAQ_SECTION_ID, label: 'Hỏi đáp' }
] as const

export const ALTERNATE_VERSIONS: readonly { readonly label: string; readonly href: string }[] = [
  { label: 'Bản DHelium1', href: '/DHelium1' },
  { label: 'Bản DHelium', href: '/DHelium' },
  { label: 'Bản D', href: '/D' },
  { label: 'Bản A', href: '/A' }
] as const

export const KEEPSAKE_FILENAME = 'grati-memo-observatory.png' as const
export const PREVIEW_SCREEN_TITLE = (screen: Screen) => screens[screen].title
export const DEFAULT_APP_URL = 'https://gratimemo.app' as const
