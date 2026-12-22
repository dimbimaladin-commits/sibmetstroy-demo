import {catalog, markKey, markName, terms} from '../piles.js'
import {priceFor,fenceRates,moneyRound} from './commercial.js'
import {canopyQuote} from './canopy-quote.js'
import {parkingCar,parkingCenters} from './parking.js'
import {addDrainage} from './drainage.js'
import {addGateDrives,addFrameBudget,addEstimatedFixings,addMeshFasteners,budgetSupports,budgetFrameCount,addPileReserve} from './budget.js'

export const categories = ['Материалы','Металлоконструкции','Комплектующие','Основание','Производство','Монтажные работы','Доставка','Дополнительные услуги']
export const materials = {
  profile:'Профнастил', picket:'Евроштакетник', chain:'Сетка рабица', mesh:'3D-сетка',
  louver:'Забор-жалюзи', wood:'Деревянный забор', welded:'Сварной металлический забор', mixed:'Комбинированный забор'
}
export const purposes = {
  one:'Один автомобиль', two:'Два автомобиля', rest:'Зона отдыха', terrace:'Терраса',
  entry:'Входная группа', utility:'Хозяйственные нужды', custom:'Индивидуальный', empty:'Только конструкция'
}
// Редактируемые примеры габаритов эскиза. Подбор конструкций и нагрузок здесь не выполняется.
export const presets = Object.fromEntries(Object.entries({
  one:[6,4,2.5],two:[6,7,2.5],rest:[4,4,2.5],terrace:[3,6,2.5],
  entry:[2,3,2.5],utility:[5,3,2.5],custom:[6,4,2.5],empty:[6,4,2.5]
}).map(([id,[length,width,height]])=>[id,{length,width,height}]))
export const ralCodes = {
  '#46525d':'7024','#373f49':'7016','#637d8c':'5024','#315c46':'6005',
  '#724738':'8017','#89393f':'3005','#31567c':'5005','#ededdf':'9010'
}
const colors = x => ralCodes[x] ? 'RAL '+ralCodes[x]+' · '+x : x
const foundations = {unknown:'Уточняется',concrete:'Бетонирование столбов',rubble:'Забутовка',pile:'Винтовые сваи',existing:'Существующее основание',slab:'Бетонная плита'}
const roofs = {poly:'Поликарбонат',profile:'Профнастил',tile:'Металлочерепица',none:'Без кровли'}
const shapes = {mono:'Односкатная',gable:'Двускатная',arch:'Арочная',flat:'Плоская'}
const paints = {unknown:'Уточняется',primer:'Грунт-эмаль',powder:'Порошковая окраска',none:'Без окраски'}
const posts = {steel:'Профильная труба',round:'Круглая труба',wood:'Дерево'}
const openings = {swing:'Распашные ворота',slide:'Откатные ворота',wicket:'Калитка'}
export const meshTypes=['chain','mesh','welded']
const piles = new Map(catalog.filter(x=>x.type==='СВЛШ' && [57,76,89].includes(x.diam)).map(x=>[markKey(x),x]))
export const pileChoices = [...piles].map(([key,m])=>({key,label:markName(m)}))

export const limits = {
  height:[0.3,8],step:[0.5,10],spare:[0,100],sheetWork:[0.1,10],sheetFull:[0.1,10],
  slat:[0.02,1],spacing:[0,1],roll:[0.2,100],panel:[0.1,20],meshHeight:[0.1,10],
  louver:[0.02,1],wall:[0.1,25],thickness:[0.1,25],stock:[1,30],kerf:[0,20],gap:[0,2],
  postHeight:[0.1,12],depth:[0,12],hole:[0.01,3],slab:[0.01,3],rails:[0,12],fixings:[0,500],
  pileCount:[1,1000],length:[0.5,50],width:[0.5,50],rise:[0,10],overhang:[0,5],frames:[2,50]
}
const labels={
  height:'Высота',step:'Шаг опор',spare:'Запас',sheetWork:'Рабочая ширина',sheetFull:'Полная ширина',
  slat:'Ширина планки',spacing:'Зазор',roll:'Длина рулона',panel:'Ширина панели',meshHeight:'Высота сетки',
  louver:'Высота ламели',wall:'Стенка',thickness:'Толщина металла',stock:'Длина заготовки',kerf:'Пропил',
  gap:'Просвет',postHeight:'Высота столба',depth:'Заглубление',hole:'Диаметр лунки',slab:'Толщина плиты',
  rails:'Число лаг',fixings:'Крепёж',pileCount:'Количество свай',length:'Длина',width:'Ширина',
  rise:'Подъём кровли',overhang:'Свес',frames:'Рамы'
}
const error=msg=>{throw new RangeError(msg)}
const round=(x,n=6)=>Number(x.toFixed(n))
const fmt=(x,n=3)=>Number(x.toFixed(n)).toLocaleString('ru-RU',{maximumFractionDigits:n})
const m=x=>fmt(x)+' м'
const pcs=x=>x==null?'Уточняется':fmt(x)+' шт.'
const yes=x=>x?'Да':'Нет'
const sideName=i=>String.fromCharCode(65+i)
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const ceil=n=>Math.ceil(n-1e-9)
const EPS=1e-8

export function defaults(mode) {
  const common={
    stock:6,kerf:3,depth:null,hole:null,base:'unknown',paint:'unknown',fixings:null,
    install:true,delivery:true,spare:5,sheetWork:1.1,sheetFull:1.16
  }
  if(mode==='fence')return {...common,
    sides:[30,20,30,20].map(length=>({length,material:'profile'})),closed:true,height:2,step:2.5,
    color:'#46525d',openings:[],post:'steel',section:'',wall:null,postHeight:null,gap:0,rails:2,
    pile:'',pileCount:null,cladding:'continuous',thickness:null,slat:0.1,spacing:0.05,double:false,
    roll:10,panel:2.5,meshHeight:2,mount:'clamps',louver:0.15
  }
  if(mode==='canopy')return {...common,purpose:'one',shape:'mono',attached:false,...presets.one,rise:0.65,
    overhang:0.2,roof:'poly',color:'#637d8c',frameColor:'#373f49',slab:null,drain:false,frames:null}
  error('Неизвестный тип проекта.')
}

