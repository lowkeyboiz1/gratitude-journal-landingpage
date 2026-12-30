import { screens, type Screen } from '../content'

export const CHAPTER_ID = {
  BASKET: 'gio',
  GRATITUDE: 'cam-ta',
  MEMORIES: 'ky-uc',
  PRAY: 'cau-nguyen',
  KEEP: 'luu-giu'
} as const

export type ChapterId = (typeof CHAPTER_ID)[keyof typeof CHAPTER_ID]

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
    haloHex: '#ffcf64'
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
    haloHex: '#92c996'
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
    haloHex: '#ffd876'
  }
] as const

export const RIBBON_THEME_MAP: Record<RibbonTheme, RibbonThemeConfig> = {
  [RIBBON_THEME.HONEY]: RIBBON_THEMES[0],
  [RIBBON_THEME.SAGE]: RIBBON_THEMES[1],
  [RIBBON_THEME.NIGHT]: RIBBON_THEMES[2]
}

export const CHAPTER_STOPS: readonly {
  readonly id: ChapterId
  readonly label: string
  readonly code: string
}[] = [
  { id: CHAPTER_ID.BASKET, label: 'Chiếc giỏ', code: '01' },
  { id: CHAPTER_ID.GRATITUDE, label: 'Cảm tạ', code: '02' },
  { id: CHAPTER_ID.MEMORIES, label: 'Ký ức', code: '03' },
  { id: CHAPTER_ID.PRAY, label: 'Cầu nguyện', code: '04' },
  { id: CHAPTER_ID.KEEP, label: 'Lưu giữ', code: '05' }
] as const

export const HERO_PILLARS: readonly string[] = ['Cảm tạ mỗi ngày', 'Lưu giữ ký ức', 'Vườn cầu nguyện'] as const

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
  KEEPSAKE_SAVED: 'keepsake_saved'
} as const

export type ToastKind = (typeof TOAST_KIND)[keyof typeof TOAST_KIND]

export const TOAST_MESSAGE_MAP: Record<ToastKind, string> = {
  [TOAST_KIND.NOTE_DROPPED]: 'Đã thả một ngôi sao vào giỏ cảm tạ',
  [TOAST_KIND.PRAYER_SENT]: 'Đã gửi thêm một ngôi sao sáng lên vườn đêm',
  [TOAST_KIND.KEEPSAKE_SAVED]: 'Đã lưu thẻ cảm tạ về máy'
}

export const BRAND_LABEL = 'Grati Memo'
export const KEEPSAKE_FILENAME = 'Grati Memo - The cam ta.png'
export const MAX_DRAFT_LENGTH = 96
export const MEMORY_ORBIT_COUNT = 7
