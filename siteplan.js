import {cabinPlan} from './cabinPlan.js'
import {isCabin,moduleTitle} from './cabins.js'
import {sitePose,walkways,pathWidth} from './resortPaths.js'
import {surfaces,pathWidths,defaultWalkway} from './resortWalks.js'
export {sitePose}
// Все координаты в метрах, начало координат в левом верхнем углу участка.
// Поворот задан по часовой стрелке. x и y всегда относятся к габариту с террасой.
const round=n=>Math.round(n*100)/100
const fmt=n=>String(round(n)).replace('.',',')
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
const limit=200
const number=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max
const turn=n=>[90,180,270].includes(n)?n:0
function extent(item,rotation){
 const x=item.length,y=round(item.width+item.depth)
 return rotation%180?{w:y,h:x}:{w:x,h:y}
}
function footprints(items,positions){
 return items.filter(item=>positions[item.id]).map(item=>{
   const p=positions[item.id]
   return {...p,...extent(item,p.rotation),id:item.id}
 })
}
function clear(box,others,gap=0){
 return !others.some(b=>box.id!==b.id&&box.x<round(b.x+b.w+gap)&&b.x<round(box.x+box.w+gap)&&
  box.y<round(b.y+b.h+gap)&&b.y<round(box.y+box.h+gap))
}
function initialGrid(items){
 const count=items.length,cols=Math.max(1,Math.ceil(Math.sqrt(count*1.45))),rows=Math.max(1,Math.ceil(count/cols))
 const w=Math.max(4,...items.map(i=>i.length)),h=Math.max(4,...items.map(i=>i.width+i.depth))
 const length=Math.ceil((w+1.55)*cols+1.8)
 const width=Math.ceil(Math.max((h+2.8)*rows+1.8,length*.6))
 return {length,width,cols,rows,w,h}
}
// У кандидатов общие грани с препятствиями, а не произвольный шаг сетки.
// Сначала пробуем оставить проход. Автодобавление не сдвигает ручные позиции.
function freeSlot(box,others,L,W){
 for(const gap of [1.5,1,.5,.25,0]){
   const axis=(key,size,bound)=>{
     const values=new Set([gap,round(bound-box[size]-gap)])
     for(const b of others){
       values.add(round(b[key]+b[size]+gap))
       values.add(round(b[key]-box[size]-gap))
     }
     return [...values].filter(x=>x>=0&&round(x+box[size])<=bound).sort((a,b)=>a-b)
   }
   const xs=axis('x','w',L),ys=axis('y','h',W)
   if(gap<1)ys.reverse()
   for(const y of ys)for(const x of xs)if(clear({...box,x,y},others,gap))return {x,y}
 }
}
export function normalizeLayout(items,layout){
 if(!Array.isArray(items)||items.length>50)throw new RangeError('На участке может быть до 50 объектов.')
 const ids=new Set()
 for(const i of items){
   if(!i||typeof i.id!=='string'||!i.id||Object.hasOwn(Object.prototype,i.id)||ids.has(i.id)||
     !number(i.length,0.1,10)||!number(i.width,0.1,10)||!number(i.depth,0,5))
     throw new RangeError('Проверьте обозначения и размеры модулей.')
   ids.add(i.id)
 }
 const grid=initialGrid(items),positions={}
 let L=number(layout?.length,8,limit)?round(layout.length):grid.length
 let W=number(layout?.width,8,limit)?round(layout.width):grid.width
 const used=[],added=[]
 for(const item of items){
   const id=item.id,p=layout?.positions?.[id],rotation=turn(p?.rotation)
   const block={id,rotation,...extent(item,rotation)}
   if(number(p?.x,0,limit)&&number(p?.y,0,limit)){
     const x=round(p.x),y=round(p.y)
     if(round(x+block.w)<=limit&&round(y+block.h)<=limit&&clear({...block,x,y},used)){
       positions[id]={x,y,rotation}
       used.push({...block,x,y})
       L=round(Math.max(L,x+block.w))
       W=round(Math.max(W,y+block.h))
       continue
     }
   }
   added.push(block)
 }
 const regular=!used.length&&L/grid.cols>=grid.w+1&&W/grid.rows>=grid.h+1
 for(const [i,b] of added.entries()){
   let point
   if(regular){
     const row=Math.floor(i/grid.cols),col=i%grid.cols,n=Math.min(grid.cols,added.length-row*grid.cols)
     const dy=Math.min(1.35,(W/grid.rows-b.h)*.24)
     point={x:round(L*(col+.5)/n-b.w/2),y:round(W*(row+.5)/grid.rows-b.h/2+
       (n===1?0:dy*((col+row)%2?1:-1)))}
   }
   point??=freeSlot(b,used,L,W)
   if(!point){
     if((L>1.5*W||L+b.w+3>limit)&&W+b.h+3<=limit)W=Math.ceil(W+b.h+3)
     else if(L+b.w+3<=limit)L=Math.ceil(L+b.w+3)
     else W=L=limit
     point=freeSlot(b,used,L,W)
     if(!point){W=L=limit;point=freeSlot(b,used,L,W)}
   }
   if(!point)throw new RangeError('Не удалось разместить все объекты. Проверьте габариты участка.')
   positions[b.id]={...point,rotation:b.rotation}
   used.push({...b,...point})
 }
 // Одинаковый порядок при повторной нормализации, независимо от добавления модулей.
 return {length:L,width:W,positions:Object.fromEntries(items.map(i=>[i.id,positions[i.id]]))}
}