function number(x,label,[min,max],integer=false) {
  if(typeof x==='string' && /^\d{1,5}(?:[.,]\d{1,6})?$/.test(x.trim())) x=Number(x.replace(',','.'))
  if(!Number.isFinite(x)||x<min||x>max||integer&&!Number.isInteger(x))
    error(label+' — '+(integer?'целое число ':'')+'от '+fmt(min)+' до '+fmt(max)+'.')
  return round(x)
}
function choice(value, options){
  if(typeof value!=='string'||!Object.hasOwn(options,value))error('Проверьте выбранные варианты комплектации.')
  return value
}
function bool(x) {
  if(typeof x!=='boolean')error('Проверьте переключатели проекта.')
  return x
}
const object=x=>x && typeof x==='object' && !Array.isArray(x)
function normalize(mode,input){
  const example=defaults(mode)
  const p={}
  if(!object(input))error('Отсутствуют параметры проекта.')
  const names={paint:paints,base:foundations,post:posts,purpose:purposes,shape:shapes,roof:roofs,
    cladding:{continuous:1,span:1},mount:{clamps:1,ties:1}}
  for(const [k,d] of Object.entries(example)){
    const v=Object.hasOwn(input,k)?input[k]:d
    if(Object.hasOwn(limits,k)){
      p[k]=d===null&&(v===null||v==='')?null:number(v,labels[k],limits[k],['rails','pileCount','frames'].includes(k))
    }else if(typeof d==='boolean')p[k]=bool(v)
    else if(k==='color'||k==='frameColor'){
      if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))error('Укажите цвет в формате #RRGGBB.')
      p[k]=v.toLowerCase()
    }else if(Object.hasOwn(names,k))p[k]=choice(v,names[k])
    else if(k==='section'){
      if(typeof v!=='string'||v.length>20)error('Проверьте сечение опоры.')
      p[k]=v.replace(/[xхXХ*]/g,'×').replace(/\s/g,'')
      if(p[k]&&!/^[1-9]\d{0,2}(?:×[1-9]\d{0,2})?$/.test(p[k]))error('Укажите размер опоры в мм, например 60×60 или 60.')
    }else if(k==='pile'){
      if(v!==''&&!piles.has(v))error('Для забора выберите доступную маркировку сваи из прайса.')
      p[k]=v
    }
  }
  if(p.sheetWork>p.sheetFull)error('Рабочая ширина не может превышать полную.')
  if(mode==='canopy'){
    if(p.base==='rubble')error('Выберите основание для навеса.')
    if(p.shape==='flat')p.rise=0
    else if(p.rise<=0)error('Укажите положительный подъём кровли или выберите плоскую крышу.')
    if(p.shape==='arch'&&p.rise>p.width/2+p.overhang+EPS)error('Для дуги окружности подъём не должен превышать половину ширины кровли.')
    if(p.roof==='none')p.drain=false
    return p
  }
  if(p.base==='slab')error('Выберите основание ограждения.')
  if(!Array.isArray(input.sides)||input.sides.length<(p.closed?3:1)||input.sides.length>16)
    error(p.closed?'Для замкнутого контура нужно от 3 до 16 сторон.':'Укажите от 1 до 16 сторон.')
  p.sides=Array.from(input.sides,(s,i)=>{
    if(!object(s))error('Проверьте сторону '+sideName(i)+'.')
    return {length:number(s.length,'Сторона '+sideName(i),[0.1,200]),material:choice(s.material,materials)}
  })
  if(sum(p.sides.map(s=>s.length))>500+EPS)error('Суммарная длина сторон не должна превышать 500 м.')
  const gates=input.openings===undefined?[]:input.openings
  if(!Array.isArray(gates)||gates.length>40)error('Добавьте не более 40 проёмов.')
  p.openings=Array.from(gates,g=>{
    if(!object(g))error('Проверьте проёмы.')
    const side=number(g.side,'Номер стороны',[0,p.sides.length-1],true)
    const type=choice(g.type,openings)
    const offset=number(g.offset,'Отступ',[0,200]), width=number(g.width,'Ширина проёма',[0.1,30])
    if(offset+width>p.sides[side].length+EPS)error(openings[type]+' за границей стороны '+sideName(side)+'. Проверьте отступ и ширину.')
    return {type,side,offset,width,auto:type!=='wicket'&&bool(g.auto===undefined?false:g.auto)}
  })
  if(p.section&&p.post!=='wood'&&p.wall!=null&&2*p.wall>=Math.min(...p.section.split('×').map(Number)))
    error('Толщина стенки не соответствует сечению опоры.')
  return p
}

// Длины не задают углы. Для замкнутого эскиза выбираем выпуклый вписанный
// многоугольник. Когда центр вне контура, у наибольшей стороны дуга > π.
function vertices(lengths,closed) {
  const n=lengths.length, twoPi=2*Math.PI
  let turns=[]
  if(closed) {
    const max=Math.max(...lengths), large=lengths.indexOf(max)
    if(2*max>=sum(lengths)-EPS)error('Контур не замыкается. Наибольшая сторона должна быть короче суммы остальных.')
    const angles=radius=>lengths.map(x=>2*Math.asin(Math.min(1,x/(2*radius))))
    let lo=max/2,hi=max
    const major=sum(angles(lo))<twoPi
    function increase(r){
      const a=angles(r)
      return major ? sum(a)<2*a[large] : sum(a)>twoPi
    }
    while(increase(hi))hi*=2
    for(let i=0;i<70;i++){
      const mid=(lo+hi)/2
      if(increase(mid))lo=mid
      else hi=mid
    }
    const a=angles(hi)
    if(major)a[large]=twoPi-a[large]
    turns=a.map((t,i)=>(t+a[(i+1)%n])/2)
  }else{
    // Открытая ломаная с условными углами без самопересечений.
    turns=lengths.map(()=>Math.PI/Math.max(2,n-1))
  }
  const v=[[0,0]]
  let angle=0
  lengths.forEach((l,i)=>{
    v.push([v[i][0]+l*Math.cos(angle),v[i][1]-l*Math.sin(angle)])
    angle+=turns[i]
  })
  if(closed)v[n]=v[0]
  return v
}

