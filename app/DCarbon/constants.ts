import { screens, type Screen } from '@landingpage/app/content'

export const DCARBON_CHAPTER = {
  SANCTUARY: 'sanctuary',
  WRITE: 'write',
  MEMORIES: 'memories',
  PRAYER: 'prayer',
  KEEPSAKE: 'keepsake'
} as const

export type DCarbonChapterId = (typeof DCARBON_CHAPTER)[keyof typeof DCARBON_CHAPTER]

export const DCARBON_STAGE_STATE = {
  IDLE: 'idle',
  LIVE: 'live',
  STATIC: 'static'
} as const

export type DCarbonStageState = (typeof DCARBON_STAGE_STATE)[keyof typeof DCARBON_STAGE_STATE]

export const NIGHT_ATTR = {
  TRUE: 'true',
  FALSE: 'false'
} as const

export type NightAttr = (typeof NIGHT_ATTR)[keyof typeof NIGHT_ATTR]

export const CARD_SEAL_KIND = {
  STAR: 'star',
  CLOVER: 'clover',
  DAISY: 'daisy'
} as const

export type CardSealKind = (typeof CARD_SEAL_KIND)[keyof typeof CARD_SEAL_KIND]

export const CARD_THEME_ID = {
  PAPER_INK: 'paper-ink',
  WHITE_GARDEN: 'white-garden',
  NIGHT_STAR: 'night-star'
} as const

export type CardThemeId = (typeof CARD_THEME_ID)[keyof typeof CARD_THEME_ID]

export const JOURNAL_PREVIEW_TAB = {
  GRATITUDE: 'gratitude',
  HOME: 'home',
  JOURNEY: 'journey'
} as const

export type JournalPreviewTab = (typeof JOURNAL_PREVIEW_TAB)[keyof typeof JOURNAL_PREVIEW_TAB]

export const DCARBON_CHAPTER_STOPS: readonly {
  readonly id: DCarbonChapterId
  readonly stepNumber: string
  readonly navLabel: string
  readonly cloudTierLabel: string
}[] = [
  { id: DCARBON_CHAPTER.SANCTUARY, stepNumber: '01', navLabel: 'Giỏ cảm tạ', cloudTierLabel: 'Tầng mây đón nắng' },
  { id: DCARBON_CHAPTER.WRITE, stepNumber: '02', navLabel: 'Sổ cảm tạ', cloudTierLabel: 'Bàn viết trên mây' },
  { id: DCARBON_CHAPTER.MEMORIES, stepNumber: '03', navLabel: 'Giỏ ký ức', cloudTierLabel: 'Cây ký ức nở hoa' },
  { id: DCARBON_CHAPTER.PRAYER, stepNumber: '04', navLabel: 'Vườn đêm', cloudTierLabel: 'Vườn đêm cầu nguyện' },
  { id: DCARBON_CHAPTER.KEEPSAKE, stepNumber: '05', navLabel: 'Thẻ cảm tạ', cloudTierLabel: 'Đỉnh mây bình minh' }
] as const

export const WEEK_CALENDAR_DAYS: readonly {
  readonly code: string
  readonly label: string
  readonly filled: boolean
  readonly isToday?: boolean
}[] = [
  { code: 'mon', label: 'T2', filled: true },
  { code: 'tue', label: 'T3', filled: true },
  { code: 'wed', label: 'T4', filled: true },
  { code: 'thu', label: 'T5', filled: false },
  { code: 'fri', label: 'T6', filled: true },
  { code: 'sat', label: 'T7', filled: true },
  { code: 'sun', label: 'CN', filled: true, isToday: true }
] as const

export const QUICK_GRATITUDE_SUGGESTIONS: readonly {
  readonly id: string
  readonly shortLabel: string
  readonly fullNote: string
  readonly moodIndex: number
}[] = [
  {
    id: 'warm-dinner',
    shortLabel: 'Bữa cơm nhà ấm nóng',
    fullNote: 'Tối nay cả nhà ngồi ăn cơm cùng nhau, nghe tiếng cười mà thấy lòng thật yên.',
    moodIndex: 1
  },
  {
    id: 'kind-message',
    shortLabel: 'Một lời hỏi thăm',
    fullNote: 'Giữa buổi chiều bận rộn, nhận được một tin nhắn hỏi thăm đúng lúc mình cần nhất.',
    moodIndex: 0
  },
  {
    id: 'gentle-breeze',
    shortLabel: 'Buổi chiều nắng dịu',
    fullNote: 'Đi chậm dưới hàng cây cuối ngày, thấy gió mát và bầu trời hôm nay thật hiền.',
    moodIndex: 2
  }
] as const

export const JOURNAL_VIEW_TABS: readonly {
  readonly screen: JournalPreviewTab
  readonly label: string
}[] = [
  { screen: JOURNAL_PREVIEW_TAB.GRATITUDE, label: 'Viết cảm tạ' },
  { screen: JOURNAL_PREVIEW_TAB.HOME, label: 'Trang chủ' },
  { screen: JOURNAL_PREVIEW_TAB.JOURNEY, label: 'Cảm xúc' }
] as const

