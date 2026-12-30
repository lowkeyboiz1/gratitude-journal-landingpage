import * as T from 'three'
import { group, models } from '../models'
import { aircraft, type Kit } from './pilot'
import { envelope, post } from './letters'
import { beacon } from './beacon'
import type { FlightState } from './AirMail'

const {sin,cos,PI}=Math
const {smoothstep:ease,clamp,damp}=T.MathUtils

function breeze(stage:T.Group,kit:Kit) {
  const notes = [[2.18,1.69,.156,-.39],[-1.44,2.24,.131,.28],[-2.51,-1.24,.078,.418]].map(([x,y,size,angle])=>{
    const {mail}=envelope(stage,kit)
    mail.scale.setScalar(size)
    return {mail,x,y,angle}
  })
  const birds=[[-2.4,1.39,.104],[-2.82,1.79,.144],[1.83,2.38,.095]].map(([x,y,s])=>{
    const bird=group(stage)
    bird.scale.setScalar(s)
    const wings=[-1,1].map(side=>{
      const wing=group(bird)
      kit.cord(wing,'#397093',[[0,0,0],[side*.241,.294,-.047],[side*.583,.379,-.067],[side,.399,-.226]],.059)
      return wing
    })
    return {bird,wings,x,y}
  })
  return (p:number,t:number)=>{
    const departure=ease(p,0,.74), arrival=ease(p,3.36,4)
    const hidden=departure-arrival
    notes.forEach(({mail,x,y,angle},i)=>{
      mail.visible=hidden<1
      if(!mail.visible)return
      mail.position.set(x+.099*sin(.949*t+i)+Math.sign(x)*hidden*6,y+.126*cos(.972*t+i*2)+hidden*3,-.56)
      mail.rotation.set(.06+.142*sin(t+i),-.23+.36*sin(.72*t+2*i),angle+.076*sin(1.22*t+i)+hidden)
    })
    birds.forEach(({bird,x,y,wings},i)=>{
      bird.position.set(x+.497*cos(.294*t+i)+.23*sin(p*1.55), y+.148*sin(.63*t+i)+.111*cos(4*p+i),-2)
      wings.forEach((wing,j)=>wing.rotation.z=(j?1:-1)*(.324*sin(2.8*t+.6*i)-.217))
    })
  }
}

