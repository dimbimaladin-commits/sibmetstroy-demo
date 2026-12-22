import {fmt,packages} from './domain.js'
import {icon as i} from './icons.js'
import {cabins,cabinKeys,moduleTitle,grillBox} from './cabins.js'
import {finishes} from './rates.js'
import {mountSitePlan,sitePlanSVG} from './siteplan.js'
import {defaultWalkway,surfaces} from './resortWalks.js'
import {expenses,resortLimits,resortQuote,newUnit,presetUnits} from './resortMath.js'

const money=n=>n==null?'По запросу':fmt(n)+' ₽'
const units=n=>n+' '+(n>10&&n<15?'домов':n%10===1?'дом':n%10>=2&&n%10<=4?'дома':'домов')
const composition=q=>[q.count&&units(q.count),q.counts.sauna&&q.counts.sauna+' '+(q.counts.sauna===1?'баня':q.counts.sauna<5?'бани':'бань')].filter(Boolean).join(' · ')
const period=q=>!q.count?'Не рассчитана':q.investment==null?'Уточните цены':q.months===null?'Не окупается':fmt(q.months)+' мес.'
const noRental='Добавьте гостевой дом для расчёта дохода от ночёвок. Аренда бани отдельно не учитывается.'
const disclaimer='Учитываются только указанные затраты. Тариф, сезон, загрузка и расходы заданы для примера. Расчёт не гарантирует доход.'
const list=rows=>'<dl>'+rows.map(([t,v])=>'<div><dt>'+t+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'
const walkDescription=w=>surfaces[w.material].name+' · ширина '+fmt(w.width)+' м · длина '+fmt(w.length)+' м'
const plan=q=>sitePlanSVG(q.objects,q.layout,false,q.walkway.paths,q.walkway)
function addWalkRow(rows,q){
 const w=q.walkway
 if(w.enabled&&q.objects.length>1)rows.push(['Дорожки<br><small>'+walkDescription(w)+'<br>'+fmt(w.area)+' м² × '+money(w.rate)+'/м²</small>',money(w.cost)])
}
const title=u=>u.model==='grill'?u.title:moduleTitle(u.model)+' · '+u.area+' м²'
const describe=u=>u.model==='grill'?'2 × 2 м · основание уточняется':[
 packages[u.home.package][0],finishes[u.finish],u.mirror?'зеркальный план':'прямой план',u.panorama?'панорамные окна':'стандартные окна',
 u.deck?'терраса '+fmt(u.deck)+' м²':'без террасы',u.points.length+' свай',u.mark,
 'шаг до '+fmt(u.pitch)+' м',u.install?'с монтажом':'без монтажа'].join(' · ')
const scope=q=>[q.missing.length?'Уточните цену в разделе «Цены и дополнительные работы» ('+q.missing.join(', ')+').':'Оценка по выбранным позициям.',
 ...q.notes,'Настил террас, сети и доставку добавляйте, если они ещё не включены. Схема свай предварительная.'].join(' ')
function details(q) {
 const rows=[]
 for(const [j,obj] of q.objects.entries()){
   const pos=q.layout.positions[obj.id]
   rows.push([(j+1)+'. '+title(obj)+'<br><small>'+describe(obj)+'<br>На плане '+fmt(pos.x)+' × '+fmt(pos.y)+' м · '+pos.rotation+'°</small>',money(obj.cost)])
   if(obj.extras)rows.push(['Доплаты из конструктора',money(obj.extras)])
   if(obj.home)rows.push(['Фундамент · '+obj.points.length+' шт.',obj.ground||obj.home.ground===0?money(obj.ground):'Отдельно'])
 }
 addWalkRow(rows,q)
 for(const [key,name] of Object.entries(expenses))rows.push([name,q.items[key]?money(q.items[key]):'Не учтено'])
 rows.push(['Всего по смете',money(q.investment)])
 return '<div class="summary base-detail">'+list(rows)+'<p>'+scope(q)+'</p><p>Оголовки учтены в ставках по прайсу. Монтаж определяется настройкой каждого модуля. Параметры основания должен проверить специалист.</p></div>'
}
function economics(q){
 return list([['Цена за ночь',money(q.price)],['Рабочих дней в году',q.days],['Загрузка',q.occupancy+' %'],
 ['Выручка за год',money(q.revenue)],['Расходы за год',money(q.costs)],['Доход за вычетом расходов',money(q.profit)],['Простая окупаемость',period(q)]])
}
function summary(q){
 const rows=cabinKeys.map(id=>[cabins[id].title,q.counts[id]+' шт.'])
 if(q.counts.sauna)rows.push([moduleTitle('sauna'),q.counts.sauna+' шт. · '+fmt(q.saunaArea)+' м²'],['Стоимость бань',money(q.saunas)])
 if(q.counts.grill)rows.push(['Гриль-боксы · '+q.counts.grill+' шт.',money(q.grills)])
 rows.push(['Террасы',fmt(q.terrace)+' м²'],['Сваи',q.piles+' шт.'])
 addWalkRow(rows,q)
 rows.push(['Бюджет',money(q.investment)],['Окупаемость',period(q)])
 return '<div class="summary"><h3>База отдыха · '+composition(q)+'</h3><div class="base-summary-pic">'+plan(q)+'</div>'+list(rows)+'<small>К заявке приложены план участка и параметры модулей. '+scope(q)+'</small><a class="btn quiet" href="#tab">Изменить состав '+i('up',17)+'</a></div>'
}

async function download(q){
 const w=q.walkway
 let overview=''
 try{
   const {resortPerspective}=await import('./resortPerspective.js')
   overview='<section><h2>Общий вид базы</h2>'+resortPerspective(q.objects,q.layout,w.paths,w)+'<small>Окружение условное. Расположение построек соответствует плану.</small></section>'
 }catch(error){console.warn('Эскиз базы недоступен.',error)}
 const file=`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Расчёт базы отдыха · СибМеталлСтрой</title>
 <style>body{font:16px/1.45 Arial,sans-serif;color:#1d232b;max-width:780px;margin:32px auto;padding:0 5%}header{font-weight:bold;border-bottom:3px solid #ff6018;padding-bottom:8px}h1{line-height:1.1}p{color:#4d5865}body>svg,section>svg{display:block;width:100%;max-height:500px}dl div{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #ddd}dd{margin:0;text-align:right;font-weight:bold}dl div:last-child{font-weight:bold;background:#fff2e9}section,dl,svg{break-inside:avoid}@media print{body{font-size:10pt;margin:0}body>svg,section>svg{max-height:86mm}dl div{padding:4px 0}}</style></head>
 <body><header>СибМеталлСтрой · ${new Date().toLocaleDateString('ru-RU')}</header>
 <h1>База отдыха · ${composition(q)}</h1>
 <p>Участок ${fmt(q.layout.length)} × ${fmt(q.layout.width)} м${q.count?' · дома '+fmt(q.area)+' м²':''}${q.counts.sauna?' · бани '+fmt(q.saunaArea)+' м²':''} · террасы ${fmt(q.terrace)} м² · гриль-боксы ${q.counts.grill} шт.</p>
 ${overview}
 <section><h2>План участка</h2>${plan(q)}${w.paths.length?'<small>'+walkDescription(w)+' · покрытие '+fmt(w.area)+' м². Стоимость дорожек ориентировочная.</small>':''}</section>
 <section><h2>Свайное поле · ${q.piles} шт.</h2>${sitePlanSVG(q.objects,q.layout,true)}<small>Схема для оценки, требуется проверка проектировщика.</small></section>
 <h2>Смета</h2>${details(q)}
 <section><h2>Доход от аренды</h2>${economics(q)}<p>${q.count?'Выручка рассчитана только по ночёвкам в домах с учётом тарифа, сезона и загрузки. Срок окупаемости рассчитан по доходу после указанных расходов при неизменных условиях, без дисконтирования.':noRental}</p><p>${disclaimer}</p></section></body></html>`
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([file],{type:'text/html;charset=utf-8'}))
 link.download='СибМеталлСтрой — база отдыха, '+composition(q)+'.html'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}

