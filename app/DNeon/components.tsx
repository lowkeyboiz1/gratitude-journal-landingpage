'use client'

import Image from 'next/image'
import { useEffect, useState, type RefObject } from 'react'
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Flower2,
  HandHeart,
  Heart,
  Star,
  Volume2,
  VolumeX,
  X
} from 'lucide-react'
import starImg from '../../assets/star.webp'
import { moods, screens } from '../content'
import {
  APP_SPACES,
  CHAPTER_ID,
  GRATITUDE_VIEW_OPTIONS,
  KEEPSAKE_THEMES,
  MEMORY_CARDS,
  PRAYER_FLOW_STEPS,
  PREVIEW_TOUR,
  QUICK_STARTERS,
  SEAL_MOTIFS,
  SEAL_MOTIF_ID,
  type KeepsakeThemeId,
  type ScreenId,
  type SealMotifId
} from './constants'
import { soundscape } from './soundscape'

export const BrandLink = () => (
  <a className='dn-brand' href={`#${CHAPTER_ID.OPENING}`}>
    <Image unoptimized width={36} height={36} src={starImg} alt='' />
    <span>Grati Memo</span>
  </a>
)

export const GardenAmbienceToggle = () => {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        void soundscape.suspend()
        setEnabled(false)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      soundscape.dispose()
    }
  }, [])

  const handleToggle = async () => {
    const active = await soundscape.toggle()
    setEnabled(active)
  }

  const label = enabled ? 'Tắt âm thanh khu vườn' : 'Bật âm thanh khu vườn'
  return (
    <button
      type='button'
      className='dn-round'
      aria-label={label}
      title={label}
      aria-pressed={enabled}
      onClick={handleToggle}
    >
      {enabled ? <Volume2 /> : <VolumeX />}
    </button>
  )
}

export const AppSpaceDeck = () => (
  <div className='dn-spaces' aria-label='Hai không gian chính của Grati Memo'>
    {APP_SPACES.map((space) => (
      <a key={space.id} href={`#${space.id}`} className='dn-space-pill'>
        <span className='dn-space-icon' aria-hidden='true'>
          {space.id === CHAPTER_ID.GRATITUDE ? <Heart /> : <HandHeart />}
        </span>
        <span className='dn-space-text'>
          <strong>{space.label}</strong>
          <small>{space.detail}</small>
        </span>
        <ArrowRight className='dn-space-arrow' aria-hidden='true' />
      </a>
    ))}
  </div>
)

interface MoodPickerProps {
  readonly selectedIndex: number
  readonly onSelect: (index: number) => void
}

export const MoodPicker = ({ selectedIndex, onSelect }: MoodPickerProps) => (
  <div className='dn-moods' role='group' aria-label='Tâm trạng của bạn'>
    {moods.map((item, index) => (
      <button
        key={item.name}
        type='button'
        aria-pressed={selectedIndex === index}
        onClick={() => onSelect(index)}
      >
        <Image unoptimized src={item.icon} alt='' />
        <span>{item.name}</span>
        {selectedIndex === index && (
          <i className='dn-mood-check' aria-hidden='true'>
            <Check />
          </i>
        )}
      </button>
    ))}
  </div>
)

interface QuickStarterChipsProps {
  readonly currentDraft: string
  readonly onPick: (text: string) => void
}

export const QuickStarterChips = ({ currentDraft, onPick }: QuickStarterChipsProps) => (
  <div className='dn-starters' role='group' aria-label='Gợi ý viết nhanh'>
    {QUICK_STARTERS.map((starter) => (
      <button
        key={starter.id}
        type='button'
        aria-pressed={currentDraft.trim() === starter.text}
        onClick={() => onPick(starter.text)}
      >
        {starter.label}
      </button>
    ))}
  </div>
)

interface GratitudeViewTabsProps {
  readonly activeScreen: ScreenId
  readonly onSelect: (screen: ScreenId) => void
}

export const GratitudeViewTabs = ({ activeScreen, onSelect }: GratitudeViewTabsProps) => (
  <div className='dn-view-pills' role='group' aria-label='Chọn màn hình ứng dụng'>
    {GRATITUDE_VIEW_OPTIONS.map((option) => (
      <button
        key={option.screen}
        type='button'
        aria-pressed={activeScreen === option.screen}
        onClick={() => onSelect(option.screen)}
      >
        {option.label}
      </button>
    ))}
  </div>
)

interface MemoryCardListProps {
  readonly selectedIndex: number
  readonly onSelect: (index: number) => void
}

