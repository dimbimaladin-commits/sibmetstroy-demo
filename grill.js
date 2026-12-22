import {icon} from './icons.js'
import {grillBox} from './cabins.js'
import {fmt} from './domain.js'

// Габариты концепта в метрах. Створки открываются наружу от передних стоек.
const leftDoor=1.05,rightDoor=.80,hinge=.93,angle=139*Math.PI/180
const directions={left:-1,right:1}

function plan(open){
  const leaf=(len,side)=>{
    const a=open?angle:0
    const endX=-len*Math.cos(a),endY=len*Math.sin(a)
    return `<g transform="translate(${side*hinge} 1) scale(${side} 1)">
      ${open?`<path d="M${-len} 0 A${len} ${len} 0 0 0 ${endX} ${endY}" stroke="#8895a4" stroke-dasharray=".05 .04" fill="none" stroke-width=".012"/>`:''}
      <rect x="${-len}" y="-.023" width="${len}" height=".046" fill="#ae7044" stroke="#1f2c36" stroke-width=".014" transform="rotate(${-a*180/Math.PI})"/>
      <circle r=".034" fill="#1d232b"/></g>`
  }
  return `<svg viewBox="${open?'-2 -1.55 4 3.68':'-1.6 -1.55 2.95 2.85'}" role="img" aria-label="План гриль-бокса 2 на 2 метра. Вдоль задней стенки слева направо расположены тумба, жаровня и печь под казан." text-anchor="middle" fill="#26313d">
    <g fill="none" stroke="#647181" stroke-width=".011">
      <path d="M-1 -1.08v-.32M1 -1.08v-.32M-1 -1.26H1M-1.046 -1.214l.092 -.092M.954 -1.214l.092 -.092M-1.06 -1h-.34M-1.06 1h-.34M-1.26 -1V1M-1.306 -.954l.092 -.092M-1.306 1.046l.092 -.092"/>
    </g>
    <g font-size=".15" font-weight="570"><text x="0" y="-1.345">2 000 мм</text><text x="0" y="-1.345" transform="rotate(-90)">2 000 мм</text></g>
    <rect x="-1" y="-1" width="2" height="2" fill="#e1dfdb"/>
    <path d="M-.46 -.9V.98M0 -.9V.98M.46 -.9V.98M-.98 0H.98M-.98 .46H.98" fill="none" stroke="#fff" stroke-width=".012"/>
    <path d="M-.96 1V-.96H.96V1" fill="none" stroke="#24303a" stroke-width=".08"/>
    <path d="M-.96 -.17V.71" stroke="#a9c7d7" stroke-width=".046"/>
    <rect x="-.91" y="-.91" width=".57" height=".59" fill="#c69a73"/>
    <rect x="-.33" y="-.91" width=".67" height=".59" fill="#44494e"/>
    <rect x=".35" y="-.91" width=".55" height=".59" fill="#697076"/>
    <circle cx=".625" cy="-.615" r=".244" fill="#242c33"/>
    ${Array.from({length:10},(_,i)=>`<path d="M${-.27+i*.061} -.86v.49" stroke="#abb3ba" stroke-width=".015"/>`).join('')}
    ${[-.625,0,.625].map((x,i)=>`<circle cx="${x}" cy="-.615" r=".161" fill="#fff"/><text x="${x}" y="-.555" font-size=".176" font-weight="660">${i+1}</text>`).join('')}
    <text x="0" y=".34" font-size=".18" font-weight="610">4 м²</text>
    ${leaf(leftDoor,-1)}${leaf(rightDoor,1)}
  </svg>`
}