function fenceGeometry(p) {
  const lengths=p.sides.map(s=>s.length),v=vertices(lengths,p.closed)
  const sides=p.sides.map(({length,material},i)=>{
    const step=['mesh','welded'].includes(material)?Math.min(p.step,p.panel):p.step
    const gates=p.openings.filter(g=>g.side===i).sort((a,b)=>a.offset-b.offset)
    const spans=[],posts=[0],runs=[]
    let cursor=0
    function runTo(end) {
      const d=end-cursor
      if(d<-EPS)error('Проёмы пересекаются на стороне '+sideName(i)+'. Измените отступ или ширину.')
      if(d<EPS)return
      const count=ceil(d/step)
      runs.push([cursor,end])
      for(let j=1;j<=count;j++) {
        const to=j===count?end:cursor+d*j/count
        spans.push([posts.at(-1),to])
        posts.push(to)
      }
    }
    for(const g of gates) {
      runTo(g.offset)
      cursor=round(g.offset+g.width)
      posts.push(cursor)
    }
    runTo(length)
    return {a:v[i],b:v[i+1],length,material,posts,spans,openings:gates,runs}
  })
  const perimeter=round(sum(lengths)),net=round(perimeter-sum(p.openings.map(g=>g.width)))
  const spanCount=sum(sides.map(s=>s.spans.length))
  const postCount=sum(sides.map(s=>s.posts.length-1))+(p.closed?0:1)
  return {sides,perimeter,net,postCount,spanCount,area:round(net*p.height)}
}

function canopyGeometry(p) {
  const roofWidth=round(p.width+2*p.overhang),roofLength=round(p.length+2*p.overhang)
  const half=roofWidth/2,top=round(p.height+p.rise)
  let profile=[[-half,top],[half,p.height]], developed=Math.hypot(roofWidth,p.rise)
  let supportHeights=[top-p.rise*p.overhang/roofWidth,p.height+p.rise*p.overhang/roofWidth]
  if(p.shape==='gable') {
    profile=[[-half,p.height],[0,top],[half,p.height]]
    developed=2*Math.hypot(half,p.rise)
    supportHeights=Array(2).fill(p.height+p.rise*p.overhang/half)
  }else if(p.shape==='arch'&&p.rise>0){
    const R=(half*half+p.rise*p.rise)/(2*p.rise),angle=2*Math.atan2(p.rise,half)
    const y=x=>top-x*x/(R+Math.sqrt(Math.max(0,R*R-x*x)))
    profile=Array.from({length:65},(_,i)=>{
      const x=R*Math.sin((i/32-1)*angle)
      return [x,y(x)]
    })
    developed=R*2*angle
    supportHeights=Array(2).fill(y(p.width/2))
  }
  return {area:round(p.width*p.length),roofArea:p.roof==='none'?0:round(developed*roofLength),
    top,roofWidth,roofLength,developed,supportHeights,profile,frameCount:p.frames,
    postCount:p.frames==null?null:2*p.frames}
}

// Целые хлысты. Заготовки разных профилей не смешиваем. Пропил отнимается
// при каждом отрезе, кроме детали, которая доходит до заводского края.
function cutStock(r,key,name,parts) {
  if(!parts.length)return
  const {stock,kerf}=r.p, saw=kerf/1000, net=sum(parts)
  if(parts.some(x=>x>stock+EPS)) {
    r.warnings.push(name+' — деталь длиннее заготовки. Увеличьте длину хлыста или согласуйте стык.')
    if(r.test&&r.mode==='fence'){
      r.add(key,1,name+' · оценка по чистой длине',net,net,'м')
      r.exclusions.push('Без стыков и отходов длинных деталей')
      r.warnings.push('Для деталей длиннее заготовки в бюджет включена чистая длина. Запас на стыки и отходы требует уточнения.')
    }else r.add(key,1,name+' · нужен другой хлыст',net,null,'м')
    r.cuts.push({name,parts:'Макс. '+m(Math.max(...parts)),stock:'Свыше '+m(stock),waste:'Уточняется'})
    return
  }
  const bins=[],sizes=new Map()
  // Детали по убыванию, сначала заполняем ранее открытые хлысты.
  // Партии одинаковых длин не требуют повторного поиска с начала списка.
  for(const part of parts){
    const length=round(part,10)
    sizes.set(length,(sizes.get(length)||0)+1)
  }
  for(const [length,qty] of [...sizes].sort((a,b)=>b[0]-a[0])){
    const s=fmt(length)
    let index=0, left=qty
    while(left>0) {
      while(index<bins.length&&bins[index].free+EPS<length)index++
      if(index===bins.length)bins.push({free:stock,items:new Map()})
      const bin=bins[index]
      const count=Math.max(1,Math.min(left,Math.floor((bin.free+saw+EPS)/(length+saw))))
      bin.items.set(s,(bin.items.get(s)||0)+count)
      bin.free=Math.max(0,bin.free-count*(length+saw))
      left-=count
    }
  }
  const layout=new Map()
  for(const b of bins) {
    const pattern=[...b.items].map(([value,count])=>(count>1?count+'×':'')+value).join(' + ')
    const line=layout.get(pattern)||{count:0,waste:0}
    line.count++
    line.waste+=b.free
    layout.set(pattern,line)
  }
  for(const [pattern,{count,waste}] of layout)
    r.cuts.push({name,parts:pattern+' м',stock:count+' × '+m(stock),waste:m(waste)})
  r.add(key,1,name+' · '+bins.length+' × '+m(stock),net,bins.length*stock,'м')
}

