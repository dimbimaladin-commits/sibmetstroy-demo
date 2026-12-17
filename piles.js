import {fmt} from './domain.js'

// ООО «СИБМЕТАЛЛСТРОЙ», «Прайс сваи Актуальный.pdf», стр. 1. Дата в документе не указана.
// Тип, ствол (мм), стенка (мм), лопасть (мм), длина (мм), свая, оголовок, монтаж, итог (₽).
export const catalog = [
  ["СВС",76,3.5,250,2000,2950,500,1400,4850],
  ["СВС",76,3.5,250,2500,3350,500,1400,5250],
  ["СВС",76,3.5,250,3000,3750,500,1400,5650],
  ["СВС",76,3.5,250,3500,4150,500,1700,6350],
  ["СВС",76,3.5,250,4000,4500,500,1700,6700],
  ["СВС",76,3.5,250,4500,4950,500,1700,7150],
  ["СВС",76,3.5,250,5000,5250,500,1700,7450],
  ["СВС",76,3.5,250,5500,5550,500,1700,7750],
  ["СВС",76,3.5,250,6000,5900,500,1700,8100],
  ["СВС",89,3.5,250,2000,3050,550,1600,5200],
  ["СВС",89,3.5,250,2500,3450,550,1600,5600],
  ["СВС",89,3.5,250,3000,3950,550,1600,6100],
  ["СВС",89,3.5,250,3500,4350,550,1900,6800],
  ["СВС",89,3.5,250,4000,4800,550,1900,7250],
  ["СВС",89,3.5,250,4500,5250,550,1900,7700],
  ["СВС",89,3.5,250,5000,5650,550,1900,8100],
  ["СВС",89,3.5,250,5500,6100,550,1900,8550],
  ["СВС",89,3.5,250,6000,6650,550,1900,9100],
  ["СВЛ",57,3.5,150,2000,2400,450,1300,4150],
  ["СВЛ",57,3.5,150,2500,2750,450,1300,4500],
  ["СВЛ",57,3.5,150,3000,2950,450,1300,4700],
  ["СВЛ",57,3.5,150,3500,3250,450,1600,5300],
  ["СВЛ",57,3.5,150,4000,3550,450,1600,5600],
  ["СВЛ",57,3.5,150,4500,3850,450,1600,5900],
  ["СВЛ",57,3.5,150,5000,4200,450,1600,6250],
  ["СВЛ",57,3.5,150,5500,4550,450,1600,6600],
  ["СВЛ",57,3.5,150,6000,4900,450,1600,6950],
  ["СВЛ",108,3.5,300,2000,3800,600,1700,6100],
  ["СВЛ",108,3.5,300,2500,4400,600,1700,6700],
  ["СВЛ",108,3.5,300,3000,4950,600,1700,7250],
  ["СВЛ",108,3.5,300,3500,5450,600,2000,8050],
  ["СВЛ",108,3.5,300,4000,6050,600,2000,8650],
  ["СВЛ",108,3.5,300,4500,6600,600,2000,9200],
  ["СВЛ",108,3.5,300,5000,7200,600,2000,9800],
  ["СВЛ",108,3.5,300,5500,7700,600,2000,10300],
  ["СВЛ",108,3.5,300,6000,8300,600,2000,10900],
  ["СВЛШ",57,3.5,150,2000,2550,450,1300,4300],
  ["СВЛШ",57,3.5,150,2500,2850,450,1300,4600],
  ["СВЛШ",57,3.5,150,3000,3100,450,1300,4850],
  ["СВЛШ",57,3.5,150,3500,3400,450,1600,5450],
  ["СВЛШ",57,3.5,150,4000,3750,450,1600,5800],
  ["СВЛШ",57,3.5,150,4500,4000,450,1600,6050],
  ["СВЛШ",57,3.5,150,5000,4400,450,1600,6450],
  ["СВЛШ",57,3.5,150,5500,4800,450,1600,6850],
  ["СВЛШ",57,3.5,150,6000,5150,450,1600,7200],
  ["СВЛШ",76,3.5,250,2000,3100,500,1400,5000],
  ["СВЛШ",76,3.5,250,2500,3550,500,1400,5450],
  ["СВЛШ",76,3.5,250,3000,3900,500,1400,5800],
  ["СВЛШ",76,3.5,250,3500,4350,500,1700,6550],
  ["СВЛШ",76,3.5,250,4000,4750,500,1700,6950],
  ["СВЛШ",76,3.5,250,4500,5200,500,1700,7400],
  ["СВЛШ",76,3.5,250,5000,5500,500,1700,7700],
  ["СВЛШ",76,3.5,250,5500,5850,500,1700,8050],
  ["СВЛШ",76,3.5,250,6000,6150,500,1700,8350],
  ["СВЛШ",89,3.5,250,2000,3200,550,1600,5350],
  ["СВЛШ",89,3.5,250,2500,3600,550,1600,5750],
  ["СВЛШ",89,3.5,250,3000,4150,550,1600,6300],
  ["СВЛШ",89,3.5,250,3500,4550,550,1900,7000],
  ["СВЛШ",89,3.5,250,4000,5050,550,1900,7500],
  ["СВЛШ",89,3.5,250,4500,5500,550,1900,7950],
  ["СВЛШ",89,3.5,250,5000,5950,550,1900,8400],
  ["СВЛШ",89,3.5,250,5500,6400,550,1900,8850],
  ["СВЛШ",89,3.5,250,6000,7000,550,1900,9450],
  ["СВЛШ",108,3.5,300,2000,3950,600,1700,6250],
  ["СВЛШ",108,3.5,300,2500,4650,600,1700,6950],
  ["СВЛШ",108,3.5,300,3000,5200,600,1700,7500],
  ["СВЛШ",108,3.5,300,3500,5750,600,2000,8350],
  ["СВЛШ",108,3.5,300,4000,6350,600,2000,8950],
  ["СВЛШ",108,3.5,300,4500,6950,600,2000,9550],
  ["СВЛШ",108,3.5,300,5000,7550,600,2000,10150],
  ["СВЛШ",108,3.5,300,5500,8100,600,2000,10700],
  ["СВЛШ",108,3.5,300,6000,8700,600,2000,11300],
].map(([type,diam,wall,blade,len,unit,head,work,full])=>Object.freeze({type,diam,wall,blade,len,unit,head,work,full}))

