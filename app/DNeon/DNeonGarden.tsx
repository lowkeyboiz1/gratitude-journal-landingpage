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
  RotateCw,
  Shuffle,
  Smartphone,
  Star,
  X
} from 'lucide-react'
import basketImg from '../../assets/basket.webp'
import { moods, questions, type Screen } from '../content'
import '../fonts.css'
import {
  AppSpaceDeck,
  BrandLink,
  GardenAmbienceToggle,
  GratitudeViewTabs,
  KeepsakeThemePicker,
  MemoryCardList,
  MoodPicker,
  PrayerStepList,
  QuickStarterChips,
  ScreenPreviewDialog,
  SealMotifPicker
} from './components'
import {
  CHAPTER_ID,
  CHAPTER_STOPS,
  FOOTER_LINKS,
  KEEPSAKE_THEME_ID,
  MEMORY_CARDS,
  PRAYER_FLOW_STEPS,
  PREVIEW_TOUR,
  SCREEN_ID,
  SEAL_MOTIF_ID,
  SOUND_CUE,
  STAGE_STATUS,
  type KeepsakeThemeId,
  type ScreenId,
  type SealMotifId
} from './constants'
import './dneon.css'
import { saveKeepsakeCard } from './keepsake'
import type { DNeonSceneState } from './scene'
import { soundscape } from './soundscape'

const DNeonStage = (props: DNeonSceneState) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const latestState = useRef(props)

  useEffect(() => {
    latestState.current = props
  }, [props])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const root = canvas.closest<HTMLElement>('.gm-dneon')
    if (!root) return
    let disposed = false
    let cleanup: (() => void) | undefined

    import('./scene')
      .then(({ launchDNeonScene }) => {
        if (disposed) return
        cleanup = launchDNeonScene(root, canvas, () => latestState.current)
        if (!cleanup) root.dataset.dneon = STAGE_STATUS.STATIC
      })
      .catch(() => {
        if (!disposed) root.dataset.dneon = STAGE_STATUS.STATIC
      })

    return () => {
      disposed = true
      cleanup?.()
    }
  }, [])

  return (
    <div className='dn-world'>
      <Image className='dn-wait' unoptimized src={basketImg} alt='' loading='eager' fetchPriority='high' />
      <canvas ref={canvasRef} aria-hidden='true' />
    </div>
  )
}

interface DNeonGardenProps {
  readonly home: string
  readonly original: string
}

