import * as T from './three.js'
import {parkingCenters,parkingCar} from './parking.js'
import {buildRangeRover} from './range-rover.js'

// World axes are in metres. Only drawing geometry is generated here. The cost
// model owns all quantities, including the actual post and opening layout.
const pi=Math.PI, clamp=(n,a,b)=>Math.max(a,Math.min(n,b)), vec=(...a)=>new T.Vector3(...a)
const dim=n=>+n.toFixed(3)
const meters=v=>String(dim(v)).replace('.',',')+' м'
const zinc='#9daab1', ink='#273039', graphite='#161f27'
function canvas(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c
}

// All finishes are generated locally. Keep texture seams periodic and the
// random pattern stable across edits, exports and browser restarts.
function finish(kind){
  const c=canvas(256,256),g=c.getContext('2d')
  g.fillStyle='#f9fafb';g.fillRect(0,0,256,256)
  let seed=812
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const stroke=(x,y,X,Y,w,color)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=w;g.strokeStyle=color;g.stroke()
  }
  if(kind==='grid'){
    for(let i=0;i<8;i++){
      stroke(32*i+.5,0,32*i+.5,256,1,'#e6e9eb')
      stroke(0,32*i+.5,256,32*i+.5,1,'#e6e9eb')
    }
  }else if(kind==='shade'||kind==='base'){
    const grad=kind==='shade'?g.createRadialGradient(128,128,45,128,128,128):g.createLinearGradient(0,256,0,0)
    grad.addColorStop(0,'rgba(255,255,255,.95)')
    grad.addColorStop(.4,'rgba(255,255,255,.44)')
    grad.addColorStop(1,'rgba(255,255,255,0)')
    g.clearRect(0,0,256,256);g.fillStyle=grad;g.fillRect(0,0,256,256)
  }else if(kind==='paving'||kind==='lawn'||kind==='wood'){
    for(let i=0;i<32000;i++){
      g.fillStyle='rgba(20,37,48,'+rnd()*(kind==='wood'?.085:.047)+')'
      g.fillRect(rnd()*256,rnd()*256,1+rnd()*3,kind==='wood'?rnd()*82:1+rnd()*2)
    }
    if(kind==='paving') {
      for(let j=0;j<=4;j++){
        stroke(0,j*64,256,j*64,1,'#c7cace')
        for(let i=0;i<=4;i++)stroke(i*64,j*64,i*64,(j+1)*64,1,'#c7cace')
      }
    }
    if(kind==='wood'){
      for(let i=-5;i<265;i+=2){
        g.beginPath()
        for(let j=0;j<=256;j+=4)g.lineTo(i+Math.cos(j/41+i/8)*5,j)
        g.lineWidth=rnd()*3;g.strokeStyle='rgba(45,28,21,'+rnd()*.28+')';g.stroke()
      }
    }
  }else if(kind==='chain'||kind==='mesh'){
    g.clearRect(0,0,256,256)
    for(const [w,col] of [[16,'#89949c'],[8,'#fff']]){
      stroke(0,0,256,256,w,col); stroke(256,0,0,256,w,col)
    }
    if(kind==='mesh'){
      g.clearRect(0,0,256,256)
      for(let i=0;i<4;i++)stroke(i*64+3,0,i*64+3,256,7,'white')
      stroke(0,4,256,4,12,'white')
    }
  }else{
    const gradient=g.createLinearGradient(0,0,256,0)
    const stops = kind==='slat'?[[0,'#939393'],[.12,'#999'],[.19,'#fff'],[.55,'#eee'],[.86,'#fff'],[.88,'#999'],[1,'#aaa']]
      :kind==='poly'?[[0,'#a0a9aa'],[.2,'#dde4e8'],[.8,'#fff'],[1,'#b7bfc3']]
      :[[0,'#eee'],[.13,'#fff'],[.16,'#93969b'],[.29,'#c3cad0'],[.32,'#eee'],[.83,'#d7dce0'],[.86,'#f8f8f8'],[.97,'#fff'],[1,'#eee']]
    for(const [x,k] of stops)gradient.addColorStop(x,k)
    g.fillStyle=gradient;g.fillRect(0,0,256,256)
    if(kind==='tile'){
      const shade=g.createLinearGradient(0,0,0,256)
      shade.addColorStop(0,'rgba(0,0,0,.4)');shade.addColorStop(.15,'rgba(0,0,0,.09)')
      shade.addColorStop(.95,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(255,255,255,.25)')
      g.fillStyle=shade;g.fillRect(0,0,256,256)
    }
  }
  return c
}

// A small studio panorama gives black paint and glass moving highlights.
// Share the reflection texture across edits and captures in the same viewer.
function carReflections(){
  const c=canvas(256,128),g=c.getContext('2d')
  const sky=g.createLinearGradient(0,0,0,128)
  for(const [at,color] of [[0,'#506682'],[.27,'#b4c6de'],[.36,'#eff5ff'],[.4,'#374658'],[.51,'#0c1018'],[.56,'#9b9fa4'],[.75,'#292d31'],[1,'#0d1114']])
    sky.addColorStop(at,color)
  g.fillStyle=sky;g.fillRect(0,0,256,128)
  for(const x of [18,99,144,210]){
    g.fillStyle='#192330';g.fillRect(x,26,23,42)
    g.fillStyle='#ffffff';g.fillRect(x+3,33,3,28);g.fillRect(x+8,33,11,28)
  }
  const map=new T.CanvasTexture(c)
  map.mapping=T.EquirectangularReflectionMapping
  map.colorSpace=T.SRGBColorSpace
  return map
}

