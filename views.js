import {shape} from './rates.js'
import {isCabin} from './cabins.js'
import {cabinPlan} from './cabinPlan.js'
import {fmt} from './domain.js'

const dec=v=>Number(v.toFixed(3))
const path=(d,fill,color='none',sw=1,opacity=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+color+'" stroke-width="'+sw+'" stroke-linejoin="round" opacity="'+opacity+'"/>'
const rect=(x,y,w,h,fill,c='none',s=0,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+s+'"/>'
const label=(x,y,t,size=15,c='#34434b',angle=0)=>'<text transform="translate('+x+' '+y+') rotate('+angle+')" text-anchor="middle" fill="'+c+'" font-size="'+size+'" font-weight="600">'+t+'</text>'
function gradient(id,colors,angle=false){
 return '<linearGradient id="'+id+'" x1="0%" y1="0%" x2="'+(angle?100:0)+'%" y2="100%">'+colors.map((c,i)=>'<stop offset="'+dec(i/(colors.length-1))+'" stop-color="'+c+'"/>').join('')+'</linearGradient>'
}
const palettes={
 cedar:['#bc7444','#da9761','#e6a976','#ba7341','#edb277','#cc8555','#754429'],
 gray:['#393f46','#50565e','#434953','#494e52','#545a60','#3c4248','#25292c'],
 ash:['#ddc6a9','#f3e5cd','#ebd9c0','#d3c4b1','#f5e7cc','#e6d6c1','#aa927b']
}
// Parallel projection. All geometry is in metres, measured from the front left corner.
export function houseView(h,id='house'){
 if(h.model==='sauna')return cabinPlan(h,id)
 const {length:L,width:D}=shape(h),T=h.depth
 const faces=palettes[h.finish]
 const light='#edf1f3',metal='#232a32',dark='#111820',border='#3e454b'
 const xAxis=[.92,.337],yAxis=[.66,-.48]
 const pos=([x,y,z=0])=>[xAxis[0]*x+yAxis[0]*y,xAxis[1]*x+yAxis[1]*y-z]
 const floor=-.24,roof=3.12
 const top=-D*.48-roof-.34,bottom=L*.337+.48*T+.94
 const scale=Math.min(690/(L*.92+(D+T)*.66+.85),407/(bottom-top))
 const X=390-scale*(L*.92+(D-T)*.66)/2,Y=232-scale*(top+bottom)/2
 const P=v=>pos(v).map((p,i)=>dec(p*scale+(i?Y:X)))
 const project=v=>P(v).join(' ')
 let s=''
 const poly=(ps,f,c,w=.42,o=1)=>{s+=path('M'+ps.map(project).join('L')+'Z',f,c,w,o)}
 const line=(a,b,c,w=.55,o=1)=>{s+=path('M'+project(a)+'L'+project(b),'none',c,w,o)}
 const wall=(x,y,z,w,H,f,side=false,c,wid,o)=>{
   const a=side?0:w,b=side?w:0
   poly([[x,y,z],[x+a,y+b,z],[x+a,y+b,z+H],[x,y,z+H]],f,c,wid,o)
 }
 const flat=(x,y,z,w,dep,f,c,wd,o)=>poly([[x,y,z],[x+w,y,z],[x+w,y+dep,z],[x,y+dep,z]],f,c,wd,o)
 const box=(x,y,z,w,d,height,f,r,t)=>{
   wall(x+w,y,z,d,height,r,true);wall(x,y,z,w,height,f);flat(x,y,z+height,w,d,t)
 }
 const paint=k=>'url(#'+id+k+')'
 const def=gradient(id+'sky',['#e8eef0','#f9faf9','#e2e8e8'])+gradient(id+'glazing',['#536f80','#a4bdc8','#71909e','#314953','#243439'])+gradient(id+'inside',['#2c363c','#4f5552','#a69277'])+gradient(id+'shadow',['#162431','#454e54'],true)+gradient(id+'sun',['#fff5ce','#ffc276','#945f40'])
 s='<svg viewBox="0 0 780 460" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Объёмный эскиз модульного дома, '+fmt(L)+' на '+fmt(D)+' метров"><defs>'+def+'</defs>'+rect(0,0,780,460,paint('sky'))
 s+='<g transform="'+(h.mirror?'translate(780 0) scale(-1 1)':'translate(0 0)')+'">'
 for(let i=-16;i<=32;i++){
   line([i,-25,floor],[i,32,floor],'#8798a0',.6,.15)
   line([-25,i,floor],[32,i,floor],'#8798a0',.6,.15)
 }
 // Cast shadow, ground contact and entrance slabs
 poly([[-.17,-.04,floor],[L,-.2,floor],[L+2.55,1.35,floor],[L+2.55,D+1.6,floor],[1.7,D+1.6,floor],[-.17,D,floor]],paint('shadow'),'none',0,.17)
 for(let i=4;i>=1;i--)flat(-i*.08,-T-.08*i,floor,L+.19*i,D+T+.18*i,'#1b2a34','none',0,.055)
 for(let j=0;j<4;j++)box(L-1.89,-T-.65-j*.61,floor,1.35,.49,.038,'#a5afb4','#84919b','#d1d7d9')
 box(.08,.08,-.22,L-.16,D-.16,.48,dark,'#111820','#1e282f')
 box(0,0,.17,L,D,2.77,metal,dark,metal)
 for(const side of [true,false]){
   const len=side?D:L
   const N=Math.round((len-.28)/.13),step=(len-.28)/N
   for(let j=0;j<N;j++){
     const a=.14+step*j
     wall(side?L:a,side?a:0,.29,step,2.55,faces[(j*31+Math.floor(j/4)*3)%6],side,faces[6],.55)
   }
   if(side)wall(L,0,.26,D,2.61,'#122436',true,'none',0,.29)
   wall(side?L:0,0,2.53,len,.3,'#151c25',side,'none',0,.24)
 }
 // Floor-to-ceiling glazing with mullions, recess, sill, curtains and reflected tree line.
 function glass(side,x,w,z,H,N,door=false){
   const f=(a,b,c,d,p,o=1)=>wall(side?L:x+a,side?x+a:0,z+b,c,d,p,side,'none',0,o)
   const point=(a,b)=>side?[L,x+a,z+b]:[x+a,0,z+b]
   f(-.09,-.09,w+.18,H+.19,metal); f(-.03,-.05,w+.06,H+.1,dark)
   for(let j=0;j<N;j++){
     const a=j*w/N+.04,ww=w/N-.08
     f(a,.05,ww,H-.1,door?paint('inside'):paint('glazing'))
     if(!door){
       const trees=[]
       for(let p=0;p<=10;p++){
         const k=(j*10+p)*13
         trees.push(point(a+p*ww/10,H*(.28+Math.sin(k)*.07+Math.sin(k/9)*.06+((p+j)%2)*.08)))
       }
       poly([point(a,.06),...trees,point(a+ww,.06)],'#203e47','none',0,.44)
       for(let q=0;q<5;q++)f(a+.02+q*.029,.055,.022,H-.11,'#e7d8bc',.21-q*.03)
       poly([point(a,.6*H),point(a+ww,.93*H),point(a+ww,.75*H),point(a,.39*H)],'#fff','none',0,.08)
     }
     line(point(a,.04),point(a,H-.03),'#c4d2d7',.96,.68)
     line(point(a,.04),point(a+ww,.04),'#a6b0b4',1,.67)
   }
   if(door){f(w-.19,.76,.045,.58,'#ddd7be');f(w-.16,.76,.02,.58,metal)}
 }
 glass(true,D*.22,D*.54,h.panorama?.48:1.04,h.panorama?1.89:1.34,D>4?3:2)
 const bay=L-2.37,large=h.panorama
 const spans=L>8?2:1
 for(let j=0;j<spans;j++)glass(false,.43+j*bay/spans,bay/spans-.62,large?.32:.99,large?2.16:1.39,Math.max(1,Math.round((bay/spans-.6)/1.07)))
 wall(L-2.17,0,.22,1.89,2.61,'#222b32')
 for(let j=0;j<19;j++)wall(L-2.15+j*.097,0,.22,.025,2.55,'#363f46')
 glass(false,L-1.72,1.01,.26,2.24,1,true)
 for(const a of [L-2.03,L-.47]){
   wall(a,0,1.68,.112,.32,'#141a21')
   wall(a,0,1.72,.112,.035,'#ffe9b0')
   poly([[a,0,1.68],[a+.11,0,1.68],[a+.26,0,1.23],[a-.13,0,1.23]],paint('sun'),'none',0,.23)
 }
 box(-.17,-.22,2.79,L+.34,D+.37,.25,'#232a30','#121b21','#4b535b')
 flat(.01,.01,3.05,L-.02,D-.03,'#353f46')
 for(let j=0;j<L;j+=.36)line([j,.04,3.06],[j,D-.03,3.06],'#616970',.86)
 box(-.18,-.22,3.049,L+.36,.08,.066,metal,dark,'#80888e')
 box(L+.11,-.21,3.05,.075,D+.37,.064,dark,dark,'#687782')
 const tx=T?0:L-2.06,tw=T?L:1.66,td=T||.72
 box(tx,-td,.006,tw,td,.205,'#6e5240','#453c36','#cca47c')
 for(let j=.1;j<td;j+=.105)line([tx,-j,.215],[tx+tw,-j,.215],'#835f45',.54)
 for(let j=0;j<2;j++)box(L-2.01,-td-.5+j*.25,-.2,1.6,.25,.135*(j+1),'#725640','#594331','#cca47c')
 if(T){
   // Bench with a timber table and a square planter.
   box(.46,-1.03,.22,1.5,.51,.28,metal,border,'#323d45')
   box(.44,-1.05,.5,1.54,.55,.12,'#c7c4b4','#b1ab99','#f1ebe2')
   box(.44,-.58,.62,1.55,.13,.4,'#e7e0d1','#bfb6a4','#fff4df')
   box(2.24,-1.1,.22,.57,.46,.32,metal,dark,'#ac825b')
   if(T>1.8)box(.8,-2.16,.22,.9,.57,.29,border,dark,'#d7c4ae')
   const a=L-2.64
   if(a>3.1){
     box(a,-.88,.22,.43,.43,.49,'#787f82','#475358','#263332')
     for(let j=0;j<30;j++){
       const w=.41*Math.cos(j*2.7),v=Math.sin(j*4.3)*.35
       poly([[a+.19,-.64,.66],[a+.26,-.59,.66],[a+.22+w,-.66+v,1.42-.8*Math.abs(w)]],['#517052','#374d41','#6d905b'][j%3])
     }
   }
 }
 return s+'</g></svg>'
}

// Conceptual room layout. Clear dimensions, wall thickness and load paths need factory drawings.
export function planView(h,id='floor'){
 if(isCabin(h.model))return cabinPlan(h,id)
 const m=shape(h),W=m.length,D=m.width,T=h.depth,B=m.beds
 const k=Math.min(597/W,340/(D+T)),x=390-W*k/2,y=232-(D+T)*k/2
 const ink='#293742',thin='#86929a',oak='#e7d4be',warm='#f7eddf',accent='#ec5915'
 let s='<svg viewBox="0 0 780 460" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Пример плана, '+m.title+', '+fmt(m.total)+' м²"><defs><pattern id="'+id+'grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 18V0H18" stroke="#e0e6ea" stroke-width="1" fill="none"/></pattern></defs>'+rect(0,0,780,460,'#f8fafb')+rect(0,0,780,460,'url(#'+id+'grid)')
 s+='<g font-family="Inter, Arial, sans-serif">'
 const text=(a,b,t,size=16,c=ink)=>label(x+(h.mirror?W-a:a)*k,y+b*k,t,size,c)
 const group='<g transform="translate('+(h.mirror?x+W*k:x)+' '+y+') scale('+(h.mirror?-k:k)+' '+k+')">'
 s+=group
 const line=(a,b,c,d,stroke=ink,sw=.075)=>{s+=path('M'+a+' '+b+'L'+c+' '+d,'none',stroke,sw)}
 function r(a,b,w,g,f,stroke=thin,l=.023,radius=.05){s+=rect(a,b,w,g,f,stroke,l,radius)}
 const door=(a,b,w,down=false)=>{
   const u=down?w:-w
   line(a,b,a+w,b,warm,.165);line(a,b,a,b+u,ink,.04)
   s+=path('M'+a+' '+(b+u)+'a'+w+' '+w+' 0 0 '+(down?0:1)+' '+w+' '+(-u),'none',thin,.019)
 }
 const window=(a,b,w)=>{line(a,b,a+w,b,'#677f91',.145);line(a,b,a+w,b,'#c4e6f4',.09)}
 const bath=h.model!=='office',bathW=W<=7?1.66:1.88,bathD=B?Math.min(D*.42,2.1):1.47
 const roomD=Math.min(D*.49,2.9)
 r(0,0,W,D,warm,ink,.115,0)
 if(T){
   r(0,D+.07,W,T-.07,'#e7c39e','#af805b',.05,0)
   for(let j=.24;j<T;j+=.18)line(0,D+j,W,D+j,'#ce9e71',.02)
   r(.36,D+.38,1.46,.61,'#f9f2da','#98785e')
   r(.41,D+.45,.66,.48,'#fff9ed','#b39b7b')
   r(1.11,D+.45,.66,.48,'#fff9ed','#b39b7b')
   r(W-1.6,D+.33,1.19,.74,'#faefdb','#9d8b72')
 }
 if(B){
   const rw=(W-bathW-(B===1?1.05:0))/B
   for(let j=0;j<B;j++){
     const a=rw*j
     r(a,0,rw,roomD,'#f4e3ce',ink,.085,0)
     window(a+.35,0,Math.min(rw-.7,1.52))
     door(a+rw-.93,roomD,.77)
     const ww=Math.min(rw-1.18,1.55)
     r(a+.24,.23,ww,roomD*.63,'#fffdfa')
     r(a+.24,.65,ww,roomD*.63-.42,'#d7c6ae')
     for(let q=0;q<2;q++)r(a+.3+q*(ww-.05)/2,.29,(ww-.19)/2,.29,'white')
     r(a+rw-.56,.14,.42,roomD*.38,oak)
   }
 }
 if(bath){
   const A=W-bathW
   r(A,0,bathW,bathD,'#d5e5ed',ink,.08,0)
   r(W-.87,.12,.74,.77,'#f0f8fc')
   line(W-.87,.12,W-.13,.89,thin,.016)
   line(W-.87,.89,W-.13,.12,thin,.016)
   r(A+.14,.12,.47,.59,'#fff',thin,.025,.18)
   door(A+.14,bathD,.72,true)
   const ks=B?roomD+.13:.3
   r(.16,ks,.52,D-ks-.31,oak)
   r(.2,ks+.1,.44,.49,'white')
   r(.2,ks+.83,.44,.43,'#69757c')
   r(W-.62,D-1.7,.45,1.47,oak)
   if(W>6){
     r(1.55,roomD+.46,1.14,.72,'#e9d1ac')
     for(const a of [1.71,2.22])for(const b of [roomD+.08,roomD+1.23])r(a,b,.36,.33,'#fdfcf8')
   }
   if(!B){
     r(1.24,.19,1.72,.88,'#d6c6b5')
     r(1.36,.27,.68,.65,'#fbf8f3')
     r(2.12,.27,.68,.65,'#fbf8f3')
     window(1.27,0,1.65)
   }
 }else{
   r(.18,.22,1.73,.63,oak);r(.37,.37,.71,.12,ink)
   r(.77,.93,.53,.45,'#bec9d0')
   r(W-.69,.18,.47,.99,oak)
 }
 window(.29,D,h.panorama?W-2.51:Math.min(1.46,W-2.51))
 door(W-1.78,D,.9)
 s+='</g>'
 if(B){
   const rw=(W-bathW-(B===1?1.05:0))/B
   for(let j=0;j<B;j++)s+=text((j+.46)*rw,roomD*.89,'Спальня'+(B>1?' '+(j+1):''),Math.min(16,k*rw/6.1))
 }
 s+=text(W*.49,B?roomD+(D-roomD)*.64:D*.66,B?'Кухня-гостиная':bath?'Студия':'Кабинет',Math.min(18,k*W/15))
 if(bath)s+=text(W-bathW/2,bathD-.23,'С/у',14)
 if(T)s+=text(W/2,D+T*.57,'Терраса '+fmt(m.deck)+' м²',Math.min(16,W*k/21))
 const arrowX=x+(h.mirror?1.33:W-1.33)*k
 s+=path('M'+arrowX+' '+(y+D*k+5)+'l-7 11h14Z',accent)
 const rule=(a,b,l,t,rotate=0)=>'<g transform="translate('+a+' '+b+') rotate('+rotate+')">'+path('M0 -7v14 M0 0h'+l+'m0 -7v14','none',thin,1)+label(l/2,-8,t,17)+'</g>'
 s+=rule(x,y-20,W*k,fmt(W)+' м')+rule(x-23,y+D*k,D*k,fmt(D)+' м',-90)
 if(T)s+=rule(x+W*k+24,y+T*k+D*k,T*k,fmt(T)+' м',-90)
 return s+'</g></svg>'
}
