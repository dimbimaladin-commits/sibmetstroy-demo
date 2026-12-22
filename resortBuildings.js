import * as T from './zabory-i-navesy/three.js'
import {cabins} from './cabins.js'

// Наружные модели для общего вида. Координаты в метрах от заднего левого
// угла, фасад обращён к +Z. Размещение и вращение задаёт редактор участка.
const pi=Math.PI,ink='#151c20',trim='#252c31',steel='#3e484e',iron='#667177',
 oak='#bf8553',pine='#e3b783',cream='#f1e4d3',ash='#a88465',amber='#ffce83'
const facade={cedar:'#d89b64',gray:'#596064',ash:'#e3ccb1'}
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))

// Одни и те же материалы для всей базы. Верхняя полоска атласа белая,
// поэтому доски и неокрашенный металл можно рисовать одним проходом.
const pixels=new Map()
function materials(){
 let state=7235
 const rand=()=>((state=(state*16807)%2147483647)/2147483647)
 function texture(key,width,height,pixel){
   if(!pixels.has(key)){
     const data=new Uint8Array(width*height*4)
     for(let j=0,k=0;j<height;j++)for(let i=0;i<width;i++){
       const rgba=pixel(i,j)
       for(const c of rgba)data[k++]=clamp(Math.round(c),0,255)
     }
     pixels.set(key,data)
   }
   const t=new T.DataTexture(pixels.get(key),width,height)
   t.colorSpace=T.SRGBColorSpace
   t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
   t.wrapS=T.RepeatWrapping;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true
   return t
 }
 const planks=texture('timber',512,256,(x,y)=>{
   if(y>=224)return [255,255,255,255]
   const a=x*2*pi/512,k=Math.sin(a*2.5+.2)*38
   const warp=8*Math.exp(-k*k/27)*Math.sin(y*.13+Math.cos(a*2))
   const v=y+Math.sin(2*a+y*.1)+.46*Math.cos(a*6+y*.08)+warp
   const grain=243+6*Math.sin(v*.46)+6*Math.cos(v*1.9)+8*Math.sin(v*3.1)+16*(rand()-.5)-Math.abs(warp)*2.1
   return [grain,grain,grain,255]
 })
 // В полупрозрачном остеклении видны кроны на фоне неба и обстановка за окном.
 const crowns=Array.from({length:36},(_,i)=>({x:i*7.2+rand()*2,h:33+rand()*83,w:3+rand()*22}))
 const reflection=texture('sky',256,128,(x,y)=>{
   let shade=0
   for(const c of crowns){
     const u=Math.min(Math.abs(x-c.x),256-Math.abs(x-c.x))
     if(y<c.h&&u<c.w*(1-y/c.h)*(.6+rand()*.45)+.5)shade=Math.max(shade,c.h)
   }
   if(shade)return [33+shade*.17,57+shade*.15,50+shade*.18,140]
   const a=y/128
   return [188-85*a,206-63*a,213-39*a,118+64*a]
 })
 const halo=texture('halo',64,64,(x,y)=>{
   const d=((x-31.5)**2+(y-31.5)**2)/1024
   return [255,255,255,255*Math.max(0,1-Math.sqrt(d))**2]
 })
 return {
   shell:new T.MeshPhongMaterial({map:planks,vertexColors:true,shininess:16,specular:0x151819}),
   windows:new T.MeshPhongMaterial({map:reflection,transparent:true,opacity:.93,depthWrite:false,shininess:85,specular:0xc2d6e0}),
   glow:new T.MeshBasicMaterial({map:halo,vertexColors:true,transparent:true,depthWrite:false})
 }
}

