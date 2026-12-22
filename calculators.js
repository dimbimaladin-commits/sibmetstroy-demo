import {icon as i} from './icons.js'
import {fmt,models,packages,describe,sketch,insideOutline,projection,round} from './domain.js'
import {estimateHome,defaultHome,normalizeHome,shape,homeInfo,finishes,homeKeys,total,cash,canIncludeSite} from './rates.js'
import {demoPitches,demoNotice,axisSummary} from './domain.js'
import {demoFoundation,transfer} from './rates.js'
import {defaultDemo} from './piles.js'
import {isCabin,sendToBase,moduleTitle,foundationObject} from './cabins.js'
import {companyTariff,normalizeBudget,diameters,pileTypesFor,lengthsFor,charges,terms,catalog} from './piles.js'
import {houseView,planView} from './views.js'
import {infoButton} from './pileInfo.js'
import {headDimensions,markChanged,blockedSelection,withBlade} from './piles.js'
import {siteFields,updateSite,transportBlock,bindTransport} from './pileOptions.js'

const $=(s,r=document)=>r.querySelector(s)
const modulePage=globalThis.document?.body?.dataset.page==='modules'
const {markKey,markName,markByKey,marks,estimatePiles}=companyTariff
const pressed=v=>'aria-pressed="'+!!v+'"'
const checked=v=>v?'checked':''
const safe=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
export function loadDraft(key){try{return JSON.parse(sessionStorage.getItem('sms2-'+key))}catch{return null}}
export function saveDraft(key,value){try{sessionStorage.setItem('sms2-'+key,JSON.stringify(value))}catch{}}
const action=(key,t,ico,cl='quiet')=>'<button type="button" class="btn '+cl+'" data-calc="'+key+'">'+(ico?i(ico,17):'')+t+'</button>'
const input=(v,k,t,placeholder='Не указано',choices=null)=>{
 const list=choices?' list="prices-'+k+'"':''
 const options=choices?`<datalist id="prices-${k}">${choices.map(([amount,title])=>`<option value="${amount}" label="${title}"></option>`).join('')}</datalist>`:''
 return `<label class="field">${t}<input data-cost="${k}" type="text" inputmode="numeric" autocomplete="off" maxlength="${k==='qty'?4:9}" value="${safe(v[k])}" placeholder="${placeholder}"${list}>${options}</label>`
}
const toggle=(v,k,t)=>`<label class="choice-toggle"><input data-cost="${k}" type="checkbox" ${checked(v[k])}><span>${t}</span></label>`
const opts=(v,k,t,list)=>`<label class="field">${t}<select data-cost="${k}">${list.map(([val,title])=>`<option value="${val}" ${v[k]===val?'selected':''}>${title}</option>`).join('')}</select></label>`
const quoteTrust=q=>q.tariff==='company'?
 `<p class="attribution">${q.provider==='Свои ставки'?'Свои цены':'Прайс «СибМеталлСтрой»'}${q.manualHead?' · оголовок по вашей цене':''}. ${q.note}</p>`:
 q.url?`<p class="attribution">Рыночный ориентир по данным <a href="${q.url}" rel="noopener noreferrer" target="_blank">${q.provider} ↗</a> от ${q.asOf}. ${q.note||''} Цены «СибМеталлСтрой» уточняются.</p>`:''
