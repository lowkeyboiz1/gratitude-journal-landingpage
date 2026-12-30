import * as T from 'three'
import { group } from '../models'
import { batch } from '../batch'
import type { Kit } from './pilot'
import { writeSheet,paintFront } from './postcard'

const {smoothstep:smooth}=T.MathUtils

function flap(p:T.Group, tip:number, width:number, color:string) {
  const cut = new T.Shape()
  cut.moveTo(-width,0)
  cut.lineTo(width,0)
  cut.lineTo(.11,tip)
  cut.quadraticCurveTo(0,tip*1.049,-.11,tip)
  cut.closePath()
  const m=new T.Mesh(new T.ExtrudeGeometry(cut,{depth:.02,bevelThickness:.024,bevelSize:.023,bevelSegments:3}),new T.MeshStandardMaterial({color}))
  p.add(m)
  return m
}

function heart(parent:T.Group,scale:number){
  const shape=new T.Shape()
  shape.moveTo(0,-.87)
  shape.bezierCurveTo(-.18,-.74,-1,-.18,-1,.4)
  shape.bezierCurveTo(-1,1.06,-.28,1.11,0,.605)
  shape.bezierCurveTo(.28,1.11,1,1.06,1,.4)
  shape.bezierCurveTo(1,-.18,.18,-.74,0,-.87)
  const heart=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.08,bevelThickness:.21,bevelSize:.14,bevelSegments:5}),new T.MeshStandardMaterial({color:'#e82924',roughness:.39}))
  heart.scale.setScalar(scale)
  parent.add(heart)
  return heart
}

export function envelope(parent:T.Group,kit:Kit) {
  const mail=group(parent)
  kit.box(mail,'#fff0cd',0,0,-.1,4.51,2.855,.184,.071)
  const pocket=group(mail,0,0,.1)
  for(const side of [-1,1]){
    const triangle=flap(pocket,2.29,1.367,side===-1?'#fbe4bd':'#ffedcc')
    triangle.rotation.z=side*Math.PI*.5
    triangle.position.set(side*2.202,0,.014)
    for(let i=0;i<11;i++){
      kit.box(pocket,i%2?'#e44734':'#255c86',side*2.149,(i-5)*.232,.07,.109,.158,.023,.01).rotation.z=-.55
    }
  }
  const bottom=flap(pocket,1.598,2.182,'#fff1d5')
  bottom.position.set(0,-1.39,.061)
  const hinge=group(mail,0,1.37,.208)
  const top=flap(hinge,-1.476,2.177,'#fff8df')
  top.position.z=.024
  const seal=heart(pocket,.417)
  seal.position.set(0,-.145,.249)
  batch(pocket,[seal])
  return {mail,seal, hinge}
}

export function post(stage:T.Group,kit:Kit,refresh:()=>void) {
  const { mail,hinge,seal }=envelope(stage,kit)
  const card=group(stage)
  const surfaces=[0,1,2].map(i=>{
    const tile=document.createElement('canvas')
    const map=new T.CanvasTexture(tile)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    const side=new T.Mesh(new T.PlaneGeometry(i===0?4.08:5.424,i===0?2.947:3.616),new T.MeshBasicMaterial({map}))
    if(i===0)mail.add(side)
    else {
      card.add(side)
      side.position.z=i===1?.047:-.047
      side.rotation.y=i===1?0:Math.PI
    }
    return {tile,side,map}
  })
  const paper=surfaces[0].side
  kit.box(card,'#ebcb9a',0,0,0,5.443,3.635,.09,.042)
  let before='', last=-1,disposed=false,version=0
  document.fonts.ready.then(()=>{before='';last=-1;refresh()})
  function updateArtwork(message:string,stamp:number) {
    if (last===stamp && before===message)return
    for(const {tile,map} of surfaces.slice(0,2)){
      writeSheet(tile,message,stamp,map===surfaces[1].map)
      map.needsUpdate=true
    }
    if(last!==stamp){
      const capture=++version
      const cover=surfaces[2]
      const tile=document.createElement('canvas')
      paintFront(tile,stamp).then(()=>{
        if (disposed||version!==capture)return
        cover.map.image=tile
        cover.map.needsUpdate=true
        refresh()
      }).catch(()=>{cover.map.image=surfaces[1].tile;cover.map.needsUpdate=true;refresh()})
    }
    last=stamp
    before=message
  }
  return {mail,card,update(p:number,t:number,message:string,stamp:number,turn:number) {
    updateArtwork(message,stamp)
    const approach=smooth(p,.015,.95),drop=smooth(p,1.12,2.02)
    const opening=smooth(p,.46,.88)*(1-smooth(p,1.06,1.43))
    const reveal=smooth(p,.592,.97)*(1-smooth(p,1.02,1.27))
    mail.visible=p<2.07
    mail.position.set(1.654*(1-approach)-1.29*drop,-1.74+.8*approach+1.683*drop+.064*Math.sin(t*1.18),.55*approach+.66*drop)
    mail.scale.setScalar(.194+.842*approach-.946*drop)
    mail.rotation.set(.025,.36*(1-approach)+Math.sin(t*.84)*.135-.57*drop,-.293+.354*approach+drop*.642)
    hinge.rotation.x=opening*Math.PI
    hinge.position.z=.208-.4*opening
    seal.position.y=-.145-.377*opening
    seal.scale.setScalar(.42-.153*opening)
    paper.position.set(0,-.035+2.004*reveal,.042)
    paper.visible=opening>.01
    // The rigid card sails out of the island as the mail reaches the beacon.
    const mailOut=smooth(p,2.08,2.94),leave=smooth(p,3.05,3.785)
    card.visible=p>2.08 && p<3.785
    card.position.set(-1.54*(1-mailOut)-leave*6,-.144+.165*Math.sin(t*.769)-.514*(1-mailOut)+6.6*leave,.37+Math.sin(mailOut*Math.PI))
    card.rotation.set(.065*Math.cos(t*.89),.186+.128*Math.sin(.87*t)-2.32*(1-mailOut)+turn*Math.PI-2.3*leave,.076+.023*Math.sin(t)-.514*(1-mailOut)-.97*leave)
    card.scale.setScalar(.05+.947*mailOut)
  },dispose(){disposed=true;surfaces.forEach(({map})=>map.dispose())}}
}
