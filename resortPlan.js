// Схематичный вид сверху. Здания и тропы подстраиваются под выбранный состав базы.
let drawingNumber=0
export function resortPlan(studios,family){
 const total=studios+family
 if(!Number.isInteger(studios)||!Number.isInteger(family)||studios<0||family<0||total<1||total>30)throw new RangeError('Выберите от 1 до 30 домов.')
 const id='sms-park-'+(++drawingNumber)+'-'
 const r=n=>Math.round(n*10)/10
 const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const group=(x,y,s,body)=>`<g transform="translate(${r(x)} ${r(y)}) scale(${s.toFixed(3)})">${body}</g>`
 const use=(key,x=0,y=0,s=1)=>`<use href="#${id+key}" transform="translate(${r(x)} ${r(y)}) scale(${s.toFixed(2)})"/>`
 const path=(d,fill,attr='')=>`<path d="${d}" fill="${fill}" ${attr}/>`
 const paint=k=>'url(#'+id+k+')'
 const line=(d,stroke,w)=>path(d,'none',`stroke="${stroke}" stroke-width="${r(w)}" stroke-linecap="round" stroke-linejoin="round"`)
 const rect=(x,y,width,height,fill)=>`<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}"/>`
 const oval=(x,y,rx,ry,c)=>`<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(rx)}" ry="${r(ry)}" fill="${c}"/>`
 const grad=(key,colors,axis='x2="0" y2="1"')=>`<linearGradient id="${id+key}" ${axis}>${many(colors.length,j=>`<stop offset="${j/(colors.length-1)}" stop-color="${colors[j]}"/>`)}</linearGradient>`
 const haze=(k,c,o)=>`<radialGradient id="${id+k}"><stop stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`
 // Лес и река не меняются при выборе другого количества домов.
 const seeded=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function cabin(big){
  const depth=big?66:33
  const side=`<g transform="matrix(1 .61 0 1 ${-depth} ${-depth*.61})">
   ${rect(0,-39,depth,43,'#343c40')}
   ${rect(2,-37,depth-4,36,paint('wood'))}
   ${many(depth/3-1,k=>line('M'+(k*3+3)+' -36v35','#9a6849',.7))}
   ${rect(5,-32,depth-10,14,'#273236')}${rect(6,-31,depth-12,11,paint('sky'))}
   ${many(big?3:1,k=>rect(5+(k+1)*(depth-10)/(big?4:2),-31,1,13,'#273236'))}
   ${rect(4,-20,depth-8,1.3,'#454e52')}
  </g>`
  const facade=`<g transform="matrix(1 -.36 0 1 0 0)">
   ${rect(0,-40,88,41,'#292e31')}${rect(3,-36,82,35,paint('window'))}
   ${rect(4,-35,7,33,'#f8deb4')}
   ${rect(50,-34,19,32,'#f7d398')}
   ${path('M4 -2v-6l7-1 2-4 3 2 4-2v11M51 -2v-8l2-2h10l4 4v6','#af8965')}
   ${path('M4 -33h17L4 -16zm28 0h8L12 -3h-6zm33 0h13L50 -5h-9z','#fff','opacity=".18"')}
   ${many(5,j=>rect([13,27,42,58,74][j],-36,1.6,36,'#2d363a'))}
   ${rect(26,-36,5,36,'#bc8358')}${rect(28,-25,1.6,6,'#ffe5ac')}
   ${rect(74,-37,13,37,paint('wood'))}
   ${many(5,j=>line('M'+(75+2.6*j)+' -35v34','#996442',.8))}
   ${rect(79,-27,3,8,'#3b3430')}${rect(79,-25,3,4,'#ffe7ae')}
   ${rect(0,-39,88,3.8,'#1b262f')}
  </g>`
  const roof=`<g transform="matrix(1 -.36 -1 -.61 0 -47.91)">
    ${rect(-3,-3,94,depth+6,paint(big?'roof':'charcoal'))}
    ${many(12,k=>line('M'+(k*8)+' -3v'+(depth+6),'#6b777c',.85))}
    ${line('M-3 -3v'+(depth+6)+'h94','#a7b2b1',1.2)}
    ${line('M-3 -3h94v'+(depth+6),'#343f44',1.4)}
   </g>
   <g transform="matrix(1 -.36 0 1 0 0)">${rect(0,-45,94,6.2,'#262d32')}</g>
   ${path(`M0 -45l-${depth+6} -${(depth+6)*.61}v6.2l${depth+6} ${(depth+6)*.61}z`,'#464f52')}`
  const deck=`<g transform="matrix(1 -.36 1 .61 0 0)">
    ${rect(0,0,88,33,paint('deck'))}
    ${many(10,k=>line('M0 '+(k*3+3)+'h88','#ad7951',.62))}
    ${rect(9,33,26,8,'#c4926e')}
    ${line('M9 35h26 M9 38h26','#73543f',1)}
    ${oval(61,14,24,10,'#946144')}
   </g>
   ${path('M33 20l9 -3v3l-9 4z M68 7.5l53 -19v4l-53 19z','#7b593f')}
   ${path('M0 0l33 20v4L0 4z M50 22l26 -9v2l-26 9z','#977055')}
   ${many(2,k=>group(47+25*k,-10-9*k,1,`
     ${path('M0 -9l13 -4v8l6 4v3l-12 4-7-4z','#93714c')}
     ${path('M0 -10l12 -4 2 1v7L2 -2 0 -3z','#f4e3ba')}
     ${path('M2 -9l12 -4v7L2 -2z','#c8ae8a')}
     ${path('M2 -2l12 -4 6 4-12 4z','#fff2d6')}
     ${path('M8 2l12 -4v3L8 5z','#dab085')}`))}
   ${rect(74,-8,2,6,'#5e5449')}${oval(75,-8,5.5,2.7,'#fff0ce')}`
  return `<g id="${id+(big?'dacha':'studio')}">
   ${oval(53,-7,119,50,paint('shadow'))}
   ${path('M0 0L86 -63l72 37v11l-96 34L30 25z','#304438','opacity=".15"')}
   ${side+facade+roof+deck}
  </g>`
 }
 function pine(index,light,base,dark){
  const rand=seeded(109+index)
  const branches=many(4,k=>{
   const dx=16-2.6*k,dy=12+10*k
   const x=r(dx*(1.1-.22*rand())), y=r(dx*(1.03-.13*rand()))
   const j=r((rand()-.5)*2)
   return `<g transform="translate(${j} ${-dy})">
    ${path(`M0 -21L${y} -2 9 -3 12 1 3 4 0 6 -${x} 0 -10 -3 -${x} -3z`,dark)}
    ${path(`M0 -21L${r(y*.38)} -4 1 -6 0 -1 -4 -3 -7 0 -${x} -3z`,base)}
    ${path(`M0 -21L-6 -4 -9 -6 -${x} -3z`,light)}
   </g>`
  })
  return `<g id="${id}pine${index}">
    ${oval(9,1,24,10,paint('shadow'))}
    ${path('M-3 1l41 -10L7 6z','#354d3a','opacity=".17"')}
    ${rect(-1.6,-14,3.2,15,'#695749')}${branches}
  </g>`
 }
 const defs=`<defs>
  ${grad('grass',['#bed3a9','#dfebc9','#c9deac'],'x1="0" y1="0" x2=".42" y2="1"')}
  ${grad('water',['#a1cfbf','#6bb8ad','#539a99','#498c93'],'x1="0" y1=".5" x2=".92" y2=".6"')}
  ${grad('wood',['#835c44','#d59f65','#c68853'])}
  ${grad('window',['#726d5e','#f8c785','#d8965a'])}
  ${grad('sky',['#558082','#acc2b2'])}
  ${grad('roof',['#3e4b54','#5e696d'],'x2="1" y2=".2"')}
  ${grad('charcoal',['#283538','#455457'],'x2="1" y2=".2"')}
  ${grad('deck',['#91674e','#ddb380','#e0b279'])}
  ${haze('shadow','#203934',.55)}${haze('moss','#689355',.34)}${haze('meadow','#f9f6be',.58)}
  ${pine(0,'#83a77b','#54855f','#326751')}
  ${pine(1,'#58a185','#357963','#23534b')}
  ${pine(2,'#a8bd68','#7b9d56','#507843')}
  <g id="${id}bush">
   ${oval(1,1,14,7,paint('shadow'))}
   ${oval(1,-2,10,5,'#68864f')}${oval(-1,-5,9,5,'#95b064')}${oval(-4,-7,5,3,'#b7c975')}
  </g>
  <g id="${id}rock">
   ${oval(1,1,8,4,'#86a593')}${path('M-6 0l2-4 7-1 4 5-6 3z','#a8aba0')}${path('M-6 0l2-4 7-1 2 2-5 3z','#e6e5d4')}
  </g>
  <g id="${id}lamp">
   ${oval(2,0,6,3,paint('shadow'))}
   ${rect(-1.35,-10,2.7,10,'#48524a')}${rect(-1.2,-9,2.4,3.8,'#fff2bb')}
  </g>
  <g id="${id}grass">
   ${path('M0 0l-6-4 5 1-1-5 3 6 5-4-3 6z','#81a764')}
   ${oval(8,3,1.4,1.1,'#fffae3')}${oval(6,0,1.2,1.3,'#fffae3')}
  </g>
  ${cabin(false)+cabin(true)}
 </defs>`
 function landscape(){
  const rand=seeded(457)
  const lawn=rect(0,0,760,460,paint('grass'))+
    many(46,k=>oval(rand()*700,rand()*460,45+rand()*120,25+rand()*40,paint(k%2?'meadow':'moss')))+
    many(65,k=>use(k%3?'grass':'bush',rand()*655,rand()*460,.3+rand()*.45))
  const shore=y=>r(693+24*Math.cos(y/54)+3*Math.sin(y/17))
  const bank='M'+shore(-20)+' -20'+many(50,k=>'L'+shore(k*10-10)+' '+(k*10-10))
  const river=path(bank+' H780 V-20Z',paint('water'))+line(bank,'#a7c397',35)+line(bank,'#e1ddc2',22)+line(bank,'#b3dacc',11)+line(bank,'#d7f0e2',2)
  const ripples=many(6,k=>`<path d="${bank}" fill="none" transform="translate(${k*14+12} ${k%2?7:-6})" stroke="#dcf6ec" stroke-width="${r(1+rand()*1.5)}" stroke-dasharray="${r(rand()*12+8)} ${r(rand()*14+4)} ${r(rand()*57+8)} 18" opacity="${r(rand()*.35+.2)}"/>`)
  const stones=many(36,k=>{
   const y=k*13+rand()*11, x=shore(y)+rand()*11-10
   return use('rock',x,y,.35+rand()*.74)+use('rock',x+rand()*14,y+6,.16+rand()*.51)
  })
  return lawn+river+ripples+stones
 }
 const rowCount=total<3?1:total<=6?2:total<=12?3:total<=20?4:5
 const maxCols=Math.ceil(total/rowCount)
 const cell=591/maxCols, step=391/rowCount
 const scale=Math.min(cell/211,step/175,2.05)
 const rowSizes=Array.from({length:rowCount},(_,i)=>Math.round((i+1)*total/rowCount)-Math.round(i*total/rowCount))
 const roadWidth=Math.min(16,12*scale)
 const layers=[]
 const ground=(x,y,s,k)=>layers.push({y,body:use(k,x,y,s)})
 const rand=seeded(727)
 const fir=(x,y,s)=>ground(x,y,s,'pine'+Math.floor(rand()*3))
 function grove(x,y,s){
  fir(x+7*s,y-6*s,s)
  fir(x-9*s,y+2*s,s*(.42+.42*rand()))
  ground(x+7*s,y+6*s,s*.82,'bush')
 }
 for(let k=0;k<37;k++){
  const x=k*18+rand()*15
  grove(x,rand()*47+2,.65+rand()*.57)
  if(x>620)continue
  if(k%2===0)grove(x,463+rand()*39,.58+rand()*.6)
 }
 const spine=y=>r(636+16*Math.cos(y/54))
 for(let i=0;i<18;i++){
  const y=20+26*i+rand()*9
  grove(spine(y)+27,y,.45+rand()*.5)
  if(i<14||total===3)grove(rand()*12-1,y,.43+rand()*.54)
 }
 let index=0,roads='M660 -15'
 for(let i=0;i<13;i++)roads+='L'+spine(i*40)+' '+i*40
 let paths=''
 for(let row=0;row<rowCount;row++){
  const size=rowSizes[row]
  const top=30+row*step, mid=top+step*.415
  const roadY=r(top+step*.884)
  const left=323-cell*(size-1)/2+((row%2?1:-1)*7)
  const start=r(row===rowCount-1?-20:left)
  const roadX=spine(roadY)
  const bend=step*.135*(row%2===0?1:-1)
  roads+=`M${start} ${roadY}c${r((roadX-start)/3)} ${r(bend)} ${r((roadX-start)*.65)} ${r(-bend)} ${roadX-start} 0`
  for(let col=0;col<size;col++){
   const x=r(left+col*cell)
   const big= Math.round((index+1)*family/total)!==Math.round(index*family/total)
   const y=r(mid+step*.06*Math.sin((col+.5)*Math.PI*2/size+row))
   const key=big?'dacha':'studio'
   const ox=x-(big?27.5:44)*scale, oy=y+(big?44:34)*scale
   const doorX=r(ox+57*scale), doorY=r(oy+10*scale)
   layers.push({y:y+step*.094,body:`<g data-lodge="${key}">${use(key,ox,oy,scale)}</g>`})
   const t=Math.max(0,(doorX-start)/(roadX-start)),dy=3*bend*t*(1-t)*(1-2*t)
   paths+=`M${doorX} ${doorY}q${r(2*scale)} ${r(11*scale)} ${r(12*scale)} ${r(roadY+dy-doorY)}`
   ground(doorX+23*scale,doorY+14*scale,scale,'lamp')
   grove(x+cell*(.33+rand()*.07),y-step*.16,scale*(.74+rand()*.61))
   grove(x-cell*(.34+rand()*.08),y+step*.239,scale*(.54+rand()*.59))
   ground(x+cell*.352,y+step*.22,scale*(.53+rand()*.38),'bush')
   ground(x-cell*.18,y+step*.24,scale*.79,'grass')
   if(size<maxCols&&col===0)grove(x-cell*.78,y+step*.105,scale*1.3)
   if(size<maxCols&&col===size-1)grove(x+cell*.8,y+step*.081,scale*1.32)
   index++
  }
 }
 const walks=(color,w)=>line(roads,color,roadWidth*w)+line(paths,color,roadWidth*.69*w)
 const paved=walks('#bdc598',1.45)+walks('#dfcfaa',1.22)+walks('#f9efce',1)
 layers.sort((a,b)=>a.y-b.y)
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 460" role="img" aria-label="Схема базы отдыха. Гостевых домов — ${studios}, дач — ${family}.">
 ${defs+landscape()+paved+layers.map(item=>item.body).join('')}
 </svg>`
}