const range=(min,max)=>min===max?cash(min):fmt(min)+' – '+cash(max)
// Выбор условной марки и параметров сетки в двух конструкторах.
function markOptions(b,disabled=false){
 const selected=disabled?null:markKey(b)
 return marks.map(m=>`<option value="${markKey(m)}" ${markKey(m)===selected?'selected':''}>${markName(m)}</option>`).join('')
}
export function changeDemo(state,t){
 switch(t.dataset.demoKey){
  case 'mark':Object.assign(state,markByKey(t.value));break
  case 'pitch':state.pitch=Number(t.value);break
  case 'install':state.install=t.checked;break
  case 'include':state.include=t.checked;break
 }
}
export function demoControls(b,pitch,custom=false){
 const disabled=!modulePage&&blockedSelection(b)
 const mark='<label class="field">Марка сваи<select data-demo-key="mark">'+(disabled?'<option value="" selected disabled>Выберите вручную</option>':'')+markOptions(b,disabled)+'</select></label>'
 return `${modulePage?'':siteFields(b)}<div class="grid-settings">
   ${modulePage?mark:'<div class="mark-field">'+mark+(disabled?'':infoButton(b.type,b.diam,b.len))+'</div>'}
   <label class="field">${custom?'База сетки':'Шаг сетки'}<select data-demo-key="pitch">${demoPitches.map(p=>`<option value="${p}" ${p===pitch?'selected':''}>до ${fmt(p)} м</option>`).join('')}</select></label>
 </div>${modulePage||disabled?'':'<p class="head-summary">Оголовок <b>'+headDimensions(b.diam)+'</b></p>'}
 ${custom?'<small class="custom-step">Оси изменены вручную. Выбор нового шага выровняет сетку.</small>':''}`
}
export const demoNote=`<small class="demo-note">${i('info',15)}<span>${demoNotice}</span></small>`
const modulePlanNote=`<small class="demo-note">${i('info',15)}<span>Для модуля применён прайс компании. Уточните материал стен и грунт. Нагрузки и схему проверит инженер.</span></small>`
export function modeButtons(automatic){
 return `<div class="calc-mode" role="group" aria-label="Как посчитать сваи">
   <button type="button" data-mode="auto" ${pressed(automatic)}>${i('layers',17)} Автоподбор</button>
   <button type="button" data-mode="manual" ${pressed(!automatic)}>${i('pen',16)} Вручную</button>
 </div>`
}
function invoiceToggle(d,k,t){
 return `<label class="choice-toggle"><input data-demo-key="${k}" type="checkbox" ${checked(d[k])}><span>${t}</span></label>`
}
export const compareTrigger=`<button type="button" class="compare-trigger" data-show-marks>Сравнить марки ${i('up',15)}</button>`
export function showMarkTable(open,container,qty,install,head='',soil=''){
 const picker=$('[data-demo-key=mark]',container)
 if(!picker||!qty)return
 const cell=(low,high)=>low===high?cash(low):'<span class="mark-range">'+fmt(low)+' –</span> <span class="mark-range">'+cash(high)+'</span>'
 const selected=picker.value
 const quotes=marks.map(m=>({m,key:markKey(m),q:estimatePiles({...m,install,qty,head,soil})})).sort((a,b)=>a.q.min-b.q.min||a.q.max-b.q.max)
 const view=quotes.find(x=>x.key===selected)
 const widths=modulePage?[...new Set(marks.map(m=>m.diam))]:diameters
 open('Сравнить марки свай',`<div class="mark-table">
  <p>${qty} шт. ${install?'с монтажом':'без монтажа'}. ${modulePage?'С оголовками, без доставки и доплат.':(head===''?'Оголовки включены.':Number(head)===0?'Без оголовков.':'Оголовки по '+cash(Number(head))+'.')+' Без доставки и доплат.'}</p>
  <div class="mark-tabs" role="group" aria-label="Диаметр ствола">${[0,...widths].map(d=>`<button type="button" data-filter="${d}">${d?'Ø'+d:'Все'}</button>`).join('')}</div>
  <div class="mark-labels"><span>Марка и стенка</span><span>За 1 шт.</span><span>За ${qty} шт.</span></div>
  <div class="mark-list"></div>
  <small>Нажмите на строку для выбора. Таблица сравнивает только стоимость. Допустимые нагрузки уточняет инженер.</small>
  ${quoteTrust({...view.q,note:modulePage?'Оголовки учтены в стоимости каждой сваи.':soil==='marsh'?'В цену СВС включена дополнительная лопасть.':'Цены по выбранной комплектации.'})}
 </div>`,true)
 const dialog=$('#modal'),root=$('.mark-table',dialog),list=$('.mark-list',root)
 function render(d){
   for(const b of root.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(Number(b.dataset.filter)===d))
   list.innerHTML=quotes.filter(({m})=>!d||d===m.diam).map(({m,key,q})=>`${modulePage?'':'<div class="compare-row">'+infoButton(m.type,m.diam,m.len)}<button type="button" data-mark-choice="${key}" ${pressed(key===selected)}>
    <span><b>${m.type||'СВС'}-<wbr>${m.diam}×${m.len}</b><small>Стенка ${fmt(m.wall)} мм${modulePage?'':'<br>Оголовок '+headDimensions(m.diam)}</small></span>
    <span>${cell(q.perUnit,q.perUnitMax)}</span><strong>${cell(q.min,q.max)}</strong>${i(key===selected?'check':'next',17)}
   </button>${modulePage?'':'</div>'}`).join('')
   list.scrollTop=0
 }
 render(view.m.diam)
 root.addEventListener('click',event=>{
   const b=event.target.closest('button')
   if(!b)return
   if(b.hasAttribute('data-filter'))render(Number(b.dataset.filter))
   if(b.dataset.markChoice){
     picker.value=b.dataset.markChoice
     dialog.close()
     picker.dispatchEvent(new Event('change',{bubbles:true}))
   }
 })
}