const button=(id,label,picture)=>`<button class="gb-action" data-gb="${id}" type="button" aria-label="${label}" title="${label}">${icon(picture,19)}</button>`
export function mountGrill(root,{add}){
  root.innerHTML=`
    <div class="gb-intro">
      <span class="gb-kicker">Закрытая мангальная зона</span>
      <h2>Гриль-бокс <span>2 × 2 м</span></h2>
      <p>За двумя створками — рабочая тумба, жаровня и печь под казан. Стол и места для гостей можно разместить перед модулем.</p>
    </div>
    <div class="gb-preview">
      <div class="gb-bar">
        <div class="gb-tabs" role="group" aria-label="Вид гриль-бокса">
          <button type="button" data-gb="model" aria-pressed="true">3D</button>
          <button type="button" data-gb="frame" aria-pressed="false">Каркас</button>
          <button type="button" data-gb="plan" aria-pressed="false">План</button>
        </div>
        ${button('reset','Исходный вид','reset')}
      </div>
      <div class="gb-stage">
        <canvas tabindex="0" aria-label="Гриль-бокс. Для вращения проведите по модели или используйте стрелки клавиатуры." hidden></canvas>
        <div class="gb-plan">${plan(true)}</div>
      </div>
      <div class="gb-tools">
        <button class="gb-action" type="button" data-gb="door">${icon('layers',18)}<span>Закрыть фасад</span></button>
        <div class="gb-turn">
          <small>Потяните для вращения</small>
          ${button('left','Повернуть влево','prev')}${button('right','Повернуть вправо','next')}
        </div>
        <small class="gb-notes" hidden>1. Тумба · 2. Жаровня · 3. Печь</small>
      </div>
    </div>
    <div class="gb-copy">
      <dl class="gb-specs">
        <div><dt>Площадь модуля</dt><dd>4 м²</dd></div>
        <div><dt>Высота без труб</dt><dd>2,3 м</dd></div>
        <div><dt>Фасад</dt><dd>Лиственница и сталь</dd></div>
        <div><dt>Стоимость</dt><dd>${fmt(grillBox.price)} ₽</dd></div>
      </dl>
      <button type="button" class="btn orange" data-gb="add">Добавить на базу ${icon('arrow')}</button>
      <small>Эскиз для согласования. Оборудование, вентиляцию и дымоходы подбирают при проектировании.</small>
    </div>`

  const $=s=>root.querySelector(s)
  const canvas=$('canvas'),floor=$('.gb-plan'),stage=$('.gb-stage')
  const controller=new AbortController(),{signal}=controller
  let view='model',open=true,scene=null,failed=false,observer
  function update(){
    const flat=view==='plan'||!scene
    canvas.hidden=flat
    floor.hidden=!flat
    if(flat)floor.innerHTML=plan(open)
    $('.gb-turn').hidden=flat
    $('.gb-notes').hidden=!flat
    $('[data-gb=door] span').textContent=open?'Закрыть фасад':'Открыть фасад'
    for(const b of root.querySelectorAll('.gb-tabs button')){
      b.setAttribute('aria-pressed',String(b.dataset.gb===view))
      b.disabled=failed&&b.dataset.gb!=='plan'
    }
    if(!flat)scene.show(view==='frame',open)
  }
  function fallback(){
    view='plan'
    failed=true
    scene?.dispose()
    scene=null
    update()
  }
  async function load(){
    observer?.disconnect()
    try{
      const T=await import('./zabory-i-navesy/three.js')
      if(signal.aborted)return
      const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
      if(!context)return fallback()
      scene=makeScene(T,canvas,stage,context,signal)
      canvas.addEventListener('webglcontextlost',fallback,{signal})
      update()
    }catch{fallback()}
  }
  root.addEventListener('click',e=>{
    const command=e.target.closest('button[data-gb]')?.dataset.gb
    if(!command)return
    if(command==='add')return add()
    if(command==='left'||command==='right')return scene?.move(directions[command]*Math.PI/7,0)
    if(command==='reset'){
      open=true
      view=failed?'plan':'model'
      scene?.reset()
    }else if(command==='door')open=!open
    else view=command
    update()
  },{signal})
  if('IntersectionObserver' in window){
    observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))load()},{rootMargin:'350px'})
    observer.observe(root)
  }else load()
  return ()=>{controller.abort();observer?.disconnect();scene?.dispose();root.replaceChildren()}
}

