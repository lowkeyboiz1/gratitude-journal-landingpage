import { screens, type Screen } from '../content'

export const CHAPTER_ID = {
  HERO: 'hero',
  GRATITUDE: 'gratitude',
  MEMORIES: 'memories',
  PRAYER: 'prayer',
  KEEPSAKE: 'keepsake'
} as const

export type ChapterId = (typeof CHAPTER_ID)[keyof typeof CHAPTER_ID]

export const STAGE_STATUS = {
  IDLE: 'idle',
  LIVE: 'live',
  STATIC: 'static'
} as const

export type StageStatus = (typeof STAGE_STATUS)[keyof typeof STAGE_STATUS]

export const KEEPSAKE_THEME = {
  CREAM: 'cream',
  GARDEN: 'garden',
  NIGHT: 'night'
} as const

export type KeepsakeTheme = (typeof KEEPSAKE_THEME)[keyof typeof KEEPSAKE_THEME]

export interface KeepsakeThemeSpec {
  readonly id: KeepsakeTheme
  readonly label: string
  readonly bgTop: string
  readonly bgBottom: string
  readonly cardFill: string
  readonly border: string
  readonly accent: string
  readonly accentSoft: string
  readonly ink: string
  readonly muted: string
  readonly rule: string
  readonly stripeA: string
  readonly stripeB: string
  readonly swatch: string
}

export const KEEPSAKE_THEMES: readonly KeepsakeThemeSpec[] = [
  {
    id: KEEPSAKE_THEME.CREAM,
    label: 'Kem ấm',
    bgTop: '#fffdf7',
    bgBottom: '#fce9c4',
    cardFill: '#fffdfa',
    border: '#ead8bc',
    accent: '#945315',
    accentSoft: '#fbf0d9',
    ink: '#241810',
    muted: '#735f4f',
    rule: '#efe0c7',
    stripeA: '#f7c552',
    stripeB: '#fff6de',
    swatch: '#f6d280'
  },
  {
    id: KEEPSAKE_THEME.GARDEN,
    label: 'Xanh vườn',
    bgTop: '#f3f9f5',
    bgBottom: '#d7ebe0',
    cardFill: '#fcfffd',
    border: '#c2ded0',
    accent: '#246257',
    accentSoft: '#e4f2eb',
    ink: '#172e29',
    muted: '#4d6b62',
    rule: '#d8e9df',
    stripeA: '#4e9180',
    stripeB: '#e9f6ef',
    swatch: '#2f7264'
  },
  {
    id: KEEPSAKE_THEME.NIGHT,
    label: 'Đêm sao',
    bgTop: '#0f1c35',
    bgBottom: '#1c2c52',
    cardFill: '#152544',
    border: '#324873',
    accent: '#ffd278',
    accentSoft: '#21355e',
    ink: '#fff7e8',
    muted: '#b5c4e2',
    rule: '#2a3f68',
    stripeA: '#f0b84e',
    stripeB: '#1d3056',
    swatch: '#1c2c52'
  }
] as const

export const CHAPTER_STOPS: readonly {
  readonly id: ChapterId
  readonly indexLabel: string
  readonly label: string
  readonly badge: string
}[] = [
  { id: CHAPTER_ID.HERO, indexLabel: '01', label: 'Chiếc giỏ', badge: 'Khu vườn buổi sáng' },
  { id: CHAPTER_ID.GRATITUDE, indexLabel: '02', label: 'Cảm tạ', badge: 'Thả điều biết ơn' },
  { id: CHAPTER_ID.MEMORIES, indexLabel: '03', label: 'Kỷ niệm', badge: 'Mở giỏ ký ức' },
  { id: CHAPTER_ID.PRAYER, indexLabel: '04', label: 'Cầu nguyện', badge: 'Vườn sao ban đêm' },
  { id: CHAPTER_ID.KEEPSAKE, indexLabel: '05', label: 'Lưu giữ', badge: 'Thẻ cảm tạ riêng' }
] as const

export const MEMORY_CARDS: readonly {
  readonly screen: Screen
  readonly title: string
  readonly description: string
  readonly dateLabel: string
  readonly sampleQuote: string
  readonly moodIndex: number
}[] = [
  {
    screen: 'memory',
    title: screens.memory.title,
    description: 'Rút ngẫu nhiên một lá thư từ ngày đã qua.',
    dateLabel: '29 tháng 12',
    sampleQuote: 'Tối nay cả nhà ngồi ăn cùng nhau, không ai phải vội đi đâu.',
    moodIndex: 1
  },
  {
    screen: 'past',
    title: screens.past.title,
    description: 'Tìm lại một điều quen thuộc theo từ khóa.',
    dateLabel: '24 tháng 12',
    sampleQuote: 'Mẹ kể lại chuyện hồi bé, cả bàn cười mãi không thôi.',
    moodIndex: 0
  },
  {
    screen: 'journey',
    title: screens.journey.title,
    description: 'Nhìn lại bức tranh cảm xúc qua từng tuần.',
    dateLabel: 'Tháng 12',
    sampleQuote: 'Những ngày mệt mỏi nhất hóa ra vẫn luôn có người ở bên.',
    moodIndex: 3
  }
] as const

export const PRAYER_FLOW_STEPS: readonly {
  readonly screen: Screen
  readonly stepLabel: string
  readonly title: string
  readonly detail: string
}[] = [
  {
    screen: 'writer',
    stepLabel: '01',
    title: 'Viết lời cầu nguyện',
    detail: '“Xin cho gia đình con có thêm những bữa cơm bên nhau.”'
  },
  {
    screen: 'basket',
    stepLabel: '02',
    title: 'Cất vào giỏ cầu nguyện',
    detail: 'Xếp gọn vào thư mục Gia đình để mỗi tối mở ra nhắc lại.'
  },
  {
    screen: 'prayer',
    stepLabel: '03',
    title: 'Ghi thêm diễn tiến',
    detail: '“Anh Hai vừa gọi về. Tối nay anh sẽ về kịp bữa cơm.”'
  },
  {
    screen: 'answer',
    stepLabel: '04',
    title: 'Lưu lời cảm tạ',
    detail: 'Khi được nhậm lời, viết lời cảm tạ và giữ lại trong trang Biết ơn.'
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

export const MOOD_ACCENT_HEX = ['#f5a623', '#3b8c76', '#c89b62', '#7e8db8', '#6885b2'] as const

export const MOOD_WASH_HEX = ['#fff4d8', '#e8f5ef', '#f6eee1', '#eceff8', '#e7eef8'] as const