// Группируем все детали в три индексированные сетки, без отдельного
// вызова рендера для каждого шва, наличника и элемента мебели.
function assembly(){
 const batch=()=>({p:[],n:[],uv:[],rgb:[],idx:[]})
 const buffers={shell:batch(),windows:batch(),glow:batch()}
 const transform=new T.Matrix4(),normal=new T.Matrix3(),point=new T.Vector3(),rgb=new T.Color()
 const quaternion=new T.Quaternion(),euler=new T.Euler(),scale=new T.Vector3()
 let localMatrix=new T.Matrix4(),board=0
 const cube=new T.BoxGeometry(),pane=new T.PlaneGeometry(),cylinders=new Map()
 function local(x,y,z,angle,fn){
   const prev=localMatrix
   localMatrix=prev.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x,y,z))
   fn()
   localMatrix=prev
 }
 function add(key,shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,timber=false,alpha=1){
   const b=buffers[key],{position,normal:ns,uv}=shape.attributes,first=b.p.length/3
   quaternion.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
   transform.compose(point.set(x,y,z),quaternion,scale.set(w,h,d)).premultiply(localMatrix)
   normal.getNormalMatrix(transform)
   rgb.set(color)
   const start=timber?(++board*.107)%.735:0
   for(let i=0;i<position.count;i++){
     point.fromBufferAttribute(position,i).applyMatrix4(transform)
     b.p.push(point.x,point.y,point.z)
     point.fromBufferAttribute(ns,i).applyNormalMatrix(normal)
     b.n.push(point.x,point.y,point.z)
     if(key==='glow')b.rgb.push(rgb.r,rgb.g,rgb.b,Math.abs(alpha))
     else if(key==='shell')b.rgb.push(rgb.r,rgb.g,rgb.b)
     if(key==='windows')b.uv.push((x+(uv.getX(i)-.5)*w)/5.7,uv.getY(i))
     else if(key==='glow'&&alpha<0)b.uv.push(uv.getX(i),uv.getY(i))
     else if(key==='glow')b.uv.push(.5,.5)
     else if(timber)b.uv.push(uv.getX(i)*w*.36+start,start+uv.getY(i)*.111)
     else b.uv.push(.5,.94)
   }
   for(const i of shape.index.array)b.idx.push(first+i)
 }
 const box=(...args)=>add('shell',cube,...args)
 const wood=(c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>box(c,x,y,z,w,h,d,rx,ry,rz,true)
 const glass=(x,y,z,w,h)=>add('windows',pane,'white',x,y,z,w,h,1)
 const light=(c,x,y,z,w,h,alpha=1)=>add('glow',pane,c,x,y,z,w,h,1,0,0,0,false,alpha)
 const halo=(c,x,y,z,w,h,alpha)=>light(c,x,y,z,w,h,-alpha)
 const cylinder=(c,x,y,z,r,h,top=r,rx=0,sides=12)=>{
   const ratio=top/r,k=sides+':'+ratio
   if(!cylinders.has(k))cylinders.set(k,new T.CylinderGeometry(ratio,1,1,sides))
   add('shell',cylinders.get(k),c,x,y,z,r,h,r,rx)
 }
 function complete(material){
   const object=new T.Group()
   for(const [key,b] of Object.entries(buffers)){
     if(!b.idx.length)continue
     const geom=new T.BufferGeometry()
     geom.setIndex(b.idx)
     geom.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
     geom.setAttribute('normal',new T.Float32BufferAttribute(b.n,3))
     geom.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
     if(b.rgb.length)geom.setAttribute('color',new T.Float32BufferAttribute(b.rgb,key==='glow'?4:3))
     const mesh=new T.Mesh(geom,material[key])
     mesh.castShadow=mesh.receiveShadow=key==='shell'
     mesh.renderOrder=key==='glow'?1:key==='windows'?2:0
     object.add(mesh)
   }
   return object
 }
 return {box,wood,local,glass,light,halo,cylinder,complete}
}

function chimney({box,cylinder},x,y,z,h,r){
 box(iron,x,y+.015,z,r*4,.03,r*4)
 cylinder(trim,x,y+.095,z,r*1.65,.18,r*1.07)
 cylinder(ink,x,y+h/2,z,r,h)
 for(const p of [.17,h-.055])cylinder(iron,x,y+p,z,r*1.085,.03)
 for(const side of [-1,1])box(trim,x+side*r*.85,y+h+.04,z,.019,.1,.036)
 cylinder(ink,x,y+h+.129,z,r*1.56,.087,r*.2)
}

