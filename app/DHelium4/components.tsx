'use client'

import Image from 'next/image'
import { useState, type FormEvent } from 'react'
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Feather,
  FlipHorizontal2,
  Flower2,
  Heart,
  MailOpen,
  Moon,
  Pause,
  Play,
  Plus,
  Send,
  Star,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  Waves,
  X
} from 'lucide-react'
import starImg from '@landingpage/assets/star.webp'
import { moods, questions, screens, type Screen } from '@landingpage/app/content'
import {
  ALTERNATE_LINKS,
  ATMOSPHERE_CHOICES,
  ATMOSPHERE_MODE,
  BRAND_NAME,
  CARD_SIDE,
  CHAPTER_STOPS,
  FAQ_SECTION_ID,
  MAX_DRAFT_LENGTH,
  MOOD_WEATHER_META,
  PAPER_PALETTE_LIST,
  PREVIEW_TOUR,
  SEAL_OPTIONS,
  SEAL_THEME,
  type AtmosphereMode,
  type BasketNoteItem,
  type CardSide,
  type ChapterId,
  type PaperPalette,
  type SealTheme
} from '@landingpage/app/DHelium4/constants'
import type { BasketScreenAnchor } from '@landingpage/app/DHelium4/scene'

const ATMOSPHERE_ICON_MAP = {
  [ATMOSPHERE_MODE.AUTO]: Waves,
  [ATMOSPHERE_MODE.JADE_MORNING]: Sun,
  [ATMOSPHERE_MODE.CORAL_DUSK]: Sunset,
  [ATMOSPHERE_MODE.STARLIGHT_LAGOON]: Moon
} as const

const SEAL_ICON_MAP = {
  [SEAL_THEME.DAISY]: Flower2,
  [SEAL_THEME.STAR]: Star,
  [SEAL_THEME.CLOUD]: Feather
} as const

interface TopGlassBarProps {
  readonly activeChapter: number
  readonly home: string
  readonly audioOn: boolean
  readonly paused: boolean
  readonly freeOrbit: boolean
  readonly onSelectChapter: (id: ChapterId) => void
  readonly onToggleAudio: () => void
  readonly onTogglePause: () => void
  readonly onToggleOrbit: () => void
}

export const TopGlassBar = ({
  activeChapter,
  home,
  audioOn,
  paused,
  freeOrbit,
  onSelectChapter,
  onToggleAudio,
  onTogglePause,
  onToggleOrbit
}: TopGlassBarProps) => (
  <header className='h4-topbar'>
    <a
      className='h4-brand'
      href={`#${CHAPTER_STOPS[0].id}`}
      onClick={(e) => {
        e.preventDefault()
        onSelectChapter(CHAPTER_STOPS[0].id)
      }}
    >
      <Image unoptimized width={28} height={28} src={starImg} alt='' />
      <span>{BRAND_NAME}</span>
    </a>

    <nav className='h4-nav' aria-label='Các chương của Đảo Thác Ngọc'>
      {CHAPTER_STOPS.map((stop, idx) => (
        <button
          key={stop.id}
          type='button'
          className='h4-nav-item'
          data-active={activeChapter === idx && !freeOrbit}
          onClick={() => onSelectChapter(stop.id)}
        >
          <span>{stop.label}</span>
        </button>
      ))}
    </nav>

    <div className='h4-top-actions'>
      <button
        type='button'
        className='h4-icon-pill'
        data-active={freeOrbit}
        aria-label={freeOrbit ? 'Quay lại hành trình cuộn' : 'Khám phá đảo 360 độ'}
        title={freeOrbit ? 'Quay lại hành trình cuộn' : 'Khám phá 360°'}
        onClick={onToggleOrbit}
      >
        <Compass />
        <span className='h4-hide-sm'>{freeOrbit ? 'Thoát 360°' : '360°'}</span>
      </button>

      <button
        type='button'
        className='h4-icon-btn'
        data-active={audioOn}
        aria-label={audioOn ? 'Tắt âm thanh hộp nhạc' : 'Bật âm thanh hộp nhạc'}
        title={audioOn ? 'Tắt âm thanh' : 'Âm thanh hộp nhạc'}
        onClick={onToggleAudio}
      >
        {audioOn ? <Volume2 /> : <VolumeX />}
      </button>

      <button
        type='button'
        className='h4-icon-btn h4-hide-xs'
        data-active={paused}
        aria-label={paused ? 'Tiếp tục chuyển động 3D' : 'Tạm dừng chuyển động 3D'}
        title={paused ? 'Tiếp tục' : 'Tạm dừng'}
        onClick={onTogglePause}
      >
        {paused ? <Play /> : <Pause />}
      </button>

      <a className='h4-cta-pill' href={home} target='_blank' rel='noreferrer'>
        <span className='h4-cta-long'>Mở ứng dụng</span>
        <span className='h4-cta-short'>Mở app</span>
        <ArrowUpRight />
      </a>
    </div>
  </header>
)