export function launch(canvas:HTMLCanvasElement,read:()=>FlightState) {
  const root=canvas.closest<HTMLElement>('.gm-air')!
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  if (!context) return
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true})
  renderer.setClearColor(0x000000,0)
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(31,1,.08,98)
  const kit=models()
  const sun=new T.DirectionalLight(0xffefcf,2.32)
  const edge=new T.DirectionalLight(0xffecd8,2.07)
  sun.position.set(-5,8,4);edge.position.set(6,3,-4)
  scene.add(sun,edge,new T.HemisphereLight(0xfff8f4,0xb4c8ef,1.91))
  const stage=group(scene)
  const {plane,update}=aircraft(stage,kit)
  const {island,glow,shine}=beacon(stage,kit)
  let dirty=true
  const letters=post(stage,kit,()=>{dirty=true})
  const float=breeze(stage,kit)
  const stops=Array.from(root.querySelectorAll<HTMLElement>('main section'))
  const links=root.querySelectorAll<HTMLAnchorElement>('.air-route a,header nav a')
  const sky=root.querySelector<HTMLElement>('.air-sky')!
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const stack=matchMedia('(max-width: 760px) and (orientation: portrait), (max-width: 620px)')
  let w=0,h=0,vh=0,mobile=false
  let heights:number[]=[], marks:number[]=[]
  let lost=false, visible=true
  const observer=new ResizeObserver(measure)
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;dirty=true},{root})
  function measure(){
    w=canvas.clientWidth;h=canvas.clientHeight;vh=root.clientHeight
    if(!w||!h)return
    mobile=stack.matches
    const dpr=Math.min(devicePixelRatio,mobile?2:1.55,Math.sqrt(1970000/(w*h)))
    if(canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr))renderer.setDrawingBufferSize(w,h,dpr)
    const top=root.getBoundingClientRect().top
    heights=stops.map(s=>s.offsetHeight)
    marks=stops.map(s=>s.getBoundingClientRect().top-top+root.scrollTop-(mobile?h:0))
    dirty=true
  }
  let dx=0,dy=0,twist=0,tx=0,ty=0,spin=0,press:{x:number;y:number}|undefined
  function start(e:PointerEvent){
    if(e.button!==0||!e.isPrimary)return
    press={x:e.clientX,y:e.clientY}
    canvas.setPointerCapture(e.pointerId)
  }
  function move(e:PointerEvent){
    if(!e.isPrimary||read().pause||reduced.matches)return
    if(press)twist=Math.tanh((e.clientX-press.x)*(mobile?.008:.004))*1.251
    if(e.pointerType==='mouse'){
      tx=e.clientX/w-.5
      ty=clamp(e.clientY/h-.5,-.5,.5)
    }
  }
  function release(){press=undefined;twist=0}
  function reset(){tx=ty=0}
  function tap(e:PointerEvent) {
    if(!press||Math.hypot(e.clientX-press.x,e.clientY-press.y)>6)return
    if(current===3)read().flip()
    else if(current===1)root.querySelector('textarea')?.focus({preventScroll:true})
    else if(current===2)read().preview()
    else tapped=time
    dirty=true
  }
  function contextLost(){lost=true;root.dataset.flight='off'}
  function restore(){lost=false;measure()}
  observer.observe(root)
  observer.observe(canvas)
  stops.forEach(s=>observer.observe(s))
  intersection.observe(canvas)
  measure()
  canvas.addEventListener('webglcontextlost',contextLost)
  canvas.addEventListener('webglcontextrestored',restore)
  canvas.addEventListener('pointerdown',start)
  canvas.addEventListener('pointerup',tap)
  canvas.addEventListener('lostpointercapture',release)
  root.addEventListener('pointermove',move)
  root.addEventListener('pointerleave',reset)

  let lastScroll=-1, position=-1,last=0, frame=0, time=0, lastMove=0, current=-1,tapped=-10, turn=0
  let previous:FlightState|undefined, previousStill=false
  function draw(now:number){
    frame=requestAnimationFrame(draw)
    const state=read()
    if(lost||!visible||document.hidden||state.dialog||!h||!w)return
    const scroll=root.scrollTop,still=state.pause||reduced.matches
    const dt=Math.min((now-last)*.001,.058)
    const scrolling=lastScroll!==scroll||dirty||previousStill!==still
    if(scrolling||previous!==state||press)lastMove=now
    else if(still || (now-lastMove>760&&dt<.031&&Math.abs(tx-dx)+Math.abs(ty-dy)<.002))return
    last=now
    previous=state
    previousStill=still
    lastScroll=scroll
    dirty=false
    // Anchor progress to the measured positions, including sections that grow
    // when the virtual keyboard opens or the visitor uses a larger font.
    let target=0
    for(let i=1;i<marks.length;i++)target+=ease(scroll,marks[i-1]+(marks[i]-marks[i-1])*.046,marks[i]-(marks[i]-marks[i-1])*.06)
    if(scrolling&&!mobile){
      stops.forEach((section,i)=>{
        const delta=marks[i]-scroll
        const gap=clamp((delta>0?delta:Math.min(0,delta+heights[i]-vh))/vh,-1,1)
        section.style.setProperty('--opacity',String(1-ease(Math.abs(gap),.145,.488)))
        section.style.setProperty('--lag',still?'0px':-gap*.53*vh+'px')
        section.style.setProperty('--input',Math.abs(gap)<.466?'auto':'none')
      })
    }
    if(still){
      if(scrolling||position<0)position=Math.round(target)
      turn=Number(state.back)
    }else{
      time+=dt
      dx=damp(dx,tx,7,dt);dy=damp(dy,ty,7,dt)
      spin=damp(spin,twist,press?17:8,dt)
      turn=damp(turn,Number(state.back),8,dt)
      position=position<0?target:damp(clamp(position,target-.17,target+.17),target,18,dt)
    }
    const p=position,t=time
    if(current!==Math.round(p)){
      current=Math.round(p)
      root.dataset.stop=String(current)
      for(const a of links)a.setAttribute('aria-current',a.hash==='#'+stops[current].id?'step':'false')
    }
    const shift=cos(PI*p)
    const focus=mobile?.5:.5+Math.min(.213,362/w)*shift
    const pan=sin(PI*p)
    const field=mobile?Math.max(7.31,6.87*h/w):Math.max(6.95,12.03*h/w)
    const distance=(field/(2*Math.tan(15.5*PI/180)))*(1-.097*pan*pan)
    const yaw=-spin+.223*pan-.162*dx
    const pitch=.136+.119*pan+dy*.126+.061*ease(p,1.1,2)*(1-ease(p,2,2.77))
    camera.position.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(distance)
    camera.lookAt(0,0,0)
    camera.setViewOffset(w,h,w*(.5-focus),mobile?-19:-.005*h,w,h)
    stage.rotation.z=.048*pan
    const out=ease(p,0,.894),land=ease(p,3.09,4)
    const islandIn=ease(p,1.138,1.966),islandOut=ease(p,2.083,2.924)
    const flyby=out-land
    const pulse=still?0:sin(PI*clamp((time-tapped)*.865,0,1))
    plane.visible=flyby<1
    if(plane.visible){
      const dir=p<2?1:-1
      plane.position.set(.221*dir-dir*flyby*8.9,-.396+sin(t*1.38)*.087+flyby*5.117+.221*pulse,-2.96*flyby)
      plane.rotation.order='ZXY'
      plane.rotation.set(-.067-.121*sin(flyby*PI)+.034*cos(t*1.36),dir*(-.893+.074*cos(t*.66)-.662*flyby),dir*(-.134+.046*cos(t*1.38)+.467*flyby-.177*pulse))
      update(t,dir,dx,dy,pulse)
    }
    island.visible=islandIn>0&&islandOut<1
    if(island.visible){
      const travel=1-islandIn+islandOut
      island.scale.setScalar(.88);island.position.set((1-islandIn)*1.31+islandOut*2,-.405+sin(t*1.2)*.069-travel*6,-.25-3*travel)
      island.rotation.y=-.41-.713*(1-islandIn)+.75*islandOut+.12*cos(.69*t)
      shine(t,state.prayer)
    }
    float(p,t)
    letters.update(p,t,state.message,state.stamp,turn)
    if(scrolling||Math.abs(p-target)>.00018||still){
      sky.style.setProperty('--evening',String(ease(p,1.08,2.997)))
      sky.style.setProperty('--pan',(-shift*2.12)+'%')
      sky.style.setProperty('--rise',(-Math.abs(pan)*3.3)+'%')
      sky.style.setProperty('--side',focus*100+'%')
      sky.style.setProperty('--trail',String(1-ease(p,.05,.57)+ease(p,3.56,4)))
    }
    renderer.render(scene,camera)
    if(root.dataset.flight!=='live')root.dataset.flight='live'
  }
  frame=requestAnimationFrame(draw)
  return ()=>{
    cancelAnimationFrame(frame)
    observer.disconnect();intersection.disconnect()
    root.removeEventListener('pointermove',move)
    root.removeEventListener('pointerleave',reset)
    canvas.removeEventListener('pointerdown',start)
    canvas.removeEventListener('pointerup',tap)
    canvas.removeEventListener('lostpointercapture',release)
    canvas.removeEventListener('webglcontextlost',contextLost)
    canvas.removeEventListener('webglcontextrestored',restore)
    const objects=new Set<T.BufferGeometry|T.Material>()
    scene.traverse(obj=>{
      if(obj instanceof T.Mesh||obj instanceof T.Sprite){
        objects.add(obj.geometry);objects.add(obj.material)
      }
    })
    objects.forEach(o=>o.dispose())
    letters.dispose();glow.dispose();kit.fibers.dispose()
    renderer.dispose()
  }
}
