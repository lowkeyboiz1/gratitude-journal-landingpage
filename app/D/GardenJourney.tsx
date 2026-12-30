'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Flower2,
  HandHeart,
  Heart,
  MailOpen,
  Menu,
  MoveHorizontal,
  Pause,
  PenLine,
  Play,
  RotateCw,
  Shuffle,
  Smartphone,
  Star,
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
import './gardenD.css'
import { saveKeepsakeCard } from './keepsake'
import type { GardenJourneyState } from './scene'

const Brand = () => (
  <a className='dd-brand' href={`#${CHAPTER_ID.HERO}`}>
    <Image unoptimized width={38} height={38} src={starImg} alt='' />
    <span>Grati Memo</span>
  </a>
)

const GardenCanvas = (props: GardenJourneyState) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const latestState = useRef(props)

  useEffect(() => {
    latestState.current = props
  }, [props])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const root = canvas.closest<HTMLElement>('.gm-garden-d')
    if (!root) return
    let disposed = false
    let cleanup: (() => void) | undefined

    import('./scene')
      .then(({ launchGardenJourney }) => {
        if (disposed) return
        cleanup = launchGardenJourney(root, canvas, () => latestState.current)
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
    <div className='dd-world'>
      <Image className='dd-wait' unoptimized src={basketImg} alt='' loading='eager' fetchPriority='high' />
      <canvas ref={canvasRef} aria-hidden='true' />
    </div>
  )
}

interface GardenJourneyProps {
  readonly home: string
  readonly original: string
}

