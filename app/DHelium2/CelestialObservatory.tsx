'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Droplets,
  Eye,
  Flame,
  Heart,
  Menu,
  Pause,
  Play,
  RotateCw,
  Shuffle,
  Smartphone,
  Star,
  Volume2,
  VolumeX,
  X
} from 'lucide-react'
import starImg from '@landingpage/assets/star.webp'
import { moods, questions, screens, type Screen } from '@landingpage/app/content'
import { GardenAudio } from '@landingpage/app/DHelium/audio'
import '@landingpage/app/fonts.css'
import {
  ACT_ID,
  ACT_STOPS,
  ALTERNATE_VERSIONS,
  ATMOSPHERE_MODE,
  ATMOSPHERE_PRESETS,
  BRAND_LABEL,
  CARD_SIDE,
  CARD_SIDE_OPTIONS,
  FAQ_SECTION_ID,
  GARDEN_SPECIES,
  GARDEN_SPECIES_OPTIONS,
  HERO_METRICS,
  MAX_DRAFT_LENGTH,
  MEMORY_ENTRIES,
  NAV_LINKS,
  OBSERVATORY_TOAST,
  PRAYER_FLOW_STEPS,
  PREVIEW_SCREEN_TITLE,
  PREVIEW_TOUR,
  QUICK_GRATITUDE_CHIPS,
  RIBBON_PALETTES,
  RIBBON_THEME,
  STAGE_STATUS,
  TERRACE_TIERS,
  TOAST_TEXT_MAP,
  type AtmosphereMode,
  type CardSide,
  type GardenSpecies,
  type ObservatoryToast,
  type RibbonTheme
} from '@landingpage/app/DHelium2/constants'
import '@landingpage/app/DHelium2/helium2.css'
import type { ObservatorySceneState } from '@landingpage/app/DHelium2/scene'
import { downloadObservatoryKeepsake } from '@landingpage/app/DHelium2/textures'

const BrandMark = () => (
  <a className='dh2-brand' href={`#${ACT_ID.ORRERY}`}>
    <Image unoptimized width={24} height={24} src={starImg} alt='' />
    <span>{BRAND_LABEL}</span>
  </a>
)

const ObservatoryStage = (props: ObservatorySceneState) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef(props)

  useEffect(() => {
    stateRef.current = props
  }, [props])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const root = canvas.closest<HTMLElement>('.gm-dh2')
    if (!root) return
    let disposed = false
    let cleanup: (() => void) | undefined

    import('@landingpage/app/DHelium2/scene')
      .then(({ launchObservatoryScene }) => {
        if (disposed) return
        cleanup = launchObservatoryScene(root, canvas, () => stateRef.current)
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
    <div className='dh2-stage' aria-hidden='true'>
      <div className='dh2-fallback'>
        <Image unoptimized width={120} height={120} src={starImg} alt='' priority />
      </div>
      <canvas ref={canvasRef} />
    </div>
  )
}

interface MetricItemProps {
  readonly value: string
  readonly label: string
}

const MetricItem = ({ value, label }: MetricItemProps) => (
  <div className='dh2-metric'>
    <strong>{value}</strong>
    <span>{label}</span>
  </div>
)

interface ChapterRailItemProps {
  readonly id: string
  readonly code: string
  readonly label: string
  readonly active: boolean
}

const ChapterRailItem = ({ id, code, label, active }: ChapterRailItemProps) => (
  <a className='dh2-rail-item' href={`#${id}`} data-active={active} aria-label={label}>
    <span className='dh2-rail-label'>
      {code} · {label}
    </span>
    <span className='dh2-rail-tick' />
  </a>
)

interface MoodButtonProps {
  readonly icon: (typeof moods)[number]['icon']
  readonly name: string
  readonly active: boolean
  readonly onSelect: () => void
}

const MoodButton = ({ icon, name, active, onSelect }: MoodButtonProps) => (
  <button type='button' className='dh2-mood-btn' data-active={active} onClick={onSelect} aria-pressed={active}>
    <Image unoptimized width={28} height={28} src={icon} alt='' />
    <span>{name}</span>
  </button>
)

