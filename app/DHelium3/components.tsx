'use client'

import Image from 'next/image'
import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Cloud,
  Compass,
  Download,
  FlipHorizontal2,
  Flower2,
  Heart,
  MailOpen,
  Moon,
  Pause,
  Play,
  Star,
  Sun,
  Volume2,
  VolumeX,
  X
} from 'lucide-react'
import starImg from '@landingpage/assets/star.webp'
import { moods, questions, screens, type Screen } from '@landingpage/app/content'
import {
  BRAND_NAME,
  CARD_SIDE_OPTIONS,
  CHAPTER_STOPS,
  FAQ_SECTION_ID,
  LIGHTING_OVERRIDE,
  MOOD_ATMOSPHERES,
  PAPER_PALETTES,
  PREVIEW_TOUR,
  SEAL_THEME,
  SEAL_THEMES,
  type BasketNoteItem,
  type CardSide,
  type ChapterId,
  type LightingOverride,
  type PaperPalette,
  type SealTheme
} from '@landingpage/app/DHelium3/constants'

const SEAL_ICON_MAP = {
  [SEAL_THEME.DAISY]: Flower2,
  [SEAL_THEME.STAR]: Star,
  [SEAL_THEME.CLOUD]: Cloud
} as const

interface TopBarProps {
  readonly activeChapter: number
  readonly homeUrl: string
  readonly audioOn: boolean
  readonly freeOrbit: boolean
  readonly paused: boolean
  readonly lighting: LightingOverride
  readonly isDarkUi: boolean
  readonly onJumpChapter: (id: ChapterId) => void
  readonly onJumpFaq: () => void
  readonly onToggleAudio: () => void
  readonly onToggleOrbit: () => void
  readonly onTogglePause: () => void
  readonly onCycleLighting: () => void
}