function geometry(r,reflections){
  const scene=new T.Scene(), boxes=[], markers=[], extents=[], groups=new Map(), maps=new Map(), mats=new Map()
  const unit=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,16),images=new Map()
  let basis=new T.Matrix4()
  const tmp=new T.Object3D()
  function local(x,y,z,angle,fn){
    const previous=basis
    basis=previous.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x,y,z))
    fn()
    basis=previous
  }
  function shade(color,kind='',u=1,v=1,opacity=1){
    const key=[color,kind,u,v,opacity].join('|')
    if(!mats.has(key)){
      let map=null
      if(kind){
        if(!images.has(kind))images.set(kind,finish(kind))
        map=new T.CanvasTexture(images.get(kind))
        map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
        map.repeat.set(u,v);map.anisotropy=4;maps.set(key,map)
      }
      const m=new T.MeshStandardMaterial({color,map,roughness:kind==='poly'?.25:kind==='paving'||kind==='lawn'?.96:.58,
        metalness:['paving','wood','lawn','grid'].includes(kind)?0:.12,transparent:opacity<1,opacity,
        depthWrite:opacity===1,alphaTest:kind==='chain'||kind==='mesh'?.024:0,side:T.DoubleSide})
      mats.set(key,m)
    }
    return mats.get(key)
  }
  function part(geom,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,cast=true){
    if(w<=0||h<=0||d<=0)return
    const mat=typeof color==='string'?shade(color):color
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix()
    const matrix=new T.Matrix4().multiplyMatrices(basis,tmp.matrix)
    const key=geom.id+'-'+mat.id+'-'+cast
    if(!groups.has(key))groups.set(key,{geom,mat,cast,list:[]})
    groups.get(key).list.push(matrix)
  }
  const b=(...args)=>part(unit,...args)
  const rod=(...args)=>part(cylinder,...args)
  const planeUnit=new T.PlaneGeometry()
  function contact(x,y,z,w,l,opacity=.55,texture='shade'){
    part(planeUnit,x,y,z,w,l,1,shade('#152333',texture,1,1,opacity),-pi/2,0,0,false)
  }
  function beam(x0,y0,z0,x1,y1,z1,w,d,color){
    const dx=x1-x0,dy=y1-y0,dz=z1-z0
    local((x1+x0)/2,(y1+y0)/2,(z1+z0)/2,Math.atan2(-dz,dx),()=>{
      b(0,0,0,Math.hypot(dx,dy,dz),w,d,color,0,0,Math.atan2(dy,Math.hypot(dx,dz)))
    })
  }
  function label(x,y,z,X,Y,Z,text,tag=''){
    const a=vec(x,y,z).applyMatrix4(basis),bb=vec(X,Y,Z).applyMatrix4(basis)
    markers.push({a,b:bb,text,tag})
  }
  const p=r.p,g=r.geo
  function foot(w,k){
    contact(0,.01,0,w*5,w*5,.4)
    if(p.base==='concrete'||p.base==='rubble')rod(0,.01,0,p.hole||w*2,.035,p.hole||w*2,'#abb1b3')
    if(p.base==='pile')rod(0,.036,0,w*1.35,.072,w*1.35,ink)
    if(k){
      b(0,.022,0,w*1.8,.044,w*1.8,ink)
      for(const i of [-1,1])for(const j of [-1,1])b(i*w*.7,.052,j*w*.7,.02,.02,.02,zinc)
    }
  }

  function fence(){
    const total=p.height+p.gap,py=p.postHeight??total,
      [pw=0,ph=pw]=String(p.section||'').split(/[×хx]/).map(Number),
      w=pw?pw/1000:clamp(g.perimeter*.00135,.07,.155),d=ph?ph/1000:w,
      postMat=p.post==='wood'?shade('#aa754e','wood'):p.paint==='none'?zinc:ink
    const points=g.sides.map(s=>s.a)
    if(r.p.closed){
      const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
      const geo=new T.ShapeGeometry(shape)
      part(geo,0,.003,0,1,1,1,shade('#d0dacc','lawn',.55,.55),-pi/2,0,0,false)
    }
    for(const [idx,s] of g.sides.entries()){
      const [x,z]=s.a,[X,Z]=s.b
      extents.push(vec(x,0,z),vec(x,Math.max(total,py),z),vec(X,0,Z),vec(X,Math.max(total,py),Z))
      local(x,0,z,Math.atan2(z-Z,X-x),()=>{
        label(0,0,0,s.length,0,0, String.fromCharCode(65+idx)+'  ·  '+meters(s.length),'side')
        if(idx===0)label(0,0,0,0,total,0,meters(total),'height')
        for(const t of s.posts){
          if(Math.abs(t-s.length)<1e-7&&(p.closed||idx!==g.sides.length-1))continue
          local(t,0,0,0,()=>{
            foot(w,false)
            const pillar=p.post==='round'?rod:b
            pillar(0,py/2,0,w,py,d,postMat)
            pillar(0,py+.012,0,w*1.1,.024,d*1.1,graphite)
            pillar(0,py+.03,0,w,.014,d,postMat)
          })
        }
        for(const [j,[lo,hi]] of s.spans.entries()){
          const mat=s.material==='mixed'?(j%2?'picket':'profile'):s.material
          const length=hi-lo,at=(hi+lo)/2,gap=p.gap,h=p.height,mid=gap+h/2
          const clear=Math.max(.001,length-pw/1000)
          const width=Math.max(.001,length-(p.cladding==='span'&&mat==='profile'?w:.002))
          const plane=p.cladding==='span'&&mat==='profile'?0:d*.5+.018
          if(p.closed)contact(at,.008,-h*.19,length,h*.38,.24,'base')
          for(let k=0;k<p.rails;k++){
            b(at,gap+h*((k+.55)/(p.rails+.1)),-d*.5-.017,length,.057,.032,postMat)
          }
          if(mat==='profile'){
            const ribs=clamp(Math.round(width/p.sheetWork*8),2,160)
            b(at,mid,plane,width,h,.034,shade(p.color,'profile',ribs))
            b(at,gap+h,plane,width,.028,.049,p.color)
            b(at,mid,plane-.025,width,h,.016,shade(p.color,'profile',ribs))
            for(let k=0;k<ribs;k++){
              b(at+width*((k+.5)/ribs-.5),mid,plane+.021,Math.min(width/ribs*.34,.068),h,.022,p.color)
            }
          }else if(['picket','wood'].includes(mat)){
            const n=Math.max(1,Math.floor((clear+p.spacing)/(p.slat+p.spacing)+1e-8))
            const step=clear/n,slat=Math.min(step,p.slat)
            const panel=shade(p.color,mat==='wood'?'wood':'slat')
            for(let k=0;k<n;k++){
              const u=lo+pw/2000+(k+.5)*step
              b(u,mid,plane,slat,h,.026,panel)
              if(p.double&&(k!==n-1||n===1))
                b(n===1?u:u+step/2,mid,-plane-.047,slat,h,.026,panel)
            }
          }else if(mat==='chain'||mat==='mesh'){
            const wire=shade(p.color,mat,Math.max(1,Math.round(length/(mat==='chain'?.1:.22))),Math.ceil(h/.15),.98)
            part(planeUnit,at,mid,plane,length,h,1,wire)
            if(mat==='mesh')for(let k of [.1,.9])b(at,gap+k*h,plane+.013,length,.024,.036,p.color)
            if(p.mount==='clamps')for(let k of [.15,.85])b(lo,gap+k*h,plane+.02,w,.05,.023,zinc)
          }else if(mat==='louver'){
            // Group subpixel louvres on very large perimeters only.
            const n=Math.min(Math.ceil(h/p.louver),Math.max(12,Math.floor(12000/g.spanCount))),interval=h/n
            for(let k=0;k<n;k++)b(at,gap+(k+.5)*interval,0,length,interval*1.03,.026,p.color,-.4)
          }else{
            const n=Math.max(1,Math.round(length/.14))
            for(let i=1;i<n;i++)b(lo+i*length/n,mid,0,.026,h,.026,p.color)
            for(let t of [.09,.91])b(at,gap+h*t,0,length,.044,.035,p.color)
          }
        }
        for(const o of s.openings){
          const n=o.type==='swing'?2:1,leaf=o.width/n,mid=p.gap+p.height*.5
          const gate=shade(p.color,'profile',Math.max(1,Math.round(leaf*10)))
          label(o.offset,total,0,o.offset+o.width,total,0,(o.type==='wicket'?'Калитка ':'Ворота ')+meters(o.width),'gate')
          for(let k=0;k<n;k++)local(o.offset+leaf*(k+.5),mid,d*.55+.025,0,()=>{
            const W=Math.max(.08,leaf-w*.6-.012),H=p.height-.088
            b(0,0,0,W,H,.053,gate)
            for(const sign of [-1,1]){
              b(sign*(W-.07)/2,0,0,.077,H,.09,ink)
              b(0,sign*H/2,0,W,.081,.09,ink)
            }
            beam(-W*.49,-H*.48*(k?-1:1),-.045,W*.49,H*.48*(k?-1:1),-.045,.064,.03,ink)
            b((k?-1:1)*(W/2-.16),0,.07,.155,.05,.09,zinc)
          })
          if(o.type==='slide')b(o.offset+o.width/2,.055,d*.5+.035,o.width+.22,.11,.14,graphite)
          if(o.auto)b(o.offset+.18,.18,-.21,.26,.36,.25,ink)
        }
      })
    }
  }
  function objects(){
    const wood=shade('#bf8856','wood'),tint='#e3dad0'
    const centers=parkingCenters(p)
    if(centers.length){
      // Reuse each mesh and texture across vehicles, even for narrow bays.
      const {width,length,height}=parkingCar
      for(const x of centers)for(const dx of [-width/2,width/2])for(const z of [-length/2,length/2]){
        extents.push(vec(x+dx,0,z),vec(x+dx,height,z))
      }
      buildRangeRover({shade,reflections,maps,mats,
        part(geom,x,...args){for(const cx of centers)part(geom,x+cx,...args)},
        contact(x,...args){for(const cx of centers)contact(x+cx,...args)}
      })
    }
    else if(p.purpose==='rest'||p.purpose==='terrace'){
      const lounge=p.purpose==='terrace'
      if(lounge) {
        for(let i=0;i<18;i++)b(0,.045,p.length*((i+.5)/18-.5),p.width,.086,p.length/18-.006,wood)
        local(0,.09,0,0,()=>{
          for(let i=0;i<3;i++){
            b(i*.62-.62,.213,-.698,.606,.311,.83,tint)
            b(i*.62-.62,.54,-1.031,.606,.58,.164,tint,-.123)
          }
          for(let q of [-1,1])b(q*.976,.33,-.699,.135,.509,.858,wood)
          b(0,.435,.387,1.33,.069,.674,wood)
          for(let q of [-1,1])for(let t of [-1,1])b(q*.537,.212,.387+t*.246,.056,.424,.056,ink)
        })
      }else{
        b(0,.78,0,.9,.07,1.8,wood)
        for(let q of [-1,1])for(let t of [-1,1]){
          b(q*.345,.38,t*.78,.086,.76,.086,ink)
          local(q*.824,0,t*.492,0,()=>{
            b(0,.457,0,.482,.058,.482,wood)
            b(q*.217,.716,0,.07,.461,.482,wood)
            for(let i of [-1,1])for(let j of [-1,1])b(i*.186,.218,j*.186,.039,.436,.039,ink)
          })
        }
      }
    }else if(p.purpose==='entry'){
      for(let i=0;i<3;i++)b(0,.081*(i+1),-.5*p.length+.5*(p.length-i*.3),Math.min(1.65,p.width),.162*(i+1),Math.max(.15,p.length-i*.3),'#c4c6c4')
      if(p.attached)b(0,1.476,-g.roofLength/2+.065,.986,1.98,.084,'#615349')
    }else if(p.purpose==='utility'){
      for(let i=0;i<5;i++){
        b(0,.099+i*.22,-.225,1.38,.197,.943,wood)
        for(let t of [-1,1])b(t*.453,.18+i*.22,-.225,.101,.072,.939,ink)
      }
      for(let i of [-1,1])b(i*.431,.366,.739,.715,.732,.709,'#b98d60')
    }else if(p.purpose==='custom'){
      // Neutral scale figure, not a component of the order.
      const sphere=new T.SphereGeometry(.5,16,12)
      const cloth='#616f7b'
      part(sphere,0,1.623,0,.202,.253,.227,cloth)
      rod(0,1.501,0,.115,.139,.118,cloth)
      part(sphere,0,1.181,0,.437,.693,.254,cloth)
      part(sphere,0,.94,0,.358,.32,.222,cloth)
      for(const q of [-1,1]){
        rod(q*.096,.63,0,.15,.509,.158,cloth,0,0,q*.064)
        rod(q*.12,.257,0,.113,.436,.132,cloth,0,0,q*.024)
        part(sphere,q*.128,.056,.055,.139,.108,.283,ink)
        part(sphere,q*.185,1.38,0,.159,.178,.182,cloth)
        rod(q*.222,1.224,0,.123,.325,.133,cloth,0,0,q*.16)
        rod(q*.253,.923,.035,.092,.331,.101,cloth,-.18)
        part(sphere,q*.255,.753,.079,.095,.154,.101,cloth)
      }
      contact(0,.01,0,.761,.509,.45)
      label(.32,0,0,.32,1.75,0,'Рост 1,75 м','height')
    }
  }
  function canopy(){
    const w=p.width/2,l=p.length/2,hw=g.roofWidth/2,hl=g.roofLength/2,
      rafter=p.frameColor,profile=g.profile,n=p.frames||2,sz=.112
    const yAt=x=>{
      const i=profile.findIndex(a=>a[0]>=x)
      if(i<0)return profile.at(-1)[1]
      if(i===0)return profile[0][1]
      const [X,Y]=profile[i-1],[X1,Y1]=profile[i]
      return Y+(Y1-Y)*(x-X)/(X1-X)
    }
    for(const [x,y] of profile)for(const z of [-hl,hl])extents.push(vec(x,y,z),vec(x,0,z))
    const pad=p.base==='slab'?'#d3d5d5':'#e0e1e0'
    b(0,-.038,0,p.width+.39,.079,p.length+.39,shade(pad,'paving',Math.ceil(p.width/1.94),Math.ceil(p.length/1.94)),0,0,0,false)
    if(p.attached){
      b(0,(g.top+.24)/2,-hl-.123,g.roofWidth+.5,g.top+.24,.2,'#d3d0c8')
      for(let j=.24;j<g.top+.18;j+=.246)b(0,j,-hl-.019,g.roofWidth+.5,.011,.01,'#bdbab1')
      b(0,g.top+.257,-hl-.123,g.roofWidth+.54,.057,.243,'#969fa5')
    }
    for(let i=0;i<n;i++){
      const z=l-i*p.length/(n-1)
      for(const q of [-1,1]){
        const height=yAt(q*w)
        local(q*w,0,z,0,()=>{
          b(0,(height-.085)/2,0,sz,height-.085,sz,rafter)
          foot(sz,true)
          b(0,height-.209,0,sz+.03,.114,sz+.03,rafter)
          if(p.height>1.3&&p.length/(n-1)>1.4){
            for(const k of [-1,1])if((i>0&&k>0)||(k<0&&i<n-1))beam(0,height-.615,0,0,height-.187,k*.43,.065,.067,rafter)
          }
        })
      }
      // Schematic perimeter frame. Truss sections and loading are not inferred.
      for(let j=1;j<profile.length;j++){
        const [x,y]=profile[j-1],[X,Y]=profile[j]
        beam(x,y-.088,z,X,Y-.088,z,.132,.087,rafter)
      }
      if(p.shape==='arch'||p.shape==='gable'){
        beam(-w,yAt(w)-.147,z,w,yAt(w)-.147,z,.084,.085,rafter)
        b(0,(g.top+yAt(w))/2-.13,z,.068,g.top-yAt(w)+.032,.063,rafter)
      }
    }
    for(const k of [-1,1]){
      b(k*w,yAt(k*w)-.141,0,.1,.132,g.roofLength,rafter)
      if(p.drain&&(k===1||p.shape!=='mono')){
        b(k*(hw+.055),p.height-.065,0,.13,.114,g.roofLength,rafter)
        rod(k*(w+.117),(p.height-.18)/2,-l+.032,.079,p.height-.18,.079,rafter)
        beam(k*(w+.117),p.height-.2,-l+.032,k*(hw+.055),p.height-.064,-l+.032,.075,.075,rafter)
      }
    }
    if(p.roof!=='none'){
      const poly=p.roof==='poly',tile=p.roof==='tile'
      const texture=shade(p.color,poly?'poly':tile?'tile':'profile',Math.round(g.roofLength/(poly?.046:tile?.2:.133)),tile?Math.max(1,Math.round(g.roofWidth/(profile.length-1)/.32)):1,poly?.69:1)
      const sections=1+Math.ceil(Math.max(0,g.roofLength-p.sheetFull)/p.sheetWork-1e-9)
      for(let i=1;i<profile.length;i++){
        const [x,y]=profile[i-1],[X,Y]=profile[i]
        const len=Math.hypot(Y-y,X-x),angle=Math.atan2(Y-y,X-x)
        // Each slope uses u along the eaves and v down the fall.
        const panel=new T.PlaneGeometry(g.roofLength,len+.002)
        panel.rotateX(-pi/2);panel.rotateY(-pi/2)
        part(panel,(x+X)/2,(y+Y)/2,0,1,1,1,texture,0,0,angle,!poly)
        for(let j=0;j<=sections;j++){
          const z=j===sections?-hl:hl-p.sheetWork*j
          beam(x,y+.005,z,X,Y+.005,z,.025,.03,poly?zinc:p.color)
        }
        for(const k of [-1,1])beam(x,y-.035,k*hl,X,Y-.035,k*hl,.084,.047,rafter)
      }
      for(const [x,y] of [profile[0],profile.at(-1)])b(x,y-.04,0,.046,.09,g.roofLength,rafter)
      if(p.shape==='gable')b(0,g.top,0,.086,.043,g.roofLength,p.color)
    }
    objects()
    label(-w,0,l,w,0,l,meters(p.width),'side')
    label(w,0,l,w,0,-l,meters(p.length),'side')
    label(-w,0,l,-w,p.shape==='mono'?g.top:p.height,l,meters(p.shape==='mono'?g.top:p.height),'height')
    if(p.shape==='mono'&&p.rise)label(w,0,-l,w,p.height,-l,meters(p.height),'height')
    else if(p.rise)label(0,0,-l,0,g.top,-l,'Верх '+meters(g.top),'height')
  }
  if(r.mode==='fence')fence();else canopy()
  const bounds=new T.Box3().setFromPoints(extents),center=bounds.getCenter(vec()),size=bounds.getSize(vec())
  const scale=Math.max(size.x,size.y,size.z,1)
  const ground=new T.PlaneGeometry(scale*20,scale*20)
  part(ground,center.x,-.032,center.z,1,1,1,shade('#e0e5e9','grid',40,40),-pi/2,0,0,false)
  for(const {geom,mat,list,cast} of groups.values()){
    const mesh=new T.InstancedMesh(geom,mat,list.length)
    list.forEach((v,i)=>mesh.setMatrixAt(i,v))
    mesh.castShadow=cast;mesh.receiveShadow=true
    scene.add(mesh);boxes.push(mesh)
  }
  const sun=new T.DirectionalLight('#fff5df',2.28)
  sun.target.position.copy(center);sun.position.copy(center).addScaledVector(vec(-.65,1.97,.36),scale)
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
  const sc=scale*.93
  Object.assign(sun.shadow.camera,{left:-sc,right:sc,top:sc,bottom:-sc,near:.01,far:scale*5})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.0011*scale;sun.shadow.bias=-.00015
  const rim=new T.DirectionalLight('#dceaff',1.14)
  rim.position.set(1,.2,-.95)
  scene.add(sun,sun.target,rim,new T.HemisphereLight('#e6f3ff','#e1dfdc',1.85))
  scene.background=new T.Color('#f5f7f8')
  return {scene,groups,markers,center,extents,scale,mode:r.mode,purpose:p.purpose,dispose(){
    for(const m of boxes)m.dispose()
    for(const geom of new Set([...groups.values()].map(g=>g.geom)))geom.dispose()
    for(const m of mats.values())m.dispose()
    for(const t of maps.values())t.dispose()
    sun.shadow.dispose()
  }}
}