// Рисунок волокон строится локально. Семя фиксировано для повторяемости при вращении.
function timber(T,seed){
  const c=document.createElement('canvas'),ctx=c.getContext('2d')
  c.width=512;c.height=64
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const knot=100+rand()*312,center=rand()*60
  ctx.fillStyle='#ca9361';ctx.fillRect(0,0,c.width,c.height)
  for(let i=0;i<165;i++){
    const y=rand()*74-5,q=rand()*6.28
    ctx.strokeStyle=rand()<.48?'#6c2c0f':'#ffe6b2'
    ctx.lineWidth=.2+rand()*1.7;ctx.globalAlpha=.03+rand()*.16
    ctx.beginPath()
    for(let x=0;x<=512;x+=2){
      const offset=7*Math.exp(-((x-knot)**2/1150+(y-center)**2/95))*Math.sign(y-center)
      ctx.lineTo(x,y+offset+Math.sin(x*.022+q)*2+Math.cos(x*.055+q)*.42+rand()*.7)
    }
    ctx.stroke()
  }
  ctx.globalAlpha=.48;ctx.fillStyle='#70472c'
  ctx.beginPath();ctx.ellipse(knot,center,5,1.8,0,0,Math.PI*2);ctx.fill()
  ctx.globalAlpha=.3;ctx.fillRect(0,0,c.width,4)
  const texture=new T.CanvasTexture(c)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

function makeScene(T,canvas,stage,context,signal){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,24)
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
  }
  const body=group(scene),skin=group(body),kitchen=group(body)
  const frame=group(body),roof=group(skin)
  const steel=(color,shine=28)=>new T.MeshPhongMaterial({color,specular:0x454749,shininess:shine})
  const iron=steel(0x252a30),black=steel(0x14191c,15),silver=steel(0xa7adb1,60),edge=steel(0x495056)
  const clay=steel(0xaea9a2,7),floor=steel(0x8c8a83,12),granite=steel(0x686966,22)
  const light=new T.MeshBasicMaterial({color:0xffe6bd})
  const glass=new T.MeshPhongMaterial({color:0x6a949f,opacity:.43,transparent:true,shininess:70,depthWrite:false})
  const wood=[0xfff9f1,0xf2eee6,0xffe4c9,0xeedcd2,0xf9f3dd].map((color,i)=>new T.MeshPhongMaterial({
    color,map:timber(T,25+i*137),shininess:6,specular:0x181818
  }))
  const plank=i=>wood[(i*3+Math.floor(i/4))%wood.length]
  const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,32)
  const batches=new Map(),tmp=new T.Object3D()
  function part(parent,material,geometry,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    tmp.scale.set(w,h,d);tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix()
    const key=[parent.id,material.id,geometry.id].join('/')
    if(!batches.has(key))batches.set(key,{parent,material,geometry,matrices:[]})
    batches.get(key).matrices.push(tmp.matrix.clone())
  }
  const box=(parent,material,...p)=>part(parent,material,cube,...p)
  const cyl=(parent,material,x,y,z,r,h,rx=0,rz=0)=>part(parent,material,tube,x,y,z,r,h,r,rx,0,rz)
  const turned=(parent,material,x,y,z,profile)=>{
    const geom=new T.LatheGeometry(profile.map(([r,a])=>new T.Vector2(r,a)),48)
    part(parent,material,geom,x,y,z,1,1,1)
  }

  // Пол, нижняя обвязка, стойки, оконный проём и плоская кровля.
  for(const s of [-1,1]){
    for(const z of [-1,1]){
      box(frame,iron,s*.966,1.15,z*.966,.068,2.3,.068)
      box(frame,black,s*.912,.016,z*.912,.156,.032,.156)
    }
    for(const y of [.05,2.25]){
      box(frame,iron,0,y,s*.967,1.87,.1,.066)
      box(frame,iron,s*.967,y,0,.066,.1,1.87)
    }
    box(frame,iron,s*.967,1.15,-.32,.05,2.16,.045)
    box(frame,iron,s*.32,1.15,-.967,.045,2.16,.05)
    box(frame,iron,0,1.15+s*.68,-.967,1.87,.042,.05)
    box(frame,iron,.967,1.15+s*.68,0,.05,.042,1.87)
    box(frame,iron,-.967,1.39+s*.315,.05,.05,.044,1.86)
  }
  for(const z of [-.65,-.325,0,.325,.65])box(frame,iron,0,.056,z,1.87,.07,.045)
  for(const x of [-.58,0,.58])box(frame,iron,x,2.246,0,.05,.062,1.88)
  box(skin,edge,0,.095,0,1.89,.025,1.89)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)
    box(skin,(i+j)%3===0?floor:clay,(i-1.5)*.467,.117,(j-1.5)*.467,.464,.019,.464)
  box(roof,black,0,2.244,0,2,.084,2)
  for(let i=0;i<10;i++)box(roof,edge,i*.19-.855,2.292,0,.018,.016,1.96)
  box(roof,light,0,2.197,.84,1.76,.01,.017)
  for(let i=0;i<20;i++){
    const y=.153+i*.105
    box(skin,plank(i),0,y,-.974,1.862,.101,.038)
    box(skin,plank(i+3),.973,y,0,1.863,.101,.04,0,Math.PI/2)
    if(i<9||i>=15)box(skin,plank(i+2),-.973,y,0,1.863,.101,.04,0,Math.PI/2)
    else{
      box(skin,plank(i),-.973,y,-.627,.606,.101,.04,0,Math.PI/2)
      box(skin,plank(i+1),-.973,y,.827,.206,.101,.04,0,Math.PI/2)
    }
  }
  box(skin,glass,-.97,1.36,.2,.014,.644,1.05)
  for(const s of [-1,1]){
    box(frame,black,-.97,1.36,.2+s*.505,.06,.65,.043)
    box(frame,black,-.97,1.36+s*.302,.2,.06,.046,1.05)
  }
  // Негорючая облицовка и фартук вдоль рабочей линии.
  box(skin,granite,0,1.157,-.919,1.87,2.09,.027)
  for(let i=0;i<5;i++)for(let j=0;j<6;j++)
    box(skin,clay,(i-2)*.372,.292+j*.346,-.899,.369,.343,.017)
  for(const s of [-1,1]){
    box(skin,granite,s*.923,1.157,-.61,.024,2.09,.59)
    for(let i=0;i<6;i++)box(skin,floor,s*.905,.292+i*.346,-.61,.025,.343,.585)
  }

  // Каждая створка крутится вокруг своей вертикальной оси вместе с фурнитурой.
  function door(s,len){
    const mount=group(body,s*hinge,0,1)
    const panel=group(mount)
    const x=-s*len/2
    for(const at of [.02,len-.02])box(mount,iron,-s*at,1.15,-.018,.04,2.08,.04)
    for(const y of [.13,2.17,1.306,1.617])box(mount,iron,x,y,-.018,len-.066,.04,.04)
    for(const y of [.29,1.15,2.01]){
      cyl(mount,black,0,y,.008,.021,.134)
      cyl(mount,edge,0,y,.008,.023,.02)
    }
    const w=len-.084
    for(let i=0;i<19;i++){
      const y=.204+i*.105
      if(s===-1&&i>=11&&i<=13)continue
      box(panel,plank(s===-1?i:i+5),x,y,-.018,w,.101,.026)
    }
    if(s===-1){
      box(panel,glass,x,1.462,-.017,w,.316,.01)
      for(const sign of [-1,1])box(mount,black,x+sign*(w/2-.009),1.462,-.018,.023,.34,.044)
    }
    if(s===1){
      for(const sign of [-1,1]){
        const hx=-len+.103,hz=-.018+sign*.086
        cyl(panel,black,hx,1.12,hz,.014,.43)
        for(const y of [.945,1.295])cyl(panel,iron,hx,y,-.018+sign*.046,.016,.083,Math.PI/2)
      }
      cyl(panel,silver,-len+.104,.884,-.019,.02,.056,Math.PI/2)
    }
    return {mount,panel}
  }
  const left=door(-1,leftDoor),right=door(1,rightDoor)

  // Столешница, тумба, полки и утварь.
  box(kitchen,black,-.617,.502,-.595,.54,.717,.552)
  box(kitchen,granite,-.617,.89,-.58,.565,.06,.612)
  for(let i=0;i<6;i++)box(kitchen,plank(i+3),-.617,.225+i*.114,-.303,.5,.106,.022)
  for(let i=0;i<3;i++)box(kitchen,black,-.617,.364+i*.228,-.283,.21,.019,.032)
  for(const y of [1.32,1.67]){
    box(kitchen,wood[3],-.62,y,-.797,.526,.035,.18)
    for(const x of [-.815,-.424])box(kitchen,iron,x,y-.044,-.807,.021,.063,.17)
    for(let i=0;i<3;i++){
      const x=-.765+i*.138,h=.142+i*.021
      cyl(kitchen,i===1?silver:iron,x,y+.02+h/2,-.8,.046,h)
      cyl(kitchen,wood[0],x,y+.024+h,-.8,.048,.02)
    }
  }
  box(kitchen,wood[2],-.655,.937,-.519,.33,.033,.25)
  box(kitchen,wood[3],-.436,.937,-.519,.155,.032,.049)
  // Центральная жаровня с колосником и нишей для дров.
  for(const y of [.178,.75])box(kitchen,iron,.006,y,-.587,.65,.054,.559)
  for(const x of [-.296,.306])for(const z of [-.838,-.34])
    box(kitchen,iron,x,.465,z,.046,.642,.046)
  for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
    const x=(i-1.5+j*.5)*.131,y=.271+j*.11,z=-.547+Math.cos(i+j*4)*.03
    cyl(kitchen,wood[(j+i)%wood.length],x,y,z,.061,.434,Math.PI/2)
    cyl(kitchen,wood[1],x,y,z+.218,.052,.006,Math.PI/2)
  }
  box(kitchen,black,0,.846,-.565,.647,.18,.54)
  for(let i=0;i<14;i++){
    box(kitchen,edge,-.292+i*.045,.94,-.568,.01,.012,.51)
    cyl(kitchen,silver,-.287+i*.044,.813,-.292,.009,.012,Math.PI/2)
  }
  for(const x of [-.316,.316])box(kitchen,edge,x,.955,-.568,.015,.075,.537)
  box(kitchen,iron,0,.977,-.815,.638,.105,.038)
  box(kitchen,edge,0,.932,-.291,.651,.014,.025)
  const hood=new T.CylinderGeometry(.13,.5,1,4,1,false,Math.PI/4)
  part(kitchen,iron,hood,0,1.879,-.559,.984,.455,.935)
  box(kitchen,black,0,1.628,-.559,.71,.086,.678)
  box(kitchen,light,0,1.583,-.246,.58,.006,.014)
  cyl(kitchen,black,0,2.139,-.559,.099,.156)

  // Печь с круглой плитой и казаном.
  box(kitchen,iron,.617,.525,-.606,.516,.716,.53)
  for(const y of [.346,.646]){
    box(kitchen,edge,.617,y,-.329,.44,.207,.04)
    box(kitchen,black,.617,y,-.301,.383,.169,.028)
    box(kitchen,silver,.757,y,-.271,.088,.015,.037)
    for(const x of [.43,.802])box(kitchen,iron,x,y,-.281,.019,.072,.024)
  }
  for(let i=0;i<7;i++)box(kitchen,granite,.492+i*.029,.345,-.285,.009,.084,.013)
  box(kitchen,black,.617,.877,-.598,.545,.054,.585)
  cyl(kitchen,edge,.617,.912,-.515,.218,.019)
  turned(kitchen,black,.617,.916,-.515,[[.085,0],[.146,.035],[.177,.095],[.182,.16],[0,.16]])
  turned(kitchen,edge,.617,1.076,-.515,[[.19,0],[.19,.01],[.148,.036],[.075,.061],[0,.067]])
  cyl(kitchen,black,.617,1.16,-.515,.029,.037)
  for(const s of [-1,1])box(kitchen,iron,.617+s*.186,1.063,-.515,.097,.022,.053)
  cyl(kitchen,iron,.617,1.553,-.778,.073,1.3)
  for(const [x,z,r,h] of [[0,-.559,.098,.52],[.617,-.778,.073,.416]]){
    cyl(roof,black,x,2.3+h/2,z,r,h)
    cyl(roof,edge,x,2.309,z,r+.046,.042)
    for(const y of [2.4,2.3+h-.025])cyl(roof,edge,x,y,z,r+.009,.024)
    for(const sign of [-1,1])box(roof,black,x+sign*r,2.33+h,z,.012,.073,.023)
    turned(roof,iron,x,2.36+h,z,[[r+.051,0],[r+.051,.014],[0,.08]])
  }

  for(const {parent,material,geometry,matrices} of batches.values()){
    const mesh=new T.InstancedMesh(geometry,material,matrices.length)
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m))
    mesh.castShadow=mesh.receiveShadow=material!==glass
    parent.add(mesh)
  }
  batches.clear()

  // Мягкая тень контакта с основанием поверх прозрачной сцены.
  const pad=document.createElement('canvas')
  pad.width=pad.height=256
  const p=pad.getContext('2d')
  p.shadowColor='#182330';p.shadowBlur=22;p.shadowOffsetY=260
  p.fillRect(38,38-260,180,180)
  const ao=new T.Mesh(new T.PlaneGeometry(2.84,2.84),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(pad),opacity:.37,transparent:true,depthWrite:false
  }))
  ao.rotation.x=-Math.PI/2;ao.position.y=-.002;scene.add(ao)
  const ground=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShadowMaterial({opacity:.16}))
  ground.rotation.x=-Math.PI/2;ground.position.y=-.005;ground.receiveShadow=true;scene.add(ground)

  scene.add(new T.HemisphereLight(0xfffaf4,0xe3e9ee,1.52))
  const sun=new T.DirectionalLight(0xffedd6,1.9)
  sun.position.set(-2.2,5.3,4.4);sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-3,right:3,bottom:-3,top:4,near:.1,far:16})
  sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.007;sun.shadow.bias=-.00015
  const rim=new T.DirectionalLight(0xdce9ff,1.18)
  rim.position.set(1,3,-4)
  const spot=new T.PointLight(0xffdfa8,3.8,2.8,1.85)
  spot.position.set(-.31,1.8,.24)
  scene.add(sun,rim,spot)

  const homeYaw=-.112,homePitch=.174
  let yaw=homeYaw,pitch=homePitch,amount=1,target=1,start=1,since=0,raf=0,drag=null,retired=false
  let lastWidth=0,lastHeight=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const queue=()=>{if(!raf&&!retired)raf=requestAnimationFrame(draw)}
  function reset(){
    yaw=homeYaw;pitch=homePitch
    queue()
  }
  function move(dx,dy){
    yaw+=dx
    pitch=Math.max(.035,Math.min(1.43,pitch+dy))
    queue()
  }
  function show(frameOnly,open){
    skin.visible=kitchen.visible=left.panel.visible=right.panel.visible=!frameOnly
    spot.visible=!frameOnly
    renderer.shadowMap.needsUpdate=true
    if(target!==Number(open)){
      target=Number(open);start=amount;since=performance.now()
    }
    queue()
  }
  function draw(now){
    raf=0
    const width=stage.clientWidth,height=stage.clientHeight
    if(!width||!height||canvas.hidden)return
    if(amount!==target){
      const t=reduced.matches?1:Math.max(0,Math.min(1,(now-since)/470))
      amount=t===1?target:start+(target-start)*t*t*(3-2*t)
      renderer.shadowMap.needsUpdate=true
      if(t<1)queue()
    }
    left.mount.rotation.y=-amount*angle;right.mount.rotation.y=amount*angle
    if(width!==lastWidth||height!==lastHeight){
      renderer.setSize(width,height,false)
      lastWidth=width;lastHeight=height
    }
    const radius=7.1,aspect=width/height
    const azimuth=yaw-(1-amount)*.34
    camera.position.set(radius*Math.sin(azimuth)*Math.cos(pitch),radius*Math.sin(pitch),radius*Math.cos(azimuth)*Math.cos(pitch))
    camera.lookAt(0,0,0);camera.updateMatrixWorld()
    // Габарит составлен по контуру корпуса, дымоходам и фактическому положению дверей.
    const bounds=new T.Box3()
    const point=(x,y,z)=>bounds.expandByPoint(new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse))
    for(const s of [-1,1]){
      for(const z of [-1,1])for(const y of [0,2.3])point(s,y,z)
      const length=s<0?leftDoor:rightDoor
      for(const y of [.1,2.2])point(s*(hinge-length*Math.cos(angle*amount)),y,1+length*Math.sin(angle*amount))
      if(skin.visible){
        point(s*.16,2.96,-.56)
        point(.617+s*.124,2.86,-.78)
      }
    }
    const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
    const half=Math.max(size.y,size.x/aspect)*.553
    camera.left=center.x-half*aspect;camera.right=center.x+half*aspect
    camera.top=center.y+half;camera.bottom=center.y-half
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  const resize=new ResizeObserver(queue);resize.observe(stage)
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag)return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  },{signal})
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return
    move((drag.x-e.clientX)*.009,(e.clientY-drag.y)*.007)
    drag.x=e.clientX;drag.y=e.clientY
  },{signal})
  canvas.addEventListener('lostpointercapture',()=>{drag=null},{signal})
  canvas.addEventListener('keydown',e=>{
    const d={ArrowLeft:[-.19,0],ArrowRight:[.19,0],ArrowUp:[0,.11],ArrowDown:[0,-.11]}[e.key]
    if(d){e.preventDefault();move(...d)}
  },{signal})
  return {show,reset,move,dispose(){
    retired=true
    resize.disconnect()
    cancelAnimationFrame(raf)
    const resources=new Set()
    scene.traverse(m=>{
      if(!m.isMesh)return
      if(m.isInstancedMesh)m.dispose()
      resources.add(m.geometry)
      resources.add(m.material)
      if(m.material.map)resources.add(m.material.map)
    })
    for(const resource of resources)resource.dispose()
    sun.shadow.dispose()
    renderer.dispose()
  }}
}