function sheetCount(d,p){
  // Первый лист покрывает полную ширину, следующие — рабочую.
  return 1+ceil(Math.max(0,d-p.sheetFull)/p.sheetWork)
}
function withSpare(q,p){return ceil(q*(1+p.spare/100))}
function sheets(r,key,title,segments,height){
  // Детали одинаковой длины, боковые обрезки не переносятся через проём или угол.
  const p=r.p
  const count=sum(segments.map(d=>sheetCount(d,p)))
  if(count===0)return
  const order=withSpare(count,p)
  const area=sum(segments)*height,raw=order*p.sheetFull*height
  const overlap=(count-segments.length)*(p.sheetFull-p.sheetWork)*height
  const waste=Math.max(0,count*p.sheetFull*height-area-overlap)
  r.add(key,0,title+' · '+order+' лист. по '+m(height),area,raw,'м²')
  r.cuts.push({name:title,parts:count+' лист. · нахлёст '+fmt(overlap)+' м²',stock:order+' × '+m(p.sheetFull)+' × '+m(height),waste:fmt(waste)+' м², запас '+(order-count)+' шт.'})
}
function fenceMaterials(r) {
  const {geo:g,p}=r
  const groups=Object.fromEntries(Object.keys(materials).map(k=>[k,[]]))
  const widths=g.sides.flatMap(s=>s.spans.map(([a,b])=>b-a))
  const postSize=p.section?Number(p.section.split('×')[0])/1000:0
  for(const side of g.sides) {
    if(postSize && side.posts.some((x,i)=>i>0 && x-side.posts[i-1]<=postSize+EPS))
      error('Слишком близкие опоры на стороне '+sideName(g.sides.indexOf(side))+'. Уточните отступы проёмов, шаг или сечение.')
    if(side.material==='profile'&&p.cladding==='continuous'){
      groups.profile.push(...side.runs.map(([a,b])=>b-a))
    }else if(side.material==='chain'){
      groups.chain.push(...side.runs.map(([a,b])=>b-a))
    }else{
      side.spans.forEach(([a,b],i)=>{
        const id=side.material==='mixed'?(i%2?'picket':'profile'):side.material
        const clear=b-a-(id==='profile'&&p.cladding==='continuous'?0:postSize)
        groups[id].push(clear)
      })
    }
  }
  if(!postSize && (['mesh','welded','louver','picket','wood'].some(k=>groups[k].length)||p.cladding==='span'&&groups.profile.length))
    r.warnings.push('Сечение опоры не задано. Для ширины секций взято расстояние между осями.')
  if(groups.profile.length)sheets(r,'sheet','Профнастил',groups.profile,p.height)
  for(const id of ['picket','wood']) {
    const list=groups[id]
    if(!list.length)continue
    const n=sum(list.map(d=>{
      const face=Math.max(1,Math.floor((d+p.spacing)/(p.slat+p.spacing)+EPS))
      return face+(p.double?Math.max(1,face-1):0)
    }))
    const buy=withSpare(n,p)
    const name=id==='wood'?'Доска':'Евроштакетник'
    r.add(id==='wood'?'board':id,0,name+' · '+m(p.slat)+' × '+m(p.height),n,buy,'шт.')
    r.cuts.push({name,parts:n+' × '+m(p.height),stock:pcs(buy),waste:'Запас '+pcs(buy-n)})
    if(list.some(x=>x<p.slat-EPS))r.warnings.push(name+' — для узких секций потребуется подрезка по ширине.')
  }
  if(groups.chain.length){
    const layers=ceil(p.height/p.meshHeight)
    const length=sum(groups.chain)*layers
    const rolls=ceil(length*(1+p.spare/100)/p.roll)
    r.add('chain',0,'Рабица · рулон '+m(p.roll)+' × '+m(p.meshHeight),length/p.roll,rolls,'рул.')
    r.cuts.push({name:'Рабица',parts:m(length)+' · '+layers+' ряд.',stock:rolls+' × '+m(p.roll),waste:m(Math.max(0,rolls*p.roll-length))+' с запасом'})
    r.warnings.push('Для рабицы допускается соединение полотен. Уточните места стыков.')
  }
  for(const id of ['mesh','welded']) {
    if(!groups[id].length)continue
    const n=sum(groups[id].map(d=>ceil(d/p.panel)))*ceil(p.height/p.meshHeight)
    const buy=withSpare(n,p), name=id==='mesh'?'3D-панели':'Сварные секции'
    const waste=n*p.panel*p.meshHeight-sum(groups[id])*p.height
    r.add(id,0,name+' · '+m(p.panel)+' × '+m(p.meshHeight),n,buy,'шт.')
    r.cuts.push({name,parts:pcs(n),stock:pcs(buy),waste:fmt(Math.max(0,waste))+' м², запас '+(buy-n)+' шт.'})
  }
  if(groups.louver.length) {
    const n=ceil(p.height/p.louver),len=sum(groups.louver)*n
    const buy=withSpare(groups.louver.length*n,p)
    const meanWidth=len/(groups.louver.length*n)
    r.add('louver',0,'Ламели жалюзи · по ширине секций',groups.louver.length*n,buy,'шт.',
      r.test?moneyRound(fenceRates.louverMetre*meanWidth):undefined)
    if(r.test){
      const vertical=groups.louver.length*2*p.height, horizontal=2*sum(groups.louver)
      r.add('sideGuide',2,'Боковые направляющие жалюзи',vertical,vertical,'м')
      r.add('edgeTrim',2,'Верхние и нижние планки жалюзи',horizontal,horizontal,'м')
      r.warnings.push('Цена ламели рассчитана по средней длине секции.')
    }
    r.cuts.push({name:'Ламели',parts:n+' ряд. · '+m(len),stock:pcs(buy),waste:'Запас '+pcs(buy-n)})
  }
  if(groups.chain.length||groups.mesh.length||groups.welded.length){
    if(r.test)addMeshFasteners(r)
    else r.add('meshFit',2,p.mount==='clamps'?'Комплект хомутов для сетки':'Вязальная проволока для сетки',1,1,'компл.')
  }
  const title=posts[p.post]+(p.section?' '+p.section+' мм':'')+(p.wall&&p.post!=='wood'?' · стенка '+fmt(p.wall)+' мм':'')
  const h=(p.postHeight??(p.height+p.gap))+embedded(p)
  // Общая стойка смежных проёмов и совпадающие концы сторон оплачиваются один раз.
  const reinforced=new Set()
  if(r.test&&p.post==='steel'){
    for(const [i,s] of g.sides.entries())for(const o of s.openings){
      for(const x of [o.offset,o.offset+o.width]){
        const corner=x<EPS?i:Math.abs(x-s.length)<EPS?i+1:null
        reinforced.add(corner===null?i+'@'+round(x):p.closed?corner%g.sides.length:corner)
      }
    }
  }
  cutStock(r,p.post==='wood'?'woodPosts':'posts','Столбы · '+title,Array(g.postCount-reinforced.size).fill(h))
  if(reinforced.size)cutStock(r,'gatePosts','Усиленные опоры ворот и калиток',Array(reinforced.size).fill(h))
  if((p.postHeight??Infinity)<p.height+p.gap-EPS)r.warnings.push('Высота опор меньше высоты верха полотна. Проверьте проект.')
  if(p.rails&&widths.length)cutStock(r,'rails','Горизонтальные лаги',Array.from({length:p.rails},()=>widths).flat())
  if(p.post!=='wood')r.add('caps',2,'Заглушки столбов',g.postCount,g.postCount,'шт.')
  for(const [type,title] of Object.entries(openings)){
    const count=p.openings.filter(o=>o.type===type).length
    if(count)r.add(type,1,title+' · створки с заполнением и фурнитурой',count,count,'компл.')
    if(r.test&&type==='slide'&&count&&p.base!=='existing'){
      if(p.base==='pile')r.warnings.push('Для откатных ворот на сваях отдельно согласуйте закладную.')
      else r.add('slideBase',3,'Основание откатных ворот с закладной',count,count,'компл.')
    }
  }
  const drives=p.openings.filter(o=>o.auto).length
  if(drives){
    if(r.test)addGateDrives(r)
    else r.add('drive',2,'Автоматика ворот',drives,drives,'компл.')
  }
  // Сетка и сварные панели уже закреплены хомутами или проволокой.
  // Ручная норма саморезов относится только к оставшейся площади.
  const screwLength=sum(g.sides.filter(s=>!meshTypes.includes(s.material))
    .map(s=>sum(s.runs.map(([a,b])=>b-a))))
  if(p.fixings!=null&&screwLength<g.net-EPS)
    r.warnings.push('Ручной расход саморезов применяется только к заполнению без сетки и сварных панелей. Для них отдельно учтены хомуты или проволока.')
  if(screwLength>EPS)fasteners(r,round(screwLength*p.height))
  if(r.test){
    if(groups.profile.length)r.warnings.push('Ставка профнастила по С8 с покрытием 0,45 мм. Расход по указанным размерам листа.')
    if(groups.wood.length)r.warnings.push('Для пересчёта цены доски из кубометров взята толщина 20 мм. Уточните толщину и раскрой у поставщика.')
    if(groups.mesh.length||groups.chain.length)r.warnings.push('Ориентиры для 3D-панели 2,5 × 2,03 м и рулона рабицы 2 × 10 м. Уточните комплектацию и крепления.')
    if(reinforced.size)r.warnings.push('Для проёмов учтены отдельные усиленные опоры. Цена створок за комплект без автоматики.')
  }
}

