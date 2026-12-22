import {timberPrice,budgetRates,moneyRound,priceBySize} from './budget.js'
export {moneyRound}

export const fenceRates = {
  sheet:431,               // руб./м², профнастил С8 0,45 мм
  picketMetre:125,         // руб./пог. м планки
  chainRoll:2760,          // рулон 2 × 10 м
  mesh:2020,               // панель 2,5 × 2,03 м
  louverMetre:219,         // пог. м ламели
  sideGuide:490,           // пог. м боковой направляющей
  edgeTrim:330,            // пог. м обрамления жалюзи
  timberCube:26000,        // м³ доски
  boardThickness:0.02,     // м, только для перевода цены из м³
  weldedArea:5500,         // м² готовой секции
  posts:307.33,            // пог. м, ориентир по столбу 60×60
  gatePosts:580,           // пог. м усиленной трубы проёмов
  rails:136,               // пог. м, аналог 40×20×2
  caps:35,                 // шт.
  fastenerPack:900,        // упаковка 250 шт.
  swing:22000, slide:55000, wicket:9000, slideBase:18000,  // комплект
  concrete:7800, rubble:2450, // м³ материала
  assembly:800,            // пог. м заполнения
  postInstall:650,         // шт., установка стойки отдельно от заполнения
  openingInstall:8000, wicketInstall:3500, // комплект
  delivery:5000            // одна доставка с разгрузкой
}

function fencePrice(key,p){
  const f=fenceRates
  switch(key){
    case 'picket':return priceBySize(f.picketMetre,p.height)
    case 'chain':return priceBySize(f.chainRoll,p.roll,p.meshHeight,1/20)
    case 'board':return priceBySize(f.timberCube,f.boardThickness,p.slat,p.height)
    case 'woodPosts':return timberPrice(p)
    case 'siteBase':return f.concrete
    case 'welded':return priceBySize(f.weldedArea,p.panel,p.meshHeight)
    case 'hardware':return f.fastenerPack/250
    default:return f[key]
  }
}

export function priceFor(row, project, localTest) {
  const canopyPrice=['slab','concrete','siteBase'].includes(row.key)?budgetRates.readyMix:null
  const value = localTest ? (project.sides ? fencePrice(row.key,project) : canopyPrice) : null
  const number = typeof value==='function' ? value(project, row) : value
  return Number.isFinite(number) && number>0 ? moneyRound(number) : null
}
