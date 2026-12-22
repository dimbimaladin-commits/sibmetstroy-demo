import {categories} from './engine.js'
import {ico,esc,fmt,letter} from './settings.js'
const rub=n=>n==null?'По запросу':fmt(n,2)+' ₽'
function list(pairs){
 return '<dl>'+pairs.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')+'</dl>'
}
function unit(r){
 return r.unitPrice!=null?' · '+rub(r.unitPrice)+(r.mode==='fence'?' / м':' / м²'):''
}
export function summary(active,r){
  const {geo:g,p}=active
  const lines=active.mode==='fence'?[
    [p.closed?'Периметр':'Длина',fmt(g.perimeter)+' м'],['Без проёмов',fmt(g.net)+' м'],
    ['Опоры',g.postCount+' шт.'],['Пролёты',g.spanCount+' шт.'],
    ['Ворота / калитки',p.openings.filter(o=>o.type!=='wicket').length+' / '+p.openings.filter(o=>o.type==='wicket').length],
    ['Заполнение',fmt(g.area)+' м²']]:
    [['Габариты',fmt(p.length)+' × '+fmt(p.width)+' м'],['Высота',fmt(p.height)+' м'],['Верхняя точка',fmt(g.top)+' м'],['В плане',fmt(g.area)+' м²'],['Кровля',p.roof==='none'?'Без кровли':fmt(g.roofArea)+' м²'],['Стойки / рамы',p.frames?g.postCount+' / '+p.frames:'Уточнить']]
  const first=r.test&&r.mode!=='fence'?(r.mode==='both'?'Материалы и комплект':'Комплект'):'Материалы'
  const sums=[[first,0,1,2,3],['Изготовление',4],['Монтаж',5],['Доставка',6],['Доп. услуги',7]].map(([label,...ids])=>{
    const rows=r.rows.filter(row=>ids.includes(row.cat))
    if(r.test&&rows.length){
      if(rows.some(row=>!row.included&&row.sum==null))return [label,'По запросу']
      const amounts=rows.filter(row=>row.sum!=null)
      if(amounts.length)return [label,rub(amounts.reduce((a,b)=>a+b.sum,0))]
      return [label,rows.every(row=>row.included)?'Включено':'По запросу']
    }
    return [label,!rows.length?'—':rows.some(row=>row.sum==null)?'По запросу':rub(rows.reduce((a,b)=>a+b.sum,0))]
  })
  const detail=r.total==null?(r.review[0]||'Объёмы рассчитаны, цены уточнит специалист.'):
    [unit(r).replace(/^ · /,''),...r.exclusions].filter(Boolean).join(' · ')
  return `<h2>${active.mode==='fence'?'Ваш забор':'Ваш навес'}</h2>${list(lines)}
    <div class="y-money"><h3>${r.mode==='both'?'Общая смета':'Стоимость'}</h3>${list(sums)}</div>
    <div class="y-total"><span>Ориентировочная стоимость</span><b>${rub(r.total)}</b><small>${esc(detail)}</small></div>
    <a class="btn orange" href="#estimate">Подробная смета ${ico('down')}</a>`
}
function table(titles,rows){
 return `<div class="y-scroll" tabindex="0"><table><thead><tr>${titles.map(t=>'<th>'+esc(t)+'</th>').join('')}</tr></thead><tbody>${rows}</tbody></table></div>`
}
const tr=values=>'<tr>'+values.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>'
export function bill(r){
 let i=0
 const rows=categories.map((name,cat)=>{
   const part=r.rows.filter(row=>row.cat===cat)
   return part.length?`<tr class="y-band"><th colspan="7">${esc(name)}</th></tr>`+
     part.map(row=>tr([++i,row.name,fmt(row.net),fmt(row.buy),row.unit,row.included?'Включено':rub(row.price),row.included?'Включено':rub(row.sum)])).join(''):''
 }).join('')
 const notes=[]
 if(r.mode==='both'&&r.rows.some(row=>row.key==='delivery'))notes.push('Доставка учтена один раз.')
 if(r.test&&r.mode!=='fence')notes.push('Строки с пометкой «Включено» входят в комплект навеса.')
 if(r.review.length)notes.push(...r.review)
 else if(r.partial)notes.push('Для расчёта итога нужно уточнить недостающие цены.')
 if(!r.test)notes.push('В строках без расценок указаны только объёмы. Итог уточняется после проверки проекта.')
 const label=r.total==null?'Итог':['Ориентировочная стоимость',...r.exclusions].join(' · ')
 return `<p class="y-note">${esc(notes.join(' '))}</p>`+
 table(['№','Наименование','Чистый расход','К закупке','Ед. изм.','Цена','Сумма'],rows)+
 `<div class="y-bottom"><span>${esc(label)}</span><strong>${rub(r.total)+unit(r)}</strong></div>`
}
export function cutList(r){
 return r.cuts.length?table(['Материал','Детали','Закупка','Остаток'],r.cuts.map(a=>tr([a.name,a.parts,a.stock,a.waste])).join('')):'<p>Для раскроя укажите размеры заготовок и деталей.</p>'
}
export function parameters(r,projects){
 const fence=projects.find(a=>a.mode==='fence')
 const extra=fence?fence.geo.sides.map((s,i)=>{
   const distances=s.posts.slice(1).map((d,j)=>fmt(d-s.posts[j]))
   const runs=[]
   for(const size of distances){
     if(runs.at(-1)?.size===size)runs.at(-1).n++
     else runs.push({size,n:1})
   }
   return ['Между осями · '+letter(i),runs.map(a=>(a.n>1?a.n+' × ':'')+a.size).join(' + ')+' м']
 }):[]
 return list(r.params.concat(extra))
}
export function warnings(r){
 if(!r.warnings.length)return ''
 return `<ul>${[...new Set(r.warnings)].map(w=>'<li>'+esc(w)+'</li>').join('')}</ul>`
}