interface CelestialObservatoryProps {
  readonly home: string
}

const CelestialObservatory = ({ home }: CelestialObservatoryProps) => {
  const [atmosphere, setAtmosphere] = useState<AtmosphereMode>(ATMOSPHERE_MODE.AMBER_DUSK)
  const [exploreMode, setExploreMode] = useState(false)
  const [activeAct, setActiveAct] = useState(0)
  const [paused, setPaused] = useState(false)
  const [soundOn, setSoundOn] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [moodIndex, setMoodIndex] = useState(1)
  const [draft, setDraft] = useState('')
  const [memoryIndex, setMemoryIndex] = useState(0)
  const [gardenTier, setGardenTier] = useState(1)
  const [gardenSpecies, setGardenSpecies] = useState<GardenSpecies>(GARDEN_SPECIES.DAISY)
  const [waterCount, setWaterCount] = useState(2)
  const [prayerStep, setPrayerStep] = useState(2)
  const [lanternCount, setLanternCount] = useState(3)
  const [ribbonTheme, setRibbonTheme] = useState<RibbonTheme>(RIBBON_THEME.HONEY)
  const [cardSide, setCardSide] = useState<CardSide>(CARD_SIDE.MESSAGE)
  const [starToken, setStarToken] = useState(0)
  const [waterToken, setWaterToken] = useState(0)
  const [lanternToken, setLanternToken] = useState(0)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<ObservatoryToast | null>(null)
  const [previewScreen, setPreviewScreen] = useState<Screen | null>(null)

  const rootRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const audioRef = useRef<GardenAudio | null>(null)
  const toastTimerRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    const audio = new GardenAudio()
    audioRef.current = audio
    const onVisibility = () => {
      if (audio.suspendIfHidden()) setSoundOn(false)
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      audio.dispose()
      audioRef.current = null
    }
  }, [])

  const showToast = (kind: ObservatoryToast) => {
    setToast(kind)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600)
  }

  const scrollToHash = (hash: string) => {
    const root = rootRef.current
    const dest = root?.querySelector<HTMLElement>(hash)
    if (!root || !dest) return
    setExploreMode(false)
    setMenuOpen(false)
    const targetTop =
      hash === `#${ACT_ID.ORRERY}`
        ? 0
        : Math.max(0, dest.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    root.scrollTo({ top: targetTop, behavior: reduced ? 'auto' : 'smooth' })
  }

  const handleAnchorClick = (e: MouseEvent<HTMLDivElement>) => {
    const link = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="#"]')
    if (!link) return
    const hash = link.getAttribute('href')
    if (!hash || hash === '#') return
    e.preventDefault()
    scrollToHash(hash)
  }

  const currentMood = moods[moodIndex]
  const currentMemory = MEMORY_ENTRIES[memoryIndex]
  const currentTier = TERRACE_TIERS[gardenTier] ?? TERRACE_TIERS[1]
  const currentSpecies =
    GARDEN_SPECIES_OPTIONS.find((item) => item.id === gardenSpecies) ?? GARDEN_SPECIES_OPTIONS[0]
  const trimmedDraft = draft.trim()
  const activeMessage = trimmedDraft || currentMood.note
  const cardFlipped = cardSide === CARD_SIDE.COVER
  const privacyHref = home.replace(/\/$/, '') + '/privacy'
  const deletionHref = home.replace(/\/$/, '') + '/account-deletion'

  const playChime = () => audioRef.current?.playChime()

  const toggleSound = async () => {
    if (!audioRef.current) return
    setSoundOn(await audioRef.current.toggle())
  }

  const toggleExplore = () => {
    setExploreMode((prev) => {
      const next = !prev
      if (next) showToast(OBSERVATORY_TOAST.FREE_EXPLORE)
      return next
    })
  }

  const handleLaunchStar = () => {
    setStarToken((prev) => prev + 1)
    audioRef.current?.playDropChord()
    showToast(OBSERVATORY_TOAST.STAR_LAUNCHED)
  }

  const handleSelectMemory = (idx: number) => {
    setMemoryIndex(idx)
    playChime()
    showToast(OBSERVATORY_TOAST.MEMORY_FOCUSED)
  }

  const handleCycleMemory = () => {
    handleSelectMemory((memoryIndex + 1) % MEMORY_ENTRIES.length)
  }

  const handleWater = () => {
    setWaterCount((prev) => prev + 1)
    setWaterToken((prev) => prev + 1)
    playChime()
    showToast(OBSERVATORY_TOAST.GARDEN_MISTED)
  }

  const handleReleaseLantern = () => {
    setLanternCount((prev) => prev + 1)
    setLanternToken((prev) => prev + 1)
    audioRef.current?.playPrayerChord()
    showToast(OBSERVATORY_TOAST.LANTERN_RELEASED)
  }

  const handleFlipCard = () => {
    setCardSide((prev) => (prev === CARD_SIDE.MESSAGE ? CARD_SIDE.COVER : CARD_SIDE.MESSAGE))
    playChime()
  }

  const handleSaveCard = async () => {
    if (saving) return
    setSaving(true)
    try {
      await downloadObservatoryKeepsake(activeMessage, currentMood.name, ribbonTheme)
      audioRef.current?.playDropChord()
      showToast(OBSERVATORY_TOAST.KEEPSAKE_SAVED)
    } finally {
      setSaving(false)
    }
  }

  const openPreview = (screen: Screen) => {
    setPreviewScreen(screen)
    dialogRef.current?.showModal()
  }

  const stepPreview = (dir: number) => {
    if (!previewScreen) return
    const nextIdx = (PREVIEW_TOUR.indexOf(previewScreen) + dir + PREVIEW_TOUR.length) % PREVIEW_TOUR.length
    setPreviewScreen(PREVIEW_TOUR[nextIdx])
  }

  return (
    <div
      ref={rootRef}
      className='gm-dh2'
      data-helium={STAGE_STATUS.IDLE}
      data-explore={exploreMode}
      onClick={handleAnchorClick}
    >
      <div className='dh2-progress-rail' aria-hidden='true' />

      <ObservatoryStage
        atmosphere={atmosphere}
        exploreMode={exploreMode}
        mood={moodIndex}
        moodLabel={currentMood.name}
        note={activeMessage}
        memoryIndex={memoryIndex}
        gardenTier={gardenTier}
        gardenSpecies={gardenSpecies}
        prayerStep={prayerStep}
        ribbonTheme={ribbonTheme}
        cardFlipped={cardFlipped}
        starToken={starToken}
        waterToken={waterToken}
        lanternToken={lanternToken}
        paused={paused}
        dialogOpen={previewScreen !== null}
        onActChange={setActiveAct}
        onLaunchStar={handleLaunchStar}
        onSelectMemory={handleSelectMemory}
        onWaterGarden={handleWater}
        onReleaseLantern={handleReleaseLantern}
        onFlipCard={handleFlipCard}
        onTapChime={playChime}
      />

      <div className='dh2-vignette' aria-hidden='true' />

      {/* Minimal Floating Header */}
      <header className='dh2-header'>
        <BrandMark />
        <nav className='dh2-nav' aria-label='Điều hướng chính'>
          {NAV_LINKS.map((link) => (
            <a key={link.id} href={`#${link.id}`}>
              {link.label}
            </a>
          ))}
        </nav>
        <div className='dh2-header-actions'>
          <a className='dh2-app-cta' href={home} target='_blank' rel='noreferrer'>
            <span>Mở ứng dụng</span>
            <ArrowUpRight />
          </a>
          <button
            type='button'
            className='dh2-menu-btn'
            aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {menuOpen && (
        <div className='dh2-mobile-menu'>
          {NAV_LINKS.map((link) => (
            <a key={link.id} href={`#${link.id}`}>
              {link.label}
            </a>
          ))}
        </div>
      )}

      {/* Right-Edge Vertical Watch-Dial Index */}
      <aside className='dh2-chapter-rail' aria-label='Các phân cảnh 3D'>
        {ACT_STOPS.map((stop, idx) => (
          <ChapterRailItem
            key={stop.id}
            id={stop.id}
            code={stop.code}
            label={stop.label}
            active={activeAct === idx}
          />
        ))}
      </aside>

      {/* Bottom Utility Dock: Live Sky Lighting, Free 360°, Sound, Motion */}
      <div className='dh2-utility-dock'>
        <div className='dh2-pill-group' role='group' aria-label='Bầu không khí ánh sáng'>
          {ATMOSPHERE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type='button'
              className='dh2-atmo-btn'
              data-active={atmosphere === preset.id}
              aria-pressed={atmosphere === preset.id}
              onClick={() => {
                setAtmosphere(preset.id)
                playChime()
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <button
          type='button'
          className='dh2-dock-btn'
          data-active={exploreMode}
          aria-pressed={exploreMode}
          onClick={toggleExplore}
        >
          {exploreMode ? <Eye /> : <Compass />}
          <span>{exploreMode ? 'Quay lại cuộn' : 'Xoay 360°'}</span>
        </button>

        <button
          type='button'
          className='dh2-dock-icon'
          aria-label={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh gió và chuông'}
          aria-pressed={soundOn}
          onClick={toggleSound}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>

        <button
          type='button'
          className='dh2-dock-icon'
          aria-label={paused ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động'}
          aria-pressed={paused}
          onClick={() => setPaused((prev) => !prev)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
      </div>

      <div className='dh2-explore-banner'>Kéo chuột để xoay 360° · Cuộn để phóng to thu nhỏ quanh đài thiên văn</div>

      <div className='dh2-toast' data-open={toast !== null} role='status' aria-live='polite'>
        {toast ? TOAST_TEXT_MAP[toast] : ''}
      </div>

      {/* Main Scrolling 6-Act Cinematic Narrative */}
      <main className='dh2-main'>
        {/* ACT 0: GRAND CELESTIAL ORRERY */}
        <section id={ACT_ID.ORRERY} className='dh2-act dh2-act-hero'>
          <div className='dh2-hero-stack'>
            <span className='dh2-eyebrow'>
              <Star />
              Đài thiên văn ký ức 3D
            </span>
            <h1 className='dh2-hero-title'>
              Mỗi điều nhỏ, <em>thắp sáng cả vòm đêm.</em>
            </h1>
            <p className='dh2-hero-sub'>
              Bước vào thế giới hổ phách và pha lê của {BRAND_LABEL}: gửi lời cảm tạ vào vòm kính, xoay thư viện ký ức
              không trung và thả đèn trời trên hồ sao tĩnh lặng.
            </p>
            <div className='dh2-hero-ctas'>
              <a className='dh2-primary-btn' href={`#${ACT_ID.PRISM}`}>
                <span>Bắt đầu hành trình</span>
                <ArrowDown />
              </a>
              <button type='button' className='dh2-ghost-btn' onClick={() => openPreview('home')}>
                <Smartphone />
                <span>Xem ứng dụng thật</span>
              </button>
            </div>
            <div className='dh2-metrics-strip'>
              {HERO_METRICS.map((item) => (
                <MetricItem key={item.label} value={item.value} label={item.label} />
              ))}
            </div>
          </div>
        </section>

        {/* ACT 1: EMOTION PRISM FOUNTAIN */}
        <section id={ACT_ID.PRISM} className='dh2-act dh2-act-left'>
          <div className='dh2-panel'>
            <div className='dh2-panel-head'>
              <span className='dh2-eyebrow'>{ACT_STOPS[1].eyebrow}</span>
              <span className='dh2-act-code'>02 / 06</span>
            </div>
            <h2 className='dh2-panel-title'>
              Chạm cảm xúc, <em>phóng ngôi sao vào vòm kính.</em>
            </h2>
            <p className='dh2-panel-desc'>{currentMood.prompt}</p>

            <div className='dh2-mood-row' role='group' aria-label='Chọn cảm xúc hôm nay'>
              {moods.map((m, idx) => (
                <MoodButton
                  key={m.name}
                  icon={m.icon}
                  name={m.name}
                  active={moodIndex === idx}
                  onSelect={() => {
                    setMoodIndex(idx)
                    playChime()
                  }}
                />
              ))}
            </div>

            <div className='dh2-input-box'>
              <textarea
                rows={2}
                maxLength={MAX_DRAFT_LENGTH}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={currentMood.note}
                aria-label='Viết điều bạn muốn cảm tạ'
              />
              <div className='dh2-input-foot'>
                <span>Nhấn trực tiếp vào lăng kính 3D cũng thả sao</span>
                <span>
                  {draft.length}/{MAX_DRAFT_LENGTH}
                </span>
              </div>
            </div>

            <div className='dh2-chip-wrap'>
              {QUICK_GRATITUDE_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type='button'
                  className='dh2-chip'
                  onClick={() => {
                    setDraft(chip)
                    playChime()
                  }}
                >
                  {chip}
                </button>
              ))}
            </div>

            <div className='dh2-action-row'>
              <button type='button' className='dh2-primary-btn' onClick={handleLaunchStar}>
                <Star />
                <span>Thả sao cảm tạ</span>
              </button>
              <button type='button' className='dh2-ghost-btn' onClick={() => openPreview('gratitude')}>
                <span>Xem màn hình</span>
                <ArrowRight />
              </button>
            </div>
          </div>
        </section>

        {/* ACT 2: SPIRAL MEMORY GALLERY */}
        <section id={ACT_ID.GALLERY} className='dh2-act dh2-act-right'>
          <div className='dh2-panel'>
            <div className='dh2-panel-head'>
              <span className='dh2-eyebrow'>{ACT_STOPS[2].eyebrow}</span>
              <span className='dh2-act-code'>03 / 06</span>
            </div>
            <h2 className='dh2-panel-title'>
              Thư viện xoắn ốc <em>lưu giữ từng ngày qua.</em>
            </h2>
            <p className='dh2-panel-desc'>
              Mỗi lá thư lơ lửng trên vòng xoắn đồng thau. Nhấp thẳng vào tấm thẻ 3D bất kỳ hoặc xoay để đưa kỷ niệm ra
              giữa ánh đèn.
            </p>

            <div className='dh2-quote-card'>
              <div className='dh2-quote-meta'>
                <span>{currentMemory.dateLabel}</span>
                <span>{currentMemory.moodLabel}</span>
              </div>
              <blockquote>“{currentMemory.quote}”</blockquote>
            </div>

            <div className='dh2-action-row'>
              <button type='button' className='dh2-primary-btn' onClick={handleCycleMemory}>
                <Shuffle />
                <span>Xoay ký ức tiếp</span>
              </button>
              <button type='button' className='dh2-ghost-btn' onClick={() => openPreview('memory')}>
                <span>Xem màn hình</span>
                <ArrowRight />
              </button>
            </div>
          </div>
        </section>

        {/* ACT 3: 3-TIER HANGING BOTANICAL TERRARIUM */}
        <section id={ACT_ID.TERRARIUM} className='dh2-act dh2-act-left'>
          <div className='dh2-panel'>
            <div className='dh2-panel-head'>
              <span className='dh2-eyebrow'>{ACT_STOPS[3].eyebrow}</span>
              <span className='dh2-act-code'>04 / 06</span>
            </div>
            <h2 className='dh2-panel-title'>
              Khu vườn ba tầng <em>thác ánh sáng tuôn rơi.</em>
            </h2>
            <p className='dh2-panel-desc'>{currentTier.subtitle}</p>

            <div className='dh2-seg-row' role='group' aria-label='Chọn tầng vườn'>
              {TERRACE_TIERS.map((tier) => (
                <button
                  key={tier.index}
                  type='button'
                  className='dh2-seg-btn'
                  data-active={gardenTier === tier.index}
                  onClick={() => {
                    setGardenTier(tier.index)
                    playChime()
                  }}
                >
                  {tier.label}
                </button>
              ))}
            </div>

            <div className='dh2-seg-row' role='group' aria-label='Chọn loài hoa'>
              {GARDEN_SPECIES_OPTIONS.map((sp) => (
                <button
                  key={sp.id}
                  type='button'
                  className='dh2-seg-btn'
                  data-active={gardenSpecies === sp.id}
                  onClick={() => {
                    setGardenSpecies(sp.id)
                    playChime()
                  }}
                >
                  <span className={`dh2-dot ${sp.dotClass}`} />
                  <span>{sp.label}</span>
                </button>
              ))}
            </div>

            <span className='dh2-hint-line'>
              {currentSpecies.potLabel} · Mốc {currentSpecies.timeLabel} · Đã tưới {waterCount} lần
            </span>

            <div className='dh2-action-row'>
              <button type='button' className='dh2-primary-btn' onClick={handleWater}>
                <Droplets />
                <span>Tưới sương ánh sáng</span>
              </button>
              <button type='button' className='dh2-ghost-btn' onClick={() => openPreview('journey')}>
                <span>Xem hành trình</span>
                <ArrowRight />
              </button>
            </div>
          </div>
        </section>

        {/* ACT 4: MIDNIGHT CELESTIAL PRAYER HARBOR */}
        <section id={ACT_ID.HORIZON} className='dh2-act dh2-act-right'>
          <div className='dh2-panel'>
            <div className='dh2-panel-head'>
              <span className='dh2-eyebrow'>{ACT_STOPS[4].eyebrow}</span>
              <span className='dh2-act-code'>05 / 06</span>
            </div>
            <h2 className='dh2-panel-title'>
              Cầu nguyện <em>dưới vầng trăng soi mặt hồ.</em>
            </h2>

            <div className='dh2-step-list'>
              {PRAYER_FLOW_STEPS.map((st, idx) => (
                <button
                  key={st.id}
                  type='button'
                  className='dh2-step-btn'
                  data-active={prayerStep === idx}
                  onClick={() => {
                    setPrayerStep(idx)
                    playChime()
                  }}
                >
                  <span className='dh2-step-num'>{st.stepNumber}</span>
                  <span className='dh2-step-copy'>
                    <strong>{st.title}</strong>
                    <span>{st.body}</span>
                  </span>
                </button>
              ))}
            </div>

            <span className='dh2-hint-line'>Đã thả {lanternCount} ngọn đèn trời · Chạm vào trăng để thả thêm</span>

            <div className='dh2-action-row'>
              <button type='button' className='dh2-primary-btn' onClick={handleReleaseLantern}>
                <Flame />
                <span>Thả đèn trời</span>
              </button>
              <button
                type='button'
                className='dh2-ghost-btn'
                onClick={() => openPreview(PRAYER_FLOW_STEPS[prayerStep].screen)}
              >
                <span>Xem màn hình</span>
                <ArrowRight />
              </button>
            </div>
          </div>
        </section>

        {/* ACT 5: LUXURY KEEPSAKE PEDESTAL */}
        <section id={ACT_ID.ATELIER} className='dh2-act dh2-act-left'>
          <div className='dh2-panel'>
            <div className='dh2-panel-head'>
              <span className='dh2-eyebrow'>{ACT_STOPS[5].eyebrow}</span>
              <span className='dh2-act-code'>06 / 06</span>
            </div>
            <h2 className='dh2-panel-title'>
              Đúc tấm thẻ 3D <em>mang bình an về máy.</em>
            </h2>
            <p className='dh2-panel-desc'>
              Chọn chất liệu dải ruy-băng, lật xem hai mặt chạm vàng nổi và tải tấm thẻ cảm tạ độ phân giải cao.
            </p>

            <div className='dh2-seg-row' role='group' aria-label='Chọn màu tấm thẻ'>
              {RIBBON_PALETTES.map((pal) => (
                <button
                  key={pal.id}
                  type='button'
                  className='dh2-seg-btn'
                  data-active={ribbonTheme === pal.id}
                  onClick={() => {
                    setRibbonTheme(pal.id)
                    playChime()
                  }}
                >
                  <span className={`dh2-swatch-dot ${pal.swatchClass}`} />
                  <span>{pal.label}</span>
                </button>
              ))}
            </div>

            <div className='dh2-seg-row dh2-seg-row-2' role='group' aria-label='Mặt thẻ lưu giữ'>
              {CARD_SIDE_OPTIONS.map((side) => (
                <button
                  key={side.id}
                  type='button'
                  className='dh2-seg-btn'
                  data-active={cardSide === side.id}
                  onClick={() => {
                    setCardSide(side.id)
                    playChime()
                  }}
                >
                  {side.label}
                </button>
              ))}
            </div>

            <div className='dh2-action-row'>
              <button type='button' className='dh2-primary-btn' onClick={handleSaveCard} disabled={saving}>
                <Download />
                <span>{saving ? 'Đang xuất ảnh...' : 'Tải thẻ PNG'}</span>
              </button>
              <button type='button' className='dh2-ghost-btn' onClick={handleFlipCard}>
                <RotateCw />
                <span>Lật thẻ 3D</span>
              </button>
            </div>
          </div>
        </section>

        {/* FAQ & FOOTER CURTAIN */}
        <section id={FAQ_SECTION_ID} className='dh2-curtain'>
          <div className='dh2-faq-inner'>
            <div className='dh2-faq-head'>
              <span className='dh2-eyebrow'>
                <Heart />
                Hỏi đáp nhanh
              </span>
              <h2 className='dh2-panel-title'>
                Vài điều bạn muốn biết <em>trước khi bắt đầu.</em>
              </h2>
            </div>

            <div className='dh2-faq-list'>
              {questions.map(([q, a]) => (
                <details key={q} className='dh2-faq-item'>
                  <summary>
                    <span>{q}</span>
                    <ChevronDown />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>

          <footer className='dh2-footer'>
            <BrandMark />
            <div className='dh2-footer-links'>
              {ALTERNATE_VERSIONS.map((item) => (
                <a key={item.href} href={item.href}>
                  {item.label}
                </a>
              ))}
              <a href={privacyHref} target='_blank' rel='noreferrer'>
                Quyền riêng tư
              </a>
              <a href={deletionHref} target='_blank' rel='noreferrer'>
                Xóa tài khoản
              </a>
            </div>
          </footer>
        </section>
      </main>

      {/* Real App Screen Preview Dialog */}
      <dialog
        ref={dialogRef}
        className='dh2-dialog'
        onClose={() => setPreviewScreen(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') stepPreview(-1)
          else if (e.key === 'ArrowRight') stepPreview(1)
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current?.close()
        }}
      >
        {previewScreen && (
          <div className='dh2-dialog-body'>
            <div className='dh2-dialog-head'>
              <span className='dh2-dialog-title'>{PREVIEW_SCREEN_TITLE(previewScreen)}</span>
              <button
                type='button'
                className='dh2-dialog-close'
                aria-label='Đóng xem trước'
                onClick={() => dialogRef.current?.close()}
              >
                <X />
              </button>
            </div>

            <div className='dh2-dialog-stage'>
              <button
                type='button'
                className='dh2-dialog-close'
                aria-label='Màn hình trước'
                onClick={() => stepPreview(-1)}
              >
                <ChevronLeft />
              </button>
              <div className='dh2-phone-frame'>
                <Image unoptimized src={screens[previewScreen].image} alt={PREVIEW_SCREEN_TITLE(previewScreen)} />
              </div>
              <button
                type='button'
                className='dh2-dialog-close'
                aria-label='Màn hình sau'
                onClick={() => stepPreview(1)}
              >
                <ChevronRight />
              </button>
            </div>

            <div className='dh2-tour-strip'>
              {PREVIEW_TOUR.map((scr) => (
                <button
                  key={scr}
                  type='button'
                  className='dh2-tour-pill'
                  data-active={previewScreen === scr}
                  onClick={() => setPreviewScreen(scr)}
                >
                  {PREVIEW_SCREEN_TITLE(scr)}
                </button>
              ))}
            </div>
          </div>
        )}
      </dialog>
    </div>
  )
}

export default CelestialObservatory
