'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import {
  ArrowUpRight,
  ArrowDown,
  Check,
  Download,
  ChevronRight,
  HandHeart,
  Heart,
  History,
  MailOpen,
  Menu,
  PenLine,
  Plus,
  Sparkles,
  X
} from 'lucide-react'
import { memories, moods, questions, screens, steps, type Screen } from './content'
import Journey from './Journey'
import { saveNote } from './postcard'
import star from '../assets/star.webp'
import basket from '../assets/basket.webp'
import paper from '../assets/paper.webp'
import './fonts.css'
import './landing.css'
import './journey.css'

function Brand() {
  return (
    <a href='#top' className='brand'>
      <Image src={star} alt='' width={40} height={40} />
      Grati Memo
    </a>
  )
}

function Header({ href }: { href: string }) {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false)
          toggle.current?.focus()
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <div className='wrap row'>
        <Brand />
        <nav
          id='navigation'
          className={open ? 'expanded' : ''}
          aria-label='Điều hướng chính'
          onClick={() => setOpen(false)}
        >
          <a href='#thanks'>Cảm tạ</a>
          <a href='#remember'>Kỷ niệm</a>
          <a href='#pray'>Cầu nguyện</a>
          <a href='#tomorrow'>Gửi ngày mai</a>
          <a href='#faq'>Hỏi đáp</a>
        </nav>
        <a className='open' href={href}>
          Mở ứng dụng <ArrowUpRight />
        </a>
        <button
          ref={toggle}
          className='burger'
          aria-label='Menu'
          aria-controls='navigation'
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  )
}

function Phone({ id, show }: { id: Screen; show: (id: Screen) => void }) {
  const { image, title } = screens[id]
  return (
    <button className='phone fade' aria-label={'Xem ảnh · ' + title} onClick={() => show(id)}>
      <Image unoptimized src={image} alt={title} />
    </button>
  )
}