interface SpatialDockProps {
  readonly atmosphereMode: AtmosphereMode
  readonly starCount: number
  readonly freeOrbit: boolean
  readonly onSelectAtmosphere: (mode: AtmosphereMode) => void
  readonly onDropStar: () => void
  readonly onOpenBasket: () => void
}

export const SpatialDock = ({
  atmosphereMode,
  starCount,
  freeOrbit,
  onSelectAtmosphere,
  onDropStar,
  onOpenBasket
}: SpatialDockProps) => (
  <div className='h4-dock' role='region' aria-label='Điều khiển ánh sáng và giỏ cảm tạ'>
    <div className='h4-dock-group' role='group' aria-label='Chọn thời điểm ánh sáng'>
      {ATMOSPHERE_CHOICES.map((choice) => {
        const Icon = ATMOSPHERE_ICON_MAP[choice.id]
        const selected = atmosphereMode === choice.id
        return (
          <button
            key={choice.id}
            type='button'
            className='h4-dock-chip'
            aria-pressed={selected}
            onClick={() => onSelectAtmosphere(choice.id)}
          >
            <Icon />
            <span>{choice.label}</span>
          </button>
        )
      })}
    </div>

    <div className='h4-dock-divider' aria-hidden='true' />

    <div className='h4-dock-basket-actions'>
      <button type='button' className='h4-dock-star-btn' onClick={onDropStar}>
        <Star />
        <span>Thả sao</span>
      </button>

      <button type='button' className='h4-dock-open-btn' onClick={onOpenBasket}>
        <MailOpen />
        <span>Mở giỏ</span>
        <strong className='h4-count-badge' aria-label={`${starCount} ngôi sao trong giỏ`}>
          {starCount}
        </strong>
      </button>
    </div>

    {freeOrbit && <span className='h4-dock-hint'>Kéo xoay · Cuộn thu phóng · Chạm 3D</span>}
  </div>
)

interface ChapterProgressRailProps {
  readonly activeChapter: number
  readonly scrollProgress: number
  readonly onSelectChapter: (id: ChapterId) => void
}

export const ChapterProgressRail = ({
  activeChapter,
  scrollProgress,
  onSelectChapter
}: ChapterProgressRailProps) => (
  <aside className='h4-rail' aria-label='Tiến trình hành trình'>
    <div className='h4-rail-track' aria-hidden='true'>
      <span className='h4-rail-fill' style={{ height: `${Math.round(scrollProgress * 100)}%` }} />
    </div>
    {CHAPTER_STOPS.map((stop, idx) => (
      <button
        key={stop.id}
        type='button'
        className='h4-rail-dot'
        data-active={activeChapter === idx}
        aria-label={`${stop.code} · ${stop.label}`}
        title={stop.label}
        onClick={() => onSelectChapter(stop.id)}
      >
        <i aria-hidden='true' />
        <span>{stop.label}</span>
      </button>
    ))}
  </aside>
)

interface BasketSpatialBeaconProps {
  readonly anchor: BasketScreenAnchor
  readonly starCount: number
  readonly onTapBasket: () => void
  readonly onOpenBasket: () => void
}