function deckFurniture(a,x,z,detail){
 const {box,wood,cylinder,local}=a
 for(const sign of [-1,1])local(x+sign*.734,0,z,-sign*.38,()=>{
   for(const side of [-1,1]){
     box(ash,side*.286,.333,-.041,.047,.89,.044,-.731)
     box(oak,side*.286,.289,-.065,.044,.735,.042,.682)
     wood(pine,side*.286,.542,.012,.062,.059,.569)
   }
   box(cream,0,.367,.009,.52,.112,.493,.076)
   if(detail)for(let k=-2;k<=2;k++)wood(pine,k*.11,.69,-.314,.098,.709,.053,-.315)
   else box(oak,0,.69,-.314,.54,.709,.053,-.315)
   box('#e6d5bd',0,.601,-.215,.45,.374,.087,-.315)
 })
 cylinder(ink,x,.216,z+.093,.103,.424,.04)
 cylinder(pine,x,.447,z+.093,.257,.047)
 if(detail){
   cylinder(cream,x-.065,.526,z+.082,.05,.106)
   cylinder('#4e3825',x-.065,.581,z+.082,.043,.005)
   cylinder(cream,x+.113,.526,z+.011,.05,.106)
 }
}

function pot({box,cylinder,local},x,z,detail){
 cylinder('#928477',x,.207,z,.144,.415,.227)
 cylinder('#513b28',x,.419,z,.214,.015)
 for(let j=0,n=detail?13:6;j<n;j++){
   const h=.29+Math.sin(j*3.47)*.163
   local(x,.42,z,j*2.399,()=>{
     box(['#597544','#768d48','#426544'][j%3],.127,h*.61,0,.101,h*1.39,.053,.31,.52,-.65)
   })
 }
}

function firewood({box,cylinder},x,y,z,n){
 for(let j=0;j<n;j++)for(let i=0;i<n-j;i++){
   const px=x+(i-(n-j-1)/2)*.128,py=y+.061+j*.112,pz=z+Math.sin(i*1.9+j*1.4)*.021
   cylinder(i%2?ash:'#6b4936',px,py,pz,.064,.362,.063,pi/2,8)
   cylinder((i+j)%2?pine:oak,px,py,pz+.183,.055,.008,.055,pi/2,8)
 }
 box(ink,x,y-.02,z,n*.137,.043,.38)
}

