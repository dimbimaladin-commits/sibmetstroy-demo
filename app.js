import {saveTest} from './receipt.js'
import {icon as i} from './icons.js'
import {mountResort} from './resort.js'
import {sendToBase,moduleTitle,foundationObject,grillBox} from './cabins.js'
import {cabinPlan} from './cabinPlan.js'
import {objects,sides,models,packages,initialPlan,vertical,evaluate,fmt,sketch,checkContacts,checkFile} from './domain.js'

import {mountHome,homeSummary,loadDraft,saveDraft,pileMarkup,bindPiles,downloadPlan,costBox} from './calculators.js'
import {homeKeys,defaultHome,transfer} from './rates.js'
import {estimatePiles,normalizeBudget,cleanBudget} from './piles.js'
import {blockedSelection,markChanged} from './piles.js'
import {bindTransport,updateSite,routeReady,bindSiteGallery} from './pileOptions.js'
import {bindPileInfo} from './pileInfo.js'
import {mountAxes} from './axisEditor.js'
import {withMarks} from './domain.js'
import {withDemoGrid,demoPitches} from './domain.js'
import {markKey,markByKey,defaultDemo,markName,fromModule} from './piles.js'
import {plotMarks,downloadPiles,compareTrigger,showMarkTable,modeButtons,sampleCard,demoNote,demoControls,changeDemo} from './calculators.js'

const $=(selector,parent=document)=>parent.querySelector(selector)
const $$=(selector,parent=document)=>Array.from(parent.querySelectorAll(selector))
const esc=value=>String(value??'').replace(/[<>"'&]/g,s=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'})[s])
const copy=o=>JSON.parse(JSON.stringify(o))
const scrollToBlock=el=>el.scrollIntoView({block:'start'})
const source=(()=>{
  const utm={}
  for(const [key,val] of new URLSearchParams(location.search))if(/^utm_[a-z0-9_]{1,35}$/i.test(key))utm[key.toLowerCase()]=val.slice(0,300)
  let referrer=''
  try{
    const ref=new URL(document.referrer)
    if(ref.origin!==location.origin)referrer=ref.origin+ref.pathname
  }catch{}
  let data={landing:location.pathname,referrer,utm}
  try{
    const saved=sessionStorage.getItem('sms-source')
    if(saved&&!referrer&&!Object.keys(utm).length)data=JSON.parse(saved)
    else sessionStorage.setItem('sms-source',JSON.stringify(data))
  }catch{}
  return {...data,page:location.pathname}
})()
const modal=$('#modal')
bindPileInfo()
bindSiteGallery()
function showModal(title,content,wide=false){
  $('#dialog-content').innerHTML=`<h2 id="dialog-title">${title}</h2>${content}`
  modal.classList.toggle('wide',wide)
  modal.showModal()
  document.body.classList.add('modal-open')
}
modal.addEventListener('close',()=>{
 if(modal.open)return
 document.body.classList.remove('modal-open')
 $('#dialog-content').replaceChildren()
})
modal.addEventListener('click',e=>{
  if(e.target.closest('[data-close]')||e.target.closest('[data-start]'))modal.close()
  if(e.target===modal){
    const r=modal.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
  }
})
function setMenu(active){
  $('header').classList.toggle('expanded',active)
  $('#menu').setAttribute('aria-expanded',String(active))
  $('#menu').innerHTML=i(active?'close':'menu',24)
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)})
document.addEventListener('click',e=>{
  // Определяем нажатие до замены SVG, чтобы оно не закрыло только что открытое меню.
  const menuOpen=$('header').classList.contains('expanded')
  if(e.target.closest('#menu')){
    setMenu(!menuOpen)
    return
  }
  if(menuOpen)setMenu(false)
  if(e.target.closest('[data-policy]')){
   showModal('Обработка данных','<p>Перед вами демонстрационная версия. Используйте вымышленные контакты и тестовый файл.</p><p>Заявка проверяется в браузере без отправки данных. Смета базы остаётся в браузере.</p><p>Для отдельного расчёта доставки по кнопке «Рассчитать» адрес передаётся в Photon, координаты — в OSRM. Используйте публичный адрес без личных данных. Результат хранится в памяти сервера до 30 минут. Контакты, комментарий и файл остаются в памяти этой страницы до перезагрузки. Источник перехода и рекламные метки хранятся в браузере в течение сеанса вкладки.</p><p>Компания не получает заявку и не связывается с вами.</p>')
  }
  if(e.target.closest('[data-guide]')){
   const sample=evaluate({object:'house',length:8,width:6,extension:{side:'right',span:3,depth:3,position:100}}).value
   showModal('Как это работает',`<div class="guide-preview">${sketch(sample,'example')}</div>
    <ol class="guide"><li>Выберите, что хотите построить.</li><li>Задайте размеры и при необходимости добавьте пристройку.</li><li>Сравните марки свай на условной сетке или введите количество вручную. Скачайте эскиз с суммой без телефона.</li></ol><p>В демоверсии компания не получит заявку.</p>
    <a class="btn orange" href="#builder" data-start>Перейти к плану ${i('arrow')}</a>`)
  }
})
let currentSlide=0
const slides=$$('[data-slide]'),slideBar=$('.slide-tools .bar')
slideBar?.style.setProperty('--slide-count',slides.length)
for(const button of $$('[data-switch]')){
  button.onclick=()=>{
    currentSlide=(currentSlide+Number(button.dataset.switch)+slides.length)%slides.length
    slides.forEach((s,k)=>s.hidden=k!==currentSlide)
    $('#counter').textContent=String(currentSlide+1).padStart(2,'0')
    slideBar.style.setProperty('--slide-index',currentSlide)
  }
}

