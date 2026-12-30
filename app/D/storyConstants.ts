import { screens, type Screen } from '../content'

export const CHAPTER_ID = {
  BASKET: 'gio-cam-ta',
  GRATITUDE: 'viet-cam-ta',
  MEMORIES: 'gio-ky-uc',
  PRAYER: 'gio-cau-nguyen',
  KEEPSAKE: 'luu-giu'
} as const

export type ChapterId = (typeof CHAPTER_ID)[keyof typeof CHAPTER_ID]

export const STAGE_STATUS = {
  IDLE: 'idle',
  LIVE: 'live',
  STATIC: 'static'
} as const

export type StageStatus = (typeof STAGE_STATUS)[keyof typeof STAGE_STATUS]

export const SEAL_THEME_ID = {
  DAISY: 'daisy',
  STAR: 'star',
  CLOUD: 'cloud'
} as const

export type SealThemeId = (typeof SEAL_THEME_ID)[keyof typeof SEAL_THEME_ID]

export const CARD_PAPER_TONE = {
  DAY: 'day',
  NIGHT: 'night'
} as const

export type CardPaperTone = (typeof CARD_PAPER_TONE)[keyof typeof CARD_PAPER_TONE]

export const MOOD_WEATHER_ID = {
  SUNBEAM: 'sunbeam',
  BREEZE: 'breeze',
  AMBER: 'amber',
  DUSK: 'dusk',
  RAIN: 'rain'
} as const

export type MoodWeatherId = (typeof MOOD_WEATHER_ID)[keyof typeof MOOD_WEATHER_ID]

export const CHAPTER_STOPS: readonly {
  readonly id: ChapterId
  readonly code: string
  readonly label: string
  readonly cue: string
}[] = [
  {
    id: CHAPTER_ID.BASKET,
    code: '01',
    label: 'Chiếc giỏ',
    cue: 'Chạm chiếc giỏ 3D để thả thêm sao sáng'
  },
  {
    id: CHAPTER_ID.GRATITUDE,
    code: '02',
    label: 'Cảm tạ',
    cue: 'Đổi tâm trạng để đổi thời tiết khu vườn 3D'
  },
  {
    id: CHAPTER_ID.MEMORIES,
    code: '03',
    label: 'Ký ức',
    cue: 'Chạm phong thư để xoay vòng ký ức 3D'
  },
  {
    id: CHAPTER_ID.PRAYER,
    code: '04',
    label: 'Cầu nguyện',
    cue: 'Chạm giỏ để thả sao nguyện ước lên bầu trời đêm'
  },
  {
    id: CHAPTER_ID.KEEPSAKE,
    code: '05',
    label: 'Lưu giữ',
    cue: 'Chạm tấm thẻ để lật xem cả hai mặt'
  }
] as const

export const MOOD_WEATHER_META: readonly {
  readonly id: MoodWeatherId
  readonly weatherLabel: string
  readonly ambientHint: string
}[] = [
  {
    id: MOOD_WEATHER_ID.SUNBEAM,
    weatherLabel: 'Nắng sớm',
    ambientHint: 'Tia nắng mai rực rỡ & cánh hoa cúc khẽ bay'
  },
  {
    id: MOOD_WEATHER_ID.BREEZE,
    weatherLabel: 'Gió nhẹ',
    ambientHint: 'Trời mây trong trẻo & hương trà ấm dịu'
  },
  {
    id: MOOD_WEATHER_ID.AMBER,
    weatherLabel: 'Chiều ấm',
    ambientHint: 'Ánh nắng mật ong dịu dàng trên trang giấy'
  },
  {
    id: MOOD_WEATHER_ID.DUSK,
    weatherLabel: 'Hoàng hôn',
    ambientHint: 'Đèn vườn bừng sáng sưởi ấm sau ngày dài'
  },
  {
    id: MOOD_WEATHER_ID.RAIN,
    weatherLabel: 'Mưa dịu',
    ambientHint: 'Mưa bụi lấp lánh cùng vầng sáng ấm bên bé cừu'
  }
] as const

export const QUICK_GRATITUDE_CHIPS: readonly {
  readonly id: string
  readonly label: string
  readonly text: string
}[] = [
  {
    id: 'chip-family',
    label: 'Bữa cơm nhà',
    text: 'Tối nay cả nhà ngồi ăn cơm cùng nhau, kể chuyện cười mãi không thôi.'
  },
  {
    id: 'chip-morning',
    label: 'Buổi sáng ấm',
    text: 'Sáng nay nắng xuyên qua khung cửa, tách trà nóng thơm dịu nhẹ lòng.'
  },
  {
    id: 'chip-friend',
    label: 'Lời hỏi thăm',
    text: 'Giữa ngày bận rộn nhận được tin nhắn hỏi thăm đầy ấm áp từ người thương.'
  }
] as const

export const WEEKLY_MOOD_STRIP: readonly {
  readonly day: string
  readonly dateNum: string
  readonly filled: boolean
  readonly today?: boolean
}[] = [
  { day: 'T2', dateNum: '28', filled: true },
  { day: 'T3', dateNum: '29', filled: true },
  { day: 'T4', dateNum: '30', filled: true, today: true },
  { day: 'T5', dateNum: '31', filled: false },
  { day: 'T6', dateNum: '1', filled: false },
  { day: 'T7', dateNum: '2', filled: false },
  { day: 'CN', dateNum: '3', filled: false }
] as const

