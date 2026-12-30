'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookHeart,
  Check,
  ChevronDown,
  Download,
  HandHeart,
  Images,
  Menu,
  MoonStar,
  MoveHorizontal,
  Pause,
  PenLine,
  Play,
  RotateCw,
  Sparkles,
  Sun,
  X
} from 'lucide-react'
import { moods, questions, screens, type Screen } from '../content'
import star from '../../assets/star.webp'
import lamb from '../../assets/peaceful.webp'
import { saveStar } from './keepsake'
import '../fonts.css'
import './night.css'

const stops = [
  ['moon', 'Mở đầu'],
  ['light', 'Thắp sao'],
  ['map', 'Kỷ niệm'],
  ['wish', 'Cầu nguyện'],
  ['dawn', 'Bình minh']
]
const prompts = [
  ['Hôm nay, ai đã làm bạn mỉm cười?', moods[0].note],
  ['Khi nào bạn thấy lòng mình nhẹ nhất?', moods[1].note],
  ['Điều quen thuộc nào bỗng trở nên đáng quý?', moods[2].note],
  ['Điều gì giúp bạn vượt qua một ngày dài?', moods[3].note]
]
const features = [
  ['gratitude', 'Viết điều cảm tạ', 'Ghi lại một điều nhỏ cùng cảm xúc trong ngày.', BookHeart],
  ['memory', 'Đọc lại kỷ niệm', 'Mở lại một trang cũ, nhớ về người đã ở bên bạn.', Images],
  ['journey', 'Nhìn lại cảm xúc', 'Xem tâm trạng thay đổi thế nào trong tháng.', MoonStar]
] as const
const wishes = [
  ['writer', 'Viết lời cầu nguyện', 'Bắt đầu bằng điều bạn đang nghĩ đến.'],
  ['prayer', 'Ghi thêm diễn tiến', 'Thêm vài dòng mỗi khi có điều mới.'],
  ['answer', 'Gửi lời cảm tạ', 'Khi lời nguyện được nhậm, lưu lại điều bạn biết ơn.']
] as const

