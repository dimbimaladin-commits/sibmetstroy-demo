import {defaults,calculate,combine,presets} from './engine.js'
import {addOpening,pack,readProject} from './project.js'
import {drawing} from './draw.js'
import {settings,ico,labels,views,letter,esc,fmt} from './settings.js'
import {summary,bill,cutList,parameters,warnings} from './estimate.js'
import {createScene} from './scene.js'
import {checkContacts} from '../domain.js'

const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const key='sms.yard.v1.', modes=['fence','canopy']
const params=new URLSearchParams(location.search)
const demo=true
const boot=$('#boot'),dialog=$('#y-dialog'),viewer=$('#viewer'),error=$('#y-error')
const state={},ui={},storage={read(k){try{return JSON.parse(localStorage.getItem(key+k))}catch{return null}},
  save(k,v){try{localStorage.setItem(key+k,JSON.stringify(v));return true}catch{return false}}}
const preferred=params.get('mode')||storage.read('active')
let mode=modes.includes(preferred)?preferred:'fence'
let both=storage.read('together')===true,scene,timer,calculating=false
let editing=null
const selection=()=>ui[mode],active=()=>state[mode],projects=()=>both?[active(),state[mode==='fence'?'canopy':'fence']]:[active()]
const total=()=>both?combine(state.fence,state.canopy):active()
const makeId=()=>Math.random().toString(36).slice(2,8).padEnd(6,'0').toUpperCase()
const resetUI=()=>({tab:0,view:'3d',side:0,dims:true,open:false,id:makeId()})
function saveLocal(){
 const saved=(both?modes:[mode]).every(m=>storage.save(m,{p:state[m].p,id:ui[m].id}))&&
   storage.save('active',mode)&&storage.save('together',both)
 $('#saved').textContent=saved?'Сохранено на устройстве':'Сохраните файл вручную'
}
function flash(s){
 const toast=$('#toast')
 clearTimeout(timer);toast.textContent=s;toast.hidden=false;timer=setTimeout(()=>toast.hidden=true,3700)
}
function message(s){
 error.hidden=!s;error.textContent=s||''
 if(s){flash(s);error.setAttribute('tabindex','-1')}
 else if(!calculating)$('#toast').hidden=true
}
function menu(open){
 $('#top').classList.toggle('expanded',open)
 $('#menu').setAttribute('aria-expanded',open)
 $('#menu').innerHTML=ico(open?'close':'menu',24)
}
function renderSettings(){
 const u=selection()
 $('#tabs').innerHTML=labels[mode].map((t,i)=>`<button data-tab="${i}" aria-pressed="${u.tab===i}">${t}</button>`).join('')
 const host=$('#inputs'),pos=host.scrollTop
 host.innerHTML=settings(active(),u.tab)
 if($('#more'))$('#more').open=u.open
 host.scrollTop=pos
}
let panX=0,panY=0,zoom=1
function transform(){
 const s=$('#sketch canvas')
 if(!s)return
 const size=$('#sketch')
 panX=Math.max(-size.clientWidth*zoom*.45,Math.min(panX,size.clientWidth*zoom*.45))
 panY=Math.max(-size.clientHeight*zoom*.45,Math.min(panY,size.clientHeight*zoom*.45))
 s.style.transform=`translate(${panX}px,${panY}px) scale(${zoom})`
}
function resetSketch(){panX=panY=0;zoom=1;transform()}
function changeZoom(f){
 if(selection().view==='3d')scene.zoom(f)
 else{zoom=Math.min(5,Math.max(.5,zoom*f));transform()}
}
function renderView(){
 const u=selection(),r=active(),is3d=u.view==='3d',fence=mode==='fence'
 $('#views').innerHTML=Object.entries(views[mode]).map(([k,t])=>`<button data-view="${k}" aria-pressed="${k===u.view}">${k==='3d'?ico('cube',17):''}${t}</button>`).join('')
 $('#dims').checked=u.dims
 $('#pickSide').hidden=!(fence&&['section','front'].includes(u.view))
 if(fence){
   u.side=Math.min(u.side,r.p.sides.length-1)
   $('#sideIndex').innerHTML=r.p.sides.map((s,i)=>`<option value="${i}" ${i===u.side?'selected':''}>${letter(i)}</option>`).join('')
 }
 $('#scene').hidden=!is3d
 $('#sketch').hidden=is3d
 if(is3d)scene.update(r,u.dims)
 else{
   const c=drawing(r,u.view,2250,1410,u.dims,u.side)
   c.setAttribute('aria-label',views[mode][u.view]+' • '+r.title)
   $('#sketch').replaceChildren(c);transform()
 }
 $('#viewhint').textContent=(is3d?'Вращайте модель мышью или пальцем. Для сдвига используйте Shift или два пальца.':'Предварительный эскиз. Масштаб меняется колёсиком или двумя пальцами.')+(!fence&&!r.p.frames?' Две рамы показаны условно.':'')
}
function renderQuote(){
 const r=total()
 $('#summary').innerHTML=summary(active(),r)
 $('#bill').innerHTML=bill(r)
 $('#cuts').innerHTML=cutList(r)
 $('#params').innerHTML=parameters(r,projects())
 $('#warnings').innerHTML=warnings(r)
 $('#fileNote').textContent=both?'Забор и навес':mode==='fence'?'Забор':'Навес'
 $('#together').checked=both
}
function render(){
 message()
 document.body.dataset.mode=mode
 for(const el of all('[data-mode]'))if(el.tagName==='BUTTON')el.setAttribute('aria-pressed',el.dataset.mode===mode)
 renderSettings();renderView();renderQuote();saveLocal()
}
function switchMode(next,anchor){
 mode=next;resetSketch()
 const url=new URL(location.href)
 url.searchParams.set('mode',mode)
 if(anchor)url.hash=anchor.id
 history.replaceState(null,'',url)
 render()
 if(anchor){
   anchor.focus({preventScroll:true})
   anchor.scrollIntoView({block:'start'})
 }
}
function refreshFields(source){
 // При вводе сохраняем фокус и незавершённое десятичное значение.
 const draft=document.createElement('template')
 draft.innerHTML=settings(active(),selection().tab)
 for(const field of all('#inputs input[data-key]')){
    if(field===source)continue
    const next=draft.content.querySelector(`input[data-key="${field.dataset.key}"]`)
    if(next&&field.type==='number'){
      field.value=next.value;field.placeholder=next.placeholder
    }
 }
 const sums=draft.content.querySelectorAll('.y-sum')
 all('#inputs .y-sum').forEach((el,i)=>{if(sums[i])el.innerHTML=sums[i].innerHTML})
}
function update(fn,field=null,commit=true){
 const original=field&&editing?.field===field?editing.result:active()
 const p=structuredClone(original.p)
 let next
 try{fn(p);next=calculate(mode,p,demo)}
 catch(e){
   if(field&&state[mode]!==original){state[mode]=original;refreshFields(field);renderView();renderQuote()}
   if(!commit){field?.setAttribute('aria-invalid','true');return false}
   if(field){field.removeAttribute('aria-invalid');refreshFields(null);if(field.type==='text')field.value=active().p.section}
   else renderSettings()
   message(e instanceof RangeError?e.message:'Проверьте параметры проекта.');return false
 }
 state[mode]=next
 if(commit)selection().id=makeId()
 if(field){
   field.removeAttribute('aria-invalid');message()
   refreshFields(commit?null:field);renderView();renderQuote()
   if(commit)saveLocal()
 }else render()
 return true
}
function handleInput(input,commit=true){
 const k=input.dataset.key
 if(!k)return
 const v=input.type==='checkbox'?input.checked:input.type==='number'?(input.value===''?null:input.valueAsNumber):input.value
 const live=['number','text'].includes(input.type)
 update(p=>{
   if(input.validity.badInput)throw new RangeError('Введите число.')
   if(k==='all'){
     if(v)p.sides.forEach(s=>s.material=v)
   }else if(k==='top'){
     if(v===null||v<p.height)throw new RangeError('Верхняя точка не может быть ниже карниза.')
     p.rise=+(v-p.height).toFixed(6)
   }else if(k==='overlap'){
     if(v===null||v<0)throw new RangeError('Укажите нахлёст в миллиметрах.')
     p.sheetWork=+(p.sheetFull-v/1000).toFixed(6)
   }else if(k==='attached')p.attached=v==='true'
   else{
     const path=k.split('.'),field=path.pop()
     const owner=path.reduce((obj,name)=>obj[name],p)
     owner[field]=field==='side'?Number(v):v
     if(k==='base'){p.depth=null;p.hole=null;if(mode==='fence'){p.pile='';p.pileCount=null}}
   }
 },live?input:null,commit)
}
function show(title,contents){
 $('#dialogBody').innerHTML=`<h2 id="dialogTitle">${title}</h2>${contents}`
 if(!dialog.open)dialog.showModal()
}
const submit=(action,title)=>`<button class="btn orange" data-action="${action}">${title} ${ico('arrow')}</button>`
function showImage(){
 const k=selection().view
 show('Сохранить изображение',`<label class="y-label">Содержание<select id="kind">${Object.entries({...views[mode],'3d':'Текущий ракурс 3D',drawing:'Чертёж с размерами',estimate:'Смета',card:'Карточка проекта'}).map(([v,t])=>`<option value="${v}" ${v===k?'selected':''}>${t}</option>`).join('')}</select></label>
 <label class="y-label">Формат<select id="format"><option value="png">PNG</option><option value="jpg">JPG</option></select></label>
 ${submit('get-image','Скачать')}`)
}
function context(){
 return {r:total(),projects:projects(),number:both?ui.fence.id+'-'+ui.canopy.id:selection().id,date:new Date().toLocaleDateString('ru-RU'),sideIndex:selection().side,dimensions:selection().dims,capture:scene.capture.bind(scene),drawing}
}
async function download(what){
 if(calculating)return
 const ctx=context(),kind=$('#kind')?.value,format=$('#format')?.value,scope=$('#scope')?.value
 dialog.close()
 if(what==='save'){
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify(pack(state,mode,both),null,2)],{type:'application/json'}))
   a.download='СибМеталлСтрой-'+ctx.number+'.json'
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);return
 }
 try{
   calculating=true;flash('Готовим проект…')
   const out=await import('./export.js')
   await document.fonts.ready
   if(what==='get-image')await out.image(ctx,kind,format)
   else if(what==='preview')await out.printPreview(ctx,scope)
   else await out[what](ctx)
   $('#toast').hidden=true
 }catch(e){console.error(e);flash('Не удалось подготовить файл. '+e.message)}
 finally{calculating=false}
}
function order(){
 const ctx=context()
 show('Тестовая заявка',`<p>${esc(ctx.r.title)} · № ${ctx.number}</p><p>Используйте вымышленные контакты. Проверка проходит только в браузере.</p>
 <form id="orderForm" method="dialog" novalidate autocomplete="off">
 <label class="y-label">Имя<input name="name" autocomplete="off" maxlength="80" required></label>
 <label class="y-label">Телефон<input type="tel" name="phone" autocomplete="off" placeholder="+7" maxlength="35" required></label>
 <label class="y-label">Населённый пункт<input name="town" autocomplete="off" maxlength="120" required></label>
 <label class="y-label">Комментарий<textarea name="comment" rows="2" maxlength="1800"></textarea></label>
 <label class="y-check"><input type="checkbox" name="consent" required>Подтверждаю, что указаны тестовые данные</label>
 <small>Контакты и комментарий не сохраняются и не отправляются.</small>
 <p role="alert" id="orderError"></p><button class="btn orange">Проверить заявку ${ico('arrow')}</button></form>`)
 dialog.addEventListener('close',()=>$('#orderForm')?.reset(),{once:true})
 $('#orderForm').onsubmit=e=>{
   e.preventDefault()
   const form=e.target,contacts=Object.fromEntries(new FormData(form))
   contacts.consent=form.elements.consent.checked
   const errors=checkContacts(contacts)
   if(errors.consent)errors.consent='Подтвердите, что указаны тестовые данные.'
   const status=$('#orderError')
   status.textContent=Object.values(errors)[0]||''
   if(status.textContent){form.elements[Object.keys(errors)[0]].focus();return}
   form.reset()
   show('Тестовая заявка проверена', `<p>Данные формы удалены. Компания не получила заявку.</p>${submit('close','Закрыть')}`)
 }
}
function full(){
 const on=viewer.classList.toggle('y-full')
 document.body.classList.toggle('y-lock',on)
 const b=viewer.querySelector('[data-action="full"]')
 b.setAttribute('aria-label',b.title=on?'Свернуть':'На весь экран')
 b.innerHTML=ico(on?'close':'enlarge')
 if(on){document.body.append(viewer);viewer.querySelector('button').focus()}
 else{$('.y-grid').prepend(viewer);b.focus({preventScroll:true})}
}
function askReset(){
 const fence=mode==='fence'
 const project=fence?'забора':'навеса',other=fence?'навеса':'забора'
 show('Сбросить данные?',`<p>Параметры ${project} вернутся к исходным значениям. ${both?'Общая смета разделится.':'Проект '+other+' сохранится.'}</p>
 ${both?`<label class="y-check"><input type="checkbox" id="resetBoth">Также сбросить данные ${other}</label>`:''}
 <div class="y-reset-actions"><button type="button" class="btn outline" data-action="close" autofocus>Отмена</button>
 <button type="button" class="btn orange" data-action="clear">Сбросить</button></div>`)
}
function clearProject(){
 const resetBoth=$('#resetBoth')?.checked===true
 dialog.close()
 editing=null
 both=false
 for(const m of resetBoth?modes:[mode]){
   state[m]=calculate(m,defaults(m),demo)
   ui[m]=resetUI()
   if(m!==mode)storage.save(m,{p:state[m].p,id:ui[m].id})
 }
 $('#inputs').scrollTop=0
 $('#cut').open=$('#spec').open=false
 resetSketch()
 render()
 scene.reset(resetBoth)
 flash(resetBoth?'Оба расчёта сброшены':mode==='fence'?'Данные забора сброшены':'Данные навеса сброшены')
}
function action(a,b){
 switch(a){
   case 'close':dialog.close();break
   case 'full':full();break
   case 'reset':selection().view==='3d'?scene.reset():resetSketch();break
   case 'plus':changeZoom(1.2);break
   case 'minus':changeZoom(1/1.2);break
   case 'new':askReset();break
   case 'clear':clearProject();break
   case 'load':$('#import').click();break
   case 'gate':case 'wicket':if(update(p=>addOpening(p,a==='gate'?'swing':'wicket')))$('#inputs').scrollTop=$('#inputs').scrollHeight;break
   case 'delete':update(p=>p.openings.splice(Number(b.dataset.index),1));break
   case 'addSide':if(update(p=>p.sides.push({...p.sides.at(-1)})))$('#inputs').scrollTop=$('.y-sides').offsetHeight-170;break
   case 'removeSide':update(p=>{
     if(p.openings.some(o=>o.side===p.sides.length-1))throw new RangeError('Сначала переместите или удалите проём последней стороны.')
     p.sides.pop()
   });break
   case 'order':order();break
   case 'image':showImage();break
   case 'print':show('Распечатать проект',`<label class="y-label">Содержание<select id="scope"><option value="all">Полный проект</option><option value="estimate">Только смета</option><option value="drawing">Только чертежи</option></select></label>${submit('preview','Предпросмотр А4')}`);break
   default:download(a)
 }
}
function bind(){
 document.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(b?.id==='menu'){menu(!$('#top').classList.contains('expanded'));return}
   if($('#top').classList.contains('expanded'))menu(false)
   const design=e.target.closest('a[data-design]')
   if(design && e.button===0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey){
     e.preventDefault()
     switchMode(design.dataset.design,$('#constructor'))
     return
   }
   if(!b)return
   const d=b.dataset,u=selection()
   if(d.mode)switchMode(d.mode)
   else if(d.tab){u.tab=Number(d.tab);message();renderSettings();$('#inputs').scrollTop=0}
   else if(d.view){u.view=d.view;resetSketch();renderView()}
   else if(d.color)update(p=>p[d.field]=d.color)
   else if(d.purpose)update(p=>{
     p.purpose=d.purpose
     if(!['custom','empty'].includes(p.purpose))Object.assign(p,presets[p.purpose])
   })
   else if(d.shape)update(p=>{
     p.shape=d.shape
     if(p.shape!=='flat'&&!p.rise)p.rise=Math.min(.65,p.width/2)
   })
   else if(d.action)action(d.action,b)
 })
 $('#inputs').addEventListener('toggle',e=>{if(e.target.id==='more'&&e.target.isConnected)selection().open=e.target.open},true)
 $('#inputs').addEventListener('focusin',e=>{editing={field:e.target,result:active()}})
 $('#inputs').addEventListener('focusout',()=>{editing=null})
 $('#inputs').oninput=e=>{if(e.target.type==='number')handleInput(e.target,false)}
 $('#inputs').onchange=e=>handleInput(e.target)
 $('#inputs').onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')e.target.blur()}
 $('#sideIndex').onchange=e=>{selection().side=+e.target.value;renderView()}
 $('#dims').onchange=e=>{selection().dims=e.target.checked;renderView()}
 $('#together').onchange=e=>{both=e.target.checked;renderQuote();saveLocal()}
 $('#import').onchange=async e=>{
   const file=e.target.files[0];e.target.value=''
   if(!file)return
   try{
     if(file.size>256*1024)throw new RangeError('Проект слишком большой.')
     const read=readProject(JSON.parse(await file.text()),demo)
     both=read.both
     for(const [m,r] of Object.entries(read.results)){
       state[m]=r;ui[m]=resetUI()
       storage.save(m,{p:r.p,id:ui[m].id})
     }
     switchMode(read.active);scene.reset();flash('Проект открыт')
   }catch(e){flash(e instanceof RangeError?e.message:'Не удалось открыть файл проекта. Проверьте JSON.')}
 }
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!dialog.open){
     if(viewer.classList.contains('y-full'))full()
     menu(false)
   }
 })
 const box=$('#sketch'),points=new Map()
 box.addEventListener('wheel',e=>{e.preventDefault();changeZoom(e.deltaY<0?1.1:1/1.1)},{passive:false})
 const gap=()=>{const [a,b]=points.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0}
 box.onpointerdown=e=>{box.setPointerCapture(e.pointerId);points.set(e.pointerId,e)}
 box.onpointermove=e=>{
   const prev=points.get(e.pointerId)
   if(!prev)return
   const before=gap()
   points.set(e.pointerId,e)
   if(before)changeZoom(gap()/before)
   panX+=(e.x-prev.x)/points.size;panY+=(e.y-prev.y)/points.size;transform()
 }
 box.onlostpointercapture=box.onpointercancel=box.onpointerup=e=>points.delete(e.pointerId)
}
function start(){
 for(const i of all('[data-icon]'))i.outerHTML=ico(i.dataset.icon,i.closest('.y-modes')?26:i.closest('#menu')?24:i.closest('.hero-actions')?20:18)

 if(params.has('test')){
   const url=new URL(location.href)
   url.searchParams.delete('test')
   history.replaceState(null,'',url)
 }
 for(const m of modes){
   const old=storage.read(m)
   ui[m]=resetUI()
   try{
     state[m]=calculate(m,old?.p||defaults(m),demo)
     if(/^[A-Z0-9]{6}$/.test(old?.id))ui[m].id=old.id
   }catch{state[m]=calculate(m,defaults(m),demo)}
 }
 $('#editor').hidden=false
 scene=createScene($('#scene'))
 bind();render()
 boot.hidden=true
 document.fonts.ready.then(()=>{if(selection().view!=='3d')renderView()})
}
try{start()}catch(e){console.error(e);boot.hidden=false;boot.textContent='Не удалось запустить конструктор. Обновите страницу.'}