export const charges=Object.freeze({
 angle:900,plate:100,wallFrom:200,extension:1100,blade:490,
 city:1500,suburb:2500,radius:50,perKm:30
})
export const terms={
 install:'Монтаж включает разбивку поля, подготовку приямков, вкручивание, нивелировку, обрезку в уровень, засыпку ЦПС, приваривание оголовков и подкраску сварных швов.',
 separate:'Цементно-песчаная смесь (ЦПС) оплачивается отдельно. Проживание бригады обеспечивает заказчик.',
 rental:'При промёрзшем грунте, инородных включениях или длине свай свыше 3 м аренду спецтехники оплачивают отдельно по тарифам подрядчика.'
}
const money=n=>fmt(n)+' ₽'
export const marks=catalog.map(({type,diam,len,wall})=>({type,diam,len,wall}))
export const diameters=[...new Set(marks.map(m=>m.diam))].sort((a,b)=>a-b)
export const pileTypesFor=diam=>[...new Set(marks.filter(m=>m.diam===diam).map(m=>m.type))]
export const lengthsFor=b=>marks.filter(m=>m.diam===b.diam&&m.type===(b.type||pileTypesFor(b.diam)[0])).map(m=>m.len)
const invalid=message=>{throw new RangeError(message)}
const rowFor=b=>{
 const type=b.type===''||b.type===undefined?pileTypesFor(b.diam)[0]:b.type
 const row=catalog.find(r=>r.type===type&&r.diam===b.diam&&r.len===b.len&&(b.wall===''||b.wall===undefined||b.wall===r.wall))
 return row||invalid('Такой маркировки нет в прайсе. Проверьте тип и размеры сваи.')
}
const keyOf=m=>[m.type,m.diam,m.len,m.wall].join('-')
export const markKey=b=>keyOf(rowFor(b))
export function markName(b){
 const m=rowFor(b)
 return m.type+'-'+m.diam+'×'+m.len+' · '+fmt(m.wall)+' мм'
}
export function markByKey(key){
 const m=marks.find(r=>keyOf(r)===key)
 if(!m)invalid('Выберите маркировку из прайса.')
 return {...m}
}
export function defaultDemo(object='module'){
 const diam=object==='terrace'?76:object==='bath'?89:108
 return {...markByKey(markKey({diam,len:2500})),pitch:2,install:true,include:true}
}
// При переходе из конструктора модулей сохраняем только совпадающие габариты.
// Старые артикулы и цены поставщика не являются позициями прайса компании.
export function fromModule(key){
 const match=/^(57|76|89|108)-(2000|2500|3000)-(3|3\.5|4|6)$/.exec(key)
 return match?markByKey(markKey({diam:+match[1],len:+match[2]})):null
}
export const cleanBudget=()=>({qty:'',type:'',diam:108,len:2500,wall:'',install:true,own:false,unit:'',work:'',head:'',tie:'',shipping:'',byKm:false,km:'',perKm:charges.perKm,extra:''})
function amount(v,max=999999999){
 if(v==='')return ''
 if(!['number','string'].includes(typeof v)||!/^\d{1,9}$/.test(String(v))||Number(v)>max)invalid('Введите целую сумму в рублях.')
 return Number(v)
}
export function normalizeBudget(input){
 if(!input||typeof input!=='object'||Array.isArray(input))invalid('Проверьте параметры расчёта.')
 const b=cleanBudget()
 for(const key of Object.keys(b)){
   if(input[key]===undefined)continue
   if(typeof b[key]==='boolean'&&typeof input[key]!=='boolean')invalid('Проверьте выбранный вариант.')
   b[key]=input[key]
 }
 const row=rowFor(b)
 b.type=row.type
 b.wall=row.wall
 if(b.qty!==''){
   if(!['number','string'].includes(typeof b.qty)||!/^[1-9]\d{0,3}$/.test(String(b.qty)))invalid('Укажите целое количество от 1 до 9 999 штук.')
   b.qty=Number(b.qty)
 }
 for(const key of ['unit','work','head','tie','extra'])b[key]=amount(b[key])
 if(!b.own)b.unit=b.work=''
 if(!b.install)b.work=''
 if(b.own&&(!b.unit||(b.install&&!b.work)))invalid('Укажите свою цену за изделие и выбранные работы.')
 if(b.byKm){
   b.shipping=''
   b.km=amount(b.km,99999)
   if(b.km==='')invalid('Укажите расстояние от Барнаула до объекта в одну сторону.')
   b.perKm=b.km<=charges.radius?charges.perKm:amount(b.perKm,99999)
   if(!b.perKm)invalid('Укажите ставку за километр.')
 }else{
   b.shipping=amount(b.shipping)
   b.km=''
   b.perKm=charges.perKm
 }
 return b
}
export function estimatePiles(input){
 const b=normalizeBudget(input),r=rowFor(b),count=b.qty
 const price=b.own?b.unit:r.unit
 const work=b.install?(b.own?b.work:r.work):0
 // Ручное значение заменяет цену одного оголовка. При своих ставках пустое поле не начисляется.
 const head=b.head!==''?b.head:b.own?0:r.head
 const perUnit=price+head+work
 const lines=[],excluded=[]
 const add=(name,sum)=>lines.push([name,sum,sum])
 const per=(name,sum)=>add(name+' · '+count+' × '+money(sum),count*sum)
 if(count){
   per('Сваи',price)
   if(head)per('Оголовки',head)
   else excluded.push('оголовки')
   if(b.install)per('Монтаж',work)
   else excluded.push('монтаж')
   if(b.tie!=='')add('Ростверк',b.tie)
   else excluded.push('ростверк')
   if(b.byKm){
     if(b.km===0)add('Доставка по Барнаулу',charges.city)
     else if(b.km<=charges.radius)add('Доставка в пригород',charges.suburb)
     else add('Доставка · '+fmt(b.km)+' км × 2 × '+money(b.perKm),b.km*2*b.perKm)
   }else if(b.shipping!=='')add('Доставка',b.shipping)
   else excluded.push('доставка')
   if(b.extra!=='')add('Прочие работы',b.extra)
   if(b.install)excluded.push('ЦПС','аренда спецтехники','проживание')
 }
 const sum=count?lines.reduce((s,[,v])=>s+v,0):null
 const details=r.type+' Ø'+r.diam+' × '+r.len+' мм · стенка '+fmt(r.wall)+' мм · лопасть Ø'+r.blade+' мм'
 const note=b.install?(r.len>3000?'Свыше 3 м спецтехника оплачивается отдельно. ':'')+'ЦПС оплачивается отдельно. Проживание бригады обеспечивает заказчик.':'Монтаж не включён.'
 return {category:'Сваи',provider:b.own?'Свои ставки':'СибМеталлСтрой',url:null,asOf:null,companyQuote:false,
   tariff:'company',type:r.type,blade:r.blade,mark:markName(b),code:keyOf(r),quantity:count||null,
   details,lines,excluded,min:sum,max:sum,price,priceMax:price,head,work,perUnit,perUnitMax:perUnit,note,
   manualHead:b.head!==''&&b.head!==r.head,hasExtras:b.byKm||[b.tie,b.shipping,b.extra].some(x=>x!=='')}
}
export const companyTariff={marks,markKey,markName,markByKey,estimatePiles}
