'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Download,
  FlipHorizontal2,
  Flower2,
  Pause,
  Play,
  Star,
  Volume2,
  VolumeX,
  X
} from 'lucide-react'
import starImg from '@landingpage/assets/star.webp'
import { moods, questions, screens, type Screen } from '@landingpage/app/content'
import {
  BASKET_NOTE_ORIGIN,
  BRAND_NAME,
  CARD_SIDE,
  CARD_SIDE_OPTIONS,
  CHAPTER_STOPS,
  MOOD_SKIES,
  PAPER_PALETTES,
  PREVIEW_TOUR,
  SEAL_THEME,
  SEAL_THEMES,
  TOAST_KIND,
  type BasketNoteItem,
  type CardSide,
  type ChapterId,
  type PaperPalette,
  type SealTheme,
  type ToastKind
} from '@landingpage/app/DHelium5/constants'

const SEAL_ICON_MAP = {
  [SEAL_THEME.DAISY]: Flower2,
  [SEAL_THEME.STAR]: Star,
  [SEAL_THEME.CLOUD]: Cloud
} as const

const TOAST_TONE_CLASS: Record<ToastKind, string> = {
  [TOAST_KIND.INFO]: 'dh5-toast--info',
  [TOAST_KIND.STAR]: 'dh5-toast--star',
  [TOAST_KIND.WISH]: 'dh5-toast--wish',
  [TOAST_KIND.SAVED]: 'dh5-toast--saved',
  [TOAST_KIND.LAMB]: 'dh5-toast--lamb'
}

const ORIGIN_LABEL_MAP = {
  [BASKET_NOTE_ORIGIN.GRATITUDE]: 'Cảm tạ',
  [BASKET_NOTE_ORIGIN.PRAYER]: 'Cầu nguyện',
  [BASKET_NOTE_ORIGIN.STAR_TAP]: 'Sao sáng'
} as const

interface TopBarProps {
  readonly home: string
  readonly activeChapter: number
  readonly starCount: number
  readonly audioOn: boolean
  readonly paused: boolean
  readonly onNavigate: (id: ChapterId) => void
  readonly onToggleAudio: () => void
  readonly onTogglePause: () => void
  readonly onOpenBasket: () => void
}

