import { screens, type Screen } from '@landingpage/app/content'

export const BRAND_NAME = 'Grati Memo' as const
export const DEFAULT_APP_URL = 'https://gratimemo.app' as const
export const KEEPSAKE_FILENAME = 'grati-memo-the-cam-ta.png' as const
export const MAX_DRAFT_LENGTH = 160
export const MAX_VISIBLE_BASKET_STARS = 24
export const INITIAL_STAR_COUNT = 5

export const STAGE_STATUS = {
  IDLE: 'idle',
  LIVE: 'live',
  STATIC: 'static'
} as const

export type StageStatus = (typeof STAGE_STATUS)[keyof typeof STAGE_STATUS]

export const CHAPTER_ID = {
  BASKET: 'gio-cam-ta',
  GRATITUDE: 'viet-cam-ta',
  MEMORIES: 'ky-uc',
  GARDEN: 'vuon-gom',
  PRAYER: 'dem-sao',
  KEEPSAKE: 'luu-giu'
} as const

export type ChapterId = (typeof CHAPTER_ID)[keyof typeof CHAPTER_ID]

export const FAQ_SECTION_ID = 'h3-faq' as const

export const PANEL_SIDE = {
  LEFT: 'left',
  RIGHT: 'right'
} as const

export type PanelSide = (typeof PANEL_SIDE)[keyof typeof PANEL_SIDE]

export const MOOD_WEATHER_ID = {
  SUNBEAM: 'sunbeam',
  CELADON: 'celadon',
  AMBER: 'amber',
  TWILIGHT: 'twilight',
  STARLIGHT: 'starlight'
} as const

export type MoodWeatherId = (typeof MOOD_WEATHER_ID)[keyof typeof MOOD_WEATHER_ID]

export const LIGHTING_OVERRIDE = {
  AUTO: 'auto',
  DAY: 'day',
  NIGHT: 'night'
} as const

export type LightingOverride = (typeof LIGHTING_OVERRIDE)[keyof typeof LIGHTING_OVERRIDE]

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
  CREAM: 'cream',
  CELADON: 'celadon',
  SAPPHIRE: 'sapphire'
} as const

export type PaperPalette = (typeof PAPER_PALETTE)[keyof typeof PAPER_PALETTE]

export const CARD_SIDE = {
  FRONT: 'front',
  BACK: 'back'
} as const

export type CardSide = (typeof CARD_SIDE)[keyof typeof CARD_SIDE]

export const TOAST_KIND = {
  STAR_DROPPED: 'star_dropped',
  NOTE_DROPPED: 'note_dropped',
  MEMORY_TURNED: 'memory_turned',
  GARDEN_MISTED: 'garden_misted',
  LANTERN_RELEASED: 'lantern_released',
  KEEPSAKE_SAVED: 'keepsake_saved',
  FREE_ORBIT: 'free_orbit',
  LAMB_HAPPY: 'lamb_happy'
} as const

export type ToastKind = (typeof TOAST_KIND)[keyof typeof TOAST_KIND]

export const TOAST_MESSAGES: Record<ToastKind, string> = {
  [TOAST_KIND.STAR_DROPPED]: 'Đã thả thêm một ngôi sao sáng vào giỏ cảm tạ',
  [TOAST_KIND.NOTE_DROPPED]: 'Lời cảm tạ đã hóa thành sao vàng rơi vào giỏ',
  [TOAST_KIND.MEMORY_TURNED]: 'Đã xoay vòng thư sang mẩu ký ức khác',
  [TOAST_KIND.GARDEN_MISTED]: 'Đã tưới sương ánh sáng cho thềm gốm ba tầng',
  [TOAST_KIND.LANTERN_RELEASED]: 'Một ngọn đèn trời vừa bay lên vòm sao',
  [TOAST_KIND.KEEPSAKE_SAVED]: 'Đã lưu tấm thẻ cảm tạ PNG về máy',
  [TOAST_KIND.FREE_ORBIT]: 'Chế độ xoay 360° · Kéo để ngắm quanh nhà kính',
  [TOAST_KIND.LAMB_HAPPY]: 'Bé cừu khẽ vẫy tai cảm ơn bạn'
}

