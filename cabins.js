// Эскизные габариты контура в метрах. X вдоль входного фасада, Z от задней стены.
// Цены домов со скриншотов 19-27-05 и 19-27-18 — ориентир для макета без фундамента.
// Утверждённой стоимости отделки, террас и оснащения пока нет.
export const cabins={
 m16:{title:'Тайга',length:4,width:4,beds:0,bath:[2.4,0,1.6,1.8],bedroom:null,entry:3.15,price:625000,
   rooms:['Спальная зона','Мини-кухня','Санузел'],description:'Студия для двоих с панорамным окном у кровати и выходом на террасу.'},
 m24:{title:'Катунь',length:6,width:4,beds:0,bath:[4.3,0,1.7,2],bedroom:null,entry:4.7,price:825000,
   rooms:['Студия','Кухня-гостиная','Санузел'],description:'Открытая планировка с двуспальной кроватью, диваном и обеденным столом.'},
 m30:{title:'Алтай',length:6,width:5,beds:1,bath:[4,0,2,1.8],bedroom:[3.4,1.8,2.6,3.2],entry:2.75,price:1235000,
   rooms:['Спальня','Кухня-гостиная','Санузел'],description:'Отдельная спальня и кухня-гостиная с широким окном и выходом на террасу.'},
 // Ориентир за баню 6 × 4 м, условия и источник в MODULES.md.
 sauna:{title:'Кедр',length:6,width:4,beds:0,bath:[3.4,2.4,2.6,1.6],steam:[3.4,0,2.6,2.4],entry:2.65,price:1099000,
   rooms:['Парная','Душевая','Комната отдыха'],description:'Парная с двухъярусным полком, отдельная душевая и комната отдыха с выходом на террасу.'}
}
export const moduleKeys=Object.keys(cabins)
// В подборки для проживания входят только гостевые дома.
export const cabinKeys=moduleKeys.filter(id=>id!=='sauna')
export const foundationObject=id=>id==='sauna'?'bath':'module'
export const moduleTitle=id=>id==='sauna'?'Баня «'+cabins[id].title+'»':cabins[id].title
export const isCabin=id=>typeof id==='string'&&Object.hasOwn(cabins,id)
export const grillBox={title:'Гриль-бокс',length:2,width:2,depth:0,height:2.3,price:600000}

// Разовый перенос в этой вкладке. Конфигурация остаётся на устройстве.
export function sendToBase(config){
  try{
    sessionStorage.setItem('sms2-next-object',JSON.stringify(config))
    location.assign('/sibmetstroy-demo/bazy-otdyha/?add='+config.model+'#tab')
  }catch{
    window.alert('Для переноса проекта разрешите хранение данных сайта в этой вкладке.')
  }
}
