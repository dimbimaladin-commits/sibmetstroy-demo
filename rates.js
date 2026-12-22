// Только для прежнего расчёта модульных домов. Прайс компании для фундамента — piles.js.
// Артикул источника, ствол, длина, стенка, диаметр и толщина лопасти (мм), изделие и монтаж (₽).
export const survey={"asOf":"15.12.2026",
 "supplier":"https://barnaul.svaifund.ru/prays-list/",
 "camp":"https://modulcamp-barnaul.ru/blog/ceny-na-modulnye-doma",
 "rastu":"https://rastudom.ru/modulnye-doma-altayskiy-kray",
 "rows":[
  ["S016",57,2000,3,200,4,1400,800],
  ["S017",57,2500,3,200,4,1550,850],
  ["S018",57,3000,3,200,4,1750,900],
  ["S019",76,2000,3,250,4,1700,900],
  ["S020",76,2500,3,250,4,1950,950],
  ["S021",76,3000,3,250,4,2200,1050],
  ["S022",89,2000,3,250,4,1900,950],
  ["S023",89,2500,3,250,4,2150,950],
  ["S024",89,3000,3,250,4,2400,1150],
  ["S025",89,2000,6,250,4,2900,950],
  ["S026",89,2500,6,250,4,3150,950],
  ["S027",89,3000,6,250,4,3400,1150],
  ["S028",89,2000,3.5,250,4,2900,950],
  ["S029",89,2500,3.5,250,4,3150,950],
  ["S030",89,3000,3.5,250,4,3400,1150],
  ["S031",108,2000,3.5,300,5,2450,950],
  ["S032",108,2500,3.5,300,5,2800,1000],
  ["S033",108,3000,3.5,300,5,3100,1200],
  ["S034",108,2000,4,300,5,2600,950],
  ["S035",108,2500,4,300,5,3000,1000],
  ["S036",108,3000,4,300,5,3400,1200],
  ["S037",108,2000,4,300,5,3600,950],
  ["S038",108,2500,4,300,5,4000,1000],
  ["S039",108,3000,4,300,5,4400,1200],
  ["S040",133,2000,4,350,5,3200,1250],
  ["S041",133,2500,4,350,5,3700,1300],
  ["S042",133,3000,4,350,5,4200,1350],
  ["S043",133,2000,6,300,5,4200,1250],
  ["S044",133,2500,6,300,5,4700,1300],
  ["S045",133,3000,6,300,5,5200,1350]],
 "bands":[
  [27,45,1900000,2900000,300000,500000],
  [54,81,2800000,4800000,400000,600000],
  [92,126,3800000,7300000,500000,800000]],
 "analogs":[
  [18,18,"Малыш 36",1800000],
  [36,18,"Малыш 54",3600000],
  [36,10,"Барни 36",3600000],
  [60,13,"Барни 60",6000000],
  [72,15,"Барни 72",7200000]]}

