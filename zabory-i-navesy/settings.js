import {materials,purposes,presets,pileChoices,ralCodes,meshTypes} from './engine.js'
import {icon} from '../icons.js'

const paths={
  fence:'M4 21V5l2-2 2 2v16H4Zm12 0V5l2-2 2 2v16h-4ZM2 9h2m4 0h8m4 0h2M2 16h2m4 0h8m4 0h2',
  canopy:'m2 10 10-6 10 6v2H2zM5 12v9m14-9v9M3 21h4m10 0h4m-5-9-4-4-4 4',
  photo:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  table:'M3 4h18v16H3zM3 9h18M3 14h18M10 9v11',
  printer:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1',
  folder:'M2 19V5h7l3 3h8v3M2 19l3-8h17l-3 8z',
  minus:'M4 12h16', cube:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10'
}
export const ico=(k,n=18)=>paths[k]?`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`:icon(k,n)
export const esc=s=>String(s??'').replace(/[<>"'&]/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
export const fmt=(n,d=3)=>n==null?'Уточнить':n.toLocaleString('ru-RU',{maximumFractionDigits:d})
export const letter=i=>String.fromCharCode(65+i)
export const labels={fence:['Участок','Материал','Каркас','Проёмы'],canopy:['Назначение','Конструкция','Размеры','Кровля и цвет','Основание и монтаж']}
export const views={fence:{'3d':'3D',plan:'План сверху',section:'Секция',front:'Фасад'},canopy:{'3d':'3D',front:'Спереди',side:'Сбоку',plan:'Сверху'}}
export const val=(a,k)=>k.split('.').reduce((o,i)=>o?.[i],a)
const opt=(options,selected)=>Object.entries(options).map(([v,l])=>`<option value="${esc(v)}" ${String(selected)===v?'selected':''}>${esc(l)}</option>`).join('')
const pair=(...html)=>`<div class="y-pair">${html.join('')}</div>`
const hint=t=>`<p class="y-hint">${t}</p>`
const more=s=>`<details id="more"><summary>Дополнительные настройки${ico('plus')}</summary><div class="y-sequence">${s}</div></details>`
const paintOptions={unknown:'Согласовать',primer:'Грунт-эмаль',powder:'Порошковая окраска',none:'Без покраски'}
const openingTypes={swing:'Распашные ворота',slide:'Откатные ворота',wicket:'Калитка'}
const group=(label,content)=>`<div class="y-block"><h3>${label}</h3>${content}</div>`
export function settings(r,tab){
  const {p,mode,geo}=r, fence=mode==='fence'
  const num=(key,label,placeholder='',value=val(p,key),type='number')=>`<label class="y-label">${label}<input type="${type}" data-key="${key}" ${type==='number'?'inputmode="decimal" step="any"':'maxlength="18"'} value="${esc(value)}" placeholder="${esc(placeholder)}"></label>`
  const select=(key,label,choices,value=val(p,key))=>`<label class="y-label">${label}<select data-key="${key}">${opt(choices,value)}</select></label>`
  const check=(key,label)=>`<label class="y-check"><input type="checkbox" data-key="${key}" ${val(p,key)?'checked':''}>${label}</label>`
  const colors=(key,label)=>`<div class="y-color"><div>${label}<strong>${ralCodes[p[key]]?'RAL '+ralCodes[p[key]]:esc(p[key])}</strong></div><div>${Object.entries(ralCodes).map(([hex,code])=>`<button data-color="${hex}" data-field="${key}" aria-label="${label} RAL ${code}" title="RAL ${code}" aria-pressed="${p[key]===hex}"><svg width="100%" height="100%" aria-hidden="true"><rect width="100%" height="100%" rx="5" fill="${hex}"/></svg></button>`).join('')}<label title="Свой оттенок">${ico('pen',16)}<input type="color" aria-label="${label} — свой оттенок" data-key="${key}" value="${esc(p[key])}"></label></div></div>`
  const sheet=()=>pair(num('sheetWork','Рабочая ширина, м'),num('sheetFull','Полная ширина, м'))+pair(num('overlap','Нахлёст, мм','',+(1000*(p.sheetFull-p.sheetWork)).toFixed(3)),num('spare','Запас, %'))
  const stock=()=>pair(num('stock','Заготовка, м'),num('kerf','Пропил, мм'))
  const base=()=>select('base','Основание',{unknown:r.test?'Уточнить · с резервом':'Согласовать',...(!fence?{slab:'Бетонная плита'}:{}),concrete:'Бетонирование столбов',...(fence?{rubble:'Забутовка'}:{}),pile:'Винтовые сваи',existing:'Готовое основание'})+
      (['concrete','rubble'].includes(p.base)?pair(num('depth','Глубина, м','Уточнить'),num('hole','Ø лунки, м','Уточнить')):'')+
      (p.base==='slab'?num('slab','Толщина плиты, м','Уточнить'):'')+
      (p.base==='pile'?(fence?select('pile','Свая по проекту',{'':'Согласовать',...Object.fromEntries(pileChoices.map(x=>[x.key,x.label]))})+num('pileCount','Количество свай, шт.','По проекту')+hint('Опор в проекте — '+geo.postCount+'. Другое количество свай требует проверки схемы основания.'):hint('Свайное поле подбирает специалист после проверки нагрузок.')):'')
  const services=()=>pair(check('install','Монтаж'),check('delivery','Доставка'))
  const fix=()=>{
    if(fence&&p.sides.some(s=>meshTypes.includes(s.material)))
      return num('fixings','Саморезы без сетки, шт./м²',p.sides.every(s=>meshTypes.includes(s.material))?'Не применяются':'По типу заполнения')
    return num('fixings','Крепёж на м², шт.',r.test?(fence?'По типу заполнения':'Включён в комплект'):'По данным производителя')
  }
  if(fence){
    if(tab===0)return `<div class="y-inline"><div class="y-count"><button data-action="removeSide" aria-label="Убрать последнюю сторону" ${p.sides.length<=(p.closed?3:1)?'disabled':''}>${ico('minus',16)}</button><strong>Сторон · ${p.sides.length}</strong><button data-action="addSide" aria-label="Добавить сторону" ${p.sides.length===16?'disabled':''}>${ico('plus',16)}</button></div>${check('closed','Замкнуть')}</div>
    <div class="y-sides"><div><span></span><span>Длина, м</span><span>Заполнение</span></div>${p.sides.map((s,i)=>`<div><b>${letter(i)}</b><input type="number" step="any" inputmode="decimal" aria-label="Длина стороны ${letter(i)}, м" data-key="sides.${i}.length" value="${s.length}"><select aria-label="Материал стороны ${letter(i)}" data-key="sides.${i}.material">${opt(materials,s.material)}</select></div>`).join('')}</div>
    ${pair(num('height','Высота, м'),num('step','Макс. шаг опор, м'))}${colors('color','Цвет ограждения')}<div class="y-inline y-sum"><span>${p.closed?'Периметр':'Длина контура'}</span><b>${fmt(geo.perimeter)} м</b></div>`
    if(tab===1){
      const types=new Set(p.sides.map(s=>s.material))
      const has=(...keys)=>keys.some(k=>types.has(k))
      return select('all','Одинаковый материал всех сторон',...(types.size>1?[{'':'Разные по сторонам',...materials},'']:[materials,p.sides[0].material]))+
        (types.has('mixed')?hint('Чередуются пролёты профнастила и штакетника.'):'')+
        (has('profile','mixed')?group('Профнастил',select('cladding','Обшивка',{continuous:'Сплошная поверх опор',span:'Секциями между опорами'})+sheet()+num('thickness','Толщина металла, мм','Уточнить')):num('spare','Запас, %'))+
        (has('picket','wood','mixed')?group('Планки',pair(num('slat','Ширина, м'),num('spacing','Зазор, м'))+check('double','С двух сторон в шахматном порядке')):'')+
        (has('mesh','chain','welded')?group('Сетка и панели',(types.has('chain')?num('roll','Длина рулона, м'):'')+(has('mesh','welded')?num('panel','Ширина панели, м'):'')+num('meshHeight','Высота материала, м')+select('mount','Крепление',{clamps:'Хомуты',ties:'Вязальная проволока'})):'')+
        (has('louver')?num('louver','Шаг ламелей, м'):'')+colors('color','Цвет ограждения')+fix()
    }
    if(tab===2)return select('post','Опоры',{steel:'Профильная труба',round:'Круглая труба',wood:'Деревянные столбы'})+pair(num('section',p.post==='round'?'Диаметр, мм':'Сечение, мм','Уточнить',p.section,'text'),p.post==='wood'?'':num('wall','Стенка, мм','Уточнить'))+base()+services()+more(pair(num('postHeight','Столб над землёй, м',fmt(p.height+p.gap)),num('gap','Просвет, м'))+(!['concrete','rubble','pile','existing'].includes(p.base)?num('depth','Заглубление, м','Уточнить'):'')+num('rails','Горизонтальные лаги, шт.')+stock()+select('paint','Покраска и обработка',paintOptions))
    return `<div class="y-add"><button data-action="gate">${ico('plus',16)}Ворота</button><button data-action="wicket">${ico('plus',16)}Калитка</button></div>`+
    (!p.openings.length?hint('Добавьте ворота или калитку. Отступ измеряется от начала выбранной стороны.'):'')+
    p.openings.map((o,i)=>{
      const k='openings.'+i+'.'
      return `<div class="y-block"><div class="y-inline"><h3>Проём ${i+1}</h3><button data-action="delete" data-index="${i}" aria-label="Удалить проём ${i+1}">${ico('bin')}</button></div>${select(k+'type','Тип проёма',openingTypes)}${select(k+'side','Сторона',p.sides.map((s,n)=>letter(n)+' · '+fmt(s.length)+' м'))}${pair(num(k+'offset','Отступ, м'),num(k+'width','Ширина, м'))}${o.type==='wicket'?'':check(k+'auto','Автоматика')}</div>`
    }).join('')
  }
  if(tab===0)return `<h3>Для чего нужен навес?</h3><div class="y-presets">${Object.entries(purposes).map(([k,v])=>{
    const d=presets[k]
    return `<button data-purpose="${k}" aria-pressed="${p.purpose===k}"><span>${esc(v)}</span><small>${d&&k!=='empty'&&k!=='custom'?fmt(d.length)+' × '+fmt(d.width)+' м':''}</small></button>`
  }).join('')}</div>${hint('Размеры примера можно изменить во вкладке «Размеры». Объекты для масштаба в смету не входят.')}`
  if(tab===1)return `<h3>Форма кровли</h3><div class="y-shapes">${Object.entries({mono:['M4 10L56 22','Односкатная'],gable:['M4 22L30 8L56 22','Двускатная'],arch:['M4 22Q30 -4 56 22','Арочная'],flat:['M4 14H56','Плоская']}).map(([k,[line,text]])=>`<button data-shape="${k}" aria-pressed="${p.shape===k}"><svg viewBox="0 0 60 34" width="56" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.1"><path d="M8 31V${k==='flat'?14:k==='mono'?11:20}M52 31V${k==='flat'?14:20}"/><path d="${line}" stroke-width="3"/></svg>${text}</button>`).join('')}</div>`+
      select('attached','Размещение',{false:'Отдельно стоящий',true:'У стены здания'})+num('frames','Количество рам по проекту','Уточнить')+hint('Тип ферм и сечения согласует производитель. Без исходных данных на эскизе условно показаны две рамы.')+more(stock())
  if(tab===2)return pair(num('length','Длина, м'),num('width','Ширина, м'))+pair(num('height','До карниза, м'),num('overhang','Свес, м'))+(p.shape==='flat'?'':pair(num('rise','Подъём, м'),num('top','Верхняя точка, м','',+geo.top.toFixed(4))))+
      `<div class="y-inline y-sum"><span>В плане</span><b>${fmt(geo.area)} м²</b></div><div class="y-inline y-sum"><span>Кровля</span><b>${fmt(geo.roofArea)} м²</b></div>`+hint('Длина и ширина измеряются по осям стоек. Свес добавляется с каждой стороны.')
  if(tab===3)return select('roof','Покрытие',{poly:'Поликарбонат',profile:'Профнастил',tile:'Металлочерепица',none:'Каркас без кровли'})+(p.roof==='none'?'':colors('color','Цвет кровли'))+colors('frameColor','Цвет каркаса')+select('paint','Окрашивание',paintOptions)+(p.roof==='none'?'':more(sheet()+fix()))
  return base()+services()+(p.roof==='none'?'':check('drain','Водоотведение'))+hint('Эскиз не задаёт несущую способность и схему фундамента.')
}
