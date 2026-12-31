import { screens, type Screen } from '../content'

export const CHAPTER_ID = {
  BASKET: 'gio',
  GRATITUDE: 'cam-ta',
  MEMORIES: 'ky-uc',
  GARDEN: 'vuon',
  PRAY: 'cau-nguyen',
  KEEP: 'luu-giu'
} as const

export type ChapterId = (typeof CHAPTER_ID)[keyof typeof CHAPTER_ID]

export const FAQ_SECTION_ID = 'dh-faq'

export const STAGE_STATUS = {
  IDLE: 'idle',
  LIVE: 'live',
  STATIC: 'static'
} as const

export type StageStatus = (typeof STAGE_STATUS)[keyof typeof STAGE_STATUS]

export const RIBBON_THEME = {
  HONEY: 'honey',
  SAGE: 'sage',
  NIGHT: 'night'
} as const

export type RibbonTheme = (typeof RIBBON_THEME)[keyof typeof RIBBON_THEME]

export const CARD_SIDE = {
  MESSAGE: 'message',
  COVER: 'cover'
} as const

export type CardSide = (typeof CARD_SIDE)[keyof typeof CARD_SIDE]

export const CARD_SIDE_OPTIONS: readonly { readonly id: CardSide; readonly label: string }[] = [
  { id: CARD_SIDE.MESSAGE, label: 'Lời nhắn' },
  { id: CARD_SIDE.COVER, label: 'Bìa giỏ' }
] as const

export interface RibbonThemeConfig {
  readonly id: RibbonTheme
  readonly label: string
  readonly checkPrimary: string
  readonly checkSoft: string
  readonly checkBase: string
  readonly cardBorder: string
  readonly cardBgTop: string
  readonly cardBgBottom: string
  readonly ink: string
  readonly accent: string
  readonly muted: string
  readonly rule: string
  readonly haloHex: string
  readonly skyTintHex: string
}

export const RIBBON_THEMES: readonly RibbonThemeConfig[] = [
  {
    id: RIBBON_THEME.HONEY,
    label: 'Nắng vàng',
    checkPrimary: '#f5b73b',
    checkSoft: '#fce196',
    checkBase: '#fffdf7',
    cardBorder: '#e5cfab',
    cardBgTop: '#fffdf7',
    cardBgBottom: '#ffefd0',
    ink: '#241810',
    accent: '#945315',
    muted: '#735f4f',
    rule: '#ecd8b8',
    haloHex: '#ffcf64',
    skyTintHex: '#ffeab8'
  },
  {
    id: RIBBON_THEME.SAGE,
    label: 'Lá non',
    checkPrimary: '#639a68',
    checkSoft: '#b6dab8',
    checkBase: '#fbfdf9',
    cardBorder: '#bed6bc',
    cardBgTop: '#fbfdf9',
    cardBgBottom: '#eaf5e8',
    ink: '#1a291c',
    accent: '#35663a',
    muted: '#526b54',
    rule: '#cfe0cd',
    haloHex: '#8bc490',
    skyTintHex: '#d5ebd4'
  },
  {
    id: RIBBON_THEME.NIGHT,
    label: 'Đêm sao',
    checkPrimary: '#1a345e',
    checkSoft: '#597aa8',
    checkBase: '#e8eff9',
    cardBorder: '#cda459',
    cardBgTop: '#0b1b36',
    cardBgBottom: '#172e57',
    ink: '#fff8ea',
    accent: '#ffd876',
    muted: '#c5d2e8',
    rule: 'rgba(255, 224, 152, 0.28)',
    haloHex: '#ffd876',
    skyTintHex: '#cad8f0'
  }
] as const

export const RIBBON_THEME_MAP: Record<RibbonTheme, RibbonThemeConfig> = {
  [RIBBON_THEME.HONEY]: RIBBON_THEMES[0],
  [RIBBON_THEME.SAGE]: RIBBON_THEMES[1],
  [RIBBON_THEME.NIGHT]: RIBBON_THEMES[2]
}

export interface ChapterStopConfig {
  readonly id: ChapterId
  readonly label: string
  readonly eyebrow: string
}

