import {moneyRound} from './budget.js'

// Временные ставки в рублях для локальной сметы. Источники в YARD-PRICES.md.
// Цены желоба и трубы за целую заготовку, фасонных частей за штуку, работ за метр.
export const drainageRates = {
  gutter3m:552.50, pipe3m:668.50,
  funnel:361.50, elbow:222.50, outlet:212.50,
  gutterJoint:200, pipeJoint:120, endCap:98,
  bracket:65.50, clamp:90,
  gutterInstall:290, pipeInstall:285
}

const ceil=n=>Math.ceil(n-1e-9)
const perMetre=piece=>moneyRound(piece/3)

// Сценарий для бюджета. Количество деталей не определяет схему водоотвода.
export function addDrainage(r){
  const {p,geo:g}=r, price=drainageRates
  const runs=p.shape==='mono'?1:2
  const length=runs*g.roofLength
  const drops=runs*ceil(g.roofArea/runs/50)
  const height=drops*p.height
  // Отрезки считаем отдельно на каждом карнизе и спуске. Монтаж только по чистой длине.
  const gutters=ceil(g.roofLength/3), pipes=ceil(p.height/3)
  r.add('gutter',2,'Желоба · отрезки по 3 м',length,3*gutters*runs,'м',perMetre(price.gutter3m))
  r.add('drainPipe',2,'Водосточные трубы · отрезки по 3 м',height,3*pipes*drops,'м',perMetre(price.pipe3m))
  const part=(key,name,count)=>{
    if(count>0)r.add(key,2,name,count,count,'шт.',price[key])
  }
  part('gutterJoint','Соединители желобов',runs*(gutters-1))
  part('endCap','Заглушки желобов',runs*2)
  part('bracket','Кронштейны желобов',runs*(ceil(g.roofLength/0.6)+1))
  part('funnel','Водосточные воронки',drops)
  part('elbow','Колена водосточных труб 45°',drops*2)
  part('outlet','Наконечники водосточных труб',drops)
  part('clamp','Хомуты водосточных труб',drops*(ceil(p.height/1.5)+1))
  part('pipeJoint','Муфты водосточных труб',drops*(pipes-1))
  if(p.install){
    r.add('gutterInstall',5,'Монтаж желобов с кронштейнами',length,length,'м',price.gutterInstall)
    r.add('pipeInstall',5,'Монтаж водосточных труб',height,height,'м',price.pipeInstall)
  }
  r.warnings.push('Для оценки выбран пластиковый водосток 120/80 мм со спусками до земли. Схему и крепления нужно уточнить по проекту.')
}
