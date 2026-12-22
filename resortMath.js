import {withDemoGrid} from './domain.js'
import {defaultHome,normalizeHome,estimateHome,shape,transfer,demoFoundation} from './rates.js'
import {cabins,cabinKeys,moduleKeys,isCabin,grillBox,foundationObject} from './cabins.js'
import {normalizeLayout} from './siteplan.js'
import {walkwayQuote,surfaces} from './resortWalks.js'
import {defaultDemo,estimatePiles,markName} from './piles.js'

// Условная сетка для бюджета. Несущую способность и грунт она не учитывает.
const pile={type:'СВЛ',diam:108,len:2500,install:true}

export const expenses={decks:'Настил террас',networks:'Коммуникации',amenities:'Купели',other:'Прочие затраты'}
export const resortLimits={houses:30,sauna:10,grill:10}

// Сохраняем только проверенные параметры. Итоги клиента не принимаются.
export function resortQuote(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new RangeError('Проверьте параметры базы отдыха.')
 if(Object.hasOwn(input,'units'))return projectQuote(input)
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

export function newUnit(model,units=[],config=null){
 if(!isCabin(model)&&model!=='grill')throw new RangeError('Выберите модель из каталога.')
 let n=1
 while(units.some(u=>u.id===model+'-'+n))n++
 const id=model+'-'+n
 if(model==='grill')return {id,model}
 const home=normalizeHome({...config||defaultHome(model),model,pileDemo:config?.pileDemo||defaultDemo(foundationObject(model))})
 if(!home.pileDemo.type)throw new RangeError('Выберите марку из прайса компании.')
 return {...home,id}
}
export function presetUnits(count){
 integer(count,'Количество домов',1,resortLimits.houses)
 const units=[]
 for(let n=0;n<count;n++)units.push(newUnit(cabinKeys[n%cabinKeys.length],units))
 return units
}
function projectQuote(input){
 const {units}=input
 if(!Array.isArray(units)||!units.length)throw new RangeError('Добавьте хотя бы один дом или баню.')
 if(units.length>resortLimits.houses+resortLimits.sauna+resortLimits.grill)throw new RangeError('На участке может быть до 30 домов, 10 бань и 10 гриль-боксов.')
 const seen=new Set(),counts=Object.fromEntries([...moduleKeys,'grill'].map(id=>[id,0]))
 const items=Object.fromEntries(Object.entries(expenses).map(([k,t])=>[k,integer(input[k]===''||input[k]===undefined?0:input[k],t)]))
 const overrides={}
 for(const model of Object.keys(counts)){
   const value=input[model+'Cost']
   if(value!=null&&value!=='')overrides[model]=integer(value,'Цена за модуль',1)
 }
 let count=0,area=0,saunaArea=0,terrace=0,piles=0,foundation=0,houses=0,saunas=0,grills=0
 const missing=new Set(),notes=new Set()
 const objects=units.map(raw=>{
   const {model,id}=raw||{}
   if(typeof model!=='string'||!Object.hasOwn(counts,model)||typeof id!=='string'||!new RegExp('^'+model+'-[1-9][0-9]?$').test(id)||seen.has(id))
     throw new RangeError('Проверьте состав базы и номера объектов.')
   seen.add(id)
   const serial=++counts[model]
   if(model==='grill'){
     if(serial>resortLimits.grill)throw new RangeError('На участке может быть до 10 гриль-боксов.')
     const cost=overrides.grill??grillBox.price
     grills+=cost
     return {id,model,serial,...grillBox,points:[],cost}
   }
   const home=normalizeHome(raw)
   if(!home.pileDemo?.type)throw new RangeError('Для каждого модуля выберите сваю из прайса компании.')
   const built=shape(home)
   const {drawing,estimate}=demoFoundation(transfer(home),home.pileDemo)
   const project=estimateHome(home)
   const cost=overrides[model]??(home.own?home.base:project.min==null?null:cabins[model].price)
   const includePiles=project.foundation.included||(!home.own&&home.ground===''&&overrides[model]!=null&&home.pileDemo.include)
   const ground=home.ground!==''?home.ground:includePiles?estimate.min:0
   const extras=(home.shipping||0)+(home.nets||0)+(home.extra||0)
   if(!includePiles&&home.ground==='')notes.add('Для части модулей сваи показаны отдельно от итоговой суммы.')
   if(model==='sauna'){
     if(serial>resortLimits.sauna)throw new RangeError('На участке может быть до 10 бань.')
     if(!cost)missing.add('баня «'+built.title+'»')
     saunas+=(cost||0)+extras
     saunaArea+=built.area
   }else{
     count++
     if(count>resortLimits.houses)throw new RangeError('На участке может быть до 30 домов.')
     if(!cost)missing.add('дом «'+built.title+'»')
     houses+=(cost||0)+extras
     area+=built.area
   }
   terrace+=built.deck;piles+=estimate.quantity;foundation+=ground
   return {id,model,serial,...built,depth:home.depth,mirror:home.mirror,finish:home.finish,panorama:home.panorama,
     home,points:drawing.demoGrid.points,mark:estimate.mark,pitch:home.pileDemo.pitch,install:home.pileDemo.install,
     cost,ground,extras,estimate:estimate.min}
 })
 if(!count&&!counts.sauna)throw new RangeError('Добавьте хотя бы один дом или баню.')
 // В старых сохранённых сметах одна сумма могла включать и баню, и купели.
 if(counts.sauna&&items.amenities)notes.add('Баня рассчитывается отдельно. В поле «Купели» оставьте только стоимость купелей.')
 const layout=normalizeLayout(objects,input.layout)
 const rates={}
 for(const [key,material] of Object.entries(surfaces)){
   const custom=input[key+'Cost']
   rates[key]=custom==null||custom===''?material.rate:integer(custom,'Дорожки · цена за м²',1)
 }
 const walkway=walkwayQuote(objects,layout,input.walkway,rates)
 if(walkway.unreachable.length)notes.add('Нет прохода к № '+walkway.unreachable.join(', ')+'. Учтены только проложенные дорожки.')
 const extra=Object.values(items).reduce((a,b)=>a+b,0)
 const price=integer(input.price,'Цена за ночь'),occupancy=integer(input.occupancy,'Загрузка в процентах',0,100)
 const days=integer(input.days,'Дни работы',1,365),costs=integer(input.costs,'Расходы за год')
 const revenue=Math.round(count*days*price*occupancy/100),profit=revenue-costs
 const investment=missing.size?null:houses+saunas+grills+foundation+extra+walkway.cost
 const months=profit>0&&investment!=null?Math.ceil(investment*12/profit):null
 return {count,counts,layout,objects,items,overrides,area,saunaArea,terrace,piles,foundation,extra,price,occupancy,days,costs,
   houses:objects.some(u=>cabinKeys.includes(u.model)&&u.cost==null)?null:houses,
   saunas:objects.some(u=>u.model==='sauna'&&u.cost==null)?null:saunas,
   grills,walkway,investment,revenue,profit,months,missing:[...missing],notes:[...notes]}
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
