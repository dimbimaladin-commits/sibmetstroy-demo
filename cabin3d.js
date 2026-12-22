import * as T from './zabory-i-navesy/three.js'
import {cabins} from './cabins.js'

// Interior preview in metres. +Z points from the rear wall to the deck.
// The visible section is illustrative. Foundation and quantities live in rates.js.
const pi=Math.PI, clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi)), V=(...xyz)=>new T.Vector3(...xyz)
const ink='#201f1e', steel='#30353a', black='#12171a', pale='#eadbc7', linen='#f3ebe0', wood='#ad7447'
const mounted=new WeakMap(),cameras=new WeakMap()

// Procedural surfaces stay identical across camera changes, even when offline.
function texture(kind){
 const c=document.createElement('canvas'),s=kind==='boards'?1024:512
 c.width=c.height=s
 const g=c.getContext('2d')
 let seed=3814
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function rect(color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function stroke(color,width,points){
   g.beginPath();for(const [x,y] of points)g.lineTo(x,y)
   g.lineWidth=width;g.strokeStyle=color;g.stroke()
 }
 rect('white',0,0,s,s)
 if(kind==='boards'||kind==='timber'){
   const n=kind==='boards'?22:10,step=s/n
   for(let j=0;j<n;j++){
     const y=j*step
     rect('rgba(70,42,18,'+(.008+rand()*.085)+')',0,y,s,step)
     g.save();g.beginPath();g.rect(0,y,s,step);g.clip()
     for(let i=0;i<38;i++){
       const off=rand()*step,freq=.003+rand()*.008,phase=rand()*.38+j*2
       const pts=[]
       for(let x=0;x<=s+12;x+=12)pts.push([x,y+off+2*Math.cos(x*freq+.1*off+phase)+3*Math.sin(x*.006+phase)])
       stroke('rgba(80,35,0,'+(.009+rand()*.11)+')',.4+rand()*1.4,pts)
     }
     for(let i=0;i<230;i++)rect('rgba(79,45,11,.055)',rand()*s,y+rand()*step,2+rand()*21,.45)
     for(let i=0;i<3;i++){
       const x=rand()*s,t=y+(rand()*.6+.2)*step
       for(let k=1;k<6;k++){
         g.beginPath();g.ellipse(x,t,k*3.1,k*1.1,.03,0,2*pi)
         g.lineWidth=.85;g.strokeStyle='rgba(87,45,6,'+(.29/k)+')';g.stroke()
       }
     }
     if(kind==='boards'){
       rect('rgba(82,52,29,.28)',s*(.22+rand()*.55),y,1.05,step)
       rect('rgba(82,52,29,.25)',0,y,s,1.4)
       rect('rgba(255,255,255,.4)',0,y+1.4,s,1.5)
     }
     g.restore()
   }
 }else if(kind==='weave'){
   for(let i=0;i<s;i+=3){rect('#f3ece7',0,i,s,1);rect('#ece8e2',i,0,1,s)}
   for(let j=0;j<32000;j++)rect('rgba(67,49,32,'+rand()*.3+')',rand()*s,rand()*s,1+rand()*4,rand()*1.6)
 }else if(kind==='wash'){
   const d=g.createRadialGradient(s/2,s/2,1,s/2,s/2,s/2)
   d.addColorStop(0,'#fff');d.addColorStop(.42,'#ffffffcd');d.addColorStop(.72,'#ffffff57');d.addColorStop(1,'#ffffff00')
   g.clearRect(0,0,s,s);rect(d,0,0,s,s)
 }else if(kind==='glass'){
   const d=g.createLinearGradient(0,0,s*.14,s)
   d.addColorStop(0,'#6291aa');d.addColorStop(.5,'#c4d2d3');d.addColorStop(.72,'#556961');d.addColorStop(1,'#2c3c42')
   rect(d,0,0,s,s)
   for(let j=0;j<17;j++){
     const x=rand()*s,h=rand()*s*.41
     for(let k=0;k<190;k++)rect('rgba(34,54,51,.23)',x+(rand()-.5)*k*.5,s*.66-h*(1-k/190),6,4)
   }
   for(const [x,w] of [[255,75],[315,8],[530,24]])stroke('rgba(255,255,255,.18)',w,[[x,-10],[x-s*.5,s+10]])
 }else if(kind==='print'){
   rect('#ede2d3',0,0,s,s);g.fillStyle='#be714c';g.beginPath();g.arc(s*.65,s*.29,s*.14,0,2*pi);g.fill()
   for(let j=0;j<4;j++){
     g.beginPath();g.moveTo(0,s)
     for(let i=0;i<s+6;i+=5)g.lineTo(i,s*(.42+.128*j+.115*Math.sin(i*.012+j*4)+.065*Math.cos(i*.021+1.3*j)+.01*rand()))
     g.lineTo(s,s);g.closePath();g.fillStyle=['#cfb596','#a3876c','#666f60','#31433e'][j];g.fill()
   }
 }
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

// Join opaque geometry by surface, keeping each removable wall independent.
function assembler(){
 const buckets=new Map(),finishes=new Map(),textures=new Map()
 let matrix=new T.Matrix4(),parts=new Map()
 function layer(id='fixed'){
   if(!buckets.has(id))buckets.set(id,new Map())
   parts=buckets.get(id)
 }
 layer()
 function local(x,y,z,angle,draw){
   const prev=matrix
   matrix=prev.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x,y,z))
   draw()
   matrix=prev
 }
 function material(key){
   if(!finishes.has(key)){
     const [kind,alpha]=key.split(':')
     const textured=!['matte','glow','metal'].includes(kind)
     if(textured&&!textures.has(kind))textures.set(kind,texture(kind))
     const common={vertexColors:true,map:textures.get(kind)||null,side:T.DoubleSide}
     const transparent=alpha!==undefined
     let mat
     if(transparent||kind==='glow')mat=new T.MeshBasicMaterial({...common,transparent,opacity:Number(alpha??1),depthWrite:!transparent})
     else mat=new T.MeshStandardMaterial({...common,metalness:kind==='metal'?.32:0,roughness:kind==='metal'?.42:.87})
     finishes.set(key,mat)
   }
   return finishes.get(key)
 }
 function add(geo,tint,x,y,z,rx=0,ry=0,rz=0){
   const [color,key='matte']=Array.isArray(tint)?tint:[tint]
   if(rx||ry||rz)geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)))
   geo.translate(x,y,z);geo.applyMatrix4(matrix)
   if(!parts.has(key))parts.set(key,[])
   parts.get(key).push([geo,new T.Color(color)])
 }
 function box(t,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0){
   if(Math.min(w,h,d)<=.00001)return
   const n=r?5:1,g=new T.BoxGeometry(w,h,d,n,n,n)
   if(r){
     // Clamp to a smaller cuboid and project the corners onto a sphere.
     r=Math.min(r,w*.49,h*.49,d*.49)
     const {position:p,normal}=g.attributes,ext=[w/2,h/2,d/2]
     const q=V(),delta=V()
     for(let i=0;i<p.count;i++){
       q.fromBufferAttribute(p,i)
       for(let k=0;k<3;k++){
         const a=q.getComponent(k),limit=ext[k]-r
         const b=clamp(a,-limit,limit)
         delta.setComponent(k,a-b);q.setComponent(k,b)
       }
       delta.normalize();q.addScaledVector(delta,r)
       p.setXYZ(i,q.x,q.y,q.z);normal.setXYZ(i,delta.x,delta.y,delta.z)
     }
   }
   add(g,t,x,y,z,rx,ry,rz)
 }
 function disk(t,x,y,z,r,h,bot=r,rx=0,rz=0){
   add(new T.CylinderGeometry(r,bot,h,r>.08?32:12),t,x,y,z,rx,0,rz)
 }
 function oval(t,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   add(new T.SphereGeometry(1,14,9).scale(w/2,h/2,d/2),t,x,y,z,rx,ry,rz)
 }
 function rod(t,x,y,z,X,Y,Z,r){
   const dir=V(X-x,Y-y,Z-z),length=dir.length()
   const g=new T.CylinderGeometry(r,r,length,9)
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()))
   add(g,t,(x+X)/2,(y+Y)/2,(z+Z)/2)
 }
 function shade(x,y,z,w,d,a=.36){
   add(new T.PlaneGeometry(w,d),['#352113','wash:'+a],x,y,z,-pi/2)
 }
 function complete(group){
   const pieces={}
   for(const [id,bySurface] of buckets){
     const layer=pieces[id]=new T.Group()
     group.add(layer)
     for(const [key,items] of bySurface){
       let n=0,e=0
       for(const [g] of items){n+=g.attributes.position.count;e+=g.index.count}
       const out=new T.BufferGeometry(),indices=n>65535?new Uint32Array(e):new Uint16Array(e)
       for(const [k,size] of [['position',3],['normal',3],['color',3],['uv',2]])
         out.setAttribute(k,new T.BufferAttribute(new Float32Array(n*size),size))
       const arrays=out.attributes
       n=0;e=0
       for(const [g,color] of items){
         for(const k of ['position','normal','uv'])arrays[k].array.set(g.attributes[k].array,n*arrays[k].itemSize)
         for(let j=0;j<g.index.count;j++)indices[e++]=n+g.index.array[j]
         for(let j=0;j<g.attributes.position.count;j++)arrays.color.setXYZ(n+j,color.r,color.g,color.b)
         n+=g.attributes.position.count
       }
       out.setIndex(new T.BufferAttribute(indices,1))
       const surface=material(key),mesh=new T.Mesh(out,surface)
       mesh.receiveShadow=mesh.castShadow=!surface.transparent
       if(surface.transparent)mesh.renderOrder=key.startsWith('wash')?1:2
       layer.add(mesh)
     }
   }
   buckets.clear()
   return {pieces,dispose(){
     group.traverse(o=>o.geometry?.dispose())
     for(const m of finishes.values())m.dispose()
     for(const t of textures.values())t.dispose()
   }}
 }
 return {layer,local,box,disk,oval,rod,shade,complete}
}