export interface ChapterSpec {
  readonly id: ChapterId
  readonly code: string
  readonly label: string
  readonly eyebrow: string
  readonly side: PanelSide
  readonly isNightDefault: boolean
}

export const CHAPTER_STOPS: readonly ChapterSpec[] = [
  {
    id: CHAPTER_ID.BASKET,
    code: '01',
    label: 'Chiếc giỏ',
    eyebrow: 'Nhà kính cảm tạ',
    side: PANEL_SIDE.LEFT,
    isNightDefault: false
  },
  {
    id: CHAPTER_ID.GRATITUDE,
    code: '02',
    label: 'Cảm tạ',
    eyebrow: 'Bàn viết gỗ sồi',
    side: PANEL_SIDE.RIGHT,
    isNightDefault: false
  },
  {
    id: CHAPTER_ID.MEMORIES,
    code: '03',
    label: 'Ký ức',
    eyebrow: 'Vòng thư niêm phong',
    side: PANEL_SIDE.LEFT,
    isNightDefault: false
  },
  {
    id: CHAPTER_ID.GARDEN,
    code: '04',
    label: 'Vườn gốm',
    eyebrow: 'Thác nước ba tầng',
    side: PANEL_SIDE.LEFT,
    isNightDefault: false
  },
  {
    id: CHAPTER_ID.PRAYER,
    code: '05',
    label: 'Đêm sao',
    eyebrow: 'Hồ đèn cầu nguyện',
    side: PANEL_SIDE.LEFT,
    isNightDefault: true
  },
  {
    id: CHAPTER_ID.KEEPSAKE,
    code: '06',
    label: 'Lưu giữ',
    eyebrow: 'Thẻ kỷ niệm 3D',
    side: PANEL_SIDE.RIGHT,
    isNightDefault: false
  }
] as const

export const TOTAL_CHAPTERS = CHAPTER_STOPS.length

export interface AtmospherePalette {
  readonly id: MoodWeatherId
  readonly weatherLabel: string
  readonly ambientHint: string
  readonly skyZenith: string
  readonly skyMid: string
  readonly skyHorizon: string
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
  readonly godRayColor: string
  readonly godRayOpacity: number
  readonly waterShallow: string
  readonly waterDeep: string
  readonly waterSun: string
  readonly starOpacity: number
  readonly lanternGlow: number
  readonly exposure: number
  readonly bloomStrength: number
  readonly accentHex: string
  readonly washHex: string
  readonly isDarkUi: boolean
}

