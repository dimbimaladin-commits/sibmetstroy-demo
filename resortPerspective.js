import {cabins} from './cabins.js'
import {sitePose,pathWidth} from './resortPaths.js'

// Аксонометрия для печати и устройств без WebGL. Размеры всех плоскостей
// и ширина дорожек задаются в метрах до проекции на экран.
let sequence=0
const round=n=>Math.round(n*1000)/1000
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const rect=(x,y,w,h,c)=>`<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" fill="${c}"/>`
const oval=(x,y,w,h,c)=>`<ellipse cx="${round(x)}" cy="${round(y)}" rx="${round(w)}" ry="${round(h)}" fill="${c}"/>`
const path=(d,c)=>`<path d="${d}" fill="${c}"/>`
const line=(d,c,w,attrs='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${round(w)}" stroke-linejoin="round" stroke-linecap="round" ${attrs}/>`
const matrix=(u,v,o,art)=>`<g transform="matrix(${[...u,...v,...o].map(round).join(' ')})">${art}</g>`
const pair=p=>p.map(round).join(' ')
const poly=(points,c)=>path('M'+points.map(pair).join('L')+'Z',c)
const seeded=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const ink='#1c272c',steel='#3e4c51',oak='#c58a56',birch='#f9ebce',gold='#ffd585'
const X=[Math.cos(.51),-Math.sin(.51)*Math.sin(.656)]
const Z=[Math.sin(.51), Math.cos(.51)*Math.sin(.656)]
const down=[0,Math.cos(.656)]
const project=(x,z,h=0)=>[x*X[0]+z*Z[0],x*X[1]+z*Z[1]-h*down[1]]

function palette(id,paint){
 const gradient=(key,colors,axis='x2="0" y2="1"')=>`<linearGradient id="${id+key}" ${axis}>`+
   many(colors.length,i=>`<stop offset="${i/(colors.length-1)}" stop-color="${colors[i]}"/>`)+'</linearGradient>'
 const haze=(key,c,o)=>`<radialGradient id="${id+key}"><stop stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`
 const symbol=(k,art)=>`<g id="${id+k}">${art}</g>`
 const pine=(n,shadow,base,tips)=>{
   const rand=seeded(n+419)
   const branches=many(6,j=>{
     const x=round((15-j*1.94)*(.93+rand()*.21)),y=round((15-j*1.94)*(.93+rand()*.21))
     return `<g transform="translate(${round(rand()*1.8-.9)} ${-12-j*7.5})">`+
       path(`M0 -20L${y} -4 9 -5 ${y} 0 3 3 1 5 -${x} 0 -${round(.75*x)} -2 -${x} -4Z`,shadow)+
       path(`M0 -20L${round(.48*y)} -4 2 -6 0 1 -3 -2 -${round(.7*x)} 0 -${round(.6*x)} -3 -${x} -4Z`,base)+
       path(`M0 -20L-${round(.44*x)} -4 -${round(.51*x)} -6 -${x} -4Z`,tips)+'</g>'
   })
   return symbol('fir'+n,oval(4,0,22,9,paint('shade'))+rect(-1.3,-17,2.6,17,'#735340')+branches)
 }
 return gradient('grass',['#a0bf91','#dde8b8','#bfd59c'],'x2=".2" y2="1"')+
   gradient('river',['#9bcebe','#65aca9','#519597','#7fb7a8'],'x2="1" y2=".1"')+
   gradient('roof',['#38454b','#637277'],'x2=".85" y2=".4"')+
   gradient('timber',['#895c42','#e7b781','#d19961'])+
   gradient('cedar',['#855637','#dba06a','#c48855'])+
   gradient('gray',['#343d42','#747b79','#576062'])+
   gradient('ash',['#998979','#e8d4b8','#d6ba99'])+
   gradient('glass',['#647f82','#d2d7bf','#ffd68f','#c18751'])+
   haze('shade','#223e38',.53)+haze('light','#fff8c5',.62)+haze('leaf','#53905b',.34)+
   pine(0,'#2e5e4d','#4b8260','#80a870')+pine(1,'#214f4a','#387c66','#67a685')+
   pine(2,'#507448','#779950','#a4bc6a')+
   symbol('shrub',oval(3,0,17,7,paint('shade'))+oval(0,-3,11,6,'#5d7c49')+
     oval(-2,-6,9,6,'#91a958')+oval(-5,-8,5,3,'#b9ca72'))+
   symbol('rock',oval(2,0,8,4,'#759d91')+path('M-6 0l2-4 7-1 4 5-6 3z','#a8aba0')+
     path('M-6 0l2-4 7-1 2 2-5 3z','#f0ead4'))+
   symbol('flowers',path('M0 0l-6-4 5 1-1-5 3 6 5-4-3 6z','#81a764')+
     oval(8,3,1.4,1.1,'#fffae3')+oval(6,0,1.2,1.3,'#fffae3'))
}

// Одинаковые слои для текстуры земли и векторного эскиза. Размеры в метрах.
// Швы досок идут поперёк маршрута, камень привязан к координатам участка,
// чтобы кладка и гравий не прерывались на поворотах и развилках.
export function walkwaySurface(paths,{width=pathWidth,material='wood'}={}){
 const face=width-.075,layers=[[width+.09,'#3b422861']]
 const size=.8,blocks=[],stones=[]
 if(material==='gravel'){
   layers.push([width,'#a39375'],[face,'#e7d8ba'])
   const rand=seeded(8354),tones=['#c9b797','#b3a28c','#fffae7','#f7edd3','#d0bfa1']
   for(let i=0;i<148;i++){
     const r=.012+rand()*.026
     stones.push([rand()*size,rand()*size,r,r*(.5+rand()*.47),tones[i%tones.length]])
   }
 }else if(material==='pavers'){
   layers.push([width,'#5f6a70'],[face,'#697277'])
   const tones=['#b6bfc1','#a2adb3','#c1c6c6','#aab5ba','#adb7ba','#9eaaae','#b5bbbd','#a9b3b5']
   for(let row=0;row<4;row++)for(let col=0;col<2+row%2;col++){
     const x=col*.4-row%2*.2+.012,y=row*.2+.012
     blocks.push([x,y,.376,.176,tones[2*row+col%2]],[x,y,.376,.02,'#d7dcdb'])
   }
 }else{
   // На углу одна доска перекрывает весь стык. Поперечные полосы
   // рисуем непрозрачными, чтобы швы не пересекались на ответвлениях.
   const across=[]
   for(const points of paths)for(let i=1;i<points.length;i++){
     const a=points[i-1],b=points[i]
     if(a.y!==b.y)continue
     const end=Math.sign(b.x-a.x)*face/2
     across.push([{x:a.x-(i>1?end:0),y:a.y},{x:b.x+(i<points.length-1?end:0),y:b.y}])
   }
   blocks.push([0,0,size,size,'#895d39'])
   const tones=['#e3b77f','#d7a672','#c8915f','#dcad74']
   for(let j=0;j<4;j++){
     const y=j*.2+.022
     blocks.push([0,y,size,.178,tones[j]],[0,y,size,.022,'#f5d399'])
     stones.push([.2+j*.125,y+.073,.18,.012,'#8e532b33'],[.64-j*.14,y+.132,.14,.01,'#fbe4b150'])
   }
   const turn=([x,y,w,h,tint])=>[y,x,h,w,tint]
   layers.push([width,'#805839'],[face,{size,blocks,stones}])
   if(across.length)layers.push([face,{size,blocks:blocks.map(turn),stones:stones.map(turn)},across])
   return layers
 }
 layers.push([face,{size,blocks,stones}])
 return layers
}

export function resortPerspective(items,layout,paths=[],options={}){
 const id='sms-view-'+(++sequence)+'-',paint=key=>'url(#'+id+key+')'
 const use=(key,x,y,s=1)=>`<use href="#${id+key}" transform="translate(${pair([x,y])}) scale(${round(s)})"/>`
 const {length:L,width:W}=layout
 const objects=items.map((item,k)=>{
   const p=layout.positions[item.id],pose=sitePose(item,p)
   return {item,p,pose,k,y:project(pose.cx,pose.cz)[1]}
 })
 const top=Math.min(project(L,0)[1],...objects.map(({item,p,pose})=>
   project(p.x+pose.w,p.y,item.model==='sauna'?4.3:3.2)[1]))
 const bottom=project(0,W)[1],span=project(L,W)[0]
 const scale=Math.min(860/span,530/(bottom-top))
 const origin=[465-span*scale/2,300-(top+bottom)*scale/2]
 let defs=palette(id,paint),walks='',shadows='',art=''
 const land=landscape(L,W,scale,origin,paint,use)
 if(paths.length){
   const route=lines=>lines.map(points=>points.map(({x,y},i)=>(i?'L':'M')+pair([x,y])).join('')).join('')
   const all=route(paths)
   walks=matrix(X,Z,[0,0],walkwaySurface(paths,options).map(([w,fill,subset],i)=>{
     let color=fill
     if(typeof fill!=='string'){
       const {size,blocks,stones}=fill,key='path'+i
       defs+='<pattern id="'+id+key+'" patternUnits="userSpaceOnUse" width="'+size+'" height="'+size+'">'+
         blocks.map(b=>rect(...b)).join('')+stones.map(s=>oval(...s)).join('')+'</pattern>'
       color=paint(key)
     }
     return '<path d="'+(subset?route(subset):all)+'" fill="none" stroke="'+color+'" stroke-width="'+round(w)+'" stroke-linecap="butt" stroke-linejoin="miter"/>'
   }).join(''))
 }
 const cache=new Map()
 objects.sort((a,b)=>a.y-b.y)
 for(const {item,p,pose,k} of objects){
   const {w,h,rotation}=pose
   const x=p.x,z=p.y,d=item.model==='grill'?1.1:1.75
   const shadow=[[x,z],[x+d,z-d*.6],[x+w+d,z-d*.6],[x+w+d,z+h-d*.6],[x+w,z+h],[x,z+h]]
   shadows+=poly(shadow.map(([u,v])=>project(u,v)),'#2c493637')+
     matrix(X,Z,[0,0],oval(x+w/2,z+h/2,w*.93,h*.9,paint('shade')))
   const key=JSON.stringify([item.model,rotation,item.depth,item.mirror,item.finish,item.panorama,item.points])
   if(!cache.has(key)){
     const name='module'+cache.size
     cache.set(key,name)
     defs+='<g id="'+id+name+'">'+moduleArt(item,rotation,paint)+'</g>'
   }
   const [u,v]=project(pose.x,pose.z)
   const shift=item.mirror?[[1,0],[0,1],[-1,0],[0,-1]][rotation/90]:[0,0]
   const [dx,dy]=project(shift[0]*item.length,shift[1]*item.length)
   const title=cabins[item.model]?.title??'Гриль-бокс'
   art+='<g><title>№ '+(k+1)+' · '+title+'</title>'+use(cache.get(key),u+dx,v+dy)+'</g>'
 }
 const scene=matrix([scale,0],[0,scale],origin,walks+shadows+art)
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600" role="img" aria-label="Общий вид базы отдыха. Построек на участке — ${items.length}."><defs>${defs}</defs>${land+scene}</svg>`
}

// Фасад, окна и дверь в локальных координатах стены. Зеркальность
// применяется ко всему модулю одним преобразованием ниже.
function wall(item,side,paint){
 const {model,length:L,width:D,finish,panorama}=item
 const grill=model==='grill',sauna=model==='sauna',compact=model==='m16',bedroom=model==='m30'
 const front=side==='front',w=front||side==='back'?L:D,h=grill?2.16:2.49
 const siding=front||grill
 let art=rect(0,0,w,h,siding?paint(grill?'cedar':finish):steel)
 const count=siding?17:Math.round(w/.22)
 const seams=many(count-1,j=>siding?'M0 '+round(h*(j+1)/count)+'H'+w:'M'+round(w*(j+1)/count)+' 0V'+h)
 art+=line(seams,siding&&finish!=='gray'?'#86593b':ink,.023,'opacity=".58"')
 function window(x,width,lo,hi,door=false){
   const left=x-width/2,top=h-hi,height=hi-lo
   art+=rect(left,top,width,height,ink)+rect(left+.066,top+.066,width-.132,height-.132,paint('glass'))
   if(width>1.3){
     art+=rect(left+.07,top+.07,.14,height-.14,birch)+rect(x-.03,top,.06,height,ink)
     if(height>1.5)art+=rect(x+.045,top+.08,.18,height-.16,'#e1ba86')
   }
   art+=poly([[left+.075,top+.07],[x,top+.07],[left+.075,top+height*.56]],'#ffffff54')
   if(door){
     art+=rect(left+width-.17,top+height*.42,.056,.44,ink)
     for(const dx of [-.585,.636]){
       art+=rect(x+dx-.063,.49,.126,.31,ink)+rect(x+dx-.058,.64,.116,.13,gold)
     }
   }
 }
 if(grill){
   if(front){
     art+=rect(.09,.07,1.82,2.05,'#73695a')+rect(.11,.12,1.78,1.34,'#c7ae8b')+
       rect(.13,1.32,1.74,.72,'#394246')+rect(.11,1.25,1.78,.11,'#89908a')+
       rect(.17,1.39,.51,.61,oak)+rect(.72,1.39,.55,.61,ink)+rect(1.34,1.4,.48,.56,ink)+
       rect(.68,1.19,.67,.085,'#dc8445')+path('M.88 .11h.24L1.46 .6H.54Z',ink)+
       rect(.56,.59,.88,.08,steel)+rect(.65,.665,.7,.04,gold)+rect(1.52,.11,.14,1.07,steel)+
       rect(.12,.79,.43,.05,oak)+rect(.12,.51,.43,.05,oak)+rect(.12,.07,1.76,.04,gold)
     for(let j=0;j<3;j++)for(let k=0;k<3-j;k++)art+=oval(.84+.08*j+.16*k,1.88-.147*j,.072,.072,oak)
   }else if(side==='left')window(1,1.88,1.04,1.5)
 }else{
   const {entry,bath}=cabins[model]
   if(front){
     if(sauna)window(1.1,panorama?1.65:.98,panorama?.054:.876,panorama?2.23:2.127)
     else if(bedroom)window(3.84+(panorama?.845:.46),panorama?1.69:.92,panorama?.054:.876,panorama?2.23:2.127)
     else window(compact?1.54:2.68,compact?1.56:1.96,1.33,1.944)
     window(entry,.8,.006,2.23,true)
   }else if(side==='left'&&!sauna){
     const width=panorama?(bedroom?2.46:2.24):.98
     window((bedroom?2:.72)+width/2,width,panorama?.054:.876,panorama?2.23:2.127)
   }else if(side==='right'){
     if(sauna)window(1.23,.84,1.498,1.943)
     else window(.635,.55,1.551,2.126)
   }else if(side==='back'&&!sauna)window(bath[0]-.815,.95,1.081,1.601)
 }
 return art+rect(0,0,.115,h,ink)+rect(w-.115,0,.115,h,ink)+rect(0,h-.045,w,.045,ink)
}

function chimney([x,y],size,height){
 const r=size,top=y-height*down[1]
 return oval(x,y,r*1.95,r*.85,ink)+rect(x-r,top,2*r,y-top,ink)+
   rect(x-r*.72,top,r*.36,y-top,'#748282')+
   rect(x-r*1.15,top+r,2.3*r,.03,'#8e9b9e')+
   poly([[x-1.72*r,top],[x,top-r*1.15],[x+1.72*r,top]],steel)+
   oval(x,top,1.72*r,.34*r,ink)
}

function moduleArt(item,rotation,paint){
 const {length:L,width:D,depth:T,mirror,model}=item
 const [c,s]=[[1,0],[0,1],[-1,0],[0,-1]][rotation/90]
 const U=project(mirror?-c:c,mirror?-s:s),V=project(-s,c)
 const point=(u,v,h=0)=>[U[0]*u+V[0]*v,U[1]*u+V[1]*v-h*down[1]]
 const grill=model==='grill',sauna=model==='sauna',cover=model==='m30'&&T>0
 const floor=grill?.072:.434,top=floor+(grill?2.16:2.49),roof=grill?2.3:3.105
 const front=V[1]>0,right=U[1]>0,x=right?L:0,z=front?D:0
 const edge=(length,depth,h,t,side,face)=>matrix(V,down,point(right?length:0,0,h),rect(0,0,depth,t,side))+
   matrix(U,down,point(0,front?depth:0,h),rect(0,0,length,t,face))
 let base='',deck='',details=''
 if(!grill){
   for(const p of item.points){
     const [a,b]=point(Math.min(L-.1,Math.max(.1,p.x)),Math.min(D+T-.1,Math.max(.1,p.y)))
     base+=rect(a-.068,b-.22,.136,.22,ink)
   }
   base+=edge(L,D+T,floor,.217,ink,front&&T?'#946042':ink)
   if(T){
     const boards=many(Math.floor(T/.16),i=>'M0 '+round(.15+i*.16)+'H'+L)
     const a=sauna?1.126:1.324,b=D+T*.495
     deck=matrix(U,V,point(0,D,floor),rect(0,0,L,T,paint('timber'))+line(boards,'#985f3e',.02)+
       oval(a,T*.48,1.14,.55,paint('shade'))+oval(a-.73,T*.48,.44,.47,paint('shade'))+
       oval(a+.73,T*.48,.44,.47,paint('shade')))
     for(const sign of [-1,1]){
       const u=a+sign*.734
       details+=matrix(U,down,point(u-.29,b-.29,floor+.92),rect(0,0,.58,.7,'#b08260')+rect(.04,.04,.5,.5,birch))+
         matrix(U,V,point(u-.29,b-.29,floor+.36),rect(0,0,.58,.58,birch))+
         matrix(U,down,point(u-.29,b+.29,floor+.36),rect(0,0,.58,.12,'#d7ad82')+
           rect(.01,.12,.05,.24,steel)+rect(.52,.12,.05,.24,steel))
     }
     const [tx,ty]=point(a,b+.1,floor+.45)
     details+=rect(tx-.045,ty,.09,.36,ink)+oval(tx,ty,.26,.159,birch)
     if(sauna){
       const logs=many(6,j=>many(6-j,i=>{
         const x=(i-(5-j)/2)*.14,y=-.07-j*.12
         return oval(x,y,.074,.074,'#734327')+oval(x,y,.055,.055,(i+j)%2?'#dca064':'#eec58a')
       }))
       details+=matrix(U,down,point(4.657,D+.45,floor+.075),rect(-.43,0,.86,.075,ink)+logs)
     }
     if(L>4){
       const [px,py]=point(L-.47,D+.44,floor+.42)
       details+=oval(px+.1,py+.32,.37,.19,paint('shade'))+rect(px-.185,py,.37,.33,'#8c7865')+oval(px,py-.08,.215,.23,'#52733e')+
         oval(px-.08,py-.18,.15,.15,'#88a355')
     }
     if(cover)for(const u of [.115,3.376,L-.115]){
       const [a,b]=point(u,D+T-.111,top)
       details+=rect(a-.065,b,.13,(top-floor)*down[1],oak)+rect(a-.06,b,.047,(top-floor)*down[1],birch)
     }
   }
 }
 const walls=matrix(V,down,point(x,0,top),wall(item,right?'right':'left',paint))+
   matrix(U,down,point(0,z,top),wall(item,front?'front':'back',paint))
 const depth=D+(cover?T:0),folds=Math.round(L/.35)
 const seams=many(folds-1,i=>'M'+round((i+1)*L/folds)+' 0V'+depth)
 const cap=edge(L,depth,roof,roof-top,steel,ink)+matrix(U,V,point(0,0,roof),
   rect(0,0,L,depth,paint('roof'))+line(seams,'#2a373f',.034)+
   line('M0 '+depth+'V0H'+L,'#9babab',.046)+line('M0 '+depth+'H'+L+'V0',ink,.054))
 const vents=sauna?chimney(point(4,1.459,roof),.133,1.06):
   grill?chimney(point(1,.44,roof),.1,.61)+chimney(point(1.617,.222,roof),.087,.51):''
 return base+deck+(front?walls+details:details+walls)+cap+vents
}

function landscape(L,W,scale,origin,paint,use){
 const rand=seeded(436)
 const screen=(x,z)=>project(x,z).map((v,k)=>origin[k]+v*scale)
 const unit=32/scale,edge=z=>L+unit*(1.55+.28*Math.sin(z/unit*.99)+.12*Math.cos(z/unit*2.7))
 const far=z=>edge(z)+unit*(4.4+.55*Math.cos(z/unit*.73))
 const shore=fn=>Array.from({length:161},(_,i)=>{
   const z=(i*.5-40)*unit
   return screen(fn(z),z)
 })
 const near=shore(edge),other=shore(far)
 let ground=rect(0,0,960,600,paint('grass'))+
   many(82,i=>oval(rand()*960,rand()*600,42+rand()*138,24+rand()*53,paint(i%2?'light':'leaf')))+
   many(190,()=>use('flowers',rand()*960,rand()*600,.25+rand()*.51))
 const water=poly([...near,...other.reverse()],paint('river'))
 const banks=[near,other].map(points=>'M'+points.map(pair).join('L')).join('')
 ground+=line(banks,'#a9c295',27)+line(banks,'#e5d7b6',18)+water+
   line(banks,'#b7daca',7)+line(banks,'#e6fbeb',1.8)
 for(let i=0;i<190;i++){
   const z=(rand()*47-15)*unit
   const [x,y]=screen(edge(z)+(rand()-.3)*unit*.46,z)
   const [u,v]=screen(edge(z)+(.33+rand()*3.17)*unit,z)
   const size=.25+rand()*.86,len=round(4+rand()*25),weight=.5+rand()*1.5
   if(x>-10&&x<970&&y>-10&&y<610)ground+=use('rock',x,y,size)
   if(u>-30&&u<960&&v>0&&v<605)ground+=line('M'+pair([u,v])+'l'+len+' -1','#d4f3e7',weight,'opacity=".57"')
 }
 // Оставляем всю поляну свободной. У ближней кромки проверяем также
 // вершину дерева, чтобы ветви не закрывали фасады и дорожки.
 const trees=[]
 for(let i=0;i<830;i++){
   const x=rand()*1040-40,y=rand()*748-20
   const a=(x-origin[0])/scale,b=(y-origin[1])/(scale*Math.sin(.656))
   const u=a*X[0]-b*Z[0],v=a*Z[0]+b*X[0]
   const s=.45+rand()*.98,dy=2.14*unit*s/Math.sin(.656)
   if(u>=edge(v)-.31*unit&&u<=far(v)+.15*unit)continue
   if(u+dy*Z[0]>-.4*unit&&u<L+.35*unit&&v>-.3*unit&&v-dy*X[0]<W+.3*unit)continue
   const tree=rand()>.21?'fir'+Math.floor(rand()*3):'shrub'
   if(x>-26&&x<986&&y>0&&y<600+68*s)trees.push({y,art:use(tree,x,y,s)})
 }
 trees.sort((a,b)=>a.y-b.y)
 return ground+trees.map(t=>t.art).join('')
}
