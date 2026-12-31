'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Download,
  Droplets,
  Flame,
  Flower2,
  HandHeart,
  Heart,
  MailOpen,
  Menu,
  MoveHorizontal,
  Pause,
  Play,
  RotateCw,
  Shuffle,
  Smartphone,
  Sprout,
  Star,
  Volume2,
  VolumeX,
  X
} from 'lucide-react'
import basketImg from '../../assets/basket.webp'
import starImg from '../../assets/star.webp'
import { moods, questions, screens, type Screen } from '../content'
import { GardenAudio } from '../DHelium/audio'
import { saveKeepsakeCard } from '../DHelium/keepsake'
import '../fonts.css'
import {
  ALTERNATE_LINKS,
  BRAND_LABEL,
  CARD_SIDE,
  CARD_SIDE_OPTIONS,
  FAQ_ID,
  GARDEN_SPECIES,
  GARDEN_SPECIES_OPTIONS,
  GARDEN_TIERS,
  MAX_DRAFT_LENGTH,
  MEMORY_CARDS,
  MOOD_AMBIENT_TINT,
  PRAYER_FLOW_STEPS,
  PREVIEW_TOUR,
  QUICK_GRATITUDE_CHIPS,
  REALM_ID,
  REALM_MAP,
  REALM_PILLARS,
  REALM_STOPS,
  RIBBON_THEME,
  RIBBON_THEMES,
  STAGE_STATUS,
  WORLD_TOAST,
  WORLD_TOAST_MAP,
  type CardSide,
  type GardenSpecies,
  type RibbonTheme,
  type WorldToast
} from './constants'
import './helium1.css'
import type { HeliumWorldState } from './scene'

const SWATCH_CLASS_MAP: Record<RibbonTheme, string> = {
  [RIBBON_THEME.HONEY]: 'dh1-swatch-dot dh1-swatch-honey',
  [RIBBON_THEME.SAGE]: 'dh1-swatch-dot dh1-swatch-sage',
  [RIBBON_THEME.NIGHT]: 'dh1-swatch-dot dh1-swatch-night'
}

const SPECIES_DOT_CLASS_MAP: Record<GardenSpecies, string> = {
  [GARDEN_SPECIES.SUNFLOWER]: 'dh1-dot dh1-dot-sunflower',
  [GARDEN_SPECIES.DAISY]: 'dh1-dot dh1-dot-daisy',
  [GARDEN_SPECIES.TULIP]: 'dh1-dot dh1-dot-tulip'
}

const Brand = () => (
  <a className='dh1-brand' href={`#${REALM_ID.SANCTUARY}`}>
    <Image unoptimized width={38} height={38} src={starImg} alt='' />
    {BRAND_LABEL}
  </a>
)

const WorldStage = (props: HeliumWorldState) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef(props)

  useEffect(() => {
    stateRef.current = props
  }, [props])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const root = canvas.closest<HTMLElement>('.gm-dh1')
    if (!root) return
    let disposed = false
    let cleanup: (() => void) | undefined

    import('./scene')
      .then(({ launchHeliumWorld }) => {
        if (disposed) return
        cleanup = launchHeliumWorld(root, canvas, () => stateRef.current)
        if (!cleanup) root.dataset.helium = STAGE_STATUS.STATIC
      })
      .catch(() => {
        if (!disposed) root.dataset.helium = STAGE_STATUS.STATIC
      })

    return () => {
      disposed = true
      cleanup?.()
    }
  }, [])

  return (
    <div className='dh1-world'>
      <Image className='dh1-wait' unoptimized src={basketImg} alt='' loading='eager' fetchPriority='high' />
      <canvas ref={canvasRef} aria-hidden='true' />
    </div>
  )
}

interface HeliumWorldProps {
  readonly home: string
  readonly original: string
}

