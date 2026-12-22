import {fmt} from './domain.js'
import {wallKinds,groundKinds,recommendPile,applySelection,withBlade,charges,catalog,markByKey,markKey,markChanged,pileTypesFor,blockedSelection} from './piles.js'
import {names,infoButton} from './pileInfo.js'
import {soilArt,pileArt} from './pileArt.js'
import {icon} from './icons.js'
const escapeText=value=>String(value??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'})[k])
export function siteFields(b) {
 const select=(k,title,choices)=>'<label class="field">'+title+'<select data-site-field="'+k+'"><option value="">Не выбран</option>'+
   Object.entries(choices).map(([v,n])=>'<option value="'+v+'" '+(b[k]===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'
 const p=recommendPile(b)
 let text='Укажите оба параметра для подбора марки по прайсу.'
 if(b.soil==='normal')text='Тип грунта не уточнён. Сравните цены вручную. Для подбора нужны данные участка.'
 else if(p?.blocked)text=p.reason
 else if(p)text='Для оценки · '+p.mark.type+' Ø'+p.mark.diam+' мм'+(p.secondBlade?' с дополнительной лопастью':'')+'.'
 if(b.manualMark&&p)text+=' Марка выбрана вручную для сравнения цен.'
 if(withBlade(b))text+=' Включена дополнительная лопасть за '+fmt(charges.blade)+'\u00a0₽ на каждую сваю.'
 const action=p?.blocked&&!b.manualMark?'<button type="button" class="site-reset" data-force-mark>Сравнить цены вручную</button>':
   b.manualMark&&p?.mark?'<button type="button" class="site-reset" data-auto-mark>Вернуть подбор</button>':''
 const type=b.type||pileTypesFor(b.diam)[0]
 const button=(key,title,label,art)=>'<button type="button" class="site-pick" aria-haspopup="dialog" data-site-gallery="'+key+'">'+art+'<span><small>'+title+'</small><b>'+label+'</b></span>'+icon('arrow',15)+'</button>'
 const picked=blockedSelection(b)?'Сравнить':type+' Ø'+b.diam
 const gallery='<div class="site-gallery" data-len="'+b.len+'" data-current="'+(blockedSelection(b)?'':markKey(b))+'">'+
    button('ground','Типы грунтов',groundKinds[b.soil]||'Выбрать',soilArt(b.soil))+
    button('pile','Типы свай',picked,pileArt(type,withBlade(b)))+'</div>'
 return '<div class="site-options"><div class="site-fields">'+select('material','Материал стен',wallKinds)+select('soil','Тип грунта',groundKinds)+'</div>'+gallery+'<div class="site-advice'+(p?.blocked?' caution':'')+'" role="status">'+text+' '+action+'</div></div>'
}
export function updateSite(b,el){
 if(el.dataset.siteMark){
   Object.assign(b,markByKey(el.dataset.siteMark))
   markChanged(b)
 }else if(el.matches('[data-force-mark]'))b.manualMark=true
 else {
  if(el.dataset.siteField)b[el.dataset.siteField]=el.value
  applySelection(b)
 }
}
const soilNotes={
 sand:'Отдельные песчинки, рыхлая структура.',
 sandyLoam:'Преобладает песок, есть примесь глинистых частиц.',
 loam:'Смесь песка и глинистых частиц, образует комки.',
 clay:'Мелкие частицы, во влажном виде пластичная масса.',
 marsh:'Переувлажнённый участок. Для СВС в расчёт входит вторая лопасть.',
 rock:'Участок с каменными включениями. В прайсе выделен наконечник «Шуруп».'
}
export function bindSiteGallery(){
 if(document.getElementById('site-gallery-dialog'))return
 const dialog=document.createElement('dialog')
 dialog.id='site-gallery-dialog'
 dialog.setAttribute('aria-labelledby','site-gallery-title')
 document.body.append(dialog)
 let trigger
 document.addEventListener('click',e=>{
   const btn=e.target.closest('button[data-site-gallery]')
   if(!btn||dialog.open)return
   trigger=btn
   const g=btn.closest('.site-gallery'),soil=g.closest('.site-options').querySelector('[data-site-field=soil]').value
   const ground=btn.dataset.siteGallery==='ground',len=Number(g.dataset.len)
   const header='<button class="icon-btn" type="button" data-gallery-close aria-label="Закрыть">'+icon('close',21)+'</button>'+
     '<h2 id="site-gallery-title">'+(ground?'Тип грунта':'Тип винтовой сваи')+'</h2>'
   if(ground){
     const tiles=Object.entries(soilNotes).map(([k,note])=>`<button type="button" class="site-soil" data-ground-pick="${k}" aria-pressed="${soil===k}">${soilArt(k)}<b>${groundKinds[k]}</b><span>${note}</span></button>`).join('')
     dialog.innerHTML=header+'<p>Выберите грунт по данным участка. Рисунки условные, для проектирования нужны изыскания.</p>'+
       '<div class="site-tiles">'+tiles+'</div><button class="site-unsure" type="button" data-ground-pick="normal" aria-pressed="'+(soil==='normal')+'">Обычный / не знаю</button>'
   }else{
     const cards=Object.keys(names).map(type=>{
       const rows=catalog.filter(r=>r.type===type&&r.len===len)
       const extra=soil==='marsh'&&type==='СВС'
       return `<article class="site-type">${infoButton(type)}${pileArt(type,extra)}<h3>${type}</h3>
        <p>${names[type]}${extra?' · вторая лопасть +'+fmt(charges.blade)+'\u00a0₽':''}</p>
        <div>${rows.map(m=>`<button type="button" data-type-pick="${markKey(m)}" aria-label="${type} Ø${m.diam} мм" aria-pressed="${g.dataset.current===markKey(m)}">Ø${m.diam}</button>`).join('')}</div></article>`
     }).join('')
     dialog.innerHTML=header+'<p>Выберите диаметр под нужным наконечником. Длина '+fmt(len)+' мм сохранится.</p>'+
       '<div class="site-tiles">'+cards+'</div><small>Показаны варианты из прайса. Ручной выбор служит для сравнения цен. Справку о применении и ценах открывает значок «!».</small>'
   }
   dialog.showModal();dialog.scrollTop=0
 })
 dialog.addEventListener('click',event=>{
   const option=event.target.closest('button')
   if(!option)return
   if(option.hasAttribute('data-gallery-close')){dialog.close();return}
   const {groundPick,typePick}=option.dataset
   if(!groundPick&&!typePick)return
   const options=trigger.closest('.site-options'),parent=options.parentElement
   const key=trigger.dataset.siteGallery
   dialog.close()
   if(groundPick){
     const field=options.querySelector('[data-site-field=soil]')
     field.value=groundPick
     field.dispatchEvent(new Event('change',{bubbles:true}))
   }else{
     trigger.dataset.siteMark=typePick
     trigger.dispatchEvent(new Event('site-mark',{bubbles:true}))
     delete trigger.dataset.siteMark
   }
   parent.querySelector('[data-site-gallery="'+key+'"]')?.focus({preventScroll:true})
 })
}
export const transportBlock='<div class="route-widget" data-route></div>'
export function routeReady(root,allowDraft=false){
 const widget=root.querySelector('[data-route]')
 if(!widget)return true
 const busy=widget.getAttribute('aria-busy')==='true'
 if(!busy&&(allowDraft||!widget.querySelector('[data-route-input]').value.trim()||widget.querySelector('[data-route-price]').textContent))return true
 if(!busy){
   const note=widget.querySelector('[data-route-note]')
   note.classList.add('route-error')
   note.textContent='Рассчитайте доставку или уберите адрес, чтобы продолжить без неё.'
 }
 widget.scrollIntoView({block:'center'})
 widget.querySelector(busy?'[data-route-input]':'[data-quote-route]').focus({preventScroll:true})
 return false
}
const clearQuote=b=>Object.assign(b,{address:'',deliveryToken:'',shipping:''})
export function bindTransport(container,b,onUpdate){
 const root=container.querySelector('[data-route]')
 if(!root)return
 let request=null
 root.innerHTML=`<div class="route-heading"><label for="route-destination-${container.closest('dialog')?'quick':'plan'}">Доставка из Барнаула</label>
   <strong data-route-price aria-live="polite"></strong></div>
   <div class="route-row"><input id="route-destination-${container.closest('dialog')?'quick':'plan'}" type="text" data-route-input aria-label="Адрес доставки" placeholder="Город, улица, дом" autocomplete="off" maxlength="120" value="${escapeText(b.routeDraft??b.address)}">
    <button class="btn dark mini" data-quote-route type="button">Рассчитать</button></div>
   <div class="route-status"><span role="status" data-route-note></span><button type="button" data-clear-route>Убрать</button></div>
   <small class="route-terms">Для теста используйте публичный адрес или координаты без личных данных. По нажатию адрес передаётся <a href="https://photon.komoot.io/" target="_blank" rel="noopener noreferrer">Photon</a>, координаты — <a href="https://project-osrm.org/" target="_blank" rel="noopener noreferrer">OSRM</a>. <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a>. Результат хранится в памяти сервера до 30 минут.</small>`
 const get=s=>root.querySelector('[data-'+s+']')
 const input=get('route-input'),button=get('quote-route'),note=get('route-note'),clear=get('clear-route'),price=get('route-price')
 function show(message='',error=false){
  const has=b.shipping!==''
  root.setAttribute('aria-busy',String(!!request))
  note.textContent=message||(has?(b.qty?'Включена в сумму':'Укажите количество свай для общей суммы.'):input.value.trim()?'Нажмите «Рассчитать», чтобы включить доставку.':'По желанию. Укажите адрес без номера квартиры.')
  note.classList.toggle('route-error',error)
  input.setAttribute('aria-invalid',String(error))
  button.disabled=!!request||!input.value.trim()
  button.textContent=request?'Считаем…':has?'Обновить':'Рассчитать'
  price.textContent=has?fmt(b.shipping)+' ₽':''
  clear.hidden=!input.value
 }
 function changed(){
  request?.abort()
  request=null
  const was=b.shipping!==''
  clearQuote(b)
  b.routeDraft=input.value
  show()
  if(was)onUpdate()
 }
 input.addEventListener('input',changed)
 clear.onclick=()=>{input.value='';changed();input.focus()}
 button.onclick=async()=>{
  if(request||!input.value.trim())return
  const address=input.value.trim()
  const controller=request=new AbortController()
  const timer=setTimeout(()=>controller.abort(),35000)
  show('Ищем адрес и проверяем маршрут…')
  try{
   const response=await fetch('https://sibmetstroy-demo.netlify.app/.netlify/functions/transport',{credentials:'omit',referrerPolicy:'strict-origin',redirect:'error',method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({address}),signal:controller.signal})
   const data=await response.json()
   if(!root.isConnected||request!==controller)return
   if(!response.ok||!Number.isSafeInteger(data.amount)||data.amount<0||!data.address||!data.token){
    throw new RangeError(data.message||'Проверьте адрес и повторите расчёт.')
   }
   input.value=data.address
   Object.assign(b,{address:data.address,routeDraft:data.address,shipping:data.amount,deliveryToken:data.token})
   request=null
   show()
   onUpdate()
  }catch(e){
   if(request!==controller||!root.isConnected)return
   request=null
   clearQuote(b)
   show(e instanceof RangeError?e.message:'Маршрут недоступен. Проверьте подключение и повторите расчёт.',true)
   onUpdate()
  }finally{clearTimeout(timer)}
 }
 input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();button.click()}})
 show()
}