export const BasketSpatialBeacon = ({
  anchor,
  starCount,
  onTapBasket,
  onOpenBasket
}: BasketSpatialBeaconProps) => {
  if (!anchor.visible) return null
  return (
    <div
      className='h4-beacon-wrap'
      data-hovered={anchor.hovered}
      style={{ left: `${anchor.x}px`, top: `${anchor.y}px` }}
    >
      <button type='button' className='h4-beacon-btn' onClick={onTapBasket}>
        <Star />
        <span>Chạm giỏ thả sao</span>
      </button>
      <button
        type='button'
        className='h4-beacon-peek'
        aria-label={`Xem ${starCount} điều trong giỏ cảm tạ`}
        onClick={onOpenBasket}
      >
        <MailOpen />
        <span>{starCount}</span>
      </button>
    </div>
  )
}

interface BasketWhisperCardProps {
  readonly note: BasketNoteItem | null
  readonly side: 'left' | 'right'
  readonly onOpenBasket: () => void
  readonly onDismiss: () => void
}

export const BasketWhisperCard = ({ note, side, onOpenBasket, onDismiss }: BasketWhisperCardProps) => {
  if (!note) return null
  return (
    <div className='h4-whisper' data-side={side} role='status' aria-live='polite'>
      <div className='h4-whisper-head'>
        <span className='h4-whisper-tag'>
          <Heart />
          Từ giỏ cảm tạ · {note.mood}
        </span>
        <button type='button' className='h4-whisper-close' aria-label='Ẩn mẩu cảm tạ' onClick={onDismiss}>
          <X />
        </button>
      </div>
      <p className='h4-whisper-text'>“{note.text}”</p>
      <button type='button' className='h4-whisper-link' onClick={onOpenBasket}>
        Xem tất cả trong giỏ <ChevronRight />
      </button>
    </div>
  )
}

interface BasketDrawerModalProps {
  readonly open: boolean
  readonly notes: readonly BasketNoteItem[]
  readonly starCount: number
  readonly onClose: () => void
  readonly onAddNote: (text: string, moodName: string) => void
  readonly onDropStar: () => void
}

