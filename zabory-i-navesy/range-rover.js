import * as T from './three.js'
import {parkingCar as size} from './parking.js'

// A local scale model based on the standard-wheelbase Range Rover. Metres,
// Y up, front towards +Z. One set of indexed meshes is shared by both bays.
const {sin,cos,PI:pi,abs,max,min,sqrt}=Math
const mix=(a,b,t)=>a+(b-a)*t
const unit=t=>min(1,max(0,t))
const range=(n,a=0,b=1)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n))
const sides=[-1,1]
const frontAxle=1.56, rearAxle=frontAxle-size.wheelbase
const wheelY=.409, arch=.457, half=size.length/2

// The studio strip lights and walls reflect at different depths. Work in
// vehicle space so specular lines move over the curved panels as it rotates.
function studioClearcoat(material,strength){
  material.onBeforeCompile=shader=>{
    shader.uniforms.coatStrength={value:strength}
    shader.vertexShader='varying vec3 carPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\ncarPoint=position;')
    shader.fragmentShader=`
      varying vec3 carPoint;
      uniform float coatStrength;
      float rectangleLight(vec2 p,vec2 size,float blur){
        vec2 d=abs(p)-size;
        return 1.0-smoothstep(-blur,blur,max(d.x,d.y));
      }
      vec3 reflectionsAt(vec3 p,vec3 r){
        // Horizontal softboxes and the dark rafters between them.
        vec3 light=vec3(0.0);
        if(r.y>.10){
          vec2 top=p.xz+(4.1-p.y)*r.xz/r.y;
          float y=abs(top.y+.5);
          float x=abs(top.x+.25);
          float a=rectangleLight(vec2(x-3.85,y),vec2(.195,4.95),.11);
          float b=rectangleLight(vec2(x-4.45,y),vec2(.08,4.9),.088);
          float c=rectangleLight(vec2(x,y-5.8),vec2(4.5,.36),.16);
          float dividers=1.0-.82*smoothstep(.94,1.0,cos(top.y*2.35));
          light+=vec3(.99,.97,.94)*((a+.5*b)*dividers+.82*c);
        }
        // Open sides of the bay and a broad, softly lit horizon.
        vec3 hit=(6.8-sign(r)*p)/max(abs(r),vec3(.001));
        vec3 wall=p+r*min(hit.x,hit.z);
        float s=hit.x<hit.z?wall.z:wall.x;
        float horizon=exp(-pow(abs((wall.y-1.6)*.52),2.0));
        float window=rectangleLight(vec2(s+1.8,wall.y-2.97),vec2(4.3,.46),.29);
        float posts=smoothstep(.04,.16,abs(sin((s+.4)*1.3)));
        light+=vec3(.83,.9,1.)*(.034*horizon+window*(.095+.22*posts));
        float tall=rectangleLight(vec2(abs(s-1.25)-3.36,wall.y-2.5),vec2(.19,2.1),.115);
        light+=vec3(1.,.96,.89)*tall*.42;
        return light;
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
      float fresnel=pow(1.0-saturate(dot(normal,geometryViewDir)),3.0);
      vec3 glint=reflectionsAt(carPoint,ray);
      outgoingLight+=glint*coatStrength*(.35+.64*fresnel);
      #include <opaque_fragment>
    `)
  }
}

