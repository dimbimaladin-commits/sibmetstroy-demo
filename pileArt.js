// Небольшие векторные иллюстрации для выбора грунта и конструкции сваи.
// Изолированные имена ресурсов позволяют показывать несколько форм на странице.
let serial=0
const n=x=>Math.round(x*10)/10
const times=(k,fn)=>Array.from({length:k},(_,i)=>fn(i)).join('')
const path=(d,fill,opacity=1)=>'<path d="'+d+'" fill="'+fill+'"'+(opacity===1?'':' opacity="'+opacity+'"')+'/>'
const line=(d,stroke,w=1,o=1)=>'<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+w+'" opacity="'+o+'" stroke-linecap="round" stroke-linejoin="round"/>'
const oval=(x,y,w,h,fill,opacity=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+fill+'" opacity="'+opacity+'"/>'
const group=(matrix,body)=>'<g transform="'+matrix+'">'+body+'</g>'
const grad=(id,colors,axis='')=>'<linearGradient id="'+id+'" '+axis+'>'+colors.map((c,i)=>{
 const [color,at]=c.split(':')
 return '<stop offset="'+(at||n(i*100/(colors.length-1))+'%')+'" stop-color="'+color+'"/>'
}).join('')+'</linearGradient>'
const down='x2="0" y2="1"'
function canvas(width,height){
 const id='sms-art-'+(++serial)+'-'
 const paint=key=>'url(#'+id+key+')'
 const svg=(defs,body)=>'<svg viewBox="0 0 '+width+' '+height+'" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><defs>'+
   '<radialGradient id="'+id+'shadow"><stop stop-color="#152433" stop-opacity=".33"/><stop offset="1" stop-color="#152433" stop-opacity="0"/></radialGradient>'+
   defs+'</defs>'+body+'</svg>'
 return {id,paint,svg}
}

const ground={
 sand:      ['#fbe19f','#e9ba68','#dca459','#bc8141','#986233','#75461d'],
 sandyLoam: ['#ebc48a','#c99660','#dfa564','#ad7144','#885533','#734026'],
 loam:      ['#b68857','#805137','#986842','#704428','#50321e','#321e14'],
 clay:      ['#e79260','#c3623c','#b85837','#914027','#7c3724','#61291d'],
 normal:    ['#bfcc73','#719349','#916636','#774624','#5b321e','#3d241b'],
 marsh:     ['#86abb2','#406c73','#795b40','#48382c','#3e2e25','#271d17'],
 rock:      ['#d5d4cb','#8f9597','#9ea2a1','#676f71','#52585e','#323d42']
}
const white='#fff6d8',soilInk='#2e1d0e'
const seeded=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)

// Камни задаются в экранных координатах. Верхняя грань обращена к свету.
function stone(x,y,w,h,c,flip=1){
 return group('translate('+x+' '+y+') scale('+n(w*.1)*flip+' '+n(h*.1)+')',
   oval(1,.3,11,2.4,'#221b11',.26)+
   path('M-10-2 -8-6 -3-9 5-10 9-5 10 0 2 2 -7 1Z',c)+
   path('M-10-2 -8-6 -3-9 5-10 1-5 -6-4Z',white,.41)+
   path('M1-5 5-10 9-5 10 0 2 2Z','#21252a',.26)+
   path('M-10-2 -6-4 1-5 2 2 -7 1Z','#231c18',.1))
}

function grass(x,y,w,h,reed=false){
 return group('translate('+x+' '+y+') scale('+n(w/10)+' '+n(h/10)+')',
   oval(0,0,9,1.3,'#24360e',.31)+
   path('M-4 0Q-5-3-10-6Q-5-6-2-2L-4-10Q-1-8 0-3Q2-8 6-10L2-1Q6-5 10-4L4 0Z','#45652a')+
   path('M-5 0 -7-5 -2-1 -1-8 1 0Q4-6 7-7L3 0Z','#7c9f39')+
   path('M-3 0 -9-4 -1 0 2-7 1 0 9-3 3 0Z','#b6c957')+
   (reed?line('M0 0 -3-14M2 0 3-10','#708737',.7)+line('M-3-14l.5 3M3-10l-.2 2','#845026',1.8):''))
}

