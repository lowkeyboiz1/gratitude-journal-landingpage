import { screens, type Screen } from '../content'
import {
  BRAND_LABEL,
  CARD_SIDE,
  CARD_SIDE_OPTIONS,
  FOOTER_LINKS,
  GARDEN_SPECIES,
  GARDEN_SPECIES_OPTIONS,
  GARDEN_TIERS,
  KEEPSAKE_FILENAME,
  MAX_DRAFT_LENGTH,
  MEMORY_CARDS,
  MOOD_AMBIENT_TINT,
  PRAYER_FLOW_STEPS,
  PREVIEW_TOUR,
  QUICK_GRATITUDE_CHIPS,
  RIBBON_THEME,
  RIBBON_THEMES,
  RIBBON_THEME_MAP,
  STAGE_STATUS,
  type CardSide,
  type GardenSpecies,
  type RibbonTheme,
  type StageStatus
} from '../DHelium/constants'

export {
  BRAND_LABEL,
  CARD_SIDE,
  CARD_SIDE_OPTIONS,
  FOOTER_LINKS,
  GARDEN_SPECIES,
  GARDEN_SPECIES_OPTIONS,
  GARDEN_TIERS,
  KEEPSAKE_FILENAME,
  MAX_DRAFT_LENGTH,
  MEMORY_CARDS,
  MOOD_AMBIENT_TINT,
  PRAYER_FLOW_STEPS,
  PREVIEW_TOUR,
  QUICK_GRATITUDE_CHIPS,
  RIBBON_THEME,
  RIBBON_THEMES,
  RIBBON_THEME_MAP,
  STAGE_STATUS,
  type CardSide,
  type GardenSpecies,
  type RibbonTheme,
  type StageStatus
}

export const REALM_ID = {
  SANCTUARY: 'dao-gio',
  GLASSHOUSE: 'nha-kinh',
  SPIRAL: 'thu-vien-gio',
  ARCHIPELAGO: 'vuon-ba-tang',
  OBSERVATORY: 'dai-dem-sao',
  ATELIER: 'xuong-ky-niem'
} as const

export type RealmId = (typeof REALM_ID)[keyof typeof REALM_ID]

export const FAQ_ID = 'dh1-faq'

export interface RealmStopConfig {
  readonly id: RealmId
  readonly label: string
  readonly eyebrow: string
  readonly anchor: readonly [number, number, number]
  readonly side: 'left' | 'right'
}

// Spacious cosmic spacing (76 units apart) guarantees 100% pure planet isolation & smooth nebula flights!
export const REALM_STOPS: readonly RealmStopConfig[] = [
  { id: REALM_ID.SANCTUARY, label: 'Hành tinh mây', eyebrow: 'Grati Memo', anchor: [0, 0, 0], side: 'left' },
  { id: REALM_ID.GLASSHOUSE, label: 'Nhà kính', eyebrow: 'Hành tinh nhà kính', anchor: [76, 1.8, -16], side: 'right' },
  { id: REALM_ID.SPIRAL, label: 'Thư gió', eyebrow: 'Hành tinh thư gió', anchor: [152, 2.8, 6], side: 'left' },
  { id: REALM_ID.ARCHIPELAGO, label: 'Vườn hoa', eyebrow: 'Hành tinh vườn hoa', anchor: [228, 1.4, -12], side: 'right' },
  { id: REALM_ID.OBSERVATORY, label: 'Đêm sao', eyebrow: 'Hành tinh đêm sao', anchor: [304, 2.2, 8], side: 'left' },
  { id: REALM_ID.ATELIER, label: 'Lưu giữ', eyebrow: 'Hành tinh lưu giữ', anchor: [380, 1.6, -10], side: 'right' }
] as const

export const REALM_MAP: Record<RealmId, RealmStopConfig> = {
  [REALM_ID.SANCTUARY]: REALM_STOPS[0],
  [REALM_ID.GLASSHOUSE]: REALM_STOPS[1],
  [REALM_ID.SPIRAL]: REALM_STOPS[2],
  [REALM_ID.ARCHIPELAGO]: REALM_STOPS[3],
  [REALM_ID.OBSERVATORY]: REALM_STOPS[4],
  [REALM_ID.ATELIER]: REALM_STOPS[5]
}

export const WORLD_TOAST = {
  STAR_LAUNCHED: 'star_launched',
  MEMORY_DRAWN: 'memory_drawn',
  GARDEN_WATERED: 'garden_watered',
  LANTERN_RELEASED: 'lantern_released',
  KEEPSAKE_SAVED: 'keepsake_saved'
} as const

export type WorldToast = (typeof WORLD_TOAST)[keyof typeof WORLD_TOAST]

export const WORLD_TOAST_MAP: Record<WorldToast, string> = {
  [WORLD_TOAST.STAR_LAUNCHED]: 'Ngôi sao đã bay khỏi hành tinh nhà kính',
  [WORLD_TOAST.MEMORY_DRAWN]: 'Đã xoay vòng quỹ đạo sang lá thư mới',
  [WORLD_TOAST.GARDEN_WATERED]: 'Đã tưới nước cho mặt trăng hoa',
  [WORLD_TOAST.LANTERN_RELEASED]: 'Đã thả đèn trời lên hành tinh đêm sao',
  [WORLD_TOAST.KEEPSAKE_SAVED]: 'Đã lưu thẻ cảm tạ về máy'
}

export const REALM_PILLARS: readonly string[] = ['Hành tinh cảm tạ', 'Mặt trăng vườn hoa', 'Hành tinh đêm sao'] as const

export const TIER_WORLD_Y: readonly number[] = [-1.6, 0.2, 2.0] as const

export const TOTAL_REALMS = REALM_STOPS.length
export const MAX_REALM_INDEX = TOTAL_REALMS - 1

export const PREVIEW_TITLE = (screen: Screen) => screens[screen].title
export const ALTERNATE_LINKS: readonly { readonly label: string; readonly href: string }[] = [
  { label: 'Bản DHelium', href: '/DHelium' },
  { label: 'Bản A', href: '/A' },
  { label: 'Bản B', href: '/B' },
  { label: 'Bản C', href: '/C' }
] as const
