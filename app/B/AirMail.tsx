'use client'

import Image from 'next/image'
import {useEffect,useRef,useState} from 'react'
import {ArrowDown,ArrowRight,ArrowUp,ArrowUpRight,Check,ChevronDown,ChevronRight,Download,FlipHorizontal2,Flower2,Heart,Mail,Menu,Pause,Plane,Play,RotateCw,Send,Smartphone,Star,Volume2,VolumeX,X} from 'lucide-react'
import {moods,questions,screens,steps,type Screen} from '../content'
import star from '../../assets/star.webp'
import pilot from '../../assets/happy.webp'
import coast from './coast.webp'
import dusk from './dusk.webp'
import {savePostcard} from './postcard'
import '../fonts.css'
import './air.css'

const journey=[['flight','Cất cánh'],['letter','Viết thư'],['beacon','Cầu nguyện'],['postcard','Bưu thiếp'],['return','Trở về']]
const tour:Screen[]=['home','gratitude','journey','memory','writer','basket','prayer','answer']
const stamps=[['Trái tim',Heart],['Ngôi sao',Star],['Bông hoa',Flower2]] as const
export type FlightState={
  message:string
  pause:boolean
  stamp:number
  back:boolean
  prayer:number
  flip:()=>void
  preview:()=>void
  dialog:boolean
}

function Flight(props:FlightState) {
  const ref=useRef<HTMLCanvasElement>(null)
  const state=useRef(props)
  useEffect(()=>{state.current=props},[props])
  useEffect(()=>{
    const canvas=ref.current!
    let disposed=false,stop:(()=>void)|undefined
    import('./flight').then(({launch})=>{
      if(!disposed)stop=launch(canvas,()=>state.current)
    }).catch(()=>{canvas.hidden=true})
    return ()=>{disposed=true;stop?.()}
  },[])
  return <div className='air-sky'>
    <div className='air-horizon'>
      <Image unoptimized src={coast} alt='' loading='eager' fetchPriority='high'/>
      <Image unoptimized src={dusk} alt='' loading='eager'/>
    </div>
    <div className='air-mist'/>
    <svg className='air-trail' viewBox='0 0 630 490' fill='none' aria-hidden='true'>
      <path d='M710 205C645 184 572 275 544 199C512 114 623 141 573 234C529 315 409 211 410 154M343 335C349 450 129 443 119 354C113 290 216 359 98 396C75 404 41 404 7 390' stroke='white' strokeLinecap='round' strokeDasharray='7 9' strokeWidth='2.5'/>
    </svg>
    <Image className='air-wait' unoptimized src={pilot} alt=''/>
    <canvas ref={ref} aria-hidden='true'/>
  </div>
}

function Surf(){
  const audio=useRef<AudioContext|null>(null)
  const [on,setOn]=useState(false)
  useEffect(()=>{
    const stop=()=>{ if(document.hidden&&audio.current){void audio.current.suspend();setOn(false)} }
    document.addEventListener('visibilitychange',stop)
    return ()=>{document.removeEventListener('visibilitychange',stop);void audio.current?.close()}
  },[])
  async function toggle(){
    if(!audio.current){
      const ctx=new AudioContext()
      audio.current=ctx
      // Loop filtered noise with a tide envelope. No media download or autoplay.
      const buffer=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate)
      const values=buffer.getChannelData(0)
      for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1
      const noise=ctx.createBufferSource()
      noise.buffer=buffer;noise.loop=true
      const filter=ctx.createBiquadFilter()
      filter.type='lowpass';filter.frequency.value=680
      const amp=ctx.createGain()
      amp.gain.value=.102
      const lfo=ctx.createOscillator()
      lfo.frequency.value=.118
      const swell=ctx.createGain()
      swell.gain.value=.062
      lfo.connect(swell).connect(amp.gain)
      noise.connect(filter).connect(amp).connect(ctx.destination)
      lfo.start();noise.start()
    }
    if(on)await audio.current.suspend()
    else await audio.current.resume()
    setOn(!on)
  }
  const label=on?'Tắt tiếng sóng':'Bật tiếng sóng'
  return <button className='air-round' aria-label={label} title={label} onClick={toggle}>{on?<Volume2/>:<VolumeX/>}</button>
}

function Brand() {
  return <a className='air-brand' href='#flight'><Image unoptimized width={42} height={42} src={star} alt=''/>Grati Memo</a>
}