// Трещины глины и сколы породы. У соседних многоугольников общие вершины.
function mosaic(rand,w,h,nx,ny,rock){
 const nodes=Array.from({length:ny+1},(_,y)=>Array.from({length:nx+1},(_,x)=>[
   n((x+(x&&x<nx?rand()*.64-.32:0))*w/nx),n((y+(y&&y<ny?rand()*.74-.37:0))*h/ny)
 ]))
 let body=''
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   const [a,b]=nodes[y].slice(x,x+2),[d,c]=nodes[y+1].slice(x,x+2)
   const mid=[n((a[0]+c[0])/2),n((b[1]+d[1])/2)]
   body+=path('M'+a+' '+b+' '+c+' '+d+'Z',rand()>.42?white:soilInk,n(rand()*.2))
   body+=path('M'+d+' '+a+' '+b+' '+mid+'Z',white,rock?.21:.07)
   body+=line('M'+a+' '+b+' '+c,rock?'#39404a':'#693323',rock?1.55:1,rock?.62:.5)
   if(rock||rand()<.48)body+=line('M'+d+' '+mid+' '+b,rock?'#535152':'#6c2c14',rock?.9:.75,.52)
 }
 return body
}

export function soilArt(key){
 if(!Object.hasOwn(ground,key))key='normal'
 const {id,paint,svg}=canvas(180,126)
 const [a,b,c,d,e,f]=ground[key],rand=seeded(245)
 const sand=key==='sand',marsh=key==='marsh',rock=key==='rock',clay=key==='clay'
 const loam=key==='loam',sandy=key==='sandyLoam',lawn=key==='normal'
 const defs=grad(id+'top',[a,b],'x2=".83" y2=".58"')+grad(id+'face',[c,d],down)+grad(id+'edge',[e,f],down)+
   '<pattern id="'+id+'grains" width="31" height="22" patternUnits="userSpaceOnUse">'+
     times(32,i=>{
       const r=n((.38+rand()**3*1.41)*(sand?.63:1))
       return oval(n(rand()*31),n(rand()*22),r,n(.81*r),i%3?soilInk:white,i%3?.26:.48)
     })+'</pattern>'
 const top='M0 0H100V100H0Z',side='M0 0H100V51H0Z'
 function face(right){
   let body=path(side,paint(right?'edge':'face'))
   if(rock)body+=mosaic(rand,100,51,5,3,true)
   else{
     const invert=right?'100 0) scale(-1 1)':'0 0)'
     body+=group('translate('+invert,
       path('M0 33Q17 29 34 36T72 37Q87 34 100 39V51H0Z',soilInk,clay?.21:.17)+
       path('M0 15Q18 19 34 16T67 20Q80 25 100 21V26C70 32 65 15 33 21Q19 23 0 17Z',white,sand?.29:.12))
     if(clay)body+=line('M19 0l6 9 -3 8 4 9m-4-9 -6 2M77 0l-4 13 6 8 -4 13 4 6M75 34l-7 3','#622911',1.2,.56)
     if(lawn||marsh||loam)body+=path('M0 0H100V13L91 9 84 9 77 17 58 13 31 16 21 11 0 12Z',f,.82)+
       times(9,()=>line('M'+n(3+rand()*92)+' 3l2 7 -3 6 2 '+n(3+rand()*13),white,.77,.34))
     if(lawn)body+=path('M0 0H100V4L88 8 54 5 17 7 0 4Z',right?'#436135':'#739243')
     if(marsh)body+=path('M0 0H100V8Q64 4 44 8T0 8Z',right?'#33646c':'#518189')
     if(sandy||loam)body+=times(10,i=>oval(n(5+rand()*89),n(9+rand()*34),n(1+rand()*2.5),n(.95+rand()*1.7),i%3?f:a,.65))
   }
   return body+path(side,paint('grains'),rock?.36:1)+line('M0 0H100',white,.91,.56)
 }
 let surface=path(top,paint('top'))
 if(sand||sandy)surface+=times(5,i=>group('translate(0 '+(6+18*i)+')',
    path('M0 5C22-6 43 14 67 6Q89-2 100 3V7C85 3 79 9 67 11C35 19 26 0 0 5',d,sand?.38:.23)+
    line('M0 4C24-6 44 13 67 5Q87-2 100 2',white,2,sand?.6:.24)))
 if(rock||clay)surface+=mosaic(rand,100,100,rock?5:4,rock?5:4,rock)
 surface+=path(top,paint('grains'),marsh?.13:rock?.43:sand?.62:1)
 if(marsh)surface+=path('M0 0H100V11Q88 6 66 16T43 40Q30 53 24 48Q16 50 21 69Q18 89 0 100Z','#6e8336')+
   path('M57 100Q72 89 66 81Q62 67 77 60T100 42V100Z','#71873a')+
   path('M0 58Q19 57 16 75L0 100ZM70 100Q87 88 85 77T100 61V100Z','#91ae48')
 let surfaceDetail=''
 if(sand)surfaceDetail=stone(120,46,5,3,'#c89456')+stone(111,47,3,2,'#b07945')+stone(60,33,3,2,'#d49558')
 if(rock)surfaceDetail=[[64,29,17,14],[96,28,21,17],[118,32,12,12],[43,38,19,14],[72,43,21,18],[127,47,19,14],[104,48,16,13],[89,54,10,8],[60,51,7,5],[41,45,5,5],[144,40,9,7]].map(([x,y,w,h],i)=>stone(x,y,w,h,['#9e9c91','#8b8d89','#a3acac','#6c767c'][i%4],i%2?1:-1)).join('')
 if(marsh)surfaceDetail=line('M44 43h17m6-4h18m2-7h14m-31 16h27m-20 4h8m21-15h25m-65-5h7','#c8ebdb',1.66,.86)+
   oval(85,42,6,2,'#748e35')+oval(94,41,4,1.4,'#9dac48')+
   [[77,26,12,15],[100,22,10,12],[49,35,13,16],[29,37,8,7],[140,42,11,16],[119,53,14,18],[102,60,8,7]].map(([x,y,w,h])=>grass(x,y,w,h,h>13)).join('')
 if(loam||sandy||lawn){
   const scatter=Array.from({length:lawn?37:loam?31:21},(_,i)=>{
     const x=6+rand()*88,z=7+rand()*86
     return {x:n(91+.81*x-.83*z),y:n(9+.31*x+.27*z),size:n((loam?5:3)+rand()*4),i}
   }).sort((u,v)=>u.y-v.y)
   for(const {x,y,size,i} of scatter){
     if(lawn||loam&&i%7===1)surfaceDetail+=grass(x,y,size,n(.7*size+rand()*3))
     else surfaceDetail+=stone(x,y,size,n(size*.65),[b,d,c][i%3],i%2?1:-1)
   }
 }
 return svg(defs,oval(93,92,88,31,paint('shadow'))+
   path('M8 87 90 125 178 95 161 75 84 62Z','#132b35',.08)+
   group('matrix(.81 .31 0 1 8 36)',face(false))+
   group('matrix(.83 -.27 0 1 89 67)',face(true))+
   group('matrix(.81 .31 -.83 .27 91 9)',surface)+surfaceDetail)
}

