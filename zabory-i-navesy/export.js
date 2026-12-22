import {categories,materials} from './engine.js'
import {W,H,asBlob,makePDF,loadFonts} from './export-pdf.js'

const ink='#1d232b',muted='#55616e',orange='#ff6018',rust='#be3b07',line='#dce1e6',white='#ffffff'
const margin=42,right=W-margin,width=right-margin,last=H-94
const digits=(v,d=3)=>v==null?'—':Number(v).toLocaleString('ru-RU',{maximumFractionDigits:d})
const money=v=>v==null?'По запросу':digits(v,2)+' руб.'
const label=r=>r.mode==='fence'?'Забор':r.mode==='canopy'?'Навес':'Забор и навес'
const unit=r=>r.mode==='fence'?'пог. м':'м²'
const clean=s=>String(s??'').replace(/[\u00A0\u202F\t]/g,' ').replace(/₽/g,'руб.').replace(/[⌀∅]/g,'Ø').replace(/‑/g,'-').replace(/→/g,'–').replace(/≈/g,'около ')
const letter=i=>String.fromCharCode(65+i)
const contacts='Барнаул    ·    +7 995 908-05-59    ·    sibmetall122@mail.ru'
const preliminary='Эскиз для согласования. Перед изготовлением нужны замеры и проверка специалиста.'
function save(ctx,blob,ext,suffix=''){
  const name=String(ctx.number).replace(/[^\p{L}\d._-]/gu,'')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=['СибМеталлСтрой',label(ctx.r),name,suffix].filter(Boolean).join(' — ')+'.'+ext
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}

function surface(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const g=c.getContext('2d',{alpha:false})
  g.fillStyle=white;g.fillRect(0,0,w,h)
  return c
}
let cachedLogo
async function logo(){
  if(cachedLogo)return cachedLogo
  const image=new Image()
  image.src='/sibmetstroy-demo/assets/company-logo.png'
  await image.decode()
  const c=surface(image.naturalWidth,image.naturalHeight)
  c.getContext('2d').drawImage(image,0,0)
  return cachedLogo=c
}
const atSide=(ctx,r)=>r.mode==='fence'&&r.geo.sides[ctx.sideIndex]?Number(ctx.sideIndex):0
function sketch(ctx,r,view,w=2000){
  return ctx.drawing(r,view,w,Math.round(w*11/18),true,atSide(ctx,r))
}
function snapshot(ctx,r,w=2000,h=1200,current=false){
  return ctx.capture(r,w,h,current,current?ctx.dimensions!==false:true)
}

