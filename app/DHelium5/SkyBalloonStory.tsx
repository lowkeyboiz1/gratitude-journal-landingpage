'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUpRight,
  Compass,
  Flame,
  MailOpen,
  Send,
  Shuffle,
  Smartphone,
  Star
} from 'lucide-react'
import basketFallback from '@landingpage/assets/basket.webp'
import starImg from '@landingpage/assets/star.webp'
import { moods, type Screen } from '@landingpage/app/content'
import '@landingpage/app/fonts.css'
import { createSkyBalloonAudio, type SkyBalloonAudio } from '@landingpage/app/DHelium5/audio'
import {
  AltitudeRail,
  AppScreenLightbox,
  BasketNotesModal,
  FaqAccordion,
  FloatingToast,
  KeepsakeControls,
  MoodWeatherBar,
  TopBar
} from '@landingpage/app/DHelium5/components'
import {
  ALTERNATE_LINKS,
  BASKET_NOTE_ORIGIN,
  BRAND_NAME,
  CARD_SIDE,
  CHAPTER_ID,
  CHAPTER_STOPS,
  FAQ_SECTION_ID,
  HERO_HIGHLIGHTS,
  INITIAL_BASKET_NOTES,
  INITIAL_STAR_COUNT,
  MAX_DRAFT_LENGTH,
  MEMORY_SLIPS,
  MOOD_SKIES,
  NIGHT_PRAYER_SKY,
  PAPER_PALETTE,
  PRAYER_STEPS,
  QUICK_GRATITUDE_CHIPS,
  QUICK_PRAYER_CHIPS,
  SEAL_THEME,
  STAGE_STATUS,
  TOAST_KIND,
  TOAST_MESSAGES,
  WEEKLY_MOOD_STRIP,
  type BasketNoteItem,
  type CardSide,
  type ChapterId,
  type PaperPalette,
  type SealTheme,
  type StageStatus,
  type ToastKind
} from '@landingpage/app/DHelium5/constants'
import { saveKeepsakePng } from '@landingpage/app/DHelium5/textures'
import type { SkyBalloonStageState } from '@landingpage/app/DHelium5/scene'
import '@landingpage/app/DHelium5/helium5.css'

interface SkyBalloonStoryProps {
  readonly home: string
}