export const TopBar = ({
  home,
  activeChapter,
  starCount,
  audioOn,
  paused,
  onNavigate,
  onToggleAudio,
  onTogglePause,
  onOpenBasket
}: TopBarProps) => {
  const stop = CHAPTER_STOPS[activeChapter] ?? CHAPTER_STOPS[0]

  return (
    <header className='dh5-topbar'>
      <button
        type='button'
        className='dh5-brand'
        onClick={() => onNavigate(CHAPTER_STOPS[0].id)}
        aria-label={`Về đầu trang ${BRAND_NAME}`}
      >
        <Image unoptimized src={starImg} alt='' width={28} height={28} />
        <span>{BRAND_NAME}</span>
        <span className='dh5-alt-pill'>{stop.altitude}</span>
      </button>

      <nav className='dh5-topnav' aria-label='Điều hướng các chặng bay'>
        {CHAPTER_STOPS.map((item, idx) => (
          <button
            key={item.id}
            type='button'
            className={idx === activeChapter ? 'dh5-nav-link dh5-nav-link--active' : 'dh5-nav-link'}
            onClick={() => onNavigate(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className='dh5-top-actions'>
        <button
          type='button'
          className='dh5-chip-btn'
          onClick={onOpenBasket}
          aria-label={`Mở giỏ cảm tạ, đang có ${starCount} ngôi sao`}
        >
          <Star size={14} strokeWidth={2.2} />
          <span>{starCount}</span>
        </button>

        <button
          type='button'
          className='dh5-icon-btn'
          onClick={onToggleAudio}
          aria-label={audioOn ? 'Tắt âm thanh gió và chuông' : 'Bật âm thanh gió và chuông'}
          aria-pressed={audioOn}
        >
          {audioOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>

        <button
          type='button'
          className='dh5-icon-btn'
          onClick={onTogglePause}
          aria-label={paused ? 'Tiếp tục chuyển động 3D' : 'Tạm dừng chuyển động 3D'}
          aria-pressed={paused}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>

        <a className='dh5-cta-mini' href={home} target='_blank' rel='noreferrer'>
          <span>Mở ứng dụng</span>
          <ArrowUpRight size={14} />
        </a>
      </div>
    </header>
  )
}

interface AltitudeRailProps {
  readonly activeChapter: number
  readonly progress: number
  readonly onNavigate: (id: ChapterId) => void
}

export const AltitudeRail = ({ activeChapter, progress, onNavigate }: AltitudeRailProps) => {
  return (
    <aside className='dh5-rail' aria-label='Độ cao hành trình'>
      <div className='dh5-rail-track'>
        <div className='dh5-rail-fill' style={{ height: `${Math.round(progress * 100)}%` }} />
      </div>
      {CHAPTER_STOPS.map((item, idx) => (
        <button
          key={item.id}
          type='button'
          className={idx === activeChapter ? 'dh5-rail-stop dh5-rail-stop--active' : 'dh5-rail-stop'}
          onClick={() => onNavigate(item.id)}
          aria-label={`${item.code} ${item.label} (${item.altitude})`}
        >
          <span className='dh5-rail-dot' />
          <span className='dh5-rail-tip'>
            {item.code} · {item.label}
          </span>
        </button>
      ))}
    </aside>
  )
}

interface MoodWeatherBarProps {
  readonly moodIndex: number
  readonly onSelect: (index: number) => void
}

export const MoodWeatherBar = ({ moodIndex, onSelect }: MoodWeatherBarProps) => {
  return (
    <div className='dh5-mood-grid' role='radiogroup' aria-label='Chọn tâm trạng hôm nay'>
      {moods.map((mood, idx) => {
        const meta = MOOD_SKIES[idx]
        const active = idx === moodIndex
        return (
          <button
            key={mood.name}
            type='button'
            role='radio'
            aria-checked={active}
            className={active ? 'dh5-mood-btn dh5-mood-btn--active' : 'dh5-mood-btn'}
            onClick={() => onSelect(idx)}
          >
            <Image unoptimized src={mood.icon} alt='' width={32} height={32} />
            <span className='dh5-mood-name'>{mood.name}</span>
            <span className='dh5-mood-weather'>{meta?.weatherLabel ?? ''}</span>
          </button>
        )
      })}
    </div>
  )
}

interface KeepsakeControlsProps {
  readonly seal: SealTheme
  readonly palette: PaperPalette
  readonly side: CardSide
  readonly onSelectSeal: (seal: SealTheme) => void
  readonly onSelectPalette: (palette: PaperPalette) => void
  readonly onToggleSide: () => void
  readonly onDownload: () => void
}

export const KeepsakeControls = ({
  seal,
  palette,
  side,
  onSelectSeal,
  onSelectPalette,
  onToggleSide,
  onDownload
}: KeepsakeControlsProps) => {
  return (
    <div className='dh5-keepsake-panel'>
      <div className='dh5-control-group'>
        <span className='dh5-control-label'>Dấu sáp</span>
        <div className='dh5-option-row'>
          {SEAL_THEMES.map((item) => {
            const Icon = SEAL_ICON_MAP[item.id]
            const active = seal === item.id
            return (
              <button
                key={item.id}
                type='button'
                className={active ? 'dh5-pill-opt dh5-pill-opt--active' : 'dh5-pill-opt'}
                onClick={() => onSelectSeal(item.id)}
              >
                <Icon size={14} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className='dh5-control-group'>
        <span className='dh5-control-label'>Chất giấy</span>
        <div className='dh5-option-row'>
          {PAPER_PALETTES.map((p) => {
            const active = palette === p.id
            return (
              <button
                key={p.id}
                type='button'
                className={active ? 'dh5-pill-opt dh5-pill-opt--active' : 'dh5-pill-opt'}
                onClick={() => onSelectPalette(p.id)}
              >
                <span className='dh5-swatch' style={{ backgroundColor: p.bottomHex, borderColor: p.borderHex }} />
                <span>{p.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className='dh5-control-group'>
        <span className='dh5-control-label'>Góc xem</span>
        <div className='dh5-action-row'>
          <button type='button' className='dh5-btn-secondary' onClick={onToggleSide}>
            <FlipHorizontal2 size={15} />
            <span>
              {side === CARD_SIDE.FRONT ? CARD_SIDE_OPTIONS[1].label : CARD_SIDE_OPTIONS[0].label}
            </span>
          </button>
          <button type='button' className='dh5-btn-primary' onClick={onDownload}>
            <Download size={15} />
            <span>Tải vé PNG</span>
          </button>
        </div>
      </div>
    </div>
  )
}

interface BasketNotesModalProps {
  readonly open: boolean
  readonly notes: readonly BasketNoteItem[]
  readonly starCount: number
  readonly onClose: () => void
  readonly onDropStar: () => void
}

export const BasketNotesModal = ({ open, notes, starCount, onClose, onDropStar }: BasketNotesModalProps) => {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className='dh5-modal-backdrop' onClick={onClose} role='dialog' aria-modal='true' aria-label='Bên trong chiếc giỏ mây'>
      <div className='dh5-modal-card' onClick={(e) => e.stopPropagation()}>
        <div className='dh5-modal-head'>
          <div>
            <p className='dh5-eyebrow'>Chiếc giỏ mây · {starCount} ngôi sao</p>
            <h3>Những điều đang nâng bước bạn</h3>
          </div>
          <button type='button' className='dh5-icon-btn' onClick={onClose} aria-label='Đóng giỏ'>
            <X size={18} />
          </button>
        </div>

        <div className='dh5-notes-list'>
          {notes.map((item) => (
            <article key={item.id} className='dh5-note-row'>
              <div className='dh5-note-meta'>
                <span className='dh5-note-tag'>{ORIGIN_LABEL_MAP[item.origin]}</span>
                <span>{item.moodLabel}</span>
                <span>{item.dateLabel}</span>
              </div>
              <p>{item.text}</p>
            </article>
          ))}
        </div>

        <div className='dh5-modal-foot'>
          <button type='button' className='dh5-btn-primary' onClick={onDropStar}>
            <Star size={15} />
            <span>Thả thêm sao vào giỏ</span>
          </button>
        </div>
      </div>
    </div>
  )
}

interface AppScreenLightboxProps {
  readonly screenId: Screen | null
  readonly onSelect: (screen: Screen) => void
  readonly onClose: () => void
}

export const AppScreenLightbox = ({ screenId, onSelect, onClose }: AppScreenLightboxProps) => {
  useEffect(() => {
    if (!screenId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [screenId, onClose])

  if (!screenId) return null
  const idx = PREVIEW_TOUR.indexOf(screenId)
  const info = screens[screenId]
  const prevScreen = PREVIEW_TOUR[(idx - 1 + PREVIEW_TOUR.length) % PREVIEW_TOUR.length]
  const nextScreen = PREVIEW_TOUR[(idx + 1) % PREVIEW_TOUR.length]

  return (
    <div className='dh5-modal-backdrop' onClick={onClose} role='dialog' aria-modal='true' aria-label={info.title}>
      <div className='dh5-modal-card dh5-modal-card--screen' onClick={(e) => e.stopPropagation()}>
        <div className='dh5-modal-head'>
          <div>
            <p className='dh5-eyebrow'>Giao diện {BRAND_NAME}</p>
            <h3>{info.title}</h3>
          </div>
          <button type='button' className='dh5-icon-btn' onClick={onClose} aria-label='Đóng xem ảnh'>
            <X size={18} />
          </button>
        </div>

        <div className='dh5-screen-frame'>
          <Image unoptimized src={info.image} alt={info.title} width={320} height={640} className='dh5-screen-img' />
        </div>

        <div className='dh5-screen-nav'>
          <button type='button' className='dh5-btn-secondary' onClick={() => onSelect(prevScreen)}>
            <ChevronLeft size={15} />
            <span>Màn trước</span>
          </button>
          <span className='dh5-screen-counter'>
            {idx + 1} / {PREVIEW_TOUR.length}
          </span>
          <button type='button' className='dh5-btn-secondary' onClick={() => onSelect(nextScreen)}>
            <span>Màn tiếp</span>
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  )
}

export const FaqAccordion = () => {
  const [openIndex, setOpenIndex] = useState<number>(0)

  return (
    <div className='dh5-faq-list'>
      {questions.map(([q, a], idx) => {
        const isOpen = openIndex === idx
        return (
          <div key={q} className={isOpen ? 'dh5-faq-item dh5-faq-item--open' : 'dh5-faq-item'}>
            <button
              type='button'
              className='dh5-faq-q'
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              aria-expanded={isOpen}
            >
              <span>{q}</span>
              <ChevronDown size={16} className='dh5-faq-chevron' />
            </button>
            {isOpen ? (
              <div className='dh5-faq-a'>
                <p>{a}</p>
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

interface FloatingToastProps {
  readonly message: string | null
  readonly kind: ToastKind
}

export const FloatingToast = ({ message, kind }: FloatingToastProps) => {
  if (!message) return null
  return (
    <div className={`dh5-toast ${TOAST_TONE_CLASS[kind]}`} role='status' aria-live='polite'>
      <BookOpen size={14} />
      <span>{message}</span>
    </div>
  )
}
