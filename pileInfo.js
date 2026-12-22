import {fmt} from './domain.js'
import {catalog,charges,headDimensions,terms} from './piles.js'
import {icon} from './icons.js'
import {pileArt} from './pileArt.js'

// Применение и нагрузки в описаниях производителя относятся к конкретному диаметру.
// Номенклатура, размеры и все цены берутся из того же каталога, что и в смете.
export const names={
  СВС:'Свая винтовая сварная',
  СВЛ:'Свая винтовая с литым лопастным наконечником',
  СВЛШ:'Свая винтовая с литым наконечником типа «Шуруп»'
}
const usage={
  57:{load:1,examples:'Открытые террасы, пирсы, лестницы, туалеты, теплицы и печи.',fence:'лёгкие заборы'},
  76:{load:1.5,examples:'Веранды, лёгкие бани, пристройки, лёгкие гаражи и сараи.',fence:'основательные заборы'},
  89:{load:2,examples:'Каркасные дома и бани, основательные гаражи и сараи.',fence:'капитальные заборы'},
  108:{load:2.5,examples:'Дома и бани из бруса сечением более 150 мм, тяжёлые металлические каркасы и строения из стеновых блоков.'}
}

function rowsFor(type,diam,len){
  if(!Object.hasOwn(names,type))return []
  return catalog.filter(r=>r.type===type&&(diam==null||r.diam===Number(diam))&&(len==null||r.len===Number(len)))
}

export function infoButton(type,diam=null,len=null){
  const [row]=rowsFor(type,diam,len)
  if(!row)return ''
  const label='О свае '+row.type+(diam!=null?' Ø'+row.diam:'')+(len!=null?' × '+row.len+' мм':'')
  return `<button type="button" class="pile-info-button" data-pile-info="${row.type}"${diam!=null?' data-diam="'+row.diam+'"':''}${len!=null?' data-len="'+row.len+'"':''} aria-label="${label}" title="${label}" aria-haspopup="dialog"><span aria-hidden="true">!</span></button>`
}

function priceTable(rows,selectedLen){
  return `<table>
    <caption>Цена за одну сваю, ₽</caption>
    <thead><tr><th scope="col">Длина, мм</th><th scope="col">Свая</th><th scope="col">Оголовок</th><th scope="col">Монтаж</th><th scope="col">Итого</th></tr></thead>
    <tbody>${rows.map(r=>`<tr${selectedLen===r.len?' aria-current="true"':''}><th scope="row">${fmt(r.len)}</th><td>${fmt(r.unit)}</td><td>${fmt(r.head)}</td><td>${fmt(r.work)}</td><td>${fmt(r.full)}</td></tr>`).join('')}</tbody>
  </table>`
}

