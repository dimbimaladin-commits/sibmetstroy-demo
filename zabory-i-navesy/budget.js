// Временные ставки для локального расчёта. Выборка и единицы в YARD-AVERAGES.md.
// Никаких изменений входных размеров, схемы опор или подтверждённого прайса.
export const budgetRates={
  pineCube:26372.22, // руб./м³ бруса
  slideDrive:28721.01, swingDrive:59221.49, // руб./комплект
  meshClamp:72.50, wireKg:177,
  railWork:150, // руб./м лаги
  weldSupplies:18.25, // руб./м ограждения с двумя рядами лаг
  primer:575, powder:435, // руб./м² поверхности
  readyMix:8180 // руб./м³ смеси для навеса
}
const ceil=x=>Math.ceil(x-1e-9)

// Ставка округляется до копейки перед умножением на количество в ведомости.
// У результата деления или среднего половина копейки может потерять несколько
// единиц двоичной точности. Учитываем их только на самой границе округления.
export function moneyRound(value){
  const cents=Math.abs(value)*100
  const half=Math.floor(cents)+0.5
  const atHalf=Math.abs(cents-half)<=4*Number.EPSILON*cents
  return Math.sign(value)*Math.round(atHalf?half:cents)/100
}

// Базовую цену переводим из рублей в копейки, размеры из метров в микрометры.
// В engine размеры нормализованы до шести знаков после запятой.
// Считаем произведение целыми числами, чтобы отличить полкопейки от значения
// чуть ниже неё даже при расчёте площади рулона или объёма доски.
export function priceBySize(rubles,...metres){
  if(!Number.isFinite(rubles)||rubles<=0||metres.some(x=>!Number.isFinite(x)||x<=0))return null
  let numerator=BigInt(Math.round(rubles*100)),denominator=1n
  for(const length of metres){
    numerator*=BigInt(Math.round(length*1e6))
    denominator*=1_000_000n
  }
  return Number((numerator+denominator/2n)/denominator)/100
}
const fmt=x=>x.toLocaleString('ru-RU',{maximumFractionDigits:3})
function section(p){
  const [a,b=a]=(p.section||(p.post==='wood'?'100':'60')).split('×').map(Number)
  return [a/1000,b/1000]
}
function perimeter(p){
  const [a,b]=section(p)
  return p.post==='round'?Math.PI*a:2*(a+b)
}
export function timberPrice(p){
  const [a,b]=section(p)
  return priceBySize(budgetRates.pineCube,a,b)
}

export function addGateDrives(r){
  const rates=budgetRates
  for(const [type,label,price] of [['slide','откатных',rates.slideDrive],['swing','распашных',rates.swingDrive]]){
    const qty=r.p.openings.filter(o=>o.type===type&&o.auto).length
    if(qty)r.add('drive',2,'Автоматика для '+label+' ворот',qty,qty,'компл.',price)
  }
  r.warnings.push('Автоматика оценена за комплект оборудования. Модель, подключение и настройку нужно согласовать.')
}

export function addMeshFasteners(r){
  const {p,geo:g}=r
  // Смежные пролёты одной стороны делят крепления. Углы считаем по обеим сторонам.
  const posts=g.sides.reduce((n,s)=>{
    if(!['chain','mesh','welded'].includes(s.material))return n
    return n+new Set(s.spans.flat()).size
  },0)
  if(!posts)return
  const layers=ceil(p.height/p.meshHeight)
  const levels=layers*Math.max(2,ceil(p.height/layers/0.6))
  if(p.mount==='clamps'){
    const qty=posts*levels
    r.add('meshFit',2,'Хомуты для сетки с крепежом',qty,qty,'шт.',budgetRates.meshClamp)
    r.warnings.push('Оценка крепления сетки — '+levels+' хом. на опору. На углах учтены обе стороны.')
  }else{
    const length=posts*(ceil(p.height/0.4)+1)*(perimeter(p)+0.15)
    const kg=length/111
    r.add('meshFit',2,'Вязальная проволока 1,2 мм',kg,ceil(kg),'кг',budgetRates.wireKg)
    r.warnings.push('Проволока оценена с шагом вязки 0,4 м и запасом 15 см на скрутку. Закупка округлена до килограмма.')
  }
}

export function addEstimatedFixings(r){
  const {p}=r
  const amount=key=>r.rows.find(x=>x.key===key)?.net||0
  // Хомуты и проволока для сетки уже учтены в отдельной строке.
  const sheet=amount('sheet')*5.5
  const slats=(amount('picket')+amount('board'))*2*p.rails
  const qty=ceil(sheet+slats+4*amount('louver'))
  if(!qty)return
  r.add('hardware',2,'Крепёж заполнения · оценка',qty,ceil(qty*(1+p.spare/100)),'шт.')
  r.warnings.push('Крепёж оценён по типу заполнения. Свой расход можно указать на вкладке «Материал».')
}

export function addFrameBudget(r){
  const {p,geo:g}=r
  const metres=key=>r.rows.find(row=>row.key===key)?.net||0
  const rails=metres('rails')
  const rates=budgetRates
  if(p.post==='wood'&&!p.section)r.warnings.push('Цена деревянных столбов оценена по брусу 100 × 100 мм. Уточните сечение в параметрах каркаса.')
  if(rails>0){
    r.add('fabrication',4,'Сборка каркаса · '+p.rails+' ряд. лаг',g.net,g.net,'м',moneyRound(rates.railWork*p.rails))
    if(p.post!=='wood')r.add('consumables',2,'Электроды и диски для сборки каркаса',g.net,g.net,'м',moneyRound(rates.weldSupplies*p.rails/2))
  }
  if(p.paint==='none')return
  const area=metres('posts')*perimeter(p)+metres('gatePosts')*0.32+rails*0.12
  if(!area)return
  const powder=p.paint==='powder'
  const name=powder?'Порошковая окраска':'Грунт-эмаль в два слоя'
  r.add('coating',4,name+(p.paint==='unknown'?' · оценка':''),area,area,'м²',powder?rates.powder:rates.primer)
  if(p.paint==='unknown')r.warnings.push('До выбора окраски в смету заложена грунт-эмаль. В разделе «Каркас» можно сменить покрытие или отключить окраску.')
}

// Число рам и опор для бюджетного резерва. Не передаётся в чертёж и в параметры проекта.
export function budgetFrameCount(length){
  return ceil(length/3)+1
}

export function budgetSupports(r){
  if(r.geo.postCount!=null)return r.geo.postCount
  const count=2*budgetFrameCount(r.p.length)
  r.warnings.push('Для оценки основания навеса принято '+count+' опор. Укажите число рам в разделе «Конструкция». Схему опор проверяет специалист.')
  return count
}

export function addPileReserve(r,rows,selected){
  const {p}=r
  const count=p.pileCount??budgetSupports(r)
  const avg=field=>moneyRound(rows.reduce((n,x)=>n+x[field],0)/rows.length)
  const rate=key=>selected?selected[key]:avg(key)
  r.add('pile',3,selected?'Свая '+selected.type+' Ø'+selected.diam+' × '+selected.len+' мм':'Винтовые сваи · марка уточняется',count,count,'шт.',rate('unit'))
  r.add('head',3,'Оголовки · оценка',count,count,'шт.',rate('head'))
  if(p.install)r.add('pileInstall',5,'Монтаж свай с оголовками · оценка',count,count,'шт.',rate('work'))
  r.warnings.push((p.pileCount==null?'В бюджете одна свая на опору. ':'')+'Марку и количество для строительства должен подтвердить инженер.')
}
