'use client'

import Image from 'next/image'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUpRight,
  ChevronRight,
  Compass,
  Droplets,
  Flame,
  Flower2,
  MailOpen,
  RotateCw,
  Send,
  Smartphone,
  Star
} from 'lucide-react'
import basketFallback from '@landingpage/assets/basket.webp'
import { moods, type Screen } from '@landingpage/app/content'
import '@landingpage/app/fonts.css'
import { createSanctuaryAudio, type SanctuaryAudio } from '@landingpage/app/DHelium4/audio'
import {
  AppScreenLightbox,
  BasketDrawerModal,
  BasketSpatialBeacon,
  BasketWhisperCard,
  ChapterProgressRail,
  FaqAccordion,
  FloatingToast,
  FooterBar,
  KeepsakeDesignerPanel,
  MoodSelectorStrip,
  SpatialDock,
  TopGlassBar
} from '@landingpage/app/DHelium4/components'
import {
  ATMOSPHERE_MODE,
  ATMOSPHERE_VISUALS,
  BRAND_NAME,
  CARD_SIDE,
  CHAPTER_ID,
  CHAPTER_STOPS,
  GARDEN_SPECIES,
  GARDEN_SPECIES_OPTIONS,
  HERO_PILLARS,
  INITIAL_BASKET_NOTES,
  INITIAL_STAR_COUNT,
  MAX_BASKET_STARS,
  MAX_DRAFT_LENGTH,
  MEMORY_SLIPS,
  PAPER_PALETTE,
  PRAYER_STEPS,
  PREVIEW_TOUR,
  QUICK_GRATITUDE_CHIPS,
  SEAL_THEME,
  STAGE_STATUS,
  TERRACE_LEVELS,
  TOAST_KIND,
  TOAST_MESSAGES,
  TOTAL_CHAPTERS,
  screenTitle,
  type AtmosphereMode,
  type BasketNoteItem,
  type CardSide,
  type ChapterId,
  type GardenSpecies,
  type PaperPalette,
  type SealTheme,
  type ToastKind
} from '@landingpage/app/DHelium4/constants'
import type { BasketScreenAnchor, SanctuaryStageState } from '@landingpage/app/DHelium4/scene'
import { saveKeepsakePng } from '@landingpage/app/DHelium4/textures'
import '@landingpage/app/DHelium4/helium4.css'

interface Helium4SanctuaryProps {
  readonly home: string
}