// Reusable furniture, oriented towards +Z. All measurements are illustrative.
function furniture(tool){
 const {local,box,disk,oval,rod,shade}=tool
 const cloth=c=>[c,'weave'],oak=[wood,'timber'],bone='#faf8ef',brass=['#bd8e56','metal']
 function plant(x,y,z,scale=1){
   const u=scale
   shade(x,y+.005,z,.47*u,.44*u)
   disk('#d3c4ad',x,y+.12*u,z,.127*u,.24*u,.088*u)
   disk('#513823',x,y+.24*u,z,.112*u,.012*u)
   for(let j=0;j<16;j++){
     const a=j*2.39,b=.35+(j%4)*.155,l=(.09+.16*((j+1)%3)/3)*u
     const X=x+l*Math.cos(a),Y=y+b*u,Z=z+l*Math.sin(a)
     rod('#617042',x,y+.22*u,z,X,Y,Z,.003*u)
     const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),V(Math.cos(a),.3+(j%4)*.57,Math.sin(a)).normalize()))
     oval(['#485430','#647143','#303f28','#64794b'][j%4],X,Y,Z,.114*u,.266*u,.047*u,rot.x,rot.y,rot.z)
   }
 }
 function rug(x,z,w,d){
   box(cloth('#c3b39e'),x,.014,z,w,.021,d)
   box(cloth('#dcd1bf'),x,.027,z,w-.071,.007,d-.071)
   for(let i=0;i<2;i++){
     const inset=.1+i*.047
     for(const s of [-1,1]){
       box('#a69884',x,.031,z+s*(d/2-inset),w-2*inset,.002,.013)
       box('#a69884',x+s*(w/2-inset),.031,z,.013,.002,d-2*inset)
     }
   }
 }
 function bed(x,z,a,w){
   local(x,0,z,a,()=>{
     shade(0,.039,1,w+1.05,3.18,.5)
     box(ink,0,.138,1.02,w-.14,.22,1.82)
     box(cloth('#958372'),0,.259,1.04,w,.25,1.96,.053)
     box(cloth('#9a8975'),0,.588,.049,w,.998,.106,.045)
     for(let i=1;i<8;i++)box('#736351',w*(i/8-.5),.598,.103,.007,.91,.005)
     box(cloth(bone),0,.426,1.02,w-.044,.259,1.83,.078)
     box(cloth('#d6cebf'),0,.524,1.309,w+.011,.232,1.46,.095)
     box(cloth('#eee8dd'),0,.64,.752,w+.02,.076,.303,.035,-.028)
     for(const side of [-1,1]){
       const u=side*w/4
       box(cloth('#f9f5ed'),u,.736,.315,w*.452,.25,.486,.105,.76,side*.08,.025*side)
       box(cloth('#a99e91'),u,.685,.507,w*.391,.253,.393,.11,.75,-side*.1,.057*side)
     }
     box(cloth('#516052'),-.062,.744,.668,.394,.174,.35,.085,.9,.09,-.25)
     // Folded woven blanket over the foot and down the sides.
     box(cloth('#536460'),0,.663,1.567,w+.079,.082,.632,.039)
     for(let i=0;i<12;i++){
       const p=i/11
       box(cloth(i%3?'#566963':'#485d59'),0,.699,1.29+.55*p,w+.044,.022+.021*Math.sin(p*8),.048,.01)
     }
     for(const side of [-1,1]){
       box(cloth('#4b605d'),side*(w/2+.037),.506,1.565,.045,.346,.626,.015,0,0,.028*side)
       for(let i=0;i<21;i++)rod('#d8cab5',side*(w/2+.042),.359,1.267+.03*i,side*(w/2+.051),.285,1.27+.03*i,.004)
     }
   })
 }
 function sideTable(x,z){
   shade(x,.014,z,.75,.73)
   disk(ink,x,.273,z,.044,.48)
   disk(ink,x,.063,z,.151,.023)
   disk(oak,x,.515,z,.204,.043)
   disk(brass,x,.575,z,.092,.07)
   oval(['#ffdfaa','glow'],x,.698,z,.192,.212,.192)
 }
 function couch(x,z,a,w){
   local(x,0,z,a,()=>{
     shade(0,.036,.378,w+.85,1.463,.5)
     for(const s of [-1,1])for(const Z of [.122,.676])disk(ink,s*(w/2-.157),.113,Z,.026,.153)
     box(cloth('#b2a292'),0,.262,.376,w,.24,.714,.07)
     box(cloth('#b7ab9b'),0,.577,.127,w,.693,.216,.078,-.07)
     for(const s of [-1,1]){
       const X=(w-.347)*.25*s
       box(cloth('#b9ab99'),s*(w*.5-.087),.426,.402,.174,.476,.72,.07)
       box(cloth('#dacdbb'),X,.436,.433,w*.5-.19,.192,.618,.074)
       box(cloth('#cabead'),X,.707,.278,w*.5-.19,.487,.187,.08,-.2)
       box(cloth(s===-1?'#465a4a':'#ab664c'),(w/2-.408)*s,.731,.427,.407,.447,.196,.08,-.28,-.38*s,-.17*s)
     }
   })
 }
 function tea(x,y,z){
   disk('#e4dfd4',x,y+.054,z,.043,.1,.036)
   disk('#593c27',x,y+.105,z,.037,.005)
   oval('#e3dace',x+.046,y+.061,z,.043,.06,.02)
 }
 function dining(x,z,r,n){
   shade(x,.032,z,1.6*r+1,.98+2*r)
   disk(ink,x,.072,z,.227,.029)
   disk(ink,x,.37,z,.056,.644,.079)
   disk(oak,x,.736,z,r,.067)
   disk('#e5dfcd',x-.065,.778,z,.109,.013)
   tea(x-.055,.788,z)
   for(let j=0;j<n;j++){
     const a=pi*(.5+j*2/n),l=r+.176
     local(x-Math.sin(a)*l,0,z-Math.cos(a)*l,a,()=>{
       const color=cloth(j%2?'#75604c':'#52614c')
       shade(0,.036,0,.62,.62)
       for(const p of [-1,1])for(const q of [-1,1])rod(ink,p*.155,.04,q*.156,p*.118,.437,q*.113,.015)
       disk(color,0,.466,0,.21,.076)
       for(const p of [-1,1])rod(wood,.152*p,.457,-.121,.177*p,.782,-.134,.014)
       for(let i=-5;i<6;i++)box(oak,.211*Math.sin(i*.18),.786,-.218*Math.cos(i*.18),.046,.151,.033,.01,0,-i*.18)
     })
   }
 }
 function coffee(x,z){
   shade(x,.035,z,1.02,.985)
   disk(ink,x,.204,z,.171,.344,.23)
   disk(oak,x,.397,z,.346,.04)
   box('#e9e4dc',x+.073,.443,z-.045,.192,.044,.261,0,0,.26)
   box('#946b4a',x+.073,.469,z-.045,.195,.009,.264,0,0,.26)
   tea(x-.115,.42,z+.039)
 }
 function kitchen(from,to){
   const w=to-from,n=Math.max(3,Math.round(w/.565)),step=w/n
   shade((from+to)/2,.01,.524,w*1.6,1.17)
   box('#30312d',from+w/2,.439,.41,w,.858,.519,.01)
   for(let i=0;i<n;i++){
     const x=from+step*(.5+i)
     if(i===n-1){
       box(steel,x,.487,.695,step-.012,.719,.061,.014)
       box(black,x,.432,.731,step-.088,.404,.014)
       box(['#343e41','metal'],x,.432,.739,step-.14,.336,.007)
       box(brass,x,.677,.758,step-.087,.025,.071)
       for(const s of [-1,1])disk('#b8b2a3',x+s*step*.32,.771,.739,.03,.046,.026,pi/2)
     }else{
       const num=i===1?3:1
       for(let j=0;j<num;j++){
         const h=.729/num
         box('#58604f',x,.115+h*(.5+j),.699,step-.012,h-.012,.064,.006)
         box(brass,x,.037+h*(1+j),.752,.175,.015,.037)
       }
     }
   }
   box('#ebe3d5',from+w/2,.891,.45,w+.006,.074,.612,.009)
   const hob=to-step/2
   box(black,hob,.939,.439,step-.055,.022,.458,.01)
   for(const z of [.331,.549]){
     disk('#807c78',hob,.951,z,.086,.004)
     disk('#333331',hob,.955,z,.081,.004)
   }
   const sink=from+step/2
   box(['#95928a','metal'],sink,.932,.482,step-.077,.016,.374,.007)
   box('#434641',sink,.942,.482,step-.117,.004,.334)
   rod(ink,sink,.937,.239,sink,1.221,.239,.018)
   rod(ink,sink,1.221,.239,sink,1.221,.421,.016)
   rod(ink,sink,1.221,.421,sink,1.157,.421,.016)
   box(oak,from+step*1.46,.956,.438,.364,.044,.248,.021,0,.15)
   for(let j=0;j<3;j++)oval(j===2?'#9a552f':'#929854',from+step*1.46+Math.cos(j*2.1)*.067,1.016,.428+Math.sin(j*2.1)*.046,.115,.118,.121)
   // Upper cabinets, thin floating shelf and ceramic jars.
   const run=Math.min(w*.51,1.17)
   for(let i=0;i<2;i++){
     const x=from+run*(.25+.5*i)
     box('#e9dec8',x,2.025,.323,run*.5-.013,.592,.352,.012)
     box('#c1af93',x,1.781,.51,.168,.016,.024)
   }
   const shelf=w-run-.038
   box(oak,to-shelf*.5,1.85,.272,shelf,.05,.255)
   for(let j=0;j<3;j++)disk(['#f4ecde','#7a684c','#414a45'][j],to-shelf*.243-.108*j,1.93+.014*j,.292,.046,.112+.028*j)
 }
 function bath([x,z,w,d],side){
   const X=x+w-.155
   box('#c8c0b3',x+w*.5,.014,z+d*.5,w-.106,.027,d-.106)
   for(let j=1;j<4;j++)box('#eee6db',x+w*j/4,.028,z+d*.5,.009,.003,d-.128)
   for(let j=1;j<4;j++)box('#eee6db',x+w*.5,.028,z+d*j/4,w-.108,.003,.009)
   const tray=X-.391
   box('#eeeae0',tray,.081,.548,.767,.099,.767,.022)
   box(['#859695','glass:.23'],tray-.362,1.067,.551,.015,1.911,.76)
   for(const Z of [.176,.924])disk(steel,tray-.362,1.079,Z,.015,1.946)
   box(ink,tray-.362,2.04,.551,.022,.027,.79)
   disk(steel,tray,1.415,.189,.018,1.295)
   rod(steel,tray,2.042,.19,tray,2.042,.421,.018)
   disk(black,tray,2.024,.421,.12,.021)
   const toilet=x+.385
   box(bone,toilet,.507,.255,.375,.785,.212,.04)
   oval('#d8d3c7',toilet,.231,.48,.306,.408,.44)
   oval(bone,toilet,.452,.526,.379,.135,.502)
   oval('#f5f4ed',toilet,.514,.531,.36,.044,.487)
   const zMid=(d+.921)/2
   box(oak,X-.196,.503,zMid,.405,.627,.547,.021)
   box(bone,X-.206,.832,zMid,.442,.061,.583,.013)
   disk(bone,X-.228,.914,zMid,.164,.099,.115)
   disk('#b5bebd',X-.228,.967,zMid,.146,.008)
   disk('#839698',X-.014,1.461,zMid,.292,.024,.292,0,pi/2)
   if(side)box(ink,X-.043,1.056,zMid,.128,.018,.024)
 }
 function terrace(x,z){
   local(x,0,z,.12,()=>{
     for(const s of [-1,1])local(.78*s,0,0,-s*.44,()=>{
       shade(0,.002,0,.995,1.36)
       for(const i of [-1,1]){
         rod(wood,i*.28,.033,.33,i*.28,.713,-.282,.028)
         rod(wood,i*.28,.019,-.352,i*.28,.557,.135,.027)
         box(oak,i*.28,.563,0,.068,.071,.566,.01)
       }
       box(oak,0,.333,0,.574,.059,.543,.01,.115)
       box(cloth('#ded3bd'),0,.398,.019,.516,.094,.503,.046,.095)
       for(let j=0;j<6;j++)box(oak,(j-2.5)*.084,.636,-.293,.074,.742,.044,.012,-.366)
     })
     disk(ink,0,.244,0,.082,.472,.142)
     disk(oak,0,.489,0,.232,.033)
     tea(.036,.512,0)
   })
 }
 function print(x,y,z,w,h){
   box(ink,x,y,z,w,.001+h,.04)
   box('#f6f1e8',x,y,z+.021,w-.028,h-.028,.007)
   box(['#ffffff','print'],x,y,z+.027,w-.114,h-.114,.006)
 }
 return {bed,couch,dining,kitchen,coffee,sideTable,rug,plant,bath,print,terrace}
}