function canopyMaterials(r) {
  const {geo:g,p}=r
  const centers=parkingCenters(p)
  if(centers.length&&(p.length+EPS<parkingCar.length||p.height+EPS<parkingCar.height||
    centers.some(x=>Math.abs(x)+parkingCar.width/2>p.width/2+EPS))){
    r.warnings.push('Размеры навеса меньше габаритов показанных автомобилей. Проверьте ширину, длину и высоту.')
  }
  if(p.roof!=='none'){
    const key={poly:'roofPoly',profile:'roofProfile',tile:'roofTile'}[p.roof]
    const n=p.shape==='gable'?2:1
    sheets(r,key,roofs[p.roof],Array(n).fill(g.roofLength),g.developed/n)
    fasteners(r,g.roofArea)
    r.warnings.push('Кровля рассчитана цельными листами от края до края ската. Нужна проверка доступных длин и узлов крепления.')
    if(p.drain&&r.test)addDrainage(r)
    else if(p.drain) {
      const length=g.roofLength*(p.shape==='mono'?1:2)
      r.add('gutter',2,'Желоба вдоль карниза',length,length,'м')
      r.add('drainage',7,'Водостоки и соединения'+(p.install?' с установкой':''),1,1,'компл.')
    }
  }
  if(p.frames!==null){
    const lengths=Array.from({length:p.frames},()=>g.supportHeights.map(h=>h+embedded(p))).flat()
    cutStock(r,'posts','Стойки навеса',lengths)
    r.add('frame',1,'Поперечные рамы без стоек по эскизу',p.frames,p.frames,'шт.')
    r.add('frameSet',1,'Продольные связи и прогоны',1,1,'компл.')
    r.warnings.push('Число рам задано вручную. Показаны две стойки на раму. Сечения, фермы и узлы проверяет конструктор.')
  }else{
    r.add('frameSet',1,'Каркас со стойками и связями',1,1,'компл.')
    r.warnings.push('Рамы и стойки на эскизе показаны условно. Количество и сечения уточнит конструктор.')
  }
  if(p.attached)r.warnings.push('Стена показана для ориентира. Возможность опирания на здание требует проверки.')
}