export const TopNavigationBar = ({
  activeChapter,
  homeUrl,
  audioOn,
  freeOrbit,
  paused,
  lighting,
  isDarkUi,
  onJumpChapter,
  onJumpFaq,
  onToggleAudio,
  onToggleOrbit,
  onTogglePause,
  onCycleLighting
}: TopBarProps) => {
  const lightLabel =
    lighting === LIGHTING_OVERRIDE.AUTO
      ? 'Ánh sáng tự động'
      : lighting === LIGHTING_OVERRIDE.DAY
        ? 'Chế độ ban ngày'
        : 'Chế độ đêm sao'

  return (
    <header className={`h3-topbar ${isDarkUi ? 'is-dark' : ''}`}>
      <a className='h3-brand' href={`#${CHAPTER_STOPS[0].id}`} onClick={(e) => {
        e.preventDefault()
        onJumpChapter(CHAPTER_STOPS[0].id)
      }}>
        <Image unoptimized src={starImg} width={28} height={28} alt='' />
        <span>{BRAND_NAME}</span>
      </a>

      <nav className='h3-rail' aria-label='Các góc nhà kính'>
        {CHAPTER_STOPS.map((stop, idx) => (
          <button
            key={stop.id}
            type='button'
            className={`h3-rail-btn ${activeChapter === idx ? 'is-active' : ''}`}
            aria-current={activeChapter === idx ? 'step' : undefined}
            onClick={() => onJumpChapter(stop.id)}
          >
            <span className='h3-rail-dot' aria-hidden='true' />
            <span className='h3-rail-label'>{stop.label}</span>
          </button>
        ))}
        <button type='button' className='h3-rail-btn' onClick={onJumpFaq}>
          <span className='h3-rail-label'>Hỏi đáp</span>
        </button>
      </nav>

      <div className='h3-tools'>
        <button
          type='button'
          className={`h3-icon-btn ${audioOn ? 'is-on' : ''}`}
          aria-label={audioOn ? 'Tắt âm thanh nhà kính' : 'Bật âm thanh nhà kính'}
          title={audioOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
          onClick={onToggleAudio}
        >
          {audioOn ? <Volume2 /> : <VolumeX />}
        </button>
        <button
          type='button'
          className={`h3-icon-btn ${freeOrbit ? 'is-on' : ''}`}
          aria-label={freeOrbit ? 'Quay về hành trình cuộn' : 'Xoay 360 độ ngắm nhà kính'}
          title={freeOrbit ? 'Thoát xoay 360°' : 'Xoay 360°'}
          onClick={onToggleOrbit}
        >
          <Compass />
        </button>
        <button
          type='button'
          className={`h3-icon-btn ${lighting !== LIGHTING_OVERRIDE.AUTO ? 'is-on' : ''}`}
          aria-label={lightLabel}
          title={lightLabel}
          onClick={onCycleLighting}
        >
          {lighting === LIGHTING_OVERRIDE.NIGHT ? <Moon /> : <Sun />}
        </button>
        <button
          type='button'
          className={`h3-icon-btn ${paused ? 'is-on' : ''}`}
          aria-label={paused ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động'}
          title={paused ? 'Tiếp tục' : 'Tạm dừng'}
          onClick={onTogglePause}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <a className='h3-app-cta' href={homeUrl}>
          <span>Vào app</span>
          <ArrowUpRight />
        </a>
      </div>
    </header>
  )
}

interface MoodWeatherSelectorProps {
  readonly activeIndex: number
  readonly onSelect: (index: number) => void
}

export const MoodWeatherSelector = ({ activeIndex, onSelect }: MoodWeatherSelectorProps) => (
  <div className='h3-mood-grid' role='group' aria-label='Chọn tâm trạng đổi ánh sáng nhà kính'>
    {moods.map((item, idx) => {
      const selected = idx === activeIndex
      const weather = MOOD_ATMOSPHERES[idx]
      return (
        <button
          key={item.name}
          type='button'
          className={`h3-mood-pill ${selected ? 'is-selected' : ''}`}
          aria-pressed={selected}
          onClick={() => onSelect(idx)}
        >
          <Image unoptimized src={item.icon} alt='' width={28} height={28} />
          <strong>{item.name}</strong>
          <span>{weather.weatherLabel}</span>
          {selected && (
            <i className='h3-mood-tick' aria-hidden='true'>
              <Check />
            </i>
          )}
        </button>
      )
    })}
  </div>
)

interface BasketModalProps {
  readonly open: boolean
  readonly notes: readonly BasketNoteItem[]
  readonly starCount: number
  readonly onClose: () => void
  readonly onDropMore: () => void
  readonly onGoWrite: () => void
}

export const BasketNotesModal = ({
  open,
  notes,
  starCount,
  onClose,
  onDropMore,
  onGoWrite
}: BasketModalProps) => {
  if (!open) return null
  return (
    <div className='h3-modal-backdrop' role='dialog' aria-modal='true' aria-label='Những điều trong giỏ cảm tạ' onClick={onClose}>
      <div className='h3-modal-card' onClick={(e) => e.stopPropagation()}>
        <div className='h3-modal-head'>
          <div>
            <p className='h3-eyebrow'>Trong chiếc giỏ mây</p>
            <h3>{starCount} ngôi sao · {notes.length} lời nhắn</h3>
          </div>
          <button type='button' className='h3-close-btn' aria-label='Đóng giỏ cảm tạ' onClick={onClose}>
            <X />
          </button>
        </div>

        <div className='h3-basket-list'>
          {notes.map((item) => (
            <article key={item.id} className='h3-basket-note'>
              <div className='h3-basket-note-meta'>
                <span className='h3-basket-dot' style={{ backgroundColor: item.accentHex }} />
                <span>{item.dateLabel}</span>
                <span className='h3-basket-sep'>·</span>
                <span>{item.moodLabel}</span>
              </div>
              <p>“{item.text}”</p>
            </article>
          ))}
        </div>

        <div className='h3-modal-actions'>
          <button type='button' className='h3-btn-primary' onClick={onDropMore}>
            <Star />
            <span>Thả thêm ngôi sao</span>
          </button>
          <button
            type='button'
            className='h3-btn-secondary'
            onClick={() => {
              onClose()
              onGoWrite()
            }}
          >
            <MailOpen />
            <span>Viết điều mới</span>
          </button>
        </div>
      </div>
    </div>
  )
}

interface LightboxProps {
  readonly screen: Screen | null
  readonly onChange: (screen: Screen | null) => void
}

export const AppScreenLightbox = ({ screen, onChange }: LightboxProps) => {
  if (!screen) return null
  const idx = PREVIEW_TOUR.indexOf(screen)
  const item = screens[screen]
  const goPrev = () => onChange(PREVIEW_TOUR[(idx - 1 + PREVIEW_TOUR.length) % PREVIEW_TOUR.length])
  const goNext = () => onChange(PREVIEW_TOUR[(idx + 1) % PREVIEW_TOUR.length])

  return (
    <div className='h3-modal-backdrop' role='dialog' aria-modal='true' aria-label={item.title} onClick={() => onChange(null)}>
      <div className='h3-lightbox' onClick={(e) => e.stopPropagation()}>
        <div className='h3-modal-head'>
          <div>
            <p className='h3-eyebrow'>Giao diện thật trong {BRAND_NAME}</p>
            <h3>{item.title}</h3>
          </div>
          <button type='button' className='h3-close-btn' aria-label='Đóng xem màn hình' onClick={() => onChange(null)}>
            <X />
          </button>
        </div>

        <div className='h3-lightbox-stage'>
          <button type='button' className='h3-nav-arrow' aria-label='Màn trước' onClick={goPrev}>
            <ArrowLeft />
          </button>
          <div className='h3-phone-frame'>
            <Image unoptimized src={item.image} alt={item.title} />
          </div>
          <button type='button' className='h3-nav-arrow' aria-label='Màn kế tiếp' onClick={goNext}>
            <ArrowRight />
          </button>
        </div>

        <div className='h3-lightbox-dots'>
          {PREVIEW_TOUR.map((s) => (
            <button
              key={s}
              type='button'
              className={`h3-tour-dot ${s === screen ? 'is-active' : ''}`}
              aria-label={screens[s].title}
              onClick={() => onChange(s)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

interface KeepsakeControlsProps {
  readonly text: string
  readonly seal: SealTheme
  readonly palette: PaperPalette
  readonly side: CardSide
  readonly onChangeText: (val: string) => void
  readonly onChangeSeal: (seal: SealTheme) => void
  readonly onChangePalette: (palette: PaperPalette) => void
  readonly onToggleSide: (side: CardSide) => void
  readonly onSavePng: () => void
}

export const KeepsakeCustomizePanel = ({
  text,
  seal,
  palette,
  side,
  onChangeText,
  onChangeSeal,
  onChangePalette,
  onToggleSide,
  onSavePng
}: KeepsakeControlsProps) => (
  <div className='h3-keepsake-controls'>
    <label className='h3-field'>
      <span>Lời nhắn trên tấm thẻ</span>
      <textarea
        rows={2}
        maxLength={140}
        value={text}
        onChange={(e) => onChangeText(e.target.value)}
        placeholder='Viết một câu nhỏ bạn muốn giữ lại…'
      />
    </label>

    <div className='h3-control-row'>
      <span className='h3-control-label'>Con dấu</span>
      <div className='h3-chip-group'>
        {SEAL_THEMES.map((item) => {
          const Icon = SEAL_ICON_MAP[item.id]
          return (
            <button
              key={item.id}
              type='button'
              className={`h3-chip ${seal === item.id ? 'is-selected' : ''}`}
              aria-pressed={seal === item.id}
              onClick={() => onChangeSeal(item.id)}
            >
              <Icon />
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>
    </div>

    <div className='h3-control-row'>
      <span className='h3-control-label'>Màu giấy</span>
      <div className='h3-chip-group'>
        {PAPER_PALETTES.map((p) => (
          <button
            key={p.id}
            type='button'
            className={`h3-chip ${palette === p.id ? 'is-selected' : ''}`}
            aria-pressed={palette === p.id}
            onClick={() => onChangePalette(p.id)}
          >
            <i className={`h3-swatch ${p.swatchClass}`} aria-hidden='true' />
            <span>{p.label}</span>
          </button>
        ))}
      </div>
    </div>

    <div className='h3-control-row'>
      <span className='h3-control-label'>Góc xem</span>
      <div className='h3-chip-group'>
        {CARD_SIDE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type='button'
            className={`h3-chip ${side === opt.id ? 'is-selected' : ''}`}
            aria-pressed={side === opt.id}
            onClick={() => onToggleSide(opt.id)}
          >
            <FlipHorizontal2 />
            <span>{opt.label}</span>
          </button>
        ))}
      </div>
    </div>

    <div className='h3-actions'>
      <button type='button' className='h3-btn-primary' onClick={onSavePng}>
        <Download />
        <span>Lưu thẻ ảnh PNG</span>
      </button>
    </div>
  </div>
)

export const FaqAccordion = () => {
  const [openIdx, setOpenIdx] = useState<number>(0)
  return (
    <section id={FAQ_SECTION_ID} className='h3-faq-section' aria-label='Câu hỏi thường gặp'>
      <div className='h3-faq-inner'>
        <div className='h3-faq-head'>
          <p className='h3-eyebrow'>Giải đáp nhanh</p>
          <h2>Một vài điều nhỏ trước khi bạn bắt đầu viết</h2>
        </div>
        <div className='h3-faq-list'>
          {questions.map(([q, a], idx) => {
            const expanded = openIdx === idx
            return (
              <div key={q} className={`h3-faq-item ${expanded ? 'is-open' : ''}`}>
                <button
                  type='button'
                  className='h3-faq-trigger'
                  aria-expanded={expanded}
                  onClick={() => setOpenIdx(expanded ? -1 : idx)}
                >
                  <span>{q}</span>
                  <ChevronDown />
                </button>
                {expanded && <p className='h3-faq-answer'>{a}</p>}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

interface ToastProps {
  readonly message: string | null
}

export const FloatingToast = ({ message }: ToastProps) => (
  <div className={`h3-toast ${message ? 'is-visible' : ''}`} role='status' aria-live='polite'>
    <Heart />
    <span>{message ?? ''}</span>
  </div>
)