export function sampleCard(v,b,pitch,{home=false,foundation=null,error=''}={}){
 const g=v?.demoGrid
 let q
 if(g)try{q=estimatePiles({...b,qty:g.points.length})}catch{error=!home&&blockedSelection(b)?'Для оценки выберите марку вручную.':'Уточните ставки и доплаты на шаге «Расчёт».'}
 const calc=g&&q
 const breakdown=g?.extraCount?home?(v.object==='bath'?'Баня ':'Дом ')+g.baseCount+' · терраса '+g.extraCount:'Контур '+g.baseCount+' · пристройка '+g.extraCount:''
 const unit=calc?range(q.perUnit,q.perUnitMax):''
 const hasExtras=q?.hasExtras??(q?.lines.length>(b.install?2:1))
 return `<section class="sample-card ${home?'home-sample':''}">
   <div class="sample-header"><span>${home?'Автоподбор свай':'Сваи по сетке'}</span><small>Демо</small>
   ${calc&&!b.own?compareTrigger:''}</div>
   <div class="sample-result" aria-live="polite">
   ${calc?`<div><b data-demo-count>${q.quantity} шт.</b><span>${breakdown||('по '+unit)}</span></div>
     <div><b data-demo-total>${total(q)}</b><span>${hasExtras?'С учётом доплат':(breakdown?unit+' / шт.':b.install?'С монтажом':'Без монтажа')}</span></div>`:`<p>${safe(error||'Уточните размеры, чтобы увидеть стоимость.')}</p>`}</div>
   ${demoControls(b,pitch,g?.customAxes)}
   <div class="grid-checks">${invoiceToggle(b,'install','С монтажом')}
     ${home&&foundation?.eligible?invoiceToggle(b,'include',v.object==='bath'?'Включить в итог бани':'Включить в итог дома'):''}</div>
   ${foundation?.reason?`<p class="grid-reason">${foundation.reason}</p>`:''}
   ${calc?`<details class="grid-info"><summary>${b.own?'Свои цены':'Цены по прайсу'} · из чего сложилась сумма ${i('down',15)}</summary>
    <dl>${rows(q)}</dl><p>${q.details}. ${home?'Условная маркировка для сравнения цен.':(q.work?terms.install+' '+terms.rental:'')}</p>
    ${q.excluded.length?`<p>Вне суммы — ${q.excluded.join(', ')}.</p>`:''}${quoteTrust(q)}</details>`:''}
   ${!home?transportBlock:''}
   ${!home&&v?.object==='module'?modulePlanNote:demoNote}
 </section>`
}
function pileLine(f){
 const q=f.estimate
 return `<p class="pile-recap">${q.mark} · ${q.quantity} шт. ${q.work?'с монтажом':'без монтажа'} · ${total(q)}. ${f.included?'Включено в итог.':f.reason}</p>`
}
function extraSheet(h){
 const f=estimateHome(h).foundation
 if(!f)return ''
 return '<section style="break-before:page"><h2>Автоподбор свай · макет</h2>'+pileLine(f)+
   sketch(demoFoundation(transfer(h),h.pileDemo).drawing,'exportGrid')+
   '<p>'+demoNotice+'</p>'+f.estimate.lines.map(([k,a,b])=>'<div class="row"><span>'+safe(k)+'</span><b>'+range(a,b)+'</b></div>').join('')+
   '<p>Вне расчёта свай — '+f.estimate.excluded.join(', ')+'.</p>'+quoteTrust(f.estimate)+'</section>'
}
function rows(q){
 return q.lines.map(([k,min,max])=>`<div><dt>${k}</dt><dd>${q.from?'от ':''}${range(min,max)}</dd></div>`).join('')
}
export function costBox(q,compact=false){
 const piles=q.category==='Сваи',manual=q.provider.startsWith('Свои')
 if(q.min==null){
   if(piles)return '<p class="subtotal-note">Укажите количество из проекта для расчёта или оставьте поле пустым для подбора специалистом.</p>'
   return '<div class="partial"><b>Цена по запросу</b><p>Для этого варианта нет сопоставимой цены. Можно ввести свои суммы или сохранить конфигурацию для уточнения.</p>'+(q.foundation&&compact?pileLine(q.foundation)+demoNote:'')+'</div>'
 }
 const heading=q.demo?'Бюджет по макету · '+q.quantity+' шт.':manual?'По вашим данным':piles?'По указанному количеству':q.category
 return `<div class="quote-card">
 ${compact&&piles?'<p>'+(q.tariff==='company'?q.details:q.mark)+' · '+q.quantity+' шт.'+(q.work?' с монтажом':' без монтажа')+'</p>':''}
 ${compact&&q.address?'<p>Доставка · '+safe(q.address)+' · '+cash(q.shipping)+'</p>':''}
 ${!compact&&q.lines.length>1?`<dl>${rows(q)}</dl>`:''}
 <div class="amount"><span>${heading}</span><strong data-total>${total(q)}</strong></div>
 ${!compact&&q.from?'<p>Пример по модели '+q.lines[0][0]+'. Состав комплекта нужно уточнить.</p>':''}
 ${!compact&&q.preliminary?'<p>Ориентировочная цена. Отделку и оснащение уточним по проекту.</p>':''}
 ${!compact&&!manual&&!piles&&!q.from&&!q.preliminary?'<p>Цены группы с учётом площади террасы. Цвет, окна и планировка уточняются отдельно.</p>':''}
 ${q.excluded.length?'<p>'+(q.from?'Уточнить состав':'Вне суммы')+' — '+q.excluded.join(', ')+'.</p>':''}
 ${!piles||compact?quoteTrust(q):''}
 ${q.foundation&&compact?pileLine(q.foundation)+demoNote:''}
 ${q.foundation?.included?'<p class="attribution">Сваи по прайсу '+q.foundation.estimate.provider+(q.foundation.estimate.asOf?' · '+q.foundation.estimate.asOf:'')+'. Макет для оценки бюджета.</p>':''}</div>`
}
function saveHTML(title,description,picture,q,notice,supplement=''){
 const doc='<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+safe(title)+'</title>'+
 '<style>body{margin:36px auto;padding:0 20px;max-width:760px;font:16px/1.5 Arial,sans-serif;color:#202b36}header{font-weight:bold;border-bottom:3px solid #fc6525;padding-bottom:12px}svg{display:block;width:100%;max-height:365px;margin:18px auto}h1{font-size:28px}h2{font-size:19px}div.row{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #ddd;padding:8px 0}.sum{font-weight:bold;font-size:23px;margin:16px 0}p,small{color:#4d5866}a{color:#a53800}button{float:right;padding:8px 14px}@media print{button{display:none}body{margin:0 auto}}</style>'+
 '<body><button onclick="window.print()">Печать / PDF</button><header>СибМеталлСтрой &nbsp; / &nbsp; Эскиз</header><h1>'+safe(title)+'</h1><p>'+safe(description)+'</p>'+picture+
 (q&&q.min!=null?'<h2>'+safe(q.details)+'</h2>'+q.lines.map(([name,lo,hi])=>'<div class="row"><span>'+safe(name)+'</span><b>'+range(lo,hi)+'</b></div>').join('')+
 '<div class="sum">'+(q.tariff==='company'?'Итого за '+q.quantity+' шт.':q.url?'Рыночный ориентир':'По вашим данным')+' — '+total(q)+'</div>'+
 (q.excluded.length?'<p>Уточнить отдельно — '+safe(q.excluded.join(', '))+'.</p>':'')+quoteTrust(q):'<h2>Стоимость требует уточнения</h2>')+
  (q?.address?'<p>Адрес доставки · '+safe(q.address)+'</p>':'')+'<p>'+safe(notice)+'</p>'+supplement+(q?.tariff==='company'&&q.work?'<p>'+terms.install+' '+terms.rental+'</p>':'')+'<small>Предварительное сравнение. Для строительства нужны проект и проверка специалистом.'+(q?.tariff==='company'?' Итоговая смета согласуется по объекту.':' Компания не подтверждала цены.')+'</small></body></html>'
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([doc],{type:'text/html;charset=utf-8'}))
 link.download='СибМеталлСтрой — '+title+'.html';link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),4000)
}
export function downloadPlan(plan,budget){
 const q=budget?estimatePiles(budget):null
 const spacing=plan.demoGrid?.customAxes?'<h2>Межосевые расстояния</h2>'+axisSummary(plan.demoGrid.axes).map(s=>'<p>'+safe(s)+'</p>').join(''):''
 saveHTML('Фундамент',describe(plan)+(q?.quantity?' · '+q.mark+' · '+q.quantity+' шт.'+(q.work?' с монтажом':' без монтажа'):''),sketch(plan,'cost'),q,plan.demoGrid?demoNotice:'Количество и отметки свай задаёт пользователь. Подбор свай и проверку грунта выполняет специалист.',spacing)
}
export function downloadPiles(budget){
 const q=estimatePiles(budget)
 saveHTML('Винтовые сваи',q.mark+' · '+q.quantity+' шт.'+(q.work?' с монтажом':' без монтажа'),'',q,'Количество и размеры взяты из ваших данных. Для подбора свай обратитесь к специалисту.')
}
export function plotMarks(modal,open,v,apply){
 const points=[...(v.marks||v.demoGrid?.points||[])],{x,y,k}=projection(v)
 open('Сваи на вашем плане',`<div class="marks-editor">
  <p>${v.demoGrid?'Начальные отметки взяты из макета. После сохранения включится ручной режим.':'Перенесите точки из своего проекта.'} Нажмите на план, чтобы добавить или убрать точку.</p>
  <div class="draft"></div><div class="mark-status"><strong aria-live="polite"></strong>
  ${action('undo','Отменить','undo','quiet mini')}${action('clear','Очистить','reset','quiet mini')}</div>
  <small>Число точек заменит количество в расчёте. Эскиз условный. Специалист проверяет расположение и нагрузки.</small>
  ${action('accept','Применить','check','orange')}</div>`,true)
 const root=$('.marks-editor',modal),draft=$('.draft',root),msg=$('strong',root)
 const history=[]
 function paint(){
   draft.innerHTML=sketch({...v,demoGrid:null,marks:points},'mark')
   msg.textContent='Отмечено · '+points.length
   $('[data-calc=clear]',root).disabled=!points.length
   $('[data-calc=undo]',root).disabled=!history.length
   $('[data-calc=accept]',root).disabled=!points.length&&!v.marks?.length
 }
 root.addEventListener('click',event=>{
   const action=event.target.closest('button')?.dataset.calc
   if(action==='accept'){apply(points);modal.close();return}
   if(action==='undo'){points.splice(0,points.length,...history.pop());paint();return}
   if(action==='clear'){history.push(points.slice());points.length=0;paint();return}
   const svg=event.target.closest('svg')
   if(!svg||!draft.contains(svg))return
   const cursor=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse())
   const snap=(n,arr)=>arr.find(a=>Math.abs(a-n)*k<4)??n
   const e=v.extension
   const tx=round(snap((cursor.x-x)/k,[0,v.length,...(e?[e.side==='left'?-e.depth:e.side==='right'?v.length+e.depth:e.offset,e.offset+e.span]:[])]))
   const ty=round(snap((cursor.y-y)/k,[0,v.width,...(e?[e.side==='top'?-e.depth:e.side==='bottom'?v.width+e.depth:e.offset,e.offset+e.span]:[])]))
   const hit=points.findIndex(p=>Math.hypot((p.x-tx)*k,(p.y-ty)*k)<6)
   if(hit<0&&!insideOutline(v,tx,ty)){msg.textContent='Выберите точку внутри контура';return}
   if(history.length>=50)history.shift()
   history.push(points.slice())
   if(hit>=0)points.splice(hit,1)
   else points.push({x:tx,y:ty})
   paint()
 })
 paint()
}
export function pileMarkup(){
 return `<div class="pile-calc" data-pile-calc><div data-pile-controls></div>${transportBlock}<div data-pile-result aria-live="polite"></div></div>`
}
const costValue=t=>t.type==='checkbox'?t.checked:['diam','len','wall'].includes(t.dataset.cost)?Number(t.value):t.value
export function bindPiles(root,state,save,automatic=false){
 const block=$('[data-pile-calc]',root)
 const controls=$('[data-pile-controls]',block),out=$('[data-pile-result]',block)
 function paint(){
   const b=state
   const extras=!!$('details[open]',controls)||['head','tie','extra'].some(k=>b[k]!=='')
   const types=pileTypesFor(b.diam)
   const row=catalog.find(m=>m.diam===b.diam&&m.len===b.len&&m.type===(b.type||types[0]))
   const workOptions=[[charges.plate,'Пластина · 1 шт.'],[charges.wallFrom,'Стенка · от 200 ₽ за 1 м'],[charges.extension,'Наращивание · 1 м']]
   if(row.type==='СВС'&&!withBlade(b))workOptions.push([charges.blade,'Доп. лопасть · 1 шт.'])
   controls.innerHTML=`
    ${automatic?'':`${siteFields(b)}<div class="cost-grid">${opts(b,'diam','Диаметр, мм',diameters.map(x=>[x,'Ø '+x]))}
    ${opts(b,'len','Длина, м',lengthsFor(b).map(x=>[x,fmt(x/1000)]))}
    <div class="mark-field">${opts(b,'type','Тип сваи',types.map(x=>[x,x]))}${infoButton(row.type,b.diam,b.len)}</div>${input(b,'qty','Кол-во, шт.','По проекту')}</div>`}
    <div class="cost-picks">${toggle(b,'install','С монтажом')}${toggle(b,'own','Свои цены')}</div>
    ${b.own?'<div class="pair own-prices">'+input(b,'unit','Свая, ₽/шт.','Ваша цена')+(b.install?input(b,'work','Монтаж, ₽/шт.','Ваша цена'):'')+'</div>':''}
    <div data-rates></div>
    <details class="additional" ${extras?'open':''}><summary>Дополнительные расходы ${i('plus',17)}</summary>
    <div class="pair">${input(b,'head','Оголовок, ₽/шт.',b.own?'Не указан':row.head+' в цене')}${input(b,'tie','Весь ростверк, ₽',charges.angle+' ₽/м')}${input(b,'extra','Прочие работы, ₽','Вся сумма',workOptions)}</div>
    <small>${b.own?'При своих ценах оголовок укажите отдельно.':'Цена оголовка заменяет прайс. Введите 0, чтобы убрать его из сметы.'}
    Ростверк уголком ${cash(charges.angle)}/м. Пластина ${cash(charges.plate)}/шт., стенка от ${cash(charges.wallFrom)}/м, наращивание ${cash(charges.extension)}/м${row.type==='СВС'&&!withBlade(b)?', доп. лопасть '+cash(charges.blade)+'/шт.':''}. Введите суммы за весь объём.</small></details>`
 }
 function update(){
   let q
   try{q=estimatePiles(state)}catch(e){
     $('[data-rates]',controls).innerHTML=''
     out.innerHTML='<p class="error" role="alert">'+safe(e.message)+'</p>';save(null);return
   }
   $('[data-rates]',controls).innerHTML=`<div class="unit-rate"><b>${range(q.perUnit,q.perUnitMax)} / шт.</b><span>${q.details}</span>
   <span>Свая ${cash(q.price)}${q.head?' + оголовок '+cash(q.head):' без оголовка'}${q.extraBlade?' + лопасть '+cash(q.extraBlade):''}${state.install?' + монтаж '+cash(q.work):''}</span>${quoteTrust(q)}</div>`
   out.innerHTML=costBox(automatic?{...q,demo:true}:q)
   if(q.address&&$('[data-route-note]',block))$('[data-route-note]',block).textContent=q.quantity?'Включена в сумму':'Укажите количество свай для общей суммы.'
   save(normalizeBudget(state))
 }
 controls.addEventListener('input',e=>{
   const t=e.target,k=t.dataset.cost
   if(!k)return
   state[k]=costValue(t)
   if(k==='diam'&&!pileTypesFor(state.diam).includes(state.type))state.type=pileTypesFor(state.diam)[0]
   if(k==='diam'||k==='type')state.wall=''
   if(['diam','type','len'].includes(k))markChanged(state)
   if(['own','install','diam','type','len'].includes(k)){
     paint()
     $('[data-cost='+k+']',controls)?.focus({preventScroll:true})
   }
   update()
 })
 const applySite=el=>{
   updateSite(state,el)
   paint();update()
   const k=el.dataset.siteField
   $(k?'[data-site-field='+k+']':'[data-cost=type]',controls)?.focus({preventScroll:true})
 }
 controls.addEventListener('change',e=>{if(e.target.dataset.siteField)applySite(e.target)})
 controls.addEventListener('site-mark',e=>{e.stopPropagation();applySite(e.target)})
 controls.addEventListener('click',e=>{if(e.target.matches('[data-auto-mark],[data-force-mark]'))applySite(e.target)})
 bindTransport(block,state,update)
 paint();update()
}
export function homeSummary(h){
 const q=estimateHome(h)
 return `<div class="home-thumb">${planView(h,'summaryView')}</div><div class="summary"><h3>${moduleTitle(h.model)}</h3>
 <p>${homeInfo(h).split(' · ').slice(1).join(' · ')}</p>${costBox(q,true)}
 <a class="btn quiet" href="#constructor">${i('pen',17)} Изменить выбор</a></div>`
}
export function mountHome(root,{showModal,order,changed}){
 let h=defaultHome(homeKeys[0]),view=new URLSearchParams(location.search).get('view')==='piles'?'piles':'volume',compare=null,current=null
 const requested=new URLSearchParams(location.search).get('model')
 const previous=loadDraft('house'),saved=loadDraft('compare')
 if(isCabin(requested)){
   h=defaultHome(requested)
   const cleanURL=new URL(location.href)
   cleanURL.searchParams.delete('model')
   window.history.replaceState(window.history.state,'',cleanURL)
 }
 else if(isCabin(previous?.model))try{h=normalizeHome(previous)}catch{}
 if(isCabin(saved?.model))try{compare=normalizeHome(saved)}catch{}
 let clean=()=>{},generation=0
 function volume(target,state,large=false){
   const revision=generation
   const modal=document.getElementById('modal')
   import('./cabin3d.js').then(({mountCabin})=>{
     if(!target.isConnected||(!large&&revision!==generation))return
     const dispose=mountCabin(target,state)||(()=>{})
     if(large)modal.addEventListener('close',dispose,{once:true})
     else clean=dispose
   }).catch(()=>{if(target.isConnected)target.innerHTML=houseView(state,'backup')})
 }
 const defaultsFor=id=>defaultDemo(foundationObject(id))
 h.pileDemo??=defaultsFor(h.model)
 let manualMark=markKey(h.pileDemo)!==markKey(defaultsFor(h.model))
 const figure=(id='volume')=>view==='volume'?houseView(h,id):view==='piles'?sketch(demoFoundation(transfer(h),h.pileDemo).drawing,id):planView(h,id)
 const switcher=(key,set,title)=>`<div class="seg" role="group" aria-label="${title}">${set.map(([id,label])=>`<button type="button" data-option="${key}" data-val="${id}" ${pressed(h[key]===id)}>${label}</button>`).join('')}</div>`
 root.innerHTML=`<div class="size-strip" aria-label="Выберите дом или баню">${homeKeys.map(id=>{
  const m=models[id]
  return `<button type="button" data-home="${id}"><b>${m.length*m.width} м²</b><span>${moduleTitle(id)}</span></button>`
 }).join('')}</div>
 <div class="config-grid">
 <div class="preview-col">
  <div class="preview-card">
   <div class="preview-head">
    <div class="view-tabs"><button type="button" data-view="volume">${i('house',17)}3D-разрез</button>
    <button type="button" data-view="plan">${i('drawing',17)}План</button>
    <button type="button" data-view="piles">${i('layers',17)}Сваи</button></div>
    <button type="button" class="icon-btn" data-calc="zoom" aria-label="Увеличить эскиз">${i('enlarge',18)}</button></div>
   <div class="house-sketch"></div><div class="fact-strip"></div>
  </div>
  <div data-module-piles></div>
  <div class="preview-tools">${action('save','Скачать проект','save')}${action('compare','Сравнить','copy')}</div>
  <div data-compare></div>
 </div>
 <div class="controls-col"><div data-home-controls></div><div data-home-result aria-live="polite"></div>
 <div class="home-actions">${action('order','Уточнить стоимость','arrow','orange')}${action('resort','Добавить на базу отдыха','house','dark')}${action('foundation','Перенести в план фундамента','layers')}</div>
 </div></div>
 <div class="floating-home" hidden><div></div>${action('toBudget','К смете','down','dark')}</div>`
 const ctrl=$('[data-home-controls]',root),out=$('[data-home-result]',root),bar=$('.floating-home',root)
 function draw(){
   const m=shape(h)
   for(const b of root.querySelectorAll('[data-home]'))b.setAttribute('aria-pressed',String(b.dataset.home===h.model))
   for(const b of root.querySelectorAll('.view-tabs [data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===view))
   clean()
   clean=()=>{}
   generation++
   const target=$('.house-sketch',root)
   target.innerHTML=figure()
   if(view==='volume')volume(target,{...h})
   $('.fact-strip',root).innerHTML=[['Габариты',fmt(m.length)+' × '+fmt(m.width)+' м'],[h.model==='sauna'?'Баня':'Дом',fmt(m.area)+' м²'],['Терраса',m.deck?fmt(m.deck)+' м²':'Нет'],['Вместе',fmt(m.total)+' м²']].map(([a,b])=>`<span>${a}<b>${b}</b></span>`).join('')
 }
 function settings(){
   const m=shape(h)
   const rooms=models[h.model].rooms.join(' · ')
   const extras=input(h,'ground','Фундамент, ₽',h.own?'Не указан':'По сетке свай')+input(h,'shipping','Доставка и кран, ₽')+input(h,'nets','Внешние сети, ₽')+input(h,'extra','Другие доплаты, ₽')
   ctrl.innerHTML=`<div class="config-head"><h3>${moduleTitle(h.model)} · ${fmt(m.area)} м²</h3>${action('reset','Сбросить','reset','quiet mini')}</div>
    <p class="room-desc">${rooms} · <span>${h.mirror?'зеркальный план':'прямой план'}</span></p>
    <div class="palette" role="group" aria-label="Цвет фасада">${Object.entries(finishes).map(([v,name])=>`<button type="button" data-option="finish" data-val="${v}" ${pressed(h.finish===v)}><span class="swatch ${v}"></span>${name}</button>`).join('')}</div>
    <div class="setting"><strong>Глубина террасы</strong>${switcher('depth',[[0,'Без террасы'],[1.5,'1,5 м'],[3,'3 м']],'Глубина террасы')}</div>
    <div class="cost-picks">${toggle(h,'mirror','Зеркальный план')}${toggle(h,'panorama','Панорамные окна')}</div>
    <div class="setting">${opts(h,'package','Комплектация',Object.entries(packages).map(([id,[label]])=>[id,label]))}</div>
    <div class="cost-picks">${!h.own&&canIncludeSite(h)?toggle(h,'site','Работы на участке'):''}${toggle(h,'own','Свои суммы')}</div>
    ${h.model==='sauna'?'<small>Печь, дымоход, полки и сантехника показаны на эскизе. Комплектацию и цену уточнит производитель.</small>':''}
    ${h.own||h.site?`<div class="own-prices pair">${h.own?input(h,'base',h.model==='sauna'?'Баня, ₽':'Дом, ₽','Ваша цена'):''}${extras}</div>
    <small>${h.own?'Если работа уже входит в стоимость модуля, укажите 0 в её отдельной строке.':'Сумма в поле «Фундамент» заменит стоимость свай. Для расчёта по сетке оставьте поле пустым.'}</small>`:''}`
 }
 function prices(){
   let q
   try{current=normalizeHome(h);q=estimateHome(current)}
   catch(e){current=null;out.innerHTML='<p class="error" role="alert">'+safe(e.message)+'</p>'}
   if(current){
     saveDraft('house',current)
     out.innerHTML=costBox(q)
   }
   const f=demoFoundation(transfer(h),h.pileDemo)
   $('[data-module-piles]',root).innerHTML=sampleCard(f.drawing,h.pileDemo,h.pileDemo.pitch,{home:true,foundation:q?.foundation})
   for(const b of root.querySelectorAll('[data-calc="save"],[data-calc="order"],[data-calc="compare"],[data-calc="foundation"],[data-calc="resort"]'))b.disabled=!current
   $('div',bar).innerHTML='<small>'+fmt(shape(h).area)+' м² · '+(h.own?'Ваши суммы':'Ориентир')+'</small><b>'+(q?total(q):'Проверьте суммы')+'</b>'
   const c=$('[data-compare]',root)
   $('[data-calc=compare]',root).innerHTML=i('copy',17)+(compare?'Запомнить этот':'Сравнить')
   c.innerHTML=compare?`<section class="compare"><div class="config-head"><h4>Сравнение</h4>${action('clear','Убрать','close','quiet mini')}</div>
   ${JSON.stringify(compare)===JSON.stringify(current)?'<p>Вариант сохранён. Выберите другую площадь, террасу или комплектацию, чтобы увидеть разницу.</p>':''}
   <div class="pair">${[compare,current].map((x,j)=>x?`<div><small>${j?'Текущий':'Сохранённый'}</small><p>${homeInfo(x)}</p><b>${total(estimateHome(x))}</b><small>${x.own?'Свои суммы':estimateHome(x).provider}${x.site?' с участком':''}</small>${x.pileDemo?pileLine(estimateHome(x).foundation):''}</div>`:'').join('')}</div>
   ${action('restore','Вернуть сохранённый','undo','quiet mini')}</section>`:''
   changed(current)
   setBar()
 }
 function setBar(){
   const rect=root.getBoundingClientRect()
   bar.hidden=!(rect.top<60&&rect.bottom>window.innerHeight+40&&out.getBoundingClientRect().top>window.innerHeight-30)
 }
 window.addEventListener('scroll',setBar,{passive:true})
 window.addEventListener('resize',setBar)
 function paint(){if(!canIncludeSite(h)||h.own)h.site=false;draw();settings();prices()}
 function choose(id,pack='finish'){
   view='volume'
   manualMark=false
   h={...defaultHome(id,pack),pileDemo:defaultsFor(id)}
   paint()
 }
 root.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b||b.disabled)return
   const {home,option,val,view:next,calc}=b.dataset
   if(b.hasAttribute('data-show-marks')){
     const {budget}=demoFoundation(transfer(h),h.pileDemo)
     showMarkTable(showModal,root,budget.qty,budget.install)
     return
   }
   if(home){
     if(h.model!==home){
       const {finish,mirror,panorama,site,own,pileDemo}=h
       if(!manualMark)Object.assign(pileDemo,markByKey(markKey(defaultsFor(home))))
       h={...defaultHome(home,h.package),finish,mirror,panorama,site,own,pileDemo:{...pileDemo}}
       paint()
     }
     return
   }
   if(next){
     view=next;draw()
     if(!b.closest('.view-tabs'))$('.preview-card',root).scrollIntoView({block:'nearest'})
     return
   }
   if(option){
     if(h[option]=== (option==='depth'?Number(val):val))return
     h[option]=option==='depth'?Number(val):val
     if(h.own&&option==='depth')h.base=''
     paint()
     $('[data-option="'+option+'"][data-val="'+val+'"]',root)?.focus({preventScroll:true})
     return
   }
   switch(calc){
     case 'zoom':
       showModal('Эскиз · '+moduleTitle(h.model),'<div class="big-image cabin-large">'+figure('larger')+'</div><p>'+homeInfo(h)+'</p>',true)
       if(view==='volume')volume($('.cabin-large'),{...h},true)
       break
     case 'resort':if(current)sendToBase(current);break
     case 'reset':view='volume';choose(homeKeys[0]);break
     case 'toBudget':out.scrollIntoView({block:'center'});break
     case 'order':if(current)order(current);break
     case 'save':if(current)saveHTML(current.model==='sauna'?'Модульная баня':'Модульный дом',homeInfo(current),planView(current,'export'),estimateHome(current),'Планировка условная. Габариты и комплектацию уточняет производство. Отделка и оснащение согласуются отдельно.',extraSheet(current));break
     case 'compare':compare=current;saveDraft('compare',compare);prices();$('section.compare',root).scrollIntoView({block:'nearest'});break
     case 'clear':compare=null;saveDraft('compare',null);prices();break
     case 'restore':h={...compare,pileDemo:{...(compare.pileDemo||defaultsFor(compare.model))}};manualMark=true;paint();root.scrollIntoView({block:'start'});break
     case 'foundation':{
       if(!current)return
       const d=current.pileDemo
       const params=new URLSearchParams({model:current.model,depth:current.depth,mark:markKey(d),pitch:d.pitch,install:Number(d.install)})
       saveDraft('house',current)
       location.href='/sibmetstroy-demo/vintovye-svai-barnaul/?'+params+'#builder'
       break
     }
   }
 })
 root.addEventListener('change',e=>{
   const t=e.target,k=t.dataset.demoKey
   if(!k)return
   const info=$('.grid-info',root)?.open
   changeDemo(h.pileDemo,t)
   if(k==='mark')manualMark=true
   if(k==='pitch'||k==='mark')view='piles'
   draw();prices()
   if(info&&$('.grid-info',root))$('.grid-info',root).open=true
   $('[data-demo-key='+k+']',root)?.focus({preventScroll:true})
 })
 ctrl.addEventListener('input',e=>{
   const t=e.target,k=t.dataset.cost
   if(!k)return
   h[k]=costValue(t)
   if(['own','package','site'].includes(k)){
     if(k==='package')h.base=''
     if(!h.site&&!h.own)for(const key of ['ground','shipping','nets','extra'])h[key]=''
     paint();$('[data-cost='+k+']',ctrl)?.focus({preventScroll:true})
   }else{
     if(k==='mirror')$('.room-desc span',ctrl).textContent=h.mirror?'зеркальный план':'прямой план'
     if(k==='mirror'||k==='panorama')draw()
     prices()
   }
 })
 paint()
 return {choose(id,pack){choose(id,pack);root.scrollIntoView({block:'start'})},get value(){return current}}
}