function fasteners(r,area) {
  const {p}=r
  if(p.fixings==null&&r.test){
    if(r.mode==='fence')addEstimatedFixings(r)
    else r.add('hardware',2,'Крепёж кровли в составе комплекта',1,1,'компл.')
  }else if(p.fixings==null){
    r.add('hardware',2,'Крепёж полотна или кровли · количество уточняется',null,null,'шт.')
  }else if(p.fixings>0){
    const n=ceil(area*p.fixings)
    r.add('hardware',2,'Крепёж по заданному расходу',n,withSpare(n,p),'шт.')
  }
}
function embedded(p){
  return ['rubble','concrete','unknown'].includes(p.base)?(p.depth??0):0
}
function baseItems(r){
  const {p,geo:g}=r
  if(p.base==='existing')return
  if(p.base==='unknown'&&!r.test){
    r.add('siteBase',3,'Основание по согласованию',null,null,'компл.')
    r.warnings.push('Основание и заглубление требуют уточнения. Проверьте длину опор перед закупкой.')
  }
  if(p.base==='pile'){
    const mark=r.mode==='fence'&&piles.get(p.pile)
    if(r.mode==='fence'&&p.install)
      r.exclusions.push('Монтаж стоек на сваи уточняется')
    if(mark&&p.pileCount){
      const n=p.pileCount
      r.add('pile',3,markName(mark),n,n,'шт.',mark.unit)
      r.add('head',3,'Оголовки Ø'+mark.diam,n,n,'шт.',mark.head)
      if(p.install) {
        r.add('pileInstall',5,'Монтаж свай с оголовками',n,n,'шт.',mark.work)
        r.warnings.push(terms.separate,terms.rental)
      }
      r.warnings.push('Сваи и количество выбраны вручную. Применимость проверяет инженер.')
    }else{
      if(r.test){
        addPileReserve(r,r.mode==='fence'?[...piles.values()]:catalog,mark)
        if(p.install)r.warnings.push(terms.separate,terms.rental)
      }else{
        r.add('pileSet',3,'Свайное основание по проекту',null,null,'компл.')
        r.warnings.push('Маркировка и количество свай требуют согласования.')
      }
    }
    // Сохраняем введённое количество для проверки схемы, не назначая цену за произвольное число свай.
    if(r.mode==='fence'&&p.pileCount!=null&&p.pileCount!==g.postCount)
      requestPrice(r,['pile','head','pileInstall','pileSet'],'Свай '+p.pileCount+', опор '+g.postCount+'. Уточните схему основания.')
  }
  if(p.base==='slab') {
    const volume=p.slab?g.area*p.slab:r.test?g.area*0.15:null
    r.add('slab',3,'Бетон плиты в границах основания',volume,volume,'м³')
    if(!p.slab)r.warnings.push(r.test?'Для оценки плиты принято 0,15 м³ бетона на м². Укажите проектную толщину для пересчёта.':'Для объёма бетона укажите толщину плиты по проекту.')
    if(r.test)r.warnings.push('В строке плиты учтён только бетон. Армирование, подготовку площадки и заливку оценивают отдельно.')
  }
  if(['rubble','concrete'].includes(p.base)||(p.base==='unknown'&&r.test)){
    if(r.test&&p.depth===0){
      r.warnings.push('Заглубление равно нулю. Материал лунок в бюджет не включён.')
      return
    }
    let volume=null
    if(r.test||g.postCount&&p.depth&&p.hole){
      // Одинаковое сечение для резерва и явного ввода тех же размеров лунки.
      // Сечение и глубину из бюджетного примера в конструкцию не переносим.
      const count=g.postCount??budgetSupports(r)
      const d=p.hole??0.2,depth=p.depth??1.2
      const section=p.section||(r.test?(p.post==='wood'?'100':'60'):'0')
      const [a,b=a]=section.split('×').map(mm=>Number(mm)/1000)
      const circular=p.post==='round'
      const fits=(circular?a:Math.hypot(a,b))<d
      if(!fits&&p.hole&&p.section)error('Проверьте диаметр лунки и сечение стойки.')
      if(fits){
        const area=circular?Math.PI*(a/2)**2:a*b
        volume=(Math.PI*(d/2)**2-area)*depth*count
        if(!a)r.warnings.push('Объём лунок указан без вычета стойки. Не задано сечение.')
        else if(r.test&&(!p.section||!p.depth||!p.hole)){
          const label=circular?'Ø'+fmt(a*1000):fmt(a*1000)+' × '+fmt(b*1000)
          r.warnings.push('Для оценки основания принято опор — '+count+', лунка Ø'+fmt(d*1000)+' мм, глубина '+fmt(depth)+' м. Вычтено сечение стойки '+label+' мм. Размеры уточняются по проекту.')
        }
      }else{
        r.review.push('Уточните диаметр лунки и сечение опоры. Расход материала не определён.')
      }
      if(r.test&&r.mode==='fence'&&p.depth==null){
        r.exclusions.push('Без подземной части стоек')
        r.warnings.push('Резерв основания учитывает материал лунок. Длина стоек под землёй и обработка этой части не включены. Введите заглубление в разделе «Каркас».')
      }
    }else r.warnings.push('Уточните диаметр и глубину лунок, а также количество стоек для расчёта объёма. Раскрой учитывает только заданные длины.')
    if(p.base==='unknown'){
      r.add('siteBase',3,'Резерв на основание · по цене бетона',volume,volume,'м³')
      r.warnings.push('Тип основания не выбран. Если оно уже готово, выберите «Готовое основание», чтобы снять резерв.')
    }else r.add(p.base,3,p.base==='concrete'?'Бетон лунок':'Материал забутовки',volume,volume,'м³')
  }
}
function services(r){
  const {p,geo:g}=r,fence=r.mode==='fence'
  const unit=fence?'м':'м²',qty=fence?g.net:g.area
  if(fence&&r.test)addFrameBudget(r)
  else{
    r.add('consumables',2,'Расходные материалы',1,1,'компл.')
    if(p.paint!=='none')r.add('coating',4,'Обработка каркаса · '+paints[p.paint].toLowerCase(),1,1,'компл.')
    if(qty>0)r.add('fabrication',4,'Изготовление каркаса без окраски и створок',qty,qty,unit)
  }
  if(p.install) {
    if(qty>0)r.add('assembly',5,fence&&r.test?'Монтаж заполнения':'Сборка конструкции без основания и проёмов',qty,qty,unit)
    if(fence&&r.test){
      // Монтаж свай отдельно по каталогу. Без доплаты за повторную установку опор.
      if(p.base!=='pile')r.add('postInstall',5,'Установка и выверка опор',g.postCount,g.postCount,'шт.')
      const wickets=p.openings.filter(o=>o.type==='wicket').length,gates=p.openings.length-wickets
      if(gates)r.add('openingInstall',5,'Монтаж ворот',gates,gates,'компл.')
      if(wickets)r.add('wicketInstall',5,'Монтаж калиток',wickets,wickets,'компл.')
    }else if(fence&&p.openings.length)r.add('openingInstall',5,'Установка ворот и калиток',p.openings.length,p.openings.length,'шт.')
  }
  if(p.delivery && !(r.test&&!fence))r.add('delivery',6,'Доставка на один объект',1,1,'рейс')
}

