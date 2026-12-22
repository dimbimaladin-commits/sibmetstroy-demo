import {axisGaps,fmt,round,vertical,withDemoGrid} from './domain.js'
import {icon} from './icons.js'

// A gap moves one internal axis. Editing the final gap moves its left edge.
export function setAxisGap(values,i,raw){
  const n=values.length-1
  if(n<2||!Number.isInteger(i)||i<0||i>=n)throw new RangeError('Крайние оси закреплены.')
  const j=Math.min(i+1,n-1)
  const max=round(values[j+1]-values[j-1]-.001)
  const text=String(raw).trim().replace(',','.')
  const gap=Number(text)
  if(!/^\d{1,3}(?:\.\d{0,4})?$/.test(text)||gap<.001||gap>max)
    throw new RangeError('Допустимо от 0,001 до '+fmt(max)+' м. Оси не должны пересекаться.')
  const next=values.slice()
  next[j]=round(i===n-1?values[n]-gap:values[i]+gap)
  return next
}

export function mountAxes(container,v,onChange){
  if(!container)return
  container.replaceChildren()
  if(!v?.demoGrid?.axes)return
  const edited=v.demoGrid.customAxes
  const open=document.createElement('button')
  open.type='button'
  open.className='axes-edit'
  open.dataset.editAxes=''
  open.setAttribute('aria-haspopup','dialog')
  open.innerHTML=icon('plan',18)+'<span>Настроить оси свай</span>'+(edited?'<small>Вручную</small>':'')+icon('next',16)
  open.onclick=()=>editor(v,onChange)
  container.append(open)
}

