'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  CloudRain,
  Download,
  Feather,
  FlipHorizontal2,
  Flower2,
  HandHeart,
  Heart,
  Lock,
  MailOpen,
  Menu,
  Moon,
  MoveHorizontal,
  Pause,
  PenLine,
  Play,
  RotateCw,
  Send,
  Shuffle,
  Smartphone,
  Star,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  Wind,
  X
} from 'lucide-react'
import basketImg from '../../assets/basket.webp'
import starImg from '../../assets/star.webp'
import { moods, questions, screens, type Screen } from '../content'
import '../fonts.css'
import {
  CARD_PAPER_OPTIONS,
  CARD_PAPER_TONE,
  CHAPTER_ID,
  CHAPTER_STOPS,
  FOOTER_VERSION_LINKS,
  MEMORY_SLIPS,
  MOOD_WEATHER_ID,
  MOOD_WEATHER_META,
  PRAYER_JOURNEY_STEPS,
  PREVIEW_TOUR,
  QUICK_GRATITUDE_CHIPS,
  SEAL_THEMES,
  SEAL_THEME_ID,
  STAGE_STATUS,
  TRUST_HIGHLIGHTS,
  WEEKLY_MOOD_STRIP,
  type CardPaperTone,
  type SealThemeId
} from './storyConstants'
import { saveKeepsakeCard } from './cardPainter'
import type { BasketStageState } from './stage'
import './story.css'

const SEAL_ICON_MAP = {
  [SEAL_THEME_ID.DAISY]: Flower2,
  [SEAL_THEME_ID.STAR]: Star,
  [SEAL_THEME_ID.CLOUD]: Cloud
} as const

const WEATHER_ICON_MAP = {
  [MOOD_WEATHER_ID.SUNBEAM]: Sun,
  [MOOD_WEATHER_ID.BREEZE]: Wind,
  [MOOD_WEATHER_ID.AMBER]: Sun,
  [MOOD_WEATHER_ID.DUSK]: Sunset,
  [MOOD_WEATHER_ID.RAIN]: CloudRain
} as const

const TRUST_ICON_MAP = [Feather, HandHeart, Lock] as const

const BrandMark = () => (
  <a className='dd-brand' href={`#${CHAPTER_ID.BASKET}`}>
    <Image unoptimized width={40} height={40} src={starImg} alt='' />
    Grati Memo
  </a>
)

const AmbientBreezeButton = () => {
  const audioRef = useRef<AudioContext | null>(null)
  const chimeTimerRef = useRef<number | null>(null)
  const [active, setActive] = useState(false)

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && audioRef.current) {
        void audioRef.current.suspend()
        setActive(false)
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      if (chimeTimerRef.current !== null) window.clearInterval(chimeTimerRef.current)
      void audioRef.current?.close()
    }
  }, [])

  const toggleSound = async () => {
    if (!audioRef.current) {
      const ctx = new AudioContext()
      audioRef.current = ctx

      const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

      const noise = ctx.createBufferSource()
      noise.buffer = buffer
      noise.loop = true

      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = 520
      filter.Q.value = 0.85

      const gain = ctx.createGain()
      gain.gain.value = 0.036

      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.14
      const sway = ctx.createGain()
      sway.gain.value = 0.018
      lfo.connect(sway).connect(gain.gain)

      noise.connect(filter).connect(gain).connect(ctx.destination)
      lfo.start()
      noise.start()

      const notes = [523.25, 587.33, 659.25, 783.99, 880]
      let noteStep = 0
      const playChime = () => {
        if (ctx.state !== 'running') return
        const osc = ctx.createOscillator()
        const env = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.value = notes[noteStep % notes.length]
        noteStep += 1
        const now = ctx.currentTime
        env.gain.setValueAtTime(0.0001, now)
        env.gain.exponentialRampToValueAtTime(0.022, now + 0.08)
        env.gain.exponentialRampToValueAtTime(0.0001, now + 2.4)
        osc.connect(env).connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 2.5)
      }
      playChime()
      chimeTimerRef.current = window.setInterval(playChime, 4800)
    }

    if (active) await audioRef.current.suspend()
    else await audioRef.current.resume()
    setActive((prev) => !prev)
  }

  const label = active ? 'Tắt âm thanh khu vườn' : 'Bật âm thanh khu vườn'
  return (
    <button type='button' className='dd-round' aria-label={label} title={label} onClick={toggleSound}>
      {active ? <Volume2 /> : <VolumeX />}
    </button>
  )
}