const Helium4Sanctuary = ({ home }: Helium4SanctuaryProps) => {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const storyTrackRef = useRef<HTMLDivElement>(null)
  const draftInputRef = useRef<HTMLTextAreaElement>(null)
  const audioRef = useRef<SanctuaryAudio | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const whisperTimerRef = useRef<number | null>(null)
  const whisperCursorRef = useRef<number>(0)

  const [activeChapter, setActiveChapter] = useState<number>(0)
  const [scrollProgress, setScrollProgress] = useState<number>(0)
  const [atmosphereMode, setAtmosphereMode] = useState<AtmosphereMode>(ATMOSPHERE_MODE.AUTO)
  const [moodIndex, setMoodIndex] = useState<number>(1)
  const [draftText, setDraftText] = useState<string>('')
  const [basketNotes, setBasketNotes] = useState<readonly BasketNoteItem[]>(INITIAL_BASKET_NOTES)
  const [starCount, setStarCount] = useState<number>(INITIAL_STAR_COUNT)
  const [basketModalOpen, setBasketModalOpen] = useState<boolean>(false)
  const [whisperState, setWhisperState] = useState<{ note: BasketNoteItem; chapter: number } | null>(null)
  const [memoryIndex, setMemoryIndex] = useState<number>(0)
  const [gardenSpecies, setGardenSpecies] = useState<GardenSpecies>(GARDEN_SPECIES.SUNFLOWER)
  const [gardenTier, setGardenTier] = useState<number>(0)
  const [prayerStep, setPrayerStep] = useState<number>(0)
  const [lanternCount, setLanternCount] = useState<number>(3)
  const [keepsakeText, setKeepsakeText] = useState<string>(
    'Cả nhà ngồi ăn cơm cùng nhau, bình an và chẳng ai phải vội đi đâu.'
  )
  const [keepsakeSeal, setKeepsakeSeal] = useState<SealTheme>(SEAL_THEME.DAISY)
  const [keepsakePalette, setKeepsakePalette] = useState<PaperPalette>(PAPER_PALETTE.ALABASTER)
  const [keepsakeSide, setKeepsakeSide] = useState<CardSide>(CARD_SIDE.FRONT)
  const [savingKeepsake, setSavingKeepsake] = useState<boolean>(false)
  const [lightboxScreen, setLightboxScreen] = useState<Screen | null>(null)
  const [freeOrbit, setFreeOrbit] = useState<boolean>(false)
  const [paused, setPaused] = useState<boolean>(false)
  const [audioOn, setAudioOn] = useState<boolean>(false)
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const [dropStarTick, setDropStarTick] = useState<number>(0)
  const [sendNoteTick, setSendNoteTick] = useState<number>(0)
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
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3200)
  }, [])

  const revealBasketWhisper = useCallback((list: readonly BasketNoteItem[], chapter: number) => {
    if (!list.length) return
    const next = list[whisperCursorRef.current % list.length]
    whisperCursorRef.current += 1
    setWhisperState({ note: next, chapter })
    if (whisperTimerRef.current !== null) window.clearTimeout(whisperTimerRef.current)
    whisperTimerRef.current = window.setTimeout(() => setWhisperState(null), 5800)
  }, [])

  // Derived active atmosphere tone for glass HUD harmony (light / dusk / dark)
  const resolvedUiTone = useMemo(() => {
    const key =
      atmosphereMode === ATMOSPHERE_MODE.AUTO
        ? CHAPTER_STOPS[activeChapter]?.defaultAtmosphere ?? ATMOSPHERE_MODE.JADE_MORNING
        : atmosphereMode
    return ATMOSPHERE_VISUALS[key].uiTone
  }, [activeChapter, atmosphereMode])

  const handleDropStar = useCallback(() => {
    setStarCount((c) => Math.min(MAX_BASKET_STARS, c + 1))
    setDropStarTick((t) => t + 1)
    audioRef.current?.playBasketChime(resolvedUiTone === 'dark')
    revealBasketWhisper(basketNotes, activeChapter)
    showToast(TOAST_KIND.STAR_DROPPED)
  }, [activeChapter, basketNotes, resolvedUiTone, revealBasketWhisper, showToast])

  const handleBasketCanvasTap = useCallback(
    (isNight: boolean) => {
      setStarCount((c) => Math.min(MAX_BASKET_STARS, c + 1))
      audioRef.current?.playBasketChime(isNight)
      revealBasketWhisper(basketNotes, activeChapter)
      showToast(TOAST_KIND.STAR_DROPPED)
    },
    [activeChapter, basketNotes, revealBasketWhisper, showToast]
  )

  const handleLambTap = useCallback(() => {
    audioRef.current?.playLambPop()
    showToast(TOAST_KIND.LAMB_GREETED)
  }, [showToast])

  const handleSendDraftToBasket = useCallback(() => {
    const mood = moods[moodIndex] ?? moods[0]
    const clean = draftText.trim() || mood.note
    const newEntry: BasketNoteItem = {
      id: `user-${Date.now()}`,
      text: clean,
      mood: mood.name,
      dateLabel: 'Vừa thả vào giỏ'
    }
    setBasketNotes((prev) => [newEntry, ...prev])
    setStarCount((c) => Math.min(MAX_BASKET_STARS, c + 1))
    setKeepsakeText(clean)
    setDraftText('')
    setSendNoteTick((t) => t + 1)
    audioRef.current?.playNoteLaunch()
    setWhisperState({ note: newEntry, chapter: activeChapter })
    showToast(TOAST_KIND.NOTE_SENT)
  }, [activeChapter, draftText, moodIndex, showToast])

  const handleAddNoteFromModal = useCallback(
    (text: string, moodName: string) => {
      const newEntry: BasketNoteItem = {
        id: `modal-${Date.now()}`,
        text,
        mood: moodName,
        dateLabel: 'Vừa lưu'
      }
      setBasketNotes((prev) => [newEntry, ...prev])
      setStarCount((c) => Math.min(MAX_BASKET_STARS, c + 1))
      setKeepsakeText(text)
      setDropStarTick((t) => t + 1)
      audioRef.current?.playNoteLaunch()
      showToast(TOAST_KIND.STAR_DROPPED)
    },
    [showToast]
  )

  const handleMemorySelect = useCallback(
    (idx: number) => {
      setMemoryIndex(idx)
      audioRef.current?.playMemoryTurn()
      showToast(TOAST_KIND.MEMORY_FOCUSED)
    },
    [showToast]
  )

  const handleMistWaterfall = useCallback(() => {
    setMistTick((t) => t + 1)
    audioRef.current?.playWaterSplash()
    showToast(TOAST_KIND.WATERFALL_MISTED)
  }, [showToast])

  const handleWaterfallCanvasTap = useCallback(() => {
    audioRef.current?.playWaterSplash()
    showToast(TOAST_KIND.WATERFALL_MISTED)
  }, [showToast])

  const handleLaunchLantern = useCallback(() => {
    setLanternCount((c) => c + 1)
    setLanternTick((t) => t + 1)
    audioRef.current?.playLanternBell()
    showToast(TOAST_KIND.LANTERN_LAUNCHED)
  }, [showToast])

  const handleLanternPierTap = useCallback(() => {
    setLanternCount((c) => c + 1)
    audioRef.current?.playLanternBell()
    showToast(TOAST_KIND.LANTERN_LAUNCHED)
  }, [showToast])

  const handleToggleCardSide = useCallback(() => {
    setKeepsakeSide((s) => (s === CARD_SIDE.FRONT ? CARD_SIDE.BACK : CARD_SIDE.FRONT))
    audioRef.current?.playMemoryTurn()
  }, [])

  const handleDownloadKeepsake = useCallback(async () => {
    setSavingKeepsake(true)
    try {
      const mood = moods[moodIndex] ?? moods[0]
      await saveKeepsakePng(keepsakeText, mood.name, keepsakeSeal, keepsakePalette)
      showToast(TOAST_KIND.KEEPSAKE_SAVED)
    } finally {
      setSavingKeepsake(false)
    }
  }, [keepsakePalette, keepsakeSeal, keepsakeText, moodIndex, showToast])

  const handleToggleAudio = useCallback(async () => {
    if (!audioRef.current) audioRef.current = createSanctuaryAudio()
    const next = await audioRef.current.toggle()
    setAudioOn(next)
  }, [])

  const handleToggleOrbit = useCallback(() => {
    setFreeOrbit((prev) => {
      const next = !prev
      showToast(next ? TOAST_KIND.FREE_ORBIT_ON : TOAST_KIND.FREE_ORBIT_OFF)
      return next
    })
  }, [showToast])

  const handleSelectChapter = useCallback((id: ChapterId) => {
    setFreeOrbit(false)
    setWhisperState(null)
    const target = document.getElementById(id)
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [])

  const handleFocusDraft = useCallback(() => {
    handleSelectChapter(CHAPTER_ID.WRITING)
    window.setTimeout(() => draftInputRef.current?.focus({ preventScroll: true }), 420)
  }, [handleSelectChapter])

  const handleStepLightbox = useCallback((delta: number) => {
    setLightboxScreen((curr) => {
      if (!curr) return null
      const idx = PREVIEW_TOUR.indexOf(curr)
      return PREVIEW_TOUR[(idx + delta + PREVIEW_TOUR.length) % PREVIEW_TOUR.length]
    })
  }, [])

  // Clean up audio and timers on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
      if (whisperTimerRef.current !== null) window.clearTimeout(whisperTimerRef.current)
      audioRef.current?.dispose()
    }
  }, [])

  // Keyboard Escape handler for modals & free orbit
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxScreen) setLightboxScreen(null)
        else if (basketModalOpen) setBasketModalOpen(false)
        else if (freeOrbit) setFreeOrbit(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [basketModalOpen, freeOrbit, lightboxScreen])

  // Track smooth continuous scroll progress across the 6 chapters
  useEffect(() => {
    let raf = 0
    const computeScroll = () => {
      raf = 0
      const track = storyTrackRef.current
      if (!track) return
      const rect = track.getBoundingClientRect()
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight)
      const scrolled = Math.min(scrollable, Math.max(0, -rect.top))
      const progress = scrolled / scrollable
      setScrollProgress(progress)
      const idx = Math.min(TOTAL_CHAPTERS - 1, Math.max(0, Math.round(progress * (TOTAL_CHAPTERS - 1))))
      setActiveChapter(idx)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(computeScroll)
    }
    computeScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  // Keep latest React state ref for the Three.js render loop without tearing down WebGL
  const stageState: SanctuaryStageState = useMemo(
    () => ({
      activeChapter,
      scrollProgress,
      atmosphereMode,
      moodIndex,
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
      dialogOpen: basketModalOpen || lightboxScreen !== null,
      dropStarTick,
      sendNoteTick,
      mistTick,
      lanternTick,
      onBasketTap: handleBasketCanvasTap,
      onLambTap: handleLambTap,
      onFocusDraft: handleFocusDraft,
      onMemorySelect: handleMemorySelect,
      onOpenScreen: setLightboxScreen,
      onWaterfallTap: handleWaterfallCanvasTap,
      onLanternPierTap: handleLanternPierTap,
      onToggleCardSide: handleToggleCardSide,
      onBasketAnchor: setBasketAnchor
    }),
    [
      activeChapter,
      atmosphereMode,
      basketModalOpen,
      draftText,
      dropStarTick,
      freeOrbit,
      gardenSpecies,
      gardenTier,
      handleBasketCanvasTap,
      handleFocusDraft,
      handleLambTap,
      handleLanternPierTap,
      handleMemorySelect,
      handleToggleCardSide,
      handleWaterfallCanvasTap,
      keepsakePalette,
      keepsakeSeal,
      keepsakeSide,
      keepsakeText,
      lanternTick,
      lightboxScreen,
      memoryIndex,
      mistTick,
      moodIndex,
      paused,
      prayerStep,
      scrollProgress,
      sendNoteTick,
      starCount
    ]
  )

  const latestStateRef = useRef<SanctuaryStageState>(stageState)
  useEffect(() => {
    latestStateRef.current = stageState
  }, [stageState])

  // Mount Three.js WebGL2 engine once
  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    if (!root || !canvas) return
    let disposed = false
    let cleanup: (() => void) | undefined

    import('@landingpage/app/DHelium4/scene')
      .then(({ launchDHelium4Stage }) => {
        if (disposed) return
        cleanup = launchDHelium4Stage(root, canvas, () => latestStateRef.current)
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

  const currentMood = moods[moodIndex] ?? moods[0]
  const currentMemory = MEMORY_SLIPS[memoryIndex] ?? MEMORY_SLIPS[0]
  const currentPrayer = PRAYER_STEPS[prayerStep] ?? PRAYER_STEPS[0]

  return (
    <div
      ref={rootRef}
      className={`gm-h4 tone-${resolvedUiTone}`}
      data-stage={STAGE_STATUS.IDLE}
      data-orbit={freeOrbit}
    >
      {/* Full-viewport persistent 3D WebGL stage */}
      <div className='h4-stage-layer'>
        <Image className='h4-fallback-img' unoptimized src={basketFallback} alt='' priority />
        <canvas ref={canvasRef} className='h4-canvas' aria-label='Không gian 3D Đảo Thác Ngọc Grati Memo' />

        <BasketSpatialBeacon
          anchor={basketAnchor}
          starCount={starCount}
          onTapBasket={handleDropStar}
          onOpenBasket={() => setBasketModalOpen(true)}
        />
      </div>

      {/* Floating Glass Top Navigation */}
      <TopGlassBar
        activeChapter={activeChapter}
        home={home}
        audioOn={audioOn}
        paused={paused}
        freeOrbit={freeOrbit}
        onSelectChapter={handleSelectChapter}
        onToggleAudio={handleToggleAudio}
        onTogglePause={() => setPaused((p) => !p)}
        onToggleOrbit={handleToggleOrbit}
      />

      {/* Right-Edge Vertical Progress Rail */}
      {!freeOrbit && (
        <ChapterProgressRail
          activeChapter={activeChapter}
          scrollProgress={scrollProgress}
          onSelectChapter={handleSelectChapter}
        />
      )}

      {/* Floating Basket Note Whisper Preview anchored on opposite side of active chapter card */}
      <BasketWhisperCard
        note={whisperState && whisperState.chapter === activeChapter ? whisperState.note : null}
        side={CHAPTER_STOPS[activeChapter]?.side === 'right' ? 'left' : 'right'}
        onOpenBasket={() => setBasketModalOpen(true)}
        onDismiss={() => setWhisperState(null)}
      />

      {/* Sleek Bottom Spatial Mode & Basket Action Dock */}
      <SpatialDock
        atmosphereMode={atmosphereMode}
        starCount={starCount}
        freeOrbit={freeOrbit}
        onSelectAtmosphere={setAtmosphereMode}
        onDropStar={handleDropStar}
        onOpenBasket={() => setBasketModalOpen(true)}
      />

      <FloatingToast message={toastMsg} />

      {/* 6 Editorial Scroll Chapters overlaid gently over open 3D sightlines */}
      <main className='h4-story' data-hidden={freeOrbit}>
        <div ref={storyTrackRef} className='h4-chapters'>
          {/* Chapter 01 — Quảng Trường Giỏ Cảm Tạ */}
          <section id={CHAPTER_ID.BASKET} className='h4-chapter side-left'>
            <article className='h4-card'>
              <span className='h4-eyebrow'>01 · Quảng trường hồ ngọc</span>
              <h1>
                Chạm vào chiếc giỏ cảm tạ, <em>thả một ngôi sao dịu dàng</em> giữa mặt hồ ngọc.
              </h1>
              <p className='h4-lead'>
                Mỗi điều nhỏ bé bạn biết ơn hôm nay đều hóa thành một ngôi sao sáng nằm gọn trong chiếc giỏ mây của{' '}
                {BRAND_NAME} — nơi lòng mình được chậm lại và giữ gìn trọn vẹn.
              </p>

              <div className='h4-pillars'>
                {HERO_PILLARS.map((item) => (
                  <div key={item.title} className='h4-pillar'>
                    <strong>{item.title}</strong>
                    <span>{item.detail}</span>
                  </div>
                ))}
              </div>

              <div className='h4-action-row'>
                <button type='button' className='h4-primary-btn' onClick={handleDropStar}>
                  <Star />
                  <span>Thả sao vào giỏ</span>
                </button>
                <button type='button' className='h4-secondary-btn' onClick={() => setBasketModalOpen(true)}>
                  <MailOpen />
                  <span>Xem bên trong giỏ</span>
                </button>
              </div>

              <button
                type='button'
                className='h4-scroll-cue'
                onClick={() => handleSelectChapter(CHAPTER_ID.WRITING)}
              >
                <ArrowDown />
                <span>Cuộn xuống để đi qua cầu gỗ tới trạm viết cảm tạ</span>
              </button>
            </article>
          </section>

          {/* Chapter 02 — Trạm Viết Cảm Tạ & Đồng Hồ Thời Tiết */}
          <section id={CHAPTER_ID.WRITING} className='h4-chapter side-right'>
            <article className='h4-card'>
              <span className='h4-eyebrow'>02 · Trạm gỗ hinoki</span>
              <h2>
                Ghi lại một điều hôm nay, <em>gửi thành ngôi sao bay qua cầu</em>.
              </h2>
              <p className='h4-lead'>
                Từng chữ bạn gõ sẽ hiện trực tiếp trên trang sổ 3D bên cạnh. Khi gửi đi, ngôi sao cảm tạ sẽ bay vút
                vào chiếc giỏ mây giữa hồ.
              </p>

              <MoodSelectorStrip activeIndex={moodIndex} onSelect={setMoodIndex} />

              <div className='h4-prompt-box'>
                <small>Gợi ý cho tâm trạng {currentMood.name.toLowerCase()}</small>
                <p>“{currentMood.prompt}”</p>
              </div>

              <textarea
                ref={draftInputRef}
                className='h4-textarea'
                rows={2}
                maxLength={MAX_DRAFT_LENGTH}
                value={draftText}
                placeholder={currentMood.note}
                aria-label='Viết điều bạn biết ơn hôm nay'
                onChange={(e) => setDraftText(e.target.value)}
              />

              <div className='h4-chip-wrap'>
                {QUICK_GRATITUDE_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type='button'
                    className='h4-quick-chip'
                    onClick={() => setDraftText(chip)}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <div className='h4-action-row'>
                <button type='button' className='h4-primary-btn' onClick={handleSendDraftToBasket}>
                  <Send />
                  <span>Thả lời cảm tạ vào giỏ</span>
                </button>
              </div>
            </article>
          </section>

          {/* Chapter 03 — Vòng Xoay Hộp Nhạc Ký Ức */}
          <section id={CHAPTER_ID.MEMORIES} className='h4-chapter side-left'>
            <article className='h4-card'>
              <span className='h4-eyebrow'>03 · Hộp nhạc thời gian</span>
              <h2>
                Xoay vòng ký ức, <em>gặp lại những ngày lòng thấy ấm</em>.
              </h2>
              <p className='h4-lead'>
                Chạm trực tiếp vào từng tấm bưu thiếp treo trên hộp nhạc 3D hoặc chiếc điện thoại thủy tinh để xem lại
                các màn hình thật của {BRAND_NAME}.
              </p>

              <div className='h4-memory-showcase'>
                <div className='h4-memory-meta'>
                  <span className='h4-pill-accent' style={{ color: currentMemory.accent }}>
                    {currentMemory.moodLabel}
                  </span>
                  <time>{currentMemory.dateLabel}</time>
                </div>
                <h3>{currentMemory.title}</h3>
                <p>“{currentMemory.excerpt}”</p>
              </div>

              <div className='h4-memory-picker' role='group' aria-label='Chọn mẩu ký ức'>
                {MEMORY_SLIPS.map((slip, idx) => (
                  <button
                    key={slip.id}
                    type='button'
                    className='h4-memory-btn'
                    aria-pressed={idx === memoryIndex}
                    onClick={() => handleMemorySelect(idx)}
                  >
                    <span>{slip.dateLabel}</span>
                    <strong>{slip.title}</strong>
                  </button>
                ))}
              </div>

              <div className='h4-action-row'>
                <button
                  type='button'
                  className='h4-secondary-btn'
                  onClick={() => handleMemorySelect((memoryIndex + 1) % MEMORY_SLIPS.length)}
                >
                  <RotateCw />
                  <span>Xoay mẩu kế tiếp</span>
                </button>
                <button
                  type='button'
                  className='h4-primary-btn'
                  onClick={() => setLightboxScreen(currentMemory.screen)}
                >
                  <Smartphone />
                  <span>Xem {screenTitle(currentMemory.screen)}</span>
                </button>
              </div>
            </article>
          </section>

          {/* Chapter 04 — Khu Vườn Thác Nước Ba Tầng */}
          <section id={CHAPTER_ID.WATERFALL} className='h4-chapter side-right'>
            <article className='h4-card'>
              <span className='h4-eyebrow'>04 · Vườn thác ngọc ba tầng</span>
              <h2>
                Nuôi dưỡng thói quen, <em>ngắm khu vườn nở hoa theo từng ngày</em>.
              </h2>
              <p className='h4-lead'>
                Ba tầng thác gốm celadon đổ xuống mặt hồ ngọc — đổi loài hoa bạn yêu thích và chạm để tưới làn sương
                ánh sáng đánh thức đàn bướm.
              </p>

              <div className='h4-control-block'>
                <span className='h4-field-label'>Chọn loài hoa nở trên thềm thác</span>
                <div className='h4-pill-row' role='group' aria-label='Chọn loài hoa 3D'>
                  {GARDEN_SPECIES_OPTIONS.map((sp) => (
                    <button
                      key={sp.id}
                      type='button'
                      className='h4-chip-sm'
                      aria-pressed={gardenSpecies === sp.id}
                      onClick={() => setGardenSpecies(sp.id)}
                    >
                      <i className='h4-swatch' style={{ background: sp.swatch }} aria-hidden='true' />
                      <span>{sp.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className='h4-tier-list' role='group' aria-label='Chọn tầng thác'>
                {TERRACE_LEVELS.map((tier) => (
                  <button
                    key={tier.name}
                    type='button'
                    className='h4-tier-row'
                    aria-pressed={gardenTier === tier.index}
                    onClick={() => setGardenTier(tier.index)}
                  >
                    <Flower2 />
                    <div>
                      <strong>{tier.name}</strong>
                      <small>{tier.unlockLabel}</small>
                    </div>
                  </button>
                ))}
              </div>

              <div className='h4-action-row'>
                <button type='button' className='h4-primary-btn' onClick={handleMistWaterfall}>
                  <Droplets />
                  <span>Tưới sương ánh sáng</span>
                </button>
              </div>
            </article>
          </section>

          {/* Chapter 05 — Bến Đèn Trời Đêm Sao */}
          <section id={CHAPTER_ID.LANTERNS} className='h4-chapter side-left'>
            <article className='h4-card'>
              <span className='h4-eyebrow'>05 · Bến đèn trời phát quang</span>
              <h2>
                Gửi lời cầu nguyện lên trời sao, <em>nhớ lại lúc được nhậm lời</em>.
              </h2>
              <p className='h4-lead'>
                Khi màn đêm phủ xuống mặt hồ ngọc, từng ngọn đèn giấy gió mang theo lời cầu nguyện bay lên giữa Dải
                Ngân Hà và soi bóng vàng trên mặt nước.
              </p>

              <div className='h4-step-list'>
                {PRAYER_STEPS.map((step, idx) => {
                  const active = idx === prayerStep
                  return (
                    <button
                      key={step.id}
                      type='button'
                      className='h4-step-row'
                      aria-expanded={active}
                      onClick={() => {
                        setPrayerStep(idx)
                        if (idx === 3) handleLaunchLantern()
                      }}
                    >
                      <b>{step.code}</b>
                      <div>
                        <strong>{step.title}</strong>
                        {active && <p>{step.quote}</p>}
                      </div>
                      <ChevronRight />
                    </button>
                  )
                })}
              </div>

              <div className='h4-action-row'>
                <button type='button' className='h4-primary-btn' onClick={handleLaunchLantern}>
                  <Flame />
                  <span>Thả đèn trời</span>
                  <strong className='h4-count-badge'>{lanternCount}</strong>
                </button>
                <button
                  type='button'
                  className='h4-secondary-btn'
                  onClick={() => setLightboxScreen(currentPrayer.screen)}
                >
                  <Smartphone />
                  <span>Xem trong app</span>
                </button>
              </div>
            </article>
          </section>

          {/* Chapter 06 — Xưởng Thẻ Kỷ Niệm 3D */}
          <section id={CHAPTER_ID.KEEPSAKE} className='h4-chapter side-right'>
            <article className='h4-card'>
              <span className='h4-eyebrow'>06 · Xưởng thẻ bình minh</span>
              <h2>
                Tạo tấm thẻ cảm tạ của riêng bạn, <em>lưu về máy chỉ bằng một chạm</em>.
              </h2>
              <p className='h4-lead'>
                Chạm trực tiếp vào tấm thẻ 3D đang lơ lửng trước mặt để lật cả hai mặt, chọn dấu sáp và tải xuống ảnh
                PNG sắc nét.
              </p>

              <KeepsakeDesignerPanel
                text={keepsakeText}
                seal={keepsakeSeal}
                palette={keepsakePalette}
                side={keepsakeSide}
                saving={savingKeepsake}
                onTextChange={setKeepsakeText}
                onSelectSeal={setKeepsakeSeal}
                onSelectPalette={setKeepsakePalette}
                onToggleSide={handleToggleCardSide}
                onDownload={handleDownloadKeepsake}
              />
            </article>
          </section>
        </div>

        {/* Calm Editorial Closing Band + FAQ + Footer */}
        <div className='h4-closing'>
          <div className='h4-closing-inner'>
            <div className='h4-closing-banner'>
              <div>
                <span className='h4-eyebrow'>Hoàn thiện trải nghiệm</span>
                <h2>Mang sự bình an của Đảo Thác Ngọc vào nhịp sống mỗi ngày.</h2>
                <p>
                  Bắt đầu viết ngay ở chế độ khách mà không cần đăng ký, hoặc xoay 360° để tự do dạo quanh toàn bộ hòn
                  đảo 3D.
                </p>
              </div>
              <div className='h4-closing-actions'>
                <a className='h4-primary-btn' href={home} target='_blank' rel='noreferrer'>
                  <span>Bắt đầu viết cùng {BRAND_NAME}</span>
                  <ArrowUpRight />
                </a>
                <button type='button' className='h4-secondary-btn' onClick={handleToggleOrbit}>
                  <Compass />
                  <span>Khám phá đảo 360°</span>
                </button>
              </div>
            </div>

            <FaqAccordion />
            <FooterBar home={home} />
          </div>
        </div>
      </main>

      {/* Modals */}
      <BasketDrawerModal
        open={basketModalOpen}
        notes={basketNotes}
        starCount={starCount}
        onClose={() => setBasketModalOpen(false)}
        onAddNote={handleAddNoteFromModal}
        onDropStar={handleDropStar}
      />

      <AppScreenLightbox
        screen={lightboxScreen}
        onClose={() => setLightboxScreen(null)}
        onStep={handleStepLightbox}
      />
    </div>
  )
}

export default Helium4Sanctuary