export default function LandingPage({ appUrl }: { appUrl: string }) {
  const base = appUrl.replace(/\/+$/, '')
  const href = base + '/'
  const [mood, setMood] = useState(moods[1])
  const [draft, setDraft] = useState('')
  const note = draft.trim() || mood.note
  const [step, setStep] = useState(2)
  const [preview, setPreview] = useState<Screen | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [journal, setJournal] = useState<Screen>('gratitude')
  const [memory, setMemory] = useState(1)
  function show(id: Screen) {
    setPreview(id)
    dialog.current?.showModal()
  }
  const cta = (
    <a className='gold' href={href}>
      <PenLine />
      Bắt đầu viết
    </a>
  )
  return (
    <div className='gm-landing'>
      <div id='top'>
        <Header href={href} />
        <div className='story'>
          <Journey note={note} journal={journal} mood={moods.indexOf(mood)} step={step} memory={memory} show={show} />
          <div className='chapter opening'>
            <section className='wrap mood-center' aria-labelledby='hero-title'>
              <div className='intro'>
                <div className='eyebrow'>
                  <Heart />
                  Nhật kí cảm tạ &amp; cầu nguyện
                </div>
                <h1 id='hero-title'>
                  Hôm nay bạn{' '}
                  <em>
                    thế nào?
                    <svg aria-hidden='true' viewBox='0 0 336 24' preserveAspectRatio='none'>
                      <path d='M4 18 Q144 -4 331 10 Q260 8 199 19' />
                    </svg>
                  </em>
                </h1>
                <p>Chọn cảm xúc để tìm câu mở đầu cho trang nhật kí của bạn.</p>
              </div>
              <div className='moods' role='group' aria-label='Tâm trạng của bạn'>
                {moods.map((item) => (
                  <button key={item.name} aria-pressed={mood === item} onClick={() => setMood(item)}>
                    <Image unoptimized loading='eager' src={item.icon} alt='' />
                    <span>{item.name}</span>
                    {mood === item && (
                      <i aria-hidden='true'>
                        <Check />
                      </i>
                    )}
                  </button>
                ))}
              </div>
              <div className='suggest'>
                <div>
                  <small>
                    <Sparkles />
                    Gợi ý cho mình
                  </small>
                  <strong aria-live='polite'>
                    <span className='fade' key={mood.name}>
                      {mood.prompt}
                    </span>
                  </strong>
                </div>
                {cta}
              </div>
              <a className='explore' href='#thanks'>
                <ArrowDown /> Cuộn để mở nhật kí
              </a>
            </section>
          </div>
          <section className='thanks chapter' id='thanks'>
            <div className='wrap split'>
              <div className='fan'>
                {(['home', 'gratitude', 'journey'] as const).map((id) => (
                  <Phone id={id} key={id} show={show} />
                ))}
              </div>
              <div className='copy'>
                <div className='eyebrow'>
                  <PenLine />
                  Nhật kí cảm tạ
                </div>
                <h2>
                  Mỗi cảm xúc
                  <br />
                  <em>đều có chỗ ở đây.</em>
                </h2>
                <p>
                  Một ngày mệt mỏi vẫn có thể có người mang đến cho bạn một cốc nước. Ghi lại cả cảm xúc lẫn điều bạn
                  biết ơn.
                </p>
                <blockquote>“{mood.note}”</blockquote>
                <div className='journal-views'>
                  {(['home', 'gratitude', 'journey'] as const).map((id, i) => (
                    <button key={id} aria-pressed={journal === id} onClick={() => setJournal(id)}>
                      {['Trang chủ', 'Ghi chép', 'Cảm xúc'][i]}
                    </button>
                  ))}
                </div>
                <button className='linebtn' onClick={() => show(journal)}>
                  Xem màn hình <ArrowUpRight />
                </button>
              </div>
            </div>
          </section>
          <section id='remember' className='remember chapter'>
            <div className='wrap'>
              <div className='section-title'>
                <div className='eyebrow'>
                  <History />
                  Kỷ niệm
                </div>
                <h2>
                  Một tháng <em>của bạn.</em>
                </h2>
              </div>
              <div className='memory-grid'>
                {memories.map(([id, description], index) => (
                  <button
                    key={id}
                    data-selected={memory === index}
                    onFocus={() => setMemory(index)}
                    onPointerEnter={() => setMemory(index)}
                    onClick={() => {
                      setMemory(index)
                      show(id)
                    }}
                  >
                    <div>
                      <strong>{screens[id].title}</strong>
                      <ArrowUpRight />
                    </div>
                    <p>{description}</p>
                    <Image src={screens[id].image} unoptimized alt='' />
                  </button>
                ))}
              </div>
            </div>
          </section>
          <section id='pray' className='prayer chapter'>
            <div className='wrap split'>
              <div className='copy'>
                <div className='eyebrow'>
                  <HandHeart />
                  Nhật kí cầu nguyện
                </div>
                <h2>
                  Từ lời cầu nguyện
                  <br />
                  <em>đến lời cảm tạ.</em>
                </h2>
                <div className='steps'>
                  {steps.map(([id, title, detail], i) => (
                    <button key={id} aria-pressed={i === step} aria-controls='prayer-screen' onClick={() => setStep(i)}>
                      <span>0{i + 1}</span>
                      <span>
                        {title}
                        <small>{detail}</small>
                      </span>
                      <ChevronRight />
                    </button>
                  ))}
                </div>
              </div>
              <button className='linebtn preview-prayer' onClick={() => show(steps[step][0])}>
                Xem màn hình <ArrowUpRight />
              </button>
              <div className='prayer-stage' id='prayer-screen'>
                <Phone key={step} id={steps[step][0]} show={show} />
                <Image src={basket} alt='' className='sideBasket' width={210} height={210} />
              </div>
            </div>
          </section>
          <section className='moment chapter' id='tomorrow'>
            <div className='wrap'>
              <div className='moment-copy'>
                <div className='eyebrow'>
                  <MailOpen />
                  Lá thư nhỏ
                </div>
                <h2>
                  Một lời gửi
                  <br />
                  <em>ngày mai.</em>
                </h2>
                <p>Mai này, khi đọc lại, bạn muốn nhớ điều gì nhất về hôm nay?</p>
                <div className='note-editor'>
                  <label htmlFor='tomorrow-note'>
                    <PenLine />
                    Viết thử một dòng
                  </label>
                  <textarea
                    id='tomorrow-note'
                    value={draft}
                    maxLength={72}
                    rows={2}
                    placeholder={mood.note}
                    aria-describedby='draft-info'
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <small id='draft-info'>
                    Bản nháp sẽ mất khi tải lại trang.<span>{draft.length}/72</span>
                  </small>
                </div>
                <button className='gold' onClick={() => saveNote(note)}>
                  <Download />
                  Lưu ảnh lá thư
                </button>
                <a className='linebtn' href={href}>
                  Mở ứng dụng <ArrowUpRight />
                </a>
              </div>
              <Image src={paper} alt='' width={340} />
            </div>
          </section>
        </div>
      </div>
      <main>
        <section id='faq' className='faq block'>
          <div className='wrap'>
            <div>
              <div className='eyebrow'>
                <MailOpen />
                Hỏi đáp
              </div>
              <h2>
                Trước khi
                <br />
                <em>bắt đầu.</em>
              </h2>
            </div>
            <div>
              {questions.map(([question, answer]) => (
                <details key={question}>
                  <summary>
                    {question}
                    <Plus />
                  </summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <section className='closing'>
          <div className='wrap'>
            <h2>
              Viết vài dòng
              <br />
              <em>cho chính mình.</em>
            </h2>
            {cta}
          </div>
        </section>
      </main>
      <footer>
        <div className='wrap row'>
          <Brand />
          <a href={base + '/privacy'}>Quyền riêng tư</a>
          <a href={base + '/account-deletion'}>Xóa tài khoản</a>
        </div>
      </footer>
      <dialog
        aria-labelledby='screen-label'
        ref={dialog}
        onClose={() => setPreview(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close()
        }}
      >
        <form method='dialog'>
          <button aria-label='Đóng ảnh'>
            <X />
          </button>
        </form>
        {preview && <Image src={screens[preview].image} unoptimized alt={screens[preview].title} />}
        <p id='screen-label'>{preview && screens[preview].title}</p>
      </dialog>
    </div>
  )
}