const BasketCanvasStage = (props: BasketStageState) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const latestRef = useRef(props)

  useEffect(() => {
    latestRef.current = props
  }, [props])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const root = canvas.closest<HTMLElement>('.gm-basket-story')
    if (!root) return

    let disposed = false
    let cleanup: (() => void) | undefined

    import('./stage')
      .then(({ launchBasketStage }) => {
        if (disposed) return
        cleanup = launchBasketStage(root, canvas, () => latestRef.current)
        if (!cleanup) root.dataset.stage = STAGE_STATUS.STATIC
      })
      .catch(() => {
        if (!disposed) root.dataset.stage = STAGE_STATUS.STATIC
      })

    return () => {
      disposed = true
      cleanup?.()
    }
  }, [])

  return (
    <div className='dd-world'>
      <Image className='dd-wait' unoptimized src={basketImg} alt='' loading='eager' fetchPriority='high' />
      <canvas ref={canvasRef} aria-hidden='true' />
    </div>
  )
}

interface MoodWeatherRowProps {
  readonly activeIndex: number
  readonly onSelect: (index: number) => void
}

const MoodWeatherRow = ({ activeIndex, onSelect }: MoodWeatherRowProps) => (
  <div className='dd-moods' role='group' aria-label='Tâm trạng và thời tiết khu vườn'>
    {moods.map((item, index) => {
      const selected = activeIndex === index
      const weather = MOOD_WEATHER_META[index]
      return (
        <button key={item.name} type='button' aria-pressed={selected} onClick={() => onSelect(index)}>
          <Image unoptimized src={item.icon} alt='' />
          <strong>{item.name}</strong>
          <span className='dd-mood-weather'>{weather.weatherLabel}</span>
          {selected && (
            <i className='dd-mood-check' aria-hidden='true'>
              <Check />
            </i>
          )}
        </button>
      )
    })}
  </div>
)

const WeeklyCalendarRibbon = () => (
  <div className='dd-week-strip' aria-label='Nhịp cảm tạ trong tuần'>
    <div className='dd-week-head'>
      <strong>Tháng 12, 2026</strong>
      <span>Chuỗi 3 ngày liền</span>
    </div>
    <div className='dd-week-days'>
      {WEEKLY_MOOD_STRIP.map((cell) => (
        <div key={cell.day} className='dd-week-day' data-filled={cell.filled} data-today={Boolean(cell.today)}>
          <small>{cell.day}</small>
          <span className='dd-week-dot'>{cell.filled ? <Star /> : null}</span>
          <b>{cell.dateNum}</b>
        </div>
      ))}
    </div>
  </div>
)

interface MemorySlipPickerProps {
  readonly activeIndex: number
  readonly onSelect: (index: number) => void
}