export type NightState = {
  screen: Screen
  wish: Screen
  light: number
  paused: boolean
  show: (screen: Screen) => void
}
function Sky(props: NightState) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const state = useRef(props)
  useEffect(() => {
    state.current = props
  }, [props])
  useEffect(() => {
    const el = canvas.current!
    const root = el.closest<HTMLElement>('.gm-night')!
    let done = false
    let dispose: (() => void) | undefined
    import('./skyline')
      .then(({ launch }) => {
        if (done) return
        dispose = launch(root, el, () => state.current)
        root.dataset.sky = dispose ? 'live' : 'static'
      })
      .catch(() => {
        if (!done) root.dataset.sky = 'static'
      })
    return () => {
      done = true
      dispose?.()
    }
  }, [])
  return (
    <div className='na-sky'>
      <canvas ref={canvas} aria-hidden='true' />
      <div className='na-cover'>
        <Image src={lamb} loading='eager' alt='' unoptimized />
      </div>
    </div>
  )
}
function Brand() {
  return (
    <a className='na-brand' href='#moon'>
      <Image src={star} alt='' width={36} height={36} unoptimized />
      Grati Memo
    </a>
  )
}
export default function Night({ home, original }: { home: string; original: string }) {
  const [index, setIndex] = useState(0)
  const [draft, setDraft] = useState('')
  const [feature, setFeature] = useState(0)
  const [prayer, setPrayer] = useState(0)
  const [paused, setPause] = useState(false)
  const [menu, setMenu] = useState(false)
  const [preview, setPreview] = useState<Screen | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const message = draft.trim() || prompts[index][1]
  const screen = features[feature][0]
  const wish = wishes[prayer][0]
  function show(id: Screen) {
    setPreview(id)
    dialog.current?.showModal()
  }
  return (
    <div className='gm-night'>
      <div className='na-journey'>
        <header
          className='na-head'
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && menu) {
              setMenu(false)
              toggle.current?.focus()
            }
          }}
        >
          <div className='na-wide'>
            <Brand />
            <nav aria-label='Hành trình' id='na-links' data-open={menu} onClick={() => setMenu(false)}>
              {stops.slice(1).map(([id, name]) => (
                <a key={id} href={'#' + id}>
                  {name}
                </a>
              ))}
            </nav>
            <a href={home} className='na-launch'>
              Mở ứng dụng <ArrowUpRight />
            </a>
            <button
              ref={toggle}
              className='na-menu'
              aria-label='Menu'
              aria-expanded={menu}
              aria-controls='na-links'
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </header>
        <div className='na-stage'>
          <Sky screen={screen} wish={wish} light={draft.trim().length} paused={paused} show={show} />
          <aside className='na-tools'>
            <div className='na-wide'>
              <div className='na-track' role='navigation' aria-label='Chuyển cảnh'>
                {stops.map(([id, name], i) => (
                  <a key={id} aria-label={name} title={name} href={'#' + id}>
                    <span>0{i + 1}</span>
                    <i />
                  </a>
                ))}
              </div>
              <div className='na-hint'>
                <MoveHorizontal /> Kéo để xoay
              </div>
              <button
                title={paused ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động'}
                aria-label={paused ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động'}
                onClick={() => setPause(!paused)}
              >
                {paused ? <Play /> : <Pause />}
              </button>
            </div>
          </aside>
        </div>
        <main>
          <section id='moon'>
            <div className='na-wide'>
              <div className='na-text'>
                <div className='na-caption'>
                  <span /> Nhật kí cảm tạ &amp; cầu nguyện
                </div>
                <h1>
                  Gom điều nhỏ, <br />
                  <em>thắp trời sao.</em>
                </h1>
                <p>Giữ lại một điều bạn biết ơn hôm nay. Từng trang nhật kí sẽ dần thành một bầu trời của riêng bạn.</p>
                <div className='na-actions'>
                  <a className='na-primary' href='#light'>
                    <Sparkles /> Thắp sao đầu tiên
                  </a>
                  <a href='#map' className='na-link'>
                    Xem ứng dụng <ArrowDown />
                  </a>
                </div>
              </div>
            </div>
          </section>
          <section id='light'>
            <div className='na-wide'>
              <div className='na-text'>
                <div className='na-caption'>
                  <PenLine /> 01 &nbsp; Thắp sao
                </div>
                <h2>
                  Một điều <em>biết ơn.</em>
                </h2>
                <div className='na-write'>
                  <label htmlFor='na-draft' aria-live='polite'>
                    {prompts[index][0]}
                  </label>
                  <textarea
                    id='na-draft'
                    placeholder={prompts[index][1]}
                    rows={3}
                    maxLength={88}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    aria-describedby='na-local'
                  />
                  <div>
                    <button onClick={() => setIndex((index + 1) % prompts.length)}>
                      <RotateCw /> Đổi gợi ý
                    </button>
                    <span>{draft.length} / 88</span>
                  </div>
                </div>
                <small id='na-local'>Bạn đang viết thử. Nội dung sẽ mất khi tải lại trang.</small>
                <a className='na-primary' href='#map'>
                  {draft.trim() ? 'Đưa lên trời sao' : 'Dùng câu mẫu'} <ArrowRight />
                </a>
              </div>
            </div>
          </section>
          <section id='map'>
            <div className='na-wide'>
              <div className='na-text'>
                <div className='na-caption'>
                  <Sparkles /> 02 &nbsp; Kỷ niệm
                </div>
                <h2>
                  Chòm sao <em>của bạn.</em>
                </h2>
                <blockquote>
                  <span>“{message}”</span>
                  <button onClick={() => saveStar(message)} title='Lưu ảnh lời cảm tạ' aria-label='Lưu ảnh lời cảm tạ'>
                    <Download />
                  </button>
                </blockquote>
                <div className='na-options'>
                  {features.map(([id, name, detail, Icon], i) => (
                    <button key={id} aria-pressed={feature === i} onClick={() => setFeature(i)}>
                      <Icon />
                      <span>
                        {name}
                        {feature === i && <small>{detail}</small>}
                      </span>
                      {feature === i ? <Check /> : <ChevronDown />}
                    </button>
                  ))}
                </div>
                <button className='na-link' onClick={() => show(screen)}>
                  Xem màn hình <ArrowUpRight />
                </button>
              </div>
            </div>
          </section>
          <section id='wish'>
            <div className='na-wide'>
              <div className='na-text'>
                <div className='na-caption'>
                  <HandHeart /> 03 &nbsp; Cầu nguyện
                </div>
                <h2>
                  Gửi gắm <em>tâm tư.</em>
                </h2>
                <p>Đặt lời nguyện vào giỏ, dõi theo từng thay đổi và trở lại để viết lời cảm tạ.</p>
                <div className='na-options'>
                  {wishes.map(([id, name, detail], i) => (
                    <button key={id} aria-pressed={prayer === i} onClick={() => setPrayer(i)}>
                      <b>0{i + 1}</b>
                      <span>
                        {name}
                        {prayer === i && <small>{detail}</small>}
                      </span>
                      {prayer === i ? <Check /> : <ChevronDown />}
                    </button>
                  ))}
                </div>
                <button className='na-link' onClick={() => show(wish)}>
                  Xem màn hình <ArrowUpRight />
                </button>
              </div>
            </div>
          </section>
          <section id='dawn'>
            <div className='na-wide'>
              <div className='na-text'>
                <div className='na-caption'>
                  <Sun /> 04 &nbsp; Bình minh
                </div>
                <h2>
                  Ngày mới,
                  <br />
                  <em>trang mới.</em>
                </h2>
                <p>Bắt đầu bằng một dòng thôi. Ngày mai, bạn sẽ có một điều để nhớ.</p>
                <div className='na-actions'>
                  <a className='na-primary' href={home}>
                    <PenLine /> Mở Grati Memo
                  </a>
                  <a className='na-link' href='#faq-night'>
                    Hỏi đáp <ArrowDown />
                  </a>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
      <section id='faq-night' className='na-wide na-faq'>
        <div>
          <div className='na-caption'>
            <MoonStar /> Hỏi đáp
          </div>
          <h2>
            Trước khi
            <br /> <em>bắt đầu.</em>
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
      <footer className='na-wide'>
        <Brand />
        <a href={original}>Xem bản gốc</a>
        <a href={home.replace(/\/$/, '') + '/privacy'}>Quyền riêng tư</a>
        <a href={home.replace(/\/$/, '') + '/account-deletion'}>Xóa tài khoản</a>
      </footer>
      <dialog
        ref={dialog}
        onClose={() => setPreview(null)}
        onClick={(e) => {
          if (e.currentTarget === e.target) dialog.current?.close()
        }}
        aria-label='Ảnh màn hình Grati Memo'
      >
        <form method='dialog'>
          <button aria-label='Đóng ảnh'>
            <X />
          </button>
        </form>
        {preview && <Image unoptimized src={screens[preview].image} alt={screens[preview].title} />}
      </dialog>
    </div>
  )
}