export default function AirMail({home,original}:{home:string;original:string}) {
  const [menu,setMenu]=useState(false)
  const [pause,setPause]=useState(false)
  const [index,setIndex]=useState(0)
  const [draft,setDraft]=useState('')
  const [prayer,setPrayer]=useState(0)
  const [stamp,setStamp]=useState(0)
  const [back,setBack]=useState(false)
  const [saving,setSaving]=useState(false)
  const [failed,setFailed]=useState(false)
  const [photo,setPhoto]=useState<Screen|null>(null)
  const menuButton=useRef<HTMLButtonElement>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  const message=draft.trim()||moods[index].note
  const flip=()=>setBack(value=>!value)
  function show(id:Screen) {
    setPhoto(id)
    dialog.current?.showModal()
  }
  function movePhoto(dir:number) {
    if(photo)setPhoto(tour[(tour.indexOf(photo)+dir+tour.length)%tour.length])
  }
  async function save(){
    setSaving(true);setFailed(false)
    try{await savePostcard(message,stamp)}
    catch{setFailed(true)}
    finally{setSaving(false)}
  }
  const pauseLabel=pause?'Tiếp tục chuyển động':'Tạm dừng chuyển động'
  return <div className='gm-air'>
    <div className='air-story'>
      <header onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setMenu(false)}}
        onKeyDown={e=>{if(e.key==='Escape'&&menu){setMenu(false);menuButton.current?.focus()}}}>
        <div className='air-wrap'>
          <Brand/>
          <nav id='air-nav' aria-label='Điểm dừng' data-open={menu} onClick={()=>setMenu(false)}>
            {journey.slice(1,4).map(([id,title])=><a href={'#'+id} key={id}>{title}</a>)}
            <a href='#air-faq'>Hỏi đáp</a>
          </nav>
          <a className='air-launch' href={home}>Mở ứng dụng <ArrowUpRight/></a>
          <button className='air-menu' ref={menuButton} aria-label='Menu' aria-controls='air-nav' aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>
        </div>
      </header>
      <div className='air-stage'>
        <Flight message={message} pause={pause} stamp={stamp} prayer={prayer} back={back} flip={flip} dialog={!!photo} preview={()=>show(steps[prayer][0])}/>
        <aside className='air-wrap air-tools'>
          <a href='#letter' className='air-scroll'><span className='air-round'><ArrowDown/></span>Cuộn để bay</a>
          <div className='air-route' aria-label='Chuyển cảnh' role='navigation'>
            {journey.map(([id,title])=><a href={'#'+id} key={id} aria-label={title} title={title}><span/><Plane/></a>)}
          </div>
          <div className='air-sound'><Surf/><button className='air-round' aria-label={pauseLabel} title={pauseLabel} onClick={()=>setPause(!pause)}>{pause?<Play/>:<Pause/>}</button></div>
        </aside>
      </div>
      <main>
        <section id='flight'>
          <div className='air-wrap'>
            <div className='air-copy'>
              <div className='air-tag'><i/>Nhật kí cảm tạ &amp; cầu nguyện</div>
              <h1>Gửi hôm nay<br/><em>cho mai sau.<svg aria-hidden='true' viewBox='0 0 266 19'><path d='M1 16Q114 -7 263 10Q134 5 61 17Q111 6 198 8Q107 5 1 16' fill='currentColor'/></svg></em></h1>
              <p>Viết một điều bạn biết ơn. Để một ngày nhìn lại, bạn vẫn nhớ hôm nay đã đẹp thế nào.</p>
              <div className='air-actions'>
                <a href='#letter' className='air-primary'><Send/>Viết một lá thư</a>
                <button onClick={()=>show('home')} className='air-link'><Smartphone/>Xem ứng dụng</button>
              </div>
            </div>
          </div>
        </section>
        <section id='letter'>
          <div className='air-wrap'>
            <div className='air-copy'>
              <div className='air-tag'><i/>01 &nbsp; Thư cảm tạ</div>
              <h2>Gửi <em>chính mình.</em></h2>
              <div className='air-compose'>
                <label htmlFor='air-message' aria-live='polite'>{moods[index].prompt}</label>
                <textarea rows={3} id='air-message' value={draft} placeholder={moods[index].note} maxLength={96} onChange={e=>setDraft(e.target.value)} aria-describedby='air-local'/>
                <div><button onClick={()=>setIndex((index+1)%4)}><RotateCw/>Đổi gợi ý</button><span>{draft.length} / 96</span></div>
              </div>
              <small id='air-local'>Thư viết thử chỉ ở đây và sẽ mất khi tải lại trang.</small>
              <div className='air-actions'>
                <a className='air-primary' href='#beacon'><Mail/>{draft.trim()?'Gấp thư lại':'Dùng câu mẫu'}</a>
                <button className='air-link' onClick={()=>show('gratitude')}>Xem nhật kí <ArrowUpRight/></button>
              </div>
            </div>
          </div>
        </section>
        <section id='beacon'>
          <div className='air-wrap'>
            <div className='air-copy'>
              <div className='air-tag'><i/>02 &nbsp; Đảo cầu nguyện</div>
              <h2>Giữ một <em>lời nguyện.</em></h2>
              <p>Mỗi lời cầu nguyện có một câu chuyện. Trong Grati Memo, bạn có thể viết tiếp từng ngày.</p>
              <div className='air-prayer'>
                {steps.map(([id,name,text],i)=><button key={id} onClick={()=>setPrayer(i)} aria-expanded={prayer===i}>
                  <b>0{i+1}</b><span>{name}{prayer===i&&<small>{text}</small>}</span><ChevronDown/>
                </button>)}
              </div>
              <div className='air-actions'>
                <a className='air-primary' href='#postcard'>Nhận bưu thiếp <ArrowRight/></a>
                <button className='air-link' onClick={()=>show(steps[prayer][0])}>Xem minh họa <ArrowUpRight/></button>
              </div>
            </div>
          </div>
        </section>
        <section id='postcard'>
          <div className='air-wrap'>
            <div className='air-copy'>
              <div className='air-tag'><i/>03 &nbsp; Bưu thiếp</div>
              <h2>Thư <em>đến rồi!</em></h2>
              <p>{draft.trim()?'Điều bạn vừa viết đã thành một tấm bưu thiếp.':'Đây là bưu thiếp từ lá thư mẫu.'} Chọn một con tem và lưu cả hai mặt về máy.</p>
              <blockquote>“{message}” <a href='#letter'>Sửa thư</a></blockquote>
              <div className='air-stamps' role='group' aria-label='Chọn tem'>
                {stamps.map(([title,Icon],i)=><button key={title} aria-label={title} title={title} aria-pressed={stamp===i} onClick={()=>setStamp(i)}>
                  <Icon fill='currentColor'/>{stamp===i&&<Check/>}
                </button>)}
                <button onClick={flip} className='air-link'><FlipHorizontal2/>{back?'Xem lời nhắn':'Lật thiếp'}</button>
              </div>
              <div className='air-actions'>
                <button className='air-primary' onClick={save} disabled={saving}><Download/>{saving?'Đang tạo ảnh…':'Lưu bưu thiếp'}</button>
                <a className='air-link' href='#return'>Bay tiếp <ArrowDown/></a>
              </div>
              {failed&&<small role='alert'>Chưa tạo được ảnh. Bạn thử lưu lại nhé.</small>}
            </div>
          </div>
        </section>
        <section id='return'>
          <div className='air-wrap'>
            <div className='air-copy'>
              <div className='air-tag'><i/>04 &nbsp; Trở về</div>
              <h2>Hẹn bạn<br/><em>ngày mai.</em></h2>
              <p>Có những điều chỉ cần một dòng để nhớ. Mở Grati Memo và viết trang nhật kí đầu tiên của bạn.</p>
              <div className='air-actions'>
                <a className='air-primary' href={home}>Mở Grati Memo <ArrowUpRight/></a>
                <a className='air-link' href='#flight'>Bay lại từ đầu <ArrowUp/></a>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
    <section id='air-faq' className='air-wrap'>
      <div><div className='air-tag'><i/>Hỏi đáp</div><h2>Bạn muốn<br/><em>biết thêm?</em></h2></div>
      <div>{questions.map(([q,a])=><details key={q}><summary>{q}<ChevronDown/></summary><p>{a}</p></details>)}</div>
    </section>
    <footer className='air-wrap'>
      <Brand/><a href={original}>Bản gốc</a><a href='/A'>Bản A</a>
      <a href={home.replace(/\/$/,'')+'/privacy'}>Quyền riêng tư</a>
      <a href={home.replace(/\/$/,'')+'/account-deletion'}>Xóa tài khoản</a>
    </footer>
    <dialog ref={dialog} onClose={()=>setPhoto(null)} onClick={e=>{if(e.currentTarget===e.target)dialog.current?.close()}} aria-label='Xem trước Grati Memo' onKeyDown={e=>{if(e.key==='ArrowLeft')movePhoto(-1);if(e.key==='ArrowRight')movePhoto(1)}}>
      {photo&&<div className='air-preview'>
        <div><strong>{screens[photo].title}</strong><button aria-label='Đóng' onClick={()=>dialog.current?.close()}><X/></button></div>
        <Image unoptimized src={screens[photo].image} alt={screens[photo].title}/>
        <div><button aria-label='Ảnh trước' onClick={()=>movePhoto(-1)}><ChevronRight/></button>{tour.indexOf(photo)+1} / {tour.length}<button aria-label='Ảnh tiếp' onClick={()=>movePhoto(1)}><ChevronRight/></button></div>
      </div>}
    </dialog>
  </div>
}