// Визуализация страниц выполняется из одного списка команд. Перенос
// длинных названий и новые листы рассчитываются по метрикам Inter до записи PDF.
async function documentPages(ctx,scope){
  const {projects,r}=ctx
  const [faces,mark]=await Promise.all([loadFonts(),logo(),document.fonts.ready])
  const pages=[]
  let page,y
  const measure=(s,size,bold)=>faces[bold?1:0].measure(s,size)
  function rect(x,y,w,h,fill){page.push({type:'rect',x,y,w,h,fill})}
  function text(value,x,y,size=14,bold=false,fill=ink,align='left',max=width){
    const text=clean(value)
    const w=measure(text,size,bold)
    if(w>max)size*=max/w
    const drawWidth=Math.min(w,max)
    if(align==='right')x-=drawWidth
    if(align==='center')x-=drawWidth/2
    page.push({type:'text',x,y,text,size,bold,fill})
  }
  function picture(canvas,x,y,w,h){
    const scale=Math.min(w/canvas.width,h/canvas.height)
    const dw=canvas.width*scale,dh=canvas.height*scale
    page.push({type:'image',canvas,x:x+(w-dw)/2,y:y+(h-dh)/2,w:dw,h:dh})
  }
  function wrap(value,limit,size=13,bold=false){
    const out=[]
    for(const paragraph of clean(value).split('\n')){
      let s=''
      for(let word of paragraph.split(/\s+/)){
        const next=s?s+' '+word:word
        if(measure(next,size,bold)<=limit){s=next;continue}
        if(s)out.push(s)
        s=''
        for(const ch of word){
          if(measure(s+ch,size,bold)>limit){out.push(s);s=''}
          s+=ch
        }
      }
      out.push(s)
    }
    return out
  }
  function open(title,subtitle=''){
    page=[]
    pages.push(page)
    picture(mark,margin,21,115,64)
    text('Предварительный расчёт',right,44,12,true,r.test?rust:muted,'right',520)
    text('№ '+ctx.number+'    ·    '+ctx.date,right,69,14,true,ink,'right',520)
    rect(margin,98,width,1,line);rect(margin,97,68,3,orange)
    text(title,margin,144,31,true)
    y=164
    if(subtitle){text(subtitle,margin,171,14,false,muted);y=190}
  }
  function sum(y){
    rect(margin,y,width,68,ink)
    rect(margin,y,5,68,orange)
    const amount=money(r.total)
    const space=width-60-Math.min(295,measure(clean(amount),25,true))
    const rate=r.unitPrice==null?'':money(r.unitPrice)+' за '+unit(r)
    let caption='Ориентировочная стоимость'
    let note=rate||'Общая стоимость забора и навеса'
    if(r.total==null){
      caption='Стоимость требует уточнения'
      note=r.review.join(' · ')||'Для уточнения нужна смета производителя.'
      if(measure(clean(note),11,false)>space)note='Нужна проверка комплектации и цен производителем.'
    }else if(r.exclusions.length){
      caption='По известным позициям'+(rate?' · '+rate:'')
      note=r.exclusions.join(' · ')
    }
    text(caption,margin+20,y+29,16,true,white,'left',space)
    text(note,margin+20,y+50,12,false,'#d7e0e9','left',space)
    text(amount,right-20,y+42,25,true,white,'right',295)
  }
  function cover(){
    open(r.title,r.mode==='both'?'Общая смета на два объекта. Доставка включена один раз при её выборе.':'Проект для обсуждения с производителем')
    if(projects.length===1){
      picture(snapshot(ctx,r,2020,1190),margin,195,width,422)
    }else{
      projects.forEach((v,i)=>{
        const x=margin+i*361
        picture(snapshot(ctx,v,1300,1060),x,203,349,330)
        text(label(v),x+174,563,16,true,ink,'center')
      })
    }
    const stats=projects.length>1?projects.flatMap(v=>v.stats.slice(0,4).map(([k,b])=>[label(v)+' · '+k,b])):[...r.stats]
    if(r.mode==='fence'){
      const fills=new Set(r.p.sides.map(s=>s.material))
      stats.push(['Заполнение',fills.size===1?materials[r.p.sides[0].material]:'По сторонам'])
      stats.push(...r.params.filter(([k])=>['Высота полотна','Шаг опор','Цвет'].includes(k)))
    }
    if(r.mode==='canopy')stats.push(...r.params.filter(([k])=>['Назначение','Конструкция','Покрытие','Цвет каркаса'].includes(k)))
    text('Параметры проекта',margin,657,21,true)
    rect(margin,678,width,1,line)
    stats.slice(0,10).forEach(([k,v],i)=>{
      const x=margin+i%2*364,top=678+Math.floor(i/2)*45
      const valueWidth=Math.min(157,measure(clean(v),14,true)+1)
      text(k,x,top+28,13,false,muted,'left',331-valueWidth)
      text(v,x+346,top+28,14,true,ink,'right',valueWidth)
      rect(x,top+44,346,1,line)
    })
    sum(932)
  }
  function drawings(v){
    const fence=v.mode==='fence'
    const side=atSide(ctx,v)
    const sideName='Сторона '+letter(side)
    const description=fence?'Длины указаны по осям. Углы восстановлены схематично.':v.p.frames?'Показано размещение опор по заданному числу рам.':'Рамы и опоры показаны условно. Их количество требует согласования.'
    open(label(v)+'  /  Размерные эскизы',description)
    picture(sketch(ctx,v,'plan'),margin,194,width,405)
    picture(sketch(ctx,v,'front'),margin,614,width,398)
    const detail=fence?'section':'side'
    open(label(v)+(fence?'  /  Секция':'  /  Вид сбоку'),fence?sideName+'   ·   Высота полотна '+digits(v.p.height)+' м':'Предварительные габариты конструкции')
    picture(sketch(ctx,v,detail),margin,192,width,403)
    y=622
    if(fence){
      const shape=v.geo.sides.map((s,i)=>{
        const segments=[]
        for(let k=1;k<s.posts.length;k++){
          const d=digits(s.posts[k]-s.posts[k-1]),prev=segments.at(-1)
          if(prev?.d===d)prev.count++
          else segments.push({d,count:1})
        }
        const intervals=segments.map(a=>a.count===1?a.d:a.count+' × '+a.d).join(' + ')
        const ops=s.openings.map(o=>(o.type==='wicket'?'Калитка':'Ворота')+' '+digits(o.width)+' м, отступ '+digits(o.offset)+' м').join('\n')
        return [letter(i),digits(s.length),intervals,ops||'—']
      })
      table('Оси и проёмы',['Ось','Длина, м','Расстояния между опорами, м','Проёмы'],[50,86,280,294],shape,[1],false)
    }else{
      table('Габариты навеса',['Показатель','Значение'],[418,292],v.stats,[1],false)
    }
  }
  function table(title,heads,widths,rows,numeric=[],fresh=true){
    if(fresh||y+154>last)open(title)
    else{text(title,margin,y+21,21,true);y+=36}
    function header(){
      rect(margin,y,width,34,ink)
      let x=margin
      heads.forEach((h,i)=>{
        const isNum=numeric.includes(i)
        text(h,x+(isNum?widths[i]-9:9),y+22,12,true,white,isNum?'right':'left',widths[i]-18)
        x+=widths[i]
      })
      y+=34
    }
    header()
    let group='',serial=0
    function subheading(continued=false){
      rect(margin,y,width,25,'#eef1f4')
      text(group+(continued?'  /  Продолжение':''),margin+10,y+17,13,true)
      const groupTotal=r.totals[categories.indexOf(group)]
      if(!continued&&groupTotal!=null)text(money(groupTotal),right-9,y+17,13,true,ink,'right',177)
      y+=25
    }
    for(const row of rows){
      const values=row.values instanceof Array?row.values:row
      const cells=values.map((value,i)=>(numeric.includes(i)||typeof value==='number')?[clean(value)]:wrap(value,widths[i]-18))
      const newGroup=row.group&&row.group!==group
      group=row.group||''
      let lines=Math.max(...cells.map(c=>c.length))
      // Оставляем место для пояснений к ставкам на странице с параметрами.
      const compact=group||r.test&&title==='Параметры проекта'
      const dy=compact?16:17, pad=compact?10:12
      if(y+Math.min(last-255,lines*dy+pad)+(newGroup?25:0)>last){
        open(title+'  /  Продолжение');header()
        if(group)subheading(!newGroup)
      }else if(newGroup)subheading()
      while(lines>0){
        const take=Math.min(lines,Math.floor((last-y-pad)/dy))
        const h=take*dy+pad
        if(serial%2)rect(margin,y,width,h,'#fafbfc')
        let x=margin
        cells.forEach((cell,i)=>{
          const num=numeric.includes(i)
          cell.splice(0,take).forEach((value,k)=>text(value,x+(num?widths[i]-9:9),y+18+dy*k,13,false,ink,num?'right':'left',widths[i]-18))
          x+=widths[i]
        })
        rect(margin,y+h-1,width,1,line);y+=h
        lines-=take
        if(lines){open(title+'  /  Продолжение');header();if(group)subheading(true)}
      }
      serial++
    }
    y+=18
  }
  function estimate(){
    const items=r.rows.map((v,i)=>{
      const price=r.test&&v.included?'Включено':digits(v.price,2)
      const amount=r.test&&v.included?'Включено':r.test&&v.sum==null?'По запросу':digits(v.sum,2)
      return {group:categories[v.cat],values:[i+1,v.name,digits(v.net),digits(v.buy),v.unit,price,amount]}
    })
    table('Смета  /  '+label(r),['№','Наименование','Расход','К закупке','Ед.','Цена, руб.','Сумма, руб.'],[38,240,80,82,70,94,106],items,[2,3,5,6])
    if(y+98>last)open('Итоги  /  '+label(r))
    if(r.test){
      const included=r.rows.some(row=>row.included)
      text((included?'«Включено» входит в состав комплекта. ':'')+(r.total==null?'Итог требует согласования.':'Окончательную стоимость уточнит производитель.'),margin,y+11,13,false,muted)
      y+=28
    }else if(r.rows.some(row=>[row.net,row.buy,row.sum,row.price].includes(null))){
      text('Прочерк означает, что количество или цену нужно согласовать с производителем.',margin,y+11,13,false,muted)
      y+=28
    }
    sum(y);y+=89
  }
  function details(){
    if(r.cuts.length){
      table('Раскрой материалов',['Материал','Детали','Заготовки','Остаток'],[166,265,172,107],r.cuts.map(v=>[v.name,v.parts,v.stock,v.waste]),[],false)
    }
    table('Параметры проекта',['Параметр','Значение'],[283,427],r.params,[],false)
    if(r.warnings.length){
      table('Уточнить перед заказом',['Примечания к расчёту'],[width],r.warnings.map(value=>[value]),[],false)
    }
  }
  if(scope==='all'||scope==='card')cover()
  if(scope==='all'||scope==='drawing')projects.forEach(drawings)
  if(scope==='all'||scope==='estimate'){estimate();if(scope==='all')details()}
  pages.forEach((p,i)=>{
    page=p
    rect(margin,H-79,width,1,line)
    text(contacts,margin,H-53,13,true)
    text(r.test?'Компания подтвердит стоимость и размеры после проверки проекта.':preliminary,margin,H-31,12,false,muted,'left',width-80)
    text((i+1)+' / '+pages.length,right,H-44,14,true,ink,'right')
  })
  return {pages,faces}
}