export const CHAPTER_STOPS: readonly ChapterStopConfig[] = [
  { id: CHAPTER_ID.BASKET, label: 'Chiếc giỏ', eyebrow: 'Grati Memo' },
  { id: CHAPTER_ID.GRATITUDE, label: 'Cảm tạ', eyebrow: 'Giỏ cảm tạ' },
  { id: CHAPTER_ID.MEMORIES, label: 'Ký ức', eyebrow: 'Giỏ ký ức' },
  { id: CHAPTER_ID.GARDEN, label: 'Khu vườn', eyebrow: 'Khu vườn cảm tạ' },
  { id: CHAPTER_ID.PRAY, label: 'Cầu nguyện', eyebrow: 'Giỏ cầu nguyện' },
  { id: CHAPTER_ID.KEEP, label: 'Lưu giữ', eyebrow: 'Lưu giữ cho mình' }
] as const

export const CHAPTER_STOP_MAP: Record<ChapterId, ChapterStopConfig> = {
  [CHAPTER_ID.BASKET]: CHAPTER_STOPS[0],
  [CHAPTER_ID.GRATITUDE]: CHAPTER_STOPS[1],
  [CHAPTER_ID.MEMORIES]: CHAPTER_STOPS[2],
  [CHAPTER_ID.GARDEN]: CHAPTER_STOPS[3],
  [CHAPTER_ID.PRAY]: CHAPTER_STOPS[4],
  [CHAPTER_ID.KEEP]: CHAPTER_STOPS[5]
}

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
}[] = [
  { id: GARDEN_SPECIES.SUNFLOWER, label: 'Hướng dương', timeLabel: '5p', potLabel: 'Chậu Mật Ong', accentHex: '#f5b63c' },
  { id: GARDEN_SPECIES.DAISY, label: 'Cúc trắng', timeLabel: '2p', potLabel: 'Chậu Mây Trắng', accentHex: '#7cb7df' },
  { id: GARDEN_SPECIES.TULIP, label: 'Tulip', timeLabel: '10p', potLabel: 'Chậu Sứ Xanh', accentHex: '#eb8278' }
] as const

export interface GardenTierConfig {
  readonly index: number
  readonly label: string
  readonly subtitle: string
  readonly skyTopHex: string
  readonly skyHorizonHex: string
  readonly haloHex: string
  readonly elevationOffset: number
}

export const GARDEN_TIERS: readonly GardenTierConfig[] = [
  {
    index: 0,
    label: 'Tầng 1',
    subtitle: 'Vườn Đất ấm áp · Chậu Đất & Mật Ong',
    skyTopHex: '#84c5e0',
    skyHorizonHex: '#fff3d4',
    haloHex: '#ffe39c',
    elevationOffset: -0.14
  },
  {
    index: 1,
    label: 'Tầng 2',
    subtitle: 'Vườn Mây trắng · Chậu Sứ Xanh & Mây',
    skyTopHex: '#6cb8e8',
    skyHorizonHex: '#eef8ff',
    haloHex: '#bde6ff',
    elevationOffset: 0.06
  },
  {
    index: 2,
    label: 'Tầng 3',
    subtitle: 'Vườn Gió nhẹ · Đón nắng bình minh',
    skyTopHex: '#92bee6',
    skyHorizonHex: '#ffe4ea',
    haloHex: '#ffd1dc',
    elevationOffset: 0.24
  }
] as const

export const HERO_PILLARS: readonly string[] = ['Cảm tạ mỗi ngày', 'Lưu giữ ký ức', 'Vườn cầu nguyện'] as const

export const QUICK_GRATITUDE_CHIPS: readonly string[] = [
  'Bữa cơm tối ấm áp bên gia đình',
  'Ly trà nóng giữa chiều dịu nhẹ',
  'Một lời hỏi thăm đúng lúc'
] as const

export const MOOD_AMBIENT_TINT: readonly string[] = [
  '#f5a623',
  '#5fa382',
  '#c9985a',
  '#7b8ab8',
  '#6380b0'
] as const

export const MEMORY_FILTER_KEY = {
  MEMORY: 'memory',
  PAST: 'past',
  JOURNEY: 'journey'
} as const

