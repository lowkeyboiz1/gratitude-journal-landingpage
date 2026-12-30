import * as T from 'three'
import { group, type models } from '../models'
import { batch } from '../batch'

export type Kit = ReturnType<typeof models>
const { sin, cos, PI } = Math
const red = '#ed3923', ivory = '#fff2c9', navy = '#27354a', brass = '#ffb337', blue = '#05609b'
const white = new T.Color(ivory), vermilion = new T.Color(red)

// Each continuous airfoil has a rounded leading edge, slender trailing edge
// and a pair of inlaid cream bands. Double up the seam rings for crisp paint.
function wing(side: number) {
  const pos: number[] = [], rgb: number[] = [], faces: number[] = []
  const steps = [0, .6, 1, 1.4, 2, 2.35, 2.351, 2.5, 2.501, 2.65, 2.651, 3, 3.001, 3.09, 3.15, 3.22, 3.27, 3.3, 3.32, 3.325]
  const n = 28
  steps.forEach((x,i) => {
    const end = Math.sqrt(Math.max(0,1 - (Math.max(0,x - 3.01)/.315)**2))
    const width = (.718 - .026*x)*end
    const paint = (x > 2.35 && x <= 2.5) || (x>2.65 && x<=3) ? white : vermilion
    for(let j=0;j<n;j++){
      const u = j*2*PI/n
      pos.push(x*side, -.24+.066*x + end*(.103*sin(u)*(1+.36*cos(u))+.022*sin(u)**2), .61-.095*x + width*cos(u))
      const occlusion= .57+.43*T.MathUtils.smoothstep(x,.63,1.48)
      rgb.push(paint.r*occlusion,paint.g*occlusion,paint.b*occlusion)
      if (!i) continue
      const a = i*n+j, b = i*n+(j+1)%n
      if(side === 1) faces.push(a-n,a,b,b,b-n,a-n)
      else faces.push(a-n,b,a,a-n,b-n,b)
    }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}

function pilot(parent:T.Group, kit:Kit) {
  const { ball,cord }=kit
  const doll=group(parent,0,.856,-.177)
  doll.scale.setScalar(.516)
  const act=kit.lamb(doll,(head,body)=>{
    body.scale.set(.81,.94,.83)
    // Leather aviator hood with lifted, brass-rimmed blue glass goggles.
    const cap=group(head,0,.855,-.19)
    cap.rotation.z=-.086
    ball(cap,'#80402b',0,0,0,1.464,.986,1.333)
    ball(cap,'#4f2c28',0,.25,.066,1.473,.282,1.299)
    for (const side of [-1,1]) {
      ball(cap,'#9d5234',side*1.276,-.332,.127,.222,.451,.48)
      ball(cap,brass,side*1.462,-.248,.163,.056,.147,.164)
      const x=.535*side
      const g=group(cap,x,.291,1.296)
      g.rotation.set(-.295,side*.366,0)
      ball(g,'#522e24',0,0,-.055,.537,.478,.215)
      ball(g,brass,0,0,.02,.486,.43,.212)
      ball(g,'#562e25',0,0,.094,.401,.349,.175)
      ball(g,'#185577',0,0,.133,.372,.317,.17)
      ball(g,'#50b3cb',-.025,.045,.188,.324,.242,.109)
      ball(g,'#ecffff',-.107,.149,.269,.105,.034,.016).rotation.z=.48
      ball(g,'#fff8da',-.221,.057,.266,.031)
      batch(g)
    }
    cord(cap,brass,[[-.21,.284,1.461],[0,.315,1.514],[.21,.284,1.461]],.058)
    ball(body,blue,0,1.394,.079,1.128,.246,.998)
    ball(body,'#228cbe',0,1.555,.09,1.05,.176,.927)
    head.scale.set(1.22,1.06,1.197)
    batch(cap)
  })
  const tails=[0,1].map(i=>{
    const g=new T.PlaneGeometry(1,1,30,3)
    const m=new T.Mesh(g,new T.MeshStandardMaterial({color:i?blue:'#1687c9',side:T.DoubleSide,roughness:.82}))
    parent.add(m)
    return g
  })
  return (time:number, dir:number, lookX:number, lookY:number, wave:number)=>{
    doll.rotation.y=.49*dir
    act(time,wave>.12?0:2,.29,lookX,lookY,wave)
    tails.forEach((g,i)=>{
      const p=g.attributes.position
      for (let j=0;j<p.count;j++) {
        const u=g.attributes.uv.getX(j), v=g.attributes.uv.getY(j)-.5
        const phase=8*u-5*time+i
        p.setXYZ(j,.18*dir + .153*u*sin(phase),.96+u*(i?.38:.89)+.149*u*sin(phase)+v*(i?.184:.253),-.46-u*(i?1.42:1.91)+.114*v)
      }
      p.needsUpdate=true
      g.computeVertexNormals()
    })
  }
}

export function aircraft(stage:T.Group, kit:Kit){
  const {ball,cord,box,star}=kit
  const plane=group(stage), shell=group(plane)
  function hull(color:string,profile:number[][]) {
    const lathe = new T.LatheGeometry(profile.map(([z,r])=>new T.Vector2(r,z)),56)
    const part=new T.Mesh(lathe,new T.MeshStandardMaterial({color,roughness:.38}))
    part.rotation.x=PI/2
    shell.add(part)
    return part
  }
  hull(red,[[-2.64,0],[-2.61,.095],[-2.54,.16],[-2.2,.221],[-1.75,.302],[-1.26,.431],[-.65,.583],[-.1,.705],[.32,.759],[.8,.764],[1.24,.743],[1.34,.704],[1.34,0]])
  hull(ivory,[[1.075,.758],[1.307,.748],[1.344,.713]])
  hull('#ad2319',[[1.307,.739],[1.336,.777],[1.386,.783]])
  hull(red,[[1.341,.779],[1.45,.79],[1.558,.777],[1.61,.754],[1.649,.703],[1.652,.595],[1.624,.557],[1.568,.54]])
  hull(navy,[[1.56,0],[1.59,.58]]) // radial engine
  ball(shell,navy,0,0,1.589,.571,.571,.058)
  for(let i=0;i<12;i++){
    const a=i*PI/6
    box(shell,'#536074',.413*cos(a),.413*sin(a),1.639,.196,.084,.056,.026).rotation.z=a
    ball(shell,'#ffb39a',.671*cos(a),.671*sin(a),1.644,.024)
  }
  ball(shell,'#763c2c',0,.576,-.084,.644,.183,.825)
  ball(shell,'#3d2c29',0,.622,-.084,.601,.172,.784)
  const animate=pilot(plane,kit)
  // Tail, fin cap and stabilisers.
  ball(shell,red,0,.45,-2.153,.111,.719,.467).rotation.x=-.402
  ball(shell,ivory,0,.968,-2.37,.101,.123,.34).rotation.x=-.07
  ball(shell,red,0,.084,-2.184,1.231,.083,.434)
  for (const s of [-1,1]) {
    const foil = new T.Mesh(wing(s),new T.MeshStandardMaterial({vertexColors:true}))
    shell.add(foil)
    const mark=star(shell,s*.107,.62,-2.186,.205)
    mark.rotation.y=s*PI/2
    mark.scale.z=.053
    // Pinstripe wraps the taper from cowling to rudder.
    for(const [y,r] of [[.102,.047]]){
      cord(shell,ivory,[[s*.173,y*.48,-2.42],[s*.265,y*.62,-1.96],[s*.438,y,-1.229],[s*.587,y,-.623],[s*.722,y,.08],[s*.753,y,.55],[s*.74,y,1.08]],r)
    }
    // Wing insignia, small nav lamps, intake pipes.
    const medal=star(shell,1.85*s,.013,.447,.325)
    medal.rotation.set(-PI/2,.05,s*.06)
    medal.scale.z=.052
    ball(shell,'#ffe4a1',s*3.258,-.009,.5,.082,.055,.099)
    for(let j=0;j<3;j++) {
      ball(shell,'#89291e',s*.709,.265,.92-.14*j,.026,.103,.038).rotation.x=-.297
    }
    const x=.8*s
    for(const z of [.116,1.145]){
      cord(shell,navy,[[s*.335,-.392,z],[s*.486,-.705,(z+.6)*.5],[x,-1.106,.627]],.047)
    }
    ball(shell,navy,x,-1.124,.628,.154,.329,.329)
    for(const d of [-1,1]){
      ball(shell,ivory,x+d*.14,-1.124,.628,.037,.197,.197)
      ball(shell,red,x+d*.175,-1.124,.628,.042,.132,.132)
      ball(shell,brass,x+d*.211,-1.124,.628,.025,.054,.054)
    }
  }
  // Stained wood propeller with brass tips and domed spinner.
  const prop=group(plane,0,0,1.791)
  for(const s of [-1,1]){
    ball(prop,'#713721',0,s*.679,0,.148,.64,.062).rotation.z=-.096
    ball(prop,brass,s*.045,s*1.152,0,.119,.17,.06).rotation.z=-.096
    box(prop,ivory,s*.037,s*1.032,0,.247,.054,.107,.025)
  }
  ball(prop,brass,0,0,.053,.279,.279,.342)
  batch(prop)
  batch(shell)
  return {plane, update(time:number,dir:number,x:number,y:number,wave:number){
    prop.rotation.z= .83-time*10.3
    animate(time,dir,x,y,wave)
  }}
}