export const BasketDrawerModal = ({
  open,
  notes,
  starCount,
  onClose,
  onAddNote,
  onDropStar
}: BasketDrawerModalProps) => {
  const [newText, setNewText] = useState('')
  const [selectedMood, setSelectedMood] = useState<string>(moods[1].name)

  if (!open) return null

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const clean = newText.trim()
    if (!clean) return
    onAddNote(clean, selectedMood)
    setNewText('')
  }

  return (
    <div className='h4-modal-backdrop' role='dialog' aria-modal='true' aria-label='Bên trong giỏ cảm tạ' onClick={onClose}>
      <div className='h4-modal-panel' onClick={(e) => e.stopPropagation()}>
        <div className='h4-modal-head'>
          <div>
            <span className='h4-eyebrow'>Chiếc giỏ mây của bạn</span>
            <h3>Bên trong giỏ cảm tạ</h3>
          </div>
          <button type='button' className='h4-icon-btn' aria-label='Đóng giỏ cảm tạ' onClick={onClose}>
            <X />
          </button>
        </div>

        <div className='h4-modal-summary'>
          <div className='h4-modal-stat'>
            <Star />
            <span>
              <strong>{starCount}</strong> ngôi sao đang sáng trong giỏ
            </span>
          </div>
          <button type='button' className='h4-secondary-btn' onClick={onDropStar}>
            <Plus /> Thả thêm 1 sao
          </button>
        </div>

        <form className='h4-modal-form' onSubmit={handleSubmit}>
          <div className='h4-modal-moods' role='group' aria-label='Chọn tâm trạng cho lời cảm tạ'>
            {moods.map((m) => (
              <button
                key={m.name}
                type='button'
                className='h4-chip-sm'
                aria-pressed={selectedMood === m.name}
                onClick={() => setSelectedMood(m.name)}
              >
                {m.name}
              </button>
            ))}
          </div>

          <div className='h4-modal-input-row'>
            <input
              type='text'
              value={newText}
              maxLength={MAX_DRAFT_LENGTH}
              placeholder='Ghi nhanh một điều biết ơn để thả vào giỏ…'
              aria-label='Lời cảm tạ mới'
              onChange={(e) => setNewText(e.target.value)}
            />
            <button type='submit' className='h4-primary-btn' disabled={!newText.trim()}>
              <Send /> Thả vào giỏ
            </button>
          </div>
        </form>

        <ul className='h4-note-list'>
          {notes.map((item) => (
            <li key={item.id} className='h4-note-item'>
              <div className='h4-note-meta'>
                <span className='h4-note-mood'>{item.mood}</span>
                <time>{item.dateLabel}</time>
              </div>
              <p>{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

interface MoodSelectorStripProps {
  readonly activeIndex: number
  readonly onSelect: (index: number) => void
}

export const MoodSelectorStrip = ({ activeIndex, onSelect }: MoodSelectorStripProps) => (
  <div className='h4-mood-grid' role='group' aria-label='Chọn tâm trạng hôm nay'>
    {moods.map((item, idx) => {
      const selected = idx === activeIndex
      const weather = MOOD_WEATHER_META[idx]
      return (
        <button
          key={item.name}
          type='button'
          className='h4-mood-card'
          aria-pressed={selected}
          onClick={() => onSelect(idx)}
        >
          <Image unoptimized width={32} height={32} src={item.icon} alt='' />
          <strong>{item.name}</strong>
          <small>{weather.weatherLabel}</small>
          {selected && (
            <i className='h4-mood-check' aria-hidden='true'>
              <Check />
            </i>
          )}
        </button>
      )
    })}
  </div>
)

interface KeepsakeDesignerPanelProps {
  readonly text: string
  readonly seal: SealTheme
  readonly palette: PaperPalette
  readonly side: CardSide
  readonly saving: boolean
  readonly onTextChange: (val: string) => void
  readonly onSelectSeal: (seal: SealTheme) => void
  readonly onSelectPalette: (palette: PaperPalette) => void
  readonly onToggleSide: () => void
  readonly onDownload: () => void
}

export const KeepsakeDesignerPanel = ({
  text,
  seal,
  palette,
  side,
  saving,
  onTextChange,
  onSelectSeal,
  onSelectPalette,
  onToggleSide,
  onDownload
}: KeepsakeDesignerPanelProps) => (
  <div className='h4-keepsake-controls'>
    <label className='h4-field-label' htmlFor='h4-keepsake-input'>
      Câu cảm tạ in trên tấm thẻ 3D
    </label>
    <textarea
      id='h4-keepsake-input'
      className='h4-textarea'
      rows={2}
      maxLength={MAX_DRAFT_LENGTH}
      value={text}
      onChange={(e) => onTextChange(e.target.value)}
    />

    <div className='h4-control-block'>
      <span className='h4-field-label'>Dấu sáp kỷ niệm</span>
      <div className='h4-pill-row' role='group' aria-label='Chọn dấu sáp kỷ niệm'>
        {SEAL_OPTIONS.map((opt) => {
          const Icon = SEAL_ICON_MAP[opt.id]
          return (
            <button
              key={opt.id}
              type='button'
              className='h4-chip-sm'
              aria-pressed={seal === opt.id}
              onClick={() => onSelectSeal(opt.id)}
            >
              <Icon />
              <span>{opt.label}</span>
            </button>
          )
        })}
      </div>
    </div>

    <div className='h4-control-block'>
      <span className='h4-field-label'>Chất liệu giấy thủ công</span>
      <div className='h4-pill-row' role='group' aria-label='Chọn chất liệu giấy'>
        {PAPER_PALETTE_LIST.map((pal) => (
          <button
            key={pal.id}
            type='button'
            className='h4-chip-sm'
            aria-pressed={palette === pal.id}
            onClick={() => onSelectPalette(pal.id)}
          >
            <i className='h4-swatch' style={{ background: pal.bgHex, borderColor: pal.borderHex }} aria-hidden='true' />
            <span>{pal.label}</span>
          </button>
        ))}
      </div>
    </div>

    <div className='h4-action-row'>
      <button type='button' className='h4-secondary-btn' onClick={onToggleSide}>
        <FlipHorizontal2 />
        <span>{side === CARD_SIDE.FRONT ? 'Lật mặt sau' : 'Xem mặt trước'}</span>
      </button>
      <button type='button' className='h4-primary-btn' disabled={saving} onClick={onDownload}>
        <Download />
        <span>{saving ? 'Đang xuất PNG…' : 'Tải thẻ PNG'}</span>
      </button>
    </div>
  </div>
)

interface AppScreenLightboxProps {
  readonly screen: Screen | null
  readonly onClose: () => void
  readonly onStep: (delta: number) => void
}

export const AppScreenLightbox = ({ screen, onClose, onStep }: AppScreenLightboxProps) => {
  if (!screen) return null
  const entry = screens[screen]
  const index = PREVIEW_TOUR.indexOf(screen)

  return (
    <div className='h4-modal-backdrop' role='dialog' aria-modal='true' aria-label={entry.title} onClick={onClose}>
      <div className='h4-lightbox' onClick={(e) => e.stopPropagation()}>
        <div className='h4-lightbox-head'>
          <div>
            <span className='h4-eyebrow'>Giao diện thực tế · {BRAND_NAME}</span>
            <h3>{entry.title}</h3>
          </div>
          <button type='button' className='h4-icon-btn' aria-label='Đóng xem màn hình' onClick={onClose}>
            <X />
          </button>
        </div>

        <div className='h4-lightbox-stage'>
          <button type='button' className='h4-icon-btn' aria-label='Màn hình trước' onClick={() => onStep(-1)}>
            <ChevronLeft />
          </button>
          <div className='h4-phone-frame'>
            <Image unoptimized src={entry.image} alt={entry.title} />
          </div>
          <button type='button' className='h4-icon-btn' aria-label='Màn hình kế tiếp' onClick={() => onStep(1)}>
            <ChevronRight />
          </button>
        </div>

        <p className='h4-lightbox-index'>
          Màn hình {index + 1} / {PREVIEW_TOUR.length}
        </p>
      </div>
    </div>
  )
}

export const FaqAccordion = () => {
  const [openIdx, setOpenIdx] = useState<number>(0)
  return (
    <section id={FAQ_SECTION_ID} className='h4-faq'>
      <div className='h4-faq-header'>
        <span className='h4-eyebrow'>Giải đáp nhanh</span>
        <h2>Bắt đầu thật nhẹ nhàng cùng {BRAND_NAME}</h2>
      </div>
      <div className='h4-faq-list'>
        {questions.map(([q, a], idx) => {
          const expanded = openIdx === idx
          return (
            <div key={q} className='h4-faq-item' data-open={expanded}>
              <button
                type='button'
                className='h4-faq-trigger'
                aria-expanded={expanded}
                onClick={() => setOpenIdx(expanded ? -1 : idx)}
              >
                <span>{q}</span>
                <ChevronDown />
              </button>
              {expanded && <p className='h4-faq-body'>{a}</p>}
            </div>
          )
        })}
      </div>
    </section>
  )
}

interface FloatingToastProps {
  readonly message: string | null
}

export const FloatingToast = ({ message }: FloatingToastProps) => {
  if (!message) return null
  return (
    <div className='h4-toast' role='status' aria-live='polite'>
      <Star />
      <span>{message}</span>
    </div>
  )
}

interface FooterBarProps {
  readonly home: string
}

export const FooterBar = ({ home }: FooterBarProps) => {
  const baseHref = home.replace(/\/$/, '')
  return (
    <footer className='h4-footer'>
      <div className='h4-footer-top'>
        <div className='h4-footer-brand'>
          <Image unoptimized width={28} height={28} src={starImg} alt='' />
          <div>
            <strong>{BRAND_NAME}</strong>
            <p>Không gian lưu giữ lòng biết ơn và lời cầu nguyện mỗi ngày.</p>
          </div>
        </div>
        <div className='h4-footer-cta'>
          <a className='h4-primary-btn' href={home} target='_blank' rel='noreferrer'>
            <span>Mở {BRAND_NAME} ngay</span>
            <ArrowUpRight />
          </a>
        </div>
      </div>

      <div className='h4-footer-bottom'>
        <div className='h4-footer-links'>
          <a href={`${baseHref}/privacy`} target='_blank' rel='noreferrer'>
            Chính sách bảo mật
          </a>
          <a href={`${baseHref}/account-deletion`} target='_blank' rel='noreferrer'>
            Xóa tài khoản
          </a>
        </div>

        <div className='h4-footer-links'>
          {ALTERNATE_LINKS.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  )
}