export function mountResort(root,{showModal,order,changed}){
 const find=s=>root.querySelector(s)
 const fields=Object.fromEntries(Array.from(root.querySelectorAll('input[name]'),el=>[el.name,el]))
 const set=(key,v)=>{find('[data-value="'+key+'"]').textContent=v}
 const presets=[...root.querySelectorAll('[data-base]')],steppers=[...root.querySelectorAll('[data-step-house]')]
 const defaults=Object.fromEntries(Object.entries(fields).map(([k,el])=>[k,el.defaultValue]))
 const budgetError=find('[data-budget-error]'),economyError=find('[data-economy-error]'),notice=find('.base-import')
 const storageKey='sms2-resort-v2'
 const read=k=>{try{return JSON.parse(sessionStorage.getItem(k))}catch{return null}}
 let objects=presetUnits(3),layout=null,autoCost=true,current=null,lastQuote=null
 let walkway={...defaultWalkway}
 const site=mountSitePlan(find('[data-plan]'),{
   initial3D:new URLSearchParams(location.search).get('view')==='3d',
   change(next){layout=next;render(false)},
   changeWalkway(options){walkway=options;render()}
 })
 const raw=()=>({units:objects,layout,walkway,...Object.fromEntries(Object.entries(fields).map(([k,el])=>[k,el.value.replace(/\s/g,'')]))})
 const flash=msg=>{notice.hidden=!msg;notice.textContent=msg}
 function format(el){
  const n=el.value.replace(/\s/g,'')
  if(el.type==='text'&&/^\d{1,9}$/.test(n)&&el.name!=='days')el.value=fmt(+n)
 }
 function fill(data){
  for(const [k,el] of Object.entries(fields)){
    el.value=data[k]??defaults[k]
    format(el)
  }
 }
 function render(updateSite=true){
  const homes=objects.filter(o=>cabinKeys.includes(o.model)),count=homes.length
  if(autoCost)fields.costs.value=fmt(count*600000)
  find('[data-cost-hint]').textContent=!count?'Укажите годовые расходы базы. Доход от аренды учитывается только для домов.':autoCost?'В примере заложено 600 000 ₽ в год на каждый дом. Замените эту сумму общими расходами базы.':'Указана своя сумма на всю базу. При смене состава базы проверьте расходы.'
  set('occupancy',fields.occupancy.value+' %')
  set('heading',count?'За год · '+units(count):'За год · без гостевых домов')
  budgetError.hidden=economyError.hidden=true
  let input=raw()
  for(const [k,el] of Object.entries(fields)){
    const rent=['price','days','costs','occupancy'].includes(k)
    const min=k==='days'||k.endsWith('Cost')?1:0,max=k==='days'?365:k==='occupancy'?100:999999999
    const n=input[k],ok=!rent&&n===''||/^\d{1,9}$/.test(n)&&+n>=min&&+n<=max
    el.setAttribute('aria-invalid',String(!ok))
    if(!ok){
      const error=rent?economyError:budgetError
      error.hidden=false
      error.textContent='Укажите целое число от '+fmt(min)+' до '+fmt(max)+'.'
    }
  }
  let q
  try{
    if(budgetError.hidden)q=resortQuote(economyError.hidden?input:{...input,price:0,days:1,occupancy:0,costs:0})
  }catch(e){budgetError.hidden=false;budgetError.textContent=e.message}
  const geo=q||resortQuote({...defaults,units:objects,layout,walkway})
  layout=geo.layout
  input.layout=layout
  const route=q?q.walkway:{...geo.walkway,cost:null}
  if(updateSite)site.update(geo.objects,layout,route)
  else site.setWalkway(route)
  const removable=model=>model==='grill'||count+geo.counts.sauna>1
  const matchesPreset=homes.every((o,n)=>o.model===cabinKeys[n%cabinKeys.length])
  for(const b of presets)b.setAttribute('aria-pressed',String(+b.dataset.base===count&&matchesPreset))
  for(const b of steppers){
    const id=b.dataset.stepHouse,n=geo.counts[id]
    const full=cabinKeys.includes(id)?count>=resortLimits.houses:n>=resortLimits[id]
    b.disabled=+b.dataset.inc>0?full:(!n||!removable(id))
    set(id,n)
  }
  const picked=find('[data-units]')
  picked.innerHTML=geo.objects.map((u,n)=>'<div class="base-unit"><div><strong>'+(n+1)+'. '+title(u)+'</strong><p>'+describe(u)+'</p></div>'+
    (removable(u.model)?'<button type="button" data-drop-unit="'+u.id+'" aria-label="Убрать объект '+(n+1)+'">Убрать</button>':'')+'</div>').join('')
  set('count',count);set('area',geo.area+' м²');set('saunaArea',geo.saunaArea+' м²');set('terrace',fmt(geo.terrace)+' м²');set('piles',geo.piles)
  for(const k of ['houses','saunas','foundation','investment','grills'])set(k,q?money(q[k]):'—')
  set('grillUnit',q?money(q.overrides.grill??grillBox.price):'—')
  set('walkArea',fmt(route.area))
  set('walkCost',q?money(route.cost):'—')
  find('[data-value="walkCost"]').parentElement.hidden=!route.enabled||geo.objects.length<2
  find('[data-value="grills"]').parentElement.hidden=!geo.counts.grill
  find('[data-value="saunas"]').parentElement.hidden=!geo.counts.sauna
  find('[data-value="houses"]').parentElement.hidden=!geo.count
  set('extra',q?(q.extra?money(q.extra):'Не учтены'):'—')
  find('[data-scope-note]').textContent=q?scope(q):'Проверьте параметры расчёта.'
  find('[data-breakdown]').disabled=!q
  find('[data-compare-bases]').disabled=!q
  current=q&&economyError.hidden?{input,q,get summary(){return summary(q)}}:null
  lastQuote=q
  for(const action of ['[data-base-order]','[data-base-save]'])find(action).disabled=!current
  for(const k of ['revenue','costs','profit'])set(k,current?money(q[k]):'—')
  set('months',current?period(q):'—')
  set('note',!current?'Проверьте выделенные поля.':!count?noRental:q.investment==null?'Укажите недостающие цены для оценки окупаемости.':q.profit<=0?'При такой загрузке выручка не превышает расходы.':'При вложениях '+money(q.investment)+' и неизменных условиях. Доход не гарантирован.')
  if(current)try{sessionStorage.setItem(storageKey,JSON.stringify({input,autoCost}))}catch{flash('Браузер не сохранил проект. Скачайте расчёт перед выходом.')}
  changed(current)
 }
 function reset(){
   objects=presetUnits(3);layout=null;autoCost=true;walkway={...defaultWalkway}
   fill(defaults);flash('');render()
 }
 function preset(n){
   const units=presetUnits(n)
   return units.concat(objects.filter(u=>!cabinKeys.includes(u.model)))
 }
 function pick(n){objects=preset(n);layout=null;flash('');render()}
 function compare(){
   const rows=presets.map(b=>{
     const n=+b.dataset.base
     const q=resortQuote({...raw(),units:preset(n),layout:null,price:0,days:1,costs:0,occupancy:0})
     return '<button type="button" data-pick-base="'+n+'" aria-pressed="'+b.getAttribute('aria-pressed')+'"><strong>'+composition(q)+'</strong><span>'+cabinKeys.map(id=>cabins[id].title+' × '+q.counts[id]).join(' · ')+'</span><span>'+q.piles+' свай</span><strong>'+money(q.investment)+'</strong>'+i('arrow',18)+'</button>'
   })
   showModal('Сравнение готовых вариантов','<div class="base-compare">'+rows.join('')+'</div><small>Выбор примера заменит дома и расстановку. Бани, гриль-боксы, цены и дополнительные расходы сохранятся.</small>',true)
   document.querySelector('.base-compare').onclick=e=>{
     const b=e.target.closest('[data-pick-base]')
     if(!b)return
     b.closest('dialog').close()
     pick(+b.dataset.pickBase)
   }
 }
 root.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b||b.disabled||b.closest('[data-plan]'))return
   if(b.hasAttribute('data-base-reset'))reset()
   if(b.dataset.base)pick(+b.dataset.base)
   if(b.hasAttribute('data-compare-bases'))compare()
   if(b.dataset.dropUnit){objects=objects.filter(u=>u.id!==b.dataset.dropUnit);flash('');render()}
   if(b.dataset.stepHouse){
     const key=b.dataset.stepHouse
     const last=objects.findLast(u=>u.model===key)
     if(+b.dataset.inc>0)objects.push(newUnit(key,objects,last))
     else objects=objects.filter(u=>u.id!==last.id)
     flash('')
     render()
   }
   if(b.hasAttribute('data-breakdown'))showModal('Детали сметы',details(lastQuote))
   if(current&&b.hasAttribute('data-base-save'))download(current.q)
   if(current&&b.hasAttribute('data-base-order'))order(current)
 })
 root.addEventListener('input',e=>{
   if(fields[e.target.name]!==e.target)return
   if(e.target===fields.costs)autoCost=false
   render(false)
 })
 root.addEventListener('focusout',e=>{if(fields[e.target.name]===e.target)format(e.target)})
 const saved=read(storageKey)
 let restored=false
 if(saved?.input?.units){
   try{
     const q=resortQuote(saved.input)
     if(saved.input.walkway){
       const {enabled,material,width}=q.walkway
       walkway={enabled,material,width}
     }else{
       try{walkway.enabled=sessionStorage.getItem('sms2-walkways')!=='off'}catch{}
     }
     objects=q.objects.map(u=>newUnit(u.model,[],u.home)).map((unit,j)=>({...unit,id:q.objects[j].id}))
     layout=q.layout;autoCost=saved.autoCost===true;fill(saved.input);restored=true
   }catch{flash('Не удалось восстановить старую расстановку. Открыт пример.')}
 }
 if(!restored)fill(defaults)
 const url=new URL(location.href),key=url.searchParams.get('add'),incoming=read('sms2-next-object')
 if(key&&incoming?.model===key){
   try{
     const grill=key==='grill'
     const next=restored||grill?objects.slice():[]
     const unit=newUnit(key,next,incoming)
     next.push(unit)
     resortQuote({...defaults,units:next,layout})
     objects=next
     sessionStorage.removeItem('sms2-next-object')
     url.searchParams.delete('add')
     history.replaceState(null,'',url.pathname+url.search+url.hash)
     const added=key==='sauna'?'Добавлена баня':'Добавлен дом'
     flash(grill?'Гриль-бокс добавлен в смету.':added+' «'+cabins[key].title+'». Настройки террасы и свай перенесены.')
   }catch(e){flash(e.message)}
 }
 render()
 return {get value(){return current}}
}