const HeliumWorld = ({ home, original }: HeliumWorldProps) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const [paused, setPaused] = useState(false)
  const [soundOn, setSoundOn] = useState(false)
  const [activeStop, setActiveStop] = useState(0)
  const [moodIndex, setMoodIndex] = useState(1)
  const [draft, setDraft] = useState('')
  const [memoryIndex, setMemoryIndex] = useState(0)
  const [gardenTier, setGardenTier] = useState(1)
  const [gardenSpecies, setGardenSpecies] = useState<GardenSpecies>(GARDEN_SPECIES.DAISY)
  const [waterCount, setWaterCount] = useState(3)
  const [prayerStep, setPrayerStep] = useState(2)
  const [lanternCount, setLanternCount] = useState(1)
  const [ribbonTheme, setRibbonTheme] = useState<RibbonTheme>(RIBBON_THEME.HONEY)
  const [cardSide, setCardSide] = useState<CardSide>(CARD_SIDE.MESSAGE)
  const [starToken, setStarToken] = useState(0)
  const [waterToken, setWaterToken] = useState(0)
  const [lanternToken, setLanternToken] = useState(0)
  const [drawToken, setDrawToken] = useState(0)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<WorldToast | null>(null)
  const [previewScreen, setPreviewScreen] = useState<Screen | null>(null)

  const rootRef = useRef<HTMLDivElement>(null)
  const menuBtnRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const audioRef = useRef<GardenAudio | null>(null)
  const toastTimerRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    const audio = new GardenAudio()
    audioRef.current = audio
    const onVis = () => {
      if (audio.suspendIfHidden()) setSoundOn(false)
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      audio.dispose()
      audioRef.current = null
    }
  }, [])

  const showToast = (kind: WorldToast) => {
    setToast(kind)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600)
  }

  const handleAnchorClick = (e: MouseEvent<HTMLDivElement>) => {
    const link = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="#"]')
    if (!link) return
    const hash = link.getAttribute('href')
    if (!hash || hash === '#') return
    const root = rootRef.current
    const dest = root?.querySelector<HTMLElement>(hash)
    if (!root || !dest) return
    e.preventDefault()
    setMenuOpen(false)
    const isMobile = window.matchMedia('(max-width: 820px)').matches
    const stageH = root.querySelector<HTMLElement>('.dh1-stage')?.offsetHeight ?? 0
    const offset = isMobile && hash !== `#${REALM_ID.SANCTUARY}` && hash !== `#${FAQ_ID}` ? stageH : 0
    const top =
      hash === `#${REALM_ID.SANCTUARY}`
        ? 0
        : Math.max(0, dest.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - offset)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    root.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' })
  }

  const currentRealm = REALM_STOPS[activeStop] ?? REALM_STOPS[0]
  const currentMood = moods[moodIndex]
  const currentMemory = MEMORY_CARDS[memoryIndex]
  const currentTier = GARDEN_TIERS[gardenTier] ?? GARDEN_TIERS[1]
  const currentSpecies = GARDEN_SPECIES_OPTIONS.find((item) => item.id === gardenSpecies) ?? GARDEN_SPECIES_OPTIONS[0]
  const currentPrayer = PRAYER_FLOW_STEPS[prayerStep]
  const trimmedDraft = draft.trim()
  const message = trimmedDraft || currentMood.note
  const activeQuote = memoryIndex === 0 && trimmedDraft ? trimmedDraft : currentMemory.sampleQuote
  const activeDate = memoryIndex === 0 && trimmedDraft ? 'Hôm nay' : currentMemory.dateLabel
  const cardFlipped = cardSide === CARD_SIDE.COVER
  const privacyHref = home.replace(/\/$/, '') + '/privacy'
  const deletionHref = home.replace(/\/$/, '') + '/account-deletion'

  const playChime = () => audioRef.current?.playChime()

  const toggleSound = async () => {
    if (!audioRef.current) return
    setSoundOn(await audioRef.current.toggle())
  }

  const openScreen = (screen: Screen) => {
    setPreviewScreen(screen)
    dialogRef.current?.showModal()
  }

  const movePreview = (dir: number) => {
    if (!previewScreen) return
    const nextIdx = (PREVIEW_TOUR.indexOf(previewScreen) + dir + PREVIEW_TOUR.length) % PREVIEW_TOUR.length
    setPreviewScreen(PREVIEW_TOUR[nextIdx])
  }

  const handleLaunchStar = () => {
    setStarToken((prev) => prev + 1)
    audioRef.current?.playDropChord()
    showToast(WORLD_TOAST.STAR_LAUNCHED)
  }

  const handleCycleMemory = () => {
    setMemoryIndex((prev) => (prev + 1) % MEMORY_CARDS.length)
    setDrawToken((prev) => prev + 1)
    playChime()
    showToast(WORLD_TOAST.MEMORY_DRAWN)
  }

  const handleWater = () => {
    setWaterCount((prev) => prev + 1)
    setWaterToken((prev) => prev + 1)
    playChime()
    showToast(WORLD_TOAST.GARDEN_WATERED)
  }

  const handleReleaseLantern = () => {
    setLanternCount((prev) => prev + 1)
    setLanternToken((prev) => prev + 1)
    audioRef.current?.playPrayerChord()
    showToast(WORLD_TOAST.LANTERN_RELEASED)
  }

  const handleSaveCard = async () => {
    setSaving(true)
    try {
      await saveKeepsakeCard(message, currentMood.name, ribbonTheme)
      audioRef.current?.playDropChord()
      showToast(WORLD_TOAST.KEEPSAKE_SAVED)
    } finally {
      setSaving(false)
    }
  }

  const rootStyle = { '--mood-tint': MOOD_AMBIENT_TINT[moodIndex] ?? MOOD_AMBIENT_TINT[1] } as CSSProperties
  const segStyle = { '--seg-index': gardenTier } as CSSProperties
  const sideStyle = { '--side-index': cardFlipped ? 1 : 0 } as CSSProperties

  return (
    <div
      ref={rootRef}
      className='gm-dh1'
      data-stop='0'
      data-faq='false'
      data-helium={STAGE_STATUS.IDLE}
      style={rootStyle}
      onClick={handleAnchorClick}
    >
      <div className='dh1-top-rail' aria-hidden='true' />

      <div className='dh1-story' data-night='false'>
        <header
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setMenuOpen(false)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && menuOpen) {
              setMenuOpen(false)
              menuBtnRef.current?.focus()
            }
          }}
        >
          <div className='dh1-wrap'>
            <Brand />
            <nav id='dh1-nav' aria-label='Điều hướng hệ hành tinh' data-open={menuOpen}>
              {REALM_STOPS.slice(1).map(({ id, label }) => (
                <a key={id} href={`#${id}`}>
                  {label}
                </a>
              ))}
              <a href={`#${FAQ_ID}`}>Hỏi đáp</a>
            </nav>
            <a className='dh1-launch' href={home}>
              Mở ứng dụng <ArrowUpRight />
            </a>
            <button
              ref={menuBtnRef}
              type='button'
              className='dh1-menu'
              aria-label='Menu'
              aria-controls='dh1-nav'
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </header>

        <div className='dh1-stage'>
          <WorldStage
            mood={moodIndex}
            moodLabel={currentMood.name}
            note={message}
            memoryQuote={activeQuote}
            memoryTag={`HÀNH TINH THƯ GIÓ · ${activeDate.toUpperCase()}`}
            prayerScreen={currentPrayer.screen}
            ribbonTheme={ribbonTheme}
            cardFlipped={cardFlipped}
            gardenTier={gardenTier}
            gardenSpecies={gardenSpecies}
            starToken={starToken}
            waterToken={waterToken}
            lanternToken={lanternToken}
            drawToken={drawToken}
            paused={paused}
            dialogOpen={previewScreen !== null}
            showScreen={openScreen}
            cycleMemory={handleCycleMemory}
            flipCard={() => setCardSide((s) => (s === CARD_SIDE.MESSAGE ? CARD_SIDE.COVER : CARD_SIDE.MESSAGE))}
            onWaterGarden={handleWater}
            onReleaseLantern={handleReleaseLantern}
            onTapChime={playChime}
            onRealmChange={setActiveStop}
          />
          <div className='dh1-horizon-mist' aria-hidden='true' />
        </div>

        <aside className='dh1-tools' aria-label='Điều khiển hành trình 3D'>
          <a href={`#${REALM_ID.GLASSHOUSE}`} className='dh1-scroll'>
            <span className='dh1-round'>
              <ArrowDown />
            </span>
            Cuộn để bay qua hành tinh
          </a>

          <div className='dh1-track' role='navigation' aria-label='Các hành tinh'>
            <span className='dh1-track-label'>{currentRealm.label}</span>
            <div className='dh1-rail' aria-hidden='true'>
              <span className='dh1-rail-fill' />
            </div>
            <div className='dh1-dots'>
              {REALM_STOPS.map(({ id, label }, idx) => (
                <a
                  key={id}
                  href={`#${id}`}
                  aria-label={label}
                  title={label}
                  aria-current={idx === activeStop ? 'step' : 'false'}
                >
                  <i />
                </a>
              ))}
            </div>
          </div>

          <div className='dh1-controls-right'>
            <div className='dh1-hint'>
              <MoveHorizontal /> Kéo để xoay hành tinh
            </div>
            <button
              type='button'
              className='dh1-round'
              aria-label={soundOn ? 'Tắt âm gió & chuông' : 'Bật âm gió & chuông'}
              onClick={toggleSound}
            >
              {soundOn ? <Volume2 /> : <VolumeX />}
            </button>
            <button
              type='button'
              className='dh1-round'
              aria-label={paused ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động'}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
          </div>
        </aside>

        {toast && (
          <div className='dh1-toast' role='status' aria-live='polite'>
            <Check />
            <span>{WORLD_TOAST_MAP[toast]}</span>
          </div>
        )}

        <main>
          <section id={REALM_ID.SANCTUARY}>
            <div className='dh1-wrap'>
              <div className='dh1-copy'>
                <div className='dh1-tag'>
                  <Compass /> {REALM_MAP[REALM_ID.SANCTUARY].eyebrow}
                </div>
                <h1>
                  Một vũ trụ nhỏ
                  <br />
                  <em>cho lòng biết ơn.</em>
                </h1>
                <p>
                  Bay qua sáu hành tinh lơ lửng giữa tinh vân — từ hành tinh nhà kính viết điều cảm tạ, hành tinh thư
                  gió đến hành tinh đêm sao lung linh.
                </p>
                <div className='dh1-actions'>
                  <a className='dh1-primary' href={`#${REALM_ID.GLASSHOUSE}`}>
                    Bắt đầu chuyến bay <ArrowRight />
                  </a>
                  <button type='button' className='dh1-link' onClick={() => openScreen('home')}>
                    <Smartphone /> Xem ứng dụng
                  </button>
                </div>
                <div className='dh1-pillars'>
                  {REALM_PILLARS.map((label) => (
                    <span key={label}>{label}</span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section id={REALM_ID.GLASSHOUSE}>
            <div className='dh1-wrap'>
              <div className='dh1-copy'>
                <div className='dh1-tag'>
                  <Heart /> {REALM_MAP[REALM_ID.GLASSHOUSE].eyebrow}
                </div>
                <h2>
                  Ánh tinh thể đổi sắc <em>theo tâm trạng.</em>
                </h2>
                <div className='dh1-panel'>
                  <div className='dh1-moods' role='group' aria-label='Chọn tâm trạng'>
                    {moods.map((item, idx) => (
                      <button
                        key={item.name}
                        type='button'
                        aria-pressed={moodIndex === idx}
                        onClick={() => {
                          setMoodIndex(idx)
                          playChime()
                        }}
                      >
                        <Image unoptimized src={item.icon} alt='' />
                        <span>{item.name}</span>
                      </button>
                    ))}
                  </div>
                  <div className='dh1-draft-box'>
                    <label htmlFor='dh1-draft'>{currentMood.prompt}</label>
                    <textarea
                      id='dh1-draft'
                      rows={2}
                      maxLength={MAX_DRAFT_LENGTH}
                      value={draft}
                      placeholder={currentMood.note}
                      onChange={(e) => setDraft(e.target.value)}
                    />
                    <div className='dh1-draft-foot'>
                      <button type='button' onClick={() => setMoodIndex((i) => (i + 1) % moods.length)}>
                        <RotateCw /> Đổi gợi ý
                      </button>
                      <span>
                        {draft.length}/{MAX_DRAFT_LENGTH}
                      </span>
                    </div>
                  </div>
                </div>
                <div className='dh1-chips'>
                  {QUICK_GRATITUDE_CHIPS.map((phrase) => (
                    <button
                      key={phrase}
                      type='button'
                      className='dh1-chip'
                      onClick={() => {
                        setDraft(phrase)
                        handleLaunchStar()
                      }}
                    >
                      {phrase}
                    </button>
                  ))}
                </div>
                <div className='dh1-actions'>
                  <button type='button' className='dh1-primary' onClick={handleLaunchStar}>
                    <Star /> Thả sao khỏi mái kính
                  </button>
                  <button type='button' className='dh1-link' onClick={() => openScreen('gratitude')}>
                    Xem màn hình <ArrowUpRight />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section id={REALM_ID.SPIRAL}>
            <div className='dh1-wrap'>
              <div className='dh1-copy'>
                <div className='dh1-tag'>
                  <Flower2 /> {REALM_MAP[REALM_ID.SPIRAL].eyebrow}
                </div>
                <h2>
                  Quỹ đạo đèn giấy <em>lưu ký ức.</em>
                </h2>
                <div className='dh1-quote-box'>
                  <small>{activeDate}</small>
                  <blockquote>“{activeQuote}”</blockquote>
                </div>
                <div className='dh1-list'>
                  {MEMORY_CARDS.map((card, idx) => (
                    <button
                      key={card.screen}
                      type='button'
                      aria-pressed={memoryIndex === idx}
                      onClick={() => {
                        if (idx !== memoryIndex) {
                          setMemoryIndex(idx)
                          setDrawToken((d) => d + 1)
                          playChime()
                        }
                      }}
                    >
                      <span>
                        <strong>{card.title}</strong>
                        <small>{card.description}</small>
                      </span>
                      <ArrowRight />
                    </button>
                  ))}
                </div>
                <div className='dh1-actions'>
                  <button type='button' className='dh1-primary' onClick={handleCycleMemory}>
                    <Shuffle /> Xoay vòng rút thư
                  </button>
                  <button type='button' className='dh1-link' onClick={() => openScreen(currentMemory.screen)}>
                    Xem màn hình <ArrowUpRight />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section id={REALM_ID.ARCHIPELAGO}>
            <div className='dh1-wrap'>
              <div className='dh1-copy'>
                <div className='dh1-tag'>
                  <Sprout /> {REALM_MAP[REALM_ID.ARCHIPELAGO].eyebrow}
                </div>
                <h2>
                  Ba mặt trăng <em>nở hoa.</em>
                </h2>
                <p>Chạm từng tầng để xoay mặt trăng hoa tương ứng ra trước tầm mắt và tưới nước chăm từng mầm xanh.</p>
                <div className='dh1-panel'>
                  <div className='dh1-seg' role='group' aria-label='Chọn mặt trăng hoa' style={segStyle}>
                    <span className='dh1-seg-thumb' aria-hidden='true' />
                    {GARDEN_TIERS.map((tier) => (
                      <button
                        key={tier.index}
                        type='button'
                        aria-pressed={gardenTier === tier.index}
                        onClick={() => {
                          setGardenTier(tier.index)
                          const pairedSpecies = [GARDEN_SPECIES.SUNFLOWER, GARDEN_SPECIES.DAISY, GARDEN_SPECIES.TULIP][tier.index]
                          if (pairedSpecies) setGardenSpecies(pairedSpecies)
                          playChime()
                        }}
                      >
                        {tier.label}
                      </button>
                    ))}
                  </div>
                  <small className='dh1-garden-sub'>{currentTier.subtitle}</small>
                  <div className='dh1-species'>
                    {GARDEN_SPECIES_OPTIONS.map((item) => (
                      <button
                        key={item.id}
                        type='button'
                        aria-pressed={gardenSpecies === item.id}
                        onClick={() => {
                          setGardenSpecies(item.id)
                          playChime()
                        }}
                      >
                        <strong>
                          <span className={SPECIES_DOT_CLASS_MAP[item.id]} aria-hidden='true' />
                          {item.label}
                        </strong>
                        <small>{item.potLabel}</small>
                      </button>
                    ))}
                  </div>
                  <div className='dh1-garden-foot'>
                    <span>
                      <strong>{waterCount}</strong> giọt nước · {currentSpecies.label}
                    </span>
                    <button type='button' className='dh1-water-btn' onClick={handleWater}>
                      <Droplets /> Tưới nước
                    </button>
                  </div>
                </div>
                <div className='dh1-actions'>
                  <a className='dh1-primary' href={`#${REALM_ID.OBSERVATORY}`}>
                    Bay sang đêm sao <ArrowRight />
                  </a>
                </div>
              </div>
            </div>
          </section>

          <section id={REALM_ID.OBSERVATORY}>
            <div className='dh1-wrap'>
              <div className='dh1-copy'>
                <div className='dh1-tag'>
                  <HandHeart /> {REALM_MAP[REALM_ID.OBSERVATORY].eyebrow}
                </div>
                <h2>
                  Hành tinh đêm sao <em>&amp; đèn trời.</em>
                </h2>
                <p>Mỗi lời cầu nguyện hóa thành ngọn đèn giấy ấm áp bay khỏi mặt biển xanh thẳm lên dải ngân hà.</p>
                <div className='dh1-panel'>
                  <div className='dh1-steps'>
                    {PRAYER_FLOW_STEPS.map((item, idx) => (
                      <button
                        key={item.screen}
                        type='button'
                        aria-expanded={prayerStep === idx}
                        onClick={() => {
                          setPrayerStep(idx)
                          playChime()
                        }}
                      >
                        <i className='dh1-step-dot' aria-hidden='true' />
                        <span>
                          {item.title}
                          {prayerStep === idx && <small>{item.detail}</small>}
                        </span>
                        <ChevronDown />
                      </button>
                    ))}
                  </div>
                </div>
                <div className='dh1-lantern-bar'>
                  <div>
                    <strong>{lanternCount} ngọn đèn đã thắp</strong>
                    <span>Thả thêm đèn trời lơ lửng quanh hành tinh</span>
                  </div>
                  <button type='button' className='dh1-lantern-btn' onClick={handleReleaseLantern}>
                    <Flame /> Thắp đèn
                  </button>
                </div>
                <div className='dh1-actions'>
                  <a className='dh1-primary' href={`#${REALM_ID.ATELIER}`}>
                    Tới hành tinh lưu giữ <ArrowRight />
                  </a>
                  <button type='button' className='dh1-link' onClick={() => openScreen(currentPrayer.screen)}>
                    Xem màn hình <ArrowUpRight />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section id={REALM_ID.ATELIER}>
            <div className='dh1-wrap'>
              <div className='dh1-copy'>
                <div className='dh1-tag'>
                  <Star /> {REALM_MAP[REALM_ID.ATELIER].eyebrow}
                </div>
                <h2>
                  Đóng khung điều lành <em>cho riêng bạn.</em>
                </h2>
                <p>Đổi màu khăn kẻ caro, lật thẻ hai mặt trên bệ đá cẩm thạch và tải tấm thẻ kỷ niệm sắc nét về máy.</p>
                <div className='dh1-quote-box'>
                  <blockquote>“{message}”</blockquote>
                </div>
                <div className='dh1-ribbons'>
                  {RIBBON_THEMES.map((item) => (
                    <button
                      key={item.id}
                      type='button'
                      className='dh1-swatch'
                      aria-pressed={ribbonTheme === item.id}
                      onClick={() => {
                        setRibbonTheme(item.id)
                        playChime()
                      }}
                    >
                      <span className={SWATCH_CLASS_MAP[item.id]} aria-hidden='true' />
                      {item.label}
                    </button>
                  ))}
                  <div className='dh1-side-toggle' style={sideStyle}>
                    <span className='dh1-side-thumb' aria-hidden='true' />
                    {CARD_SIDE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type='button'
                        aria-pressed={cardSide === opt.id}
                        onClick={() => {
                          setCardSide(opt.id)
                          playChime()
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className='dh1-actions'>
                  <button type='button' className='dh1-primary' onClick={handleSaveCard} disabled={saving}>
                    <Download /> {saving ? 'Đang tạo ảnh…' : 'Lưu thẻ cảm tạ'}
                  </button>
                  <a className='dh1-link' href={`#${REALM_ID.SANCTUARY}`}>
                    Về hành tinh mây <ArrowUp />
                  </a>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>

      <div className='dh1-faq-band'>
        <section id={FAQ_ID} className='dh1-wrap dh1-faq'>
          <div>
            <div className='dh1-tag'>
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
                  <span>{q}</span>
                  <ChevronDown />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <footer className='dh1-wrap'>
          <Brand />
          <a href={original}>Bản gốc</a>
          {ALTERNATE_LINKS.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
          <a href={privacyHref}>Quyền riêng tư</a>
          <a href={deletionHref}>Xóa tài khoản</a>
        </footer>
      </div>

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
        aria-label={`Xem trước ${BRAND_LABEL}`}
      >
        {previewScreen && (
          <div className='dh1-preview'>
            <div className='dh1-preview-head'>
              <strong>{screens[previewScreen].title}</strong>
              <button type='button' aria-label='Đóng ảnh' onClick={() => dialogRef.current?.close()}>
                <X />
              </button>
            </div>
            <Image unoptimized src={screens[previewScreen].image} alt={screens[previewScreen].title} />
            <div className='dh1-preview-nav'>
              <button type='button' className='dh1-preview-prev' aria-label='Ảnh trước' onClick={() => movePreview(-1)}>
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

export default HeliumWorld