function renderPage(page,scale=2.4){
  const canvas=surface(Math.round(W*scale),Math.round(H*scale))
  const g=canvas.getContext('2d')
  g.scale(scale,scale)
  g.imageSmoothingQuality='high'
  g.fontKerning='none'
  for(const c of page){
    if(c.type==='image')g.drawImage(c.canvas,c.x,c.y,c.w,c.h)
    else {
      g.fillStyle=c.fill
      if(c.type==='rect')g.fillRect(c.x,c.y,c.w,c.h)
      else{
        g.font=(c.bold?'700 ':'400 ')+c.size+'px Inter, Arial, sans-serif'
        g.fillText(c.text,c.x,c.y)
      }
    }
  }
  return canvas
}

export async function pdf(ctx){
  const {pages,faces}=await documentPages(ctx,'all')
  save(ctx,await makePDF(pages,faces),'pdf')
}
export async function excel(ctx){
  const {book}=await import('./export-book.js')
  const blob=await book(ctx,ctx.projects.map(r=>[
    snapshot(ctx,r,1500,900),sketch(ctx,r,'plan',1600),sketch(ctx,r,'front',1600),sketch(ctx,r,r.mode==='fence'?'section':'side',1600)
  ]))
  save(ctx,blob,'xlsx')
}

export async function image(ctx,kind,format){
  const jpg=format==='jpg'
  let canvas
  const v=ctx.projects[0]
  if(kind==='3d')canvas=snapshot(ctx,v,2400,1440,true)
  else if(['plan','front','side','section'].includes(kind))canvas=sketch(ctx,v,kind,2400)
  else{
    const {pages}=await documentPages(ctx,kind)
    const scale=Math.min(2.8,Math.floor(15800/pages.length)/H,Math.sqrt(15000000/(W*H*pages.length)))
    canvas=surface(Math.ceil(W*scale),Math.floor(H*scale)*pages.length)
    const g=canvas.getContext('2d')
    for(let i=0;i<pages.length;i++){
      const c=renderPage(pages[i],scale)
      g.drawImage(c,0,Math.floor(H*scale)*i);c.width=1
    }
  }
  if(jpg){
    const g=canvas.getContext('2d')
    if(g){
      g.save();g.globalCompositeOperation='destination-over';g.fillStyle=white;g.fillRect(0,0,canvas.width,canvas.height);g.restore()
    }
  }
  const names={'3d':'3D',plan:'План',front:'Фасад',side:'Вид сбоку',section:'Секция',drawing:'Эскизы',estimate:'Смета',card:'Карточка'}
  save(ctx,await asBlob(canvas,jpg?'image/jpeg':'image/png'),jpg?'jpg':'png',names[kind])
}

export async function printPreview(ctx,scope){
  const {pages}=await documentPages(ctx,scope)
  const box=document.createElement('section')
  box.className='yard-print'
  box.setAttribute('role','dialog')
  box.setAttribute('aria-modal','true')
  box.setAttribute('aria-label','Предпросмотр печати')
  box.innerHTML=`<div class="yard-print-tools"><strong>Предпросмотр <small>А4 · ${pages.length} стр.</small></strong><button class="btn orange" type="button">Печатать</button><button type="button" class="btn dark">Закрыть</button></div>`
  const [print,close]=box.querySelectorAll('button')
  for(const page of pages)box.append(renderPage(page,2))
  const focus=document.activeElement
  const siblings=Array.from(document.body.children).filter(el=>!el.inert)
  siblings.forEach(el=>{el.inert=true})
  document.body.append(box)
  document.body.classList.add('yard-print-open')
  print.focus()
  close.onclick=()=>{
    box.remove()
    document.body.classList.remove('yard-print-open')
    siblings.forEach(el=>{el.inert=false})
    focus?.focus({preventScroll:true})
  }
  print.onclick=()=>window.print()
  box.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();close.click()}
    if(e.key==='Tab'){e.preventDefault();(document.activeElement===print?close:print).focus()}
  }
}