// Временные ставки описывают только образцы из локального расчёта.
// При другой комплектации оставляем геометрию, не придумывая доплату.
function requestPrice(r,keys,reason){
  const rows=r.rows.filter(row=>keys.includes(row.key))
  if(!rows.length)return
  for(const row of rows){
    row.price=null
    row.sum=null
  }
  r.review.push(reason)
}
function checkFenceRates(r){
  const {p}=r,ref=defaults('fence')
  if(p.thickness!=null&&p.thickness!==0.45)
    requestPrice(r,['sheet'],'Уточните цену профлиста толщиной '+fmt(p.thickness)+' мм.')
  if(p.panel!==ref.panel||![ref.meshHeight,2.03].includes(p.meshHeight))
    requestPrice(r,['mesh'],'Уточните цену 3D-панели '+fmt(p.panel)+' × '+fmt(p.meshHeight)+' м.')
  if(p.post!=='wood'){
    const sizes=p.section.split('×').map(Number)
    if((p.section&&sizes.some(mm=>mm!==60))||(p.wall!=null&&p.wall!==2))
      requestPrice(r,['posts'],'Уточните цену трубы для выбранного сечения и толщины стенки.')
  }
  for(const [type,label] of Object.entries(openings)){
    const width=type==='wicket'?1:4
    const custom=p.openings.filter(o=>o.type===type&&(o.width!==width||p.height!==ref.height))
    if(custom.length)requestPrice(r,[type],label+' — уточните цену по размерам проёма.')
  }
}
function checkCanopyRates(r){
  const {p}=r,ref=defaults('canopy')
  const reasons=[]
  if(p.overhang!==ref.overhang)reasons.push('свес '+m(p.overhang))
  if(p.frames!=null&&p.frames!==budgetFrameCount(p.length))reasons.push('количество рам — '+p.frames)
  if(p.height!==ref.height)reasons.push('высота '+m(p.height))
  if(p.shape!=='flat'&&p.rise!==ref.rise)reasons.push('подъём '+m(p.rise))
  if(p.attached)reasons.push('примыкание к стене')
  if(p.paint!==ref.paint)reasons.push(paints[p.paint].toLowerCase())
  if(p.roof!=='none'&&(p.sheetFull!==ref.sheetFull||p.sheetWork!==ref.sheetWork||
     p.spare!==ref.spare||p.fixings!==ref.fixings))reasons.push('комплектация кровли')
  if(reasons.length)
    requestPrice(r,['canopySet'],'Уточните цену навеса с учётом изменений ('+reasons.join(', ')+').')
}
function priceCanopyPackage(r){
  const {p}=r
  const quote=canopyQuote(p)
  // Количества остаются в спецификации. Материалы, изготовление, окраска
  // и монтаж уже учтены в стоимости типового комплекта.
  const covered=new Set(['roofPoly','roofProfile','roofTile','posts','frame','frameSet',
    'hardware','consumables','fabrication','coating','assembly'])
  for(const row of r.rows)if(covered.has(row.key))row.included=true
  const packageCost=quote.full-quote.delivery-(p.install?0:quote.assembly)
  const canopy={mono:'Односкатный навес',gable:'Двускатный навес',arch:'Арочный навес',flat:'Навес с плоской крышей'}
  const name=[canopy[p.shape],roofs[p.roof],p.install?'с монтажом':'без монтажа'].join(' · ')
  r.add('canopySet',1,name,1,1,'компл.',packageCost)
  if(p.delivery)r.add('delivery',6,'Доставка на один объект',1,1,'рейс',quote.delivery)
  r.warnings.unshift(...quote.notes)
}