const MemorySlipPicker = ({ activeIndex, onSelect }: MemorySlipPickerProps) => (
  <div className='dd-memory-list' role='group' aria-label='Chọn mục kỷ niệm'>
    {MEMORY_SLIPS.map((item, index) => (
      <button key={item.id} type='button' aria-pressed={activeIndex === index} onClick={() => onSelect(index)}>
        <span>
          <strong>{item.title}</strong>
          <small>{item.description}</small>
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

const PrayerStepList = ({ activeIndex, onSelect }: PrayerStepListProps) => (
  <div className='dd-steps'>
    {PRAYER_JOURNEY_STEPS.map((item, index) => {
      const expanded = activeIndex === index
      return (
        <button key={item.id} type='button' aria-expanded={expanded} onClick={() => onSelect(index)}>
          <b>{item.code}</b>
          <span>
            {item.title}
            {expanded && <small>{item.detail}</small>}
          </span>
          <ChevronDown />
        </button>
      )
    })}
  </div>
)

interface KeepsakeDesignerProps {
  readonly activeSeal: SealThemeId
  readonly paperTone: CardPaperTone
  readonly flipped: boolean
  readonly onSelectSeal: (seal: SealThemeId) => void
  readonly onSelectPaperTone: (tone: CardPaperTone) => void
  readonly onToggleFlip: () => void
}

const KeepsakeDesigner = ({
  activeSeal,
  paperTone,
  flipped,
  onSelectSeal,
  onSelectPaperTone,
  onToggleFlip
}: KeepsakeDesignerProps) => (
  <div className='dd-designer'>
    <div className='dd-seals' role='group' aria-label='Chọn dấu kỷ niệm'>
      {SEAL_THEMES.map((theme) => {
        const Icon = SEAL_ICON_MAP[theme.id]
        const selected = activeSeal === theme.id
        return (
          <button
            key={theme.id}
            type='button'
            className='dd-seal-chip'
            aria-pressed={selected}
            title={theme.subtitle}
            onClick={() => onSelectSeal(theme.id)}
          >
            <Icon />
            <span>{theme.label}</span>
            {selected && (
              <i className='dd-seal-check' aria-hidden='true'>
                <Check />
              </i>
            )}
          </button>
        )
      })}
    </div>

    <div className='dd-designer-row'>
      <div className='dd-paper-toggle' role='group' aria-label='Chất liệu giấy thẻ'>
        {CARD_PAPER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type='button'
            aria-pressed={paperTone === opt.id}
            onClick={() => onSelectPaperTone(opt.id)}
          >
            {opt.id === CARD_PAPER_TONE.DAY ? <Sun /> : <Moon />}
            <span>{opt.label}</span>
          </button>
        ))}
      </div>

      <button type='button' className='dd-link dd-flip-btn' onClick={onToggleFlip}>
        <FlipHorizontal2 /> {flipped ? 'Xem lời nhắn' : 'Lật mặt sau'}
      </button>
    </div>
  </div>
)

interface BasketStoryProps {
  readonly home: string
  readonly original: string
}

const BasketStory = ({ home, original }: BasketStoryProps) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const [paused, setPaused] = useState(false)
  const [moodIndex, setMoodIndex] = useState(1)
  const [draft, setDraft] = useState('')
  const [memoryIndex, setMemoryIndex] = useState(0)
  const [prayerStep, setPrayerStep] = useState(2)
  const [seal, setSeal] = useState<SealThemeId>(SEAL_THEME_ID.DAISY)
  const [paperTone, setPaperTone] = useState<CardPaperTone>(CARD_PAPER_TONE.DAY)
  const [flipped, setFlipped] = useState(false)
  const [basketStars, setBasketStars] = useState(3)
  const [dropStarTick, setDropStarTick] = useState(0)
  const [wishCount, setWishCount] = useState(0)
  const [wishLaunchTick, setWishLaunchTick] = useState(0)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [previewScreen, setPreviewScreen] = useState<Screen | null>(null)

  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const draftInputRef = useRef<HTMLTextAreaElement>(null)

  const currentMood = moods[moodIndex]
  const currentWeather = MOOD_WEATHER_META[moodIndex]
  const WeatherIcon = WEATHER_ICON_MAP[currentWeather.id]
  const currentMemory = MEMORY_SLIPS[memoryIndex]
  const currentPrayer = PRAYER_JOURNEY_STEPS[prayerStep]
  const message = draft.trim() || currentMood.note
  const baseHref = home.replace(/\/$/, '')
  const privacyHref = `${baseHref}/privacy`
  const deletionHref = `${baseHref}/account-deletion`
  const pauseLabel = paused ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động'

  const openScreen = (screen: Screen) => {
    setPreviewScreen(screen)
    dialogRef.current?.showModal()
  }

  const movePreview = (direction: number) => {
    if (!previewScreen) return
    const idx = PREVIEW_TOUR.indexOf(previewScreen)
    const next = (idx + direction + PREVIEW_TOUR.length) % PREVIEW_TOUR.length
    setPreviewScreen(PREVIEW_TOUR[next])
  }

  const cycleMemory = () => {
    setMemoryIndex((prev) => (prev + 1) % MEMORY_SLIPS.length)
  }

  const focusDraft = () => {
    draftInputRef.current?.focus({ preventScroll: true })
  }

  const toggleFlip = () => {
    setFlipped((prev) => !prev)
  }

  const triggerDropStar = () => {
    setBasketStars((prev) => prev + 1)
    setDropStarTick((tick) => tick + 1)
  }

  const triggerLaunchWish = () => {
    setWishCount((prev) => prev + 1)
    setWishLaunchTick((tick) => tick + 1)
  }

  const handleBasketTap = (isPrayerNight: boolean) => {
    if (isPrayerNight) setWishCount((prev) => prev + 1)
    else setBasketStars((prev) => prev + 1)
  }

  const handleSaveKeepsake = async () => {
    setSaving(true)
    setSaveError(false)
    try {
      await saveKeepsakeCard(message, currentMood.name, seal, paperTone)
    } catch {
      setSaveError(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className='gm-basket-story' data-stop='0' data-stage={STAGE_STATUS.IDLE}>
      <div className='dd-story' data-night='false'>
        <header
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setMenuOpen(false)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && menuOpen) {
              setMenuOpen(false)
              menuButtonRef.current?.focus()
            }
          }}
        >
          <div className='dd-wrap dd-head-bar'>
            <BrandMark />
            <nav id='dd-nav' aria-label='Điều hướng chính' data-open={menuOpen} onClick={() => setMenuOpen(false)}>
              {CHAPTER_STOPS.slice(1).map(({ id, label }) => (
                <a key={id} href={`#${id}`}>
                  {label}
                </a>
              ))}
              <a href='#dd-faq'>Hỏi đáp</a>
            </nav>
            <a className='dd-launch' href={home}>
              Mở ứng dụng <ArrowUpRight />
            </a>
            <button
              ref={menuButtonRef}
              type='button'
              className='dd-menu'
              aria-label='Menu'
              aria-controls='dd-nav'
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </header>

        <div className='dd-stage'>
          <BasketCanvasStage
            mood={moodIndex}
            moodLabel={currentMood.name}
            note={message}
            draftLength={draft.trim().length}
            memoryIndex={memoryIndex}
            memoryScreen={currentMemory.screen}
            prayerStep={prayerStep}
            prayerScreen={currentPrayer.screen}
            wishCount={wishCount}
            dropStarTick={dropStarTick}
            wishLaunchTick={wishLaunchTick}
            seal={seal}
            paperTone={paperTone}
            flipped={flipped}
            paused={paused}
            dialogOpen={previewScreen !== null}
            showScreen={openScreen}
            cycleMemory={cycleMemory}
            focusDraft={focusDraft}
            toggleFlip={toggleFlip}
            onBasketTap={handleBasketTap}
          />

          <aside className='dd-wrap dd-tools'>
            <div className='dd-dock-left'>
              <a href={`#${CHAPTER_ID.GRATITUDE}`} className='dd-scroll'>
                <span className='dd-progress-ring' aria-hidden='true'>
                  <svg viewBox='0 0 36 36'>
                    <circle className='dd-ring-bg' cx='18' cy='18' r='15' />
                    <circle className='dd-ring-fill' cx='18' cy='18' r='15' />
                  </svg>
                  <ArrowDown />
                </span>
                <span>Cuộn khám phá</span>
              </a>
              <div className='dd-live-cue' aria-hidden='true'>
                <span className='dd-progress-ring dd-progress-ring-sm'>
                  <svg viewBox='0 0 36 36'>
                    <circle className='dd-ring-bg' cx='18' cy='18' r='15' />
                    <circle className='dd-ring-fill' cx='18' cy='18' r='15' />
                  </svg>
                  <Star />
                </span>
                {CHAPTER_STOPS.map((stop, idx) => (
                  <span key={stop.id} className='dd-cue-text' data-for={idx}>
                    {stop.cue}
                  </span>
                ))}
              </div>
            </div>

            <div className='dd-track' role='navigation' aria-label='Các chặng câu chuyện'>
              {CHAPTER_STOPS.map(({ id, code, label }, index) => (
                <a
                  key={id}
                  href={`#${id}`}
                  aria-label={label}
                  title={label}
                  aria-current={index === 0 ? 'step' : 'false'}
                >
                  <span>{code}</span>
                  <i />
                </a>
              ))}
            </div>

            <div className='dd-controls-right'>
              <div className='dd-hint'>
                <MoveHorizontal /> Kéo xoay 3D
              </div>
              <AmbientBreezeButton />
              <button
                type='button'
                className='dd-round'
                aria-label={pauseLabel}
                title={pauseLabel}
                onClick={() => setPaused((prev) => !prev)}
              >
                {paused ? <Play /> : <Pause />}
              </button>
            </div>
          </aside>
        </div>

        <main>
          <section id={CHAPTER_ID.BASKET}>
            <div className='dd-wrap'>
              <div className='dd-copy'>
                <div className='dd-tag'>
                  <Star /> Biết ơn &amp; Cầu nguyện
                </div>
                <h1>
                  Gom từng điều nhỏ,
                  <br />
                  <em>
                    đầy giỏ bình an.
                    <svg aria-hidden='true' viewBox='0 0 290 18' fill='none'>
                      <path
                        d='M4 14 Q124 -3 285 9 Q202 7 128 15'
                        stroke='currentColor'
                        strokeWidth='3.2'
                        strokeLinecap='round'
                      />
                    </svg>
                  </em>
                </h1>
                <p>
                  Một dòng cảm tạ, một lời cầu nguyện. Thả những điều đáng quý mỗi ngày vào chiếc giỏ nhỏ trên khu vườn
                  mây cùng người bạn cừu của Grati Memo.
                </p>

                <div className='dd-hero-toy'>
                  <button type='button' className='dd-star-counter' onClick={triggerDropStar}>
                    <Star />
                    <span>Trong giỏ đang có {basketStars} ngôi sao</span>
                    <b>+1 thả thử</b>
                  </button>
                </div>

                <div className='dd-actions'>
                  <a className='dd-primary' href={`#${CHAPTER_ID.GRATITUDE}`}>
                    <PenLine /> Mở trang viết hôm nay
                  </a>
                  <button type='button' className='dd-link' onClick={() => openScreen('home')}>
                    <Smartphone /> Xem ứng dụng
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.GRATITUDE}>
            <div className='dd-wrap'>
              <div className='dd-copy'>
                <div className='dd-tag'>
                  <Heart /> 01 · Nhật kí cảm tạ
                </div>
                <h2>
                  Hôm nay bạn <em>biết ơn điều gì?</em>
                </h2>
                <MoodWeatherRow activeIndex={moodIndex} onSelect={setMoodIndex} />
                <div className='dd-weather-strip' aria-live='polite'>
                  <WeatherIcon />
                  <span>{currentWeather.ambientHint}</span>
                </div>
                <div className='dd-compose'>
                  <label htmlFor='dd-draft' aria-live='polite'>
                    {currentMood.prompt}
                  </label>
                  <div className='dd-compose-row'>
                    <span className='dd-index-badge' aria-hidden='true'>
                      1
                    </span>
                    <textarea
                      ref={draftInputRef}
                      id='dd-draft'
                      rows={2}
                      maxLength={96}
                      value={draft}
                      placeholder={currentMood.note}
                      aria-describedby='dd-draft-info'
                      onChange={(e) => setDraft(e.target.value)}
                    />
                  </div>
                  <div className='dd-quick-chips' aria-label='Chọn nhanh một điều cảm tạ'>
                    {QUICK_GRATITUDE_CHIPS.map((chip) => (
                      <button key={chip.id} type='button' onClick={() => setDraft(chip.text)}>
                        {chip.label}
                      </button>
                    ))}
                  </div>
                  <div className='dd-compose-foot'>
                    <button type='button' onClick={() => setMoodIndex((prev) => (prev + 1) % moods.length)}>
                      <RotateCw /> Gợi ý cho mình
                    </button>
                    <span>{draft.length} / 96</span>
                  </div>
                </div>
                <small id='dd-draft-info' className='dd-note-hint'>
                  Cây bút 3D và trang giấy bên cạnh đang chép lại từng dòng chữ của bạn theo thời gian thực.
                </small>
                <div className='dd-actions'>
                  <a className='dd-primary' href={`#${CHAPTER_ID.MEMORIES}`} onClick={triggerDropStar}>
                    <MailOpen /> {draft.trim() ? 'Cất vào giỏ cảm tạ' : 'Dùng câu mẫu'}
                  </a>
                  <button type='button' className='dd-link' onClick={() => openScreen('gratitude')}>
                    Xem màn hình <ArrowUpRight />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.MEMORIES}>
            <div className='dd-wrap'>
              <div className='dd-copy'>
                <div className='dd-tag'>
                  <BookOpen /> 02 · Giỏ ký ức
                </div>
                <h2>
                  Mở phong thư, <em>gặp lại ngày cũ.</em>
                </h2>
                <WeeklyCalendarRibbon />
                <div className='dd-memory-quote'>
                  <small>
                    {currentMemory.dateLabel} · {currentMemory.moodLabel}
                  </small>
                  <blockquote>“{currentMemory.quote}”</blockquote>
                </div>
                <MemorySlipPicker activeIndex={memoryIndex} onSelect={setMemoryIndex} />
                <div className='dd-actions'>
                  <button type='button' className='dd-primary' onClick={cycleMemory}>
                    <Shuffle /> Xoay rút lá thư khác
                  </button>
                  <button type='button' className='dd-link' onClick={() => openScreen(currentMemory.screen)}>
                    Xem màn hình <ArrowUpRight />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.PRAYER}>
            <div className='dd-wrap'>
              <div className='dd-copy'>
                <div className='dd-tag'>
                  <HandHeart /> 03 · Giỏ cầu nguyện
                </div>
                <h2>
                  Từ lời cầu nguyện <em>đến lời cảm tạ.</em>
                </h2>
                <p>
                  Khi màn đêm buông xuống khu vườn hoa cúc, đặt điều bạn mong vào giỏ, ghi từng diễn tiến và thắp sáng
                  chòm sao khi lời nguyện được nhậm.
                </p>
                <PrayerStepList activeIndex={prayerStep} onSelect={setPrayerStep} />
                <div className='dd-actions'>
                  <button type='button' className='dd-primary' onClick={triggerLaunchWish}>
                    <Send /> Thả sao nguyện ước {wishCount > 0 ? `(${wishCount})` : ''}
                  </button>
                  <a className='dd-link' href={`#${CHAPTER_ID.KEEPSAKE}`}>
                    Nhận thẻ bình minh <ArrowRight />
                  </a>
                  <button type='button' className='dd-link' onClick={() => openScreen(currentPrayer.screen)}>
                    Xem màn hình <ArrowUpRight />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.KEEPSAKE}>
            <div className='dd-wrap'>
              <div className='dd-copy'>
                <div className='dd-tag'>
                  <Star /> 04 · Lưu giữ cho mình
                </div>
                <h2>
                  Một tấm thẻ nhỏ
                  <br />
                  <em>gửi riêng ngày mai.</em>
                </h2>
                <p>
                  {draft.trim()
                    ? 'Lời biết ơn bạn vừa viết đã in lên tấm thẻ viền vàng 3D bên cạnh. Di chuột để thấy ánh kim khẽ đổi chiều.'
                    : 'Chọn dấu hoa và chất liệu giấy nắng hoặc hoa đêm, chạm tấm thẻ để lật 2 mặt và lưu về máy.'}
                </p>
                <blockquote className='dd-final-quote'>
                  “{message}” <a href={`#${CHAPTER_ID.GRATITUDE}`}>Sửa dòng viết</a>
                </blockquote>
                <KeepsakeDesigner
                  activeSeal={seal}
                  paperTone={paperTone}
                  flipped={flipped}
                  onSelectSeal={setSeal}
                  onSelectPaperTone={setPaperTone}
                  onToggleFlip={toggleFlip}
                />
                <div className='dd-actions'>
                  <button type='button' className='dd-primary' onClick={handleSaveKeepsake} disabled={saving}>
                    <Download /> {saving ? 'Đang tạo ảnh…' : 'Lưu thẻ cảm tạ'}
                  </button>
                  <a className='dd-link' href={home}>
                    Mở Grati Memo <ArrowUpRight />
                  </a>
                  <a className='dd-link' href={`#${CHAPTER_ID.BASKET}`}>
                    Về chiếc giỏ <ArrowUp />
                  </a>
                </div>
                {saveError && <small role='alert'>Chưa tạo được ảnh. Bạn thử nhấn lưu lại nhé.</small>}
              </div>
            </div>
          </section>
        </main>
      </div>

      <section className='dd-wrap dd-trust' aria-label='Điểm dịu dàng của Grati Memo'>
        {TRUST_HIGHLIGHTS.map((item, idx) => {
          const Icon = TRUST_ICON_MAP[idx]
          return (
            <article key={item.id} className='dd-trust-card'>
              <span className='dd-trust-icon' aria-hidden='true'>
                <Icon />
              </span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          )
        })}
      </section>

      <section id='dd-faq' className='dd-wrap dd-faq'>
        <div>
          <div className='dd-tag'>
            <MailOpen /> Hỏi đáp
          </div>
          <h2>
            Trước khi <em>bắt đầu.</em>
          </h2>
        </div>
        <div>
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <ChevronDown />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className='dd-wrap dd-closing'>
        <div className='dd-closing-card'>
          <div className='dd-tag'>
            <Star /> Grati Memo
          </div>
          <h2>
            Bắt đầu bằng <em>một dòng hôm nay.</em>
          </h2>
          <p>Để mai sau mở lại chiếc giỏ nhỏ, bạn vẫn nhớ những điều bình an đã từng ở lại bên mình.</p>
          <a className='dd-primary' href={home}>
            <PenLine /> Mở ứng dụng Grati Memo
          </a>
        </div>
      </section>

      <footer className='dd-wrap'>
        <BrandMark />
        <a href={original}>Bản gốc</a>
        {FOOTER_VERSION_LINKS.map((item) => (
          <a key={item.href} href={item.href}>
            {item.label}
          </a>
        ))}
        <a href={privacyHref}>Quyền riêng tư</a>
        <a href={deletionHref}>Xóa tài khoản</a>
      </footer>

      <dialog
        ref={dialogRef}
        onClose={() => setPreviewScreen(null)}
        onClick={(e) => {
          if (e.currentTarget === e.target) dialogRef.current?.close()
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') movePreview(-1)
          if (e.key === 'ArrowRight') movePreview(1)
        }}
        aria-label='Xem trước ứng dụng Grati Memo'
      >
        {previewScreen && (
          <div className='dd-preview'>
            <div className='dd-preview-head'>
              <strong>{screens[previewScreen].title}</strong>
              <button type='button' aria-label='Đóng ảnh' onClick={() => dialogRef.current?.close()}>
                <X />
              </button>
            </div>
            <Image unoptimized src={screens[previewScreen].image} alt={screens[previewScreen].title} />
            <div className='dd-preview-nav'>
              <button type='button' className='dd-preview-prev' aria-label='Ảnh trước' onClick={() => movePreview(-1)}>
                <ChevronRight />
              </button>
              <span>
                {PREVIEW_TOUR.indexOf(previewScreen) + 1} / {PREVIEW_TOUR.length}
              </span>
              <button type='button' aria-label='Ảnh tiếp' onClick={() => movePreview(1)}>
                <ChevronRight />
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  )
}

export default BasketStory