function cameraFor(model,state,w,h,dimensions){
  const {center,scale,extents}=model,{az,el,zoom,x,y}=state
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,scale*40)
  const dir=vec(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el))
  camera.position.copy(center).addScaledVector(dir,scale*14)
  camera.lookAt(center);camera.updateMatrixWorld()
  const bounds=new T.Box3().setFromPoints(extents.map(p=>p.clone().applyMatrix4(camera.matrixWorldInverse)))
  const mid=bounds.getCenter(vec()), size=bounds.getSize(vec())
  const margin=dimensions?.83:.91
  const pixels=zoom*margin*Math.min(w/Math.max(.001,size.x),h/Math.max(.001,size.y))
  const cx=mid.x-x*w/pixels,cy=mid.y+y*h/pixels
  camera.left=cx-w/(2*pixels);camera.right=cx+w/(2*pixels)
  camera.top=cy+h/(2*pixels);camera.bottom=cy-h/(2*pixels)
  camera.updateProjectionMatrix()
  return camera
}
function overlay(ctx,model,camera,unit){
  const w=ctx.canvas.width,h=ctx.canvas.height
  const project=v=>{
    const a=v.clone().project(camera)
    return [(1+a.x)*w/2,(1-a.y)*h/2]
  }
  const [ox,oy]=project(model.center)
  const occupied=[],labels=[]
  ctx.save()
  ctx.font='600 '+(12.4*unit)+'px Inter, Arial, sans-serif'
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.lineWidth=1.1*unit
  function line(a,b,c,d){ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()}
  for(const {a,b,text,tag} of model.markers){
    const [xa,ya]=project(a),[xb,yb]=project(b),xm=(xa+xb)/2,ym=(ya+yb)/2
    const length=Math.hypot(xb-xa,yb-ya)
    if(length<unit*4)continue
    const u=(xb-xa)/length,v=(yb-ya)/length
    const sign=tag==='top'?(u<=0?1:-1):u*(ym-oy)-v*(xm-ox)<0?-1:1
    const i=-sign*v,j=sign*u
    const width=ctx.measureText(text).width+14*unit,height=23*unit
    let x,y,found=false,dist
    for(const offset of [1,1.9,2.7,.3]){
      dist=unit*(tag==='gate'?-34:tag==='height'?29:23)*offset
      x=clamp(xm+i*dist,width/2+unit*3,w-width/2-unit*3)
      y=clamp(ym+j*dist,height/2+unit*3,h-height/2-unit*3)
      if(Math.hypot(x-xm,y-ym)>unit*112)continue
      if(occupied.every(([X,Y,W,H=height])=>Math.abs(X-x)>(W+width)/2+unit*4||Math.abs(Y-y)>(H+height)/2+unit*4)){
        found=true;break
      }
    }
    if(!found)continue
    occupied.push([x,y,width])
    const accent=tag==='gate'
    const dx=i*dist,dy=j*dist
    ctx.strokeStyle=accent?'#ed5a17':'rgba(57,75,92,.64)'
    if(tag!=='top'){
      for(const [a0,b0] of [[xa,ya],[xb,yb]]){
        const m=a0+dx,n=b0+dy
        line(a0,b0,m+Math.sign(dist)*i*unit*4,n+Math.sign(dist)*j*unit*4)
        line(m-unit*(i+u)*3,n-unit*(j+v)*3,m+unit*(i+u)*3,n+unit*(j+v)*3)
      }
      line(xa+dx,ya+dy,xb+dx,yb+dy)
    }else line(xm,ym,x,y)
    labels.push({text,x,y,width,height,accent})
  }
  for(const {text,x,y,width,height,accent} of labels){
    ctx.beginPath();ctx.roundRect(x-width/2,y-height/2,width,height,6*unit)
    ctx.fillStyle=accent?'#ff6018':'rgba(255,255,255,.97)';ctx.fill()
    ctx.strokeStyle=accent?'#db5316':'rgba(69,89,102,.21)';ctx.stroke()
    ctx.fillStyle=accent?'white':'#26323c'
    ctx.fillText(text,x,y+unit*.25)
  }
  ctx.restore()
}