export type MemoryFilterKey = (typeof MEMORY_FILTER_KEY)[keyof typeof MEMORY_FILTER_KEY]

export const MEMORY_CARDS: readonly {
  readonly screen: MemoryFilterKey
  readonly title: string
  readonly description: string
  readonly dateLabel: string
  readonly sampleQuote: string
}[] = [
  {
    screen: MEMORY_FILTER_KEY.MEMORY,
    title: screens.memory.title,
    description: 'Mở ngẫu nhiên một lá thư từ những ngày đã qua.',
    dateLabel: '29 tháng 12',
    sampleQuote: 'Tối nay cả nhà ngồi ăn cùng nhau, không ai phải vội đi đâu.'
  },
  {
    screen: MEMORY_FILTER_KEY.PAST,
    title: screens.past.title,
    description: 'Tìm lại khoảnh khắc quen thuộc theo từ khóa.',
    dateLabel: '24 tháng 12',
    sampleQuote: 'Mẹ kể lại chuyện hồi bé, cả bàn cười mãi không thôi.'
  },
  {
    screen: MEMORY_FILTER_KEY.JOURNEY,
    title: screens.journey.title,
    description: 'Nhìn lại bức tranh cảm xúc trôi qua từng tuần.',
    dateLabel: 'Tháng 12',
    sampleQuote: 'Những ngày mệt mỏi nhất hóa ra vẫn có người ở bên lắng nghe.'
  }
] as const

export const PRAYER_FLOW_STEPS: readonly {
  readonly screen: Screen
  readonly title: string
  readonly detail: string
}[] = [
  {
    screen: 'writer',
    title: 'Viết lời cầu nguyện',
    detail: '“Xin cho gia đình con có thêm những bữa cơm bên nhau.”'
  },
  {
    screen: 'basket',
    title: 'Đặt vào giỏ cầu nguyện',
    detail: 'Xếp gọn vào thư mục Gia đình để mỗi tối dễ tìm lại.'
  },
  {
    screen: 'prayer',
    title: 'Ghi thêm diễn tiến',
    detail: '“Anh Hai vừa gọi về. Tối nay anh sẽ về kịp bữa cơm.”'
  },
  {
    screen: 'answer',
    title: 'Đánh dấu đã nhậm lời',
    detail: 'Viết đôi dòng cảm tạ và lưu thẳng vào trang Biết ơn hôm nay.'
  }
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

export const TOAST_KIND = {
  NOTE_DROPPED: 'note_dropped',
  PRAYER_SENT: 'prayer_sent',
  KEEPSAKE_SAVED: 'keepsake_saved',
  GARDEN_WATERED: 'garden_watered'
} as const

export type ToastKind = (typeof TOAST_KIND)[keyof typeof TOAST_KIND]

export const TOAST_MESSAGE_MAP: Record<ToastKind, string> = {
  [TOAST_KIND.NOTE_DROPPED]: 'Đã thả ngôi sao vào giỏ cảm tạ',
  [TOAST_KIND.PRAYER_SENT]: 'Đã gửi ngôi sao lên vườn đêm',
  [TOAST_KIND.KEEPSAKE_SAVED]: 'Đã lưu thẻ cảm tạ về máy',
  [TOAST_KIND.GARDEN_WATERED]: 'Đã tưới nước cho Khu vườn cảm tạ'
}

export const FOOTER_LINKS: readonly { readonly label: string; readonly href: string | null }[] = [
  { label: 'Bản gốc', href: null },
  { label: 'Bản A', href: '/A' },
  { label: 'Bản B', href: '/B' },
  { label: 'Bản C', href: '/C' }
] as const

export const BRAND_LABEL = 'Grati Memo'
export const KEEPSAKE_FILENAME = 'Grati Memo - The cam ta.png'
export const MAX_DRAFT_LENGTH = 96
export const MEMORY_ORBIT_COUNT = 6
export const TOTAL_CHAPTERS = CHAPTER_STOPS.length
export const MAX_CHAPTER_INDEX = TOTAL_CHAPTERS - 1