const fresh=()=>({contacts:{name:'',phone:'',town:'',comment:'',consent:false},file:null,fileError:''})
let lead=fresh(),sending=false
const builder=$('#builder'),step=$('#step'),firstHTML=step?.innerHTML
let page=1,plan=initialPlan('house'),history=[],past=0
const btn=(action,text,ico,style='ghost',other='')=>`<button type="button" class="btn ${style}" data-action="${action}" ${other}>${ico?i(ico,18):''}${text}</button>`
const forward=(text,action='forward')=>`<button type="button" class="btn orange" data-action="${action}">${text} ${i('arrow')}</button>`
const back=(text='Назад')=>btn('back',text,'back','quiet')
const err=k=>`<small class="error" id="err-${k}" data-error="${k}"></small>`
function upload(){
 return `<div class="uploader">
 <label class="upload">${i('file',20)} <span data-filepick>${lead.file?'Заменить файл':'Приложить план или фото'}</span>
 <input type="file" name="file" accept=".jpg,.jpeg,.png,.webp,.pdf" aria-describedby="err-file"></label>
 <div data-filename></div>
 <small>JPG, PNG, WebP или PDF до 8 МБ</small>${err('file')}</div>`
}
function refreshFile(container){
 const block=$('.uploader',container)
 if(!block)return
 $('[data-filepick]',block).textContent=lead.file?'Заменить файл':'Приложить план или фото'
 $('[data-filename]',block).innerHTML=lead.file?`<span>${esc(lead.file.name)}</span><button type="button" data-remove-file class="icon-btn" aria-label="Убрать файл">${i('close',18)}</button>`:lead.fileError?'<button type="button" data-remove-file class="btn quiet mini">Продолжить без файла</button>':''
 $('[data-error=file]',block).textContent=lead.fileError
}
document.addEventListener('change',e=>{
 if(e.target.name!=='file'||!e.target.files?.length)return
 const file=e.target.files[0]
 lead.fileError=checkFile(file)
 lead.file=lead.fileError?null:file
 e.target.value=''
 if(lead.fileError)lead.fileError+=' Вложение не добавлено.'
 refreshFile(document)
})
document.addEventListener('click',e=>{
 if(e.target.closest('[data-remove-file]')){
   lead.file=null;lead.fileError=''
   refreshFile(document)
 }
})
const valueInput=(key,label,value)=>`<label class="field">${label}
  <input type="text" inputmode="decimal" autocomplete="off" maxlength="7" data-size="${key}" value="${esc(value)}" aria-describedby="err-${key}">${err(key)}</label>`
