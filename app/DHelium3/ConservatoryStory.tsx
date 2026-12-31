'use client'

import Image from 'next/image'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUpRight,
  Compass,
  Droplets,
  Flame,
  Flower2,
  MailOpen,
  RotateCw,
  Send,
  Shuffle,
  Smartphone,
  Star,
  X
} from 'lucide-react'
import basketFallback from '@landingpage/assets/basket.webp'
import starImg from '@landingpage/assets/star.webp'
import { moods, type Screen } from '@landingpage/app/content'
import '@landingpage/app/fonts.css'
import { createConservatoryAudio, type ConservatoryAudio } from '@landingpage/app/DHelium3/audio'
import {
  AppScreenLightbox,
  BasketNotesModal,
  FaqAccordion,
  FloatingToast,
  KeepsakeCustomizePanel,
  MoodWeatherSelector,
  TopNavigationBar
} from '@landingpage/app/DHelium3/components'
import {
  ALTERNATE_LINKS,
  BRAND_NAME,
  CARD_SIDE,
  CHAPTER_ID,
  CHAPTER_STOPS,
  FAQ_SECTION_ID,
  GARDEN_SPECIES,
  GARDEN_SPECIES_LIST,
  HERO_HIGHLIGHTS,
  INITIAL_BASKET_NOTES,
  INITIAL_STAR_COUNT,
  LIGHTING_OVERRIDE,
  MAX_DRAFT_LENGTH,
  MEMORY_SLIPS,
  MOOD_ATMOSPHERES,
  NIGHT_PRAYER_ATMOSPHERE,
  PAPER_PALETTE,
  PRAYER_STEPS,
  QUICK_GRATITUDE_CHIPS,
  SEAL_THEME,
  STAGE_STATUS,
  TERRACE_LEVELS,
  TOAST_KIND,
  TOAST_MESSAGES,
  TOTAL_CHAPTERS,
  type BasketNoteItem,
  type CardSide,
  type ChapterId,
  type GardenSpecies,
  type LightingOverride,
  type PaperPalette,
  type SealTheme,
  type ToastKind
} from '@landingpage/app/DHelium3/constants'
import { saveKeepsakePng } from '@landingpage/app/DHelium3/textures'
import type { BasketScreenAnchor, ConservatoryStageState } from '@landingpage/app/DHelium3/scene'
import '@landingpage/app/DHelium3/helium3.css'

interface ConservatoryStoryProps {
  readonly home: string
}