// Металлические поверхности. Одинаковая высота изображения нужна для сравнения
// наконечников в карточках. Иллюстрации условные и не задают рабочие размеры.
export function pileArt(type,secondBlade=false){
 const cast=type==='СВЛ',screw=type==='СВЛШ'
 const {id,paint,svg}=canvas(156,150)
 const steel=['#161e24','#47535c:8%','#8f9da7:22%','#505c64:39%','#27313a:57%','#10161d:87%','#36434d']
 const defs=grad(id+'steel',steel)+
   '<pattern id="'+id+'cast" width="12" height="9" patternUnits="userSpaceOnUse">'+
    path('M1 1h1v1H1zM7 3h1v1H7zM4 5h1v1H4zM10 8h1v1h-1z','#e5ecee',.17)+
    path('M2 2h1v1H2zM7 1h1v1H7zM5 7h1v1H5zM10 5h1v1h-1z','#010303',.25)+'</pattern>'+
   grad(id+'rim',['#5d6b73','#ced9dd:17%','#8a9ba8:38%','#465765:70%','#22313c'])+
   grad(id+'black',['#08101a','#26343e','#090e14'],down)+
   grad(id+'tip',['#7e919d','#596873:18%','#303b43:45%','#131b22:76%','#374651'],'x1="0" y1=".72" x2=".95" y2=".43"')+
   grad(id+'blade',['#4d606e','#b4c3cd:18%','#697e8b:38%','#3a4b59:54%','#263640:81%','#697a84'],'x1="0" y1=".34" x2="1" y2=".63"')+
   grad(id+'neck',['#41525c','#6a7d89:23%','#35434d:46%','#131b22:79%','#34424d'])+
   grad(id+'joint',['#1d2831','#bbc8cd:19%','#5e727f:41%','#24323c:78%','#637b88'])
 const rim='#dae6ea',black='#0c131a',blue='#869aa8'
 const body=end=>path('M56 11H100V'+end+'q-22 8-44 0Z',paint('steel'))+
   line('M57 12V'+end,'#84929e',1,.4)+line('M98 11V'+end,'#9babb0',.6,.28)+
   oval(78,11,22,6.6,paint('rim'))+oval(78,11,18,4.7,paint('black'))+
   line('M57 12Q62 17.5 77 17.5',rim,1,.76)
 const joint=y=>group('translate(0 '+y+')',
   path('M55-2Q78 5 101-2V2Q78 9 55 2Z',paint('joint'))+
   line('M55 2Q78 9 101 2',black,1.3)+line('M56-2Q78 5 100-2',blue,.85)+
   line('M57 0Q78 7 99 0',rim,2,.61).replace('<path ','<path stroke-dasharray="1 2.4" '))
 function flight(y,heavy=false){
   const cut=heavy?'M14-7C19 7 47 10 69 9Q85 8 100-4L139 2C113 27 21 29 14-7Z':'M14-7C17 3 35 6 55 5Q83 4 100-8L139 0C107 24 16 24 14-7Z'
   const edge=heavy?'M14-7C21 29 113 27 139 2L137 8C110 35 16 35 14-1Z':'M14-7C16 24 107 24 139 0L138 3C109 29 15 28 14-3Z'
   const outer=heavy?'M14-7C21 29 113 27 139 2':'M14-7C16 24 107 24 139 0'
   const rear=path('M14-7C10-33 113-35 140-13Q150-4 127 4L94 5Q110-12 80-16Q48-18 58-7L56 8Q15 12 14-7Z',paint('blade'))+
     path('M116-20Q155-9 138 2L113 2Q130-8 116-20Z',paint('tip'))+
     line('M15-8C15-28 91-31 125-20',rim,.95,.75)
   const front=path(edge,paint('black'))+path(cut,paint('blade'))+line(outer,paint('rim'),1.8)+
     path(heavy?'M99-5L139 2 137 8 99 0Z':'M100-8L139 0 138 3 100-5Z',paint('joint'))+
     line(heavy?'M100-5L139 2':'M100-8L139 0',rim,.85)+
     line('M19-2Q28 5 49 6',rim,.9,.8)
   return [rear,front].map(part=>group('translate(0 '+y+')'+(heavy?' translate(78 0) rotate(-8) scale(.93 1) translate(-78 0)':''),part))
 }
 let behind='',centre='',front=''
 if(screw){
   centre=body(46)+path('M55 43Q78 49 101 43L97 100Q96 117 78 143Q60 119 59 100Z',paint('neck'))+
    path('M59 99L78 143 73 111Z','#70838c')+path('M97 99L78 143 82 114Z',black,.72)+joint(42)
   for(let j=0;j<5;j++){
     const y=58+16*j,w=40-j*2-(j===4?8:0),s=w/40
     behind+=group('translate(78 '+y+') scale('+s+' 1)',
       path('M-40-5Q-36-17 18-12Q37-11 40 4L17 4Q13-6-40-5',paint('blade')))
     front+=group('translate(78 '+y+') scale('+s+' 1)',
       path('M-40-5Q-32 4 40 4L37 8Q-28 13-40-2Z',paint('black'))+
       path('M-40-5L-23-8Q-16 0 21-1L40 4Q-30 9-40-5Z',paint('blade'))+
       line('M-40-5Q-30 9 40 4',paint('rim'),1.4)+
       line('M-19-6Q-15-1 16-1',blue,1))
   }
 }else if(cast){
   const [rear,blade]=flight(89,true)
   behind=rear
   const casting='M53 51Q78 60 103 51L103 74C103 108 95 120 78 143C60 120 53 103 53 74Z'
   centre=body(53)+path(casting,paint('neck'))+
     path('M54 73Q60 118 78 143Q64 115 68 76Z',rim,.17)+
     path('M99 77Q93 117 78 143Q101 115 102 77Z',black,.48)+path(casting,paint('cast'))+
     joint(50)+path('M53 55Q78 65 103 55V64Q78 74 53 64Z',paint('joint'))+
     line('M53 64Q78 74 103 64','#101a21',1.8,.82)
   front=path('M53 70Q55 92 29 96Q78 112 112 88Q103 85 103 66Q96 88 77 91Q57 91 53 70Z',paint('joint'))+blade+
     path('M44 106Q85 100 105 85Q84 106 44 106Z',rim,.36)
 }else{
   const flights=secondBlade?[42,87]:[87]
   for(const y of flights){
     const [rear,blade]=flight(y)
     behind+=rear
     front+=blade+group('translate(0 '+y+')',line('M55 5Q83 4 100-8',black,4.4)+
       line('M55 5Q83 4 100-8',paint('rim'),3.3).replace('<path ','<path stroke-dasharray="1 2.5" '))
   }
   centre=body(99)+path('M56 98Q78 106 100 98L78 143Z',paint('tip'))+
     path('M56 98L68 102 78 143Z',blue,.88)+path('M68 102L86 102 78 143Z','#303e47')+
     path('M86 102L100 98 78 143Z',black)+line('M68 102L78 142',rim,1,.48)
 }
 return svg(defs,oval(80,143,41,5,paint('shadow'))+behind+centre+front)
}