function initial({mode,purpose}){
  // Keep the car's front wheel clear of the nearest pillar on first view.
  const parking=purpose==='one'||purpose==='two'
  const [az,el]=parking?[.38,.25]:mode==='canopy'?[.56,.35]:[.51,.59]
  return {az,el,x:0,y:0,zoom:1}
}
// Avoid remeshing when toggling installation / pricing. All geometry-related
// inputs, including nested side and opening data, remain part of the key.
function meshKey(result){
  const {install,delivery,spare,stock,kerf,fixings,...options}=result.p
  return JSON.stringify(options)
}
export function createScene(host){
  const view=canvas(1,1),ctx=view.getContext('2d',{alpha:false})
  view.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab;outline-offset:-3px'
  view.tabIndex=0;view.setAttribute('role','img')
  view.setAttribute('aria-label','Интерактивная 3D-модель. Стрелки поворачивают камеру, Shift и стрелки сдвигают её. Плюс и минус меняют масштаб. Home возвращает исходный вид.')
  host.append(view)
  const glView=canvas(1,1)
  let renderer
  const context=glView.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:false})
  if(context){
    try{
      renderer=new T.WebGLRenderer({canvas:glView,context,alpha:false,antialias:true})
      renderer.shadowMap.enabled=true
      renderer.shadowMap.type=T.PCFSoftShadowMap
      renderer.shadowMap.autoUpdate=false
    }catch{renderer=null}
  }
  const pointers=new Map(),modeStates={}
  let model,currentState,dims=true,pending=0,lastShadow=null,disposed=false
  const previews=new Map()
  let retired,reflectionMap
  const reflections=()=>reflectionMap??=carReflections()
  function render(g,m,s,show,pixelScale){
    const {width:w,height:h}=g.canvas
    const cam=cameraFor(m,s,w,h,show)
    if(renderer&&!context.isContextLost()){
      if(glView.width!==w||glView.height!==h)renderer.setSize(w,h,false)
      if(lastShadow!==m){
        renderer.shadowMap.needsUpdate=true
        lastShadow=m
      }
      renderer.render(m.scene,cam)
      g.drawImage(glView,0,0)
    }else software(g,m,cam)
    if(show)overlay(g,m,cam,pixelScale)
  }
  function draw(){
    pending=0
    if(!model||disposed||!host.clientWidth||!host.clientHeight)return
    const w=host.clientWidth,h=host.clientHeight
    const dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(4e6/(w*h)))
    if(view.width!==Math.round(w*dpr)||view.height!==Math.round(h*dpr)){
      view.width=Math.round(w*dpr);view.height=Math.round(h*dpr)
    }
    render(ctx,model,currentState,dims,dpr*(w<400?.88:1))
    // Let Three reuse its shaders for the replacement geometry.
    retired?.dispose();retired=null
  }
  const queue=()=>{if(!pending&&!disposed)pending=requestAnimationFrame(draw)}
  function reset(both=false){
    if(!model)return
    if(both){
      const other=model.mode==='fence'?'canopy':'fence'
      delete modeStates[other]
    }
    currentState=modeStates[model.mode]=initial(model)
    queue()
  }
  function zoom(factor){
    if(!currentState||!(factor>0))return
    currentState.zoom=clamp(currentState.zoom*factor,.36,16)
    queue()
  }
  function pan(dx,dy){
    if(!currentState)return
    currentState.x=clamp(currentState.x+dx/(host.clientWidth||1),-6,6)
    currentState.y=clamp(currentState.y+dy/(host.clientHeight||1),-6,6)
    queue()
  }
  function orbit(dx,dy){
    if(!currentState)return
    currentState.az-=dx*.009
    currentState.el=clamp(currentState.el+dy*.008,.055,pi*.49)
    queue()
  }
  const observer=new ResizeObserver(queue)
  observer.observe(host)
  view.addEventListener('contextmenu',e=>e.preventDefault())
  view.addEventListener('wheel',e=>{
    e.preventDefault();zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?20:1),-220,220)*.0017))
  },{passive:false})
  view.addEventListener('pointerdown',e=>{
    view.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,move:e.shiftKey||e.button!==0})
    view.style.cursor='grabbing'
  })
  for(const event of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(event,e=>{
    pointers.delete(e.pointerId)
    if(!pointers.size)view.style.cursor='grab'
  })
  view.addEventListener('pointermove',e=>{
    const prev=pointers.get(e.pointerId)
    if(!prev)return
    const x=e.clientX,y=e.clientY,dx=x-prev.x,dy=y-prev.y
    if(pointers.size===2){
      const other=[...pointers.values()].find(k=>k!==prev)
      const before=Math.hypot(other.x-prev.x,other.y-prev.y)
      if(before>1)zoom(Math.hypot(other.x-x,other.y-y)/before)
      pan(dx/2,dy/2)
    }else if(pointers.size===1){
      if(prev.move||e.shiftKey)pan(dx,dy)
      else orbit(dx,dy)
    }
    prev.x=x;prev.y=y
  })
  view.addEventListener('keydown',e=>{
    const delta={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,16],ArrowDown:[0,-16]}[e.key]
    if(delta)(e.shiftKey?pan:orbit)(...delta)
    else if(e.key==='Home')reset()
    else if(e.key==='+'||e.key==='=')zoom(1.2)
    else if(e.key==='-')zoom(1/1.2)
    else return
    e.preventDefault()
  })
  glView.addEventListener('webglcontextlost',e=>{e.preventDefault();queue()})
  glView.addEventListener('webglcontextrestored',()=>{
    if(renderer){renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;lastShadow=null}
    queue()
  })
  return {
    update(result,dimensions=true){
      const key=meshKey(result),cache=previews.get(result.mode)
      if(!cache||cache.key!==key){
        const next=geometry(result,reflections)
        retired?.dispose();retired=cache?.model
        previews.set(result.mode,{key,model:next})
      }
      model=previews.get(result.mode).model
      currentState=modeStates[result.mode]??=initial(model)
      dims=dimensions
      queue()
    },reset,pan,zoom,
    capture(result,width=2000,height=1200,current=true,dimensions=true){
      const cache=previews.get(result.mode),reusable=cache?.key===meshKey(result)
      const m=reusable?cache.model:geometry(result,reflections),c=canvas(width,height)
      const s=(current&&modeStates[result.mode])||initial(m)
      try{
        render(c.getContext('2d',{alpha:false}),m,s,dimensions,Math.min(width/565,height/339))
        return c
      }finally{
        if(!reusable){m.dispose();lastShadow=null}
      }
    },
    dispose(){
      disposed=true;cancelAnimationFrame(pending);observer.disconnect()
      retired?.dispose()
      previews.forEach(entry=>entry.model.dispose());previews.clear()
      reflectionMap?.dispose()
      renderer?.dispose();view.remove()
    }
  }
}