export const MemoryCardList = ({ selectedIndex, onSelect }: MemoryCardListProps) => (
  <div className='dn-cards' role='group' aria-label='Khám phá giỏ ký ức'>
    {MEMORY_CARDS.slice(0, 3).map((card, index) => (
      <button
        key={card.id}
        type='button'
        aria-pressed={selectedIndex === index}
        onClick={() => onSelect(index)}
      >
        <span className='dn-card-index' aria-hidden='true'>
          0{index + 1}
        </span>
        <span className='dn-card-body'>
          <strong>{card.title}</strong>
          <small>{card.description}</small>
        </span>
        <ArrowRight />
      </button>
    ))}
  </div>
)

interface PrayerStepListProps {
  readonly activeIndex: number
  readonly onSelect: (index: number) => void
}

export const PrayerStepList = ({ activeIndex, onSelect }: PrayerStepListProps) => (
  <ol className='dn-timeline'>
    {PRAYER_FLOW_STEPS.map((item, index) => {
      const isActive = activeIndex === index
      return (
        <li key={item.screen} data-active={isActive}>
          <button type='button' aria-expanded={isActive} onClick={() => onSelect(index)}>
            <span className='dn-timeline-node' aria-hidden='true'>
              {item.stepLabel}
            </span>
            <span className='dn-timeline-body'>
              <strong>{item.title}</strong>
              {isActive && <small>{item.detail}</small>}
            </span>
            <ChevronDown className='dn-timeline-chevron' />
          </button>
        </li>
      )
    })}
  </ol>
)

interface KeepsakeThemePickerProps {
  readonly activeTheme: KeepsakeThemeId
  readonly onSelect: (theme: KeepsakeThemeId) => void
}

export const KeepsakeThemePicker = ({ activeTheme, onSelect }: KeepsakeThemePickerProps) => (
  <div className='dn-themes' role='group' aria-label='Chọn sắc nền thẻ cảm tạ'>
    {KEEPSAKE_THEMES.map((theme) => (
      <button
        key={theme.id}
        type='button'
        aria-pressed={activeTheme === theme.id}
        onClick={() => onSelect(theme.id)}
      >
        <span className='dn-swatch' style={{ backgroundColor: theme.swatch }} aria-hidden='true'>
          {activeTheme === theme.id && <Check />}
        </span>
        <span>{theme.label}</span>
      </button>
    ))}
  </div>
)

interface SealMotifPickerProps {
  readonly activeSeal: SealMotifId
  readonly onSelect: (seal: SealMotifId) => void
}

export const SealMotifPicker = ({ activeSeal, onSelect }: SealMotifPickerProps) => (
  <div className='dn-seals' role='group' aria-label='Chọn dấu sáp trên thẻ'>
    {SEAL_MOTIFS.map((motif) => {
      const Icon =
        motif.id === SEAL_MOTIF_ID.STAR ? Star : motif.id === SEAL_MOTIF_ID.DAISY ? Flower2 : Heart
      return (
        <button
          key={motif.id}
          type='button'
          aria-pressed={activeSeal === motif.id}
          onClick={() => onSelect(motif.id)}
        >
          <Icon />
          <span>{motif.label}</span>
        </button>
      )
    })}
  </div>
)

interface ScreenPreviewDialogProps {
  readonly dialogRef: RefObject<HTMLDialogElement | null>
  readonly previewScreen: ScreenId | null
  readonly onClose: () => void
  readonly onMove: (direction: number) => void
}

export const ScreenPreviewDialog = ({
  dialogRef,
  previewScreen,
  onClose,
  onMove
}: ScreenPreviewDialogProps) => (
  <dialog
    ref={dialogRef}
    onClose={onClose}
    onClick={(e) => {
      if (e.currentTarget === e.target) dialogRef.current?.close()
    }}
    onKeyDown={(e) => {
      if (e.key === 'ArrowLeft') onMove(-1)
      if (e.key === 'ArrowRight') onMove(1)
    }}
    aria-label='Xem trước ứng dụng Grati Memo'
  >
    {previewScreen && (
      <div className='dn-preview'>
        <div className='dn-preview-head'>
          <strong>{screens[previewScreen].title}</strong>
          <button type='button' aria-label='Đóng ảnh' onClick={() => dialogRef.current?.close()}>
            <X />
          </button>
        </div>
        <Image unoptimized src={screens[previewScreen].image} alt={screens[previewScreen].title} />
        <div className='dn-preview-nav'>
          <button type='button' className='dn-preview-prev' aria-label='Ảnh trước' onClick={() => onMove(-1)}>
            <ChevronRight />
          </button>
          <span>
            {PREVIEW_TOUR.indexOf(previewScreen) + 1} / {PREVIEW_TOUR.length}
          </span>
          <button type='button' aria-label='Ảnh tiếp' onClick={() => onMove(1)}>
            <ChevronRight />
          </button>
        </div>
      </div>
    )}
  </dialog>
)
