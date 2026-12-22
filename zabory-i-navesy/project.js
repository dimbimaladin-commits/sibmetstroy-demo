import {calculate} from './engine.js'

export function pack(results,active,both){
  const modes=both?['fence','canopy']:[active]
  return {format:'SMS-yard',version:1,active,projects:Object.fromEntries(modes.map(m=>[m,results[m].p]))}
}
export function readProject(file,test=false){
  const {format,version,active,projects}=file||{}
  if(format!=='SMS-yard'||version!==1||!['fence','canopy'].includes(active)||
    !projects?.[active]||Object.keys(projects).some(m=>!['fence','canopy'].includes(m)))
    throw new RangeError('Выберите файл проекта «Заборы и навесы» в формате JSON.')
  const results={}
  for(const [m,p] of Object.entries(projects)){
    const required=m==='fence'?['sides','closed','height','step','openings']:['purpose','length','width','height','roof','shape']
    if(!p||typeof p!=='object'||Array.isArray(p)||required.some(k=>!Object.hasOwn(p,k)))throw new RangeError('В файле не хватает параметров проекта. Текущий расчёт сохранён.')
    results[m]=calculate(m,p,test)
  }
  return {results,active,both:!!(results.fence&&results.canopy)}
}
export function addOpening(p,type){
  const width=type==='wicket'?1:4
  let longest=0,fallback
  for(const [side,s] of p.sides.entries()){
    let left=0
    const sorted=p.openings.filter(o=>o.side===side).sort((a,b)=>a.offset-b.offset)
    for(const next of [...sorted,{offset:s.length}]){
      const available=next.offset-left-width
      if(next.offset-left>longest){
        longest=next.offset-left
        fallback={type,side,offset:left,width:+longest.toFixed(6),auto:false}
      }
      if(available>=-1e-8){
        const offset=+(left+Math.min(2,Math.max(0,available/2))).toFixed(5)
        p.openings.push({type,side,offset,width,auto:false})
        return
      }
      left=next.offset+next.width
    }
  }
  if(longest>=.1){p.openings.push(fallback);return}
  throw new RangeError('Для проёма нет места. Увеличьте сторону или освободите участок.')
}