export const MOOD_ATMOSPHERES: readonly AtmospherePalette[] = [
  {
    id: MOOD_WEATHER_ID.SUNBEAM,
    weatherLabel: 'Nắng sớm',
    ambientHint: 'Tia nắng mai mật ong xuyên qua vòm kính',
    skyZenith: '#4c7ea3',
    skyMid: '#9ec0cf',
    skyHorizon: '#efd6b5',
    fogColor: '#d9c6ab',
    fogDensity: 0.011,
    keyColor: '#ffdca0',
    keyIntensity: 1.68,
    keyPos: [-9.0, 11.2, 6.4],
    rimColor: '#ffecc8',
    rimIntensity: 0.42,
    hemiSky: '#d4e6f2',
    hemiGround: '#6b533b',
    hemiIntensity: 0.56,
    godRayColor: '#ffe29e',
    godRayOpacity: 0.045,
    waterShallow: '#2f726c',
    waterDeep: '#10343a',
    waterSun: '#ffe6ae',
    starOpacity: 0.0,
    lanternGlow: 0.12,
    exposure: 0.88,
    bloomStrength: 0.14,
    accentHex: '#a85f18',
    washHex: '#fff0cf',
    isDarkUi: false
  },
  {
    id: MOOD_WEATHER_ID.CELADON,
    weatherLabel: 'Gió nhẹ',
    ambientHint: 'Ánh sáng ngọc bích dịu êm & hương trà nóng',
    skyZenith: '#497a82',
    skyMid: '#8fb8b5',
    skyHorizon: '#d9e3da',
    fogColor: '#bfd0c9',
    fogDensity: 0.013,
    keyColor: '#fff1dc',
    keyIntensity: 1.48,
    keyPos: [-7.5, 11.8, 5.8],
    rimColor: '#c9ebe3',
    rimIntensity: 0.48,
    hemiSky: '#d4ebe6',
    hemiGround: '#546458',
    hemiIntensity: 0.62,
    godRayColor: '#e4f6ee',
    godRayOpacity: 0.035,
    waterShallow: '#2a6f6b',
    waterDeep: '#0d3138',
    waterSun: '#d4f2eb',
    starOpacity: 0.0,
    lanternGlow: 0.2,
    exposure: 0.88,
    bloomStrength: 0.14,
    accentHex: '#215c51',
    washHex: '#e1f0ea',
    isDarkUi: false
  },
  {
    id: MOOD_WEATHER_ID.AMBER,
    weatherLabel: 'Chiều trà',
    ambientHint: 'Nắng hổ phách đổ dài trên thềm đá kem',
    skyZenith: '#3c5377',
    skyMid: '#ab7f6a',
    skyHorizon: '#e5b07c',
    fogColor: '#b38a6d',
    fogDensity: 0.014,
    keyColor: '#ffbf70',
    keyIntensity: 1.72,
    keyPos: [-10.8, 6.4, 5.6],
    rimColor: '#a4b9e3',
    rimIntensity: 0.42,
    hemiSky: '#e8bd92',
    hemiGround: '#563c28',
    hemiIntensity: 0.5,
    godRayColor: '#ffc26d',
    godRayOpacity: 0.06,
    waterShallow: '#386066',
    waterDeep: '#162833',
    waterSun: '#ffcb7e',
    starOpacity: 0.12,
    lanternGlow: 0.62,
    exposure: 0.88,
    bloomStrength: 0.2,
    accentHex: '#8d4d1c',
    washHex: '#f5e6d3',
    isDarkUi: false
  },
  {
    id: MOOD_WEATHER_ID.TWILIGHT,
    weatherLabel: 'Hoàng hôn',
    ambientHint: 'Đèn đồng bừng sáng sưởi ấm sau ngày dài',
    skyZenith: '#141e3c',
    skyMid: '#483457',
    skyHorizon: '#b86858',
    fogColor: '#252238',
    fogDensity: 0.015,
    keyColor: '#ffa868',
    keyIntensity: 1.05,
    keyPos: [-8.5, 5.2, 6.0],
    rimColor: '#789be0',
    rimIntensity: 0.55,
    hemiSky: '#4f5580',
    hemiGround: '#2b1c17',
    hemiIntensity: 0.48,
    godRayColor: '#ffae66',
    godRayOpacity: 0.04,
    waterShallow: '#1b354a',
    waterDeep: '#0a1426',
    waterSun: '#ffb474',
    starOpacity: 0.68,
    lanternGlow: 1.05,
    exposure: 0.96,
    bloomStrength: 0.28,
    accentHex: '#e09d45',
    washHex: '#252642',
    isDarkUi: true
  },
  {
    id: MOOD_WEATHER_ID.STARLIGHT,
    weatherLabel: 'Đêm sao',
    ambientHint: 'Bầu trời nhung lam & ánh sao lung linh mặt hồ',
    skyZenith: '#050b1c',
    skyMid: '#0c1b3a',
    skyHorizon: '#1c3059',
    fogColor: '#0b152c',
    fogDensity: 0.015,
    keyColor: '#a8c6f5',
    keyIntensity: 0.72,
    keyPos: [6.0, 11.0, -5.5],
    rimColor: '#ffcb74',
    rimIntensity: 0.58,
    hemiSky: '#2e4573',
    hemiGround: '#1a1310',
    hemiIntensity: 0.42,
    godRayColor: '#98bcff',
    godRayOpacity: 0.025,
    waterShallow: '#0e203a',
    waterDeep: '#050d1e',
    waterSun: '#ffd07a',
    starOpacity: 1.0,
    lanternGlow: 1.45,
    exposure: 0.96,
    bloomStrength: 0.34,
    accentHex: '#ffd278',
    washHex: '#152546',
    isDarkUi: true
  }
] as const

export const NIGHT_PRAYER_ATMOSPHERE: AtmospherePalette = MOOD_ATMOSPHERES[4]