function house(a,item,detail,steps){
 const {box,wood,local,glass,cylinder,light,halo}=a
 const {length:L,width:D,depth:T,model,panorama}=item
 const {entry,bedroom,bath}=cabins[model]
 const sauna=model==='sauna',compact=model==='m16',awning=!!bedroom&&T>0
 const cladding=facade[item.finish]||facade.cedar
 const H=2.49,Y=.434,roofY=H+.181,cover=D+(awning?T:0)
 const supports=item.points?.length?item.points:[{x:0,y:0},{x:0,y:D+T},{x:L,y:0},{x:L,y:D+T}]
 for(const p of supports){
   const x=clamp(p.x,.113,L-.113),z=clamp(p.y,.113,D+T-.113)
   box(trim,x,.128,z,.13,.256,.13)
 }
 local(0,Y,0,0,()=>{
   box(ink,L/2,-.134,(D+T)/2,L,.178,D+T)
   box('#a26b41',L/2,-.027,D/2,L-.068,.054,D-.04)
   if(T){
     const n=Math.round(T/.138)
     for(let j=0;j<n;j++)wood(['#c48f61','#d4a579','#d09b6a','#cc9762'][j%4],L/2,-.03,D+(j+.5)*T/n,L,.06,T/n-.009)
     wood('#ae7751',L/2,-.143,D+T,L,.159,.033)
     for(const x of [.018,L-.018])box(ash,x,-.141,D+T/2,.045,.159,T)
     if(awning){
       for(const x of [.115,3.376,L-.115]){
         wood('#d5a77c',x,H/2,D+T-.111,.116,H,.116)
         box(ink,x,.055,D+T-.111,.135,.11,.135)
       }
       for(let j=0;j<n;j++)wood(ash,L/2,H-.025,D+(j+.5)*T/n,L,.048,T/n-.005)
     }
     deckFurniture(a,sauna?1.126:1.324,D+T*.495,detail)
     if(!compact)pot(a,L-.468,D+.443,detail)
     if(sauna)firewood(a,4.657,.074,D+.269,6)
   }
   if(steps)for(let i=0;i<2;i++){
     const z=D+T+.16+i*.272
     wood('#c29265',entry,-.175-i*.139,z,1.336,.068,.271)
     for(const sx of [-.54,.54])box(trim,entry+sx,-.3-i*.069,z,.071,.251-i*.139,.259)
   }
   function window(center,w,lo,hi,door=false){
     const h=hi-lo,y=(lo+hi)/2
     for(const k of [-1,1]){
       box(ink,center+k*(w/2-.038),y,-.037,.076,h,.159)
       box(ink,center,y+k*(h/2-.038),-.039,w,.076,.155)
     }
     glass(center,y,.019,w-.13,h-.13)
     if(!door&&h>1){
       wood(ash,center,lo+.064,-.127,w,.051,.267)
       for(const s of [-1,1]){
         for(let j=0;j<(detail?3:1);j++)box(['#d1ba98','#ad977a','#e9d8bd'][j],
            center+s*(w/2-.113-j*.076),y,-.19-.015*(j%2),.097,h-.125,.054)
       }
     }
     if(door){
       box(steel,center+w/2-.12,1.053,.087,.033,.377,.04)
       for(const y of [.91,1.18])box(trim,center+w/2-.12,y,.057,.032,.029,.071)
     }
     // Локальная полоса света, видимая за стеклом.
     light('#ffcf89',center,hi-.096,-.059,w-.125,.046,.74)
     halo('#ffb344',center,hi-h*.41,-.061,w*.92,h*.88,.42)
   }
   function wall(x,z,angle,len,windows,front=false){
     local(x,0,z,angle,()=>{
       function panel(start,end,lo,hi){
         const w=end-start,h=hi-lo
         if(w<=.001||h<=.001)return
         const x=start+w/2,y=lo+h/2
         box(front?'#533923':trim,x,y,-.071,w,h,.121)
         if(detail)box('#dab081',x,y,-.135,w,h,.015)
         if(front){
           for(let i=0;i<17;i++){
             const bottom=Math.max(lo,i*H/17),top=Math.min(hi,(i+1)*H/17-.006)
             if(top>bottom)wood(cladding,x,(top+bottom)/2,-.015,w,top-bottom,.03)
           }
         }else{
           box('#424a4d',x,y,-.017,w,h,.028)
           for(let i=.115;i<len;i+=detail?.186:.308)if(i>start&&i<end){
             box('#272e31',i,y,.002,.025,h,.029)
           }
         }
       }
       let cursor=0
       for(const spec of windows){
         const [x,w,low,high]=spec,left=x-w/2,right=x+w/2
         panel(cursor,left,0,H);panel(left,right,0,low);panel(left,right,high,H)
         window(...spec)
         cursor=right
       }
       panel(cursor,len,0,H)
       box(trim,len/2,.027,.005,len,.053,.041)
     })
   }
   const large=(start,w,standard)=>panorama?[start+w/2,w,.054,2.23]:[start+standard/2,standard,.876,2.127]
   const front=[[entry,.8,.006,2.23,true]]
   if(sauna)front.unshift(large(1.1-(panorama?.825:.49),1.65,.98))
   else if(bedroom)front.push(large(3.84,1.69,.92))
   else front.unshift([compact?1.54:2.68,compact?1.56:1.96,1.33,1.944])
   wall(0,D,0,L,front,true)
   wall(0,0,-pi/2,D,sauna?[]:[large(bedroom?2:.72,bedroom?2.46:2.24,.98)])
   wall(L,D,pi/2,D,sauna?[[D-1.23,.84,1.498,1.943]]:[[D-.635,.55,1.551,2.126]])
   wall(L,0,pi,L,sauna?[]:[[L-bath[0]+.815,.95,1.081,1.601]])
   for(const x of [.06,L-.06])for(const z of [.06,D-.06])box(trim,x,H/2,z,.17,H,.17)
   for(const x of [entry-.586,entry+.635]){
     if(x<=.08||x>=L-.08)continue
     box(ink,x,1.884,D+.056,.102,.234,.112)
     light('#fff5cc',x,1.77,D+.115,.102,.044)
     halo('#ffb344',x,1.924,D+.008,.53,1.372,.75)
     halo('#ffedb9',x,1.752,D+.009,.205,.317,.88)
   }
   // Несколько планов интерьера дают глубину даже на низких ракурсах.
   const bedX=bedroom?4.7:1.16,bedZ=bedroom?3:1.245
   if(!sauna){
     box('#ac8058',bedX,.225,bedZ,1.58,.41,2.03)
     box('#e9ddd3',bedX,.511,bedZ,1.59,.204,2.01)
     box('#839185',bedX,.627,bedZ+.347,1.58,.065,1.311)
     for(const s of [-1,1])box('#f7f0db',bedX+s*.352,.707,bedZ-.67,.658,.218,.36,-.22)
     if(bedroom)box('#987051',3.4,1.238,3.4,.093,2.475,3.2)
   }
   if(sauna||bedroom){
     box('#a68a70',1.31,.284,1.162,2.08,.519,.84)
     box('#d4c2a9',1.31,.653,.806,2.08,.742,.229)
     cylinder(oak,1.31,.254,2.036,.413,.493)
   }
   const lampX=sauna?1.366:bedroom?4.228:compact?1.844:2.886
   box(ink,lampX,2.18,D-.911,.021,.63,.021)
   cylinder(amber,lampX,1.772,D-.911,.257,.206,.126)
   light('#ffd68b',lampX,1.668,D-.805,.31,.069)
   if(detail){
     for(let j=0;j<4;j++)wood(ash,(j+.5)*L/4,1.534,.176,L/4-.014,.757,.156)
     if(!sauna){
       const [x,,w,d]=bath
       box(ash,x,1.24,d/2,.095,2.48,d)
       box(ash,x+w/2,1.24,d,w,2.48,.088)
       box('#e2c29f',x+w*.48,1.131,d+.067,.713,2.262,.04)
       box(iron,x+w*.35,1.056,d+.102,.107,.026,.057)
     }
   }
   // Фальцевая кровля, тонкие свесы и тёмная торцевая планка.
   box(ink,L/2,H+.082,cover/2,L+.168,.164,cover+.16)
   box('#3f494f',L/2,roofY-.012,cover/2,L+.164,.029,cover+.151)
   const folds=Math.round(L/.348)
   for(let j=0;j<=folds;j++)box('#38424b',j*L/folds,roofY+.019,cover/2,.018,.033,cover+.157)
   for(const z of [-.08,cover+.08])box(trim,L/2,roofY-.066,z,L+.184,.161,.047)
   if(sauna)chimney(a,4,roofY+.012,1.459,.938,.116)
 })
}

