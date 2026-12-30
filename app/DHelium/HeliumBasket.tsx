'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  FlipHorizontal2,
  Flower2,
  HandHeart,
  Heart,
  MailOpen,
  Menu,
  MoveHorizontal,
  Pause,
  PenLine,
  Play,
  Plus,
  RotateCw,
  Shuffle,
  Smartphone,
  Star,
  Volume2,
  VolumeX,
  X
} from 'lucide-react'
import basketImg from '../../assets/basket.webp'
import starImg from '../../assets/star.webp'
import { moods, questions, screens, type Screen } from '../content'
import '../fonts.css'
import { GardenAudio } from './audio'
import {
  BRAND_LABEL,
  CHAPTER_ID,
  CHAPTER_STOPS,
  HERO_PILLARS,
  MAX_DRAFT_LENGTH,
  MEMORY_CARDS,
  PRAYER_FLOW_STEPS,
  PREVIEW_TOUR,
  RIBBON_THEME,
  RIBBON_THEMES,
  STAGE_STATUS,
  TOAST_KIND,
  TOAST_MESSAGE_MAP,
  type RibbonTheme,
  type ToastKind
} from './constants'
import './helium.css'
import { saveKeepsakeCard } from './keepsake'
import type { HeliumSceneState } from './scene'

const SWATCH_CLASS_MAP: Record<RibbonTheme, string> = {
  [RIBBON_THEME.HONEY]: 'dh-swatch-dot dh-swatch-honey',
  [RIBBON_THEME.SAGE]: 'dh-swatch-dot dh-swatch-sage',
  [RIBBON_THEME.NIGHT]: 'dh-swatch-dot dh-swatch-night'
}

const Brand = () => (
  <a className='dh-brand' href={`#${CHAPTER_ID.BASKET}`}>
    <Image unoptimized width={40} height={40} src={starImg} alt='' />
    {BRAND_LABEL}
  </a>
)

const DraftRing = ({ count }: { readonly count: number }) => {
  const ratio = Math.min(1, count / MAX_DRAFT_LENGTH)
  const radius = 8
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - ratio)
  return (
    <span className='dh-meter'>
      <svg viewBox='0 0 22 22' aria-hidden='true'>
        <circle cx='11' cy='11' r={radius} fill='none' stroke='rgba(148, 83, 21, 0.2)' strokeWidth='2.2' />
        <circle
          cx='11'
          cy='11'
          r={radius}
          fill='none'
          stroke='#dc9418'
          strokeWidth='2.2'
          strokeLinecap='round'
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <span>
        {count}/{MAX_DRAFT_LENGTH}
      </span>
    </span>
  )
}

const HeliumStage = (props: HeliumSceneState) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const latestState = useRef(props)

  useEffect(() => {
    latestState.current = props
  }, [props])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const root = canvas.closest<HTMLElement>('.gm-helium')
    if (!root) return
    let disposed = false
    let cleanup: (() => void) | undefined

    import('./scene')
      .then(({ launchHeliumScene }) => {
        if (disposed) return
        cleanup = launchHeliumScene(root, canvas, () => latestState.current)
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
    <div className='dh-world'>
      <Image className='dh-wait' unoptimized src={basketImg} alt='' loading='eager' fetchPriority='high' />
      <canvas ref={canvasRef} aria-hidden='true' />
    </div>
  )
}

interface HeliumBasketProps {
  readonly home: string
  readonly original: string
}