// «Кедр». Скамьи, каменка и душевая показаны для обзора планировки.
function saunaInterior(tool,f,divider,pin){
 const {box,local,oval,rod,disk,shade,layer}=tool
 const aspen=['#edc28a','timber'],larch=['#b68150','timber'],steelDark=['#373f40','metal']
 const brass=['#ae804b','metal'],cloth=['#f7f1e4','weave']
 function towels(x,y,z){
   for(let j=0;j<3;j++){
     box(j===1?['#8c9990','weave']:cloth,x,y+.037+j*.069,z,.36,.076,.253,.034,0,j*.023)
     box('#dbcbb5',x-.115,y+.038+j*.069,z,.024,.077,.254,.012,0,j*.023)
   }
 }
 function bench(x,z,w,d,height){
   const boards=Math.round(d/.096)
   for(const side of [-1,1]){
     const px=x+(w/2-.095)*side
     for(const sz of [-1,1])box(larch,px,(height-.06)/2,z+(d/2-.067)*sz,.061,height-.06,.06)
     box(larch,px,height-.069,z,.085,.074,d-.028)
   }
   box('#805434',x,height-.073,z+d/2-.052,w-.014,.086,.036)
   for(let i=0;i<boards;i++)box(i%3?aspen:['#e8b97c','timber'],x,height-.018,z+d*((i+.5)/boards-.5),w,.036,d/boards-.008)
   shade(x,.036,z,w+.32,d+.34,.55)
 }
 function pail(x,y,z){
   disk(larch,x,y+.122,z,.166,.242,.134)
   disk('#724a31',x,y+.245,z,.147,.008)
   disk('#737e79',x,y+.25,z,.13,.004)
   for(const dy of [.055,.196])disk(steelDark,x,y+dy,z,.14+.132*dy,.021)
   for(const side of [-1,1])rod(wood,x+side*.155,y+.158,z,x+side*.149,y+.354,z,.016)
   rod(wood,x-.15,y+.354,z,x+.15,y+.354,z,.016)
   rod(aspen,x,y+.25,z+.043,x+.22,y+.457,z+.069,.019)
 }
 function stove(x,z){
   box('#525655',x,.057,z,.837,.06,.885)
   disk(black,x,.167,z,.273,.189)
   disk(steelDark,x,.402,z,.309,.374)
   box(black,x,.341,z+.292,.365,.317,.082,.026)
   box('#4f5551',x,.349,z+.333,.313,.248,.02,.018)
   box('#201e1b',x,.354,z+.345,.261,.203,.01)
   rod(brass,x+.148,.29,z+.383,x+.148,.421,z+.383,.012)
   for(let j=0;j<3;j++){
     disk(steelDark,x,.578+.137*j,z,.319,.035)
     for(let i=0;i<10;i++){
       const a=(i+j*.5)*pi/5
       oval(['#5f5e56','#84847e','#494d4a'][i%3],x+.214*Math.cos(a),.646+.131*j,z+.214*Math.sin(a),.168,.156,.171,a,.11,-a)
     }
   }
   for(let j=0;j<5;j++)oval('#757267',x+.087*Math.cos(j*2.35),.928,z+.069+.052*Math.sin(j*2.35),.153,.138,.152,j*.28)
   for(let j=0;j<16;j++){
     const a=j*pi/8
     disk(steelDark,x+.308*Math.cos(a),.74,z+.308*Math.sin(a),.012,.338)
   }
   disk(black,x,1.076,z-.115,.088,.43)
   disk(steelDark,x,1.78,z-.115,.116,1.373)
   for(const height of [1.207,1.962,2.455])disk(ink,x,height,z-.115,.123,.039)
 }
 divider(3.4,0,1.31,null,-pi/2,1.63)
 divider(3.4,1.31,2.69,3.14-1.31,-pi/2,.83)
 divider(3.4,2.4,2.6,1.06,0,.81)
 // Комната отдыха и место для одежды рядом с входом в душевую.
 f.rug(1.395,1.465,2.172,1.573)
 f.couch(1.365,.174,0,2.088)
 f.coffee(1.365,1.514)
 f.plant(.439,.011,3.505,1.36)
 local(.385,0,2.606,pi/2,()=>{
   bench(0,0,1.114,.43,.476)
   towels(-.249,.476,0)
 })
 local(3.32,0,.732,-pi/2,()=>{
   box(larch,0,1.468,0,.997,.139,.068)
   for(let j=-2;j<3;j++)rod(steelDark,j*.187,1.453,.029,j*.187,1.514,.116,.018)
   for(const side of [-1,1]){
     const x=side*.19
     box(side===1?cloth:['#819285','weave'],x,.985,.144,.281,1.032,.114,.051,-.032,0,.052*side)
     box(cloth,x,1.412,.182,.123,.193,.085,.038,0,0,-.213*side)
   }
 })
 local(3.142,0,1.902,-pi/2,()=>{
   box(steelDark,0,.058,0,.92,.116,.393)
   for(const side of [-1,1])box(steelDark,side*.451,.327,0,.026,.642,.39)
   for(let j=0;j<4;j++)for(let k=0;k<6-j%2;k++){
     const x=(k-2.5+(j%2)/2)*.142,y=.191+j*.125
     disk('#815333',x,y,0,.071,.343,.066,pi/2)
     disk(aspen,x,y,.172,.061,.009,.061,pi/2)
   }
   box(larch,0,.677,0,.978,.061,.423)
   f.plant(.205,.711,0,.743)
 })
 pin(1.656,.68,1.651,'Комната отдыха','Диван, столик для чая и скамья. Между входом и душевой оставлен свободный проход.')
 // Парная. Верхний и нижний полки продолжаются вдоль торцевой стены.
 box('#6e675e',4.67,.013,1.23,2.436,.026,2.23)
 bench(4.661,.439,2.375,.564,.93)
 bench(4.374,.925,1.801,.396,.466)
 local(5.568,0,1.527,-pi/2,()=>bench(0,0,1.586,.564,.93))
 local(5.086,0,1.388,-pi/2,()=>bench(0,0,.506,.382,.466))
 // Настенные предметы уходят вместе со стеной при повороте камеры.
 layer('rear')
 f.print(1.365,1.656,.17,1.216,.783)
 for(const y of [1.096,1.236,1.376])box(aspen,4.632,y,.171,2.21,.097,.038)
 for(const x of [3.6,5.698]){
   box(['#ffcc7b','glow'],x,1.657,.226,.194,.341,.135)
   for(let i=0;i<5;i++)box(larch,x,1.485+i*.084,.31,.229,.032,.039)
 }
 layer()
 towels(4.238,.93,.411)
 pail(5.53,.93,1.721)
 stove(4,1.574)
 pin(5.225,1.139,.37,'Парная','Два яруса деревянных полков вдоль задней и боковой стен. Вход через душевую.')
 pin(3.978,.672,1.92,'Печь-каменка','Расположение печи и дымохода условное. Модель и монтаж уточняются при проектировании.')
 // Душевая с плиточным полом, стеклянной перегородкой и съёмным трапиком.
 box('#7a807c',4.674,.015,3.146,2.441,.029,1.299)
 for(let i=0;i<6;i++)for(let j=0;j<3;j++)box('#b0b6af',3.657+i*.407,.033,2.714+j*.433,.399,.007,.425)
 for(let i=0;i<8;i++)box(aspen,4.323,.056,2.893+i*.089,.647,.04,.077)
 box('#eeeae0',5.387,.069,3.263,.897,.067,.931,.024)
 box('#d7dad4',5.387,.102,3.263,.826,.01,.867)
 disk(steelDark,5.411,.111,3.226,.054,.009)
 box(['#ccddda','glass:.25'],5.437,1.034,2.821,.824,1.851,.017)
 for(const x of [5.027,5.839])disk(steelDark,x,1.049,2.821,.013,1.903)
 box(steelDark,5.431,1.998,2.821,.838,.021,.022)
 disk(steelDark,5.792,1.109,3.264,.025,2.031)
 rod(steelDark,5.791,2.12,3.264,5.439,2.12,3.264,.021)
 disk(black,5.439,2.09,3.264,.139,.033)
 rod(steelDark,5.791,.91,3.11,5.791,.91,3.418,.043)
 bench(4.027,3.626,.876,.316,.436)
 towels(3.956,.436,3.622)
 pin(5.417,.512,3.345,'Душевая','Из комнаты отдыха можно пройти через душевую в парную. У скамьи оставлено место для полотенец.')
}

