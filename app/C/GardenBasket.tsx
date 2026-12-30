'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Heart,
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
import {
  CHAPTER_ID,
  CHAPTER_STOPS,
  KEEPSAKE_THEME,
  KEEPSAKE_THEMES,
  MEMORY_CARDS,
  PRAYER_FLOW_STEPS,
  PREVIEW_TOUR,
  STAGE_STATUS,
  type KeepsakeTheme
} from './constants'
import './garden.css'
import { saveBasketKeepsake } from './keepsake'
import type { GardenSceneState } from './scene'

const Brand = () => (
  <a className='cc-brand' href={`#${CHAPTER_ID.BASKET}`}>
    <Image unoptimized width={40} height={40} src={starImg} alt='' />
    Grati Memo
  </a>
)

// Synthesizes a gentle acoustic garden breeze + soft pentatonic wind-chime envelope (no external audio files)
const GardenChime = () => {
  const audioRef = useRef<AudioContext | null>(null)
  const [on, setOn] = useState(false)

  useEffect(() => {
    const onVis = () => {
      if (document.hidden && audioRef.current) {
        void audioRef.current.suspend()
        setOn(false)
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      void audioRef.current?.close()
    }
  }, [])

  const toggle = async () => {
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
      filter.Q.value = 0.8

      const gain = ctx.createGain()
      gain.gain.value = 0.048

      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.14
      const mod = ctx.createGain()
      mod.gain.value = 0.025
      lfo.connect(mod).connect(gain.gain)
      noise.connect(filter).connect(gain).connect(ctx.destination)
      lfo.start()
      noise.start()
    }
    if (on) await audioRef.current.suspend()
    else await audioRef.current.resume()
    setOn((prev) => !prev)
  }

  const label = on ? 'Tắt âm thanh vườn' : 'Bật âm thanh vườn'
  return (
    <button type='button' className='cc-round' aria-label={label} title={label} onClick={toggle}>
      {on ? <Volume2 /> : <VolumeX />}
    </button>
  )
}

const GardenStage = (props: GardenSceneState) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const latestState = useRef(props)

  useEffect(() => {
    latestState.current = props
  }, [props])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const root = canvas.closest<HTMLElement>('.gm-garden')
    if (!root) return
    let disposed = false
    let cleanup: (() => void) | undefined

    import('./scene')
      .then(({ launchGardenScene }) => {
        if (disposed) return
        cleanup = launchGardenScene(root, canvas, () => latestState.current)
        if (!cleanup) root.dataset.garden = STAGE_STATUS.STATIC
      })
      .catch(() => {
        if (!disposed) root.dataset.garden = STAGE_STATUS.STATIC
      })

    return () => {
      disposed = true
      cleanup?.()
    }
  }, [])

  return (
    <div className='cc-world'>
      <Image className='cc-wait' unoptimized src={basketImg} alt='' loading='eager' fetchPriority='high' />
      <canvas ref={canvasRef} aria-hidden='true' />
    </div>
  )
}

interface GardenBasketProps {
  readonly home: string
  readonly original: string
}