export function pileInfoContent(type,diam,selectedLen=null){
  const rows=rowsFor(type,diam)
  if(!rows.length)return ''
  const r=rows[0], use=usage[r.diam]
  const ground=type==='СВЛШ'?'Каменистый грунт.':'Пластичные и тугопластичные грунты. В прайсе перечислены глина, суглинок, супесь и песок.'
  const fence=type==='СВЛШ'&&use.fence?' Для этой марки в прайсе также указаны '+use.fence+' на любых грунтах.':''
  const wet=type==='СВС'?`<p>Для болотистых участков производитель предлагает сварные сваи с дополнительной лопастью. Её цена — ${fmt(charges.blade)} ₽ за штуку.</p>`:''
  return `<div class="pile-detail-art">${pileArt(type)}</div><dl class="pile-specs">
      <div><dt>Стенка ствола</dt><dd>${fmt(r.wall)} мм</dd></div>
      <div><dt>Лопасть</dt><dd>Ø${r.blade} мм</dd></div>
      <div><dt>Пластина оголовка</dt><dd>${headDimensions(r.diam)}</dd></div>
    </dl>
    <div class="pile-purpose">
      <p>${ground}</p>
      <p>${use.examples}${fence}</p>
      ${wet}
      <p>Ориентир по нагрузке — <strong>${fmt(use.load)} т на опору</strong>. При выборе длины производитель предлагает прибавить высоту цоколя к указанной в прайсе глубине промерзания 1,9 м.</p>
      <small>Фактическую несущую способность и глубину установки для вашего участка определяет инженер.</small>
    </div>
    ${priceTable(rows,selectedLen)}
    <details>
      <summary>Оголовок и монтаж ${icon('plus',18)}</summary>
      <p>Оголовок соединяет сваю с обвязкой. Он состоит из пластины ${headDimensions(r.diam)} с четырьмя отверстиями диаметром от 7 мм, двух полуколец и двух косынок. Оголовок приваривают к свае двумя вертикальными швами по 5 см.</p>
      <p>${terms.install}</p>
      <p>${terms.separate} ${terms.rental}</p>
    </details>
    <details>
      <summary>Дополнительные работы ${icon('plus',18)}</summary>
      <p>При высоте свай над грунтом более 700 мм в прайсе предусмотрен ростверк из уголка 40 × 40 мм с толщиной стенки 4 мм. Стоимость — ${fmt(charges.angle)} ₽ за погонный метр. Пластина от 70 × 100 мм толщиной от 4 мм стоит ${fmt(charges.plate)} ₽ за штуку.</p>
      <p>Увеличение толщины стенки сваи — от ${fmt(charges.wallFrom)} ₽ за погонный метр. Наращивание через полукольца — ${fmt(charges.extension)} ₽ за погонный метр.</p>
      <p>Стоимость свай и ростверка других размеров производитель рассчитывает по запросу.</p>
    </details>`
}

// Справка открывается и поверх сравнения марок. Закрытие не меняет выбранную сваю.
export function bindPileInfo(){
  if(document.getElementById('pile-info-dialog'))return
  const dialog=document.createElement('dialog')
  dialog.id='pile-info-dialog'
  dialog.setAttribute('aria-labelledby','pile-info-title')
  document.body.append(dialog)
  let trigger

  function display(diam){
    for(const button of dialog.querySelectorAll('[data-info-diameter]')){
      button.setAttribute('aria-pressed',String(Number(button.dataset.infoDiameter)===diam))
    }
    const body=dialog.querySelector('.pile-info-content')
    const selected=Number(trigger.dataset.diam)===diam?Number(trigger.dataset.len):null
    body.innerHTML=pileInfoContent(trigger.dataset.pileInfo,diam,selected)
    body.scrollTop=0
  }

  document.addEventListener('click',event=>{
    const button=event.target.closest('button[data-pile-info]')
    if(!button||dialog.open)return
    const type=button.dataset.pileInfo
    const diameters=[...new Set(rowsFor(type).map(row=>row.diam))]
    if(!diameters.length)return
    trigger=button
    const diam=Number(button.dataset.diam)
    dialog.innerHTML=`
      <div class="pile-info-head">
        <button type="button" class="icon-btn" data-info-close autofocus aria-label="Закрыть справку">${icon('close',22)}</button>
        <h2 id="pile-info-title"><span>${type}</span> ${names[type]}</h2>
        <div class="pile-info-choices" role="group" aria-label="Диаметр ствола, мм">
          <span>Диаметр ствола, мм</span>
          ${diameters.map(d=>`<button type="button" data-info-diameter="${d}">Ø${d}</button>`).join('')}
        </div>
      </div>
      <div class="pile-info-content" tabindex="0" role="region" aria-label="Характеристики и цены"></div>`
    display(diameters.includes(diam)?diam:diameters[0])
    document.body.classList.add('pile-info-open')
    dialog.showModal()
  })

  dialog.addEventListener('click',event=>{
    const choice=event.target.closest('[data-info-diameter]')
    if(choice&&choice.getAttribute('aria-pressed')!=='true')display(Number(choice.dataset.infoDiameter))
    if(event.target.closest('[data-info-close]'))dialog.close()
    if(event.target===dialog){
      const rect=dialog.getBoundingClientRect()
      if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close()
    }
  })
  dialog.addEventListener('close',()=>{
    if(dialog.open)return
    document.body.classList.remove('pile-info-open')
    dialog.replaceChildren()
    if(trigger?.isConnected)trigger.focus({preventScroll:true})
    trigger=null
  })
}