function extensionEditor(){
 const ext=plan.extension
 if(!ext)return btn('add','Добавить пристройку','plus','outline add-ext')
 return `<div class="extension">
 <div class="ext-head"><h4>Пристройка</h4>${btn('remove','Удалить','bin','quiet mini')}</div>
 <div class="pair">${valueInput('span','Вдоль стены, м',ext.span)}${valueInput('depth','Глубина, м',ext.depth)}</div>
 <label class="field">Сторона примыкания
 <select data-side>${Object.entries(sides).map(([v,t])=>`<option value="${v}" ${ext.side===v?'selected':''}>${t}</option>`).join('')}</select></label>
 <label class="field pos">Положение вдоль стены
 <input type="range" min="0" max="100" step="1" value="${ext.position}" data-position>
 </label>
 <div class="positions">${[vertical(ext.side)?'Сверху':'Слева','По центру',vertical(ext.side)?'Снизу':'Справа'].map((t,k)=>`<button type="button" data-at="${k*50}">${t}</button>`).join('')}</div>
 <small data-offset></small>
 </div>`
}
function planEditor(){
 return `<div class="stage-head"><h3>${objects[plan.object]} · Размеры</h3><div>
 ${btn('undo','Отменить','undo','quiet mini')}${btn('reset','Сбросить','reset','quiet mini')}</div></div>
 <div class="panel editor">
  <div class="dimensions"><div class="pair">${valueInput('length','Длина, м',plan.length)}${valueInput('width','Ширина, м',plan.width)}</div></div>
  <div class="drawing"><div class="draw-header">План сверху <button type="button" data-sum-jump hidden></button><strong data-area></strong></div><div class="draft"></div><div class="legend"></div>
  <div class="draw-tools"><small>Нажмите на размер, чтобы изменить его. Пристройку можно двигать по стене.</small>${btn('zoom','Увеличить','enlarge','quiet mini')}</div><div data-axes-host></div></div>
  <div class="ext-box">${extensionEditor()}</div>
  <div class="estimate-options" data-live-grid></div>
  ${upload()}
 </div><div class="actions">${back('К объектам')}${forward('К расчёту')}</div>`
}
function syncPlan(){
 const {errors}=evaluate(plan)
 const v=refreshBudget()
 rememberPlan()
 const panel=$('[data-live-grid]',builder)
 const open=$('.grid-info',panel)?.open
 panel.innerHTML=gridEditor(v)
 if(automatic)bindTransport(panel,costs,()=>{
   if(!panel.isConnected)return
   const next=refreshBudget()
   const fragment=document.createElement('div')
   fragment.innerHTML=gridEditor(next)
   for(const selector of ['.sample-result','.grid-info']){
     const current=$(selector,panel),updated=$(selector,fragment)
     if(!current||!updated)continue
     if(current.open)updated.open=true
     current.replaceWith(updated)
   }
   const sum=$('[data-demo-total]',panel)
   if(sum)$('[data-sum-jump]',step).textContent=costs.qty+' шт. · '+sum.textContent
 })
 if(open&&$('.grid-info',panel))$('.grid-info',panel).open=true
 $('[data-action=zoom]').disabled=!v
 $('[data-action=undo]').disabled=!history.length
 for(const input of $$('[data-size]')){
  const key=input.dataset.size
  input.setAttribute('aria-invalid',String(!!errors[key]))
  $('[data-error='+key+']').textContent=errors[key]||''
 }
 if(plan.extension){
  const ext=plan.extension
  const side=vertical(ext.side)
  const max=v&&(side?v.width:v.length)===v.extension.span
  $('[data-position]').disabled=!!max
  $('[data-offset]').textContent=v?(max?'Пристройка занимает всю стену.':`Отступ ${side?'сверху':'слева'} — ${fmt(v.extension.offset)} м`):''
  for(const b of $$('[data-at]')){
    b.disabled=!!max
    b.setAttribute('aria-pressed',String(!max&&ext.position===+b.dataset.at))
  }
 }
 $('[data-area]').textContent=v?fmt(v.area)+' м²':''
 const jump=$('[data-sum-jump]',step),sum=$('[data-demo-total]',panel)
 jump.hidden=!sum
 jump.textContent=sum?costs.qty+' шт. · '+sum.textContent:''
 $('.draft').innerHTML=v?sketch(v):`<p class="placeholder">Проверьте размеры, чтобы увидеть план.</p>`
 $('.legend').innerHTML=v?`<span>${v.objectName}</span>${v.extension?'<span>Пристройка</span>':''}`:''
 bindAxes(v)
}
function remember(){
 const last=history.at(-1)
 if(!last||JSON.stringify(last)!==JSON.stringify(plan))history.push(copy(plan))
 if(history.length>60)history.shift()
}
function summary(v,compact=false){
 const e=v.extension
 return `<div class="summary"><h3>${v.objectName}</h3>
   <dl><div><dt>Размеры</dt><dd>${fmt(v.length)} × ${fmt(v.width)} м</dd></div>
   ${e?`<div><dt>Пристройка ${sides[e.side].toLowerCase()}</dt><dd>${fmt(e.span)} × ${fmt(e.depth)} м</dd></div>
    <div><dt>Отступ ${vertical(e.side)?'сверху':'слева'}</dt><dd>${fmt(e.offset)} м</dd></div>`:''}
   <div><dt>Общая площадь</dt><dd>${fmt(v.area)} м²</dd></div>
   ${v.demoGrid?`<div><dt>Сваи по макету</dt><dd>${v.demoGrid.points.length} шт.${v.demoGrid.extraCount?' ('+v.demoGrid.baseCount+' + '+v.demoGrid.extraCount+')':''}</dd></div>`:''}
   ${v.marks?`<div><dt>Ваши отметки</dt><dd>${v.marks.length} шт.</dd></div>`:''}
   ${v.piles?`<div><dt>Предварительно свай</dt><dd>${v.piles.length}</dd></div>`:''}</dl>
   ${!compact&&lead.file?`<p class="file-note">${i('file',17)} ${esc(lead.file.name)}</p>`:''}
   ${compact?btn('edit','Изменить план','pen','quiet'):''}</div>`
}
let costs=cleanBudget(),checkedBudget=cleanBudget(),hasPlan=false,marking=loadDraft('marks')
let automatic=true,pitch=2,manualQty='',gridError=''
let axes=null,axisKey=''
const shapeKey=v=>JSON.stringify([v.length,v.width,v.extension,pitch])
function bindAxes(v){
 const host=$('[data-axes-host]',step)
 if(!host)return
 host.replaceChildren()
 if(!v?.demoGrid)return
 mountAxes(host,v,value=>{
   axes=value
   axisKey=axes?shapeKey(v):''
   if(page===2)syncPlan()
   else go(3,false,false)
   $('[data-edit-axes]',step)?.focus({preventScroll:true})
 })
}
function persistMode(){
 if(!hasPlan)return
 saveDraft('gridOptions',{automatic,pitch,manualQty,axes,axisKey})
}
function forgetGrid(){
 axes=null;axisKey=''
 automatic=true
 pitch=2
 manualQty=''
 gridError=''
 saveDraft('gridOptions',null)
}
function changeMode(auto){
 if(auto===automatic)return
 axes=null;axisKey=''
 if(auto)manualQty=costs.qty
 else costs.qty=manualQty
 automatic=auto
 persistMode()
}
function gridDrawing(v){
 gridError=''
 if(!v||!automatic)return v
 if(axes&&axisKey!==shapeKey(v)){axes=null;axisKey=''}
 try{return withDemoGrid(v,pitch,blockedSelection(costs)?'':markName(costs),axes)}
 catch(err){gridError=err.message;return v}
}
function refreshBudget(){
 const v=drawing()
 if(automatic)costs.qty=v?.demoGrid?.points.length||''
 try{checkedBudget=normalizeBudget(costs)}catch{checkedBudget=null}
 if(checkedBudget&&(!automatic||checkedBudget.qty)){
   saveDraft('budget',checkedBudget)
   persistMode()
 }
 return v
}
function gridEditor(v){
 return modeButtons(automatic)+(automatic?sampleCard(v,costs,pitch,{error:gridError}):
 '<p class="manual-guide">На шаге «Расчёт» укажите количество из проекта или отметьте точки на эскизе.</p>')
}
function selectDemoDefaults(object){
 Object.assign(costs,markByKey(markKey(defaultDemo(object))))
}
function clearMarks(){
 marking=null
 saveDraft('marks',null)
}
function drawing(){
 const v=evaluate(plan).value
 if(automatic)return gridDrawing(v)
 if(!marking||!v)return v
 if(marking.outline===JSON.stringify(v)){
   try{return withMarks(v,marking.points,Number(costs.qty))}catch{}
 }
 return v
}
function resetBudget(){
 clearMarks()
 forgetGrid()
 costs=cleanBudget()
 checkedBudget=cleanBudget()
 saveDraft('budget',null)
}
function attachCosts(root){
 const quick=root===modal
 const target=quick?{...costs,qty:automatic?'':costs.qty}:costs
 let initial=true
 bindPiles(root,target,v=>{
   const button=$('[data-show-marks]',root)
   if(button)button.hidden=!!target.own
   const download=$('[data-quick-download]',root)
   if(download)download.disabled=!v?.qty
   if(quick){
     if(initial)return
     if(!v)return
     automatic=false
     axes=null;axisKey=''
     costs={...target}
   }
   checkedBudget=v
   if(!automatic){
     manualQty=costs.qty
     if(marking&&Number(costs.qty)!==marking.points?.length){
       clearMarks()
       const area=$('.sticky-plan',root)
       if(area)area.innerHTML=planPreview(drawing())
     }
   }
   if(v){saveDraft('budget',v);persistMode()}
 },automatic&&!quick)
 initial=false
}
function rememberPlan(){
 const v=evaluate(plan).value
 if(v&&hasPlan)saveDraft('plan',v)
}
function applyPlan(v){
 const e=v.extension
 return {object:v.object,length:String(v.length),width:String(v.width),extension:e?{side:e.side,span:String(e.span),depth:String(e.depth),position:e.position}:null}
}
function startPlan(v,d=defaultDemo(v.object)){
 if(sending)return
 plan=applyPlan(v);hasPlan=true;past=1;history=[];lead=fresh();resetBudget()
 Object.assign(costs,markByKey(markKey(d)),{install:d.install})
 pitch=d.pitch
 go(2)
}
function gate(){
 return checkedBudget&&(!['head','shipping','extra','tie'].some(k=>costs[k]!=='')||checkedBudget.qty)
}
function focusError(){
 const t=$('[data-pile-result]',builder)
 if(!t)return
 if(checkedBudget&&!checkedBudget.qty)t.innerHTML='<p class="error" role="alert">Укажите количество для расчёта доплат или очистите дополнительные расходы.</p>'
 t.scrollIntoView({block:'center'})
}
function costEditor(v){
 return `<div class="budget-edit">
 ${modeButtons(automatic)}
 ${automatic?`<div class="grid-title"><h4>На макете · ${v.demoGrid.points.length} шт.</h4>${compareTrigger}</div>
 ${demoControls(costs,pitch,v.demoGrid.customAxes)}${demoNote}`:`<div class="config-head"><h4>По вашему проекту</h4>${btn('no-cost','Без сметы','close','quiet mini')}</div>
 <small>Введите количество или отметьте сваи на схеме. При изменении контура проверьте количество заново.</small>`}
 ${pileMarkup()}</div>`
}
function planPreview(v){
 return `<div class="draft">${sketch(v)}</div><div data-axes-host></div>${summary(v)}
 <div class="plan-actions">${btn('marks',v.demoGrid?'Изменить точки':v.marks?'Изменить отметки':'Отметить сваи на плане','layers','quiet mini')}
 ${btn('zoom','Увеличить','enlarge','quiet mini')}</div>`
}
function result(){
 const v=drawing()
 return `<div class="stage-head"><h3>Эскиз и расходы</h3><div>
 ${btn('download','Скачать SVG','save','quiet mini')}${btn('export','Сохранить расчёт','pdf','quiet mini')}</div></div>
 <div class="panel result budget-panel">
 <div class="sticky-plan">${planPreview(v)}</div>
 <div class="cost-column">${costEditor(v)}</div></div>
 <div class="actions">${back('Изменить план')}${forward('К заявке')}</div>`
}
function go(n,scroll=true,push=true){
 if(!builder||sending)return
 if(n>page&&page>=2&&!routeReady(step,n===3))return
 if(n>2&&!evaluate(plan).value)n=2
 if(n>2&&marking&&marking.outline!==JSON.stringify(evaluate(plan).value)){
   clearMarks();manualQty='';if(!automatic)costs.qty=''
 }
 if(n>2){
   const painted=refreshBudget()
   if(automatic&&!painted?.demoGrid)n=2
 }
 if(n>3&&!gate()){if(page===3){focusError();return}n=3}
 if(n>1){hasPlan=true;rememberPlan()}
 if(push&&page!==n&&scroll){
   try{
    if(!window.history.state?.sms&&location.hash==='#builder')window.history.replaceState({sms:page},'',location.href)
    window.history.pushState({sms:n},'','#builder')
   }catch{}
 }
 page=n
 past=Math.max(past,n)
 $$('.progress button').forEach((el,k)=>{
   const current=page===k+1
   el.disabled=k+1>past
   if(current)el.setAttribute('aria-current','step')
   else el.removeAttribute('aria-current')
   el.classList.toggle('done',k+1<page)
   $('span',el).innerHTML=k+1<page?i('check',16):String(k+1)
 })
 step.innerHTML=n===1?firstHTML:n===2?planEditor():n===3?result():requestForm()
 if(n===1)updateResume()
 if(n===2)syncPlan()
 if(n===3&&$('[data-pile-calc]',step)){attachCosts(step);bindAxes(drawing())}
 refreshFile(builder)
 if(scroll){step.focus({preventScroll:true});scrollToBlock(builder)}
}
let updateResume=()=>{}
if(builder){
 let editing=null
  let drag=null
 function redrawFromDrag(e){
   if(!drag||drag.id!==e.pointerId)return
   const axis=drag.vertical?e.clientY:e.clientX
   const position=Math.max(0,Math.min(100,Math.round(drag.start+(axis-drag.axis)*100/drag.space)))
   if(plan.extension.position===position)return
   if(!drag.moved){remember();drag.moved=true}
   plan.extension.position=position
   $('[data-position]').value=position
   syncPlan()
 }
 builder.addEventListener('pointerdown',e=>{
   const wing=e.target.closest('.editor [data-wing]')
   if(!wing||e.button!==0||!plan.extension)return
   const svg=wing.closest('svg'),v=vertical(plan.extension.side)
   const base=$('g[font-family] > rect',svg).getBoundingClientRect()
   const dim=v?'height':'width',space=base[dim]-wing.getBoundingClientRect()[dim]
   if(space<1)return
   e.preventDefault()
   drag={id:e.pointerId,vertical:v,space,start:plan.extension.position,axis:v?e.clientY:e.clientX}
   $('.draft',builder).setPointerCapture(e.pointerId)
 })
 builder.addEventListener('pointermove',redrawFromDrag)
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])builder.addEventListener(ev,e=>{if(drag?.id===e.pointerId)drag=null})
 builder.addEventListener('click',e=>{
   if(sending)return
   if(e.target.closest('[data-sum-jump]')){
     $('[data-live-grid]',builder).scrollIntoView({block:'center'})
     $('[data-demo-key=mark]',builder)?.focus({preventScroll:true})
   }
   const ruler=e.target.closest('.editor [data-ruler]')
   if(ruler){
     const key=ruler.dataset.ruler||'span',input=$('[data-size='+key+']',step)
     if(input){input.focus();input.select()}
   }
   if(e.target.closest('[data-show-marks]')){
     if(automatic&&costs.qty&&!costs.own){
       if(!checkedBudget&&page===3){focusError();return}
       showMarkTable(showModal,step,costs.qty,costs.install,costs.head,costs.soil)
     }
     return
   }
   const mode=e.target.closest('[data-mode]')
   if(mode){
     const auto=mode.dataset.mode==='auto'
     if(auto===automatic)return
     changeMode(auto)
     go(page,false,false)
     $('[data-mode='+mode.dataset.mode+']',step)?.focus({preventScroll:true})
   }
   if(e.target.closest('[data-resume]')){
     const v=evaluate(loadDraft('plan')).value
     if(v){plan=applyPlan(v);hasPlan=true;go(2)}
   }
   if(e.target.closest('[data-quick]')){
     showModal('Стоимость свай',`<p>Укажите число свай по проекту.</p>${pileMarkup()}
     <div class="quick-actions"><button type="button" class="btn orange" data-quick-download>${i('save',17)} Скачать расчёт</button>
     <button type="button" class="btn quiet" data-start>К выбору объекта ${i('arrow',17)}</button></div>`)
     attachCosts(modal)
     $('[data-quick-download]',modal).onclick=()=>{if(checkedBudget?.qty&&routeReady(modal))downloadPiles(checkedBudget)}
   }
 })
 for(const b of $$('[data-template]'))b.onclick=()=>{
   const [length,width,span,depth]=b.dataset.sizePreset.split(',').map(Number)
   startPlan({object:b.dataset.template,length,width,extension:span?{side:'bottom',span,depth,position:50}:null})
 }
 function resumeButton(){
   const resume=$('[data-resume]',builder),v=evaluate(loadDraft('plan')).value
   if(resume&&v){
     resume.hidden=false
     resume.innerHTML='Продолжить · '+v.objectName+' '+fmt(v.area)+' м² '+i('arrow',17)
   }
 }
 try{
   const saved=loadDraft('budget')
   costs=normalizeBudget(saved?.type?saved:cleanBudget());checkedBudget={...costs}
   const d=loadDraft('gridOptions')
   automatic=d?d.automatic===true:!costs.qty
   if(demoPitches.includes(d?.pitch))pitch=d.pitch
    if(automatic&&d?.axes){
      const savedPlan=evaluate(loadDraft('plan')).value
      if(savedPlan&&shapeKey(savedPlan)===d.axisKey){
        axes=withDemoGrid(savedPlan,pitch,'',d.axes).demoGrid.axes
        axisKey=d.axisKey
      }
    }
   manualQty=automatic?normalizeBudget({qty:d?.manualQty??''}).qty:costs.qty
 }catch{resetBudget()}
 updateResume=resumeButton
 resumeButton()
 if(document.body.dataset.page==='piles'){
   $('.nav-cta').addEventListener('click',e=>{
     if(page!==1||sending||e.ctrlKey||e.metaKey||e.shiftKey)return
     e.preventDefault()
     $('[data-quick]',builder)?.click()
     $('[data-start]',modal)?.addEventListener('click',()=>scrollToBlock(builder))
   })
 }
 function showPrice(){
   if(location.hash!=='#price'||sending)return
   if(page!==1)go(1,false,false)
   window.history.replaceState({sms:1},'',location.pathname+location.search+'#builder')
   scrollToBlock(builder)
   $('[data-quick]',builder).click()
 }
 window.addEventListener('hashchange',showPrice)
 showPrice()
 const params=new URLSearchParams(location.search),id=params.get('model')
 if(homeKeys.includes(id)&&['0','1.5','3'].includes(params.get('depth'))){
   const h={...defaultHome(id),depth:Number(params.get('depth'))}
   const v=evaluate(transfer(h)).value
   if(v){
     const d=defaultDemo(v.object)
     const selected=params.get('mark')
     if(selected){
       const transferMark=fromModule(selected)
       if(transferMark)Object.assign(d,transferMark)
       else try{Object.assign(d,markByKey(selected))}catch{}
     }
     if(demoPitches.includes(Number(params.get('pitch'))))d.pitch=Number(params.get('pitch'))
     d.install=params.get('install')!=='0'
     startPlan(v,d)
     for(const key of ['model','depth','pitch','mark','install'])params.delete(key)
     window.history.replaceState({sms:2},'',location.pathname+(params.size?'?'+params:'')+'#builder')
     requestAnimationFrame(()=>scrollToBlock(builder))
   }
 }
 if(params.get('preview')==='house'){
   startPlan(initialPlan('house'))
   params.delete('preview')
   window.history.replaceState({sms:2},'',location.pathname+(params.size?'?'+params:'')+'#builder')
   requestAnimationFrame(()=>scrollToBlock(builder))
 }
 window.addEventListener('popstate',e=>{
   if(!hasPlan||sending||$('[data-success]',step))return
   if(e.state?.sms&&e.state.sms<=past)go(e.state.sms,true,false)
   else if(location.hash==='#builder')go(1,true,false)
 })

 builder.addEventListener('focusout',e=>{if(editing===e.target)editing=null})
 function selectSite(t){
   if(!automatic||sending||t.closest('[data-pile-controls]'))return
   const extras=$('details.additional',step)?.open
   updateSite(costs,t)
   if(page===2)syncPlan()
   else go(page,false,false)
   if(extras&&$('details.additional',step))$('details.additional',step).open=true
   const k=t.dataset.siteField
   $(k?'[data-site-field='+k+']':'[data-demo-key=mark]',step)?.focus({preventScroll:true})
 }
 builder.addEventListener('site-mark',e=>selectSite(e.target))
 builder.addEventListener('click',e=>{
   if(e.target.matches('[data-auto-mark],[data-force-mark]'))selectSite(e.target)
 })
 builder.addEventListener('change',e=>{
   if(e.target.dataset.siteField){selectSite(e.target);return}
   const key=e.target.dataset.demoKey
   if(key&&automatic){
     const d={...costs,pitch}
     changeDemo(d,e.target)
     pitch=d.pitch
     Object.assign(costs,markByKey(markKey(d)),{install:d.install})
      if(key==='mark')markChanged(costs)
     const extras=$('details.additional',step)?.open
     if(page===2)syncPlan()
     else go(page,false,false)
     if(extras&&$('details.additional',step))$('details.additional',step).open=true
     $('[data-demo-key='+key+']',step)?.focus({preventScroll:true})
     return
   }
   if(e.target.matches('[data-side]')){
    remember();plan.extension.side=e.target.value
    $('.ext-box').innerHTML=extensionEditor()
    syncPlan()
   }
   if(e.target.matches('[data-position],[data-size]'))editing=null
 })
 builder.addEventListener('input',e=>{
   const t=e.target
   if(!t.matches('[data-size],[data-position]'))return
   if(editing!==t){remember();editing=t}
   const k=t.dataset.size
   if(k==='length'||k==='width')plan[k]=t.value
   else if(k)plan.extension[k]=t.value
   else plan.extension.position=+t.value
   syncPlan()
 })
 builder.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||sending)return
  const {step:to,object,action,at}=b.dataset
  if(to){if(+to<=past)go(+to);return}
  if(object){
   if(hasPlan&&plan.object!==object){plan=initialPlan(object);resetBudget();past=1;lead=fresh()}
   if(automatic&&(!hasPlan||plan.object!==object||past===1))selectDemoDefaults(object)
   plan.object=object;history=[];go(2);return
  }
  if(at!==undefined){
    remember();plan.extension.position=+at;$('[data-position]').value=at;syncPlan();return
  }
  switch(action){
    case 'back':go(page-1);break
    case 'edit':go(2);break
    case 'forward':
      if(page===2&&!evaluate(plan).value){$('[aria-invalid=true]',step)?.focus();return}
      if(page===2&&lead.fileError){$('.uploader input').focus();return}
      go(page+1);break
    case 'undo':if(history.length){plan=history.pop();go(2,false)}break
    case 'reset':remember();axes=null;axisKey='';plan=initialPlan(plan.object);go(2,false);break
    case 'add':{
      remember()
      const length=Number(String(plan.length).replace(',','.'))
      plan.extension={side:'bottom',span:String(length>0?Math.min(length,3):3),depth:'2',position:50}
      $('.ext-box').innerHTML=extensionEditor()
      syncPlan();break
    }
    case 'remove':remember();plan.extension=null;$('.ext-box').innerHTML=extensionEditor();syncPlan();break
    case 'no-cost':resetBudget();automatic=false;go(4);break
    case 'marks':{
      plotMarks(modal,showModal,drawing(),points=>{
        axes=null;axisKey=''
        automatic=false
        manualQty=costs.qty=points.length||''
        marking=points.length?{points,outline:JSON.stringify(evaluate(plan).value)}:null
        saveDraft('marks',marking)
        if(!points.length){resetBudget();automatic=false}
        go(3,false)
      })
      break
    }
    case 'zoom':{
      const v=drawing()
      if(v)showModal('Эскиз сверху','<div class="big-image">'+sketch(v,'zoom')+'</div><p>'+fmt(v.area)+' м² · '+v.objectName+'</p>',true)
      break
    }
    case 'export':if(!routeReady(step))break;if(gate())downloadPlan(drawing(),checkedBudget);else focusError();break
    case 'download':{
      const data=sketch(drawing())
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([data],{type:'image/svg+xml;charset=utf-8'}))
      link.download='SibMetallStroy-plan.svg';link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),3000);break
    }
    case 'new':lead=fresh();plan=initialPlan('house');hasPlan=false;history=[];past=1;saveDraft('plan',null);resetBudget();go(1);break
  }
 })
}