function editor(v,onChange){
  const {pitch}=v.demoGrid
  const dialog=document.createElement('dialog')
  dialog.className='axes-editor'
  dialog.setAttribute('aria-labelledby','axes-title')
  const $=s=>dialog.querySelector(s)
  const $$=s=>[...dialog.querySelectorAll(s)]
  dialog.innerHTML=`
    <div class="axes-header">
      <h2 id="axes-title">Оси свайного поля</h2>
      <button type="button" class="icon-btn" data-axes-cancel aria-label="Закрыть без изменений">${icon('close',21)}</button>
    </div>
    ${v.extension?`<div class="axes-tabs">
      <button type="button" data-part="main" aria-pressed="true">Основной контур</button>
      <button type="button" data-part="wing" aria-pressed="false">Пристройка</button>
    </div>`:''}
    <div class="axes-body">
      <div class="axes-graphic">
        <svg data-axes-plan viewBox="0 0 440 302" aria-label="План свайного поля" role="group"></svg>
        <p data-axes-instruction></p>
      </div>
      <div class="axes-gaps">
        <h3>Межосевые расстояния, м</h3>
        <small>При вводе меняется соседний пролёт. Крайние оси закреплены.</small>
        <div class="axes-fields"></div>
        <p role="alert" data-axes-error></p>
      </div>
    </div>
    <div class="axes-footer">
      <button type="button" data-reset-axes>${icon('reset',16)}Равный шаг</button>
      <button type="button" class="btn orange" data-save-axes>Применить ${icon('check',18)}</button>
    </div>`
  const svg=$('[data-axes-plan]')
  const save=$('[data-save-axes]')
  const error=$('[data-axes-error]')
  let axes=structuredClone(v.demoGrid.axes),wing=false,defs,drag=null,scale
  const values=key=>(wing?axes.extension:axes)[key]
  const setValues=(key,arr)=>{const target=wing?axes.extension:axes;target[key]=arr}
  const spacing=(key,index)=>round(values(key)[index+1]-values(key)[index])

  function build(){
    const side=v.extension?.side
    const vert=vertical(side)
    const horizontal=wing?(vert?'out':'along'):'x'
    const down=wing?(vert?'along':'out'):'y'
    defs=[
      {key:horizontal,name:'X',rev:wing&&side==='left',across:true},
      {key:down,name:'Y',rev:wing&&side==='top',across:false}
    ]
    const available=defs.some(({key})=>values(key).length>2)
    const hint=wing?'На схеме пристройка. Нумерация по глубине идёт от стены. ':''
    $('[data-axes-instruction]').textContent=hint+(available?
      'Перетащите оранжевый маркер или выделите его и нажмите стрелки.':
      'Внутренних осей нет. Уменьшите шаг сетки, чтобы добавить оси.')
    $('.axes-fields').innerHTML=defs.map(({key,name})=>{
      const list=values(key)
      const title=({x:'Длина',y:'Ширина',along:'Вдоль стены',out:'От стены'})[key]
      return `<div><div class="axes-caption">${title} · ${fmt(list.at(-1))} м</div>`+
        axisGaps(list).map((gap,i)=>`<label class="axes-gap">
          <span>${name}${i+1}–${i+2}</span>
          <input type="text" inputmode="decimal" autocomplete="off" data-gap="${key}" data-index="${i}"
            aria-label="${title}, оси ${name}${i+1} и ${name}${i+2}, м" value="${fmt(gap)}" ${list.length===2?'readonly':''}>
        </label>`).join('')+'</div>'
    }).join('')
    $$('.axes-tabs button').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.part==='wing')===wing)))
    error.textContent=''
    save.disabled=false
    draw()
  }

  // Local coordinates run from the wall outwards on a wing, also for the top and left sides.
  function draw(){
    const [xs,ys]=defs.map(d=>values(d.key))
    const k=Math.min(338/xs.at(-1),212/ys.at(-1))
    const w=xs.at(-1)*k,h=ys.at(-1)*k
    const x=(440-w)/2,y=(302-h)/2
    scale=k
    const line=(d,pos)=>(d.across?x:y)+k*(d.rev?values(d.key).at(-1)-pos:pos)
    let axesMarkup='',pins='',labels='',sliders=''
    for(const d of defs){
      const {key,name,across}=d
      const a=values(key)
      const size=across?h:w
      const edge=across?y:x
      for(let j=0;j<a.length;j++){
        const pos=line(d,a[j])
        const transform=across?`translate(${pos} ${edge})`:`translate(${edge} ${pos}) rotate(-90)`
        const inner=j>0&&j<a.length-1
        const prev=j?Math.abs(line(d,a[j-1])-pos):Infinity
        const next=j+1<a.length?Math.abs(line(d,a[j+1])-pos):Infinity
        const compact=Math.min(prev,next)<34
        if(inner){
          axesMarkup+=`<path class="axes-grid" transform="${transform}" d="M0 -9V${size}" />`
          const handle=compact?8:15
          sliders+=`<g transform="translate(${across?pos:edge-21} ${across?edge-21:pos})"
            role="slider" aria-orientation="${across?'horizontal':'vertical'}" aria-label="Ось ${name}${j+1}, м"
            aria-valuemin="${round(a[j-1]+.001)}" aria-valuemax="${round(a[j+1]-.001)}" aria-valuenow="${a[j]}"
            aria-valuetext="${fmt(a[j])} м" tabindex="0" data-axis="${key}" data-index="${j}" class="axes-handle ${across?'axes-x':'axes-y'}">
            <title>Ось ${name}${j+1} · ${fmt(a[j])} м</title>
            <path stroke="transparent" stroke-width="16" d="M0 0${across?'v':'h'}${size+21}"/>
            <path class="axes-high" d="M0 0${across?'v':'h'}${size+21}"/>
            <circle r="${handle+4}" fill="transparent"/>
            <circle class="axes-bubble" r="${handle}"/>
            ${compact?'':`<text y="4">${name}${j+1}</text>`}
          </g>`
        }else if(!compact){
          labels+=`<text x="${across?pos:edge-21}" y="${(across?edge-21:pos)+4}">${name}${j+1}</text>`
        }
        if(j){
          const label=fmt(round(a[j]-a[j-1]))
          if(prev>label.length*6.8+9){
            const mid=(pos+line(d,a[j-1]))/2
            labels+=`<text transform="translate(${across?mid:edge+size+20} ${across?edge+size+20:mid}) rotate(${across?0:-90})" y="4">${label}</text>`
          }
        }
      }
    }
    const radius=Math.min(5.5,Math.max(1.7,k*.17))
    for(const a of xs)for(const b of ys){
      if(wing&&((defs[0].key==='out'&&a===0)||(defs[1].key==='out'&&b===0)))continue
      pins+=`<circle cx="${line(defs[0],a)}" cy="${line(defs[1],b)}" r="${radius}"/>`
    }
    svg.innerHTML=`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="axes-outline"/>
      ${axesMarkup}<g fill="${wing?'#c94910':'#172b3b'}" stroke="#fff" stroke-width="1">${pins}</g>${labels}${sliders}`
    if(drag)handle(drag.key,drag.index)?.classList.add('is-moving')
  }

  function handle(key,index){
    return svg.querySelector(`[data-axis="${key}"][data-index="${index}"]`)
  }
  function update(key,except){
    $$(`[data-gap="${key}"]`).forEach(field=>{
      if(field!==except)field.value=fmt(spacing(key,+field.dataset.index))
    })
    draw()
  }
  function setPosition(key,index,value){
    const a=values(key)
    a[index]=round(Math.min(a[index+1]-.001,Math.max(a[index-1]+.001,value)))
    update(key)
  }
  function input(field){
    const {gap:key,index}=field.dataset
    try{
      const positions=setAxisGap(values(key),+index,field.value)
      setValues(key,positions)
      field.removeAttribute('aria-invalid')
      error.textContent=''
      save.disabled=false
      update(key,field)
    }catch(err){
      field.setAttribute('aria-invalid','true')
      error.textContent=err.message
      save.disabled=true
    }
    // A second edit must not erase a partially typed, invalid gap.
    $$('.axes-fields input').forEach(el=>{el.readOnly=values(el.dataset.gap).length===2||(save.disabled&&el!==field)})
    $$('.axes-tabs button').forEach(el=>{el.disabled=save.disabled})
  }
  dialog.addEventListener('input',e=>{if(e.target.matches('[data-gap]'))input(e.target)})
  dialog.addEventListener('focusin',e=>{
    if(e.target.matches('[data-gap]')&&!e.target.readOnly)e.target.select()
  })
  dialog.addEventListener('focusout',e=>{
    if(e.target.matches('[data-gap]')&&!e.target.hasAttribute('aria-invalid')){
      const {gap,index}=e.target.dataset
      e.target.value=fmt(spacing(gap,+index))
    }
  })
  svg.addEventListener('pointerdown',e=>{
    const g=e.target.closest('[data-axis]')
    if(!g||save.disabled||drag||e.button!==0)return
    e.preventDefault()
    const {axis:key,index}=g.dataset
    const def=defs.find(d=>d.key===key)
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    drag={key,index:+index,def,start:def.across?pt.x:pt.y,initial:values(key)[index],id:e.pointerId}
    svg.setPointerCapture(e.pointerId)
    g.classList.add('is-moving')
  })
  svg.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return
    const {key,index,def,start,initial}=drag
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    const delta=((def.across?pt.x:pt.y)-start)/scale*(def.rev?-1:1)
    setPosition(key,index,Math.round((initial+delta)*100)/100)
  })
  function end(e){
    if(!drag||drag.id!==e.pointerId)return
    const {key,index,initial}=drag
    drag=null
    if(e.type==='pointercancel')setPosition(key,index,initial)
    else handle(key,index)?.classList.remove('is-moving')
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(name,end)
  svg.addEventListener('keydown',e=>{
    const g=e.target.closest('[data-axis]')
    if(!g||save.disabled||drag)return
    const {axis:key,index}=g.dataset
    const {rev,across}=defs.find(d=>d.key===key)
    const direction=across?{ArrowRight:1,ArrowLeft:-1}:{ArrowDown:1,ArrowUp:-1}
    if(!direction[e.key])return
    e.preventDefault()
    const increment=e.shiftKey ? 0.1 : 0.01
    setPosition(key,+index,values(key)[index]+direction[e.key]*(rev?-1:1)*increment)
    handle(key,index).focus({preventScroll:true})
  })

  $$('.axes-tabs button').forEach(b=>{b.onclick=()=>{wing=b.dataset.part==='wing';build()}})
  $('[data-reset-axes]').onclick=()=>{axes=withDemoGrid(v,pitch).demoGrid.axes;build()}
  $('[data-axes-cancel]').onclick=()=>dialog.close()
  save.onclick=()=>{
    if(drag||save.disabled)return
    const result=withDemoGrid(v,pitch,'',axes).demoGrid
    dialog.close()
    onChange(result.customAxes?result.axes:null)
  }
  dialog.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&e.target.matches('[data-gap]')){e.preventDefault();save.click()}
  })
  dialog.addEventListener('close',()=>dialog.remove(),{once:true})
  build()
  document.body.append(dialog)
  dialog.showModal()
}
