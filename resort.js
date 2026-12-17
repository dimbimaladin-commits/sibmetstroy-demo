import {fmt} from './domain.js'
import {icon as i} from './icons.js'
import {resortPlan} from './resortPlan.js'
import {expenses,resortQuote} from './resortMath.js'

const money=n=>fmt(n)+' ₽'
const units=n=>n+' '+(n>10&&n<15?'домов':n%10===1?'дом':n%10>=2&&n%10<=4?'дома':'домов')
const period=q=>q.months===null?'Не окупается':fmt(q.months)+' мес.'
const note='Предварительная оценка. Начальные цены домов взяты из каталога аналогов «РАСТУ». Схема свай условная, для строительства нужен проект.'
// Примеры состава. Ключ — всего домов, значение — число модулей «Дача».
const mixes={3:1,6:3,9:4,12:4,15:6,18:9,21:7}
const disclaimer='Учитываются только указанные затраты. Тариф, сезон, загрузка и расходы заданы для примера. Расчёт не гарантирует доход.'
const list=rows=>'<dl>'+rows.map(([t,v])=>`<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')+'</dl>'

function details(q) {
 const rows=[]
 if(q.studios)rows.push(['Гостевой дом · '+q.studios+' × '+money(q.studioCost)+(q.ownStudio?'':' (аналог)'),money(q.studios*q.studioCost)])
 if(q.family)rows.push(['Дача · '+q.family+' × '+money(q.familyCost)+(q.ownFamily?'':' (аналог)'),money(q.family*q.familyCost)])
 rows.push(['СВЛ 108 × 2500 · '+q.piles+' × '+money(q.pileUnit),money(q.foundation)])
 for(const [k,name] of Object.entries(expenses))rows.push([name,q.items[k]?money(q.items[k]):'Не учтено'])
 rows.push(['Всего по смете',money(q.investment)])
 return `<div class="summary base-detail">${list(rows)}
  <p>Оголовки и монтаж уже в цене свай. На гостевой дом с террасой заложено ${q.studioPiles} свай, на дачу с террасой — ${q.familyPiles}. Шаг сетки до 2 м.</p>
  <p>${note} Проверьте стоимость земли, обвязки, доставки, коммуникаций, оснащения и настила террас.</p></div>`
}
function economics(q){
 return list([['Цена за ночь',money(q.price)],['Рабочих дней в году',q.days],['Загрузка',q.occupancy+' %'],
 ['Выручка за год',money(q.revenue)],['Расходы за год',money(q.costs)],['Доход за вычетом расходов',money(q.profit)],['Простая окупаемость',period(q)]])
}
function summary(q){
 return `<div class="summary"><h3>База отдыха · ${units(q.count)}</h3>
 ${list([['Гостевой дом · 18 м²',q.studios+' шт.'],['Дача · 36 м²',q.family+' шт.'],['Террасы',q.terrace+' м²'],['Фундамент',q.piles+' шт.'],['Бюджет',money(q.investment)],['Окупаемость',period(q)]])}
 <small>К заявке приложен предварительный расчёт. Фактический состав работ нужно согласовать.</small><a class="btn quiet" href="#tab">Изменить состав ${i('up',17)}</a></div>`
}

function download(q){
 const file=`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Расчёт базы отдыха · СибМеталлСтрой</title>
 <style>body{font:16px/1.45 Arial,sans-serif;color:#1d232b;max-width:780px;margin:32px auto;padding:0 5%}header{font-weight:bold;border-bottom:3px solid #ff6018;padding-bottom:8px}h1{line-height:1.1}p{color:#4d5865}svg{display:block;width:100%;max-height:390px}dl div{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #ddd}dd{margin:0;text-align:right;font-weight:bold}dl div:last-child{font-weight:bold;background:#fff2e9}section,dl,svg{break-inside:avoid}@media print{body{font-size:10pt;margin:0}svg{max-height:65mm}dl div{padding:4px 0}}</style></head>
 <body><header>СибМеталлСтрой · ${new Date().toLocaleDateString('ru-RU')}</header>
 <h1>База отдыха · ${units(q.count)}</h1><p>Гостевые дома 18 м² — ${q.studios} шт. Дачи 36 м² — ${q.family} шт. Суммарная площадь домов — ${q.area} м², террас — ${q.terrace} м².</p>
 ${resortPlan(q.studios,q.family)}<small>Схема размещения без масштаба</small>
 <h2>Бюджет проекта</h2>${details(q)}
 <section><h2>Доход от аренды</h2>${economics(q)}<p>Выручка равна произведению числа домов, рабочих дней, доли занятых ночей и тарифа. Срок окупаемости рассчитан по доходу после указанных расходов при неизменных условиях, без дисконтирования.</p><p>${disclaimer}</p></section></body></html>`
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([file],{type:'text/html;charset=utf-8'}))
 link.download='СибМеталлСтрой — база отдыха, '+units(q.count)+'.html'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}

export function mountResort(root,{showModal,order,changed}){
 const find=s=>root.querySelector(s)
 const fields=Object.fromEntries(Array.from(root.querySelectorAll('input'),el=>[el.name,el]))
 const set=(key,v)=>{find('[data-value="'+key+'"]').textContent=v}
 const presets=[...root.querySelectorAll('[data-base]')]
 const steppers=[...root.querySelectorAll('[data-step-house]')]
 const buttons=[find('[data-base-order]'),find('[data-base-save]')]
 const budgetError=find('[data-budget-error]'),economyError=find('[data-economy-error]')
 let count=3,family=1,autoCost=true,mapKey='',current=null
 const raw=()=>({count,family,...Object.fromEntries(Object.entries(fields).map(([k,el])=>[k,el.value.replace(/\s/g,'')]))})
 const defaults=Object.fromEntries(Object.entries(fields).map(([k,el])=>[k,el.defaultValue]))
 const initial=resortQuote(raw())
 fields.studioCost.placeholder=fmt(initial.studioCost)
 fields.familyCost.placeholder=fmt(initial.familyCost)
 function format(el){
  const n=el.value.replace(/\s/g,'')
  if(el.type==='text'&&/^\d{1,9}$/.test(n)&&el.name!=='days')el.value=fmt(+n)
 }
 function render(){
  const studios=count-family
  const key=studios+':'+family
  if(mapKey!==key){
   find('[data-plan]').innerHTML=resortPlan(studios,family)
   mapKey=key
   for(const b of presets)b.setAttribute('aria-pressed',String(+b.dataset.base===count&&family===mixes[count]))
   for(const b of steppers)b.disabled=+b.dataset.inc>0?count===30:count===1||!(b.dataset.stepHouse==='studios'?studios:family)
   set('count',count);set('family',family);set('studios',studios)
   if(autoCost)fields.costs.value=fmt(count*600000)
  }
  find('[data-cost-hint]').textContent=autoCost?'В примере заложено 600 000 ₽ в год на каждый дом. Замените эту сумму общими расходами базы.':'Указана своя сумма на всю базу. При смене числа домов проверьте расходы.'
  set('occupancy',fields.occupancy.value+' %')
  set('heading','За год · '+units(count))
  budgetError.hidden=economyError.hidden=true
  let input=raw()
  const invalid=[]
  for(const [k,v] of Object.entries(fields)){
   const optional=Object.hasOwn(expenses,k)||k==='studioCost'||k==='familyCost'
   const min=k==='days'||k.endsWith('Cost')?1:0,max=k==='days'?365:k==='occupancy'?100:999999999
   const ok=(optional&&input[k]==='')||(/^\d{1,9}$/.test(input[k])&&+input[k]>=min&&+input[k]<=max)
   v.setAttribute('aria-invalid',String(!ok))
   if(!ok){
    const box=v.closest('#tab')?budgetError:economyError
    if(box.hidden)box.textContent='Укажите целое число от '+fmt(min)+' до '+fmt(max)+'.'
    box.hidden=false
    invalid.push(k)
   }
  }
  let q
  try{
   // Не обнуляем сумму строительства при редактировании параметров аренды.
   if(budgetError.hidden)q=resortQuote(economyError.hidden?input:{...input,price:0,days:1,occupancy:0,costs:0})
  }catch(error){
   if(!(error instanceof RangeError))throw error
   budgetError.hidden=false;budgetError.textContent=error.message
  }
  const geo=q||resortQuote({...defaults,count,family})
  set('area',geo.area+' м²');set('terrace',geo.terrace+' м²');set('piles',geo.piles)
  for(const k of ['houses','foundation','investment'])set(k,q?money(q[k]):'—')
  set('extra',q?(q.extra?money(q.extra):'Не учтены'):'—')
  find('[data-breakdown]').disabled=!q
  find('[data-compare-bases]').disabled=!q
  current=q&&!invalid.length?{input,q,summary:summary(q)}:null
  for(const b of buttons)b.disabled=!current
  for(const k of ['revenue','costs','profit'])set(k,current?money(q[k]):'—')
  set('months',current?period(q):'—')
  set('note',!current?'Проверьте выделенные поля и суммы в смете.':q.profit<=0?'При такой загрузке выручка не покрывает вложения.':'При вложениях '+money(q.investment)+' и неизменных условиях. Доход не гарантирован.')
  changed(current)
 }
 function reset(){
  count=3;family=1;autoCost=true;mapKey=''
  for(const [k,el] of Object.entries(fields)){el.value=defaults[k];format(el)}
  render()
 }
 root.addEventListener('click',event=>{
  const b=event.target.closest('button')
  if(!b||b.disabled)return
  if(b.hasAttribute('data-base-reset'))reset()
  if(b.dataset.base){count=+b.dataset.base;family=mixes[count];render()}
  if(b.hasAttribute('data-compare-bases')){
   const rows=presets.map(btn=>{
    const n=+btn.dataset.base
    const q=resortQuote({...raw(),price:0,days:1,costs:0,count:n,family:mixes[n]})
    return `<button type="button" data-pick-base="${n}" aria-pressed="${btn.getAttribute('aria-pressed')}">
      <strong>${units(n)}</strong><span>Гостевые · ${q.studios} &nbsp; Дачи · ${q.family}</span>
      <span>${q.piles} свай</span><strong>${money(q.investment)}</strong>${i('arrow',18)}</button>`
   })
   showModal('Сравнение вариантов',`<div class="base-compare">${rows.join('')}</div>
     <p>В каждой строке учтены дома, сваи с монтажом и одинаковая сумма дополнительных работ. После выбора уточните расходы для своего участка.</p>`,true)
   const table=document.querySelector('.base-compare')
   table.onclick=e=>{
    const pick=e.target.closest('[data-pick-base]')
    if(!pick)return
    table.closest('dialog').close()
    const chosen=find('[data-base="'+pick.dataset.pickBase+'"]')
    chosen.click()
    chosen.focus({preventScroll:true})
    chosen.scrollIntoView({block:'nearest'})
   }
  }
  if(b.dataset.stepHouse){
   count+=+b.dataset.inc
   if(b.dataset.stepHouse==='family')family+=+b.dataset.inc
   render()
  }
  if(b.hasAttribute('data-zoom-map'))showModal('Схема участка · '+units(count),resortPlan(count-family,family)+'<small>Условная расстановка домов без масштаба</small>',true)
  if(b.hasAttribute('data-breakdown'))showModal('Детали сметы',details(resortQuote({...raw(),price:0,days:1,costs:0})))
  if(current&&b.hasAttribute('data-base-save'))download(current.q)
  if(current&&b.hasAttribute('data-base-order'))order(current)
 })
 root.addEventListener('input',e=>{
  if(e.target===fields.costs)autoCost=false
  render()
 })
 root.addEventListener('focusout',e=>{if(e.target.matches('input'))format(e.target)})
 reset()
 return {get value(){return current}}
}