let selected=null
const resort=$('#resort')
const request=$('#module-request')||$('#resort-request')
const configurator=resort?mountResort(resort,{
 showModal,
 order(choice){
   if(sending)return
   if($('[data-success]',request))lead=fresh()
   selected=choice
   request.hidden=false
   request.innerHTML='<h2>Заявка на базу отдыха</h2>'+requestForm()
   refreshFile(request);request.focus({preventScroll:true});scrollToBlock(request)
 },
 changed(choice){
   if(!selected||sending||request.hidden||!$('form',request))return
   selected=choice
   if(!choice){request.hidden=true;return}
   $('aside',request).innerHTML=choice.summary
 }
}):request?mountHome($('#constructor'),{
 showModal,
 order(h){
   if(sending)return
   if($('[data-success]',request))lead=fresh()
   selected=h
   request.hidden=false
   request.innerHTML='<h2>Заявка на модульное строение</h2>'+requestForm()
   refreshFile(request);request.focus({preventScroll:true});scrollToBlock(request)
 },
 changed(h){
   if(!selected||sending||request.hidden||!$('form',request))return
   if(!h){selected=null;request.hidden=true;return}
   selected=h
   $('aside',request).innerHTML=homeSummary(h)
 }
}):null
for(const card of $$('.cab-card')){
 const id=card.dataset.model,m=models[id]
 const h={...defaultHome(id),pileDemo:defaultDemo(foundationObject(id))}
 const title=moduleTitle(id)+' · '+fmt(m.length*m.width)+' м²'
 $('.cab-picture',card).onclick=()=>showModal(title,'<div class="big-image"><img src="/sibmetstroy-demo/assets/'+id+'.jpg" alt="Фасад '+(id==='sauna'?'бани':'дома')+' «'+m.title+'»"></div><small>Визуализация проекта</small>',true)
 $('.cab-plan',card).onclick=()=>{
   showModal(title,'<div class="big-image cab-diagram">'+cabinPlan(h,'catalogPlan')+'</div><p>'+m.description+'</p><button class="btn orange" type="button" data-open-cabin>Открыть в 3D '+i('arrow')+'</button>',true)
   $('[data-open-cabin]').onclick=()=>{modal.close();configurator.choose(id,'finish')}
 }
 $('[data-request]',card).onclick=()=>configurator.choose(id,'finish')
 $('[data-add-unit]',card).onclick=()=>sendToBase(h)
}
const grill=$('#grill')
if(grill)import('./grill.js').then(({mountGrill})=>mountGrill(grill,{add:()=>sendToBase({model:'grill'})})).catch(()=>{
 grill.innerHTML='<h2>Гриль-бокс 2 × 2 м</h2><p>Закрытая мангальная зона с раскрывающимся фасадом · '+fmt(grillBox.price)+' ₽</p><button type="button" class="btn dark">Добавить на базу</button>'
 $('button',grill).onclick=()=>sendToBase({model:'grill'})
})
function requestForm(){
 const input=(key,title,type='text',limit=80,autocomplete='off',placeholder='')=>`<label class="field">${title} *
 <input type="${type}" name="${key}" value="${esc(lead.contacts[key])}" maxlength="${limit}" autocomplete="${autocomplete}" placeholder="${placeholder}" required aria-describedby="err-${key}">${err(key)}</label>`
 const v=builder?drawing():null
 const summaryBox=builder?`<div class="draft">${sketch(v)}</div>${summary(v,true)}
  ${v.demoGrid?demoNote:''}${checkedBudget?.qty?costBox({...estimatePiles(checkedBudget),demo:!!v.demoGrid},true):''}`:resort?selected.summary:homeSummary(selected)
 return `<div class="panel order"><aside>${summaryBox}</aside><form novalidate autocomplete="off">
 <h3>Контактные данные</h3>
 <div class="notice">${i('lock',20)}<span><strong>Тестовая заявка</strong> останется в этой вкладке. Укажите вымышленные контакты. Компания не получит заявку.</span></div>
 <div class="pair">${input('name','Имя','text',80,'off')}${input('phone','Телефон','tel',35,'off','+7 (___) ___-__-__')}</div>
 ${input('town','Населённый пункт','text',120,'off')}
 <label class="field">Комментарий<textarea name="comment" rows="3" maxlength="1800" aria-describedby="err-comment" placeholder="${builder?'Что важно учесть при расчёте?':'Что включить в комплектацию?'}">${esc(lead.contacts.comment)}</textarea>${err('comment')}</label>
 ${upload()}
 <div><label class="consent"><input type="checkbox" name="consent" required aria-describedby="err-consent" ${lead.contacts.consent?'checked':''}><span>Даю согласие на обработку персональных данных в тестовом режиме *</span></label>
 ${err('consent')}<button class="policy-link" type="button" data-policy>Условия обработки данных</button></div>
 <div class="error form-error" role="alert"></div>
 <div class="actions">${builder?back():''}<button class="btn orange" type="submit">Сохранить тестовую заявку ${i('arrow')}</button></div>
 </form></div>`
}
function track(e){
 const t=e.target
 if(!t.form||!Object.hasOwn(lead.contacts,t.name))return
 lead.contacts[t.name]=t.type==='checkbox'?t.checked:t.value
 if(t.getAttribute('aria-invalid')==='true'){
   const message=checkContacts(lead.contacts)[t.name]||''
   $('[data-error='+t.name+']',t.form).textContent=message
   t.setAttribute('aria-invalid',String(!!message))
 }
}
document.addEventListener('input',track)
document.addEventListener('change',track)
function markErrors(form,errors){
 for(const el of $$('[data-error]',form)){
   const key=el.dataset.error
   el.textContent=errors[key]||''
   form.elements.namedItem(key)?.setAttribute('aria-invalid',String(!!errors[key]))
 }
 $('[aria-invalid=true]',form)?.focus()
}
document.addEventListener('submit',async e=>{
 e.preventDefault()
 if(sending)return
 const form=e.target
 const box=$('.form-error',form), action=$('[type=submit]',form)
 const label=action.innerHTML
 box.textContent=''
 for(const key of Object.keys(lead.contacts)){
   const t=form.elements.namedItem(key)
   lead.contacts[key]=key==='consent'?t.checked:t.value
 }
 const errors=checkContacts(lead.contacts)
 if(lead.fileError)errors.file=lead.fileError
 markErrors(form,errors)
 if(Object.keys(errors).length){
   box.textContent='Проверьте выделенные поля.'
   return
 }
 const data={contacts:lead.contacts,source}
 if(builder){
   const {value}=evaluate(plan)
   if(!value){go(2);return}
   data.plan=value
   if(automatic){data.autoPitch=pitch;if(axes)data.axes=axes}
   else if(drawing().marks)data.marks=drawing().marks
   if(checkedBudget?.qty)data.budget=checkedBudget
 }else{
   if(!selected||!configurator.value)return
   if(resort)data.resort=selected.input
   else{data.model=selected.model;data.package=selected.package;data.config=selected}
 }
 const locked=$$('form button, form input, form textarea, [data-request], #constructor button, #constructor select, #constructor input, #resort button, #resort input, .model select, [data-action=edit], .progress button').filter(el=>!el.disabled)
 sending=true
 locked.forEach(el=>el.disabled=true)
 action.textContent='Проверяем…'
 const controller=new AbortController(), timeout=setTimeout(()=>controller.abort(),30000)
 try{
  const result=await saveTest(data,lead.file,controller.signal)
  if(!result.ok){
   if(result.fields)markErrors(form,result.fields)
   box.textContent=result.message||'Проверьте данные формы и повторите попытку.'
   return
  }
  const target=builder?step:request
  target.innerHTML=`<div class="panel success" data-success role="status"><span>${i('check',32)}</span><div>
   <h3>${result.duplicate?'Эту заявку уже проверили':'Тестовая заявка проверена'}</h3>
   <p>Номер ${esc(result.id.slice(0,8))}. После перезагрузки данные исчезнут. Заявка не отправлена компании.</p>
   ${builder?btn('new','Создать новый план','plus','dark'):resort?'<a href="#tab" class="btn dark">Вернуться к расчёту</a>':'<a href="#catalog" class="btn dark">Вернуться к моделям</a>'}
  </div></div>`
  scrollToBlock(builder||request)
  lead=fresh()
  if(!builder)selected=null
  else{resetBudget();saveDraft('plan',null)}
 }catch{
  box.textContent='Не удалось проверить форму. Проверьте данные и повторите попытку.'
 }finally{
  clearTimeout(timeout)
  sending=false
  locked.forEach(el=>el.disabled=false)
  if(builder&&$('[data-success]',step))$$('.progress button').forEach(el=>el.disabled=true)
  action.innerHTML=label
 }
})