function grill(a,detail,open){
 const {box,wood,glass,local,cylinder,light}=a
 for(const x of [.034,1.966])for(const z of [.034,1.966])box(ink,x,1.15,z,.068,2.3,.068)
 box(trim,1,.053,1,2,.106,2)
 box('#b9b6aa',1,.109,1,1.866,.045,1.859)
 const boards=(w,cut=false)=>{
   for(let j=0;j<20;j++){
     if(cut&&j>=10&&j<14)continue
     wood(j%3?'#bd8555':'#c7915e',w/2,.165+j*.105,0,w,.099,.037)
   }
   for(const y of [.078,2.238])box(trim,w/2,y,0,w,.098,.064)
   if(cut){
     for(const y of [1.169,1.587])box(ink,w/2,y,0,w,.041,.067)
     glass(w/2,1.376,.006,w,.393)
   }
 }
 local(.041,0,.068,-pi/2,()=>boards(1.864,true))
 local(1.959,0,1.932,pi/2,()=>boards(1.864))
 local(.068,0,.041,0,()=>boards(1.864))
 box(ink,1,2.254,1,2,.077,2)
 for(let i=0;i<10;i++)box(steel,.1+i*.2,2.292,1,.024,.016,2)
 chimney(a,1,2.296,.44,.495,.095)
 chimney(a,1.617,2.296,.222,.411,.077)
 box('#b3ab9c',1,1.178,.081,1.86,2.03,.024)
 for(const x of [.079,1.921])box(iron,x,1.108,.399,.025,1.964,.662)
 box(trim,1,.46,.399,1.779,.695,.554)
 box('#7a7b71',1,.873,.414,1.805,.091,.582)
 for(let i=0;i<6;i++)wood(oak,.391,.194+i*.116,.691,.532,.108,.038)
 for(const y of [.375,.594,.831])box(ink,.389,y,.736,.226,.025,.026)
 if(detail)for(const y of [1.246,1.651]){
   wood(pine,.396,y,.187,.565,.046,.169)
   for(let k=0;k<3;k++)cylinder(k===1?'#bdceb2':trim,.225+.157*k,y+.124,.185,.053,.196)
 }
 firewood(a,1,.193,.503,4)
 box(ink,1,.908,.415,.68,.122,.602)
 for(let i=0;i<12;i++)box(iron,.71+i*.053,.981,.407,.013,.024,.523)
 cylinder(ink,1,1.891,.442,.453,.481,.126,0,8)
 box(trim,1,1.619,.434,.791,.101,.766)
 light(amber,1,1.558,.802,.584,.023)
 cylinder(ink,1.612,1.016,.516,.105,.197,.193)
 cylinder(steel,1.612,1.144,.516,.202,.064,.053)
 cylinder(ink,1.612,1.199,.516,.034,.057)
 cylinder(trim,1.617,1.548,.201,.072,1.272)
 for(const y of [.334,.642]){
   box(steel,1.618,y,.703,.415,.227,.043)
   box(ink,1.618,y,.728,.37,.189,.023)
   box('#bcc1bd',1.731,y,.755,.077,.022,.035)
 }
 light('#ffeab7',1,2.172,1.953,1.776,.042)
 const turn=open*139*pi/180
 for(const side of [-1,1]){
   const w=side<0?1.05:.805
   local(1+side*.93,0,1.97,side*turn,()=>local(side<0?0:-w,0,0,0,()=>{
     boards(w,side<0)
     for(const x of [.021,w-.021])box(ink,x,1.144,0,.042,2.199,.053)
     for(const y of [1.168,1.588])box(ink,w/2,y,0,w,.049,.057)
     if(side>0)for(const z of [-.057,.057])box(ink,.111,1.101,z,.031,.45,.042)
   }))
 }
}