export function buildRangeRover({part,shade,reflections,maps,mats,contact}){
  const batches=new Map()
  function finish(name,color,roughness,metalness,shine=0){
    const material=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,
      envMap:shine?reflections():null,envMapIntensity:shine})
    mats.set('suv-'+name,material)
    return material
  }
  const paint=finish('paint','#08090c',.205,.61,.41)
  const satin=finish('satin','#d8d1c5',.29,.49,1.17)
  const glass=finish('glass','#111e21',.29,.65,.42)
  const tint=finish('tint','#080e13',.27,.69,.36)
  const pillars=finish('pillars','#070a0e',.38,.49,.33)
  const windshield=finish('windscreen','#111f2a',.315,.94,.77)
  studioClearcoat(paint,.72)
  studioClearcoat(tint,.44)
  studioClearcoat(glass,.5)
  studioClearcoat(pillars,.42)
  studioClearcoat(windshield,.47)
  windshield.transparent=true
  windshield.opacity=.79
  windshield.depthWrite=false
  windshield.emissive.set('#0b1821')
  const trim=finish('trim','#171c22',.29,.35,.42)
  const alloy=finish('metal','#d6d9db',.25,.65,1.37)
  const darkMetal=finish('graphite','#51565b',.26,.56,1.2)
  const black=shade('#080a0c'),rubber=shade('#17191c')
  const red=shade('#af0b14'),white=shade('#e8f7ff')
  white.emissive.set('#bfdfff');red.emissive.set('#a6130d')

  // All texture maps are created locally. The software renderer also reads
  // these 256 px canvas maps on machines without WebGL.
  function texture(name,draw,roughness=.43){
    const c=document.createElement('canvas')
    c.width=c.height=256
    draw(c.getContext('2d'))
    const map=new T.CanvasTexture(c)
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4
    maps.set('suv-'+name,map)
    const mat=finish(name,'#ffffff',roughness,.15)
    mat.map=map;mat.alphaTest=.35
    return mat
  }

  // Batch by finish rather than issuing a draw call for every trim detail.
  function grid(mat,us,vs,point,textureUV){
    if(!batches.has(mat))batches.set(mat,{positions:[],indices:[],uv:[]})
    const {positions,indices,uv}=batches.get(mat),stride=us.length
    for(let j=0;j<vs.length;j++)for(let i=0;i<stride;i++){
      const index=positions.length/3
      positions.push(...point(us[i],vs[j]))
      if(mat.map)uv.push(...textureUV(us[i],vs[j]))
      if(i&&j)indices.push(index-stride-1,index-stride,index,index-stride-1,index,index-1)
    }
  }
  // Rounded panels conform to the surface underneath, including at the
  // corners where the headlights wrap around the wings.
  function panel(mat,surface,x0,x1,y0,y1,depth=0,radius=0,steps=6,uv){
    const r=min(radius,(y1-y0)/2,abs(x1-x0)/2)
    const dy=y1-y0
    const v=r?[0,.2*r/dy,.55*r/dy,...range(dy>.3?8:dy>.125?4:1,r/dy,1-r/dy),1-.55*r/dy,1-.2*r/dy,1]:[0,.5,1]
    grid(mat,range(steps),[...new Set(v)],(u,t)=>{
      const h=max(0,r-min(t,1-t)*dy),d=r-sqrt(max(0,r*r-h*h))
      return surface(mix(x0+d,x1-d,u),mix(y0,y1,t),depth)
    },uv)
  }
  const orb=new T.SphereGeometry(.5,20,12)
  const oval=(x,y,z,w,h,d,m)=>part(orb,x,y,z,w,h,d,m)

  // Clamshell bonnet, tall shoulders and round front and rear corners.
  const belt=z=>1.214-.013*z-.048*unit((z-1.08)/1.4)**2
  const fw=.99,frontEdge=half-.021,rearEdge=-half+.0042
  const nose=x=>frontEdge-.082*(x/fw)**2-.22*(x/fw)**8
  const stern=x=>rearEdge+.044*(x/fw)**2+.176*(x/fw)**8
  const bell=(x,w)=>Math.exp(-((x/w)**2))
  const taper=y=>.039*(1-unit((y-.28)/.31))**2+.047*unit((y-.87)/.39)**2
  const front=(x,y,d=0)=>{
    const rim=.019*bell(y-.65,.078)-.01*bell(y-.787,.058)
    const inset=.133*(1-unit((y-.22)/.258))**2+.042*unit((y-.91)/.25)**2
    return [x*(1-taper(y)),y,min(half,nose(x)+d+(rim-inset)*(1-(x/fw)**6))]
  }
  const rear=(x,y,d=0)=>{
    const recess=.046*bell(y-.917,.148)*unit((.76-abs(x))/.1)
    const split=.017*bell(y-.54,.045)+.025*unit((y-1.109)/.147)**2
    return [x*(1-taper(y)),y,max(-half,stern(x)-d+(recess+split+.115*(1-unit((y-.275)/.151))**2)*(1-(x/fw)**6))]
  }
  const from=stern(fw),to=nose(fw)
  const stations=[from,-2.247,-2.19,-2.11,-2.04,-1.98]
  for(const z of [rearAxle,frontAxle]){
    stations.push(z-arch-.022,...range(22,0,pi).map(a=>z-arch*cos(a)),z+arch+.022)
    if(z===rearAxle)stations.push(...range(20,-.94,1.04))
  }
  stations.push(2.071,2.117,2.16,to)
  const rimHeight=z=>{
    const distance=min(abs(z-frontAxle),abs(z-rearAxle))
    if(distance<arch+1e-6)return wheelY+sqrt(max(0,arch*arch-distance*distance))
    return .265+.102*unit((-z-1.935)/.35)+.049*unit((z-2.02)/.18)
  }
  const breadth=(z,y)=>{
    const f=unit((z-from)/.28)*unit((to-z)/.2)
    const flare=bell(min(abs(z-rearAxle),abs(z-frontAxle)),.545)
    const hips=.017*bell(y-.968,.236)+.006*bell(y-1.134,.08)
    const door=.02*bell(y-.843,.32)*bell(z,.816)
    return fw*(1-taper(y))+f*(.025*flare+hips-.009-door-.021*bell(y-.423,.123))
  }
  for(const q of sides){
    const side=(z,y,d=0)=>[q*(breadth(z,y)+d),y,z]
    grid(paint,stations,range(25),(z,t)=>
      side(z,mix(rimHeight(z),belt(z),t)))
    grid(trim,stations,[0,1],(z,t)=>side(z,rimHeight(z),-t*.17))
    for(const hub of [rearAxle,frontAxle]){
      grid(black,range(22,0,pi),[0,1],(a,v)=>
        [q*.67,mix(.278,wheelY+(arch+.03)*sin(a),v),hub+(arch+.03)*cos(a)])
      grid(paint,range(24,0,pi),[0,.3,1],(a,v)=>{
        const r=arch+.029*v
        return side(hub+r*cos(a),wheelY+r*sin(a),.002+.009*(1-v))
      })
    }
    const lowerSill=(z,y,d)=>side(z,y+.011*(1-z),d)
    panel(trim,lowerSill,rearAxle+arch,frontAxle-arch,.264,.344,.005,.012,28)
    panel(darkMetal,lowerSill,rearAxle+arch,frontAxle-arch,.343,.35,.006,0,28)
    // The aft door follows the wheel arch at the bottom.
    for(const z of [-1.12,-.043,1.069]){
      const path=(u,v)=>side(z+u+(z<-.5?.182*(1-unit((v-.15)/.41)):0),mix(.38,belt(z)-.019,v),.006)
      grid(black,[-.004,.004],range(18),path)
      grid(trim,[.004,.006],range(18),path)
    }
    for(const z of [-.935,.134]){
      panel(black,side,z-.092,z+.092,1.077,1.112,.007,.015)
      panel(paint,side,z-.087,z+.087,1.08,1.107,.011,.012)
      panel(darkMetal,side,z-.061,z+.065,1.102,1.106,.013)
    }
    // A wide, U-shaped brushed metal finisher follows the front door.
    const insert=(z,y,d)=>side(z-.046*(y-.574),y,d)
    panel(black,insert,.819,1.044,.57,1.187,.007,.013)
    panel(satin,insert,.83,1.036,.582,1.183,.013,.012)
    panel(paint,insert,.889,.986,.683,1.191,.019,.018)
    panel(trim,insert,.846,1.008,.61,.621,.018,.004)
    grid(black,stations,[0,1],(z,t)=>side(z,belt(z)-.015+.009*t,.002))
    if(q===1){
      panel(black,side,-1.848,-1.58,.963,1.139,.004,.046)
      panel(paint,side,-1.844,-1.584,.967,1.135,.006,.043)
    }
    panel(alloy,side,-2.231,-1.994,1.162,1.185,.009,.009)
  }
  // Wrap the body behind the wheel arches and lift the rear bumper.
  const xs=range(64,-fw,fw)
  for(const [surface,end,z] of [[front,nose,to],[rear,stern,from]]){
    grid(paint,xs,range(34),(x,t)=>surface(x,mix(rimHeight(z),belt(end(x)),t)))
  }
  const hullZ=(x,t)=>mix(stern(x),nose(x),t)
  const deck=(x,z)=>{
    const k=unit(min(z-stern(x),nose(x)-z)/.155)
    return belt(z)+sqrt(k*(2-k))*(.05*sqrt(max(0,1-(x/fw)**8))+.026*(1-(x/fw)**2))
  }
  grid(paint,xs,[0,.001,.004,.01,.017,...range(18,.024,.976),.983,.99,.996,.999,1],(x,t)=>{
    const z=hullZ(x,t),f=unit((1-abs(x/fw))*9)
    const y=belt(z)
    const start=front(x,y)[2],back=rear(x,y)[2]
    const adjustedZ=mix(back,start,t)
    return [mix(Math.sign(x)*breadth(z,y),x*(1-taper(y)),f),deck(x,z),adjustedZ]
  })
  grid(black,[-.727,.727],[0,1],(x,t)=>[x,.285,hullZ(x,t)+.27*(1-2*t)])
  for(const q of sides){
    grid(paint,range(15,1.108,2.289),[0,.25,.5,.75,1],(z,t)=>{
      const x=q*(.665-.054*(z-1.16)+t*.092)
      return [x,deck(x,z)+.003+.008*sin(pi*t),z]
    })
  }

  // A continuous band of tinted glass with a separate overhanging roof.
  const rail=z=>1.794+.031*z
  const sill=z=>belt(z)+.051
  const windowRadius=t=>.921-.118*t+.015*sin(t*pi)
  const frontGlass=t=>mix(1.054,.348,t)+.023*sin(pi*t)
  const backGlass=t=>mix(-2.335,-1.993,t)
  const levels=range(16)
  const glassEdge=(z,t,d=0)=>[windowRadius(t)+d,mix(sill(z),rail(z),t),z]
  for(const q of sides){
    const windowSide=(z,t,d=0)=>{
      const [x,y]=glassEdge(z,t,d-.042*unit((-z-1.42)/.92)**2+.004*bell(z,.75))
      return [x*q,y,z]
    }
    const a=frontGlass,c=backGlass
    for(const [z0,z1,mat] of [
      [c,t=>c(t)+.124,pillars],[t=>c(t)+.124,t=>-1.21-.071*t,tint],
      [t=>-1.21-.071*t,t=>-1.115-.071*t,pillars],
      [t=>-1.115-.071*t,t=>-.118-.039*t,tint],
      [t=>-.118-.039*t,t=>.014-.039*t,pillars],
      [t=>.014-.039*t,t=>a(t)-.082,glass],[t=>a(t)-.082,a,pillars]
    ])grid(mat,[0,.5,1],levels,(u,t)=>windowSide(mix(z0(t),z1(t),u),t))
    grid(paint,range(40),[0,1],(u,t)=>{
      const z=mix(c(0),a(0),u)
      return [q*mix(windowSide(z,0)[0]*q,breadth(z,belt(z)),t),sill(z)-.051*t,z]
    })
    for(const [t0,t1,mat] of [[-.006,.008,darkMetal],[.01,.028,black],[.95,1,black]])
      grid(mat,range(16),[t0,t1],(u,t)=>windowSide(mix(c(t),a(t),u),t,.002))
    // Mirror stalk, painted cap, turn signal and recessed mirror.
    const mirror=size.width/2
    oval(q*.92,1.289,.832,.178,.073,.105,trim)
    const cap=(u,v,d=0)=>{
      const round=sqrt(max(0,1-(2*v-1)**4))
      const x=mirror-.115+.115*u*(.63+.37*round)
      const y=1.295+.151*v-.016*u*u
      const radius=.094*sqrt(max(0,(1-u**6)*(1-(2*v-1)**4)))
      return [q*x,y,.818+radius+d]
    }
    const arc=range(16,-pi/2,pi/2).map(sin)
    const heights=range(12,-pi/2,pi/2).map(x=>.5+.5*sin(x))
    grid(paint,arc,heights,cap)
    grid(pillars,arc,heights,(u,v)=>{
      const [x,y,z]=cap(u,v)
      return [x,y,.818-.68*(z-.818)]
    })
    grid(darkMetal,range(12,-.91,.91),[.16,.22,.52,.78,.9],(u,v)=>{
      const [x,y,z]=cap(u,v)
      return [x,y,.811-.68*(z-.818)]
    })
    grid(alloy,range(14,-.65,.979),[.21,.25],(u,v)=>cap(u,v,.003))
  }
  // The headrests and dash stay behind the windscreen as the viewer orbits.
  const leather=shade('#343637')
  grid(black,[-.798,.798],[0,1],(x,t)=>[x,1.25+t*.52,-.55])
  grid(black,[-.854,.854],[0,1],(x,t)=>[x,1.278,mix(-.56,.65,t)])
  grid(black,[-.75,.75],[0,1],(x,t)=>[x,1.74,mix(-.57,.48,t)])
  grid(black,[-.845,.845],[0,1],(x,t)=>[x,1.252+.029*(1-t),mix(.645,1.088,t)])
  for(const q of sides){
    oval(q*.455,1.291,-.078,.541,.492,.244,leather)
    oval(q*.455,1.564,-.087,.316,.231,.184,leather)
    oval(q*.455,1.563,-.019,.289,.188,.079,trim)
  }
  const steering=new T.TorusGeometry(.181,.017,6,36)
  part(steering,.444,1.257,.583,1,1,1,black,-.38)
  oval(.444,1.284,.579,.187,.135,.099,black)
  oval(0,1.674,.497,.279,.079,.053,trim)
  oval(0,1.713,.502,.037,.106,.034,black)
  for(const [end,mat,bulge] of [[frontGlass,windshield,.061],[backGlass,tint,-.098]]){
    const pane=(u,t)=>{
      const z=end(t),[x,y]=glassEdge(z,t,-.042*unit((-z-1.42)/.92)**2+.004*bell(z,.75))
      return [x*u,y+.013*(1-u*u),z+bulge*(1-u*u)]
    }
    grid(mat,range(20,-1,1),levels,pane)
    grid(black,range(20,-1,1),[0,.045],pane)
    grid(black,range(20,-1,1),[.959,1],pane)
    for(const q of sides)grid(pillars,[q,q*.965],levels,pane)
    grid(pillars,range(20,-1,1),[0,.045],(u,t)=>{
      const [x,y,z]=pane(u,0)
      return [x,y-t,z]
    })
  }
  const roofTop=(x,z)=>size.height-.002-.089*((z+.33)/2.16)**2-.033*(x/.848)**6-.019*unit((z-.158)/.312)**2
  const roofZ=(u,v)=>mix(-2.235+.167*u**6,.458-.095*u**2,v)
  const roofX=range(20,-1,1)
  grid(paint,roofX,range(24),(u,v)=>{
    const x=u*.848,z=roofZ(u,v)
    return [x,roofTop(x,z),z]
  })
  for(const q of sides){
    grid(paint,range(24),[0,.17,.84,1],(v,t)=>{
      const z=roofZ(1,v)
      return [q*(.848+.012*sin(t*pi)),mix(roofTop(.848,z),rail(z)-.004,t),z]
    })
    grid(trim,range(24),[0,1],(v,t)=>{
      const z=roofZ(1,v)
      return [q*(.843-.052*t),rail(z)-.004,z]
    })
  }
  for(const end of [0,1]){
    grid(paint,roofX,[0,.26,.78,1],(u,t)=>{
      const z=roofZ(u,end),x=u*.848
      return [x,mix(roofTop(x,z),rail(z)-.007,t),z-(end?1:-1)*.025*t*t]
    })
  }
  grid(tint,range(14,-.664,.664),range(16,-1.655,.19),(x,z)=>[x,roofTop(x,z)+.002,z])
  grid(paint,[-.677,.677],[-.784,-.723],(x,z)=>[x,roofTop(x,z)+.003,z])
  oval(0,1.749,-2.222,1.39,.015,.022,trim)
  oval(0,1.732,-2.124,1.57,.046,.184,black)

  // The reference car has a single grille with staggered horizontal metal
  // links, a pair of L-shaped light guides and a two-bar lower intake.
  const link=texture('links',g=>{
    g.fillStyle='#07080b';g.fillRect(0,0,256,256)
    for(let i=0;i<5;i++){
      const y=26+51*i,shift=i%2===0?0:32
      g.fillStyle='#737578';g.fillRect(0,y-1.6,256,3.2)
      for(let j=-1;j<5;j++){
        const x=64*j+shift
        g.beginPath();g.roundRect(x-25,y-10,50,20,5)
        g.fillStyle='#0a0a0b';g.fill()
        g.strokeStyle='#c2bcb4';g.lineWidth=2.5;g.stroke()
        g.fillStyle='#575553';g.fillRect(x-21,y+6,42,2)
      }
    }
  })
  for(const [w,y,h,d,m] of [[.62,.789,.247,.006,satin],[.561,.803,.233,.011,black],[.547,.816,.211,.014,link]]){
    grid(m,range(28,-1,1),[0,.043,.095,.4,.7,1],(u,t)=>{
      const x=u*(w-.045*(1-t)-.016*(1-t)**9)
      return front(x,y+t*h,d)
    },(u,t)=>[.003+(.999*u+1)*.5,.008+.984*t])
  }
  // Body-coloured centre apron, parking sensors and blank plate.
  panel(black,front,-.31,.31,.627,.758,.003,.012,16)
  panel(trim,front,-.286,.286,.642,.743,.006,.008,12)
  for(const x of [-.682,-.412,.412,.682]){
    const [X,y,z]=front(x,.688,.006)
    oval(X,y,z,.035,.035,.014,trim)
    oval(X,y,z+.004,.027,.027,.012,black)
  }
  panel(black,front,-.909,.909,.362,.613,.01,.044,44)
  for(const y of [.387,.55,.577]){
    panel(trim,front,-.873,.873,y,y+.009,.016,0,40)
  }
  for(const y of [.419,.501])panel(satin,front,-.863,.863,y,y+.042,.019,.008,44)
  for(let i=-6;i<=6;i++)panel(trim,front,i*.08-.006,i*.08+.006,.462,.5,.019)
  // Wrap the apron and the skid plate underneath the car, with the
  // exposed lower edge rising towards the wheel arches at the rear.
  for(const [surface,end,q] of [[front,to,1],[rear,from,-1]]){
    const floor=rimHeight(end),base=q>0?.22:.295
    grid(trim,xs,[[0,0],[.008,.022],[.044,.045],[.094,.055],[.245,.071]],(x,[depth,drop])=>{
      const [X,y,z]=surface(x,floor)
      const curve=unit(1-(x/fw)**6)
      return [X*(1-depth*.24),y-drop*curve,z-q*depth]
    })
    const plate=(u,[t,d])=>{
      const x=u*(.758-.102*t),y=base+.101*(1-t)+(q>0?.014*abs(u)**3:-.015*unit((abs(u)-.38)/.08))
      const [X,,Z]=surface(x,floor)
      return [X,y,Z+q*(q>0?d:d-.022)]
    }
    const split=range(32,-1,1)
    grid(satin,split,[[0,.009],[.055,.019],[.24,.018],[.52,.001],[.69,-.02]],plate)
    grid(darkMetal,split,[[.69,-.02],[.93,-.047],[1,-.114],[1,-.27]],plate)
    for(const dir of sides){
      grid(trim,[[0,.009],[.24,.018],[.69,-.02],[1,-.114]],[-.27,0],(p,d)=>{
        const [x,y,z]=plate(dir,p)
        return [x,y,z+d*q]
      })
    }
    grid(black,split,[base,base+.075],(u,y)=>[u*.688,y,q*2.087])
  }
  const lens=finish('lens','#273036',.18,.68,1.25)
  const pearl=shade('#d6e5f1')
  pearl.emissive.set('#6b859a')
  for(const q of sides){
    const lamp=(x,y,d)=>front(q*x,y,d)
    panel(black,lamp,.594,.972,.873,1.035,.004,.022,20)
    panel(lens,lamp,.617,.952,.902,1.017,.009,.018,20)
    for(const x of [.704,.797]){
      panel(black,lamp,x-.046,x+.046,.91,1.005,.014,.013)
      panel(darkMetal,lamp,x-.033,x+.033,.922,.986,.017,.016)
      panel(lens,lamp,x-.031,x+.031,.928,.981,.019,.02)
      panel(pearl,lamp,x-.027,x+.02,.972,.981,.021,.004)
    }
    panel(black,lamp,.566,.75,.857,.937,.017,.012,10)
    panel(white,lamp,.578,.742,.867,.927,.019,.004,10)
    panel(trim,lamp,.595,.726,.885,.909,.021,.003,8)
    panel(white,lamp,.732,.936,.905,.928,.022,.005,16)
    panel(white,lamp,.897,.932,.918,1.004,.021,.012,8)
    panel(alloy,lamp,.609,.879,1.013,1.019,.015,.003,16)
    panel(black,lamp,.562,.867,.449,.507,.022,.009,14)
    for(let i=0;i<6;i++)panel(lens,lamp,.58+i*.044,.61+i*.044,.461,.495,.026,.004)
    panel(alloy,lamp,.585,.845,.482,.49,.028,.002,14)
    // Dark vertical lenses taper at both ends and split at the tailgate.
    const back=(x,y,d)=>rear(q*x,y,d)
    panel(pillars,back,.835,.92,.717,1.232,.008,.03,10)
    for(const [y0,y1] of [[.729,.983],[.994,1.207]]){
      const blade=(u,t)=>{
        const y=mix(y0,y1,t)
        const k=unit((y-.727)/.046)*unit((1.208-y)/.058)
        return back(.861+.022*k+u*.018*k,y,.015+.004*(1-u*u))
      }
      grid(red,[-1,0,1],range(12),blade)
    }
    panel(black,back,.359,.826,.385,.449,.009,.025,24)
    panel(red,back,.405,.758,.398,.424,.012,.007,18)
  }
  panel(pillars,rear,-.855,.855,1.076,1.205,.005,.008,40)
  panel(trim,rear,-.313,.313,.869,1.008,.005,.013)
  panel(black,rear,-.291,.291,.879,.994,.009,.006)
  panel(satin,rear,-.836,.836,.718,.774,.009,.008,48)
  panel(alloy,rear,-.606,.606,.757,.778,.012,.009,32)
  panel(trim,rear,-.818,.818,.796,.805,.007,.004,44)
  panel(black,rear,-.844,.844,.472,.538,.006,.012,48)


  // Rounded tyre shoulders, split machined spokes and a recessed barrel.
  const silver=finish('rim-face','#e4e3df',.24,.49,1.35)
  const burnished=finish('brake-face','#8e8d8a',.42,.51,.88)
  const tread=texture('tread',g=>{
    g.fillStyle='#191b1d';g.fillRect(0,0,256,256)
    const cut=(x,y,X,Y,w)=>{
      g.beginPath();g.moveTo(x,y);g.lineTo(X,Y)
      g.lineWidth=w;g.strokeStyle='#090a0d';g.stroke()
    }
    const lanes=[0,51,100,156,205,256]
    for(let i=0;i<5;i++){
      const x=lanes[i],X=lanes[i+1],s=i>2?-1:1
      if(i)cut(x,0,x,256,6)
      for(let j=-1;j<5;j++){
        const y=j*64+(i%2)*26
        cut(x,y,X,y+s*22,i===0||i===4?6:3)
        cut(x,y+21,X-13,y+21+s*16,2)
      }
    }
  },.87)
  const angles=range(48,0,2*pi)
  // Radius, face position and half widths of the central pocket and spoke pair.
  const spokes=[
    [.066,.987,0,.020],[.084,.99,.004,.021],[.129,.996,.008,.024],
    [.222,.998,.012,.030],[.258,.997,.012,.034],[.272,.996,.001,.038],
    [.29,.995,0,.047]
  ]
  for(const hub of [rearAxle,frontAxle])for(const q of sides){
    const radial=(x,r,a)=>[q*x,wheelY+r*cos(a),hub+r*sin(a)]
    const turn=(m,points)=>grid(m,angles,points,(a,[x,r])=>radial(x,r,a),(a,[x])=>[(x-.721)/.261,a/pi*10])
    turn(rubber,[[.715,.01],[.715,.365],[.721,.39]])
    turn(tread,[[.721,.39],[.735,.405],[.76,wheelY],[.943,wheelY],[.966,.405],[.982,.39]])
    turn(rubber,[[.982,.39],[.991,.368],[.995,.345],[.994,.317],[.989,.303],[.974,.298]])
    turn(black,[[.991,.365],[.993,.362],[.993,.359]])
    turn(trim,[[.995,.318],[.996,.315],[.995,.312]])

    // The disc and caliper sit behind the spokes, visible through the openings.
    turn(black,[[.885,0],[.885,.262],[.935,.264]])
    turn(burnished,[[.916,.061],[.916,.197],[.912,.205]])
    turn(darkMetal,[[.917,.057],[.918,.102],[.917,.111]])
    const brake=hub===frontAxle?-pi/2:pi/2
    grid(trim,range(8,-1,1),[[.907,.22],[.941,.219],[.953,.204],[.953,.157],[.941,.145],[.91,.145]],
      (t,[x,r])=>radial(x-.012*t**4,r,brake+t*(.49-.06*abs(r-.183)/.038)))
    turn(darkMetal,[[.933,.264],[.964,.273],[.985,.281]])
    turn(silver,[[.968,.273],[.99,.281],[.996,.288],[.996,.297],[.99,.302]])
    for(let k=0;k<10;k++){
      const a=(k+.5)*pi/5
      grid(black,[-1,0,1],spokes,(u,[r,x,gap])=>radial(x-.006,r,a+u*gap/r))
      for(const sign of sides){
        const spoke=(u,[r,x,gap,edge],depth)=>radial(x-depth,r,a+sign*mix(gap,edge,u)/r)
        grid(silver,[0,.15,.82,1],spokes,(u,p)=>spoke(u,p,u===0?.006:u===1?.003:0))
        grid(darkMetal,[.003,.032],spokes,(depth,p)=>spoke(1,p,depth))
      }
    }
    turn(silver,[[.986,0],[.987,.068],[.988,.078],[.976,.082]])
    // Five inset lug sockets and a plain dark centre cap.
    for(let i=0;i<5;i++){
      const a=i*2*pi/5,[,y,z]=radial(0,.061,a)
      const socket=(angle,[x,r])=>[q*x,y+r*cos(angle),z+r*sin(angle)]
      grid(black,range(12,0,2*pi),[[.989,0],[.989,.014],[.987,.017]],socket)
      grid(trim,range(6,0,2*pi),[[.99,0],[.99,.007],[.989,.009]],socket)
    }
    turn(darkMetal,[[.99,.023],[.992,.027],[.987,.03]])
    turn(black,[[.992,0],[.991,.024]])
    contact(q*.85,.014,hub,.66,.76,.82)
    contact(q*.85,.012,hub,.46,.39,.94)
  }
  contact(0,.01,0,3.8,7.36,.74)
  contact(0,.011,0,2.77,6.37,.47)
  for(const [mat,{positions,indices,uv}] of batches){
    const mesh=new T.BufferGeometry()
    mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    if(uv.length)mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    mesh.setIndex(indices)
    mesh.computeVertexNormals()
    part(mesh,0,0,0,1,1,1,mat)
  }
}