// Векторный план не зависит от CSS сайта, его можно вложить в сохранённую смету.
let seq=0
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const many=(n,fn)=>Array.from({length:Math.floor(n)},(_,i)=>fn(i)).join('')
const seeded=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function transform(item,p){
 const {x,z,rotation}=sitePose(item,p)
 return 'translate('+x+' '+z+') rotate('+rotation+')'
}
function labelOf(i,k){return '№ '+(k+1)+' · '+(i.model==='sauna'?moduleTitle(i.model):i.title)}
function supports(item){
 const n=item.points?.length||0
 if(!n)return 'Основание уточняется'
 return n+' '+(n%100>=11&&n%100<=14?'свай':n%10===1?'свая':n%10>=2&&n%10<=4?'сваи':'свай')
}
function viewSize({length:L,width:W}){
 const unit=Math.max(L/27,W/19,.6)
 return {unit,vx:-unit*1.6,vy:-unit*1.55,vw:L+unit*4.15,vh:W+unit*3.1}
}
const rect=(x,y,w,h,fill,rx=0)=>'<rect x="'+round(x)+'" y="'+round(y)+'" width="'+round(w)+'" height="'+round(h)+'" fill="'+fill+'" rx="'+rx+'"/>'
const circle=(x,y,r,fill)=>'<circle cx="'+round(x)+'" cy="'+round(y)+'" r="'+round(r)+'" fill="'+fill+'"/>'
const path=(d,fill)=>'<path d="'+d+'" fill="'+fill+'"/>'
const line=(d,stroke,w)=>'<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+w+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
const txt=(x,y,text,size,fill)=>'<text x="'+round(x)+'" y="'+round(y)+'" fill="'+fill+'" text-anchor="middle" font-size="'+round(size)+'" font-weight="650">'+esc(text)+'</text>'
function tree(index,colors){
 const rand=seeded(10+index),[a,b,c,d]=colors
 let drawing=circle(.27,.29,1.08,'#24412630')+circle(.16,.18,1,'#24412648')
 function crown(x,y,r,shade,n){
   const points=many(n,i=>{
     const angle=i*2*Math.PI/n,R=r*(.76+rand()*.28)
     return (i?'L':'M')+round(x+Math.cos(angle)*R)+' '+round(y+Math.sin(angle)*R)
   })
   return path(points+'Z',shade)
 }
 drawing+=crown(0,.04,1.06,a,36)+crown(-.05,-.05,.99,b,38)
 for(let j=0;j<10;j++){
   const angle=j*.628,X=.56*Math.cos(angle),Y=.56*Math.sin(angle)
   drawing+=crown(X,Y,.43,a,12)+crown(X-.06,Y-.08,.41,b,15)+crown(X-.13,Y-.13,.31,c,13)
 }
 return drawing+crown(0,0,.68,a,14)+crown(-.04,-.07,.69,c,17)+crown(-.16,-.17,.39,d,17)
}
function decoration(id,piles){
 const def=(key,path)=>'<g id="'+id+key+'">'+path+'</g>'
 const grad=(key,c1,c2)=>'<linearGradient id="'+id+key+'" x2=".6" y2="1"><stop stop-color="'+c1+'"/><stop offset="1" stop-color="'+c2+'"/></linearGradient>'
 const haze=(key,tone)=>'<radialGradient id="'+id+key+'"><stop stop-color="'+tone+'" stop-opacity=".42"/><stop offset="1" stop-color="'+tone+'" stop-opacity="0"/></radialGradient>'
 const pattern=(key,w,h,body)=>'<pattern id="'+id+key+'" width="'+w+'" height="'+h+'" patternUnits="userSpaceOnUse">'+body+'</pattern>'
 const grid=pattern('grid',1,1,line('M0 1V0H1',piles?'#627c8842':'#24473844',.035))+
   pattern('grid5',5,5,line('M0 5V0H5',piles?'#627c8861':'#17352046',.055))
 if(piles)return '<defs>'+grid+'</defs>'
 const rand=seeded(52)
 return '<defs>'+grid+
   grad('grass','#dde6bc','#b8cd98')+grad('water','#9fcdc0','#518d97')+
   haze('clover','#79a95d')+haze('light','#fffed7')+
   pattern('meadow',8,8,many(65,()=>circle(rand()*8,rand()*8,.02+rand()*.042,rand()>.5?'#62855249':'#fffed691'))+
     many(24,() => line('M'+round(rand()*8)+' '+round(rand()*8)+'l.05 .1 .02-.12','#62895350',.03)))+

   def('tree0',tree(0,['#294d40','#3e6850','#557d57','#78a466']))+
   def('tree1',tree(1,['#426443','#547e4c','#7e9f56','#a6bb6d']))+
   def('tree2',tree(2,['#2d5753','#396863','#538475','#78a78e']))+
   '</defs>'
}
function terrain(L,W,u,use,paint){
 const rand=seeded(2597)
 // Бор и полоса воды за границей участка — иллюстрация окружения.
 let land=rect(-30*u,-30*u,L+60*u,W+60*u,paint('grass'))+
  many(35,i=>circle(rand()*L,rand()*W,(rand()*3+1)*u,paint(i%2?'clover':'light')))+
  rect(-22*u,-22*u,L+44*u,W+44*u,paint('meadow'))
 const bank=y=>round(L+u*(1.55+.24*Math.cos(y/(u*2))+.1*Math.sin(y/u*1.5)))
 const shore=many(120,i=>(i?'L':'M')+bank((i/2-20)*u)+' '+round((i/2-20)*u))
 land+=path(shore+'h'+round(40*u)+'V'+round(-20*u)+'Z',paint('water'))+
  line(shore,'#ddcc9f',.42*u)+line(shore,'#efebd8',.23*u)+line(shore,'#e1f3ea',.105*u)
 for(let i=0;i<80;i++){
   const y=rand()*(W+10*u)-5*u
   land+=circle(bank(y)+u*(rand()-.6)*.52,y,u*(rand()*.08+.04),['#bcb29d','#938f80','#f3efe3'][i%3])+
    line('M'+round(bank(y)+(.45+rand()*2.2)*u)+' '+round(y)+'l.06 '+round(u*rand()*.67),'#ffffff47',u*.04)
 }
 for(let i=0;i<38;i++){
   const x=(L+5*u)*rand()-4*u,y=(W+6*u)*rand()-3*u,k='tree'+(i%3)
   const size=()=>u*(.38+rand()*.72)
   land+=use(k,x,-u*(1+rand()*1.75),size())+use(k,x,W+u*(1+rand()*1.7),size())+
     use(k,-u*(1.05+rand()*2.4),y,size())+use(k,L+u*(.58+rand()*.36),y,size()*.63)
 }
 land+=rect(0,0,L,W,'#fffbd028')+rect(0,0,L,W,paint('grid'))+rect(0,0,L,W,paint('grid5'))+
  '<rect width="'+L+'" height="'+W+'" stroke="#2e5245" stroke-dasharray="'+.27*u+' '+.16*u+'" stroke-width="'+.05*u+'" fill="none"/>'
 // Отметки размеров не перекрывают позиции, допускается размещение вплоть до края.
 const dim=(n,x,y,a)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+u+')">'+rect(-1.34,-.42,2.68,.84,'#fffcf2',.22)+txt(0,.19,fmt(n)+' м',.53,'#28463d')+'</g>'
 return land+dim(L,L/2,-.91*u,0)+dim(W,-.93*u,W/2,-90)
}
function cabinArt(item,id){
 const {length:L,width:D,depth}=item
 const H=round(D+depth)
 const trim={ash:'#cdc1a8',gray:'#4e5658',cedar:'#bf8659'}[item.finish]||'#cb955e'
 if(!isCabin(item.model)){
   // Гриль-бокс с кухонной линией вдоль задней стенки.
   return rect(0,0,L,H,'#202d32',.05)+rect(.09,.09,L-.18,H-.18,'#d7c6a9')+
    many(8,i=>line('M.1 '+round(.3+.2*i)+'h1.8','#a09072',.02))+
    rect(.1,.11,1.8,.74,'#4e534e')+rect(.14,.16,.46,.61,'#beb5a4')+
    rect(.69,.16,.65,.61,'#272726')+many(5,i=>rect(.73+i*.12,.2,.04,.5,'#dc9f67'))+
    circle(1.62,.49,.25,'#222f30')+circle(1.62,.49,.19,'#485758')+
    line('M.1 1.94H.97m.07 0H1.91','#aa7345',.09)
 }
 // Единый чертёж с каталогом. У миниатюры поля по 12 см с каждой стороны.
 const body=cabinPlan(item,id,true).replace('<svg ','<svg x="-.12" y="-.12" width="'+round(L+.24)+'" height="'+round(H+.24)+'" ')
 return body+line('M0 .03H'+L+'M0 '+round(D-.04)+'H'+L,trim,.055)
}
function pileArt(item){
 const {length:L,width:D,depth:T,points=[]}=item,H=round(D+T)
 const pins=points.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))
 if(!pins.length)return rect(0,0,L,H,'#f2f1e7')+
  '<rect width="'+L+'" height="'+H+'" fill="none" stroke="#84776e" stroke-dasharray=".16 .13" stroke-width=".08"/>'+
  txt(L/2,H/2+.24,'?',.75,'#63544d')
 const xs=[...new Set(pins.map(p=>p.x))],ys=[...new Set(pins.map(p=>p.y))]
 const axes=xs.map(x=>'M'+x+' 0V'+H).join('')+ys.map(y=>'M0 '+y+'H'+L).join('')
 return rect(0,0,L,D,'#f5fbfe')+rect(0,D,L,T,'#ffefe1')+
  '<path d="'+axes+'" stroke="#8ea3b1" stroke-dasharray=".11 .09" stroke-width=".03" fill="none"/>'+
  line('M0 0H'+L+'V'+H+'H0V0M0 '+D+'H'+L,'#385067',.075)+
  pins.map((p,i)=>'<circle data-site-pile="'+i+'" cx="'+p.x+'" cy="'+p.y+'" r=".145" fill="'+(p.y>D?'#da5409':'#1c344b')+'" stroke="white" stroke-width=".036"/>').join('')
}
function pathLayer(paths,{width=pathWidth,material='wood'},id){
 const route=paths.map(line=>'M'+line.map(p=>p.x+' '+p.y).join('L')).join(' ')
 if(!route)return ''
 const key=id+'surface'
 const [edge,color,pattern]=material==='pavers'?['#656c73','#c0c6c9',
   '<path d="M0 0H.6M0 .3H.6M0 0V.3M.3 .3V.6" stroke="#82898d" stroke-width=".036"/>']:
   material==='gravel'?['#988d70','#e9e1c9',
   '<path d="M.12 .16h.12M.37 .34h.11M.18 .52h.1M.46 .05h.07" stroke="#bbac91" stroke-width=".105" stroke-linecap="round"/>']:
   ['#957c5b','#ead5ad','']
 const stroke=(w,fill,dash='')=>'<path d="'+route+'" stroke="'+fill+'" stroke-width="'+round(w)+'" '+dash+'/>'
 return '<g data-sp-paths="'+material+'" fill="none" stroke-linejoin="miter" stroke-linecap="butt" pointer-events="none">'+
    (pattern?'<defs><pattern id="'+key+'" width=".6" height=".6" patternUnits="userSpaceOnUse"><rect width=".6" height=".6" fill="'+color+'"/>'+pattern+'</pattern></defs>':'')+
    stroke(width,edge)+stroke(width-.09,pattern?'url(#'+key+')':color)+
    (pattern?'':stroke(width-.13,'#cead7e','stroke-dasharray=".025 .31"'))+'</g>'
}
export function sitePlanSVG(items,layout,showPiles=false,paths=null,options=defaultWalkway){
 const id='sp'+(++seq)+'-',norm=normalizeLayout(items,layout)
 const {length:L,width:W,positions}=norm,{unit:u,vx,vy,vw,vh}=viewSize(norm)
 const paint=k=>'url(#'+id+k+')'
 const use=(key,x,y,s)=>'<use href="#'+id+key+'" transform="translate('+round(x)+' '+round(y)+') scale('+round(s)+')"/>'
 const blocks=footprints(items,positions)
 const visual=items.map((item,k)=>{
   const p=positions[item.id],{w,h}=extent(item,p.rotation),{w:L,h:D}=extent(item,0)
   const size=clamp(.69*u,.45,.86)
   const title=items.length>10?String(k+1):(k+1)+' · '+(item.model==='grill'?'Гриль':item.model==='sauna'?'Баня':String(item.title).split(' ')[0])
   const labelW=clamp((title.length*.56+.85)*size,1.55*size,w+1.4)
   // Если над постройкой находится другой модуль, переносим подпись под её контур.
   const caption={id:item.id,x:p.x+w/2-labelW*.6,y:p.y-size*2.08,w:labelW*1.2,h:size*2.08}
   const below=!clear(caption,blocks)&&clear({...caption,y:p.y+h},blocks)&&p.y+h+caption.h<=W+u*1.55
   const captionY=below?h+size*1.04:-size*1.04
   const art=showPiles?pileArt(item):cabinArt(item,id+k)
   const f=fmt(L)+' × '+fmt(D)+' м, '+supports(item)
   const aria=esc(labelOf(item,k)+', '+f)
   return '<g data-site-id="'+esc(item.id)+'" aria-label="'+aria+'" transform="translate('+p.x+' '+p.y+')">'+
     '<title>'+aria+'</title>'+
     rect(.24,.31,w+.16,h+.22,'#1c3e2624',.1)+rect(.16,.18,w+.08,h+.17,'#203c2e38',.07)+
     '<g transform="'+transform(item,{...p,x:0,y:0})+'">'+art+'</g>'+
     '<rect data-sp-outline="" x="-.08" y="-.08" width="'+round(w+.16)+'" height="'+round(h+.16)+'" fill="transparent" stroke="none" stroke-width=".12" rx=".06"/>'+
     '<g transform="translate('+round(w/2)+' '+round(captionY)+')"><g data-sp-caption="">'+
      '<rect data-sp-label="" x="'+round(-labelW/2)+'" y="'+round(-size*.76)+'" width="'+round(labelW)+'" height="'+round(size*1.49)+'" fill="#243831" rx="'+round(size*.33)+'"/>'+
       txt(0,size*.35,title,size,'#fff')+'</g></g></g>'
 }).join('')
 const ground=showPiles?
  rect(-30*u,-30*u,L+60*u,W+60*u,'#dce4eb')+
  rect(0,0,L,W,'#eaf0f3')+rect(0,0,L,W,paint('grid'))+rect(0,0,L,W,paint('grid5'))+
  line('M0 0H'+L+'V'+W+'H0V0','#627c88',.055*u)+
  txt(L/2,-.68*u,fmt(L)+' м',.56*u,'#405765')+
  '<g transform="translate('+round(-.83*u)+' '+round(W/2)+') rotate(-90)">'+txt(0,.1,fmt(W)+' м',.56*u,'#405765')+'</g>':
  terrain(L,W,u,use,paint)
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[vx,vy,vw,vh].map(round).join(' ')+'" role="img" aria-label="'+
   (showPiles?'Свайное поле':'Участок')+' '+fmt(L)+' × '+fmt(W)+' м, объектов '+items.length+
   '" font-family="Inter,Arial,sans-serif">'+decoration(id,showPiles)+ground+(showPiles||!options.enabled?'':pathLayer(paths??walkways(items,norm,options.width).paths,options,id))+visual+'</svg>'
}

