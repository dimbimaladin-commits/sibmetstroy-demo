import * as T from './zabory-i-navesy/three.js'
import {sitePose} from './resortPaths.js'
import {walkwaySurface} from './resortPerspective.js'

const tau=Math.PI*2
// A repeatable forest keeps landmarks fixed when the user moves a building.
function sequence(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function pineCrown(rand){
 const geo=new T.BufferGeometry(),vertices=[],colors=[]
 const triangle=(a,b,c,k)=>{
   vertices.push(...a,...b,...c)
   for(const v of [a,b,c])colors.push(k,k,k)
 }
 // Whorls of irregular boughs, with a little light at the tip of each branch.
 for(let tier=0;tier<9;tier++){
   const h=.19+tier*.084,r=.185*(1-tier*.092)
   const top=[0,Math.min(1,h+.25-tier*.005),0]
   const ring=[]
   for(let i=0;i<24;i++){
     const a=(i+tier*.6+rand()*.36)*tau/24,d=r*(i%2?.58+rand()*.14:.82+rand()*.26)
     ring.push([d*Math.cos(a),h+rand()*.034+(i%2?.053:0),d*Math.sin(a)])
   }
   for(let i=0;i<ring.length;i++){
     const x=ring[i],y=ring[(i+1)%ring.length]
     triangle(top,y,x,(.6+rand()*.43)*(.7+tier*.06))
     triangle([0,h+.016,0],x,y,.42)
   }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 return geo
}
function pathPattern(c,{size,blocks,stones}){
 const tile=document.createElement('canvas')
 tile.width=tile.height=48
 const g=tile.getContext('2d')
 g.scale(tile.width/size,tile.height/size)
 for(const [x,y,w,h,tint] of blocks){
   g.fillStyle=tint;g.fillRect(x,y,w,h)
 }
 for(const [x,y,a,b,tint] of stones){
   g.beginPath();g.ellipse(x,y,a,b,0,0,tau);g.fillStyle=tint;g.fill()
 }
 const pattern=c.createPattern(tile,'repeat')
 pattern.setTransform({a:size/tile.width,b:0,c:0,d:size/tile.height,e:0,f:0})
 return pattern
}

// Keep a copy of just the editable plot. A path change can then reuse the
// forest, buildings, lights and ground texture without resetting the camera.
function pathPainter(c,map,pad){
 const {width,height}=c.canvas,{a,d}=c.getTransform()
 const x=Math.floor((pad-.2)*a),y=Math.floor((pad-.2)*d)
 let lawn
 return (paths,options)=>{
   if(!lawn&&!paths.length)return
   if(lawn){
     c.save();c.resetTransform();c.drawImage(lawn,x,y);c.restore()
   }else{
     lawn=document.createElement('canvas')
     lawn.width=width-2*x;lawn.height=height-2*y
     lawn.getContext('2d').drawImage(c.canvas,-x,-y)
   }
   c.save()
   c.lineCap='butt';c.lineJoin='miter'
   const trace=lines=>{
     c.beginPath()
     for(const points of lines){
       for(const [i,p] of points.entries()){
         if(i)c.lineTo(p.x,p.y)
         else c.moveTo(p.x,p.y)
       }
     }
   }
   trace(paths)
   if(paths.length)for(const [w,color,subset] of walkwaySurface(paths,options)){
     if(subset)trace(subset)
     c.strokeStyle=typeof color==='string'?color:pathPattern(c,color)
     c.lineWidth=w;c.stroke()
   }
   c.restore()
   map.needsUpdate=true
 }
}

export function createLandscape(items,layout,paths=[],options={}){
 const out=new T.Group(),L=layout.length,W=layout.width
 const rand=sequence(123561),pick=a=>a[Math.floor(rand()*a.length)]
 const pad=24,X=L+pad*2,Z=W+pad*2
 const tex=document.createElement('canvas'),res=Math.min(36,2048/Math.max(X,Z))
 tex.width=Math.ceil(X*res);tex.height=Math.ceil(Z*res)
 const c=tex.getContext('2d',{alpha:false})
 c.scale(tex.width/X,tex.height/Z);c.translate(pad,pad)
 c.fillStyle='#809457';c.fillRect(-pad,-pad,X,Z)
 const oval=(x,y,w,h,tint)=>{
   c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=tint;c.fill()
 }
 const river=x=>-7+1.1*Math.sin(.19*x+2)+.55*Math.cos(.32*x+.7)
 const trace=(points,width,tint)=>{
   c.beginPath()
   for(const p of points)c.lineTo(p.x,p.y)
   c.strokeStyle=tint;c.lineWidth=width;c.stroke()
 }
 const bank=Array.from({length:Math.ceil(X*3)+8},(_,i)=>{const x=i/3-pad-1;return {x,y:river(x)}})
 c.lineJoin='round';c.lineCap='round'
 for(const [w,color] of [[6.5,'#8e925d'],[5.85,'#b3af7c'],[5.43,'#c7c193'],[5.1,'#83aaaa'],[4.72,'#659b99'],[3.95,'#548f92'],[2.8,'#508992']])trace(bank,w,color)
 for(let i=0;i<1700;i++){
   const x=rand()*X-pad,y=river(x)+rand()*5-2.5
   oval(x,y,.06+rand()*.48,rand()*.032,pick(['#eaf9ef66','#0f677737','#76c9be66']))
 }
 c.fillStyle='#96a964';c.fillRect(0,0,L,W)
 for(let i=0;i<27000;i++){
   const x=rand()*X-pad,y=rand()*Z-pad
   if(Math.abs(y-river(x))<2.6)continue
   const r=.1+rand()**3*1.6
   oval(x,y,r,r*.75,pick(['#3f602912','#f7e9960e','#ffec990e','#15452c0a','#2958250b']))
 }
 // Fine grain in texture space remains crisp where the camera comes close.
 const img=c.getImageData(0,0,tex.width,tex.height),pixels=img.data
 let noise=15
 for(let i=0;i<pixels.length;i+=4){
   noise=(Math.imul(noise,1664525)+1013904223)>>>0
   const d=(noise>>>27)-15
   pixels[i]+=d;pixels[i+1]+=d;pixels[i+2]+=d*.83
 }
 c.putImageData(img,0,0)
 for(const item of items){
   const {w,h,cx,cz}=sitePose(item,layout.positions[item.id])
   for(const m of [.53,.32,.2,.08,-.03,-.12]){
     c.fillStyle='#16281921'
     c.beginPath();c.roundRect(cx-w/2-m,cz-h/2-m,w+2*m,h+2*m,.25);c.fill()
   }
 }
 const batch=new Map(),instance=(geometry,x,y,z,w,h,d,color,spin=0)=>{
   const a=batch.get(geometry)??[]
   a.push({x,y,z,w,h,d,color,spin})
   batch.set(geometry,a)
 }
 const trunk=new T.CylinderGeometry(.6,1,1,7)
 const pine=pineCrown(rand),bush=new T.DodecahedronGeometry(1),stone=new T.IcosahedronGeometry(1)
 const natural=(x,z,r)=>{
   oval(x,z,1.3*r,r,'#20361e2a')
   oval(x+r*.16,z-r*.15,.9*r,.74*r,'#1d361d40')
   oval(x,z,.5*r,.46*r,'#21342248')
 }
 const tree=(x,z,size)=>{
   const fir=rand()<.8,h=size*(fir?1:.8)
   natural(x,z,h*.23)
   instance(trunk,x,h*.32,z,.018*h,h*.64,.018*h,fir?'#5e422c':'#d7cdb5')
   if(fir){
     const w=h*(.85+rand()*.38)
     instance(pine,x,0,z,w,h,w,pick(['#2c5941','#356444','#486636','#406e52','#426a45']),rand()*tau)
   }else{
     const color=pick(['#7a9344','#709249','#8ba551','#698e48'])
     for(let j=0;j<7;j++){
       const a=j*2.39,r=h*(.106+rand()*.057)
       instance(bush,x+Math.sin(a)*h*.11,h*(.48+j*.062),z+Math.cos(a)*h*.11,r,r*1.34,r,color,a)
     }
   }
 }
 const rock=(x,z,s)=>instance(stone,x,s*.17,z,s,.55*s,s*.78,pick(['#998e79','#b6aa90','#7a7b6c','#c7bfa9']),rand()*tau)
 for(let i=0;i<X*1.7;i++){
   const x=rand()*X-pad,z=river(x)+(rand()<.5?1:-1)*(2.3+rand()*.68)
   rock(x,z,.06+rand()**3*.47)
 }
 // Only plant outside the editable rectangle. The closest side stays open
 // for the overview, with low junipers in place of tall trees.
 for(let i=0;i<Math.min(700,Math.ceil((L+W)*3.2)+180);i++){
   const x=rand()*X-pad,z=rand()*Z-pad
   if(Math.abs(z-river(x))<3.12)continue
   const edge=Math.max(-x,x-L,-z,z-W)
   if(edge<2.3)continue
   if(x<-.5||z>W){
     if(edge<6||z>W&&x<L&&edge<10)continue
     tree(x,z,2.1+rand()*Math.min(5,edge*.32))
   }else tree(x,z,3.8+rand()*5.4)
 }
 for(let i=0;i<X/1.35;i++){
   const x=rand()*X-pad
   tree(x,river(x)-3.4-rand()*5,4+rand()*6.2)
 }
 for(let i=0;i<(L+W)*1.5;i++){
   const x=rand()*(L+9)-4.5,z=rand()*(W+9)-4.5
   if(Math.max(-x,x-L,-z,z-W)<1.1||Math.abs(z-river(x))<2.9)continue
   natural(x,z,.9)
   for(let j=0;j<6;j++){
     const a=j*2.4,r=.19+rand()*.39
     instance(bush,x+.55*Math.sin(a),r*.45,z+.45*Math.cos(a),r,r*(.66+rand()*.7),r,pick(['#54773e','#64843c','#7d9842','#476847']),a)
   }
   rock(x-.55,z+.31,.2+rand()*.32)
 }
 const mat=new T.MeshLambertMaterial({flatShading:true}),obj=new T.Object3D()
 for(const [geom,list] of batch){
   const mesh=new T.InstancedMesh(geom,geom===pine?new T.MeshLambertMaterial({vertexColors:true}):mat,list.length)
   list.forEach(({x,y,z,w,h,d,color,spin},i)=>{
     obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.y=spin;obj.updateMatrix()
     mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new T.Color(color))
   })
   mesh.castShadow=mesh.receiveShadow=true
   out.add(mesh)
 }
 const map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 out.updatePaths=pathPainter(c,map,pad)
 out.updatePaths(paths,options)
 const ground=(w,d,y,material)=>{
   const mesh=new T.Mesh(new T.PlaneGeometry(w,d),material)
   mesh.rotation.x=-Math.PI/2;mesh.position.set(L/2,y,W/2);mesh.receiveShadow=true
   out.add(mesh)
 }
 ground(X,Z,0,new T.MeshLambertMaterial({map}))
 ground(1200,1200,-.08,new T.MeshLambertMaterial({color:'#809457'}))
 return out
}