// Depth-buffered triangle renderer for browsers where WebGL2 is disabled.
// It consumes exactly the same geometry and camera, including motorised gates,
// supports, roof slopes, cuts, furniture and annotations as the GPU path.
const textureSamples=new WeakMap()
function software(ctx,model,cam){
  const w=ctx.canvas.width,h=ctx.canvas.height,count=w*h
  const pixels=ctx.createImageData(w,h),rgba=pixels.data
  const depth=new Float32Array(count).fill(Infinity)
  const shadow=new Uint8Array(count),sun=vec(-.65,1.97,.36).normalize()
  const vp=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  const viewDir=cam.getWorldDirection(vec()).negate()
  const project=p=>{
    const v=p.clone().applyMatrix4(vp)
    return [(v.x+1)*w*.5,(1-v.y)*h*.5,v.z]
  }
  for(let k=0;k<4*count;k+=4){rgba[k]=244;rgba[k+1]=246;rgba[k+2]=248;rgba[k+3]=255}
  // Floor, opaque surfaces, then translucent sheets.
  const sorted=[...model.groups.values()].sort((a,b)=>a.cast-b.cast||a.mat.transparent-b.mat.transparent)
  for(const {geom,mat,list,cast} of sorted){
    if(geom.type==='PlaneGeometry'&&!cast&&!mat.map)continue
    const pos=geom.attributes.position,uv=geom.attributes.uv,idx=geom.index.array
    const col=mat.color.clone().convertLinearToSRGB()
    const base=[255*col.r,255*col.g,255*col.b],alpha=mat.opacity
    const map=mat.map
    let tex=null
    if(map){
      if(!textureSamples.has(map.image))textureSamples.set(map.image,map.image.getContext('2d').getImageData(0,0,256,256).data)
      tex=textureSamples.get(map.image)
    }
    const u=[],v=[]
    if(map&&uv)for(let k=0;k<pos.count;k++){
      u.push(uv.getX(k)*map.repeat.x*256);v.push(-uv.getY(k)*map.repeat.y*256)
    }
    for(const matrix of list){
      const world=[],pts=[],shade=[]
      for(let k=0;k<pos.count;k++){
        const point=vec().fromBufferAttribute(pos,k).applyMatrix4(matrix)
        world.push(point);pts.push(project(point))
        if(cast)shade.push(project(vec(point.x-point.y*sun.x/sun.y,0,point.z-point.y*sun.z/sun.y)))
      }
      for(let i=0;i<idx.length;i+=3){
        const A=idx[i],B=idx[i+1],C=idx[i+2]
        const normal=vec().subVectors(world[B],world[A]).cross(vec().subVectors(world[C],world[A])).normalize()
        if(normal.dot(viewDir)<0){
          if(geom.type==='BoxGeometry'||geom.type==='CylinderGeometry')continue
          normal.negate()
        }
        const light=.67+.35*Math.max(0,normal.dot(sun))+.075*normal.y
        for(let pass=0;pass<=(cast?1:0);pass++){
          const vertices=pass?shade:pts
          const [x0,y0,z0]=vertices[A],[x1,y1,z1]=vertices[B],[x2,y2,z2]=vertices[C]
          const X1=x1-x0,Y1=y1-y0,X2=x2-x0,Y2=y2-y0,D=X1*Y2-X2*Y1
          if(Math.abs(D)<.001)continue
          const xl=Math.max(0,Math.floor(Math.min(x0,x1,x2))),xr=Math.min(w-1,Math.ceil(Math.max(x0,x1,x2)))
          const yt=Math.max(0,Math.floor(Math.min(y0,y1,y2))),yb=Math.min(h-1,Math.ceil(Math.max(y0,y1,y2)))
          for(let y=yt;y<=yb;y++)for(let x=xl;x<=xr;x++){
            const l=((x+.5-x0)*Y2-(y+.5-y0)*X2)/D
            if(l<-.00001||l>1.00001)continue
            const m=((y+.5-y0)*X1-(x+.5-x0)*Y1)/D,n=1-l-m
            if(m<-.00001||n<-.00001)continue
            const j=y*w+x,z=n*z0+l*z1+m*z2
            if(pass){if(z<depth[j]+.0001)shadow[j]=1;continue}
            if(z>=depth[j])continue
            let k
            if(tex){
              k=((Math.floor(n*u[A]+l*u[B]+m*u[C])&255)+(Math.floor(n*v[A]+l*v[B]+m*v[C])&255)*256)*4
              if(tex[k+3]<12)continue
            }
            depth[j]=z;shadow[j]=0
            for(let c=0;c<3;c++){
              const id=j*4+c
              const amount=tex?alpha*tex[k+3]/255:alpha
              rgba[id]=rgba[id]*(1-amount)+base[c]*light*amount*(tex?tex[k+c]/255:1)
            }
          }
        }
      }
    }
  }
  for(let j=0;j<count;j++)if(shadow[j]){
    rgba[j*4]*=.75;rgba[j*4+1]*=.77;rgba[j*4+2]*=.79
  }
  ctx.putImageData(pixels,0,0)
}
