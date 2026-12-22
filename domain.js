import {cabins} from './cabins.js'
export const objects = {house:'Дом',bath:'Баня',terrace:'Терраса',module:'Модульное строение'}
export const sides = {bottom:'Снизу',right:'Справа',top:'Сверху',left:'Слева'}
export const packages = {
  shell: ['Контур','Уточнить стоимость каркаса, наружной отделки, окон и входной двери.'],
  finish: ['С отделкой','Включить в запрос внутреннюю отделку и разводку электрики.'],
  custom: ['Свой вариант','Опишите в комментарии пожелания к отделке и оснащению.']
}
export const models = {
  ...cabins,
  // Старые ключи нужны только для чтения ранее сохранённых расчётов.
  dacha:{title:'Дача',length:6,width:6,beds:1},
  compact:{title:'Компакт',length:6,width:4.5,beds:1},
  comfort:{title:'Комфорт',length:7,width:6,beds:1},
  family:{title:'Семейный',length:10,width:6,beds:2},
  large:{title:'Простор',length:12,width:6,beds:3},
  studio:{title:'Гостевой дом',length:6,width:3,description:'Студия с местом для отдыха у панорамного окна, небольшой кухней и отдельным санузлом.',rooms:['Студия','Кухня','С/у']},
  office:{title:'Садовый офис',length:4,width:3,description:'Отдельный кабинет на участке. Рабочее место у окна и свободная зона у входа для хранения вещей.',rooms:['Кабинет']}
}
export const fmt = n => new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4}).format(n)
export const round = n => Math.round(n*1e4)/1e4
export const vertical = side => ['left','right'].includes(side)
export const initialPlan = object => ({object,length:'8',width:'6',extension:null})
export const maxBytes = 8*1024*1024
export function checkFile(file) {
  if(!file) return ''
  if(!file.size) return 'Файл пуст. Выберите другой.'
  if(file.size>maxBytes) return 'Файл больше 8 МБ. Уменьшите его размер.'
  if(!/\.(png|jpe?g|pdf|webp)$/i.test(file.name)) return 'Выберите файл JPG, PNG, WebP или PDF.'
  return ''
}
export function checkContacts(c) {
  const errors = {}
  const name=String(c?.name??'').trim(), phone=String(c?.phone??'').trim()
  const town=String(c?.town??'').trim()
  if(!/^[\p{L}\p{M}][\p{L}\p{M} .’'\-]{1,79}$/u.test(name)) errors.name='Укажите имя, от 2 до 80 символов.'
  if(!/^(?:\+?7|8)\d{10}$/.test(phone.replace(/[()\s-]/g,''))||phone.length>35) errors.phone='Введите 11 цифр, начиная с +7 или 8.'
  if(!/\p{L}/u.test(town)||town.length<2||town.length>120) errors.town='Укажите город, село или посёлок.'
  if(String(c?.comment??'').length>1800) errors.comment='Сократите комментарий до 1800 символов.'
  if(c?.consent!==true) errors.consent='Для отправки подтвердите согласие.'
  return errors
}
const measure = value => {
  const str=String(value??'').trim().replace(',','.')
  return /^\d{1,3}(?:\.\d{1,2})?$/.test(str)&&Number(str)>=0.1 ? Number(str) : null
}
// Точка подключения утверждённого алгоритма. Вход — проверенный план в метрах.
// Выход — массив {x,y} от левого верхнего угла основного контура, ось Y вниз.
const approvedPileLayout = null
export function evaluate(plan) {
  const errors={}
  const object=plan?.object, length=measure(plan?.length), width=measure(plan?.width)
  if(typeof object!=='string'||!Object.hasOwn(objects,object)) errors.object='Выберите объект.'
  const hint='Укажите от 0,1 до 999,99 м, до двух знаков после запятой.'
  if(!length) errors.length=hint
  if(!width) errors.width=hint
  let extension=null
  const e=plan?.extension
  if(e!=null){
    const span=measure(e.span),depth=measure(e.depth), side=e.side
    const wall=vertical(side)?width:length
    if(!span) errors.span=hint
    else if(wall&&span>wall) errors.span=`Длина вдоль стены не может превышать ${fmt(wall)} м.`
    if(!depth) errors.depth=hint
    if(typeof side!=='string'||!Object.hasOwn(sides,side)) errors.side='Выберите сторону.'
    if(!Number.isInteger(e.position)||e.position<0||e.position>100) errors.position='Положение должно быть от 0 до 100%.'
    if(!Object.keys(errors).length){
      extension={side,span,depth,position:e.position,offset:round((wall-span)*e.position/100),area:round(span*depth)}
    }
  }
  if(Object.keys(errors).length) return {errors}
  const value={object,objectName:objects[object],length,width,extension,baseArea:round(length*width),area:round(length*width+(extension?.area||0))}
  if(approvedPileLayout) {
    const points=approvedPileLayout(value)
    if(Array.isArray(points)&&points.length&&points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))) value.piles=points
  }
  return {value,errors}
}
export function describe(v) {
  const e=v.extension
  return `${v.objectName} · ${fmt(v.length)} × ${fmt(v.width)} м`+
    (e?` · Пристройка ${sides[e.side].toLowerCase()} ${fmt(e.span)} × ${fmt(e.depth)} м, отступ ${fmt(e.offset)} м`:'')+
    ` · Всего ${fmt(v.area)} м²`+(v.marks?.length?' · Отмечено вручную '+v.marks.length+' шт.':'')+
    (v.demoGrid?' · Макет для оценки бюджета · '+v.demoGrid.points.length+' шт. · '+
      (v.demoGrid.customAxes?'межосевые расстояния заданы вручную':'условный шаг до '+fmt(v.demoGrid.pitch)+' м'):'')
}
// Отдельный сценарий для сравнения цен. Никогда не заполняет поле инженерного расчёта piles.
export const demoPitches=[1.5,2,2.5,3]
export const demoNotice='Демо для оценки бюджета. Схема для монтажа требует расчёта инженера по грунту и нагрузкам.'
// Положения осей в метрах от начала стороны. Границы и число осей задаёт контур с исходным шагом.
export function withDemoGrid(plan,pitch=2,mark='',axes=null){
  if(!demoPitches.includes(pitch))throw new RangeError('Выберите шаг макета из списка.')
  const {value:v}=evaluate(plan)
  if(!v)throw new RangeError('Проверьте контур постройки.')
  const segments=n=>Math.ceil(n/pitch)
  const nx=segments(v.length),ny=segments(v.width),e=v.extension
  const along=e?segments(e.span):0,out=e?segments(e.depth):0
  const baseCount=(nx+1)*(ny+1),extraCount=(along+1)*out
  // Ограничение количества точек в интерактивном эскизе, до генерации SVG.
  if(baseCount+extraCount>900)throw new RangeError('Более 900 точек. Увеличьте шаг макета или выберите ручной ввод.')
  let customAxes=false
  const invalid=()=>{throw new RangeError('Проверьте межосевые расстояния и размеры контура.')}
  function line(length,n,values){
    const regular=Array.from({length:n+1},(_,i)=>round(i*length/n))
    if(axes==null)return regular
    if(!Array.isArray(values)||values.length!==n+1||values[0]!==0||values[n]!==length)invalid()
    for(let i=1;i<=n;i++){
      const current=values[i]
      if(!Number.isFinite(current)||current!==round(current)||round(current-values[i-1])<.001)invalid()
      if(current!==regular[i])customAxes=true
    }
    return [...values]
  }
  if(axes!=null&&!e&&axes.extension!=null)invalid()
  const x=line(v.length,nx,axes?.x),y=line(v.width,ny,axes?.y)
  const extension=e?{along:line(e.span,along,axes?.extension?.along),out:line(e.depth,out,axes?.extension?.out)}:null
  const points=[]
  const add=(x,y)=>points.push({x:round(x),y:round(y)})
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)add(x[i],y[j])
  // Нулевой ряд пристройки совпадает со стеной дома. Учитываем только внешние ряды.
  if(e)for(let j=1;j<=out;j++)for(let i=0;i<=along;i++){
    const a=e.offset+extension.along[i],d=extension.out[j]
    if(vertical(e.side))add(e.side==='left'?-d:v.length+d,a)
    else add(a,e.side==='top'?-d:v.width+d)
  }
  const label=/^(СВС|СВЛ|СВЛШ)-\d{2,3}×\d{4} · \d(,\d)? мм$/.test(mark)?mark:''
  return {...v,demoGrid:{pitch,mark:label,baseCount,extraCount,points,axes:{x,y,extension},customAxes,method:'budget-grid-v1',engineering:false}}
}
export const axisGaps=values=>values.slice(1).map((x,i)=>round(x-values[i]))
export function axisSummary(axes){
  const gaps=values=>axisGaps(values).map(fmt).join(' / ')+' м'
  const result=['X · '+gaps(axes.x),'Y · '+gaps(axes.y)]
  if(axes.extension)result.push('Пристройка вдоль стены · '+gaps(axes.extension.along),'Пристройка от стены · '+gaps(axes.extension.out))
  return result
}
// Координаты относятся к левому верхнему углу основного прямоугольника.
// Проверяется только попадание в контур. Это пользовательские отметки с готового плана.
export function insideOutline(v,x,y){
  if(x>=0&&y>=0&&x<=v.length&&y<=v.width)return true
  const e=v.extension
  if(!e)return false
  const a=vertical(e.side)?y:x
  const b={left:-x,right:x-v.length,top:-y,bottom:y-v.width}[e.side]
  return a>=e.offset&&a<=round(e.offset+e.span)&&b>=0&&round(b)<=e.depth
}
export function withMarks(v,marks,count){
  if(!Array.isArray(marks)||!marks.length||marks.length>9999||marks.length!==count)throw new RangeError('Количество отметок не совпадает с количеством свай.')
  const seen=new Set()
  const points=marks.map(p=>{
    if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))throw new RangeError('Проверьте координаты отметок.')
    const x=round(p.x),y=round(p.y),key=x+'|'+y
    if(!insideOutline(v,x,y)||seen.has(key))throw new RangeError('Повторная отметка или точка вне контура.')
    seen.add(key)
    return {x,y}
  })
  return {...v,marks:points}
}
export function projection(v){
  const e=v.extension,side=e?.side,d=e?.depth||0,vert=vertical(side)
  const W=v.length+(vert?d:0),H=v.width+(vert?0:d)
  const k=Math.min(314/W,192/H)
  return {x:220-W*k/2+(side==='left'?d*k:0),y:144-H*k/2+(side==='top'?d*k:0),k}
}
export function sketch(v,id='plan') {
  const e=v.extension, side=e?.side, d=e?.depth||0, vert=vertical(side)
  const {x,y,k}=projection(v)
  const w=v.length*k,h=v.width*k
  function ruler(a,b,size,delta,label,rotate=false,key=''){
    const space=delta>0?1:-1
    return `<g data-ruler="${key}" transform="translate(${a} ${b}) rotate(${rotate?90:0})">
    <rect opacity="0" x="${size/2-47}" y="${delta+space*13-16}" width="94" height="32" fill="transparent"/>
    <path d="M0 0v${delta+space*4} M${size} 0v${delta+space*4} M0 ${delta}h${size} M-3 ${delta+3}l6 -6 M${size-3} ${delta+3}l6 -6" fill="none" stroke="#85909a" stroke-width="1"/>
    <text transform="translate(${size/2} ${delta+space*13+1}) rotate(${rotate?180:0})" dominant-baseline="central">${fmt(label)} м</text></g>`
  }
  let ext=''
  if(e){
    const ex=x+(side==='left'?-d*k:side==='right'?w:e.offset*k)
    const ey=y+(side==='top'?-d*k:side==='bottom'?h:e.offset*k)
    const ew=(vert?e.depth:e.span)*k,eh=(vert?e.span:e.depth)*k
    ext=`<rect x="${ex}" y="${ey}" width="${ew}" height="${eh}" fill="url(#${id}Hatch)" stroke="#ef5915" stroke-width="2.7" data-wing="1"/>`+
      (vert?ruler(ex+(side==='right'?ew:0),ey,eh,side==='right'?-14:14,e.span,true):ruler(ex,ey+(side==='bottom'?eh:0),ew,side==='bottom'?14:-14,e.span))
  }
  const grid=v.demoGrid
  const spacing=grid?.customAxes?axisSummary(grid.axes):[]
  const notes=spacing.filter(line=>line.length<=58)
  const footer=grid?.mark?330:316
  const radius=grid?Math.min(5.6,Math.max(1.2,k*grid.pitch*.16)):5
  const points=(v.marks||grid?.points||v.piles)?.map((p,j)=>`<circle data-pin="${j}" cx="${x+p.x*k}" cy="${y+p.y*k}" r="${radius}" fill="${grid&&j>=grid.baseCount?'#cd470b':'#142636'}" stroke="#fff" stroke-width="${Math.min(1.5,radius*.32)}"${grid?' pointer-events="none"':''}/>`).join('')||''
  const guides=grid?'<g fill="none" stroke="#5d778d" stroke-width=".8" stroke-dasharray="3 3" opacity=".58" pointer-events="none">'+
    grid.points.slice(0,grid.baseCount).map(p=>p.x===0&&p.y>0&&p.y<v.width?`<path d="M${x} ${y+k*p.y}h${w}"/>`:p.y===0&&p.x>0&&p.x<v.length?`<path d="M${x+p.x*k} ${y}v${h}"/>`:'').join('')+'</g>':''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 ${footer+notes.length*16}" role="img" aria-label="${describe(v)}">
    <title>${describe(v)}</title>
    ${spacing.length?'<desc>Межосевые расстояния. '+spacing.join('. ')+'</desc>':''}
    <defs>
      <pattern id="${id}Grid" width="17" height="17" patternUnits="userSpaceOnUse"><path d="M0 17V0H17" fill="none" stroke="#d8dee2" stroke-width="0.9"/></pattern>
      <pattern id="${id}Hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#ffeadb"/><path d="M0 0V8" stroke="#ffb88f" stroke-width="2"/></pattern>
    </defs>
    <rect width="440" height="316" rx="8" fill="#fafbfc"/><rect width="440" height="316" rx="8" fill="url(#${id}Grid)"/>
    <g font-family="Inter,Arial,sans-serif" font-size="15" font-weight="600" text-anchor="middle" fill="#222d35">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#dbe4eb" fill-opacity=".72" stroke="#2f414f" stroke-width="2.7"/>
      ${ruler(x,side==='top'?y+h:y,w,side==='top'?14:-14,v.length,false,'length')}
      ${ruler(side==='left'?x+w:x,y,h,side==='left'?-14:14,v.width,true,'width')}
      ${ext}${guides}${points}
      ${w>150&&h>48&&!points?`<text x="${x+w/2}" y="${y+h/2+6}" font-size="18">${fmt(v.baseArea)} м²</text>`:''}
      <text x="220" y="303" font-size="14" fill="#5a6570">${grid?.mark?grid.mark+' · '+grid.points.length+' шт.':grid?'Макет · '+grid.points.length+' шт. · Только для оценки бюджета':(v.marks?.length?'Ваши отметки · '+v.marks.length+' шт.  ·  ':e?`Пристройка ${fmt(e.span)} × ${fmt(e.depth)} м  ·  `:'')+'Всего '+fmt(v.area)+' м²'}</text>
      ${grid?.mark?'<text x="220" y="322" font-size="12" fill="#5a6570">Макет · Только для оценки бюджета</text>':''}
      ${notes.map((line,i)=>`<text x="220" y="${footer+12+i*16}" font-size="11.5" fill="#33495a">${line}</text>`).join('')}
    </g></svg>`
}