// UI и экспорт используют одну и ту же геометрию. Во время перетаскивания
// меняется только transform выбранной группы, состояние фиксируется при отпускании.
const icons={
 cube:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
 left:'M14 6l-6 6 6 6',right:'M10 6l6 6-6 6',
 overview:'M4 10a8.5 8.5 0 1 1-.2 4M4 4v6h6',
 rotate:'M20 9a8.5 8.5 0 1 0 .4 5M20 3v6h-6',
 reset:'M4 10a8.5 8.5 0 1 1-.2 4M4 4v6h6',
 add:'M4 12h16M12 4v16',subtract:'M4 12h16',
 expand:'M9 4H4v5M15 4h5v5M20 15v5h-5M9 20H4v-5',close:'M5 5l14 14m0-14L5 19',
 size:'M4 16L16 4l4 4L8 20zM8 12l2 2m1-5 2 2m1-5 2 2',
 undo:'M9 4l-6 6 6 6M3 10h10q7 0 7 9'
}
const icon=k=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
const tool=(key,name,text='')=>'<button type="button" data-sp-tool="'+key+'" title="'+name+'" aria-label="'+name+'">'+icon(key)+text+'</button>'
const input=(key,title,label)=>'<label>'+label+'<input aria-label="'+title+'" type="number" step="any" min="0" max="200" inputmode="decimal" data-sp-field="'+key+'"></label>'
export function mountSitePlan(root,{change=()=>{},changeWalkway=()=>{},initial3D=false}={}){
 const panel=document.createElement('section')
 const dialog=document.createElement('dialog')
 dialog.className='sp-full'
 dialog.setAttribute('aria-label','Размещение на участке')
 panel.className='sp-editor'
 panel.setAttribute('aria-label','План участка')
 panel.innerHTML=`
 <div class="sp-header">
  <div class="sp-switch" role="group" aria-label="Вид участка">
   <button type="button" data-sp-layer="plan" aria-pressed="true">Участок</button>
   <button type="button" data-sp-layer="3d" aria-pressed="false" aria-label="3D-вид базы">${icon('cube')}<span>3D-вид</span><b>3D</b></button>
   <button type="button" data-sp-layer="piles" aria-pressed="false" aria-label="Свайное поле"><span>Свайное поле</span><b>Сваи</b></button>
  </div>
  ${tool('size','Размеры участка','<span></span>')}
 </div>
 <div class="sp-dim" hidden>
   ${input('length','Длина участка, м','Длина, м')}${input('width','Ширина участка, м','Ширина, м')}
   <button type="button" data-sp-tool="apply">Применить</button>
 </div>
 <div class="sp-window">
   <div class="sp-scroll" tabindex="0" aria-label="План участка. Стрелки перемещают выбранный объект, пробел поворачивает его."><div class="sp-canvas"></div></div>
   <div class="sp-scene" hidden></div>
   <div class="sp-scale">${tool('subtract','Уменьшить')}${tool('add','Увеличить')}${tool('expand','Открыть на весь экран')}</div>
 </div>
 <div class="sp-panel">
   <select data-sp-select aria-label="Выбранный объект"></select>
   <div class="sp-coords">${input('x','Координата X, м','X')}${input('y','Координата Y, м','Y')}</div>
   ${tool('rotate','Повернуть на 90°','<span>90°</span>')}${tool('reset','Авторасстановка')}${tool('undo','Отменить последнее изменение')}
 </div>
 <div class="sp-view-tools" hidden>
   <select data-sp-focus aria-label="Показать крупным планом"></select>
   ${tool('left','Повернуть камеру влево')}${tool('right','Повернуть камеру вправо')}
   ${tool('overview','Вернуть общий вид','<span>Общий вид</span>')}
 </div>
 <div class="sp-path-options">
   <div class="sp-path-heading">
     <label><input type="checkbox" data-sp-path-toggle checked>Дорожки</label>
     <strong data-sp-path-cost aria-live="polite"></strong>
   </div>
   <div class="sp-path-settings">
     <label>Материал
       <span class="sp-surface"><select data-sp-path-material aria-label="Материал дорожек">
         ${Object.entries(surfaces).map(([key,s])=>'<option value="'+key+'">'+s.name+'</option>').join('')}
       </select></span>
     </label>
     <label>Ширина
       <select data-sp-path-width aria-label="Ширина дорожек">
         ${pathWidths.map(m=>'<option value="'+m+'">'+fmt(m)+' м</option>').join('')}
       </select>
     </label>
     <span data-sp-path-note></span>
   </div>
   <span data-sp-path-warning role="status" hidden></span>
 </div>
 <div class="sp-help"><span data-sp-info></span><span data-sp-tip role="status" aria-live="polite"></span></div>`
 root.replaceChildren(panel)
 const find=s=>panel.querySelector(s),field=k=>find('[data-sp-field="'+k+'"]'),button=k=>find('[data-sp-tool="'+k+'"]')
 const map=find('.sp-canvas'),scroll=find('.sp-scroll'),pick=find('[data-sp-select]'),tip=find('[data-sp-tip]'),info=find('[data-sp-info]')
 const scene=find('.sp-scene'),focus=find('[data-sp-focus]'),viewTools=find('.sp-view-tools')
 let items=[],state=normalizeLayout([]),id=null,active=null,last=null,prevKey='',drag=null,zoom=1,dead=false
 let layer=initial3D?'3d':'plan',viewer=null,flat=false,revision=0
 const pathCheck=find('[data-sp-path-toggle]')
 const pathMaterial=find('[data-sp-path-material]'),pathSize=find('[data-sp-path-width]')
 let route={...defaultWalkway,paths:[],unreachable:[]}
 function setWalkway(next){
   const changed=next.enabled!==route.enabled||next.material!==route.material||next.width!==route.width
   route=next
   pathCheck.checked=next.enabled
   pathMaterial.value=next.material
   pathSize.value=String(next.width)
   find('.sp-surface').dataset.material=next.material
   find('.sp-path-settings').hidden=!next.enabled
   const price=n=>n.toLocaleString('ru-RU')+' ₽'
   find('[data-sp-path-cost]').textContent=next.enabled?(next.cost==null?'—':'≈ '+price(next.cost)):''
   find('[data-sp-path-note]').textContent=next.cost==null?'Проверьте цены в смете':
     fmt(next.length)+' м · '+fmt(next.area)+' м² × '+price(next.rate)+'/м²'
   const warning=find('[data-sp-path-warning]')
   warning.hidden=!next.unreachable.length
   warning.textContent=warning.hidden?'':'Нет прохода к № '+next.unreachable.join(', ')+'. Уменьшите ширину или освободите место у входа.'
   return changed
 }
 const selected=()=>items.find(i=>i.id===id)
 function hint(message=''){
   tip.toggleAttribute('data-sp-error',!!message)
   tip.textContent=message||(layer==='piles'?'Синие точки — модуль, оранжевые — терраса.':'Перетащите объект или задайте X и Y в метрах.')
 }
 function fields(point){
   field('x').value=point?.x??''
   field('y').value=point?.y??''
 }
 function highlight(){
   active?.classList.remove('sp-active','sp-conflict')
   active=[...map.querySelectorAll('[data-site-id]')].find(el=>el.dataset.siteId===id)
   active?.classList.add('sp-active')
   if(active)active.parentNode.appendChild(active)
   pick.value=id||''
   const p=state.positions[id],item=selected()
   fields(p)
   for(const el of [pick,button('rotate'),field('x'),field('y')])el.disabled=!item
   if(item){
     const {w,h}=extent(item,p.rotation)
     info.textContent=fmt(w)+' × '+fmt(h)+' м · '+p.rotation+'° · '+supports(item)
   }else info.textContent='Участок свободен'
   hint()
 }
 function scaleButtons(min,max){
   button('subtract').disabled=min
   button('add').disabled=max
 }
 function focused(key){
   focus.value=key
   if(key)id=key
   info.textContent=key?fmt(selected().length)+' × '+fmt(selected().width)+' м'+(selected().depth?' · терраса '+fmt(selected().depth)+' м':''):fmt(state.length)+' × '+fmt(state.width)+' м'
   tip.textContent='Вращайте вид мышью или пальцем. Нажмите на постройку, чтобы приблизить.'
 }
 async function preview(){
   const current=++revision
   tip.removeAttribute('data-sp-error')
   const stale=()=>dead||layer!=='3d'||current!==revision
   async function still(version=revision){
     if(dead||layer!=='3d')return
     flat=true
     viewer?.destroy();viewer=null
     viewTools.hidden=true;scaleButtons(true,true)
     info.textContent='Общий вид'
     try{
       const {resortPerspective}=await import('./resortPerspective.js')
       if(dead||layer!=='3d'||version!==revision)return
       scene.innerHTML=resortPerspective(items,state,route.paths,route)
       tip.textContent='Интерактивный 3D-вид недоступен. Показан объёмный эскиз.'
     }catch{
       if(dead||layer!=='3d'||version!==revision)return
       layer='plan';paint();hint('Не удалось открыть 3D-вид. План сохранён.')
     }
   }
   if(flat)return still()
   try{
     if(!viewer){
       info.textContent='Готовим 3D-вид…';tip.textContent=''
       scaleButtons(true,true);viewTools.hidden=true
       const {mountResort3D}=await import('./resort3d.js')
       if(stale())return
       viewer=mountResort3D(scene,{onFocus:focused,onScale:scaleButtons,onError:()=>still()})
     }
     const key=focus.value
     focus.innerHTML='<option value="">Вся база</option>'+pick.innerHTML
     viewTools.hidden=false
     focused(items.some(i=>i.id===key)?key:'')
     viewer.update(items,state,route.paths,route)
   }catch(error){
     if(stale())return
     console.warn('3D-вид базы недоступен.',error)
     still()
   }
 }
 function paint(){
   const {vw,vh}=viewSize(state)
   const view=layer==='3d'
   find('.sp-path-options').hidden=layer==='piles'||items.length<2
   scroll.hidden=find('.sp-panel').hidden=view
   scene.hidden=!view
   panel.classList.toggle('sp-viewing',view)
   scroll.parentElement.style.setProperty('--sp-aspect',clamp(vw/vh,1.1,1.8))
   field('length').value=state.length
   field('width').value=state.width
   button('size').querySelector('span').textContent=fmt(state.length)+' × '+fmt(state.width)+' м'
   button('size').setAttribute('aria-expanded',String(!find('.sp-dim').hidden))
   button('undo').disabled=!last
   for(const b of panel.querySelectorAll('[data-sp-layer]'))b.setAttribute('aria-pressed',String(b.dataset.spLayer===layer))
   if(view){preview();return}
   revision++
   viewer?.pause()
   viewTools.hidden=true
   map.innerHTML=sitePlanSVG(items,state,layer==='piles',route.paths,route)
   scaleButtons(zoom<=1,zoom>=4)
   highlight()
 }
 function size(factor=1){
   const ratio=factor/zoom
   const x=(scroll.scrollLeft+scroll.clientWidth/2)*ratio-scroll.clientWidth/2
   const y=(scroll.scrollTop+scroll.clientHeight/2)*ratio-scroll.clientHeight/2
   zoom=factor
   map.style.width=map.style.height=zoom*100+'%'
   scroll.scrollLeft=x;scroll.scrollTop=y
   if(layer!=='3d')scaleButtons(zoom<=1,zoom>=4)
 }
 function locate(){
   if(!active||zoom===1)return
   const box=active.getBoundingClientRect(),frame=scroll.getBoundingClientRect()
   scroll.scrollLeft+=box.x+box.width/2-frame.x-frame.width/2
   scroll.scrollTop+=box.y+box.height/2-frame.y-frame.height/2
 }
 function commit(next,undo=false,redraw=true){
   if(JSON.stringify(next)===JSON.stringify(state)){if(layer!=='3d')highlight();return}
   last=undo?null:state
   state=next
   // The quote recomputes routes and returns them via setWalkway before paint.
   change(structuredClone(state))
   if(redraw||layer==='plan')paint()
   else{
     active.setAttribute('transform','translate('+state.positions[id].x+' '+state.positions[id].y+')')
     highlight()
   }
   button('undo').disabled=!last
   prevKey=JSON.stringify([items,state])
 }
 function check(point){
   const p={...point,id,...extent(selected(),point.rotation)}
   if(!number(p.x,0,limit)||!number(p.y,0,limit)||round(p.x+p.w)>state.length||round(p.y+p.h)>state.width)
     return 'Объект выходит за границу участка.'
   if(!clear(p,footprints(items,state.positions)))return 'Здания пересекаются. Выберите свободное место.'
   return ''
 }
 function place(point){
   if(!selected())return
   const conflict=check(point)
   if(conflict){
     fields(state.positions[id])
     active.setAttribute('transform','translate('+state.positions[id].x+' '+state.positions[id].y+')')
     active.classList.remove('sp-conflict')
     hint(conflict)
     return
   }
   const redraw=point.rotation!==state.positions[id].rotation
   commit({...state,positions:{...state.positions,[id]:point}},false,redraw)
 }
 function rotate(){
   if(!selected())return
   const p=state.positions[id],rotation=(p.rotation+90)%360
   const {w,h}=extent(selected(),rotation)
   const x=round(clamp(p.x+(h-w)/2,0,state.length-w))
   const y=round(clamp(p.y+(w-h)/2,0,state.width-h))
   place({x,y,rotation})
 }
 function setDimensions(){
   const L=round(field('length').valueAsNumber),W=round(field('width').valueAsNumber)
   if(!number(L,8,limit)||!number(W,8,limit)){hint('Допустимые размеры участка — от 8 до '+limit+' м.');return}
   const updated=normalizeLayout(items,{...state,length:L,width:W})
   if(updated.length!==L||updated.width!==W){
     const rearranged=normalizeLayout(items,{length:L,width:W})
     if(rearranged.length!==L||rearranged.width!==W){hint('Не хватает места для выбранных объектов. Увеличьте участок.');return}
     commit(rearranged)
     hint('Чтобы уложиться в границы, объекты расставлены заново.')
   }else commit(updated)
   find('.sp-dim').hidden=true
   button('size').setAttribute('aria-expanded','false')
   size()
 }
 function expand(){
   const buttonEl=button('expand')
   const toggle=open=>{
     buttonEl.title=open?'Свернуть план':'Открыть на весь экран'
     buttonEl.setAttribute('aria-label',buttonEl.title)
     buttonEl.innerHTML=icon(open?'close':'expand')
   }
   if(dialog.open){dialog.close();return}
   document.body.appendChild(dialog)
   dialog.appendChild(panel)
   toggle(true)
   dialog.onclose=()=>{
     if(!dead){
       root.appendChild(panel)
       toggle(false)
       buttonEl.focus({preventScroll:true})
     }
     dialog.remove()
   }
   dialog.showModal()
   buttonEl.focus({preventScroll:true})
 }
 function stopDrag(){
   if(!drag)return
   const capture=drag.pointer
   drag=null
   active.classList.remove('sp-dragging','sp-conflict')
   if(map.hasPointerCapture(capture))map.releasePointerCapture(capture)
 }
 const coords=(e,inverse)=>new DOMPoint(e.clientX,e.clientY).matrixTransform(inverse)
 // Некоторые мобильные движки игнорируют touch-action на внутренних элементах SVG.
 // Блокируем прокрутку только там, где пользователь взялся за строение.
 map.addEventListener('touchstart',e=>{
   if(e.target.closest('[data-site-id]')&&e.cancelable)e.preventDefault()
 },{passive:false})
 map.onpointerdown=e=>{
   const node=e.target.closest('[data-site-id]')
   if(!node||drag||e.button!==0)return
   e.preventDefault()
   id=node.dataset.siteId
   highlight()
   const inverse=map.firstElementChild.getScreenCTM().inverse()
   drag={pointer:e.pointerId,inverse,origin:coords(e,inverse),point:state.positions[id]}
   active.classList.add('sp-dragging')
   map.setPointerCapture(e.pointerId)
   scroll.focus({preventScroll:true})
 }
 function moving(e){
   const point=coords(e,drag.inverse),start=state.positions[id]
   const {w,h}=extent(selected(),start.rotation)
   const x=round(clamp(start.x+point.x-drag.origin.x,0,state.length-w))
   const y=round(clamp(start.y+point.y-drag.origin.y,0,state.width-h))
   const p=drag.point={x,y,rotation:start.rotation}
   const conflict=check(p)
   active.setAttribute('transform','translate('+x+' '+y+')')
   active.classList.toggle('sp-conflict',!!conflict)
   fields(p);hint(conflict)
 }
 map.onpointermove=e=>{if(e.pointerId===drag?.pointer)moving(e)}
 map.onpointerup=e=>{
   if(e.pointerId!==drag?.pointer)return
   moving(e)
   const point=drag.point
   stopDrag()
   place(point)
 }
 map.onlostpointercapture=map.onpointercancel=e=>{
   if(e.pointerId!==drag?.pointer)return
   stopDrag();paint()
 }
 scroll.onkeydown=e=>{
   if(!selected()||drag)return
   const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
   if(e.key===' '){e.preventDefault();rotate();return}
   if(!delta)return
   e.preventDefault()
   const step=e.shiftKey?1:.1,p=state.positions[id]
   place({...p,x:round(p.x+step*delta[0]),y:round(p.y+step*delta[1])})
 }
 panel.onclick=e=>{
   const b=e.target.closest('button')
   if(!b||b.disabled||drag)return
   e.stopPropagation()
   if(b.dataset.spLayer){
     if(layer===b.dataset.spLayer)return
     layer=b.dataset.spLayer
     paint()
     if(layer!=='3d')locate()
     return
   }
   if(layer==='3d'){
     switch(b.dataset.spTool){
       case 'left':viewer?.turn(.32);return
       case 'right':viewer?.turn(-.32);return
       case 'overview':viewer?.fly('');return
       case 'add':viewer?.zoom(1.3);return
       case 'subtract':viewer?.zoom(1/1.3);return
     }
   }
   switch(b.dataset.spTool){
     case 'rotate':rotate();break
     case 'reset':commit(normalizeLayout(items,{length:state.length,width:state.width}));size();break
     case 'undo':if(last)commit(last,true);break
     case 'apply':setDimensions();break
     case 'size':{
       const row=find('.sp-dim')
       row.hidden=!row.hidden
       b.setAttribute('aria-expanded',String(!row.hidden))
       if(!row.hidden){field('length').value=state.length;field('width').value=state.width;field('length').focus({preventScroll:true})}
       break
     }
     case 'expand':expand();break
     case 'add':size(Math.min(4,zoom+.5));break
     case 'subtract':size(Math.max(1,zoom-.5));break
   }
 }
 panel.oninput=e=>e.stopPropagation()
 panel.onchange=e=>{
   e.stopPropagation()
   if([pathCheck,pathMaterial,pathSize].includes(e.target)){
     changeWalkway({enabled:pathCheck.checked,material:pathMaterial.value,width:Number(pathSize.value)})
     return
   }
   if(e.target===focus){viewer?.fly(focus.value);return}
   if(e.target===pick){id=pick.value;highlight();locate();return}
   if(['x','y'].includes(e.target.dataset.spField)){
     place({...state.positions[id],x:round(field('x').valueAsNumber),y:round(field('y').valueAsNumber)})
     locate()
   }
 }
 panel.onkeydown=e=>{
   if(e.key!=='Enter'||!e.target.matches('input'))return
   e.preventDefault()
   if(e.target.closest('.sp-dim'))setDimensions()
   else e.target.blur()
 }
 size()
 return {
   setWalkway,
   update(nextItems,layout,walkway){
     if(dead)return
     const next=normalizeLayout(nextItems,layout),key=JSON.stringify([nextItems,next])
     const differentWalk=setWalkway(walkway)
     if(key===prevKey){if(differentWalk)paint();return}
     stopDrag()
     if(items.length&&nextItems.length===items.length+1){
       const added=nextItems.find(newItem=>!items.some(item=>item.id===newItem.id))
       if(added)id=added.id
     }
     prevKey=key;items=nextItems;state=next;last=null
     if(!selected())id=items[0]?.id||null
     pick.innerHTML=items.map((item,k)=>'<option value="'+esc(item.id)+'">'+esc(labelOf(item,k))+'</option>').join('')
     paint()
   },
   destroy(){
     dead=true
     viewer?.destroy()
     stopDrag()
     dialog.close();dialog.remove();panel.remove()
   }
 }
}
