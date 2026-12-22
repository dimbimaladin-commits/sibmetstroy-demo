import {walkways,measurePaths,pathWidth} from './resortPaths.js'

// Ориентировочные цены устройства дорожек за квадратный метр. Источник в MODULES.md.
export const surfaces={
 wood:{name:'Доска',rate:3200},
 gravel:{name:'Щебень',rate:2400},
 pavers:{name:'Брусчатка',rate:3800}
}
export const pathWidths=Array.from({length:29},(_,i)=>(60+5*i)/100)
export const defaultWalkway={enabled:true,width:pathWidth,material:'wood'}

// Old requests without a walkway describe estimates prepared before pricing
// was introduced. Replaying them must not silently add an expense.
export function walkwayQuote(objects,layout,options,rates){
 const {enabled,width,material}=options===undefined?{...defaultWalkway,enabled:false}:options??{}
 if(typeof enabled!=='boolean'||!pathWidths.includes(width)||typeof material!=='string'||!Object.hasOwn(surfaces,material))
   throw new RangeError('Проверьте материал и ширину дорожек.')
 const {paths,unreachable}=enabled?walkways(objects,layout,width):{paths:[],unreachable:[]}
 const {length,area}=measurePaths(paths,width)
 const rate=rates[material],cost=Math.round(Math.round(area*100)*rate/100)
 return {enabled,width,material,rate,length,area,cost,paths,unreachable}
}
