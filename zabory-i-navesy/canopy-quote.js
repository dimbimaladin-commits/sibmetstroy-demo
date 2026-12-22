import {canopyRates as rates} from './canopy-rates.js'

// Линейная интерполяция между двумя соседними точками. За пределами таблицы
// берём ближайший край. Пересчёт за границами учитывается отдельно.
function between(points,x) {
  points.sort((a,b)=>a[0]-b[0])
  const i=points.findIndex(([at])=>at>=x)
  if(i<0)return points.at(-1)[1]
  if(i===0)return points[0][1]
  const [a,start]=points[i-1],[b,end]=points[i]
  return start+(end-start)*(x-a)/(b-a)
}

// Для размеров между типовыми оцениваем отдельно ширину пролёта и длину.
// На участках с единственным пролётом сопоставляем периметры. За крайними
// размерами всей таблицы пересчитываем по площади. Выезд остаётся фиксированным.
function bySize(width,length,shape,roof) {
  const rows=rates.packages.filter(row=>row[shape]?.[roof]!=null)
  const clamp=(n,values)=>Math.min(Math.max(...values),Math.max(Math.min(...values),n))
  const w=clamp(width,rows.map(row=>row.width))
  const l=clamp(length,rows.map(row=>row.length))
  const lengths=new Set(rows.map(row=>row.length))
  const prices=[]
  for(const size of lengths){
    const group=rows.filter(row=>row.length===size)
    const span=clamp(w,group.map(row=>row.width))
    const net=between(group.map(row=>[row.width,row[shape][roof]-rates.delivery]),span)
    prices.push([size,net*(w+size)/(span+size)])
  }
  return between(prices,l)*(width/w)*(length/l)
}

// Доплата за сотовый ПК в односкатных моделях известна для 3×6, 4×6 и 6×6.
// Переносим только её отношение к доплате за профнастил того же размера.
// Для двускатных каркасов и металлочерепицы сравниваем комплекты без выезда.
function estimate(width,length,shape,roof) {
  const priced=key=>bySize(width,length,shape,key)
  if(roof==='profile'||(shape==='mono'?roof==='none':roof==='poly'))return priced(roof)
  if(shape==='mono'&&roof==='poly'){
    const shares=rates.packages.filter(r=>r.mono.poly!=null).map(({width,mono})=>
      [width,(mono.poly-mono.none)/(mono.profile-mono.none)])
    const frame=priced('none')
    return frame+(priced('profile')-frame)*between(shares,width)
  }
  const ratios=rates.packages.filter(r=>r.gable?.[roof]!=null).map(({width,gable})=>
    [width,(gable[roof]-rates.delivery)/(gable.profile-rates.delivery)])
  return priced('profile')*between(ratios,width)
}

export function canopyQuote(p) {
  if(![p?.width,p?.length].every(x=>Number.isFinite(x)&&x>0))
    throw new RangeError('Проверьте длину и ширину навеса.')
  if(!['mono','gable','arch','flat'].includes(p.shape)||!['none','poly','profile','tile'].includes(p.roof))
    throw new RangeError('Проверьте форму и материал кровли.')
  const {delivery,assemblyShare}=rates
  if(!Number.isSafeInteger(delivery)||delivery<0||!Number.isFinite(assemblyShare)||assemblyShare<0||assemblyShare>=1)
    throw new RangeError('Проверьте стоимость доставки и долю монтажа.')
  const shape=p.shape==='arch'?'gable':p.shape==='flat'?'mono':p.shape
  const width=Math.min(p.width,p.length),length=Math.max(p.width,p.length)
  const row=rates.packages.find(r=>r.width===width&&r.length===length)
  const listed=row?.[shape]?.[p.roof]
  const exact=shape===p.shape&&listed!=null
  const full=listed??Math.round(delivery+estimate(width,length,shape,p.roof))
  if(!Number.isSafeInteger(full)||full<=delivery)throw new RangeError('Проверьте размеры и тарифы навеса.')
  const assembly=Math.round((full-delivery)*assemblyShare)
  const notes=[]
  if(p.width>p.length)notes.push('Для оценки цены ширина и длина поменяны местами. Ориентацию пролёта нужно уточнить.')
  if(p.shape==='arch')notes.push('Точную стоимость арочной кровли уточнит специалист.')
  else if(p.shape==='flat')notes.push('Точную стоимость плоской кровли уточнит специалист.')
  else if(listed==null)notes.push('Точную стоимость навеса уточним после проверки размеров и покрытия.')
  if(p.install===false)notes.push('Монтаж исключён из стоимости навеса.')
  if(p.delivery===false)notes.push('Базовый выезд исключён из стоимости.')
  return {full,delivery,assembly,notes,exact}
}
