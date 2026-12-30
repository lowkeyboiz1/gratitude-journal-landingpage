import coast from './coast.webp'
import dusk from './dusk.webp'

const stamps = ['#df4636','#157599','#437868']
const ink='#163958'

function rows(ctx:CanvasRenderingContext2D, message:string, width:number) {
  const lines:string[]=[]
  let line=''
  for(const ch of Array.from(message.trim().replace(/\s+/g,' '))) {
    if(ctx.measureText(line+ch).width>width) {
      const cut=line.lastIndexOf(' ')+1 || line.length
      lines.push(line.slice(0,cut).trim())
      line=line.slice(cut)
    }
    line+=ch
  }
  if(line.trim())lines.push(line)
  return lines
}

function stamp(ctx:CanvasRenderingContext2D, choice:number, x:number,y:number) {
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(.085)
  ctx.fillStyle=stamps[choice]
  ctx.fillRect(-70,-80,140,160)
  ctx.strokeStyle='#fffaf0'
  ctx.setLineDash([4,9])
  ctx.lineWidth=8
  ctx.strokeRect(-69,-79,138,158)
  ctx.setLineDash([])
  ctx.strokeStyle='#fff4c9'
  ctx.lineWidth=2
  ctx.strokeRect(-55,-65,110,130)
  ctx.textAlign='center'
  ctx.fillStyle='#fff4c9'
  ctx.font='54px serif'
  ctx.fillText(['♥','★','❀'][choice],0,6)
  ctx.font='680 19px LandingGeist, sans-serif'
  ctx.fillText('G M',0,44)
  ctx.rotate(-.24)
  ctx.translate(-102,54)
  ctx.strokeStyle='#183660a6'
  ctx.lineWidth=3
  ctx.beginPath()
  ctx.arc(0,0,51,0,2*Math.PI)
  ctx.moveTo(42,0)
  ctx.arc(0,0,42,0,2*Math.PI)
  ctx.stroke()
  for(let i=0;i<3;i++){
    const v=-20+i*20
    ctx.beginPath()
    ctx.moveTo(-156,v)
    ctx.bezierCurveTo(-131,v+26,-93,v-26,-60,v)
    ctx.stroke()
  }
  ctx.fillStyle='#183660bc'
  ctx.font='720 18px LandingGeist,sans-serif'
  ctx.fillText('G M',0,6)
  ctx.restore()
}

export function writeSheet(tile:HTMLCanvasElement,message:string,choice:number,card:boolean) {
  const c=tile.getContext('2d')!
  tile.width=1440
  tile.height=card?960:1040
  c.fillStyle='#fffbec'
  c.fillRect(0,0,1440,tile.height)
  if(card){
    // Continuous diagonal stripes clipped to the paper edge.
    for(let i=-12;i<16;i++){
      c.fillStyle=i%2?'#225687':'#e55042'
      c.beginPath()
      c.moveTo(115*i,0)
      c.lineTo(115*i+58,0)
      c.lineTo(115*i+1018,960)
      c.lineTo(115*i+960,960)
      c.fill()
    }
    c.fillStyle='#fffaed'
    c.fillRect(22,22,1396,916)
    stamp(c,choice,1241,156)
  }
  c.fillStyle=stamps[choice]
  c.font='650 34px LandingGeist,sans-serif'
  c.fillText(card?'BƯU THIẾP  /  GRATI MEMO':'GRATI MEMO',96,134)
  c.fillStyle=ink
  c.font='italic 540 76px LandingLora,serif'
  c.fillText('Gửi mình của mai sau,',96,card?300:254)
  c.font='italic 480 61px LandingLora,serif'
  const lines=rows(c,message,1224)
  const lineHeight=Math.min(95,(card?399:362)/lines.length)
  c.font='italic 480 '+ Math.min(61,lineHeight*.77)+'px LandingLora,serif'
  lines.forEach((line,i)=>{
    const y=(card?342:292)+(i+.82)*lineHeight
    c.fillStyle='#315d822f'
    c.fillRect(96,y+18,1248,2)
    c.fillStyle=ink
    c.fillText(line,96,y,1230)
  })
  if(card){
    c.fillStyle=stamps[choice]
    c.font='italic 530 47px LandingLora,serif'
    c.fillText('Thương, mình của hôm nay.',96,845)
    c.textAlign='right'
    c.fillStyle=ink
    c.font='580 34px LandingGeist,sans-serif'
    c.fillText(new Intl.DateTimeFormat('vi-VN',{dateStyle:'long',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date()),1330,845)
  }
}

export async function paintFront(tile: HTMLCanvasElement,choice:number) {
  const picture=new Image()
  picture.src=(choice===0?dusk:coast).src
  await picture.decode()
  const c=tile.getContext('2d')!
  tile.width=1440
  tile.height=960
  c.fillStyle='#fff9ef'
  c.fillRect(0,0,1440,960)
  c.drawImage(picture,37,37,1366,886)
  c.fillStyle=ink
  c.font='bold 50px LandingGeist,sans-serif'
  c.fillText('Grati Memo',107,150)
  c.font='italic 530 108px LandingLora,serif'
  c.fillText('Chuyến thư',107,342)
  c.fillText('qua biển.',107,478)
  stamp(c,choice,1249,193)
}

export async function savePostcard(message:string,choice:number){
  await document.fonts.ready
  const cover=document.createElement('canvas')
  const back=document.createElement('canvas')
  const print=document.createElement('canvas')
  await paintFront(cover,choice)
  writeSheet(back,message,choice,true)
  print.width=1440
  print.height=1920
  const ctx=print.getContext('2d')!
  ctx.drawImage(cover,0,0)
  ctx.drawImage(back,0,960)
  const blob=await new Promise<Blob|null>(resolve=>print.toBlob(resolve))
  if(!blob)throw Error('PNG')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='Grati Memo - Chuyến thư qua biển.png'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