const ConservatoryStory = ({ home }: ConservatoryStoryProps) => {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const draftInputRef = useRef<HTMLTextAreaElement>(null)
  const audioRef = useRef<ConservatoryAudio | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  const [activeChapter, setActiveChapter] = useState<number>(0)
  const [scrollProgress, setScrollProgress] = useState<number>(0)
  const [moodIndex, setMoodIndex] = useState<number>(0)
  const [lightingOverride, setLightingOverride] = useState<LightingOverride>(LIGHTING_OVERRIDE.AUTO)
  const [draftText, setDraftText] = useState<string>('')
  const [basketNotes, setBasketNotes] = useState<readonly BasketNoteItem[]>(INITIAL_BASKET_NOTES)
  const [starCount, setStarCount] = useState<number>(INITIAL_STAR_COUNT)
  const [basketModalOpen, setBasketModalOpen] = useState<boolean>(false)
  const [memoryIndex, setMemoryIndex] = useState<number>(0)
  const [gardenSpecies, setGardenSpecies] = useState<GardenSpecies>(GARDEN_SPECIES.SUNFLOWER)
  const [gardenTier, setGardenTier] = useState<number>(0)
  const [prayerStep, setPrayerStep] = useState<number>(0)
  const [lanternCount, setLanternCount] = useState<number>(1)
  const [keepsakeText, setKeepsakeText] = useState<string>(
    'Tối nay cả nhà ngồi ăn cơm cùng nhau, bình an và chẳng ai phải vội đi đâu.'
  )
  const [keepsakeSeal, setKeepsakeSeal] = useState<SealTheme>(SEAL_THEME.DAISY)
  const [keepsakePalette, setKeepsakePalette] = useState<PaperPalette>(PAPER_PALETTE.CREAM)
  const [keepsakeSide, setKeepsakeSide] = useState<CardSide>(CARD_SIDE.FRONT)
  const [lightboxScreen, setLightboxScreen] = useState<Screen | null>(null)
  const [freeOrbit, setFreeOrbit] = useState<boolean>(false)
  const [paused, setPaused] = useState<boolean>(false)
  const [audioOn, setAudioOn] = useState<boolean>(false)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const [dropStarTick, setDropStarTick] = useState<number>(0)
  const [dropNoteTick, setDropNoteTick] = useState<number>(0)
  const [mistTick, setMistTick] = useState<number>(0)
  const [lanternTick, setLanternTick] = useState<number>(0)
  const [basketAnchor, setBasketAnchor] = useState<BasketScreenAnchor>({
    x: 0,
    y: 0,
    visible: false,
    hovered: false
  })

  const showToast = useCallback((kind: ToastKind) => {
    setToastMsg(TOAST_MESSAGES[kind])
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600)
  }, [])

  const isDarkUi = useMemo(() => {
    if (lightingOverride === LIGHTING_OVERRIDE.NIGHT) return true
    if (lightingOverride === LIGHTING_OVERRIDE.DAY) return false
    if (activeChapter === 4) return true
    return MOOD_ATMOSPHERES[moodIndex]?.isDarkUi ?? false
  }, [activeChapter, lightingOverride, moodIndex])

  const activeMood = moods[moodIndex] || moods[0]
  const activeAtmosphere =
    activeChapter === 4 && lightingOverride === LIGHTING_OVERRIDE.AUTO
      ? NIGHT_PRAYER_ATMOSPHERE
      : MOOD_ATMOSPHERES[moodIndex] || MOOD_ATMOSPHERES[0]
  const activeMemory = MEMORY_SLIPS[memoryIndex] || MEMORY_SLIPS[0]
  const dialogOpen = basketModalOpen || lightboxScreen !== null

  const handleDropStarFromBasket = useCallback(
    (isNightMode: boolean) => {
      if (isNightMode) {
        setLanternCount((c) => c + 1)
        audioRef.current?.playLanternRelease()
        showToast(TOAST_KIND.LANTERN_RELEASED)
      } else {
        setStarCount((c) => {
          const next = c + 1
          audioRef.current?.playStarChime(next)
          return next
        })
        showToast(TOAST_KIND.STAR_DROPPED)
      }
    },
    [showToast]
  )

  const handleLambTap = useCallback(() => {
    audioRef.current?.playLambSoftNote()
    showToast(TOAST_KIND.LAMB_HAPPY)
  }, [showToast])

  const handleMemorySelect = useCallback(
    (idx: number) => {
      setMemoryIndex((idx + MEMORY_SLIPS.length) % MEMORY_SLIPS.length)
      audioRef.current?.playPaperTurn()
      showToast(TOAST_KIND.MEMORY_TURNED)
    },
    [showToast]
  )

  const handleFocusDraft = useCallback(() => {
    const el = document.getElementById(CHAPTER_ID.GRATITUDE)
    el?.scrollIntoView({ behavior: 'smooth' })
    window.setTimeout(() => draftInputRef.current?.focus(), 420)
  }, [])

  const handleToggleCardSide = useCallback(() => {
    setKeepsakeSide((prev) => (prev === CARD_SIDE.FRONT ? CARD_SIDE.BACK : CARD_SIDE.FRONT))
    audioRef.current?.playPaperTurn()
  }, [])

  const handleDropNote = useCallback(() => {
    const trimmed = draftText.trim()
    const noteText =
      trimmed.length > 0
        ? trimmed
        : 'Hôm nay lòng nhẹ hơn nhờ một buổi chiều bình yên bên những người thân.'
    const entry: BasketNoteItem = {
      id: `note-${Date.now()}`,
      text: noteText,
      dateLabel: '30 tháng 12',
      moodLabel: activeMood.name,
      accentHex: MOOD_ATMOSPHERES[moodIndex]?.accentHex ?? '#b86c1f'
    }
    setBasketNotes((prev) => [entry, ...prev])
    setStarCount((c) => c + 1)
    setKeepsakeText(noteText)
    setDraftText('')
    setDropNoteTick((t) => t + 1)
    audioRef.current?.playStarChime(starCount + 1)
    showToast(TOAST_KIND.NOTE_DROPPED)
  }, [activeMood.name, draftText, moodIndex, showToast, starCount])

  const handleManualDropStar = useCallback(() => {
    setDropStarTick((t) => t + 1)
    setStarCount((c) => {
      const next = c + 1
      audioRef.current?.playStarChime(next)
      return next
    })
    showToast(TOAST_KIND.STAR_DROPPED)
  }, [showToast])

  const handleMistGarden = useCallback(() => {
    setMistTick((t) => t + 1)
    audioRef.current?.playWaterMist()
    showToast(TOAST_KIND.GARDEN_MISTED)
  }, [showToast])

  const handleReleaseLantern = useCallback(() => {
    setLanternTick((t) => t + 1)
    setLanternCount((c) => c + 1)
    audioRef.current?.playLanternRelease()
    showToast(TOAST_KIND.LANTERN_RELEASED)
  }, [showToast])

  const handleJumpChapter = useCallback((id: ChapterId) => {
    setFreeOrbit(false)
    const target = document.getElementById(id)
    target?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  const handleJumpFaq = useCallback(() => {
    setFreeOrbit(false)
    document.getElementById(FAQ_SECTION_ID)?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  const handleToggleAudio = useCallback(async () => {
    if (!audioRef.current) audioRef.current = createConservatoryAudio()
    const next = await audioRef.current.toggleAmbience()
    setAudioOn(next)
  }, [])

  const handleToggleOrbit = useCallback(() => {
    setFreeOrbit((prev) => {
      const next = !prev
      if (next) showToast(TOAST_KIND.FREE_ORBIT)
      return next
    })
  }, [showToast])

  const handleCycleLighting = useCallback(() => {
    setLightingOverride((prev) =>
      prev === LIGHTING_OVERRIDE.AUTO
        ? LIGHTING_OVERRIDE.DAY
        : prev === LIGHTING_OVERRIDE.DAY
          ? LIGHTING_OVERRIDE.NIGHT
          : LIGHTING_OVERRIDE.AUTO
    )
  }, [])

  const handleSaveKeepsake = useCallback(() => {
    saveKeepsakePng({
      message: keepsakeText,
      moodLabel: activeMood.name,
      dateLabel: '30 tháng 12, 2026',
      starCount,
      seal: keepsakeSeal,
      palette: keepsakePalette
    })
    audioRef.current?.playStarChime(2)
    showToast(TOAST_KIND.KEEPSAKE_SAVED)
  }, [activeMood.name, keepsakePalette, keepsakeSeal, keepsakeText, showToast, starCount])

  // Latest stage props ref so WebGL loop reads zero-stale state cleanly
  const stageStateRef = useRef<ConservatoryStageState>({
    activeChapter,
    scrollProgress,
    moodIndex,
    moodLabel: activeMood.name,
    lightingOverride,
    draftText,
    starCount,
    memoryIndex,
    gardenSpecies,
    gardenTier,
    prayerStep,
    keepsakeText,
    keepsakeSeal,
    keepsakePalette,
    keepsakeSide,
    freeOrbit,
    paused,
    dialogOpen,
    dropStarTick,
    dropNoteTick,
    mistTick,
    lanternTick,
    onBasketTap: handleDropStarFromBasket,
    onLambTap: handleLambTap,
    onMemorySelect: handleMemorySelect,
    onOpenScreen: setLightboxScreen,
    onFocusDraft: handleFocusDraft,
    onToggleCardSide: handleToggleCardSide,
    onBasketAnchor: setBasketAnchor
  })

  useEffect(() => {
    stageStateRef.current = {
      activeChapter,
      scrollProgress,
      moodIndex,
      moodLabel: activeMood.name,
      lightingOverride,
      draftText,
      starCount,
      memoryIndex,
      gardenSpecies,
      gardenTier,
      prayerStep,
      keepsakeText,
      keepsakeSeal,
      keepsakePalette,
      keepsakeSide,
      freeOrbit,
      paused,
      dialogOpen,
      dropStarTick,
      dropNoteTick,
      mistTick,
      lanternTick,
      onBasketTap: handleDropStarFromBasket,
      onLambTap: handleLambTap,
      onMemorySelect: handleMemorySelect,
      onOpenScreen: setLightboxScreen,
      onFocusDraft: handleFocusDraft,
      onToggleCardSide: handleToggleCardSide,
      onBasketAnchor: setBasketAnchor
    }
  }, [
    activeChapter,
    scrollProgress,
    moodIndex,
    activeMood.name,
    lightingOverride,
    draftText,
    starCount,
    memoryIndex,
    gardenSpecies,
    gardenTier,
    prayerStep,
    keepsakeText,
    keepsakeSeal,
    keepsakePalette,
    keepsakeSide,
    freeOrbit,
    paused,
    dialogOpen,
    dropStarTick,
    dropNoteTick,
    mistTick,
    lanternTick,
    handleDropStarFromBasket,
    handleLambTap,
    handleMemorySelect,
    handleFocusDraft,
    handleToggleCardSide
  ])

  // Mount WebGL2 conservatory stage once
  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    if (!root || !canvas) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotionChange = (e: MediaQueryListEvent) => setPaused(e.matches)
    reducedMotion.addEventListener('change', onMotionChange)

    let disposed = false
    let cleanup: (() => void) | undefined

    import('@landingpage/app/DHelium3/scene')
      .then(({ launchConservatoryStage }) => {
        if (disposed) return
        cleanup = launchConservatoryStage(root, canvas, () => stageStateRef.current)
        if (!cleanup) root.dataset.stage = STAGE_STATUS.STATIC
      })
      .catch(() => {
        if (!disposed) root.dataset.stage = STAGE_STATUS.STATIC
      })

    const onVisibility = () => {
      if (document.hidden && audioRef.current?.isActive()) {
        void audioRef.current.toggleAmbience().then(() => setAudioOn(false))
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBasketModalOpen(false)
        setLightboxScreen(null)
        setFreeOrbit(false)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('keydown', onKeyDown)

    return () => {
      disposed = true
      cleanup?.()
      audioRef.current?.dispose()
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
      reducedMotion.removeEventListener('change', onMotionChange)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  // Smooth continuous scroll progress mapper over the 6 chapter bands
  useEffect(() => {
    const onScroll = () => {
      const storyEl = document.getElementById('h3-chapters')
      if (!storyEl) return
      const rect = storyEl.getBoundingClientRect()
      const maxScroll = Math.max(1, storyEl.offsetHeight - window.innerHeight)
      const scrolled = Math.min(maxScroll, Math.max(0, -rect.top))
      const progress = scrolled / maxScroll
      setScrollProgress(progress)
      const idx = Math.min(TOTAL_CHAPTERS - 1, Math.max(0, Math.round(progress * (TOTAL_CHAPTERS - 1))))
      setActiveChapter(idx)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <div ref={rootRef} className={`gm-h3 ${isDarkUi ? 'is-dark' : ''}`} data-stage={STAGE_STATUS.IDLE}>
      {/* Full-bleed sticky interactive 3D WebGL conservatory canvas */}
      <div className='h3-stage-layer'>
        <Image className='h3-fallback-img' unoptimized src={basketFallback} alt='' priority />
        <canvas ref={canvasRef} className='h3-canvas' aria-label='Không gian 3D nhà kính cảm tạ Grati Memo' />

        {/* Live projected floating pill right above the 3D woven basket */}
        {basketAnchor.visible && (
          <button
            type='button'
            className={`h3-basket-beacon ${basketAnchor.hovered ? 'is-hovered' : ''}`}
            style={{ left: `${basketAnchor.x}px`, top: `${basketAnchor.y}px` }}
            onClick={() => (activeChapter === 4 ? handleReleaseLantern() : handleManualDropStar())}
          >
            {activeChapter === 4 ? <Flame /> : <Star />}
            <span>
              {activeChapter === 4
                ? `Chạm giỏ thả đèn trời · ${lanternCount}`
                : `Chạm giỏ thả sao · ${starCount}`}
            </span>
          </button>
        )}

        {/* Free-orbit exit pill */}
        {freeOrbit && (
          <div className='h3-orbit-hud'>
            <Compass />
            <span>Kéo chuột xoay 360° · Cuộn để phóng gần / xa</span>
            <button type='button' onClick={() => setFreeOrbit(false)}>
              <X />
              <span>Quay lại</span>
            </button>
          </div>
        )}
      </div>

      <TopNavigationBar
        activeChapter={activeChapter}
        homeUrl={home}
        audioOn={audioOn}
        freeOrbit={freeOrbit}
        paused={paused}
        lighting={lightingOverride}
        isDarkUi={isDarkUi}
        onJumpChapter={handleJumpChapter}
        onJumpFaq={handleJumpFaq}
        onToggleAudio={handleToggleAudio}
        onToggleOrbit={handleToggleOrbit}
        onTogglePause={() => setPaused((p) => !p)}
        onCycleLighting={handleCycleLighting}
      />

      {/* Scroll-driven 6-chapter storytelling track (pointer-events pass cleanly to 3D canvas!) */}
      <main id='h3-chapters' className={`h3-track ${freeOrbit ? 'is-orbiting' : ''}`}>
        {/* Chapter 01: Hero & Interactive Woven Gratitude Basket */}
        <section id={CHAPTER_ID.BASKET} className='h3-chapter h3-side-left'>
          <div className='h3-panel h3-hero-panel'>
            <p className='h3-eyebrow'>
              <span className='h3-code'>01</span>
              <span>{CHAPTER_STOPS[0].eyebrow}</span>
            </p>
            <h1>
              Cất giữ từng điều <em>nhỏ bé</em> trong chiếc giỏ nắng
            </h1>
            <p className='h3-lead'>
              Chạm trực tiếp vào chiếc giỏ mây 3D để thả thêm ngôi sao sáng, lắng nghe chuông gió và mở lại những lời
              cảm tạ ấm áp mỗi ngày.
            </p>

            <div className='h3-actions'>
              <button type='button' className='h3-btn-primary' onClick={handleManualDropStar}>
                <Star />
                <span>Thả sao vào giỏ</span>
              </button>
              <button type='button' className='h3-btn-secondary' onClick={() => setBasketModalOpen(true)}>
                <MailOpen />
                <span>Mở giỏ ({starCount})</span>
              </button>
            </div>

            <div className='h3-hero-stats'>
              {HERO_HIGHLIGHTS.map((item) => (
                <div key={item.label} className='h3-stat'>
                  <strong>{item.value}</strong>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>

            <button
              type='button'
              className='h3-scroll-hint'
              onClick={() => handleJumpChapter(CHAPTER_ID.GRATITUDE)}
            >
              <span>Cuộn khám phá nhà kính</span>
              <ArrowDown />
            </button>
          </div>
        </section>

        {/* Chapter 02: Sunlit Oak Writing Desk + Live Mood Weather */}
        <section id={CHAPTER_ID.GRATITUDE} className='h3-chapter h3-side-right'>
          <div className='h3-panel'>
            <p className='h3-eyebrow'>
              <span className='h3-code'>02</span>
              <span>{CHAPTER_STOPS[1].eyebrow}</span>
            </p>
            <h2>
              Đổi cảm xúc, cả nhà kính <em>đổi ánh nắng</em>
            </h2>
            <p className='h3-desc'>{activeAtmosphere.ambientHint}.</p>

            <MoodWeatherSelector activeIndex={moodIndex} onSelect={setMoodIndex} />

            <div className='h3-chip-row'>
              {QUICK_GRATITUDE_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type='button'
                  className='h3-mini-chip'
                  onClick={() => setDraftText(chip.text)}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <label className='h3-field'>
              <span>Ghi nhanh một điều cảm tạ</span>
              <textarea
                ref={draftInputRef}
                rows={2}
                maxLength={MAX_DRAFT_LENGTH}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder={activeMood.prompt}
              />
            </label>

            <div className='h3-actions'>
              <button type='button' className='h3-btn-primary' onClick={handleDropNote}>
                <Send />
                <span>Gửi sao vào giỏ</span>
              </button>
              <button type='button' className='h3-btn-secondary' onClick={() => setBasketModalOpen(true)}>
                <span>Xem {basketNotes.length} lời nhắn</span>
              </button>
            </div>
          </div>
        </section>

        {/* Chapter 03: Hanging Memory Letters Carousel + Real App Phone */}
        <section id={CHAPTER_ID.MEMORIES} className='h3-chapter h3-side-left'>
          <div className='h3-panel'>
            <p className='h3-eyebrow'>
              <span className='h3-code'>03</span>
              <span>{CHAPTER_STOPS[2].eyebrow}</span>
            </p>
            <h2>
              Xoay vòng thư 3D, mở lại <em>ký ức dịu</em>
            </h2>
            <p className='h3-desc'>
              Chạm trực tiếp vào phong thư treo trong nhà kính hoặc chọn bên dưới để đọc lại những ngày đã đi qua.
            </p>

            <article className='h3-memory-card'>
              <div className='h3-basket-note-meta'>
                <span className='h3-basket-dot' style={{ backgroundColor: activeMemory.accentHex }} />
                <span>{activeMemory.dateLabel}</span>
                <span className='h3-basket-sep'>·</span>
                <span>{activeMemory.moodLabel}</span>
              </div>
              <blockquote>“{activeMemory.quote}”</blockquote>
            </article>

            <div className='h3-actions'>
              <button
                type='button'
                className='h3-btn-primary'
                onClick={() => handleMemorySelect(memoryIndex + 1)}
              >
                <Shuffle />
                <span>Rút thư khác</span>
              </button>
              <button
                type='button'
                className='h3-btn-secondary'
                onClick={() => setLightboxScreen(activeMemory.screen)}
              >
                <Smartphone />
                <span>Xem màn hình app</span>
              </button>
            </div>
          </div>
        </section>

        {/* Chapter 04: 3-Tier Celadon & Travertine Botanical Cascade */}
        <section id={CHAPTER_ID.GARDEN} className='h3-chapter h3-side-left'>
          <div className='h3-panel'>
            <p className='h3-eyebrow'>
              <span className='h3-code'>04</span>
              <span>{CHAPTER_STOPS[3].eyebrow}</span>
            </p>
            <h2>
              Chăm khu vườn <em>gốm sứ ba tầng</em>
            </h2>
            <p className='h3-desc'>
              Chọn loài hoa bạn thích, chuyển thềm nước chảy và tưới sương ánh sáng để từng nụ hoa bung nở ngay trên màn
              hình.
            </p>

            <div className='h3-control-row'>
              <span className='h3-control-label'>Loài hoa</span>
              <div className='h3-chip-group'>
                {GARDEN_SPECIES_LIST.map((sp) => (
                  <button
                    key={sp.id}
                    type='button'
                    className={`h3-chip ${gardenSpecies === sp.id ? 'is-selected' : ''}`}
                    aria-pressed={gardenSpecies === sp.id}
                    onClick={() => setGardenSpecies(sp.id)}
                  >
                    <i className={`h3-dot ${sp.dotClass}`} aria-hidden='true' />
                    <span>{sp.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className='h3-tier-grid'>
              {TERRACE_LEVELS.map((tier) => (
                <button
                  key={tier.index}
                  type='button'
                  className={`h3-tier-btn ${gardenTier === tier.index ? 'is-selected' : ''}`}
                  aria-pressed={gardenTier === tier.index}
                  onClick={() => setGardenTier(tier.index)}
                >
                  <strong>{tier.label}</strong>
                  <span>{tier.detail}</span>
                </button>
              ))}
            </div>

            <div className='h3-actions'>
              <button type='button' className='h3-btn-primary' onClick={handleMistGarden}>
                <Droplets />
                <span>Tưới sương ánh sáng</span>
              </button>
              <button type='button' className='h3-btn-secondary' onClick={() => setGardenSpecies(
                gardenSpecies === GARDEN_SPECIES.SUNFLOWER
                  ? GARDEN_SPECIES.DAISY
                  : gardenSpecies === GARDEN_SPECIES.DAISY
                    ? GARDEN_SPECIES.TULIP
                    : GARDEN_SPECIES.SUNFLOWER
              )}>
                <Flower2 />
                <span>Đổi hoa</span>
              </button>
            </div>
          </div>
        </section>

        {/* Chapter 05: Starlit Conservatory Prayer Pond & Sky Lanterns */}
        <section id={CHAPTER_ID.PRAYER} className='h3-chapter h3-side-left'>
          <div className='h3-panel'>
            <p className='h3-eyebrow'>
              <span className='h3-code'>05</span>
              <span>{CHAPTER_STOPS[4].eyebrow}</span>
            </p>
            <h2>
              Thắp đèn đồng, gửi gắm <em>lời cầu nguyện</em>
            </h2>
            <p className='h3-desc'>
              Đi qua bốn bước bên hồ đêm sao. Mỗi bước thắp sáng một ngọn đèn hoa sen quanh thềm đá.
            </p>

            <div className='h3-step-list'>
              {PRAYER_STEPS.map((step, idx) => (
                <button
                  key={step.id}
                  type='button'
                  className={`h3-step-item ${prayerStep === idx ? 'is-selected' : ''}`}
                  aria-pressed={prayerStep === idx}
                  onClick={() => setPrayerStep(idx)}
                >
                  <span className='h3-step-num'>{step.code}</span>
                  <div>
                    <strong>{step.title}</strong>
                    <p>{step.detail}</p>
                  </div>
                </button>
              ))}
            </div>

            <div className='h3-actions'>
              <button type='button' className='h3-btn-primary' onClick={handleReleaseLantern}>
                <Flame />
                <span>Thả đèn trời ({lanternCount})</span>
              </button>
              <button
                type='button'
                className='h3-btn-secondary'
                onClick={() => setLightboxScreen(PRAYER_STEPS[prayerStep].screen)}
              >
                <Smartphone />
                <span>Xem màn hình</span>
              </button>
            </div>
          </div>
        </section>

        {/* Chapter 06: Interactive Double-Sided Keepsake Card */}
        <section id={CHAPTER_ID.KEEPSAKE} className='h3-chapter h3-side-right'>
          <div className='h3-panel'>
            <p className='h3-eyebrow'>
              <span className='h3-code'>06</span>
              <span>{CHAPTER_STOPS[5].eyebrow}</span>
            </p>
            <h2>
              Lật xem &amp; tải về <em>tấm thẻ kỷ niệm</em>
            </h2>
            <p className='h3-desc'>
              Chạm vào tấm thẻ 3D bên trái để lật cả hai mặt, chọn con dấu sáp và xuất ảnh PNG sắc nét.
            </p>

            <KeepsakeCustomizePanel
              text={keepsakeText}
              seal={keepsakeSeal}
              palette={keepsakePalette}
              side={keepsakeSide}
              onChangeText={setKeepsakeText}
              onChangeSeal={setKeepsakeSeal}
              onChangePalette={setKeepsakePalette}
              onToggleSide={(s) => {
                setKeepsakeSide(s)
                audioRef.current?.playPaperTurn()
              }}
              onSavePng={handleSaveKeepsake}
            />

            <div className='h3-secondary-links'>
              <button type='button' className='h3-link-btn' onClick={handleToggleCardSide}>
                <RotateCw />
                <span>Lật nhanh tấm thẻ</span>
              </button>
              <a className='h3-link-btn' href={home}>
                <span>Bắt đầu viết trong app</span>
                <ArrowUpRight />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Solid editorial footer & FAQ smoothly rising at end of showcase */}
      <div className='h3-closing-sheet'>
        <FaqAccordion />
        <footer className='h3-footer'>
          <div className='h3-footer-brand'>
            <Image unoptimized src={starImg} width={28} height={28} alt='' />
            <div>
              <strong>{BRAND_NAME}</strong>
              <p>Nhật kí cảm tạ và giỏ cầu nguyện dịu dàng dành cho mỗi ngày.</p>
            </div>
          </div>
          <div className='h3-footer-links'>
            {ALTERNATE_LINKS.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
            <a className='h3-footer-cta' href={home}>
              Mở {BRAND_NAME}
              <ArrowUpRight />
            </a>
          </div>
        </footer>
      </div>

      <BasketNotesModal
        open={basketModalOpen}
        notes={basketNotes}
        starCount={starCount}
        onClose={() => setBasketModalOpen(false)}
        onDropMore={handleManualDropStar}
        onGoWrite={handleFocusDraft}
      />

      <AppScreenLightbox screen={lightboxScreen} onChange={setLightboxScreen} />

      <FloatingToast message={toastMsg} />
    </div>
  )
}

export default ConservatoryStory