// Выступы ступеней и створок показываем только там, где их не заденет
// соседняя постройка. Сам план, его размеры и расчёт свай неизменны.
function frontFree(item,layout,rectangles){
 const p=layout?.positions?.[item.id]
 if(!p)return true
 const {x,y,rotation}=p,L=item.length,D=item.width+item.depth
 const wings=item.model==='grill'
 const door=wings?1:cabins[item.model].entry
 const mid=item.mirror?L-door:door,r=wings?1.84:.676,t=wings?.779:.574
 const [a,b,w,h]=rotation===90?[x-t,y+mid-r,t,r*2]:
   rotation===180?[x+L-mid-r,y-t,r*2,t]:
   rotation===270?[x+D,y+L-mid-r,t,r*2]:[x+mid-r,y+D,r*2,t]
 return rectangles.every(q=>q.id===item.id||q.x>=a+w||q.y>=b+h||a>=q.x+q.w||b>=q.y+q.h)
}

export function createBuildings(items,layout){
 const group=new T.Group(),cache=new Map(),paint=materials(),detail=items.length<=18
 const rectangles=items.flatMap(item=>{
   const p=layout?.positions?.[item.id]
   if(!p)return []
   const L=item.length,D=item.width+item.depth
   return [{id:item.id,x:p.x,y:p.y,w:p.rotation%180?D:L,h:p.rotation%180?L:D}]
 })
 for(const item of items){
   const free=frontFree(item,layout,rectangles)
   const key=JSON.stringify([item.model,item.depth,item.finish,item.panorama,item.points,free])
   if(!cache.has(key)){
     const a=assembly()
     if(item.model==='grill')grill(a,detail,free)
     else house(a,item,detail,free)
     cache.set(key,a.complete(paint))
   }
   const root=new T.Group(),shell=cache.get(key).clone()
   if(item.mirror){shell.scale.x=-1;shell.position.x=item.length}
   root.userData.id=item.id
   root.add(shell);group.add(root)
 }
 return group
}