export const MEMORY_DRAWER_CARDS: readonly {
  readonly id: string
  readonly screen: Screen
  readonly title: string
  readonly subtitle: string
  readonly dateBadge: string
  readonly moodBadge: string
  readonly quote: string
}[] = [
  {
    id: 'memory-slip',
    screen: 'memory',
    title: screens.memory.title,
    subtitle: 'Chạm chiếc giỏ mây để rút ngẫu nhiên một điều biết ơn đã cất.',
    dateBadge: '18 tháng 11',
    moodBadge: 'Bình an',
    quote: 'Tối nay cả nhà ngồi ăn cơm cùng nhau, chẳng ai phải vội đi đâu.'
  },
  {
    id: 'past-search',
    screen: 'past',
    title: screens.past.title,
    subtitle: 'Tìm lại đúng một ngày hoặc người thân quen theo từ khóa.',
    dateBadge: '06 tháng 12',
    moodBadge: 'Vui vẻ',
    quote: 'Mẹ kể lại chuyện hồi nhỏ, cả bàn ăn bật cười mãi không thôi.'
  },
  {
    id: 'mood-journey',
    screen: 'journey',
    title: screens.journey.title,
    subtitle: 'Nhìn lại sắc thái cảm xúc của bạn qua từng tuần trong tháng.',
    dateBadge: 'Hành trình tháng',
    moodBadge: 'Ấm áp',
    quote: 'Những ngày tưởng mệt nhất hóa ra vẫn luôn có một điều dịu dàng.'
  }
] as const

export const PRAYER_JOURNEY_STEPS: readonly {
  readonly id: string
  readonly stepCode: string
  readonly screen: Screen
  readonly title: string
  readonly detail: string
  readonly isAnsweredBridge?: boolean
}[] = [
  {
    id: 'pray-write',
    stepCode: '01',
    screen: 'writer',
    title: 'Viết lời cầu nguyện',
    detail: '“Xin cho gia đình con có thêm những bữa cơm bình yên bên nhau.”'
  },
  {
    id: 'pray-basket',
    stepCode: '02',
    screen: 'basket',
    title: 'Cất vào giỏ cầu nguyện',
    detail: 'Lưu gọn theo thư mục Gia đình để mỗi tối mở vườn đêm nhớ lại.'
  },
  {
    id: 'pray-progress',
    stepCode: '03',
    screen: 'prayer',
    title: 'Ghi thêm diễn tiến',
    detail: '“Anh Hai vừa nhắn tin về. Cuối tuần này cả nhà sẽ sum họp đủ.”'
  },
  {
    id: 'pray-answered',
    stepCode: '04',
    screen: 'answer',
    title: 'Đánh dấu đã nhậm lời',
    detail: 'Viết lời cảm tạ và chuyển thẳng vào Giỏ cảm tạ của ngày hôm nay.',
    isAnsweredBridge: true
  }
] as const

export const CARD_THEME_OPTIONS: readonly {
  readonly id: CardThemeId
  readonly label: string
  readonly swatchClass: string
  readonly frameHex: string
}[] = [
  {
    id: CARD_THEME_ID.PAPER_INK,
    label: 'Giấy & mực',
    swatchClass: 'dc-swatch-paper',
    frameHex: '#ecd2a6'
  },
  {
    id: CARD_THEME_ID.WHITE_GARDEN,
    label: 'Vườn hoa trắng',
    swatchClass: 'dc-swatch-garden',
    frameHex: '#c7d9be'
  },
  {
    id: CARD_THEME_ID.NIGHT_STAR,
    label: 'Vườn đêm sao',
    swatchClass: 'dc-swatch-night',
    frameHex: '#334978'
  }
] as const

export const CARD_SEAL_OPTIONS: readonly {
  readonly kind: CardSealKind
  readonly label: string
  readonly toneClass: string
}[] = [
  { kind: CARD_SEAL_KIND.STAR, label: 'Sao vàng', toneClass: 'dc-seal-star' },
  { kind: CARD_SEAL_KIND.CLOVER, label: 'Cỏ bốn lá', toneClass: 'dc-seal-clover' },
  { kind: CARD_SEAL_KIND.DAISY, label: 'Hoa cúc trắng', toneClass: 'dc-seal-daisy' }
] as const

export const PREVIEW_SCREEN_TOUR: readonly Screen[] = [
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

export const VARIANT_FOOTER_LINKS: readonly {
  readonly id: string
  readonly label: string
  readonly href: string
}[] = [
  { id: 'variant-a', label: 'Bản A', href: '/A' },
  { id: 'variant-b', label: 'Bản B', href: '/B' },
  { id: 'variant-c', label: 'Bản C', href: '/C' }
] as const

export const INITIAL_BASKET_STAR_COUNT = 6
export const DRAFT_MAX_LENGTH = 96
export const FAQ_SECTION_ID = 'dcarbon-faq'
