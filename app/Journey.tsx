import type { Screen } from './content'
import { Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export type Selection = {
  note: string
  journal: Screen
  mood: number
  memory: number
  step: number
  show: (id: Screen) => void
}

const anchors = [
  ['top', 'Cảm xúc'],
  ['thanks', 'Cảm tạ'],
  ['remember', 'Kỷ niệm'],
  ['pray', 'Cầu nguyện'],
  ['tomorrow', 'Gửi ngày mai']
]

export default function Journey(props: Selection) {
  const [still, setStill] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const selected = useRef(props)
  useEffect(() => {
    selected.current = props
  }, [props])
  useEffect(() => {
    const surface = canvas.current!
    const story = surface.closest<HTMLElement>('.story')!
    const root = story.closest<HTMLElement>('.gm-landing')!
    let disposed = false
    let cleanup: (() => void) | undefined
    if (!window.WebGL2RenderingContext) return
    story.dataset.world = 'loading'
    import('./world')
      .then(({ mount }) => {
        if (disposed) return
        cleanup = mount(surface, story, root, () => selected.current)
        if (!cleanup) story.removeAttribute('data-world')
      })
      .catch(() => {
        if (!disposed) story.removeAttribute('data-world')
      })
    return () => {
      disposed = true
      cleanup?.()
      story.removeAttribute('data-world')
    }
  }, [])
  const label = still ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động'
  return (
    <div className='stage-frame' data-still={still}>
      <canvas className='world' aria-hidden='true' ref={canvas} />
      <div className='view-controls'>
        <div className='waypoints' role='navigation' aria-label='Chuyển cảnh'>
          {anchors.map(([id, title]) => (
            <a key={id} href={'#' + id} aria-label={title} title={title}>
              <span />
            </a>
          ))}
        </div>
        <button className='motion-toggle' title={label} aria-label={label} onClick={() => setStill(!still)}>
          {still ? <Play /> : <Pause />}
        </button>
      </div>
    </div>
  )
}