export interface BasketNoteItem {
  readonly id: string
  readonly text: string
  readonly dateLabel: string
  readonly moodLabel: string
  readonly accentHex: string
}

export const INITIAL_BASKET_NOTES: readonly BasketNoteItem[] = [
  {
    id: 'seed-1',
    text: 'Tối nay cả nhà ngồi ăn cơm cùng nhau, chẳng ai phải vội đi đâu.',
    dateLabel: '30 tháng 12',
    moodLabel: 'Bình an',
    accentHex: '#286a5e'
  },
  {
    id: 'seed-2',
    text: 'Sáng nay nắng xuyên qua vòm kính, ly trà gừng thơm dịu làm nhẹ cả ngày.',
    dateLabel: '29 tháng 12',
    moodLabel: 'Vui vẻ',
    accentHex: '#b86c1f'
  },
  {
    id: 'seed-3',
    text: 'Cô chủ quán quen vẫn nhớ đúng sở thích ít đường của mình.',
    dateLabel: '27 tháng 12',
    moodLabel: 'Bình thường',
    accentHex: '#8d6c4d'
  },
  {
    id: 'seed-4',
    text: 'Sau buổi chiều mệt nhoài, anh ghé đón về sớm hơn thường ngày.',
    dateLabel: '25 tháng 12',
    moodLabel: 'Mệt mỏi',
    accentHex: '#6a5b94'
  },
  {
    id: 'seed-5',
    text: 'Mẹ gọi điện nhắc giữ ấm, nghe giọng mẹ tự nhiên thấy yên lòng lạ.',
    dateLabel: '22 tháng 12',
    moodLabel: 'Bình an',
    accentHex: '#286a5e'
  }
] as const

export const QUICK_GRATITUDE_CHIPS: readonly {
  readonly id: string
  readonly label: string
  readonly text: string
}[] = [
  {
    id: 'chip-dinner',
    label: 'Bữa cơm nhà',
    text: 'Tối nay cả nhà quây quần bên mâm cơm nóng, kể chuyện cười mãi không thôi.'
  },
  {
    id: 'chip-sun',
    label: 'Nắng sớm dịu',
    text: 'Mở cửa sổ đón vạt nắng đầu ngày, tách trà ấm làm lòng chậm lại một nhịp.'
  },
  {
    id: 'chip-text',
    label: 'Lời hỏi thăm',
    text: 'Giữa ngày bận rộn nhận được một tin nhắn hỏi han dịu dàng từ người thương.'
  },
  {
    id: 'chip-rest',
    label: 'Giấc ngủ yên',
    text: 'Cảm ơn bản thân hôm nay đã biết dừng lại nghỉ ngơi đúng lúc.'
  }
] as const

export interface MemorySlipSpec {
  readonly id: string
  readonly screen: Screen
  readonly title: string
  readonly dateLabel: string
  readonly moodLabel: string
  readonly moodIndex: number
  readonly quote: string
  readonly accentHex: string
}

export const MEMORY_SLIPS: readonly MemorySlipSpec[] = [
  {
    id: 'mem-1',
    screen: 'memory',
    title: screens.memory.title,
    dateLabel: '30 tháng 12',
    moodLabel: 'Bình an',
    moodIndex: 1,
    quote: 'Cả nhà ngồi ăn cùng nhau, tiếng bát đũa leng keng mà ấm cả gian bếp.',
    accentHex: '#286a5e'
  },
  {
    id: 'mem-2',
    screen: 'past',
    title: screens.past.title,
    dateLabel: '24 tháng 12',
    moodLabel: 'Vui vẻ',
    moodIndex: 0,
    quote: 'Mẹ kể lại chuyện hồi nhỏ khiến hai anh em cười mãi tới khuya.',
    accentHex: '#c87e22'
  },
  {
    id: 'mem-3',
    screen: 'journey',
    title: screens.journey.title,
    dateLabel: '18 tháng 12',
    moodLabel: 'Bình thường',
    moodIndex: 2,
    quote: 'Vẫn góc quán quen đầu ngõ, ly trà ít đường như cũ.',
    accentHex: '#8d6c4d'
  },
  {
    id: 'mem-4',
    screen: 'memory',
    title: screens.memory.title,
    dateLabel: '12 tháng 12',
    moodLabel: 'Mệt mỏi',
    moodIndex: 3,
    quote: 'Một cái ôm không nói nhiều lời sau ngày dài đã đủ dịu cả tối.',
    accentHex: '#6c5a99'
  },
  {
    id: 'mem-5',
    screen: 'past',
    title: screens.past.title,
    dateLabel: '05 tháng 12',
    moodLabel: 'Bình an',
    moodIndex: 1,
    quote: 'Cơn mưa đầu mùa vừa dứt, khoảng sân thơm mùi lá non ướt.',
    accentHex: '#2f7c6f'
  },
  {
    id: 'mem-6',
    screen: 'journey',
    title: screens.journey.title,
    dateLabel: '28 tháng 11',
    moodLabel: 'Buồn',
    moodIndex: 4,
    quote: 'Nhìn lại cả tháng thấy dù có lúc chênh vênh vẫn luôn có những tia ấm.',
    accentHex: '#466f9e'
  }
] as const