const GardenBasket = ({ home, original }: GardenBasketProps) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const [paused, setPaused] = useState(false)
  const [moodIndex, setMoodIndex] = useState(1)
  const [draft, setDraft] = useState('')
  const [memoryIndex, setMemoryIndex] = useState(0)
  const [memoryLiked, setMemoryLiked] = useState(false)
  const [prayerStep, setPrayerStep] = useState(2)
  const [basketStars, setBasketStars] = useState(3)
  const [starDropTick, setStarDropTick] = useState(0)
  const [shuffleTick, setShuffleTick] = useState(0)
  const [keepsakeTheme, setKeepsakeTheme] = useState<KeepsakeTheme>(KEEPSAKE_THEME.PAPER_INK)
  const [activeStop, setActiveStop] = useState(0)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [previewScreen, setPreviewScreen] = useState<Screen | null>(null)

  const rootRef = useRef<HTMLDivElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const draftInputRef = useRef<HTMLTextAreaElement>(null)

  const currentMood = moods[moodIndex]
  const currentMemory = MEMORY_CARDS[memoryIndex]
  const currentPrayer = PRAYER_FLOW_STEPS[prayerStep]
  const message = draft.trim() || currentMood.note
  const privacyHref = home.replace(/\/$/, '') + '/privacy'
  const deletionHref = home.replace(/\/$/, '') + '/account-deletion'
  const pauseLabel = paused ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động'

  // Keep the bottom chapter label synchronized with data-stop
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const observer = new MutationObserver(() => {
      const stop = Number(el.dataset.stop || '0')
      setActiveStop(Number.isFinite(stop) ? stop : 0)
    })
    observer.observe(el, { attributes: true, attributeFilter: ['data-stop'] })
    return () => observer.disconnect()
  }, [])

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
    setShuffleTick((t) => t + 1)
  }

  const dropStarIntoBasket = () => {
    setBasketStars((count) => count + 1)
    setStarDropTick((tick) => tick + 1)
  }

  const focusDraft = () => {
    draftInputRef.current?.focus({ preventScroll: true })
  }

  const handleSaveKeepsake = async () => {
    setSaving(true)
    setSaveError(false)
    try {
      await saveBasketKeepsake(message, currentMood.name, keepsakeTheme)
    } catch {
      setSaveError(true)
    } finally {
      setSaving(false)
    }
  }

  const activeChapter = CHAPTER_STOPS[activeStop] ?? CHAPTER_STOPS[0]

  return (
    <div ref={rootRef} className='gm-garden' data-stop='0' data-garden={STAGE_STATUS.IDLE}>
      <div className='cc-story' data-night='false'>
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
          <div className='cc-wrap'>
            <Brand />
            <nav id='cc-nav' aria-label='Điều hướng câu chuyện' data-open={menuOpen} onClick={() => setMenuOpen(false)}>
              {CHAPTER_STOPS.slice(1).map(({ id, label }) => (
                <a key={id} href={`#${id}`}>
                  {label}
                </a>
              ))}
              <a href='#cc-faq'>Hỏi đáp</a>
            </nav>
            <div className='cc-head-right'>
              <span className='cc-basket-count' title='Số ngôi sao đang có trong chiếc giỏ của bạn'>
                <Star /> {basketStars}
              </span>
              <a className='cc-launch' href={home}>
                Mở ứng dụng <ArrowUpRight />
              </a>
            </div>
            <button
              ref={menuButtonRef}
              type='button'
              className='cc-menu'
              aria-label='Menu'
              aria-controls='cc-nav'
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </header>

        <div className='cc-stage'>
          <GardenStage
            mood={moodIndex}
            moodLabel={currentMood.name}
            note={message}
            memoryQuote={currentMemory.sampleQuote}
            memoryTag={`GIỎ KÝ ỨC · ${currentMemory.dateLabel.toUpperCase()}`}
            prayerScreen={currentPrayer.screen}
            keepsakeTheme={keepsakeTheme}
            paused={paused}
            dialogOpen={previewScreen !== null}
            draftLength={draft.trim().length}
            starDropTick={starDropTick}
            shuffleTick={shuffleTick}
            showScreen={openScreen}
            onBasketTap={() => setBasketStars((count) => count + 1)}
            cycleMemory={cycleMemory}
            focusDraft={focusDraft}
          />
          <aside className='cc-wrap cc-tools'>
            <a href={`#${CHAPTER_ID.GRATITUDE}`} className='cc-scroll'>
              <span className='cc-round'>
                <ArrowDown />
              </span>
              Cuộn để mở giỏ
            </a>

            <div className='cc-track' role='navigation' aria-label='Các chặng câu chuyện'>
              <span className='cc-track-name'>
                {activeChapter.code} · {activeChapter.label}
              </span>
              {CHAPTER_STOPS.map(({ id, label, code }, index) => (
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

            <div className='cc-controls-right'>
              <div className='cc-hint'>
                <MoveHorizontal /> Kéo để xoay
              </div>
              <GardenChime />
              <button
                type='button'
                className='cc-round'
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
            <div className='cc-wrap'>
              <div className='cc-copy'>
                <div className='cc-tag'>
                  <span className='cc-tag-line' aria-hidden='true' /> Nhật kí cảm tạ &amp; cầu nguyện
                </div>
                <h1>
                  Gom điều nhỏ,
                  <br />
                  <em>
                    giữ vào giỏ.
                    <svg aria-hidden='true' viewBox='0 0 280 18' fill='none'>
                      <path
                        d='M3 14 Q120 -3 276 9 Q198 7 128 15'
                        stroke='currentColor'
                        strokeWidth='3.2'
                        strokeLinecap='round'
                      />
                    </svg>
                  </em>
                </h1>
                <p>
                  Một câu cảm tạ, một lời cầu nguyện. Chạm vào chiếc giỏ nhỏ hoặc cuộn xuống để bước vào khu vườn của
                  Grati Memo.
                </p>
                <div className='cc-actions'>
                  <a className='cc-primary' href={`#${CHAPTER_ID.GRATITUDE}`}>
                    <PenLine /> Mở giỏ hôm nay
                  </a>
                  <button type='button' className='cc-link' onClick={() => openScreen('home')}>
                    <Smartphone /> Xem ứng dụng
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.GRATITUDE}>
            <div className='cc-wrap'>
              <div className='cc-copy'>
                <div className='cc-tag'>
                  <span className='cc-tag-line' aria-hidden='true' /> 01 · Nhật kí cảm tạ
                </div>
                <h2>
                  Hôm nay bạn <em>thế nào?</em>
                </h2>
                <div className='cc-moods' role='group' aria-label='Tâm trạng của bạn'>
                  {moods.map((item, index) => (
                    <button
                      key={item.name}
                      type='button'
                      aria-pressed={moodIndex === index}
                      onClick={() => setMoodIndex(index)}
                    >
                      <Image unoptimized src={item.icon} alt='' />
                      <span>{item.name}</span>
                      {moodIndex === index && (
                        <i className='cc-mood-check' aria-hidden='true'>
                          <Check />
                        </i>
                      )}
                    </button>
                  ))}
                </div>
                <div className='cc-compose'>
                  <label htmlFor='cc-draft' aria-live='polite'>
                    {currentMood.prompt}
                  </label>
                  <textarea
                    ref={draftInputRef}
                    id='cc-draft'
                    rows={2}
                    maxLength={96}
                    value={draft}
                    placeholder={currentMood.note}
                    aria-describedby='cc-draft-info'
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <div className='cc-compose-foot'>
                    <button type='button' onClick={() => setMoodIndex((prev) => (prev + 1) % moods.length)}>
                      <RotateCw /> Đổi gợi ý
                    </button>
                    <span id='cc-draft-info'>Chữ hiện ngay trên sổ 3D · {draft.length}/96</span>
                  </div>
                </div>
                <div className='cc-actions'>
                  <a className='cc-primary' href={`#${CHAPTER_ID.MEMORIES}`} onClick={dropStarIntoBasket}>
                    <Plus /> {draft.trim() ? 'Thả sao vào giỏ' : 'Dùng câu mẫu'}
                  </a>
                  <button type='button' className='cc-link' onClick={() => openScreen('gratitude')}>
                    Xem màn hình <ArrowUpRight />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.MEMORIES}>
            <div className='cc-wrap'>
              <div className='cc-copy'>
                <div className='cc-tag'>
                  <span className='cc-tag-line' aria-hidden='true' /> 02 · Giỏ ký ức
                </div>
                <h2>
                  Mở giỏ, <em>gặp lại ngày cũ.</em>
                </h2>
                <div className='cc-segmented' role='group' aria-label='Khám phá kỷ niệm'>
                  {MEMORY_CARDS.map((card, index) => (
                    <button
                      key={card.screen}
                      type='button'
                      aria-pressed={memoryIndex === index}
                      onClick={() => {
                        setMemoryIndex(index)
                        setShuffleTick((t) => t + 1)
                      }}
                    >
                      {card.tabLabel}
                    </button>
                  ))}
                </div>
                <div className='cc-stationery-card'>
                  <div className='cc-stationery-head'>
                    <span>
                      {currentMemory.title} · {currentMemory.dateLabel}
                    </span>
                    <button
                      type='button'
                      aria-pressed={memoryLiked}
                      aria-label='Yêu thích kỷ niệm này'
                      onClick={() => setMemoryLiked((liked) => !liked)}
                    >
                      <Heart fill={memoryLiked ? '#e4584f' : 'none'} stroke={memoryLiked ? '#e4584f' : 'currentColor'} />
                    </button>
                  </div>
                  <blockquote>“{currentMemory.sampleQuote}”</blockquote>
                  <p>{currentMemory.description}</p>
                </div>
                <div className='cc-actions'>
                  <button type='button' className='cc-primary' onClick={cycleMemory}>
                    <Shuffle /> Rút lá thư khác
                  </button>
                  <button type='button' className='cc-link' onClick={() => openScreen(currentMemory.screen)}>
                    Xem màn hình <ArrowUpRight />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.PRAY}>
            <div className='cc-wrap'>
              <div className='cc-copy'>
                <div className='cc-tag'>
                  <span className='cc-tag-line' aria-hidden='true' /> 03 · Giỏ cầu nguyện
                </div>
                <h2>
                  Từ lời cầu nguyện <em>đến lời cảm tạ.</em>
                </h2>
                <p>Đặt điều bạn mong vào giỏ cầu nguyện, thêm diễn tiến từng ngày và giữ lại niềm vui khi được nhậm lời.</p>
                <div className='cc-steps'>
                  {PRAYER_FLOW_STEPS.map((item, index) => (
                    <button
                      key={item.screen}
                      type='button'
                      aria-expanded={prayerStep === index}
                      onClick={() => setPrayerStep(index)}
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
                <button type='button' className='cc-pray-pulse' onClick={dropStarIntoBasket}>
                  <Plus /> Tôi đã cầu nguyện (+1 sao)
                </button>
                <div className='cc-actions'>
                  <a className='cc-primary' href={`#${CHAPTER_ID.KEEP}`}>
                    Giữ cho mai sau <ArrowRight />
                  </a>
                  <button type='button' className='cc-link' onClick={() => openScreen(currentPrayer.screen)}>
                    Xem màn hình <ArrowUpRight />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.KEEP}>
            <div className='cc-wrap'>
              <div className='cc-copy'>
                <div className='cc-tag'>
                  <span className='cc-tag-line' aria-hidden='true' /> 04 · Lưu giữ cho mình
                </div>
                <h2>
                  Một chiếc giỏ nhỏ
                  <br />
                  <em>cho riêng bạn.</em>
                </h2>
                <p>Chọn màu giấy bạn thích, xem thẻ kỷ niệm đổi màu ngay trên cảnh 3D và lưu về máy.</p>
                <div className='cc-theme-picker' role='group' aria-label='Chọn phong cách thẻ kỷ niệm'>
                  {KEEPSAKE_THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type='button'
                      aria-pressed={keepsakeTheme === theme.id}
                      onClick={() => setKeepsakeTheme(theme.id)}
                    >
                      <span
                        className='cc-theme-dot'
                        style={{ backgroundColor: theme.swatch, borderColor: theme.border }}
                        aria-hidden='true'
                      />
                      {theme.label}
                    </button>
                  ))}
                </div>
                <blockquote className='cc-final-quote'>
                  “{message}” <a href={`#${CHAPTER_ID.GRATITUDE}`}>Viết lại</a>
                </blockquote>
                <div className='cc-actions'>
                  <button type='button' className='cc-primary' onClick={handleSaveKeepsake} disabled={saving}>
                    <Download /> {saving ? 'Đang tạo ảnh…' : 'Lưu thẻ cảm tạ'}
                  </button>
                  <a className='cc-link' href={home}>
                    Mở Grati Memo <ArrowUpRight />
                  </a>
                </div>
                {saveError && <small role='alert'>Chưa tạo được ảnh. Bạn thử nhấn lưu lại nhé.</small>}
              </div>
            </div>
          </section>
        </main>
      </div>

      <section id='cc-faq' className='cc-wrap cc-faq'>
        <div>
          <div className='cc-tag'>
            <span className='cc-tag-line' aria-hidden='true' /> Hỏi đáp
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

      <footer className='cc-wrap'>
        <Brand />
        <a href={original}>Bản gốc</a>
        <a href='/A'>Bản A</a>
        <a href='/B'>Bản B</a>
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
          <div className='cc-preview'>
            <div className='cc-preview-head'>
              <strong>{screens[previewScreen].title}</strong>
              <button type='button' aria-label='Đóng ảnh' onClick={() => dialogRef.current?.close()}>
                <X />
              </button>
            </div>
            <Image unoptimized src={screens[previewScreen].image} alt={screens[previewScreen].title} />
            <div className='cc-preview-nav'>
              <button type='button' className='cc-preview-prev' aria-label='Ảnh trước' onClick={() => movePreview(-1)}>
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

export default GardenBasket