const DNeonGarden = ({ home, original }: DNeonGardenProps) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const [paused, setPaused] = useState(false)
  const [basketStars, setBasketStars] = useState(3)
  const [basketTapTick, setBasketTapTick] = useState(0)
  const [moodIndex, setMoodIndex] = useState(1)
  const [draft, setDraft] = useState('')
  const [gratitudeScreen, setGratitudeScreen] = useState<ScreenId>(SCREEN_ID.GRATITUDE)
  const [memoryIndex, setMemoryIndex] = useState(0)
  const [memoryShuffleTick, setMemoryShuffleTick] = useState(0)
  const [favoritedIds, setFavoritedIds] = useState<readonly string[]>([MEMORY_CARDS[0].id])
  const [prayerStep, setPrayerStep] = useState(2)
  const [prayerCount, setPrayerCount] = useState(1)
  const [prayerPulseTick, setPrayerPulseTick] = useState(0)
  const [keepsakeTheme, setKeepsakeTheme] = useState<KeepsakeThemeId>(KEEPSAKE_THEME_ID.HONEY)
  const [keepsakeSeal, setKeepsakeSeal] = useState<SealMotifId>(SEAL_MOTIF_ID.STAR)
  const [keepsakeBack, setKeepsakeBack] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [previewScreen, setPreviewScreen] = useState<ScreenId | null>(null)

  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const draftInputRef = useRef<HTMLTextAreaElement>(null)

  const currentMood = moods[moodIndex]
  const currentMemory = MEMORY_CARDS[memoryIndex]
  const currentPrayer = PRAYER_FLOW_STEPS[prayerStep]
  const isMemoryFavorited = favoritedIds.includes(currentMemory.id)
  const message = draft.trim() || currentMood.note
  const cleanHome = home.replace(/\/$/, '')
  const privacyHref = `${cleanHome}/privacy`
  const deletionHref = `${cleanHome}/account-deletion`
  const pauseLabel = paused ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động'

  const openScreen = (screen: Screen) => {
    setPreviewScreen(screen as ScreenId)
    dialogRef.current?.showModal()
  }

  const movePreview = (direction: number) => {
    if (!previewScreen) return
    const currentIndex = PREVIEW_TOUR.indexOf(previewScreen)
    const nextIndex = (currentIndex + direction + PREVIEW_TOUR.length) % PREVIEW_TOUR.length
    setPreviewScreen(PREVIEW_TOUR[nextIndex])
  }

  const handleBasketTap = () => {
    setBasketStars((count) => count + 1)
    setBasketTapTick((tick) => tick + 1)
    soundscape.chime(SOUND_CUE.BASKET)
  }

  const selectMemory = (index: number) => {
    setMemoryIndex(index)
    setMemoryShuffleTick((tick) => tick + 1)
    soundscape.chime(SOUND_CUE.SHUFFLE)
  }

  const cycleMemory = () => {
    setMemoryIndex((prev) => (prev + 1) % MEMORY_CARDS.length)
    setMemoryShuffleTick((tick) => tick + 1)
    soundscape.chime(SOUND_CUE.SHUFFLE)
  }

  const toggleMemoryFavorite = () => {
    setFavoritedIds((prev) =>
      prev.includes(currentMemory.id)
        ? prev.filter((id) => id !== currentMemory.id)
        : [...prev, currentMemory.id]
    )
    soundscape.chime(SOUND_CUE.BASKET)
  }

  const handlePrayerPulse = () => {
    setPrayerCount((count) => count + 1)
    setPrayerPulseTick((tick) => tick + 1)
    soundscape.chime(SOUND_CUE.PRAYER)
  }

  const toggleKeepsakeFlip = () => {
    setKeepsakeBack((prev) => !prev)
    soundscape.chime(SOUND_CUE.FLIP)
  }

  const focusDraft = () => {
    draftInputRef.current?.focus({ preventScroll: true })
  }

  const handleSaveKeepsake = async () => {
    setSaving(true)
    setSaveError(false)
    setSavedNotice(false)
    try {
      await saveKeepsakeCard(message, currentMood.name, keepsakeTheme, keepsakeSeal)
      setSavedNotice(true)
      setTimeout(() => setSavedNotice(false), 3200)
    } catch {
      setSaveError(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className='gm-dneon' data-stop='0' data-dneon={STAGE_STATUS.IDLE}>
      <div className='dn-story' data-night='false'>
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
          <div className='dn-island'>
            <BrandLink />
            <nav id='dn-nav' aria-label='Điều hướng câu chuyện' data-open={menuOpen} onClick={() => setMenuOpen(false)}>
              {CHAPTER_STOPS.slice(1).map(({ id, label }) => (
                <a key={id} href={`#${id}`}>
                  {label}
                </a>
              ))}
              <a href='#dn-faq'>Hỏi đáp</a>
            </nav>
            <a className='dn-launch' href={home}>
              Mở ứng dụng <ArrowUpRight />
            </a>
            <button
              ref={menuButtonRef}
              type='button'
              className='dn-menu'
              aria-label='Menu'
              aria-controls='dn-nav'
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
            <span className='dn-progress-rail' aria-hidden='true' />
          </div>
        </header>

        <div className='dn-stage'>
          <DNeonStage
            mood={moodIndex}
            moodLabel={currentMood.name}
            note={message}
            gratitudeScreen={gratitudeScreen}
            memoryQuote={currentMemory.sampleQuote}
            memoryDate={currentMemory.dateLabel}
            memoryMood={currentMemory.moodName}
            memoryFavorited={isMemoryFavorited}
            memoryShuffleTick={memoryShuffleTick}
            prayerScreen={currentPrayer.screen}
            prayerPulseTick={prayerPulseTick}
            basketTapTick={basketTapTick}
            keepsakeTheme={keepsakeTheme}
            keepsakeSeal={keepsakeSeal}
            keepsakeBack={keepsakeBack}
            paused={paused}
            dialogOpen={previewScreen !== null}
            draftLength={draft.trim().length}
            showScreen={openScreen}
            onBasketTapped={handleBasketTap}
            cycleMemory={cycleMemory}
            toggleKeepsakeFlip={toggleKeepsakeFlip}
            triggerPrayerPulse={handlePrayerPulse}
            focusDraft={focusDraft}
          />
          <aside className='dn-wrap dn-tools'>
            <a href={`#${CHAPTER_ID.GRATITUDE}`} className='dn-scroll'>
              <span className='dn-round'>
                <ArrowDown />
              </span>
              Cuộn để mở giỏ
            </a>

            <div className='dn-track' role='navigation' aria-label='Các chặng câu chuyện'>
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

            <div className='dn-controls-right'>
              <div className='dn-hint'>
                <MoveHorizontal /> Kéo để xoay 3D
              </div>
              <GardenAmbienceToggle />
              <button
                type='button'
                className='dn-round'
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
          <section id={CHAPTER_ID.OPENING}>
            <div className='dn-wrap'>
              <div className='dn-copy'>
                <div className='dn-tag'>
                  <Star /> Nhật kí cảm tạ &amp; cầu nguyện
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
                  Một dòng cảm tạ, một lời cầu nguyện. Cất những điều ấm áp trong ngày vào chiếc giỏ nhỏ cùng người bạn
                  cừu của Grati Memo.
                </p>
                <AppSpaceDeck />
                <div className='dn-actions'>
                  <a className='dn-primary' href={`#${CHAPTER_ID.GRATITUDE}`}>
                    <PenLine /> Mở giỏ hôm nay
                  </a>
                  <button type='button' className='dn-ghost' onClick={handleBasketTap}>
                    <Star /> Thả sao · {basketStars}
                  </button>
                  <button type='button' className='dn-link' onClick={() => openScreen(SCREEN_ID.HOME)}>
                    <Smartphone /> Xem ứng dụng
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.GRATITUDE}>
            <div className='dn-wrap'>
              <div className='dn-copy'>
                <div className='dn-tag'>
                  <Heart /> Chương 01 · Nhật kí cảm tạ
                </div>
                <h2>
                  Hôm nay bạn <em>thế nào?</em>
                </h2>
                <div className='dn-studio-card'>
                  <MoodPicker selectedIndex={moodIndex} onSelect={setMoodIndex} />
                  <div className='dn-compose'>
                    <div className='dn-compose-head'>
                      <span className='dn-item-num' aria-hidden='true'>
                        1
                      </span>
                      <label htmlFor='dn-draft' aria-live='polite'>
                        {currentMood.prompt}
                      </label>
                    </div>
                    <textarea
                      ref={draftInputRef}
                      id='dn-draft'
                      rows={2}
                      maxLength={96}
                      value={draft}
                      placeholder={currentMood.note}
                      aria-describedby='dn-draft-info'
                      onChange={(e) => setDraft(e.target.value)}
                    />
                    <div className='dn-compose-foot'>
                      <button type='button' onClick={() => setMoodIndex((prev) => (prev + 1) % moods.length)}>
                        <RotateCw /> Đổi gợi ý
                      </button>
                      <span>{draft.length} / 96</span>
                    </div>
                  </div>
                  <div className='dn-studio-meta'>
                    <QuickStarterChips currentDraft={draft} onPick={setDraft} />
                    <small id='dn-draft-info' className='dn-note-hint'>
                      Gõ thử để thấy dòng chữ xuất hiện trực tiếp trên trang sổ 3D bên cạnh.
                    </small>
                  </div>
                  <div className='dn-view-bar'>
                    <GratitudeViewTabs activeScreen={gratitudeScreen} onSelect={setGratitudeScreen} />
                    <button type='button' className='dn-link' onClick={() => openScreen(gratitudeScreen)}>
                      Xem ảnh lớn <ArrowUpRight />
                    </button>
                  </div>
                </div>
                <div className='dn-actions'>
                  <a className='dn-primary' href={`#${CHAPTER_ID.MEMORIES}`}>
                    <MailOpen /> {draft.trim() ? 'Cất vào giỏ cảm tạ' : 'Dùng câu mẫu'}
                  </a>
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.MEMORIES}>
            <div className='dn-wrap'>
              <div className='dn-copy'>
                <div className='dn-tag'>
                  <Flower2 /> Chương 02 · Giỏ ký ức
                </div>
                <h2>
                  Mở giỏ, <em>gặp lại ngày cũ.</em>
                </h2>
                <div className='dn-memory-paper'>
                  <div className='dn-memory-meta'>
                    <div>
                      <span className='dn-paper-eyebrow'>MẨU KÍ ỨC</span>
                      <strong>{currentMemory.dateLabel}</strong>
                    </div>
                    <div className='dn-memory-badges'>
                      <span className='dn-pill-soft'>{currentMemory.moodName}</span>
                      <button
                        type='button'
                        className='dn-fav-btn'
                        aria-label={isMemoryFavorited ? 'Bỏ yêu thích mẩu kí ức' : 'Yêu thích mẩu kí ức'}
                        aria-pressed={isMemoryFavorited}
                        onClick={toggleMemoryFavorite}
                      >
                        <Heart fill={isMemoryFavorited ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </div>
                  <blockquote>“{currentMemory.sampleQuote}”</blockquote>
                  <div className='dn-memory-foot'>
                    <span>{currentMemory.countLabel}</span>
                    <button type='button' className='dn-link' onClick={() => openScreen(currentMemory.screen)}>
                      Xem màn hình <ArrowUpRight />
                    </button>
                  </div>
                </div>
                <MemoryCardList selectedIndex={memoryIndex} onSelect={selectMemory} />
                <div className='dn-actions'>
                  <button type='button' className='dn-primary' onClick={cycleMemory}>
                    <Shuffle /> Rút lá thư khác
                  </button>
                  <a className='dn-link' href={`#${CHAPTER_ID.PRAYER}`}>
                    Vào khu vườn đêm <ArrowRight />
                  </a>
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.PRAYER}>
            <div className='dn-wrap'>
              <div className='dn-copy'>
                <div className='dn-tag'>
                  <HandHeart /> Chương 03 · Giỏ cầu nguyện
                </div>
                <h2>
                  Từ lời cầu nguyện <em>đến lời cảm tạ.</em>
                </h2>
                <p>
                  Đặt điều bạn mong vào giỏ cầu nguyện, ghi thêm diễn tiến mỗi ngày và cất niềm vui vào trang biết ơn
                  khi được nhậm lời.
                </p>
                <div className='dn-night-panel'>
                  <PrayerStepList activeIndex={prayerStep} onSelect={setPrayerStep} />
                </div>
                <div className='dn-actions'>
                  <button type='button' className='dn-primary' onClick={handlePrayerPulse}>
                    <Heart /> Đã cầu nguyện · {prayerCount}
                  </button>
                  <button type='button' className='dn-link' onClick={() => openScreen(currentPrayer.screen)}>
                    Xem màn hình <ArrowUpRight />
                  </button>
                  <a className='dn-link' href={`#${CHAPTER_ID.KEEPSAKE}`}>
                    Lưu giữ <ArrowRight />
                  </a>
                </div>
              </div>
            </div>
          </section>

          <section id={CHAPTER_ID.KEEPSAKE}>
            <div className='dn-wrap'>
              <div className='dn-copy'>
                <div className='dn-tag'>
                  <Star /> Chương 04 · Lưu giữ cho mình
                </div>
                <h2>
                  Một chiếc giỏ nhỏ
                  <br />
                  <em>cho riêng bạn.</em>
                </h2>
                <div className='dn-studio-card'>
                  <blockquote className='dn-final-quote'>
                    “{message}” <a href={`#${CHAPTER_ID.GRATITUDE}`}>Viết lại</a>
                  </blockquote>
                  <div className='dn-studio-group'>
                    <span className='dn-field-label'>Sắc giấy cảm tạ</span>
                    <KeepsakeThemePicker activeTheme={keepsakeTheme} onSelect={setKeepsakeTheme} />
                  </div>
                  <div className='dn-studio-group'>
                    <span className='dn-field-label'>Dấu sáp kỷ niệm</span>
                    <div className='dn-seal-row'>
                      <SealMotifPicker activeSeal={keepsakeSeal} onSelect={setKeepsakeSeal} />
                      <button type='button' className='dn-flip-btn' onClick={toggleKeepsakeFlip}>
                        <FlipHorizontal2 /> {keepsakeBack ? 'Xem lời nhắn' : 'Lật thẻ 3D'}
                      </button>
                    </div>
                  </div>
                </div>
                <div className='dn-actions'>
                  <button type='button' className='dn-primary' onClick={handleSaveKeepsake} disabled={saving}>
                    {savedNotice ? <Check /> : <Download />}
                    {saving ? 'Đang tạo ảnh…' : savedNotice ? 'Đã lưu thẻ về máy' : 'Lưu thẻ cảm tạ'}
                  </button>
                  <a className='dn-link' href={home}>
                    Mở Grati Memo <ArrowUpRight />
                  </a>
                  <a className='dn-link' href={`#${CHAPTER_ID.OPENING}`}>
                    Về đầu trang <ArrowUp />
                  </a>
                </div>
                {saveError && <small role='alert'>Chưa tạo được ảnh. Bạn thử nhấn lưu lại nhé.</small>}
              </div>
            </div>
          </section>
        </main>
      </div>

      <section id='dn-faq' className='dn-wrap dn-faq'>
        <div>
          <div className='dn-tag'>
            <MailOpen /> Hỏi đáp
          </div>
          <h2>
            Trước khi <em>bắt đầu.</em>
          </h2>
          <p>Những câu hỏi thường gặp trước khi bạn bắt đầu trang nhật kí cảm tạ đầu tiên trên Grati Memo.</p>
        </div>
        <div className='dn-faq-list'>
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

      <section className='dn-wrap dn-closing'>
        <div className='dn-invite-card'>
          <div className='dn-tag'>
            <Star /> Grati Memo
          </div>
          <h2>
            Viết một dòng nhỏ,
            <br />
            <em>giữ mãi niềm vui hôm nay.</em>
          </h2>
          <p>Bắt đầu hoàn toàn miễn phí ngay trên trình duyệt — không cần tạo tài khoản trước.</p>
          <div className='dn-actions dn-invite-actions'>
            <a className='dn-primary' href={home}>
              <PenLine /> Mở Grati Memo ngay
            </a>
            <a className='dn-link' href={`#${CHAPTER_ID.OPENING}`}>
              Trải nghiệm lại 3D <ArrowUp />
            </a>
          </div>
        </div>
      </section>

      <footer className='dn-wrap'>
        <BrandLink />
        <a href={original}>Bản gốc</a>
        {FOOTER_LINKS.map((item) => (
          <a key={item.href} href={item.href}>
            {item.label}
          </a>
        ))}
        <a href={privacyHref}>Quyền riêng tư</a>
        <a href={deletionHref}>Xóa tài khoản</a>
      </footer>

      <ScreenPreviewDialog
        dialogRef={dialogRef}
        previewScreen={previewScreen}
        onClose={() => setPreviewScreen(null)}
        onMove={movePreview}
      />
    </div>
  )
}

export default DNeonGarden