const HeliumBasket = ({ home, original }: HeliumBasketProps) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const [paused, setPaused] = useState(false)
  const [soundOn, setSoundOn] = useState(false)
  const [activeStop, setActiveStop] = useState(0)
  const [moodIndex, setMoodIndex] = useState(1)
  const [draft, setDraft] = useState('')
  const [memoryIndex, setMemoryIndex] = useState(0)
  const [prayerStep, setPrayerStep] = useState(2)
  const [prayerCount, setPrayerCount] = useState(1)
  const [ribbonTheme, setRibbonTheme] = useState<RibbonTheme>(RIBBON_THEME.HONEY)
  const [cardFlipped, setCardFlipped] = useState(false)
  const [dropToken, setDropToken] = useState(0)
  const [prayerToken, setPrayerToken] = useState(0)
  const [drawToken, setDrawToken] = useState(0)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [toast, setToast] = useState<ToastKind | null>(null)
  const [previewScreen, setPreviewScreen] = useState<Screen | null>(null)

  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const draftInputRef = useRef<HTMLTextAreaElement>(null)
  const audioRef = useRef<GardenAudio | null>(null)
  const toastTimerRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    const audio = new GardenAudio()
    audioRef.current = audio
    const onVisibilityChange = () => {
      if (audio.suspendIfHidden()) setSoundOn(false)
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      audio.dispose()
      audioRef.current = null
    }
  }, [])

  const showToast = (kind: ToastKind) => {
    setToast(kind)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600)
  }

  const currentStop = CHAPTER_STOPS[activeStop] ?? CHAPTER_STOPS[0]
  const currentMood = moods[moodIndex]
  const currentMemory = MEMORY_CARDS[memoryIndex]
  const currentPrayer = PRAYER_FLOW_STEPS[prayerStep]
  const trimmedDraft = draft.trim()
  const message = trimmedDraft || currentMood.note
  const activeMemoryQuote = memoryIndex === 0 && trimmedDraft ? trimmedDraft : currentMemory.sampleQuote
  const activeMemoryDate = memoryIndex === 0 && trimmedDraft ? 'Hôm nay' : currentMemory.dateLabel
  const privacyHref = home.replace(/\/$/, '') + '/privacy'
  const deletionHref = home.replace(/\/$/, '') + '/account-deletion'
  const pauseLabel = paused ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động'
  const soundLabel = soundOn ? 'Tắt âm vườn & chuông gió' : 'Bật âm vườn & chuông gió'

  const playChime = () => {
    audioRef.current?.playChime()
  }

  const toggleSound = async () => {
    if (!audioRef.current) return
    const next = await audioRef.current.toggle()
    setSoundOn(next)
  }

  const openScreen = (screen: Screen) => {
    setPreviewScreen(screen)
    dialogRef.current?.showModal()
  }

  const movePreview = (direction: number) => {
    if (!previewScreen) return
    const currentIndex = PREVIEW_TOUR.indexOf(previewScreen)
    const nextIndex = (currentIndex + direction + PREVIEW_TOUR.length) % PREVIEW_TOUR.length
    setPreviewScreen(PREVIEW_TOUR[nextIndex])
  }

  const cycleMemory = () => {
    setMemoryIndex((prev) => (prev + 1) % MEMORY_CARDS.length)
    setDrawToken((prev) => prev + 1)
    playChime()
  }

  const selectMemory = (index: number) => {
    if (index === memoryIndex) return
    setMemoryIndex(index)
    setDrawToken((prev) => prev + 1)
    playChime()
  }

  const handleDropIntoBasket = () => {
    setDropToken((prev) => prev + 1)
    audioRef.current?.playDropChord()
    showToast(TOAST_KIND.NOTE_DROPPED)
  }

  const handlePrayOnce = () => {
    setPrayerCount((prev) => prev + 1)
    setPrayerToken((prev) => prev + 1)
    audioRef.current?.playPrayerChord()
    showToast(TOAST_KIND.PRAYER_SENT)
  }

  const handleFlipCard = () => {
    setCardFlipped((prev) => !prev)
  }

  const focusDraft = () => {
    draftInputRef.current?.focus({ preventScroll: true })
  }

  const handleSaveKeepsake = async () => {
    setSaving(true)
    setSaveError(false)
    try {
      await saveKeepsakeCard(message, currentMood.name, ribbonTheme)
      audioRef.current?.playDropChord()
      showToast(TOAST_KIND.KEEPSAKE_SAVED)
    } catch {
      setSaveError(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className='gm-helium' data-stop='0' data-helium={STAGE_STATUS.IDLE}>
      <div className='dh-story' data-night='false'>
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
          <div className='dh-wrap'>
            <Brand />
            <nav id='dh-nav' aria-label='Điều hướng câu chuyện' data-open={menuOpen} onClick={() => setMenuOpen(false)}>
              {CHAPTER_STOPS.slice(1).map(({ id, label }) => (
                <a key={id} href={`#${id}`}>
                  {label}
                </a>
              ))}
              <a href='#dh-faq'>Hỏi đáp</a>
            </nav>
            <a className='dh-launch' href={home}>
              Mở ứng dụng <ArrowUpRight />
            </a>
            <button
              ref={menuButtonRef}
              type='button'
              className='dh-menu'
              aria-label='Menu'
              aria-controls='dh-nav'
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </header>

        <div className='dh-stage'>
          <HeliumStage
            mood={moodIndex}
            moodLabel={currentMood.name}
            note={message}
            memoryQuote={activeMemoryQuote}
            memoryTag={`GIỎ KÝ ỨC · ${activeMemoryDate.toUpperCase()}`}
            prayerScreen={currentPrayer.screen}
            ribbonTheme={ribbonTheme}
            cardFlipped={cardFlipped}
            dropToken={dropToken}
            prayerToken={prayerToken}
            drawToken={drawToken}
            paused={paused}
            dialogOpen={previewScreen !== null}
            draftLength={trimmedDraft.length}
            showScreen={openScreen}
            cycleMemory={cycleMemory}
            flipCard={handleFlipCard}
            focusDraft={focusDraft}
            onTapChime={playChime}
            onStopChange={setActiveStop}
          />
          <aside className='dh-wrap dh-tools'>
            <a href={`#${CHAPTER_ID.GRATITUDE}`} className='dh-scroll'>
              <span className='dh-round'>
                <ArrowDown />
              </span>
              Cuộn để khám phá
            </a>

            <div className='dh-track' role='navigation' aria-label='Các chặng câu chuyện'>
              <span className='dh-track-label'>
                <b>{currentStop.code}</b>
                {currentStop.label}
              </span>
              <div className='dh-liquid-rail' aria-hidden='true'>
                <span className='dh-liquid-fill' />
              </div>
              <div className='dh-track-dots'>
                {CHAPTER_STOPS.map(({ id, label }, index) => (
                  <a
                    key={id}
                    href={`#${id}`}
                    aria-label={label}
                    title={label}
                    aria-current={index === activeStop ? 'step' : 'false'}
                  >
                    <i />
                  </a>
                ))}
              </div>
            </div>

            <div className='dh-controls-right'>
              <div className='dh-hint'>
                <MoveHorizontal /> Kéo để xoay
              </div>
              <button
                type='button'
                className='dh-round'
                aria-label={soundLabel}
                title={soundLabel}
                onClick={toggleSound}
              >
                {soundOn ? <Volume2 /> : <VolumeX />}
              </button>
              <button
                type='button'
                className='dh-round'
                aria-label={pauseLabel}
                title={pauseLabel}
                onClick={() => setPaused((prev) => !prev)}
              >
                {paused ? <Play /> : <Pause />}
              </button>
            </div>
          </aside>
        </div>

        {toast && (
          <div className='dh-toast' role='status' aria-live='polite'>
            <Check />
            <span>{TOAST_MESSAGE_MAP[toast]}</span>
          </div>
        )}

        <main>
          <section id={CHAPTER_ID.BASKET}>
            <div className='dh-wrap'>
              <div className='dh-copy'>
                <div className='dh-tag'>
                  <Star /> Nhật kí cảm tạ &amp; cầu nguyện
                </div>
                <h1>
                  Gom điều nhỏ,
                  <br />
                  <em>
                    vào giỏ bình an.
                    <svg aria-hidden='true' viewBox='0 0 320 18' fill='none'>
                      <path
                        d='M3 14 Q140 -3 316 9 Q224 7 148 15'
                        stroke='currentColor'
                        strokeWidth='3.2'
                        strokeLinecap='round'
                      />
                    </svg>
                  </em>
                </h1>
                <p>
                  Mỗi ngày giữ lại một điều biết ơn và một lời cầu nguyện. Những ngôi sao vàng sẽ dần đầy lên trong chiếc
                  giỏ mây của riêng bạn cùng người bạn cừu.
                </p>
                <div className='dh-actions'>
                  <a className='dh-primary' href={`#${CHAPTER_ID.GRATITUDE}`}>
                    <PenLine /> Thả điều biết ơn
                  </a>
                  <button type='button' className='dh-link' onClick={() => openScreen('home')}>
                    <Smartphone /> Xem ứng dụng
                  </button>
                </div>
                <div className='dh-pillars' aria-label='Các phần chính'>
                  {HERO_PILLARS.map((label) => (
                    <span key={label}>{label}</span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.GRATITUDE}>
            <div className='dh-wrap'>
              <div className='dh-copy'>
                <div className='dh-tag'>
                  <Heart /> 01 · Giỏ cảm tạ
                </div>
                <h2>
                  Hôm nay bạn <em>thế nào?</em>
                </h2>
                <div className='dh-moods' role='group' aria-label='Tâm trạng của bạn'>
                  {moods.map((item, index) => (
                    <button
                      key={item.name}
                      type='button'
                      aria-pressed={moodIndex === index}
                      onClick={() => {
                        if (moodIndex !== index) {
                          setMoodIndex(index)
                          playChime()
                        }
                      }}
                    >
                      <Image unoptimized src={item.icon} alt='' />
                      <span>{item.name}</span>
                      {moodIndex === index && (
                        <i className='dh-mood-check' aria-hidden='true'>
                          <Check />
                        </i>
                      )}
                    </button>
                  ))}
                </div>
                <div className='dh-compose'>
                  <label htmlFor='dh-draft' aria-live='polite'>
                    {currentMood.prompt}
                  </label>
                  <textarea
                    ref={draftInputRef}
                    id='dh-draft'
                    rows={2}
                    maxLength={MAX_DRAFT_LENGTH}
                    value={draft}
                    placeholder={currentMood.note}
                    aria-describedby='dh-draft-info'
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <div className='dh-compose-foot'>
                    <button type='button' onClick={() => setMoodIndex((prev) => (prev + 1) % moods.length)}>
                      <RotateCw /> Đổi gợi ý
                    </button>
                    <DraftRing count={draft.length} />
                  </div>
                </div>
                <small id='dh-draft-info' className='dh-note-hint'>
                  Bản nháp chỉ nằm trong trang này và sẽ theo bạn vào chiếc giỏ ở các chặng sau.
                </small>
                <div className='dh-actions'>
                  <a className='dh-primary' href={`#${CHAPTER_ID.MEMORIES}`} onClick={handleDropIntoBasket}>
                    <MailOpen /> {trimmedDraft ? 'Thả vào giỏ cảm tạ' : 'Dùng câu mẫu'}
                  </a>
                  <button type='button' className='dh-link' onClick={() => openScreen('gratitude')}>
                    Xem màn hình <ArrowUpRight />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.MEMORIES}>
            <div className='dh-wrap'>
              <div className='dh-copy'>
                <div className='dh-tag'>
                  <Flower2 /> 02 · Giỏ ký ức
                </div>
                <h2>
                  Mở giỏ, <em>gặp lại ngày cũ.</em>
                </h2>
                <div className='dh-memory-quote'>
                  <small>{activeMemoryDate}</small>
                  <blockquote>“{activeMemoryQuote}”</blockquote>
                </div>
                <div className='dh-cards' role='group' aria-label='Khám phá kỷ niệm'>
                  {MEMORY_CARDS.map((card, index) => (
                    <button
                      key={card.screen}
                      type='button'
                      aria-pressed={memoryIndex === index}
                      onClick={() => selectMemory(index)}
                    >
                      <span>
                        <strong>{card.title}</strong>
                        <small>{card.description}</small>
                      </span>
                      <ArrowRight />
                    </button>
                  ))}
                </div>
                <div className='dh-actions'>
                  <button type='button' className='dh-primary' onClick={cycleMemory}>
                    <Shuffle /> Rút lá thư khác
                  </button>
                  <button type='button' className='dh-link' onClick={() => openScreen(currentMemory.screen)}>
                    Xem màn hình <ArrowUpRight />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.PRAY}>
            <div className='dh-wrap'>
              <div className='dh-copy'>
                <div className='dh-tag'>
                  <HandHeart /> 03 · Giỏ cầu nguyện
                </div>
                <h2>
                  Từ lời cầu nguyện <em>đến lời cảm tạ.</em>
                </h2>
                <p>
                  Cất điều bạn mong vào giỏ cầu nguyện dưới bầu trời đêm, thêm diễn tiến từng ngày và giữ lại niềm vui
                  khi được nhậm lời.
                </p>
                <div className='dh-pray-panel'>
                  <div className='dh-steps'>
                    {PRAYER_FLOW_STEPS.map((item, index) => (
                      <button
                        key={item.screen}
                        type='button'
                        aria-expanded={prayerStep === index}
                        onClick={() => {
                          setPrayerStep(index)
                          playChime()
                        }}
                      >
                        <b>0{index + 1}</b>
                        <span>
                          {item.title}
                          {prayerStep === index && <small>{item.detail}</small>}
                        </span>
                        <ChevronDown />
                      </button>
                    ))}
                  </div>
                </div>
                <div className='dh-pray-counter'>
                  <div>
                    <strong>{prayerCount} lần cầu nguyện</strong>
                    <span>Nhấn để thả thêm đôi sao sáng bay lên vườn đêm</span>
                  </div>
                  <button type='button' className='dh-pray-plus' onClick={handlePrayOnce}>
                    <Plus /> Cầu nguyện
                  </button>
                </div>
                <div className='dh-actions'>
                  <a className='dh-primary' href={`#${CHAPTER_ID.KEEP}`}>
                    Gói lại kỷ niệm <ArrowRight />
                  </a>
                  <button type='button' className='dh-link' onClick={() => openScreen(currentPrayer.screen)}>
                    Xem màn hình <ArrowUpRight />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.KEEP}>
            <div className='dh-wrap'>
              <div className='dh-copy'>
                <div className='dh-tag'>
                  <Star /> 04 · Lưu giữ cho mình
                </div>
                <h2>
                  Một chiếc giỏ nhỏ
                  <br />
                  <em>cho riêng bạn.</em>
                </h2>
                <p>
                  {trimmedDraft
                    ? 'Lời biết ơn bạn vừa viết đã nằm gọn trên tấm thẻ kỷ niệm bên cạnh. Đổi màu khăn để khoác áo mới cho chiếc giỏ.'
                    : 'Chọn một gam màu khăn kẻ caro yêu thích và lưu tấm thẻ cảm tạ về máy cho riêng mình.'}
                </p>
                <blockquote className='dh-final-quote'>
                  “{message}” <a href={`#${CHAPTER_ID.GRATITUDE}`}>Viết lại</a>
                </blockquote>
                <div className='dh-ribbons' role='group' aria-label='Chọn màu khăn giỏ'>
                  {RIBBON_THEMES.map((item) => (
                    <button
                      key={item.id}
                      type='button'
                      className='dh-swatch'
                      aria-pressed={ribbonTheme === item.id}
                      onClick={() => {
                        if (ribbonTheme !== item.id) {
                          setRibbonTheme(item.id)
                          playChime()
                        }
                      }}
                    >
                      <span className={SWATCH_CLASS_MAP[item.id]} aria-hidden='true' />
                      {item.label}
                    </button>
                  ))}
                  <button type='button' className='dh-link' onClick={handleFlipCard}>
                    <FlipHorizontal2 /> {cardFlipped ? 'Xem lời nhắn' : 'Lật thẻ'}
                  </button>
                </div>
                <div className='dh-actions'>
                  <button type='button' className='dh-primary' onClick={handleSaveKeepsake} disabled={saving}>
                    <Download /> {saving ? 'Đang tạo ảnh…' : 'Lưu thẻ cảm tạ'}
                  </button>
                  <a className='dh-link' href={home}>
                    Mở {BRAND_LABEL} <ArrowUpRight />
                  </a>
                  <a className='dh-link' href={`#${CHAPTER_ID.BASKET}`}>
                    Về đầu trang <ArrowUp />
                  </a>
                </div>
                {saveError && <small role='alert'>Chưa tạo được ảnh. Bạn thử nhấn lưu lại nhé.</small>}
              </div>
            </div>
          </section>
        </main>
      </div>

      <section id='dh-faq' className='dh-wrap dh-faq'>
        <div>
          <div className='dh-tag'>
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

      <footer className='dh-wrap'>
        <Brand />
        <a href={original}>Bản gốc</a>
        <a href='/A'>Bản A</a>
        <a href='/B'>Bản B</a>
        <a href='/C'>Bản C</a>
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
        aria-label={`Xem trước ứng dụng ${BRAND_LABEL}`}
      >
        {previewScreen && (
          <div className='dh-preview'>
            <div className='dh-preview-head'>
              <strong>{screens[previewScreen].title}</strong>
              <button type='button' aria-label='Đóng ảnh' onClick={() => dialogRef.current?.close()}>
                <X />
              </button>
            </div>
            <Image unoptimized src={screens[previewScreen].image} alt={screens[previewScreen].title} />
            <div className='dh-preview-nav'>
              <button type='button' className='dh-preview-prev' aria-label='Ảnh trước' onClick={() => movePreview(-1)}>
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

export default HeliumBasket