export interface GardenSpeciesSpec {
  readonly id: GardenSpecies
  readonly label: string
  readonly potLabel: string
  readonly petalHex: string
  readonly coreHex: string
  readonly potHex: string
  readonly dotClass: string
}

export const GARDEN_SPECIES_LIST: readonly GardenSpeciesSpec[] = [
  {
    id: GARDEN_SPECIES.SUNFLOWER,
    label: 'Hướng dương',
    potLabel: 'Gốm Hổ Phách',
    petalHex: '#f5b22c',
    coreHex: '#4d2b16',
    potHex: '#c67c52',
    dotClass: 'h3-dot-sunflower'
  },
  {
    id: GARDEN_SPECIES.DAISY,
    label: 'Cúc trắng',
    potLabel: 'Gốm Ngọc Rêu',
    petalHex: '#fffdf4',
    coreHex: '#f2a51a',
    potHex: '#5e887e',
    dotClass: 'h3-dot-daisy'
  },
  {
    id: GARDEN_SPECIES.TULIP,
    label: 'Tulip hồng',
    potLabel: 'Gốm Sứ Kem',
    petalHex: '#e98aa0',
    coreHex: '#f8d2d9',
    potHex: '#ded5c5',
    dotClass: 'h3-dot-tulip'
  }
] as const

export interface TerraceLevelSpec {
  readonly index: number
  readonly label: string
  readonly detail: string
}

export const TERRACE_LEVELS: readonly TerraceLevelSpec[] = [
  { index: 0, label: 'Tầng 1', detail: 'Thềm Đá Kem · Gốc lá xanh' },
  { index: 1, label: 'Tầng 2', detail: 'Thềm Gốm Ngọc · Thác nước dịu' },
  { index: 2, label: 'Tầng 3', detail: 'Thềm Đỉnh Nắng · Hoa bung nở' }
] as const

export interface PrayerStepSpec {
  readonly id: string
  readonly code: string
  readonly screen: Screen
  readonly title: string
  readonly detail: string
}

export const PRAYER_STEPS: readonly PrayerStepSpec[] = [
  {
    id: 'pray-write',
    code: '01',
    screen: 'writer',
    title: 'Viết lời cầu nguyện',
    detail: '“Xin cho gia đình con có thêm những bữa cơm quây quần bình an.”'
  },
  {
    id: 'pray-basket',
    code: '02',
    screen: 'basket',
    title: 'Lưu vào giỏ cầu nguyện',
    detail: 'Cất gọn vào thư mục Gia đình để mỗi tối mở ra nhắc nhớ.'
  },
  {
    id: 'pray-update',
    code: '03',
    screen: 'prayer',
    title: 'Ghi thêm diễn tiến',
    detail: '“Anh Hai vừa gọi về, tối nay cả nhà sẽ được ăn chung.”'
  },
  {
    id: 'pray-answer',
    code: '04',
    screen: 'answer',
    title: 'Thả đèn trời cảm tạ',
    detail: 'Đánh dấu đã nhậm lời và lưu ngay vào trang Biết ơn hôm nay.'
  }
] as const