function build(h,group){
 const m=cabins[h.model],{length:L,width:D,bath,bedroom,entry}=m
 const depth=Number(h.depth),A=h.model==='m16',B=h.model==='m24',sauna=h.model==='sauna'
 const tool=assembler(),{box,local,layer,shade}=tool,f=furniture(tool)
 const cladding={cedar:'#ce915e',gray:'#464e52',ash:'#e3ccb1'}[h.finish]||wood
 const oak=['#ead1b1','timber'],outside=[cladding,'timber'],sideColor=['#444b4e','metal']
 const pins=[]
 const pin=(x,y,z,title,description,front=false)=>pins.push({point:V(h.mirror?L-x:x,y,z),title,description,front})
 group.scale.x=h.mirror?-1:1
 group.position.x=h.mirror?L:0
 // Thin fascia, exposed deck and shadow below the volume.
 box(steel,L/2,-.132,(D+depth)/2,L,.2,D+depth)
 box(['#dbb794','boards'],L/2,-.026,D/2,L-.036,.052,D-.036)
 for(const x of [.21,L/2,L-.21])for(const z of [.208,D-.21,...depth?[D+depth-.21]:[]]){
   box(steel,x,-.36,z,.131,.28,.131)
   box('#464941',x,-.482,z,.225,.048,.225)
   shade(x,-.503,z,.79,.79,.22)
 }
 shade(L/2,-.506,(D+depth)/2,(L+1.54)*1.35,(D+depth+1.54)*1.35,.17)
 shade(L/2,-.506,(D+depth)/2,(L+1.54)*1.14,(D+depth+1.54)*1.14,.24)
 if(depth){
   const count=Math.round(depth/.138),step=depth/count
   for(let j=0;j<count;j++)box([j%4?'#cc9f75':'#d7ad87','timber'],L/2,-.03,D+(j+.5)*step,L,.059,step-.008)
   box(['#a87850','timber'],L/2,-.136,D+depth,L,.192,.042)
   for(let i=0;i<2;i++){
     const z=D+depth+.165+.285*i
     box(['#c79260','timber'],entry,-.222-.148*i,z,1.326,.115,.288,.012)
     for(const side of [-1,1])box(steel,entry+.52*side,-.39-.074*i,z,.062,.22-.148*i,.276)
   }
   shade(entry,-.502,D+depth+.386,2.1,1.2,.22)
   f.terrace(sauna?1.135:A?1.31:1.336,D+(depth===3?1.546:.745))
   f.plant(L-.366,.008,D+.439,1.095)
   pin(L*.686,.124,D+depth*.643,'Открытая терраса',L+' × '+String(depth).replace('.',',')+' м. Площадь настила '+L*depth+' м² учитывается отдельно от площади '+(sauna?'бани.':'дома.'))
 }
 // Wall coordinates run along X locally, with the interior on the +Z side by default.
 const sideLayers=[]
 function wall(name,x,z,rotation,w,sign,windows,nx,nz,face=false){
   sideLayers.push({name,nx,nz})
   local(x,0,z,rotation,()=>{
     function buildWall(cut){
       const H=cut?.41:2.488
       function panel(start,end,bottom,top){
         const len=end-start,height=top-bottom,u=(start+end)/2,v=(top+bottom)/2
         if(len<.001||height<.001)return
         box(ink,u,v,0,len,height,.13)
         for(let j=0;j<H;j+=.145){
           const lo=Math.max(j,bottom),hi=Math.min(j+.141,top)
           if(hi>lo){
             box(oak,u,(lo+hi)/2,.066*sign,len,hi-lo,.014)
             if(face)box(outside,u,(lo+hi)/2,-.07*sign,len,hi-lo,.018)
           }
         }
         if(!face){
           box(sideColor,u,v,-.066*sign,len,height,.015)
           for(let j=start+.082;j<end;j+=.142)box('#232a2d',j,v,-.08*sign,.022,height,.024)
         }
         if(bottom===0)box('#896344',u,.034,.076*sign,len,.068,.025)
         if(top===H)box(black,u,H+.016,0,len,.036,.158)
       }
       let prev=0
       for(const [center,width,sill,head,door] of windows){
         const left=center-width/2,right=center+width/2
         panel(prev,left,0,H);prev=right
         panel(left,right,0,Math.min(H,sill))
         panel(left,right,head,H)
         if(sill>=H)continue
         const top=Math.min(H,head),tall=top-sill
         for(const xx of [left+.035,right-.035])box(black,xx,sill+tall*.5,0,.07,tall,.151)
         box(ink,center,sill+.036,0,width,.072,.149)
         if(!cut){
           box(black,center,top-.037,0,width,.074,.15)
           box(['#fbfcff','glass:.67'],center,sill+tall*.5,0,width-.126,tall-.124,.016)
           if(door){
             box(black,right-.128,1.021,-sign*.105,.028,.341,.031)
             box(black,right-.114,1.021,-sign*.069,.023,.027,.093)
             box(ink,left-.16,1.846,-sign*.116,.089,.215,.106)
             box(['#ffedcd','glow'],left-.16,1.73,-sign*.116,.085,.025,.104)
           }
         }
       }
       panel(prev,w,0,H)
     }
     layer(name);buildWall(false)
     layer(name+'Cut');buildWall(true)
     layer()
   })
 }
 const win=(x,size,standard)=>{
   const w=h.panorama?size:standard
   return [x+w/2,w,h.panorama?.053:.876,h.panorama?2.23:2.127]
 }
 const kitchen=A?[.75,2.35]:B?[2.4,4.24]:[1,3.66]
 const rear=sauna?[]:[[bath[0]-.815,.95,1.081,1.601]]
 const front=[[entry,.8,.003,2.23,true]]
 if(sauna)front.unshift(win(1.1-(h.panorama?.825:.49),1.65,.98))
 else if(bedroom)front.push(win(3.84,1.69,.92))
 else front.unshift([A?1.54:2.68,A?1.56:1.96,1.33,1.944])
 wall('rear',0,.069,0,L,1,rear,0,-1)
 const panoramic=win(bedroom?2:.72,bedroom?2.46:2.24,.98)
 wall('left',.07,0,-pi/2,D,-1,sauna?[]:[panoramic],-1,0)
 wall('right',L-.07,0,-pi/2,D,1,sauna?[[1.23,.84,1.498,1.943]]:[[.635,.55,1.551,2.126]],1,0)
 wall('front',0,D-.069,0,L,-1,front,0,1,true)
 for(const x of [.018,L-.018])for(const z of [.018,D-.018])box(steel,x,.212,z,.059,.424,.059)
 layer('roof')
 box('#20272b',L/2,2.574,D/2,L+.193,.168,D+.18)
 for(let i=0;i<=L;i+=.303)box('#38424b',i,2.667,D/2,.021,.024,D+.18)
 if(sauna){
   const metal=['#33383b','metal']
   box(metal,4,2.691,1.459,.512,.04,.513)
   tool.disk(black,4,2.79,1.459,.143,.177,.212)
   tool.disk(metal,4,3.177,1.459,.115,.888)
   for(const y of [2.876,3.553])tool.disk(ink,4,y,1.459,.125,.043)
   tool.disk(black,4,3.657,1.459,.074,.11,.165)
 }
 layer()
 // Lower front sections expose the fixtures while retaining the actual door openings.
 function divider(x,z,w,swing,a,high=1.145){
   local(x,0,z,a,()=>{
     const panel=(from,to)=>{
       const n=to-from
       if(n<.005)return
       box(oak,(from+to)/2,high/2,0,n,high,.095)
       box(black,(from+to)/2,high+.011,0,n,.025,.119)
       for(let j=.15;j<high;j+=.15)box('#af9272',(from+to)/2,j,0,n,.006,.098)
     }
     if(swing==null){panel(0,w);return}
     const gap=w>3?.75:.7
     panel(0,swing-gap/2);panel(swing+gap/2,w)
     for(const i of [-1,1])box('#68533f',swing+gap/2*i,high/2,0,.037,high,.113)
     box('#755736',swing,.021,0,gap,.024,.094)
   })
 }
 const facadeNote=({cedar:'Лиственница',gray:'Графит',ash:'Светлый ясень'}[h.finish]||'Деревянная обшивка')+' и тёмные металлические акценты.'
 if(sauna){
   saunaInterior(tool,f,divider,pin)
   pin(1.1,1.55,D,h.panorama?'Панорамное окно':'Окно','Размер окна в комнате отдыха можно изменить в настройках бани.',true)
   pin(entry,1.29,D,'Вход в баню','Вход ведёт в комнату отдыха. Зеркальная планировка меняет положение входа и всех помещений.',true)
   pin(4.826,1.133,D,'Отделка фасада',facadeNote,true)
   return {...tool.complete(group),sideLayers,pins}
 }
 const [bx,bz,bw,bd]=bath
 divider(bx,0,bd,bedroom?.95:null,-pi/2,bedroom?1.114:1.91)
 divider(bx,bd,bw,bedroom?null:bw/2-.13,0,bedroom?2.301:.91)
 if(bedroom){
   const [x,z,w,d]=bedroom
   divider(x,z,bx-x,null,0,2.301)
   divider(x,z,d,2.4,-pi/2,.915)
   f.print(4.7,1.637,1.88,.914,.787)
   f.bed(4.7,1.934,0,1.6);f.sideTable(3.691,2.302)
   f.rug(4.681,3.324,2.169,2.43)
   f.rug(1.305,3.51,2.056,2.655)
   f.couch(.157,3.541,pi/2,2.03)
   f.coffee(1.74,3.5);f.dining(2.14,1.64,.45,2)
   f.plant(.531,.026,.594,1.356)
   pin(4.671,.859,3.268,'Отдельная спальня','Двуспальная кровать, прикроватный столик и окно'+(depth?' с видом на террасу.':'.'))
   pin(1.591,.483,3.515,'Гостиная','Диван и журнальный столик у окна.'+(depth?' Из гостиной можно выйти на террасу.':''))
 }else if(B){
   f.rug(1.231,1.59,2.024,2.133)
   f.bed(1.15,.151,0,1.6);f.sideTable(2.17,.484)
   f.print(1.163,1.656,.17,.881,.886)
   f.rug(2.77,3.097,2.47,1.33)
   f.couch(2.494,3.851,pi,1.903)
   f.dining(3.13,1.75,.4,2)
   f.plant(5.461,.01,2.52,1.09)
   f.plant(.519,.01,3.352,1.34)
   pin(1.138,.925,1.154,'Спальная зона','Двуспальная кровать у окна, рядом небольшой столик со светильником.')
   pin(3.26,.79,2.665,'Гостиная','Мягкий диван и обеденный стол в общей комнате.')
 }else{
   f.rug(1.41,2.836,2.29,1.806)
   f.bed(.146,2.901,pi/2,1.492)
   f.sideTable(.43,1.862)
   f.dining(1.27,1.39,.32,2)
   f.plant(3.575,.01,2.549,.77)
   f.print(.452,1.529,.176,.47,.707)
   pin(1.297,.844,2.917,'Спальная зона','Двуспальная кровать и прикроватная лампа в пространстве студии.')
 }
 f.kitchen(...kitchen)
 f.bath(bath,!!bedroom)
 pin(kitchen[0]+.454,1.794,.391,'Мини-кухня','Вариант расстановки с варочной панелью, мойкой и местами для хранения.')
 pin(bx+bw*.548,1.251,.712,'Санузел','Душевой уголок, раковина и туалет. Вход из общей комнаты.')
 pin(.044,.412,panoramic[0],h.panorama?'Панорамное окно':'Окно','Остекление можно изменить в настройках дома.')
 pin(entry,1.395,D,'Вход в дом','Положение входа и комнат меняется вместе с зеркальным планом.',true)
 pin(.433,1.051,D,'Отделка фасада',facadeNote,true)
 return {...tool.complete(group),sideLayers,pins}
}

