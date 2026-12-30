import * as T from 'three'
import { group } from '../models'
import { batch } from '../batch'
import { softLight } from '../finish'
import type { Kit } from './pilot'

const { PI, cos, sin } = Math
const tau = 2*PI
const red='#dc3d29', navy='#183852', ivory='#fff1cf', gold='#ffad27'

export function beacon(stage:T.Group,kit:Kit) {
  const {ball,box,cord}=kit
  const island=group(stage),ground=group(island,0,-1.53,0)
  const tower=group(ground,.658,.238,-.29)
  function cylinder(parent:T.Group,c:string,y:number,top:number,bottom:number,height:number,n=48) {
    const mesh=new T.Mesh(new T.CylinderGeometry(top,bottom,height,n),new T.MeshStandardMaterial({color:c}))
    mesh.position.y=y
    parent.add(mesh)
    return mesh
  }
  const sea=group(ground,0,-.314,0)
  ball(sea,'#068ea6',0,-.17,0,2.951,.529,2.138)
  ball(sea,'#59d4d3',0,-.015,0,2.857,.493,2.022)
  ball(ground,'#e3b586',0,-.07,0,2.464,.425,1.629)
  ball(ground,'#8bb53e',0,.071,0,2.311,.488,1.494)
  for(let i=0;i<22;i++) {
    const a=tau*i/22, r=.14+.123*(cos(71*i)+1)/2
    ball(ground,['#b09179','#907261','#e7bc88','#dfc19b'][i%4],cos(a)*2.31,.021,sin(a)*1.495,r*1.23,r,r)
    ball(sea,'#edffff',cos(a)*2.636,.217,sin(a)*1.808,.146,.047,.115)
    if(i>2&&i<9)continue
    for(let j=0;j<3;j++){
      const h=.237+.159*cos(i*46+j)
      ball(ground,['#519741','#91b739','#4a8847'][j],cos(a+j*.096)*2.021,.249,sin(a+j*.096)*1.136,h,h*1.36,h)
    }
  }
  // Low round keep, rust-red bands, observation deck and lantern room.
  cylinder(tower, '#995d41',.202,.717,.742,.316)
  for(let i=0;i<5;i++) {
    cylinder(tower,i%2?red:ivory,.651+i*.574,.622-i*.051,.674-i*.051,.578)
    if(i===2||i===4) {
      ball(tower,navy,0,.651+i*.574,.651-i*.051,.112,.178,.048)
      ball(tower,'#a0e1ed',0,.651+i*.574,.675-i*.051,.075,.134,.044)
    }
  }
  box(tower,navy,0,.575,.653,.381,.62,.115,.055)
  ball(tower,navy,0,.881,.643,.192,.156,.064)
  ball(tower,gold,.091,.634,.722,.034)
  cylinder(tower,navy,3.251,.728,.515,.193)
  cylinder(tower,ivory,3.367,.747,.747,.06)
  cylinder(tower,red,3.471,.441,.457,.183)
  cylinder(tower,'#ffcc52',3.841,.375,.375,.611,12)
  cylinder(tower,navy,4.131,.593,.59,.123)
  cylinder(tower,red,4.388,.06,.62,.409)
  ball(tower,gold,0,4.659,0,.113)
  for(let i=0;i<12;i++){
    const a=i*tau/12
    cord(tower,navy,[[cos(a)*.68,3.364,sin(a)*.68],[cos(a)*.68,3.701,sin(a)*.68]],.018)
    if(i%2===0)cord(tower,navy,[[cos(a)*.391,3.528,sin(a)*.391],[cos(a)*.391,4.129,sin(a)*.391]],.034)
  }
  const rail=new T.Mesh(new T.TorusGeometry(.681,.026,6,48),new T.MeshStandardMaterial({color:navy}))
  rail.rotation.x=PI/2
  rail.position.y=3.7
  tower.add(rail)
  const lamp=group(tower,0,3.817,0)
  const glow=softLight()
  const flare=new T.Sprite(new T.SpriteMaterial({map:glow,depthWrite:false,blending:T.AdditiveBlending,color:'#ffe99c'}))
  lamp.add(flare)
  flare.position.z=.445
  flare.scale.setScalar(2.77)
  const house=group(ground,-.73,.414,.26)
  house.rotation.y=-.125
  box(house,ivory,0,.431,0,1.465,.872,1.048,.056)
  box(house,'#d28b4d',0,.074,0,1.522,.155,1.106,.046)
  for(const s of [-1,1]){
    const roof=group(house,0,1.034,s*.343)
    roof.rotation.x=s*.658
    box(roof,red,0,0,0,1.69,.145,.924,.069)
    for(let i=0;i<12;i++)box(roof,'#de4f32',.763-i*.138,.067,0,.057,.061,.903,.027)
    batch(roof)
    box(house,navy,.46*s,.501,.522,.304,.328,.064,.029)
    box(house,'#ffca53',.46*s,.506,.559,.239,.253,.033,.015)
  }
  box(house,red,0,.356,.538,.324,.632,.074,.022)
  box(house,red,-.531,1.283,-.251,.212,.535,.23,.025)
  box(house,ivory,-.531,1.56,-.251,.283,.101,.292,.029)
  for(let i=0;i<5;i++)ball(ground,ivory,.671-i*.245,.539-i*.047,.449+i*.204,.18,.044,.131)
  for(const [x,z,h] of [[-1.69,.344,1.04],[-1.43,-.59,1.615],[1.51,-.67,1.412],[1.72,.231,.94]]){
    box(ground,'#90522e',x,.642,z,.123,.776,.124,.034)
    ball(ground,'#19755f',x,.574+h*.438,z,.333,h*.505,.317)
    ball(ground,'#389559',x+.014,.717+h*.441,z+.088,.276,h*.42,.258)
  }
  batch(house);batch(sea);batch(ground);batch(tower)
  return {island,glow, shine(t:number,step:number){
    lamp.rotation.y=t*1.16
    flare.material.opacity=.16+(.47+step*.18)*Math.max(0,cos(t*1.16))**3
  }}
}