function describe(r) {
  const {p,geo:g,params:a}=r
  const add=(name,value)=>a.push([name,value])
  let hasSheets=p.roof!=='none'
  if(r.mode==='fence'){
    const gates=p.openings.filter(o=>o.type!=='wicket').length
    r.stats=[[p.closed?'Периметр':'Длина контура',m(g.perimeter)],['Без проёмов',m(g.net)],
      ['Опоры',pcs(g.postCount)],['Пролёты',pcs(g.spanCount)],['Ворота / калитки',gates+' / '+(p.openings.length-gates)],
      ['Площадь заполнения',fmt(g.area)+' м²']]
    add('Контур',p.closed?'Замкнутый':'Открытый')
    add('Высота полотна',m(p.height))
    add('Шаг опор','До '+m(p.step))
    add('Цвет',colors(p.color))
    p.sides.forEach((s,i)=>add('Сторона '+sideName(i),m(s.length)+' · '+materials[s.material]))
    p.openings.forEach((o,i)=>add('Проём '+(i+1),openings[o.type]+' · '+sideName(o.side)+' · отступ '+m(o.offset)+' · ширина '+m(o.width)+(o.auto?' · автоматика':'')))
    const has=(...keys)=>p.sides.some(s=>keys.includes(s.material))
    hasSheets=has('profile','mixed')
    if(hasSheets) {
      add('Обшивка',p.cladding==='span'?'Между опорами':'Поверх опор')
      if(p.thickness)add('Толщина листа',fmt(p.thickness)+' мм')
    }
    if(has('picket','wood','mixed')){
      add('Планка и зазор',m(p.slat)+' / '+m(p.spacing))
      add('Заполнение',p.double?'Шахматное':'Одностороннее')
    }
    if(has('chain'))add('Длина рулона',m(p.roll))
    if(has('mesh','welded'))add('Ширина панели',m(p.panel))
    if(has('mesh','welded','chain')) {
      add('Высота сетки',m(p.meshHeight))
      add('Крепление',p.mount==='clamps'?'Хомуты':'Вязальная проволока')
    }
    if(has('louver'))add('Шаг ламелей',m(p.louver))
    add('Опоры',posts[p.post]+(p.section?' · '+p.section+' мм':''))
    if(p.wall&&p.post!=='wood')add('Стенка',fmt(p.wall)+' мм')
    add('Столб над землёй',m(p.postHeight??p.height+p.gap))
    add('Просвет',m(p.gap))
    add('Ряды лаг',String(p.rails))
    if(p.base==='pile'){
      if(p.pile)add('Марка сваи',markName(piles.get(p.pile)))
      add('Сваи',pcs(p.pileCount))
    }
    if(p.sides.length>1)r.warnings.push(p.closed?'Углы участка условны. Контур построен по длинам сторон на окружности.':'Направления сторон показаны условно по заданным длинам.')
  }else{
    r.stats=[['Габариты',[p.length,p.width,p.height].map(x=>fmt(x)).join(' × ')+' м'],['В плане',fmt(g.area)+' м²'],
      ['Площадь кровли',p.roof==='none'?'Без кровли':fmt(g.roofArea)+' м²'],['Верхняя точка',m(g.top)],
      ['Опоры',pcs(g.postCount)],['Рамы',pcs(g.frameCount)]]
    add('Назначение',purposes[p.purpose])
    add('Конструкция',shapes[p.shape])
    add('Размещение',p.attached?'У стены':'Отдельно')
    add('Длина и ширина',m(p.length)+' × '+m(p.width))
    add('До карниза',m(p.height))
    add('Подъём',m(p.rise))
    add('Свес',m(p.overhang))
    add('Покрытие',roofs[p.roof])
    if(hasSheets)add('Цвет кровли',colors(p.color))
    add('Цвет каркаса',colors(p.frameColor))
    add('Рамы по проекту',pcs(p.frames))
    add('Водоотведение',yes(p.drain))
    if(p.base==='slab'&&p.slab)add('Толщина плиты',m(p.slab))
  }
  if(hasSheets){
    add('Ширина рабочая / полная',m(p.sheetWork)+' / '+m(p.sheetFull))
    add('Нахлёст',fmt(1000*(p.sheetFull-p.sheetWork))+' мм')
  }
  add('Заготовка и пропил',m(p.stock)+' / '+fmt(p.kerf)+' мм')
  add('Запас заполнения',fmt(p.spare)+' %')
  if(p.fixings!=null){
    if(r.mode==='canopy')add('Расход крепежа',fmt(p.fixings)+' шт./м²')
    else if(g.sides.some(s=>!meshTypes.includes(s.material)&&s.runs.length))
      add('Саморезы без сетки и панелей',fmt(p.fixings)+' шт./м²')
  }
  add('Основание',r.test&&p.base==='unknown'&&p.depth!==0?'Уточняется, учтён резерв на материал':foundations[p.base])
  if(['concrete','rubble','unknown'].includes(p.base)&&p.depth!=null)add('Заглубление',m(p.depth))
  if(['concrete','rubble'].includes(p.base)&&p.hole)add('Диаметр лунки',m(p.hole))
  add('Покраска',r.test&&p.paint==='unknown'&&r.mode==='fence'&&r.rows.some(x=>x.key==='coating')?'Оценка по грунт-эмали':paints[p.paint])
  add('Монтаж',yes(p.install))
  add('Доставка',yes(p.delivery))
}
function subtotal(rows){
  const priced=rows.filter(row=>!row.included)
  if(rows.length&&!priced.length||priced.some(row=>row.sum==null))return null
  return sum(priced.map(row=>Math.round(row.sum*100)))/100
}
export function finalize(r){
  r.rows.sort((a,b)=>a.cat-b.cat)
  r.totals=categories.map((label,i)=>subtotal(r.rows.filter(row=>row.cat===i)))
  r.total=r.review.length?null:subtotal(r.rows)
  r.partial=r.test&&r.total===null
  // Делим целые копейки. На границе половины копейки округляем как ROUND в XLSX.
  r.unitPrice=null
  if(r.total!==null && r.mode!=='both'){
    const basis=r.mode==='fence'?r.geo.perimeter:r.geo.area
    r.unitPrice=moneyRound(r.total/basis)
  }
  r.exclusions=[...new Set(r.exclusions)]
  r.warnings=[...new Set([...r.review,...r.exclusions,...r.warnings])]
  return r
}
export function calculate(mode,input,test=false) {
  const p=normalize(mode,input)
  const fence=mode==='fence'
  const r={mode,p,title:fence?'Проект забора':'Проект навеса',stats:[],params:[],rows:[],cuts:[],
    warnings:[],review:[],exclusions:[],test:test===true,geo:fence?fenceGeometry(p):canopyGeometry(p)}
  r.add=(key,cat,name,net,buy,unit,confirmed)=>{
    // То же количество, что в ведомости и выгрузке. Закупку округляем вверх
    // до тысячных, денежное произведение — один раз до целой копейки.
    const row={key,name,cat,net:net==null?null:round(net,3),buy:buy==null?null:ceil(buy*1000)/1000,unit}
    const price=confirmed??priceFor(row,p,r.test)
    const amount=price==null||row.buy==null?null:Math.round(Math.round(row.buy*1000)*Math.round(price*100)/1000)/100
    r.rows.push({...row,price,sum:amount})
  }
  if(fence)fenceMaterials(r)
  else canopyMaterials(r)
  baseItems(r)
  services(r)
  describe(r)
  if(r.test&&fence)checkFenceRates(r)
  if(r.test&&!fence){
    priceCanopyPackage(r)
    checkCanopyRates(r)
  }
  if(!r.test&&r.rows.some(row=>row.sum==null))r.warnings.unshift('Общая стоимость требует согласования цен и комплектации.')
  delete r.add
  return finalize(r)
}

export function combine(fence,canopy) {
  if(fence.mode!=='fence'||canopy.mode!=='canopy'||fence.test!==canopy.test)error('Для общей сметы нужны забор и навес с одинаковым режимом цен.')
  const r={mode:'both',title:'Забор и навес',test:fence.test,stats:[],params:[],rows:[],cuts:[],warnings:[],review:[],exclusions:[]}
  for(const item of [fence,canopy]) {
    const prefix=(item.mode==='fence'?'Забор':'Навес')+' · '
    for(const k of ['stats','params']) r[k].push(...item[k].map(([label,v])=>[prefix+label,v]))
    for(const row of item.rows) {
      if(row.key==='delivery'){
        const existing=r.rows.find(x=>x.key==='delivery')
        if(!existing)r.rows.push({...row})
        else if(r.test&&row.sum>existing.sum)Object.assign(existing,row)
      }else r.rows.push({...row,name:prefix+row.name})
    }
    r.cuts.push(...item.cuts.map(x=>({...x,name:prefix+x.name})))
    r.review.push(...item.review.map(note=>prefix+note))
    r.exclusions.push(...item.exclusions.map(note=>prefix+note))
    r.warnings.push(...item.warnings.filter(note=>!item.review.includes(note)&&!item.exclusions.includes(note)))
  }
  if(fence.p.delivery&&canopy.p.delivery)r.warnings.push('Доставка по одному адресу учтена один раз.')
  return finalize(r)
}