const GardenJourney = ({ home, original }: GardenJourneyProps) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const [paused, setPaused] = useState(false)
  const [moodIndex, setMoodIndex] = useState(1)
  const [draft, setDraft] = useState('')
  const [memoryIndex, setMemoryIndex] = useState(0)
  const [prayerStep, setPrayerStep] = useState(2)
  const [keepsakeTheme, setKeepsakeTheme] = useState<KeepsakeTheme>(KEEPSAKE_THEME.CREAM)
  const [starCount, setStarCount] = useState(3)
  const [dropSignal, setDropSignal] = useState(0)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const [previewScreen, setPreviewScreen] = useState<Screen | null>(null)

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

  const openScreen = useCallback((screen: Screen) => {
    setPreviewScreen(screen)
    dialogRef.current?.showModal()
  }, [])

  const movePreview = (direction: number) => {
    if (!previewScreen) return
    const currentIndex = PREVIEW_TOUR.indexOf(previewScreen)
    const nextIndex = (currentIndex + direction + PREVIEW_TOUR.length) % PREVIEW_TOUR.length
    setPreviewScreen(PREVIEW_TOUR[nextIndex])
  }

  const cycleMemory = useCallback(() => {
    setMemoryIndex((prev) => (prev + 1) % MEMORY_CARDS.length)
  }, [])

  const focusDraft = useCallback(() => {
    draftInputRef.current?.focus({ preventScroll: true })
  }, [])

  const handleStarLanded = useCallback(() => {
    setStarCount((prev) => prev + 1)
  }, [])

  const handleDropStar = () => {
    setDropSignal((prev) => prev + 1)
  }

  const handleSelectMood = (index: number) => {
    setMoodIndex(index)
    setDropSignal((prev) => prev + 1)
  }

  const handleSaveKeepsake = async () => {
    setSaving(true)
    setSaveError(false)
    setSavedNotice(false)
    try {
      await saveKeepsakeCard(message, currentMood.name, keepsakeTheme, starCount)
      setSavedNotice(true)
      setTimeout(() => setSavedNotice(false), 3200)
    } catch {
      setSaveError(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className='gm-garden-d' data-stop='0' data-garden={STAGE_STATUS.IDLE}>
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
          <div className='dd-progress-line' aria-hidden='true' />
          <div className='dd-wrap dd-header-bar'>
            <Brand />
            <nav id='dd-nav' aria-label='Điều hướng câu chuyện' data-open={menuOpen} onClick={() => setMenuOpen(false)}>
              {CHAPTER_STOPS.slice(1).map(({ id, label }) => (
                <a key={id} href={`#${id}`}>
                  {label}
                </a>
              ))}
              <a href='#dd-faq'>Hỏi đáp</a>
            </nav>
            <div className='dd-header-right'>
              <button
                type='button'
                className='dd-star-pill'
                onClick={handleDropStar}
                title='Thả thêm một ngôi sao vào giỏ'
                aria-label={`Đã có ${starCount} ngôi sao trong giỏ. Nhấn để thả thêm.`}
              >
                <Star fill='currentColor' />
                <span>{starCount}</span>
              </button>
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
                onClick={() => setMenuOpen((open) => !open)}
              >
                {menuOpen ? <X /> : <Menu />}
              </button>
            </div>
          </div>
        </header>

        <div className='dd-stage'>
          <GardenCanvas
            mood={moodIndex}
            moodLabel={currentMood.name}
            note={message}
            memoryQuote={currentMemory.sampleQuote}
            memoryTag={`GIỎ KÝ ỨC · ${currentMemory.dateLabel.toUpperCase()}`}
            memoryScreen={currentMemory.screen}
            prayerScreen={currentPrayer.screen}
            paused={paused}
            dialogOpen={previewScreen !== null}
            draftLength={draft.trim().length}
            dropSignal={dropSignal}
            showScreen={openScreen}
            cycleMemory={cycleMemory}
            focusDraft={focusDraft}
            onStarLanded={handleStarLanded}
          />
          <aside className='dd-wrap dd-tools'>
            <a href={`#${CHAPTER_ID.GRATITUDE}`} className='dd-scroll'>
              <span className='dd-round'>
                <ArrowDown />
              </span>
              Cuộn để khám phá
            </a>

            <div className='dd-rail' role='navigation' aria-label='Các chặng câu chuyện'>
              {CHAPTER_STOPS.map(({ id, indexLabel, label }, index) => (
                <a
                  key={id}
                  href={`#${id}`}
                  aria-label={label}
                  title={label}
                  aria-current={index === 0 ? 'step' : 'false'}
                >
                  <span>{indexLabel}</span>
                  <i />
                </a>
              ))}
            </div>

            <div className='dd-controls-right'>
              <div className='dd-hint'>
                <MoveHorizontal /> Kéo để xoay
              </div>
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
          <section id={CHAPTER_ID.HERO}>
            <div className='dd-wrap'>
              <div className='dd-copy'>
                <div className='dd-tag'>
                  <Star fill='currentColor' /> Grati Memo · Khu vườn cảm tạ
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
                  Mỗi ngày một câu biết ơn, một lời cầu nguyện. Thả từng ngôi sao ấm áp vào chiếc giỏ nhỏ cùng bạn cừu
                  của Grati Memo.
                </p>
                <div className='dd-actions'>
                  <a className='dd-primary' href={`#${CHAPTER_ID.GRATITUDE}`}>
                    <PenLine /> Mở giỏ hôm nay
                  </a>
                  <button type='button' className='dd-secondary' onClick={handleDropStar}>
                    <Star fill='currentColor' /> Thả một ngôi sao
                  </button>
                </div>
                <button type='button' className='dd-text-link' onClick={() => openScreen('home')}>
                  <Smartphone /> Xem giao diện ứng dụng <ArrowUpRight />
                </button>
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
                  Hôm nay bạn <em>thế nào?</em>
                </h2>
                <div className='dd-moods' role='group' aria-label='Tâm trạng của bạn'>
                  {moods.map((item, index) => (
                    <button
                      key={item.name}
                      type='button'
                      aria-pressed={moodIndex === index}
                      onClick={() => handleSelectMood(index)}
                    >
                      <Image unoptimized src={item.icon} alt='' />
                      <span>{item.name}</span>
                      {moodIndex === index && (
                        <i className='dd-mood-check' aria-hidden='true'>
                          <Check />
                        </i>
                      )}
                    </button>
                  ))}
                </div>
                <div className='dd-card dd-compose'>
                  <label htmlFor='dd-draft' aria-live='polite'>
                    {currentMood.prompt}
                  </label>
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
                  <div className='dd-compose-foot'>
                    <button type='button' onClick={() => handleSelectMood((moodIndex + 1) % moods.length)}>
                      <RotateCw /> Đổi gợi ý
                    </button>
                    <span>{draft.length} / 96</span>
                  </div>
                </div>
                <small id='dd-draft-info' className='dd-note-hint'>
                  Nội dung thử sẽ theo bạn đến tấm thẻ kỷ niệm ở cuối hành trình.
                </small>
                <div className='dd-actions'>
                  <button
                    type='button'
                    className='dd-primary'
                    onClick={handleDropStar}
                  >
                    <Star fill='currentColor' /> Thả sao vào giỏ
                  </button>
                  <a className='dd-secondary' href={`#${CHAPTER_ID.MEMORIES}`}>
                    <MailOpen /> Tiếp tục
                  </a>
                </div>
                <button type='button' className='dd-text-link' onClick={() => openScreen('gratitude')}>
                  Xem màn hình viết nhật kí <ArrowUpRight />
                </button>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.MEMORIES}>
            <div className='dd-wrap'>
              <div className='dd-copy'>
                <div className='dd-tag'>
                  <Flower2 /> 02 · Giỏ ký ức
                </div>
                <h2>
                  Mở giỏ, <em>gặp lại ngày cũ.</em>
                </h2>
                <div className='dd-card dd-memory-quote'>
                  <small>{currentMemory.dateLabel}</small>
                  <blockquote>“{currentMemory.sampleQuote}”</blockquote>
                </div>
                <div className='dd-cards' role='group' aria-label='Khám phá kỷ niệm'>
                  {MEMORY_CARDS.map((card, index) => (
                    <button
                      key={card.screen}
                      type='button'
                      aria-pressed={memoryIndex === index}
                      onClick={() => setMemoryIndex(index)}
                    >
                      <span>
                        <strong>{card.title}</strong>
                        <small>{card.description}</small>
                      </span>
                      <ArrowRight />
                    </button>
                  ))}
                </div>
                <div className='dd-actions'>
                  <button type='button' className='dd-primary' onClick={cycleMemory}>
                    <Shuffle /> Rút lá thư khác
                  </button>
                  <button type='button' className='dd-secondary' onClick={() => openScreen(currentMemory.screen)}>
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
                  Cất điều bạn mong vào giỏ cầu nguyện, viết tiếp diễn tiến từng ngày và giữ lại niềm vui khi được nhậm
                  lời.
                </p>
                <div className='dd-steps'>
                  {PRAYER_FLOW_STEPS.map((item, index) => (
                    <button
                      key={item.screen}
                      type='button'
                      aria-expanded={prayerStep === index}
                      onClick={() => setPrayerStep(index)}
                    >
                      <b>{item.stepLabel}</b>
                      <span>
                        <strong>{item.title}</strong>
                        {prayerStep === index && <small>{item.detail}</small>}
                      </span>
                      <ChevronDown />
                    </button>
                  ))}
                </div>
                <div className='dd-actions'>
                  <a className='dd-primary' href={`#${CHAPTER_ID.KEEPSAKE}`}>
                    Giữ cho mai sau <ArrowRight />
                  </a>
                  <button type='button' className='dd-secondary' onClick={() => openScreen(currentPrayer.screen)}>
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
                  <Star fill='currentColor' /> 04 · Lưu giữ cho mình
                </div>
                <h2>
                  Một chiếc giỏ nhỏ
                  <br />
                  <em>cho riêng bạn.</em>
                </h2>
                <div className='dd-keepsake-card' data-theme={keepsakeTheme}>
                  <div className='dd-keepsake-ribbon' aria-hidden='true' />
                  <div className='dd-keepsake-meta'>
                    <span>{currentMood.name}</span>
                    <span>{starCount} ngôi sao</span>
                  </div>
                  <blockquote>“{message}”</blockquote>
                  <div className='dd-keepsake-foot'>
                    <span>Grati Memo</span>
                    <a href={`#${CHAPTER_ID.GRATITUDE}`}>Viết lại</a>
                  </div>
                </div>
                <div className='dd-theme-row' role='group' aria-label='Màu thẻ kỷ niệm'>
                  {KEEPSAKE_THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type='button'
                      aria-pressed={keepsakeTheme === theme.id}
                      onClick={() => setKeepsakeTheme(theme.id)}
                    >
                      <span className='dd-swatch' style={{ background: theme.swatch }} aria-hidden='true' />
                      {theme.label}
                    </button>
                  ))}
                </div>
                <div className='dd-actions'>
                  <button type='button' className='dd-primary' onClick={handleSaveKeepsake} disabled={saving}>
                    <Download /> {saving ? 'Đang tạo ảnh…' : savedNotice ? 'Đã lưu thẻ!' : 'Lưu thẻ cảm tạ'}
                  </button>
                  <a className='dd-secondary' href={home}>
                    Mở Grati Memo <ArrowUpRight />
                  </a>
                </div>
                <a className='dd-text-link' href={`#${CHAPTER_ID.HERO}`}>
                  <ArrowUp /> Về đầu trang
                </a>
                {saveError && <small role='alert'>Chưa tạo được ảnh. Bạn thử nhấn lưu lại nhé.</small>}
              </div>
            </div>
          </section>
        </main>
      </div>

      <section id='dd-faq' className='dd-wrap dd-faq'>
        <div>
          <div className='dd-tag'>
            <MailOpen /> Hỏi đáp
          </div>
          <h2>
            Trước khi <em>bắt đầu.</em>
          </h2>
          <p className='dd-faq-sub'>Mọi điều nhẹ nhàng bạn cần biết về Grati Memo.</p>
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

      <footer className='dd-wrap'>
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

export default GardenJourney
