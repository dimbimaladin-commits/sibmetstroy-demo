import * as T from './zabory-i-navesy/three.js'
import {sitePose} from './resortPaths.js'
import {createBuildings} from './resortBuildings.js'
import {createLandscape} from './resortLandscape.js'

const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
const V=(...xyz)=>new T.Vector3(...xyz)
const deg=Math.PI/180
const disposeMeshes=root=>{
 const resources=new Set()
 root.traverse(node=>{
   if(node.geometry)resources.add(node.geometry)
   if(node.isInstancedMesh)resources.add(node)
   if(!node.material)return
   for(const mat of [node.material].flat()){
     if(resources.has(mat))continue
     resources.add(mat)
     for(const value of Object.values(mat))if(value?.isTexture)resources.add(value)
   }
 })
 for(const r of resources)r.dispose()
 root.clear()
}

// Camera changes never write to the editable plan. World units are metres,
// with Z along the plan's Y axis and positive Y pointing towards the sky.
export function mountResort3D(root,{onFocus,onScale,onError}){
 const canvas=document.createElement('canvas')
 canvas.tabIndex=0
 canvas.setAttribute('aria-label','Вид базы в 3D. Стрелки вращают камеру, плюс и минус меняют масштаб. Home возвращает общий вид.')
 const ctx=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
 if(!ctx)throw new Error('WebGL 2 недоступен')
 const renderer=new T.WebGLRenderer({canvas,context:ctx,antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.12,1200)
 const sun=new T.DirectionalLight('#fff1d2',2.22)
 const sky=new T.HemisphereLight('#f9fbff','#e1d3bc',1.8)
 const rim=new T.DirectionalLight('#e4f0ff',.42)
 rim.position.set(1,1,-1)
 scene.background=new T.Color('#dfecec')
 scene.fog=new T.Fog('#deebeb',40,130)
 scene.add(sun,sun.target,sky,rim)
 const park=new T.Group()
 scene.add(park)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 sun.castShadow=true
 const shadowSize=matchMedia('(max-width: 700px)').matches?1024:2048
 sun.shadow.mapSize.set(shadowSize,shadowSize)
 sun.shadow.bias=-.00016
 sun.shadow.normalBias=.021
 let buildings,landscape,layout,objects,modelKey='',routeKey='',diagonal=0
 let width=0,height=0,frame=0,destroyed=false,paused=false
 let focus='',motion=null,current=null,view=null
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const controller=new AbortController()
 const on=(kind,fn,opts={})=>canvas.addEventListener(kind,fn,{...opts,signal:controller.signal})
 const pointers=new Map(),caster=new T.Raycaster()
 const UP=V(0,1,0)
 const heading=yaw=>V(Math.sin(yaw),0,Math.cos(yaw))
 const right=yaw=>V(Math.cos(yaw),0,-Math.sin(yaw))
 const atAngle=(yaw,pitch)=>heading(yaw).multiplyScalar(Math.cos(pitch)).addScaledVector(UP,Math.sin(pitch))
 function defaultView(id){
   const object=objects.get(id)
   if(!object)return {x:layout.length/2,y:.95,z:layout.width/2,yaw:-.51,pitch:.656,zoom:1}
   const {center,item,position:p}=object
   const yaw=(item.model==='sauna'?.53:-.53)-p.rotation*deg
   return {x:center.x,y:center.y,z:center.z,yaw,pitch:.365,zoom:1}
 }
 // Compute a perspective fit for this angle and viewport, including the roofs.
 // The plot and each individual module have their own bounds.
 function distance(id,yaw,pitch){
   const target=defaultView(id)
   const obj=objects.get(id)
   const dx=obj?obj.halfSize.x:layout.length/2
   const dz=obj?obj.halfSize.z:layout.width/2
   const up=atAngle(yaw,pitch+Math.PI/2),back=atAngle(yaw,pitch),side=right(yaw)
   const slope=Math.tan(.5*camera.fov*deg)
   const radius=(x,y,z,fill)=>{
     const v=V(x,y,z),k=1/(fill*slope)
     return v.dot(back)+Math.max(Math.abs(v.dot(side))*k/camera.aspect,Math.abs(v.dot(up))*k)
   }
   let dist=1
   for(const x of [-dx,dx])for(const z of [-dz,dz]){
     if(!obj)dist=Math.max(dist,radius(x,-target.y,z,1.1))
     else for(const y of [-obj.halfSize.y,obj.halfSize.y])dist=Math.max(dist,radius(x,y,z,.86))
   }
   if(!obj)for(const {box:{min,max}} of objects.values()){
     for(const x of [min.x,max.x])for(const z of [min.z,max.z])
       for(const y of [min.y,max.y])dist=Math.max(dist,radius(x-target.x,y-target.y,z-target.z,.89))
   }
   return dist
 }
 function schedule(){
   if(!paused&&!destroyed&&!frame)frame=requestAnimationFrame(draw)
 }
 function updateScale(){
   onScale(view.zoom<=.61,view.zoom>=maxZoom()-.001)
 }
 function maxZoom(){return focus?3:Math.min(50,Math.max(4,diagonal/4))}
 function fly(id,animated=true){
   focus=objects.has(id)?id:''
   view=defaultView(focus)
   if(animated&&current&&!reduced.matches){
     const delta=view.yaw-current.yaw
     const from={...current,yaw:view.yaw-Math.atan2(Math.sin(delta),Math.cos(delta))}
     motion={from,start:performance.now()}
   }else motion=null
   onFocus(focus)
   updateScale()
   schedule()
 }
 function draw(now){
   frame=0
   if(paused||destroyed||!root.isConnected||!layout)return
   const w=root.clientWidth,h=root.clientHeight
   if(!w||!h)return
   try{
     if(width!==w||height!==h){
       width=w;height=h
       renderer.setPixelRatio(Math.min(2,Math.max(1.45,devicePixelRatio||1),Math.sqrt(2350000/(w*h))))
       renderer.setSize(w,h,false)
       camera.aspect=w/h
       camera.updateProjectionMatrix()
     }
     current={...view,distance:distance(focus,view.yaw,view.pitch)/view.zoom}
     if(motion){
       const f=clamp((now-motion.start)/480,0,1),t=f*f*(3-2*f)
       for(const key of Object.keys(current))current[key]=motion.from[key]*(1-t)+current[key]*t
       if(f===1)motion=null
       else schedule()
     }
     const {x,y,z,yaw,pitch,distance:r}=current
     const origin=V(x,y,z),back=atAngle(yaw,pitch)
     camera.position.copy(origin).addScaledVector(back,r)
     camera.lookAt(origin)
     camera.updateMatrixWorld()
     scene.fog.near=r+Math.max(8,Math.min(r*.32,diagonal*.45))
     scene.fog.far=scene.fog.near+Math.max(32,r*.75)
     // A foreground roof must not block a close-up of the selected facade.
     const ray=new T.Ray(origin,back)
     for(const group of buildings.children){
       const obj=objects.get(group.userData.id)
       const hit=focus&&group.userData.id!==focus&&ray.intersectBox(obj.box,V())
       group.visible=!hit||hit.distanceTo(origin)>r
     }
     renderer.render(scene,camera)
   }catch(error){onError(error)}
 }
 function update(items,plan,paths=[],options={}){
   paused=false
   const key=JSON.stringify([plan,items.map(i=>[i.id,i.finish,i.panorama,i.mirror,i.depth,i.points])])
   const route=paths.length?JSON.stringify([paths,options.width,options.material]):''
   if(key===modelKey){
     if(route!==routeKey){
       landscape.updatePaths(paths,options)
       routeKey=route
     }
     updateScale();schedule();return
   }
   const resized=plan.length!==layout?.length||plan.width!==layout?.width
   modelKey=key;layout=plan
   if(buildings)disposeMeshes(park)
   diagonal=Math.hypot(plan.length,plan.width)
   objects=new Map(items.map(item=>[item.id,{item,position:sitePose(item,plan.positions[item.id])}]))
   buildings=createBuildings(items,plan)
   park.add(buildings)
   for(const g of buildings.children){
     const object=objects.get(g.userData.id),p=object.position
     g.position.set(p.x,0,p.z)
     g.rotation.y=-p.rotation*deg
     object.box=new T.Box3().setFromObject(g)
     object.center=object.box.getCenter(V())
     object.halfSize=object.box.getSize(V()).multiplyScalar(.5)
   }
   landscape=createLandscape(items,plan,paths,options)
   park.add(landscape)
   routeKey=route
   const r=diagonal*.61+3
   sun.target.position.set(plan.length/2,0,plan.width/2)
   sun.position.copy(sun.target.position).addScaledVector(V(-.87,1.21,.69),r*1.7)
   Object.assign(sun.shadow.camera,{left:-r,right:r,bottom:-r,top:r,near:.1,far:r*6})
   sun.shadow.camera.updateProjectionMatrix()
   renderer.shadowMap.needsUpdate=true
   if(!view||resized||focus)fly(objects.has(focus)?focus:'',false)
   else {updateScale();schedule()}
 }
 function zoom(multiplier){
   if(!view)return
   motion=null
   view.zoom=clamp(view.zoom*multiplier,.6,maxZoom())
   updateScale();schedule()
 }
 function pan(dx,dy){
   if(!current)return
   const k=2*current.distance*Math.tan(camera.fov*deg/2)/height
   const delta=right(view.yaw).multiplyScalar(-dx*k).addScaledVector(heading(view.yaw),-dy*k/Math.sin(view.pitch))
   view.x=clamp(view.x+delta.x,0,layout.length)
   view.z=clamp(view.z+delta.z,0,layout.width)
 }
 function turn(yaw,pitch=0){
   if(!view)return
   motion=null
   view.yaw+=yaw
   view.pitch=clamp(view.pitch+pitch,.235,1.48)
   schedule()
 }
 function pick(x,y){
   const b=canvas.getBoundingClientRect()
   caster.setFromCamera(new T.Vector2((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2),camera)
   let node=caster.intersectObjects(buildings.children.filter(child=>child.visible),true)[0]?.object
   while(node&&node.parent!==buildings)node=node.parent
   if(node)fly(node.userData.id)
   else if(focus)fly('')
 }
 on('webglcontextlost',event=>{event.preventDefault();onError(new Error('Контекст WebGL потерян'))})
 on('contextmenu',e=>e.preventDefault())
 on('pointerdown',e=>{
   if(pointers.size>=2||!view)return
   e.preventDefault()
   canvas.focus({preventScroll:true})
   canvas.setPointerCapture(e.pointerId)
   const point={x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button!==0,moved:0}
   pointers.set(e.pointerId,point)
   if(pointers.size===2)for(const p of pointers.values())p.moved=100
 })
 on('pointermove',e=>{
   const prev=pointers.get(e.pointerId)
   if(!prev)return
   const dx=e.clientX-prev.x,dy=e.clientY-prev.y
   prev.moved+=Math.hypot(dx,dy)
   const other=[...pointers.values()].find(p=>p!==prev)
   if(other){
     const before=Math.hypot(prev.x-other.x,prev.y-other.y),after=Math.hypot(e.clientX-other.x,e.clientY-other.y)
     if(Math.min(before,after)>8)zoom(after/before)
     pan(dx/2,dy/2)
     schedule()
   }else if(prev.pan){
     motion=null;pan(dx,dy);schedule()
   }else if(prev.moved>3)turn(-dx*.009,dy*.007)
   prev.x=e.clientX;prev.y=e.clientY
 })
 on('pointerup',e=>{
   const p=pointers.get(e.pointerId)
   pointers.delete(e.pointerId)
   if(p&&!p.pan&&p.moved<=5&&current)pick(e.clientX,e.clientY)
 })
 for(const name of ['pointercancel','lostpointercapture'])on(name,e=>pointers.delete(e.pointerId))
 on('dblclick',e=>{e.preventDefault();fly('')})
 on('wheel',e=>{
   if(!canvas.matches(':focus')&&!canvas.closest('dialog[open]'))return
   if(e.ctrlKey||e.metaKey)return
   e.preventDefault()
   zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-180,180)*.0019))
 },{passive:false})
 on('keydown',e=>{
   if(e.key==='Home')fly('')
   else if(['+','=','-','_'].includes(e.key))zoom(['+','='].includes(e.key)?1.25:.8)
   else if(e.key==='ArrowLeft'||e.key==='ArrowRight')turn(e.key==='ArrowLeft'?.22:-.22)
   else if(e.key==='ArrowUp'||e.key==='ArrowDown')turn(0,e.key==='ArrowUp'?.12:-.12)
   else return
   e.preventDefault()
 })
 const observer=new ResizeObserver(schedule)
 root.replaceChildren(canvas)
 observer.observe(root)
 return {update,zoom,fly,turn,
   pause(){paused=true;motion=null;pointers.clear();cancelAnimationFrame(frame);frame=0},
   destroy(){
     destroyed=true;observer.disconnect();controller.abort()
     cancelAnimationFrame(frame);disposeMeshes(park)
     sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove()
   }
 }
}