export function mountCabin(root,h){
 mounted.get(root)?.()
 const model=cabins[h.model]
 if(!model)return ()=>{}
 const box=document.createElement('div')
 box.className='cabin-canvas'
 box.innerHTML='<canvas tabindex="0" aria-label="Объёмный эскиз. Поворот мышью или стрелками, возврат клавишей Home."></canvas><div class="cabin-dots"></div><div class="cabin-label" role="status" hidden><strong></strong><span></span></div><div class="cabin-orbit"><button type="button" aria-label="Исходный ракурс" title="Исходный ракурс">↺</button><button type="button">Фасад</button></div>'
 const canvas=box.querySelector('canvas'),[reset,toggle]=box.querySelectorAll('button')
 const dots=box.querySelector('.cabin-dots'),label=box.querySelector('.cabin-label')
 const fallback=[...root.childNodes]
 let renderer,sketch,observer,disposed=false,frame=0
 const events=new AbortController()
 const on=(el,name,fn)=>el.addEventListener(name,fn,{signal:events.signal})
 const sun=new T.DirectionalLight('#fff1dc',2.165)
 function cleanup(){
   if(disposed)return
   disposed=true
   mounted.delete(root)
   cancelAnimationFrame(frame);observer?.disconnect();events.abort()
   if(box.parentNode===root)root.replaceChildren(...fallback)
   sketch?.dispose();sun.shadow.dispose()
   renderer?.dispose();renderer?.forceContextLoss()
 }
 try{
   const context=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})
   if(!context)return cleanup
   renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
   renderer.shadowMap.autoUpdate=false
   const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,65)
   const {length:L,width:D}=model,group=new T.Group()
   scene.add(group)
   sketch=build(h,group)
   group.updateMatrixWorld()
   const {pieces,sideLayers,pins}=sketch
   const bounds=Object.entries(pieces).map(([id,node])=>({id,node,bounds:new T.Box3().setFromObject(node)}))
   const sky=new T.HemisphereLight('#fff9f3','#e6e2d9',1.609)
   const edge=new T.DirectionalLight('#dfecff',.723)
   edge.position.set(6,5,-4)
   sun.position.set(-2,10,7);sun.target.position.set(L/2,0,D/2)
   sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
   Object.assign(sun.shadow.camera,{left:-7,right:7,bottom:-7,top:7,near:.1,far:30})
   sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.007;sun.shadow.bias=-.00015
   scene.add(sky,sun,sun.target,edge)
   const origin=V(L/2,1.083,(D+Number(h.depth))*.5)
   let yaw=-.714,pitch=.647,facade=false,active=-1,previous='',drag
   const direction=h.mirror?-1:1,priorView=cameras.get(root)
   let width=0,height=0
   function close(){
     if(active<0)return
     pins[active].button.setAttribute('aria-expanded','false')
     active=-1;label.hidden=true
   }
   function choose(j){
     const prior=active;close()
     if(prior===j)return
     const p=pins[j]
     active=j;p.button.setAttribute('aria-expanded','true')
     label.querySelector('strong').textContent=p.title
     label.querySelector('span').textContent=p.description
     label.hidden=false
     const w=label.offsetWidth,t=label.offsetHeight
     label.style.left=clamp(p.x-w/2,6,width-w-6)+'px'
     label.style.top=clamp(p.y-t-23>0?p.y-t-23:p.y+23,4,height-t-4)+'px'
   }
   pins.forEach((p,j)=>{
     p.button=document.createElement('button')
     p.button.type='button';p.button.textContent='+'
     p.button.setAttribute('aria-label',p.title)
     p.button.setAttribute('aria-expanded','false')
     on(p.button,'click',()=>choose(j));dots.append(p.button)
   })
   function draw(){
     frame=0
     if(disposed||!box.isConnected)return
     const w=box.clientWidth,v=box.clientHeight
     if(!w||!v)return
     cameras.set(root,{model:h.model,finish:h.finish,facade,yaw:yaw*direction,pitch})
     if(w!==width||v!==height){
       close();width=w;height=v
       renderer.setPixelRatio(Math.min(2,Math.max(1.35,window.devicePixelRatio||1)))
       renderer.setSize(w,v,false)
     }
     const dx=Math.sin(yaw),dz=Math.cos(yaw)
     pieces.roof.visible=facade
     for(const wall of sideLayers){
       const cut=!facade&&((h.mirror?-dx:dx)*wall.nx+dz*wall.nz)>.07
       pieces[wall.name].visible=!cut;pieces[wall.name+'Cut'].visible=cut
     }
     camera.position.copy(origin).add(V(dx*Math.cos(pitch),Math.sin(pitch),dz*Math.cos(pitch)).multiplyScalar(23))
     camera.lookAt(origin);camera.updateMatrixWorld()
     // Fit the volume, not the transparent floor shadow.
     const fit=new T.Box3()
     for(const {node,id,bounds:b} of bounds){
       if(!node.visible)continue
       const bb=b.clone()
       if(id==='fixed'){
         bb.min.set(0,-.496,0)
         bb.max.set(L,facade?2.45:.703,D+Number(h.depth))
       }
       fit.union(bb.applyMatrix4(camera.matrixWorldInverse))
     }
     if(h.depth)for(const edge of [-.67,.67]){
       const x=model.entry+edge
       fit.expandByPoint(V(h.mirror?L-x:x,-.5,D+Number(h.depth)+.6).applyMatrix4(camera.matrixWorldInverse))
     }
     const center=fit.getCenter(V()),extent=fit.getSize(V())
     const k=Math.max(extent.x/(w-20),extent.y/(v-25))*.516
     camera.left=center.x-k*w;camera.right=center.x+k*w
     camera.top=center.y+k*v;camera.bottom=center.y-k*v
     camera.updateProjectionMatrix()
     const key=sideLayers.map(w=>+pieces[w.name].visible).join('')+Number(facade)
     if(key!==previous){renderer.shadowMap.needsUpdate=true;previous=key}
     renderer.render(scene,camera)
     const shown=[]
     for(const p of pins){
       const pos=p.point.clone().project(camera)
       p.x=(1+pos.x)*w/2;p.y=(1-pos.y)*v/2
       p.button.hidden=p.front!==facade||drag!=null||dz<.2||(dx*(h.mirror?-1:1)>.55&&!facade)||p.x<16||p.x>w-16||p.y<16||p.y>v-16||
         (p.x>w-127&&p.y>v-54)||shown.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<37)
       if(!p.button.hidden){
         shown.push(p);p.button.style.left=p.x+'px';p.button.style.top=p.y+'px'
       }
     }
   }
   function schedule(){if(!disposed&&!frame)frame=requestAnimationFrame(draw)}
   function restore(){
     close();yaw=-.714*direction;pitch=facade?.349:h.model==='sauna'?.777:.647;schedule()
   }
   on(reset,'click',restore)
   on(toggle,'click',()=>{facade=!facade;toggle.textContent=facade?'Разрез':'Фасад';restore()})
   on(canvas,'pointerdown',e=>{
     if(e.button!==0||drag)return
     close();canvas.setPointerCapture(e.pointerId)
     drag={x:e.clientX,y:e.clientY,id:e.pointerId,yaw,pitch}
   })
   on(canvas,'pointermove',e=>{
     if(e.pointerId!==drag?.id)return
     yaw=drag.yaw-(e.clientX-drag.x)*.011
     pitch=clamp(drag.pitch+(e.clientY-drag.y)*.007,.14,1.51)
     schedule()
   })
   on(canvas,'lostpointercapture',()=>{drag=null;schedule()})
   on(box,'keydown',e=>{
     if(e.key==='Escape'&&active!==-1){close();e.stopPropagation();e.preventDefault();return}
     if(e.target!==canvas)return
     if(e.key==='Home')restore()
     else if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowLeft'?.17:-.17
     else if(e.key==='ArrowUp'||e.key==='ArrowDown')pitch=clamp(pitch+(e.key==='ArrowUp'?.12:-.12),.14,1.51)
     else return
     e.preventDefault();close();schedule()
   })
   on(label,'click',close)
   on(canvas,'webglcontextlost',cleanup)
   root.replaceChildren(box)
   mounted.set(root,cleanup)
   observer=new ResizeObserver(schedule);observer.observe(box)
   if(priorView?.model===h.model){
     // Keep the user's angle on edits, and reveal the exterior when changing its finish.
     facade=priorView.facade||priorView.finish!==h.finish
     yaw=priorView.yaw*direction
     pitch=facade&&!priorView.facade?.349:priorView.pitch
     toggle.textContent=facade?'Разрез':'Фасад'
     schedule()
   }else restore()
 }catch(err){
   cleanup()
   console.warn('Эскиз дома в разрезе недоступен.',err)
 }
 return cleanup
}