import {models,packages,fmt,withDemoGrid,demoPitches} from './domain.js'
import {cabins,moduleKeys,isCabin,foundationObject} from './cabins.js'
import * as company from './piles.js'
export const cash=n=>fmt(n)+' ₽'
export const homeKeys=moduleKeys
export const finishes={cedar:'Лиственница',gray:'Графит',ash:'Светлый ясень'}
export const availableWalls=diam=>[...new Set(survey.rows.filter(r=>r[1]===diam).map(r=>r[3]))].sort((a,b)=>a-b)
export const cleanBudget=()=>({qty:'',diam:108,len:2500,wall:'',install:true,own:false,unit:'',work:'',head:'',tie:'',shipping:'',byKm:false,km:'',perKm:'',extra:''})
// Условная маркировка для выбора цены в макете, без подбора по несущей способности.
export const markKey=b=>[b.diam,b.len,b.wall||availableWalls(b.diam)[0]].join('-')
export const markName=b=>'СВС-'+b.diam+'×'+b.len+' · '+fmt(b.wall||availableWalls(b.diam)[0])+' мм'
export const marks=[...new Map(survey.rows.map(([,diam,len,wall])=>{
  const b={diam,len,wall}
  return [markKey(b),b]
})).values()].sort((a,b)=>a.diam-b.diam||a.len-b.len||a.wall-b.wall)
export function markByKey(key){
 const m=marks.find(b=>markKey(b)===key)
 if(!m)throw new RangeError('Выберите маркировку из прайса.')
 return {...m}
}
export function defaultDemo(object='module'){
 const diam=object==='terrace'?76:object==='bath'?89:108
 return {diam,len:2500,wall:availableWalls(diam)[0],pitch:2,install:true,include:true}
}
export const defaultHome=(model='dacha',pack='finish')=>({
 model,package:pack,depth:['office','comfort','large'].includes(model)?0:1.5,finish:'cedar',mirror:false,panorama:true,
 site:false,own:false,base:'',ground:'',shipping:'',nets:'',extra:''
})
const fail=message=>{throw new RangeError(message)}
const is=(val,set)=>set.includes(val)?val:fail('Проверьте выбранный вариант.')
function amount(v,max=999999999){
 if(v===''||v==null)return null
 if(!['number','string'].includes(typeof v)||!/^\d{1,9}$/.test(String(v))||Number(v)>max)fail('Введите целую сумму в рублях.')
 return Number(v)
}
const select=(input,template)=>{
 if(!input||typeof input!=='object'||Array.isArray(input))fail('Проверьте исходные данные.')
 return Object.fromEntries(Object.keys(template).map(key=>{
   const value=input[key]===undefined?template[key]:input[key]
   if(typeof template[key]==='boolean')is(value,[true,false])
   return [key,value]
 }))
}
export function normalizeBudget(input){
 const b=select(input,cleanBudget())
 is(b.diam,[57,76,89,108,133]);is(b.len,[2000,2500,3000])
 const walls=availableWalls(b.diam)
 b.wall=b.wall===''?walls[0]:is(b.wall,walls)
 if(b.qty!==''&&(!['string','number'].includes(typeof b.qty)||!/^[1-9]\d{0,3}$/.test(String(b.qty))))fail('Укажите целое количество от 1 до 9 999 штук.')
 if(b.byKm){
   b.shipping=''
   b.km=amount(b.km,99999)
   b.perKm=amount(b.perKm,99999)
   if(!b.km||!b.perKm)fail('Введите оплачиваемые километры и ставку за километр от 1 до 99 999.')
 }else b.km=b.perKm=''
 for(const k of ['unit','work','head','tie','shipping','extra'])b[k]=amount(b[k])??''
 if(!b.own)b.unit=b.work=''
 if(!b.install)b.work=''
 if(b.own&&(!b.unit||(b.install&&!b.work)))fail('Укажите свою цену за изделие и выбранные работы.')
 b.qty=b.qty===''?'':Number(b.qty)
 return b
}
export function normalizeHome(input){
 const h=select(input,defaultHome())
 is(h.model,Object.keys(models));is(h.package,Object.keys(packages));is(h.finish,Object.keys(finishes))
 is(h.depth,[0,1.5,3])
 if(!canIncludeSite(h)||h.own)h.site=false
 for(const k of ['base','ground','shipping','nets','extra']){
   const entered=h.own||isCabin(h.model)&&h.site&&k!=='base'
   h[k]=entered?(amount(h[k])??''):''
 }
 if(h.own&&!h.base)fail('Укажите свою стоимость '+(h.model==='sauna'?'бани':'дома')+' в рублях.')
 if(input.pileDemo!=null)h.pileDemo=normalizeDemo(input.pileDemo)
 return h
}
export function normalizeDemo(input){
 if(input?.type!==undefined){
   const params=select(input,company.defaultDemo())
   is(params.pitch,demoPitches)
   if(typeof params.type!=='string'||!params.type)fail('Уточните марку сваи.')
   const mark=company.markByKey(company.markKey(params))
   return {...mark,pitch:params.pitch,install:params.install,include:params.include}
 }
 const d=select(input,defaultDemo())
 is(d.pitch,demoPitches)
 const {diam,len,wall}=normalizeBudget({diam:d.diam,len:d.len,wall:d.wall})
 return {...d,diam,len,wall}
}
export function shape(h){
 const m=models[h.model],area=m.length*m.width,deck=m.length*h.depth
 return {title:m.title,area,deck,total:area+deck,length:m.length,width:m.width,beds:m.beds||0}
}
export function transfer(h){
 const m=shape(h)
 return {object:foundationObject(h.model),length:String(m.length),width:String(m.width),extension:m.deck?{side:'bottom',span:String(m.length),depth:String(h.depth),position:50}:null}
}
function analog(h){
 const {area,deck}=shape(h)
 return survey.analogs.find(([a,t])=>a===area&&t===deck)
}
function segment(h){
 const {total}=shape(h)
 return survey.bands.find(([min,max])=>total>=min&&total<=max)
}
export function canIncludeSite(h){
 if(isCabin(h.model))return h.package==='finish'
 return h.model!=='office'&&h.package==='finish'&&!analog(h)&&!!segment(h)
}
const record=(category,provider,url,lines,excluded,details)=>({
 category,provider,url,asOf:url?survey.asOf:null,companyQuote:false,lines,excluded,details,
 min:lines.length?lines.reduce((sum,[,lo])=>sum+lo,0):null,
 max:lines.length?lines.reduce((sum,[,,hi])=>sum+hi,0):null
})
export function estimatePiles(input){
 const b=normalizeBudget(input)
 const matches=survey.rows.filter(r=>r[1]===b.diam&&r[2]===b.len&&r[3]===b.wall)
 const [,d,len,wall,blade,thick,,labor]=matches[0]
 const prices=b.own?[b.unit]:matches.map(r=>r[6])
 const price=Math.min(...prices),priceMax=Math.max(...prices),work=b.install?(b.own?b.work:labor):0
 const note=b.own?'':priceMax!==price?'В прайсе две цены для этих размеров. Разницу между сериями уточните у поставщика.':
    d===108?'Уточните условия акции и минимальную партию.':'Уточните, входят ли оголовок и заполнение ствола в комплект.'
 const count=b.qty
 const lines=[],excluded=[]
 const per=(title,num)=>lines.push([title+' · '+count+' × '+cash(num),num*count,num*count])
 if(count){
   if(priceMax!==price)lines.push(['Сваи · '+count+' шт.',count*price,count*priceMax])
   else per('Сваи',price)
   if(b.install)per('Монтаж',work)
   if(b.head!=='')per('Оголовки',b.head)
   else excluded.push('оголовки')
   for(const [key,name] of [['tie','Обвязка'],['shipping','Доставка'],['extra','Другие работы']]){
     if(key==='shipping'&&b.byKm){
       const amount=b.km*b.perKm
       lines.push(['Доставка · '+fmt(b.km)+' км × '+cash(b.perKm),amount,amount])
       continue
     }
     if(b[key]!=='')lines.push([name,b[key],b[key]])
     else excluded.push(name.toLowerCase())
   }
 }
 const details='Ø'+d+' × '+len+' мм · стенка '+fmt(wall)+' мм · лопасть '+blade+' × '+thick+' мм'
 return {...record('Сваи',b.own?'Свои ставки':'СвайФунд',b.own?null:survey.supplier,lines,excluded,details),
   mark:markName(b),code:b.own?null:matches.map(r=>r[0]).join('/'),quantity:count||null,price,priceMax,work,perUnit:price+work,perUnitMax:priceMax+work,note}
}
function estimateBuilding(input){
 const h=normalizeHome(input)
 const m=shape(h)
 const kind=h.model==='sauna'?'Баня':'Дом'
 const details=(h.model==='sauna'?'Баня «'+m.title+'»':m.title)+' · '+fmt(m.area)+' м²'+(m.deck?' + терраса '+fmt(m.deck)+' м²':' без террасы')
 const lines=[],excluded=[]
 if(h.own){
   for(const [k,title] of [['base',kind+' в выбранной комплектации'],['ground','Фундамент'],['shipping','Доставка и кран'],['nets','Внешние сети'],['extra','Доплаты']]){
      if(h[k]!=='')lines.push([title,h[k],h[k]])
      else excluded.push(title.toLowerCase())
   }
   return record('Личный бюджет','Свои суммы',null,lines,excluded,details)
 }
 if(isCabin(h.model)){
   const excluded=h.depth?['настил террасы']:[]
   const work=[]
   for(const [key,name] of [['ground','Фундамент'],['shipping','Доставка и кран'],['nets','Внешние сети'],['extra','Другие доплаты']]){
     if(h[key]!=='')work.push([name,h[key],h[key]])
     else if(key!=='extra')excluded.push(name.toLowerCase())
   }
   if(h.package!=='finish')return record('По запросу','Комплектация уточняется',null,[],excluded,details)
   const price=cabins[h.model].price
   return {...record('Ориентировочная стоимость','Эскизная оценка',null,[[kind+' «'+m.title+'»',price,price],...work],excluded,details),preliminary:true}
 }
 const ref=analog(h)
 if(h.package!=='finish'||h.model==='office'||(!ref&&!segment(h))){
   return record('По запросу','Нет сопоставимой цены',null,[],[],details)
 }
 if(ref){
   const [,,name,sum]=ref
   return {...record('Аналог','РАСТУ',survey.rastu,[['Дом «'+name+'»',sum,sum]],['фундамент','терраса','доставка','наружные сети'],details),from:true}
 }
 const [min,max,lo,hi,addMin,addMax]=segment(h)
 lines.push(['Дом с отделкой',lo,hi])
 if(h.site)lines.push(['Основание, доставка и сети',addMin,addMax])
 else excluded.push('фундамент','доставка','внешние сети')
 return {...record('Диапазон для '+min+'–'+max+' м²','Modul Camp',survey.camp,lines,excluded,details),segment:[min,max]}
}
export function demoFoundation(plan,params){
 const d=normalizeDemo(params)
 if(d.type){
   const drawing=withDemoGrid(plan,d.pitch,company.markName(d))
   const budget=company.normalizeBudget({...d,qty:drawing.demoGrid.points.length})
   return {drawing,budget,estimate:company.estimatePiles(budget)}
 }
 const drawing=withDemoGrid(plan,d.pitch,markName(d))
 const budget=normalizeBudget({...d,qty:drawing.demoGrid.points.length})
 const estimate=estimatePiles(budget)
 return {drawing,budget,estimate}
}
export function estimateHome(input){
 const h=normalizeHome(input)
 const base=estimateBuilding(h)
 if(!h.pileDemo)return base
 const {drawing,estimate}=demoFoundation(transfer(h),h.pileDemo)
 const siteGround=h.site&&(!isCabin(h.model)||h.ground!=='')
 const eligible=base.min!=null&&!siteGround&&!h.own&&!base.from
 const included=eligible&&h.pileDemo.include
 const reason=siteGround?'Основание уже входит в работы на участке. Сваи второй раз не прибавляем.':
   h.own?'В итог входят только введённые вами суммы.':base.from?'Состав цены аналога уточняется. Сваи показаны отдельно.':
   base.min==null?'Цена комплектации уточняется. Сваи показаны отдельно.':included?'':'Сваи показаны отдельно от стоимости модуля.'
 const foundation={estimate,eligible,included,reason,pitch:drawing.demoGrid.pitch,engineering:false}
 if(!included)return {...base,foundation}
 return {...base,foundation,category:(h.model==='sauna'?'Баня':'Дом')+' и сваи'+(h.pileDemo.install?' с монтажом':''),
   min:base.min+estimate.min,max:base.max+estimate.max,
   lines:[...base.lines,['Сваи'+(h.pileDemo.install?' с монтажом':'')+' · '+estimate.quantity+' шт.',estimate.min,estimate.max]],
   excluded:[...new Set([...base.excluded.filter(x=>x!=='фундамент'),
     ...estimate.excluded.filter(x=>x!=='монтаж'&&(x!=='доставка'||h.shipping==='')),
     ...(h.pileDemo.install?[]:['монтаж свай'])])]}
}
export function total(q){
 if(q.min==null)return q.category==='Сваи'?'Без количества':'По запросу'
 if(q.from||q.preliminary)return 'от '+cash(q.min)
 return q.min===q.max?cash(q.min):fmt(q.min)+' – '+cash(q.max)
}
export const moduleTariff={markKey,markName,markByKey,marks,estimatePiles}
export const homeInfo=h=>[h.model==='sauna'?'Баня «'+shape(h).title+'»':shape(h).title,fmt(shape(h).length)+' × '+fmt(shape(h).width)+' м',packages[h.package][0],
  finishes[h.finish],h.mirror?'Зеркальный план':'Прямой план',h.panorama?'Панорамные окна':'Стандартные окна',
  h.depth?'Терраса '+fmt(shape(h).deck)+' м²':'Без террасы'].join(' · ')