export const MEMORY_SLIPS: readonly {
  readonly id: string
  readonly screen: Screen
  readonly title: string
  readonly description: string
  readonly dateLabel: string
  readonly moodLabel: string
  readonly quote: string
}[] = [
  {
    id: 'memory-home-dinner',
    screen: 'memory',
    title: screens.memory.title,
    description: 'Chạm chiếc giỏ để rút ngẫu nhiên một phong thư từ ngày đã qua.',
    dateLabel: '29 tháng 12',
    moodLabel: 'Bình an',
    quote: 'Tối nay cả nhà ngồi ăn cùng nhau, không ai phải vội đi đâu.'
  },
  {
    id: 'memory-past-search',
    screen: 'past',
    title: screens.past.title,
    description: 'Tìm lại một khoảnh khắc quen thuộc theo từ khóa hoặc cảm xúc.',
    dateLabel: '20 tháng 12',
    moodLabel: 'Vui vẻ',
    quote: 'Mẹ kể lại chuyện hồi bé, cả bàn cười mãi không thôi.'
  },
  {
    id: 'memory-mood-journey',
    screen: 'journey',
    title: screens.journey.title,
    description: 'Nhìn lại dòng chảy cảm xúc của chính mình qua từng tuần và tháng.',
    dateLabel: 'Tháng 12',
    moodLabel: 'Bình thường',
    quote: 'Những ngày mệt mỏi nhất hóa ra vẫn có người mang cho mình ly nước ấm.'
  }
] as const

export const PRAYER_JOURNEY_STEPS: readonly {
  readonly id: string
  readonly code: string
  readonly screen: Screen
  readonly title: string
  readonly detail: string
}[] = [
  {
    id: 'prayer-write',
    code: '01',
    screen: 'writer',
    title: 'Viết lời cầu nguyện',
    detail: '“Xin cho gia đình con có thêm những bữa cơm bên nhau.”'
  },
  {
    id: 'prayer-basket',
    code: '02',
    screen: 'basket',
    title: 'Cất vào giỏ cầu nguyện',
    detail: 'Xếp gọn vào thư mục Gia đình để mỗi tối mở ra nhắc lại.'
  },
  {
    id: 'prayer-progress',
    code: '03',
    screen: 'prayer',
    title: 'Ghi thêm diễn tiến',
    detail: '“Anh Hai vừa gọi về. Tối nay anh sẽ về kịp bữa cơm.”'
  },
  {
    id: 'prayer-answered',
    code: '04',
    screen: 'answer',
    title: 'Đánh dấu đã nhậm lời',
    detail: 'Viết đôi dòng cảm tạ và lưu thẳng vào trang Biết ơn hôm nay.'
  }
] as const

export const SEAL_THEMES: readonly {
  readonly id: SealThemeId
  readonly label: string
  readonly subtitle: string
  readonly accentHex: string
  readonly softHex: string
  readonly inkHex: string
}[] = [
  {
    id: SEAL_THEME_ID.DAISY,
    label: 'Cúc trắng',
    subtitle: 'Dấu hoa vườn sáng',
    accentHex: '#e69f24',
    softHex: '#fff3d2',
    inkHex: '#8d5312'
  },
  {
    id: SEAL_THEME_ID.STAR,
    label: 'Sao vàng',
    subtitle: 'Dấu sao cảm tạ',
    accentHex: '#d4811a',
    softHex: '#fce8be',
    inkHex: '#73400a'
  },
  {
    id: SEAL_THEME_ID.CLOUD,
    label: 'Mây êm',
    subtitle: 'Dấu trời bình an',
    accentHex: '#4f8699',
    softHex: '#e6f2f6',
    inkHex: '#245263'
  }
] as const

export const CARD_PAPER_OPTIONS: readonly {
  readonly id: CardPaperTone
  readonly label: string
}[] = [
  { id: CARD_PAPER_TONE.DAY, label: 'Giấy nắng' },
  { id: CARD_PAPER_TONE.NIGHT, label: 'Hoa đêm' }
] as const

export const TRUST_HIGHLIGHTS: readonly {
  readonly id: string
  readonly title: string
  readonly description: string
}[] = [
  {
    id: 'trust-guest',
    title: 'Viết ngay không cần tài khoản',
    description: 'Bắt đầu ở chế độ khách ngay lập tức, mọi trang viết được giữ ngay trên thiết bị của bạn.'
  },
  {
    id: 'trust-two-journals',
    title: 'Hai nhật kí trong một chiếc giỏ',
    description: 'Chuyển mượt giữa Nhật kí Biết ơn mỗi ngày và Giỏ Cầu nguyện với diễn tiến rõ ràng.'
  },
  {
    id: 'trust-quiet',
    title: 'Dịu dàng, không ồn ào',
    description: 'Không mạng xã hội, không so sánh — chỉ còn một không gian nhỏ ấm áp dành riêng cho bạn.'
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

export const FOOTER_VERSION_LINKS: readonly { readonly href: string; readonly label: string }[] = [
  { href: '/A', label: 'Bản A' },
  { href: '/B', label: 'Bản B' },
  { href: '/C', label: 'Bản C' }
] as const