const SkyBalloonStory = ({ home }: SkyBalloonStoryProps) => {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const draftInputRef = useRef<HTMLTextAreaElement>(null)
  const audioRef = useRef<SkyBalloonAudio | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  const [activeChapter, setActiveChapter] = useState<number>(0)
  const [scrollProgress, setScrollProgress] = useState<number>(0)
  const [moodIndex, setMoodIndex] = useState<number>(0)
  const [draftText, setDraftText] = useState<string>('')
  const [basketNotes, setBasketNotes] = useState<readonly BasketNoteItem[]>(INITIAL_BASKET_NOTES)
  const [starCount, setStarCount] = useState<number>(INITIAL_STAR_COUNT)
  const [memoryIndex, setMemoryIndex] = useState<number>(0)
  const [seal, setSeal] = useState<SealTheme>(SEAL_THEME.DAISY)
  const [palette, setPalette] = useState<PaperPalette>(PAPER_PALETTE.IVORY)
  const [cardSide, setCardSide] = useState<CardSide>(CARD_SIDE.FRONT)
  const [stageStatus, setStageStatus] = useState<StageStatus>(STAGE_STATUS.IDLE)
  const [audioOn, setAudioOn] = useState<boolean>(false)
  const [paused, setPaused] = useState<boolean>(false)
  const [basketOpen, setBasketOpen] = useState<boolean>(false)
  const [activeScreen, setActiveScreen] = useState<Screen | null>(null)
  const [dropTick, setDropTick] = useState<number>(0)
  const [wishTick, setWishTick] = useState<number>(0)
  const [toast, setToast] = useState<{ message: string | null; kind: ToastKind }>({
    message: null,
    kind: TOAST_KIND.INFO
  })

  const activeMood = moods[moodIndex] ?? moods[0]
  const activeMoodSky = MOOD_SKIES[moodIndex] ?? MOOD_SKIES[0]
  const activeMemory = MEMORY_SLIPS[memoryIndex] ?? MEMORY_SLIPS[0]
  const activeStop = CHAPTER_STOPS[activeChapter] ?? CHAPTER_STOPS[0]
  const activeSkyTheme = activeChapter === 3 ? NIGHT_PRAYER_SKY.skyTheme : activeMoodSky.skyTheme
  const effectiveNote = draftText.trim() || activeMood.note

  const showToast = useCallback((message: string, kind: ToastKind) => {
    setToast({ message, kind })
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => {
      setToast({ message: null, kind: TOAST_KIND.INFO })
    }, 2600)
  }, [])

  const scrollToChapter = useCallback((id: ChapterId) => {
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  const handleBasketTap = useCallback(
    (isPrayerNight: boolean) => {
      if (isPrayerNight) {
        setWishTick((t) => t + 1)
        audioRef.current?.playWishLantern()
        showToast(TOAST_MESSAGES.WISH_RELEASED, TOAST_KIND.WISH)
      } else {
        setStarCount((c) => c + 1)
        setDropTick((t) => t + 1)
        audioRef.current?.playStarChime(starCount)
        showToast(TOAST_MESSAGES.STAR_DROPPED, TOAST_KIND.STAR)
      }
    },
    [showToast, starCount]
  )

  const handleLambTap = useCallback(() => {
    audioRef.current?.playLambChime()
    showToast(TOAST_MESSAGES.LAMB_PATTED, TOAST_KIND.LAMB)
  }, [showToast])

  const handleSendNote = useCallback(() => {
    const text = draftText.trim() || activeMood.note
    const newItem: BasketNoteItem = {
      id: `user-${Date.now()}`,
      text,
      moodLabel: activeMood.name,
      dateLabel: '30/12',
      origin: BASKET_NOTE_ORIGIN.GRATITUDE
    }
    setBasketNotes((prev) => [newItem, ...prev])
    setStarCount((c) => c + 1)
    setDropTick((t) => t + 1)
    setDraftText('')
    audioRef.current?.playStarChime(starCount + 1)
    showToast(TOAST_MESSAGES.NOTE_SENT, TOAST_KIND.STAR)
  }, [activeMood.name, activeMood.note, draftText, showToast, starCount])

  const handleCycleMemory = useCallback(() => {
    setMemoryIndex((i) => (i + 1) % MEMORY_SLIPS.length)
    audioRef.current?.playPaperFlip()
    showToast(TOAST_MESSAGES.MEMORY_CYCLED, TOAST_KIND.INFO)
  }, [showToast])

  const handleToggleSide = useCallback(() => {
    setCardSide((s) => (s === CARD_SIDE.FRONT ? CARD_SIDE.BACK : CARD_SIDE.FRONT))
    audioRef.current?.playPaperFlip()
  }, [])

  const handleDownloadCard = useCallback(() => {
    saveKeepsakePng({
      quote: effectiveNote,
      moodLabel: activeMood.name,
      seal,
      palette,
      starCount,
      dateLabel: '30/12/2026'
    })
    audioRef.current?.playStarChime(4)
    showToast(TOAST_MESSAGES.CARD_SAVED, TOAST_KIND.SAVED)
  }, [activeMood.name, effectiveNote, palette, seal, showToast, starCount])

  const handleToggleAudio = useCallback(async () => {
    if (!audioRef.current) audioRef.current = createSkyBalloonAudio()
    if (audioOn) {
      audioRef.current.disable()
      setAudioOn(false)
    } else {
      const ok = await audioRef.current.enable()
      setAudioOn(ok)
    }
  }, [audioOn])

  const handleFocusDraft = useCallback(() => {
    scrollToChapter(CHAPTER_ID.GRATITUDE)
    window.setTimeout(() => draftInputRef.current?.focus(), 420)
  }, [scrollToChapter])

  const stateRef = useRef<SkyBalloonStageState>({
    activeChapter: 0,
    moodIndex: 0,
    moodLabel: moods[0].name,
    note: moods[0].note,
    draftLength: 0,
    starCount: INITIAL_STAR_COUNT,
    memoryIndex: 0,
    memoryScreen: MEMORY_SLIPS[0].screen,
    seal: SEAL_THEME.DAISY,
    palette: PAPER_PALETTE.IVORY,
    flipped: false,
    paused: false,
    dialogOpen: false,
    dropTick: 0,
    wishTick: 0,
    onBasketTap: handleBasketTap,
    onLambTap: handleLambTap,
    onFocusDraft: handleFocusDraft,
    onCycleMemory: handleCycleMemory,
    onOpenScreen: setActiveScreen,
    onToggleFlip: handleToggleSide,
    onStageStatus: setStageStatus,
    onActiveChapterScroll: (index, progress) => {
      setActiveChapter(index)
      setScrollProgress(progress)
    }
  })

  useEffect(() => {
    stateRef.current = {
      activeChapter,
      moodIndex,
      moodLabel: activeMood.name,
      note: effectiveNote,
      draftLength: draftText.length,
      starCount,
      memoryIndex,
      memoryScreen: activeMemory.screen,
      seal,
      palette,
      flipped: cardSide === CARD_SIDE.BACK,
      paused,
      dialogOpen: basketOpen || activeScreen !== null,
      dropTick,
      wishTick,
      onBasketTap: handleBasketTap,
      onLambTap: handleLambTap,
      onFocusDraft: handleFocusDraft,
      onCycleMemory: handleCycleMemory,
      onOpenScreen: setActiveScreen,
      onToggleFlip: handleToggleSide,
      onStageStatus: setStageStatus,
      onActiveChapterScroll: (index, progress) => {
        setActiveChapter(index)
        setScrollProgress(progress)
      }
    }
  }, [
    activeChapter,
    activeMemory.screen,
    activeMood.name,
    activeScreen,
    basketOpen,
    cardSide,
    draftText.length,
    dropTick,
    effectiveNote,
    handleBasketTap,
    handleCycleMemory,
    handleFocusDraft,
    handleLambTap,
    handleToggleSide,
    memoryIndex,
    moodIndex,
    palette,
    paused,
    seal,
    starCount,
    wishTick
  ])

  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    if (!root || !canvas) return

    let cleanup: (() => void) | undefined
    let cancelled = false

    import('@landingpage/app/DHelium5/scene').then(({ launchSkyBalloonStage }) => {
      if (cancelled) return
      cleanup = launchSkyBalloonStage(root, canvas, () => stateRef.current)
    })

    return () => {
      cancelled = true
      cleanup?.()
      audioRef.current?.dispose()
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  const isPrayerMode = activeChapter === 3
  const quickChips = moodIndex === 4 ? QUICK_PRAYER_CHIPS : QUICK_GRATITUDE_CHIPS
  const cueActionLabel = useMemo(
    () => (isPrayerMode ? 'Thả đèn trời' : 'Thả sao vào giỏ'),
    [isPrayerMode]
  )

  return (
    <div ref={rootRef} className='dh5-root' data-sky={activeSkyTheme} data-stage={stageStatus}>
      {/* Full-viewport persistent 3D WebGL2 Canvas */}
      <canvas ref={canvasRef} className='dh5-canvas' aria-label={`Mô hình 3D khinh khí cầu ${BRAND_NAME}`} />

      {/* Graceful fallback visual when WebGL2 is unavailable */}
      {stageStatus === STAGE_STATUS.STATIC ? (
        <div className='dh5-fallback' aria-hidden='true'>
          <Image unoptimized src={basketFallback} alt='' width={460} height={460} />
        </div>
      ) : null}

      <TopBar
        home={home}
        activeChapter={activeChapter}
        starCount={starCount}
        audioOn={audioOn}
        paused={paused}
        onNavigate={scrollToChapter}
        onToggleAudio={handleToggleAudio}
        onTogglePause={() => setPaused((p) => !p)}
        onOpenBasket={() => setBasketOpen(true)}
      />

      <AltitudeRail activeChapter={activeChapter} progress={scrollProgress} onNavigate={scrollToChapter} />

      <main className='dh5-main'>
        {/* 01 · Hero Khinh khí cầu & Chiếc giỏ cảm tạ */}
        <section id={CHAPTER_ID.BASKET} data-chapter-section className='dh5-section dh5-section--left'>
          <div className='dh5-panel dh5-panel--hero'>
            <p className='dh5-eyebrow'>
              <Compass size={14} />
              <span>Chặng 01 · {CHAPTER_STOPS[0].altitude}</span>
            </p>
            <h1>
              Nâng những điều <em>nhỏ bé</em> lên giữa biển mây ánh sáng.
            </h1>
            <p className='dh5-lead'>
              {BRAND_NAME} cất giữ từng mẩu cảm tạ và lời cầu nguyện trong một chiếc giỏ mây ấm áp treo dưới khinh khí cầu lụa.
              Chạm thẳng vào giỏ 3D để thả thêm một ngôi sao sáng.
            </p>

            <div className='dh5-hero-actions'>
              <button
                type='button'
                className='dh5-btn-primary'
                onClick={() => handleBasketTap(false)}
              >
                <Star size={16} />
                <span>Thả sao vào giỏ</span>
              </button>
              <a className='dh5-btn-secondary' href={home} target='_blank' rel='noreferrer'>
                <span>Bắt đầu viết miễn phí</span>
                <ArrowUpRight size={15} />
              </a>
            </div>

            <div className='dh5-highlight-grid'>
              {HERO_HIGHLIGHTS.map((item) => (
                <div key={item.id} className='dh5-highlight-cell'>
                  <span className='dh5-highlight-label'>{item.label}</span>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>

            <button
              type='button'
              className='dh5-scroll-hint'
              onClick={() => scrollToChapter(CHAPTER_ID.GRATITUDE)}
            >
              <span>Cuộn để bay cao hơn</span>
              <ArrowDown size={14} />
            </button>
          </div>
        </section>

        {/* 02 · Cảm tạ & Thời tiết biển mây */}
        <section id={CHAPTER_ID.GRATITUDE} data-chapter-section className='dh5-section dh5-section--right'>
          <div className='dh5-panel'>
            <p className='dh5-eyebrow'>
              <Star size={14} />
              <span>Chặng 02 · {CHAPTER_STOPS[1].altitude}</span>
            </p>
            <h2>
              Hôm nay bầu trời <em>lòng bạn</em> thế nào?
            </h2>
            <p className='dh5-body'>
              {activeMoodSky.hint}
            </p>

            <MoodWeatherBar moodIndex={moodIndex} onSelect={setMoodIndex} />

            <div className='dh5-week-strip' aria-label='Nhịp viết trong tuần'>
              {WEEKLY_MOOD_STRIP.map((d) => (
                <div
                  key={d.id}
                  className={
                    d.today
                      ? 'dh5-week-day dh5-week-day--today'
                      : d.filled
                        ? 'dh5-week-day dh5-week-day--filled'
                        : 'dh5-week-day'
                  }
                >
                  <span>{d.day}</span>
                  <strong>{d.dateNum}</strong>
                </div>
              ))}
            </div>

            <label htmlFor='dh5-note-input' className='dh5-field-label'>
              {activeMood.prompt}
            </label>
            <textarea
              id='dh5-note-input'
              ref={draftInputRef}
              className='dh5-textarea'
              rows={2}
              maxLength={MAX_DRAFT_LENGTH}
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder={activeMood.note}
            />

            <div className='dh5-chip-row'>
              {quickChips.map((chip) => (
                <button
                  key={chip.id}
                  type='button'
                  className='dh5-quick-chip'
                  onClick={() => setDraftText(chip.text)}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className='dh5-panel-foot'>
              <span className='dh5-char-count'>
                {draftText.length}/{MAX_DRAFT_LENGTH}
              </span>
              <button type='button' className='dh5-btn-primary' onClick={handleSendNote}>
                <Send size={15} />
                <span>Gấp sao thả vào giỏ</span>
              </button>
            </div>
          </div>
        </section>

        {/* 03 · Kho Bưu thiếp Gió & Ký ức */}
        <section id={CHAPTER_ID.MEMORIES} data-chapter-section className='dh5-section dh5-section--left'>
          <div className='dh5-panel'>
            <p className='dh5-eyebrow'>
              <MailOpen size={14} />
              <span>Chặng 03 · {CHAPTER_STOPS[2].altitude}</span>
            </p>
            <h2>
              Rút lại một <em>bưu thiếp gió</em> từ những ngày ấm.
            </h2>
            <p className='dh5-body'>{activeMemory.subtitle}</p>

            <div className='dh5-memory-card'>
              <div className='dh5-memory-meta'>
                <span>{activeMemory.dateLabel}</span>
                <span>{activeMemory.moodLabel}</span>
                <span>{activeMemory.stampCode}</span>
              </div>
              <p className='dh5-memory-quote'>“{activeMemory.quote}”</p>
            </div>

            <div className='dh5-memory-list'>
              {MEMORY_SLIPS.map((slip, idx) => (
                <button
                  key={slip.id}
                  type='button'
                  className={idx === memoryIndex ? 'dh5-mem-tab dh5-mem-tab--active' : 'dh5-mem-tab'}
                  onClick={() => setMemoryIndex(idx)}
                >
                  <span>{slip.title}</span>
                  <span className='dh5-mem-code'>{slip.dateLabel}</span>
                </button>
              ))}
            </div>

            <div className='dh5-action-row'>
              <button type='button' className='dh5-btn-primary' onClick={handleCycleMemory}>
                <Shuffle size={15} />
                <span>Xoay thư ký ức</span>
              </button>
              <button
                type='button'
                className='dh5-btn-secondary'
                onClick={() => setActiveScreen(activeMemory.screen)}
              >
                <Smartphone size={15} />
                <span>Xem màn ứng dụng</span>
              </button>
            </div>
          </div>
        </section>

        {/* 04 · Đêm cực quang & Đèn trời cầu nguyện */}
        <section id={CHAPTER_ID.PRAYER} data-chapter-section className='dh5-section dh5-section--right'>
          <div className='dh5-panel'>
            <p className='dh5-eyebrow'>
              <Flame size={14} />
              <span>Chặng 04 · {CHAPTER_STOPS[3].altitude}</span>
            </p>
            <h2>
              Thắp sáng từng <em>lời cầu nguyện</em> dưới cực quang đêm.
            </h2>
            <p className='dh5-body'>
              Khi màn đêm buông xuống, đèn đồng trên giỏ mây sưởi ấm cả khoang lụa. Ghi lại diễn tiến từng ngày và đánh dấu khi lời nguyện được nhậm.
            </p>

            <div className='dh5-prayer-steps'>
              {PRAYER_STEPS.map((step) => (
                <button
                  key={step.id}
                  type='button'
                  className='dh5-prayer-row'
                  onClick={() => setActiveScreen(step.screen)}
                >
                  <span className='dh5-step-code'>{step.code}</span>
                  <div className='dh5-step-copy'>
                    <strong>{step.title}</strong>
                    <p>{step.detail}</p>
                  </div>
                  <ArrowUpRight size={15} className='dh5-step-arrow' />
                </button>
              ))}
            </div>

            <div className='dh5-action-row'>
              <button
                type='button'
                className='dh5-btn-primary'
                onClick={() => handleBasketTap(true)}
              >
                <Flame size={15} />
                <span>Thả đèn trời lên mây</span>
              </button>
              <button
                type='button'
                className='dh5-btn-secondary'
                onClick={() => setActiveScreen('basket')}
              >
                <Smartphone size={15} />
                <span>Mở giỏ cầu nguyện</span>
              </button>
            </div>
          </div>
        </section>

        {/* 05 · Vé bay cảm tạ lưu giữ */}
        <section id={CHAPTER_ID.KEEPSAKE} data-chapter-section className='dh5-section dh5-section--left'>
          <div className='dh5-panel'>
            <p className='dh5-eyebrow'>
              <Image unoptimized src={starImg} alt='' width={14} height={14} />
              <span>Chặng 05 · Lưu niệm</span>
            </p>
            <h2>
              Gói chuyến bay hôm nay thành <em>tấm vé lưu giữ</em>.
            </h2>
            <p className='dh5-body'>
              Chọn dấu sáp, màu giấy và chạm vào tấm vé bay 3D bên phải để lật xem hai mặt trước khi tải về lưu niệm.
            </p>

            <KeepsakeControls
              seal={seal}
              palette={palette}
              side={cardSide}
              onSelectSeal={setSeal}
              onSelectPalette={setPalette}
              onToggleSide={handleToggleSide}
              onDownload={handleDownloadCard}
            />
          </div>
        </section>

        {/* FAQ & Footer */}
        <section id={FAQ_SECTION_ID} className='dh5-footer-wrap'>
          <div className='dh5-footer-card'>
            <div className='dh5-faq-head'>
              <p className='dh5-eyebrow'>Giải đáp nhanh</p>
              <h2>Câu hỏi thường gặp về {BRAND_NAME}</h2>
            </div>
            <FaqAccordion />

            <footer className='dh5-footer'>
              <div className='dh5-footer-brand'>
                <Image unoptimized src={starImg} alt='' width={24} height={24} />
                <span>{BRAND_NAME}</span>
              </div>
              <nav className='dh5-footer-links' aria-label='Xem các phiên bản khác'>
                {ALTERNATE_LINKS.map((link) => (
                  <Link key={link.href} href={link.href}>
                    {link.label}
                  </Link>
                ))}
              </nav>
            </footer>
          </div>
        </section>
      </main>

      {/* Bottom ambient interactive bar showing live 3D basket cue */}
      <div className='dh5-hud-bar'>
        <button
          type='button'
          className='dh5-hud-trigger'
          onClick={() => handleBasketTap(isPrayerMode)}
        >
          {isPrayerMode ? <Flame size={15} /> : <Star size={15} />}
          <span>{cueActionLabel}</span>
          <span className='dh5-hud-count'>{starCount}</span>
        </button>
        <p className='dh5-hud-cue'>{activeStop.cue}</p>
      </div>

      <BasketNotesModal
        open={basketOpen}
        notes={basketNotes}
        starCount={starCount}
        onClose={() => setBasketOpen(false)}
        onDropStar={() => handleBasketTap(false)}
      />

      <AppScreenLightbox
        screenId={activeScreen}
        onSelect={setActiveScreen}
        onClose={() => setActiveScreen(null)}
      />

      <FloatingToast message={toast.message} kind={toast.kind} />
    </div>
  )
}

export default SkyBalloonStory
