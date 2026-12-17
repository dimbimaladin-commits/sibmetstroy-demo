import {withDemoGrid} from './domain.js'
import {defaultHome,estimateHome,shape,transfer} from './rates.js'
import {estimatePiles,markName} from './piles.js'

// Условная сетка для бюджета. Несущую способность и грунт она не учитывает.
const pile={type:'СВЛ',diam:108,len:2500,install:true}

export const expenses={decks:'Настил террас',networks:'Коммуникации',amenities:'Баня и купели',other:'Прочие затраты'}

// Сохраняем только проверенные параметры. Итоги клиента не принимаются.
export function resortQuote(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new RangeError('Проверьте параметры базы отдыха.')
 const items=Object.fromEntries(Object.entries(expenses).map(([k,label])=>[k,integer(input[k]===''?0:input[k],label)]))
 const extra=Object.values(items).reduce((a,b)=>a+b,0)
 const q=resortEstimate({...input,extra})
 return {...q,items,ownStudio:!!input.studioCost,ownFamily:!!input.familyCost}
}

function cottage(model){
 const home={...defaultHome(model,'finish'),depth:3}
 const {area,deck}=shape(home)
 const {demoGrid}=withDemoGrid(transfer(home),2,markName(pile))
 // Цена аналога — только дом. Террасу учитываем в контуре и количестве свай.
 const quote=estimateHome(home)
 if(!quote.min||!quote.excluded.includes('фундамент'))throw new RangeError('Уточните стоимость дома без фундамента.')
 return {area,deck,piles:demoGrid.points.length,cost:quote.min}
}

function integer(value,title,min=0,max=999999999){
 const n=typeof value==='string'&&/^\d{1,9}$/.test(value)?Number(value):value
 if(!Number.isInteger(n)||n<min||n>max)throw new RangeError(title+' — целое число от '+min+' до '+max+'.')
 return n
}

export function resortEstimate(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new RangeError('Проверьте параметры базы отдыха.')
 const count=integer(input.count,'Количество домов',1,30)
 const family=integer(input.family,'Количество больших домов',0,count)
 const studios=count-family
 const price=integer(input.price,'Цена за ночь')
 const occupancy=integer(input.occupancy,'Загрузка в процентах',0,100)
 const days=integer(input.days,'Дни работы',1,365)
 const costs=integer(input.costs,'Расходы за год')
 const extra=integer(input.extra,'Разовые затраты')
 const studio=cottage('studio'),large=cottage('dacha')
 const studioCost=input.studioCost===''||input.studioCost===undefined?studio.cost:integer(input.studioCost,'Цена студии',1)
 const familyCost=input.familyCost===''||input.familyCost===undefined?large.cost:integer(input.familyCost,'Цена большого дома',1)
 const area=studios*studio.area+family*large.area
 const terrace=studios*studio.deck+family*large.deck
 const studioPiles=studio.piles,familyPiles=large.piles
 const piles=studios*studioPiles+family*familyPiles
 const {min:foundation,perUnit:pileUnit}=estimatePiles({...pile,qty:piles})
 const houses=studios*studioCost+family*familyCost
 const investment=houses+foundation+extra
 const revenue=Math.round(count*days*price*occupancy/100)
 const profit=revenue-costs
 const months=profit>0?Math.ceil(investment*12/profit):null
 return {count,family,studios,studioCost,familyCost,studioPiles,familyPiles,pileUnit,piles,foundation,
   houses,extra,investment,price,occupancy,days,costs,revenue,profit,months,area,terrace}
}
