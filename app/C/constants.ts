import { screens, type Screen } from '../content'

export const CHAPTER_ID = {
  BASKET: 'basket',
  GRATITUDE: 'gratitude',
  MEMORIES: 'memories',
  PRAY: 'pray',
  KEEP: 'keep'
} as const

export type ChapterId = (typeof CHAPTER_ID)[keyof typeof CHAPTER_ID]

export const STAGE_STATUS = {
  IDLE: 'idle',
  LIVE: 'live',
  STATIC: 'static'
} as const

export type StageStatus = (typeof STAGE_STATUS)[keyof typeof STAGE_STATUS]

export const MEMORY_TAB = {
  MEMORY: 'memory',
  PAST: 'past',
  JOURNEY: 'journey'
} as const

export type MemoryTab = (typeof MEMORY_TAB)[keyof typeof MEMORY_TAB]

export const KEEPSAKE_THEME = {
  PAPER_INK: 'paper-ink',
  GARDEN: 'garden',
  NIGHT_GARDEN: 'night-garden'
} as const

export type KeepsakeTheme = (typeof KEEPSAKE_THEME)[keyof typeof KEEPSAKE_THEME]

export const CHAPTER_STOPS: readonly {
  readonly id: ChapterId
  readonly label: string
  readonly code: string
}[] = [
  { id: CHAPTER_ID.BASKET, label: 'Chiếc giỏ', code: '01' },
  { id: CHAPTER_ID.GRATITUDE, label: 'Cảm tạ', code: '02' },
  { id: CHAPTER_ID.MEMORIES, label: 'Kỷ niệm', code: '03' },
  { id: CHAPTER_ID.PRAY, label: 'Cầu nguyện', code: '04' },
  { id: CHAPTER_ID.KEEP, label: 'Lưu giữ', code: '05' }
] as const

export const MEMORY_CARDS: readonly {
  readonly screen: MemoryTab
  readonly tabLabel: string
  readonly title: string
  readonly description: string
  readonly dateLabel: string
  readonly sampleQuote: string
}[] = [
  {
    screen: MEMORY_TAB.MEMORY,
    tabLabel: 'Mẩu kí ức',
    title: screens.memory.title,
    description: 'Rút ngẫu nhiên một lá thư từ ngày đã qua.',
    dateLabel: '29 tháng 12',
    sampleQuote: 'Tối nay cả nhà ngồi ăn cùng nhau, không ai phải vội đi đâu.'
  },
  {
    screen: MEMORY_TAB.PAST,
    tabLabel: 'Ngày đã qua',
    title: screens.past.title,
    description: 'Tìm lại một điều quen thuộc theo từ khóa.',
    dateLabel: '24 tháng 12',
    sampleQuote: 'Mẹ kể lại chuyện hồi bé, cả bàn cười mãi không thôi.'
  },
  {
    screen: MEMORY_TAB.JOURNEY,
    tabLabel: 'Cảm xúc',
    title: screens.journey.title,
    description: 'Nhìn lại bức tranh cảm xúc qua từng tuần.',
    dateLabel: 'Tháng 12',
    sampleQuote: 'Những ngày mệt mỏi nhất hóa ra vẫn có người ở bên.'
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
    detail: 'Phân loại vào thư mục Gia đình để mỗi tối mở ra nhắc lại.'
  },
  {
    screen: 'prayer',
    title: 'Ghi thêm diễn tiến',
    detail: '“Anh Hai vừa gọi về. Tối nay anh sẽ về kịp bữa cơm.”'
  },
  {
    screen: 'answer',
    title: 'Đánh dấu đã nhậm lời',
    detail: 'Viết lời cảm tạ và chọn lưu thẳng vào trang Biết ơn hôm nay.'
  }
] as const

export const KEEPSAKE_THEMES: readonly {
  readonly id: KeepsakeTheme
  readonly label: string
  readonly swatch: string
  readonly border: string
}[] = [
  {
    id: KEEPSAKE_THEME.PAPER_INK,
    label: 'Giấy & mực',
    swatch: '#fff6e2',
    border: '#dfab45'
  },
  {
    id: KEEPSAKE_THEME.GARDEN,
    label: 'Vườn hoa trắng',
    swatch: '#eef4e7',
    border: '#79a46d'
  },
  {
    id: KEEPSAKE_THEME.NIGHT_GARDEN,
    label: 'Vườn đêm',
    swatch: '#122038',
    border: '#ffd26c'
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