export interface SealSpec {
  readonly id: SealTheme
  readonly label: string
  readonly accentHex: string
  readonly softHex: string
  readonly inkHex: string
}

export const SEAL_THEMES: readonly SealSpec[] = [
  { id: SEAL_THEME.DAISY, label: 'Cúc trắng', accentHex: '#d98f22', softHex: '#fff3d4', inkHex: '#7d4a0d' },
  { id: SEAL_THEME.STAR, label: 'Sao vàng', accentHex: '#b86819', softHex: '#fce8c0', inkHex: '#63350a' },
  { id: SEAL_THEME.CLOUD, label: 'Mây êm', accentHex: '#3f7688', softHex: '#e3f1f5', inkHex: '#1f4b59' }
] as const

export const SEAL_MAP: Record<SealTheme, SealSpec> = {
  [SEAL_THEME.DAISY]: SEAL_THEMES[0],
  [SEAL_THEME.STAR]: SEAL_THEMES[1],
  [SEAL_THEME.CLOUD]: SEAL_THEMES[2]
}

export interface PaperPaletteSpec {
  readonly id: PaperPalette
  readonly label: string
  readonly topHex: string
  readonly bottomHex: string
  readonly borderHex: string
  readonly foilHex: string
  readonly inkHex: string
  readonly mutedHex: string
  readonly stripeA: string
  readonly stripeB: string
  readonly swatchClass: string
}

export const PAPER_PALETTES: readonly PaperPaletteSpec[] = [
  {
    id: PAPER_PALETTE.CREAM,
    label: 'Giấy kem',
    topHex: '#fffdf7',
    bottomHex: '#f6e6c6',
    borderHex: '#d4b47c',
    foilHex: '#b88228',
    inkHex: '#261a11',
    mutedHex: '#6c5643',
    stripeA: '#ecc167',
    stripeB: '#fff6e1',
    swatchClass: 'h3-swatch-cream'
  },
  {
    id: PAPER_PALETTE.CELADON,
    label: 'Ngọc rêu',
    topHex: '#f4fbf7',
    bottomHex: '#d8ece2',
    borderHex: '#9ac1ae',
    foilHex: '#3b7d65',
    inkHex: '#152b23',
    mutedHex: '#47685b',
    stripeA: '#64a38d',
    stripeB: '#ebf6f0',
    swatchClass: 'h3-swatch-celadon'
  },
  {
    id: PAPER_PALETTE.SAPPHIRE,
    label: 'Đêm lam',
    topHex: '#0d1c38',
    bottomHex: '#1a315a',
    borderHex: '#cfa65c',
    foilHex: '#f1c76e',
    inkHex: '#fff7e8',
    mutedHex: '#bac8e2',
    stripeA: '#e8b85b',
    stripeB: '#162b52',
    swatchClass: 'h3-swatch-sapphire'
  }
] as const

export const PAPER_PALETTE_MAP: Record<PaperPalette, PaperPaletteSpec> = {
  [PAPER_PALETTE.CREAM]: PAPER_PALETTES[0],
  [PAPER_PALETTE.CELADON]: PAPER_PALETTES[1],
  [PAPER_PALETTE.SAPPHIRE]: PAPER_PALETTES[2]
}

export const CARD_SIDE_OPTIONS: readonly { readonly id: CardSide; readonly label: string }[] = [
  { id: CARD_SIDE.FRONT, label: 'Mặt trước' },
  { id: CARD_SIDE.BACK, label: 'Mặt sau' }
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

export const HERO_HIGHLIGHTS: readonly { readonly value: string; readonly label: string }[] = [
  { value: '6', label: 'Góc nhà kính 3D' },
  { value: '360°', label: 'Kéo xoay ngắm' },
  { value: '100%', label: 'Riêng tư trên máy' }
] as const

export const ALTERNATE_LINKS: readonly { readonly href: string; readonly label: string }[] = [
  { href: '/D', label: 'Bản D' },
  { href: '/DHelium', label: 'Bản DHelium' },
  { href: '/DHelium1', label: 'Bản DHelium1' },
  { href: '/DHelium2', label: 'Bản DHelium2' }
] as const

export const SCREEN_TITLE = (screen: Screen) => screens[screen].title
