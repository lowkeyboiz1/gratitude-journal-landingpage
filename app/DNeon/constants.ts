import { screens, type Screen } from '../content'

export const CHAPTER_ID = {
  OPENING: 'opening',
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

export const SCREEN_ID = {
  HOME: 'home',
  GRATITUDE: 'gratitude',
  JOURNEY: 'journey',
  PAST: 'past',
  MEMORY: 'memory',
  BASKET: 'basket',
  WRITER: 'writer',
  PRAYER: 'prayer',
  ANSWER: 'answer'
} as const satisfies Record<string, Screen>

export type ScreenId = (typeof SCREEN_ID)[keyof typeof SCREEN_ID]

export const KEEPSAKE_THEME_ID = {
  HONEY: 'honey',
  DAISY: 'daisy',
  NIGHT_GARDEN: 'night-garden'
} as const

export type KeepsakeThemeId = (typeof KEEPSAKE_THEME_ID)[keyof typeof KEEPSAKE_THEME_ID]

export const SEAL_MOTIF_ID = {
  STAR: 'star',
  DAISY: 'daisy',
  HEART: 'heart'
} as const

export type SealMotifId = (typeof SEAL_MOTIF_ID)[keyof typeof SEAL_MOTIF_ID]

export const SOUND_CUE = {
  BASKET: 'basket',
  SHUFFLE: 'shuffle',
  PRAYER: 'prayer',
  FLIP: 'flip'
} as const

export type SoundCue = (typeof SOUND_CUE)[keyof typeof SOUND_CUE]

export interface ChapterStop {
  readonly id: ChapterId
  readonly indexLabel: string
  readonly label: string
  readonly shortHint: string
}

export const CHAPTER_STOPS: readonly ChapterStop[] = [
  { id: CHAPTER_ID.OPENING, indexLabel: '01', label: 'Chiếc giỏ', shortHint: 'Chạm giỏ để thả sao biết ơn' },
  { id: CHAPTER_ID.GRATITUDE, indexLabel: '02', label: 'Cảm tạ', shortHint: 'Viết thử để thấy trang sổ sống dậy' },
  { id: CHAPTER_ID.MEMORIES, indexLabel: '03', label: 'Giỏ ký ức', shortHint: 'Chạm phong thư để xoay vòng ký ức' },
  { id: CHAPTER_ID.PRAYER, indexLabel: '04', label: 'Cầu nguyện', shortHint: 'Gửi thêm sao nguyện lên bầu trời đêm' },
  { id: CHAPTER_ID.KEEPSAKE, indexLabel: '05', label: 'Lưu giữ', shortHint: 'Chạm thẻ để lật hai mặt kỷ niệm' }
] as const

export interface AppSpacePill {
  readonly id: ChapterId
  readonly label: string
  readonly detail: string
}

export const APP_SPACES: readonly AppSpacePill[] = [
  { id: CHAPTER_ID.GRATITUDE, label: 'Biết ơn', detail: 'Ghi điều nhỏ mỗi ngày' },
  { id: CHAPTER_ID.PRAYER, label: 'Cầu nguyện', detail: 'Lưu giỏ & ghi diễn tiến' }
] as const

export interface QuickStarter {
  readonly id: string
  readonly label: string
  readonly text: string
}

export const QUICK_STARTERS: readonly QuickStarter[] = [
  {
    id: 'starter-meal',
    label: 'Bữa cơm nhà',
    text: 'Tối nay cả nhà quây quần bên mâm cơm nóng, nghe chuyện nhau kể mà thấy lòng nhẹ tênh.'
  },
  {
    id: 'starter-tea',
    label: 'Ly trà ấm',
    text: 'Chiều nay nắng dịu, mình kịp dừng lại uống một ly trà ấm và thở sâu sau ngày dài.'
  },
  {
    id: 'starter-message',
    label: 'Lời hỏi thăm',
    text: 'Giữa lúc bận rộn nhất lại nhận được tin nhắn hỏi hôm nay mình có ổn không.'
  }
] as const

export interface GratitudeViewOption {
  readonly screen: ScreenId
  readonly label: string
}

export const GRATITUDE_VIEW_OPTIONS: readonly GratitudeViewOption[] = [
  { screen: SCREEN_ID.GRATITUDE, label: 'Ghi chép' },
  { screen: SCREEN_ID.HOME, label: 'Trang chủ' },
  { screen: SCREEN_ID.JOURNEY, label: 'Cảm xúc' }
] as const

export interface MemoryCardItem {
  readonly id: string
  readonly screen: ScreenId
  readonly title: string
  readonly description: string
  readonly dateLabel: string
  readonly sampleQuote: string
  readonly moodName: string
  readonly countLabel: string
}

export const MEMORY_CARDS: readonly MemoryCardItem[] = [
  {
    id: 'memory-home-meal',
    screen: SCREEN_ID.MEMORY,
    title: screens.memory.title,
    description: 'Rút ngẫu nhiên một lá thư ấm áp từ chiếc giỏ ký ức.',
    dateLabel: 'Thứ ba, 18 tháng 11',
    sampleQuote: 'Tối nay cả nhà ngồi ăn cùng nhau, không ai phải vội đi đâu.',
    moodName: 'Bình an',
    countLabel: '2 điều cảm tạ'
  },
  {
    id: 'memory-search-past',
    screen: SCREEN_ID.PAST,
    title: screens.past.title,
    description: 'Tìm lại từng trang cũ theo cảm xúc hoặc từ khóa.',
    dateLabel: 'Chủ nhật, 12 tháng 10',
    sampleQuote: 'Mẹ kể lại chuyện hồi bé, cả bàn cười mãi không thôi.',
    moodName: 'Vui vẻ',
    countLabel: '3 điều cảm tạ'
  },
  {
    id: 'memory-mood-chart',
    screen: SCREEN_ID.JOURNEY,
    title: screens.journey.title,
    description: 'Nhìn lại dòng chảy cảm xúc dịu dàng qua từng tuần.',
    dateLabel: 'Thứ năm, 26 tháng 11',
    sampleQuote: 'Một ngày dài thật mệt, nhưng có người nhớ mang cho mình ly nước ấm.',
    moodName: 'Mệt mỏi',
    countLabel: '2 điều cảm tạ'
  },
  {
    id: 'memory-coffee-shop',
    screen: SCREEN_ID.MEMORY,
    title: 'Khoảnh khắc quen thuộc',
    description: 'Giữ lại cả những điều giản dị dễ bị bỏ quên trong tuần.',
    dateLabel: 'Thứ bảy, 08 tháng 11',
    sampleQuote: 'Vẫn quán quen đầu ngõ, cô chủ vẫn nhớ mình thích ít đường.',
    moodName: 'Bình thường',
    countLabel: '3 điều cảm tạ'
  }
] as const

export interface PrayerStepItem {
  readonly screen: ScreenId
  readonly stepLabel: string
  readonly title: string
  readonly detail: string
}

export const PRAYER_FLOW_STEPS: readonly PrayerStepItem[] = [
  {
    screen: SCREEN_ID.WRITER,
    stepLabel: '01',
    title: 'Viết lời cầu nguyện',
    detail: '“Xin cho gia đình con có thêm những bữa cơm bên nhau.”'
  },
  {
    screen: SCREEN_ID.BASKET,
    stepLabel: '02',
    title: 'Đặt vào giỏ cầu nguyện',
    detail: 'Xếp gọn theo thư mục Gia đình, Sức khỏe hay Bình an để mỗi tối mở ra.'
  },
  {
    screen: SCREEN_ID.PRAYER,
    stepLabel: '03',
    title: 'Ghi thêm diễn tiến',
    detail: '“Anh Hai vừa gọi về. Tối nay anh sẽ về kịp bữa cơm.”'
  },
  {
    screen: SCREEN_ID.ANSWER,
    stepLabel: '04',
    title: 'Đánh dấu đã nhậm lời',
    detail: 'Viết vài dòng cảm tạ và chọn lưu thẳng vào trang Biết ơn hôm nay.'
  }
] as const

export interface KeepsakeThemeOption {
  readonly id: KeepsakeThemeId
  readonly label: string
  readonly swatch: string
  readonly paperTop: string
  readonly paperBottom: string
  readonly border: string
  readonly dotColor: string
  readonly ink: string
  readonly muted: string
  readonly accent: string
  readonly pillBg: string
  readonly pillText: string
  readonly dark: boolean
}

export const KEEPSAKE_THEMES: readonly KeepsakeThemeOption[] = [
  {
    id: KEEPSAKE_THEME_ID.HONEY,
    label: 'Vàng mật ong',
    swatch: '#f5b030',
    paperTop: '#fffdf7',
    paperBottom: '#fff1d0',
    border: '#e5c694',
    dotColor: '#efe1c8',
    ink: '#241810',
    muted: '#7a5f46',
    accent: '#945315',
    pillBg: '#fbf0d8',
    pillText: '#8e5b24',
    dark: false
  },
  {
    id: KEEPSAKE_THEME_ID.DAISY,
    label: 'Hoa cúc sớm',
    swatch: '#78a571',
    paperTop: '#fdfef9',
    paperBottom: '#ebf4e4',
    border: '#c5d8b9',
    dotColor: '#dde8d6',
    ink: '#202b1c',
    muted: '#596b54',
    accent: '#44683e',
    pillBg: '#e6f0de',
    pillText: '#3b5d35',
    dark: false
  },
  {
    id: KEEPSAKE_THEME_ID.NIGHT_GARDEN,
    label: 'Vườn đêm',
    swatch: '#162b47',
    paperTop: '#132643',
    paperBottom: '#081528',
    border: '#345078',
    dotColor: '#1f385c',
    ink: '#fff9ee',
    muted: '#b9c9e1',
    accent: '#ffd478',
    pillBg: '#1c3456',
    pillText: '#ffd77d',
    dark: true
  }
] as const

export const KEEPSAKE_THEME_BY_ID: Record<KeepsakeThemeId, KeepsakeThemeOption> = {
  [KEEPSAKE_THEME_ID.HONEY]: KEEPSAKE_THEMES[0],
  [KEEPSAKE_THEME_ID.DAISY]: KEEPSAKE_THEMES[1],
  [KEEPSAKE_THEME_ID.NIGHT_GARDEN]: KEEPSAKE_THEMES[2]
}

export interface SealMotifOption {
  readonly id: SealMotifId
  readonly label: string
}

export const SEAL_MOTIFS: readonly SealMotifOption[] = [
  { id: SEAL_MOTIF_ID.STAR, label: 'Dấu sao' },
  { id: SEAL_MOTIF_ID.DAISY, label: 'Hoa cúc' },
  { id: SEAL_MOTIF_ID.HEART, label: 'Trái tim' }
] as const

export const PREVIEW_TOUR: readonly ScreenId[] = [
  SCREEN_ID.HOME,
  SCREEN_ID.GRATITUDE,
  SCREEN_ID.MEMORY,
  SCREEN_ID.PAST,
  SCREEN_ID.JOURNEY,
  SCREEN_ID.BASKET,
  SCREEN_ID.WRITER,
  SCREEN_ID.PRAYER,
  SCREEN_ID.ANSWER
] as const

export const FOOTER_LINKS = [
  { href: '/A', label: 'Bản A' },
  { href: '/B', label: 'Bản B' },
  { href: '/C', label: 'Bản C' }
] as const

export const MOOD_ORB_COLORS = ['#f8b12c', '#69b08e', '#cfa166', '#8393be', '#6688b8'] as const
