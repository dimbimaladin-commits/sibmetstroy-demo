// Геометрия эскиза и расстановка стоек берутся непосредственно из ведомости.
const ink='#1c3447', muted='#566a7b', thin='#8ea0ac', orange='#dc510b'
const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:3})
const letter=i=>String.fromCharCode(65+i)
export function drawing(r,view,width=1800,height=1100,dimensions=true,sideIndex=0){
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  const g=c.getContext('2d'),W=1000,H=1000*height/width
  g.scale(width/W,width/W)
  const {p,geo}=r, fence=r.mode==='fence',plan=view==='plan',front=view==='front'
  const side=geo.sides?.[sideIndex]||geo.sides?.[0]
  const line=(x,y,u,v,color=ink,t=2,dash=[])=>{
    g.beginPath();g.strokeStyle=color;g.lineWidth=t;g.setLineDash(dash);g.moveTo(x,y);g.lineTo(u,v);g.stroke();g.setLineDash([])
  }
  const rect=(x,y,w,h,fill,stroke=null)=>{
    g.fillStyle=fill;g.fillRect(x,y,w,h)
    if(stroke){g.lineWidth=2;g.strokeStyle=stroke;g.strokeRect(x,y,w,h)}
  }
  const text=(s,x,y,sz=30,color=ink,bg=false,rot=0,max=950)=>{
    g.save();g.translate(x,y);g.rotate(rot);g.fillStyle=color;g.font='600 '+sz+'px Inter, Arial, sans-serif';g.textAlign='center';g.textBaseline='middle'
    if(bg){const w=Math.min(max,g.measureText(s).width)+14;rect(-w/2,-sz*.66,w,sz*1.32,'#ffffffed');g.fillStyle=color}
    g.fillText(s,0,0,max);g.restore()
  }
  const dim=(x,y,u,v,s,sz=31)=>{
    if(!dimensions)return
    const vertical=x===u
    line(x,y,u,v,thin,2)
    for(const [a,b] of [[x,y],[u,v]])line(a-7,b+7,a+7,b-7,muted)
    text(s,(x+u)/2,(y+v)/2,sz,ink,true,vertical?-Math.PI/2:0)
  }
  rect(0,0,W,H,'white')
  const margin=H>460?88:60, bottom=H-margin
  const title=fence?(plan?'План участка':(front?'Фасад':'Секция')+' · '+letter(sideIndex)):(plan?'Вид сверху':front?'Вид спереди':'Вид сбоку')
  text(title,500,28,30)
  const foot=s=>text('Предварительный эскиз'+(s?'  ·  '+s:''),500,H-23,22,muted,false,0,945)
  if(fence&&plan){
    const pts=geo.sides.flatMap(s=>[s.a,s.b]),xs=pts.map(a=>a[0]),zs=pts.map(a=>a[1])
    const x0=Math.min(...xs),z0=Math.min(...zs),dw=Math.max(...xs)-x0,dh=Math.max(...zs)-z0
    const k=Math.min(715/(dw||.001),(H-2*margin-22)/(dh||.001))
    const pt=(s,d)=>[500+k*(s.a[0]+(s.b[0]-s.a[0])*d/s.length-x0-dw/2),H/2+k*(s.a[1]+(s.b[1]-s.a[1])*d/s.length-z0-dh/2)]
    if(p.closed){
      g.beginPath();geo.sides.forEach(s=>g.lineTo(...pt(s,0)));g.closePath();g.fillStyle='#f0f4f6';g.fill()
    }
    const labels=[]
    geo.sides.forEach((s,i)=>{
      const [x,y]=pt(s,0),[u,v]=pt(s,s.length)
      line(x,y,u,v,ink,7)
      for(const o of s.openings){
        const [a,b]=pt(s,o.offset),[e,f]=pt(s,o.offset+o.width)
        line(a,b,e,f,orange,12)
        const angle=Math.atan2(f-b,e-a)
        if(o.type==='slide')line(a-16*Math.sin(angle),b+16*Math.cos(angle),e-16*Math.sin(angle),f+16*Math.cos(angle),orange,3)
        else{
          const n=o.type==='wicket'?1:2
          for(let j=0;j<n;j++){
            const start=j?[e,f]:[a,b],dir=angle+j*Math.PI
            const radius=k*o.width/n
            line(...start,start[0]+radius*Math.sin(angle),start[1]-radius*Math.cos(angle),orange,2)
            g.strokeStyle=orange;g.beginPath();g.arc(...start,radius,dir,angle-Math.PI/2,!j);g.stroke()
          }
        }
      }
      for(const d of s.posts){
        g.beginPath();g.arc(...pt(s,d),Math.min(7,Math.max(3,k*p.step*.14)),0,2*Math.PI)
        g.fillStyle='white';g.fill();g.strokeStyle=ink;g.lineWidth=3;g.stroke()
      }
      const theta=Math.atan2(v-y,u-x)
      const [m,n]=pt(s,s.length/2)
      const xx=Math.max(79,Math.min(921,m-30*Math.sin(theta))),yy=Math.max(70,Math.min(H-70,n+30*Math.cos(theta)))
      const rot=Math.abs(theta)>Math.PI/2?theta+Math.PI:theta
      labels.push(()=>text(letter(i)+(dimensions?' · '+fmt(s.length)+' м':''),xx,yy,26,ink,true,rot,Math.max(60,Math.min(200,s.length*k-3))))
    })
    labels.forEach(fn=>fn())
    if(p.closed&&dw*k>225&&dh*k>130&&geo.sides.length===4)text(fmt(geo.perimeter)+' м',500,H/2,36,muted)
    foot('○ опора'+(p.openings.length?'  ·  оранжевый — проём':'')+'  ·  углы условные')
  }else if(fence){
    // Показываем самый длинный пролёт, чтобы не выбирать короткий остаток перед калиткой.
    const span=side.spans.reduce((best,pair)=>!best||pair[1]-pair[0]>best[1]-best[0]+1e-8?pair:best,null),section=view==='section'&&span
    const offset=section?span[0]:0,L=section?span[1]-offset:side.length
    const T=p.height+p.gap,top=Math.max(T,p.postHeight||0),k=Math.min(736/L,(H-2*margin-46)/top)
    const X=d=>500+k*(d-offset-L/2),base=H/2+top*k/2,Y=h=>base-h*k
    line(60,base,945,base,thin)
    const posts=section?span:side.posts
    for(const [a,b] of section?[span]:side.spans){
      let m=side.material
      if(m==='mixed')m=side.spans.findIndex(([z])=>z===a)%2?'picket':'profile'
      const x=X(a),y=Y(T),h=p.height*k,w=(b-a)*k
      if(m==='wood'||m==='picket'){
        const clear=Math.max(.001,b-a-Number(p.section.split('×')[0])/1000)
        const n=Math.max(1,Math.floor((clear+p.spacing)/(p.slat+p.spacing)+1e-8))
        const step=clear*k/n,dw=Math.min(step,p.slat*k),left=x+(w-clear*k)/2
        for(let i=0;i<n;i++){
          const at=left+step*(i+.5)-dw/2
          if(p.double&&(i<n-1||n===1))rect(at+(n===1?0:step/2),y,dw,h,p.color+'88')
          rect(at,y,dw,h,p.color)
        }
      }else if(['chain','mesh','welded'].includes(m)){
        rect(x,y,w,h,'#eef2f5',p.color)
        for(let i=0;i<w;i+=10)line(x+i,y,x+i,y+h,p.color,1.3)
        for(let i=0;i<h;i+=10)line(x,y+i,x+w,y+i,p.color,1.3)
      }else{
        rect(x,y,w,h,p.color)
        if(m==='louver'){for(let i=0;i<h;i+=Math.max(3,k*p.louver))line(x,y+i,x+w,y+i,'#ffffff77')}
        else for(let i=0;i<w;i+=Math.max(4,k*p.sheetWork/9))line(x+i,y,x+i,y+h,'#ffffff45',1.5)
      }
      for(let j=1;j<=p.rails;j++)line(x,y+h*j/(p.rails+1),x+w,y+h*j/(p.rails+1),'#182d4280',3,[7,4])
    }
    for(const o of section?[]:side.openings){
      const x=X(o.offset),w=o.width*k,h=p.height*k,y=Y(T)
      rect(x,y,w,h,'#ffefe6',orange)
      line(x,y,x+w,y+h,orange,2)
      if(o.type==='swing'){line(x+w,y,x,y+h,orange,2);line(x+w/2,y,x+w/2,y+h,orange,2)}
      if(dimensions&&w>=50)text(fmt(o.width),x+w/2,y+h/2,24,orange,true,0,w-10)
    }
    posts.forEach(d=>rect(X(d)-4,Y(p.postHeight||T)-3,8,(p.postHeight||T)*k+3,ink))
    dim(X(offset),base+45,X(offset+L),base+45,fmt(L)+' м')
    dim(X(offset)-55,base,X(offset)-55,Y(T),fmt(T)+' м')
    if(p.gap&&section)dim(X(offset+L)+52,Y(T),X(offset+L)+52,Y(p.gap),fmt(p.height)+' м')
    if(!section&&dimensions){
      const runs=[]
      posts.slice(1).forEach((d,i)=>{
        const gate=side.openings.some(o=>Math.abs(o.offset-posts[i])<.00001)
        const last=runs.at(-1),size=fmt(d-posts[i])
        if(!gate&&last&&!last.gate&&last.size===size){last.end=d;last.count++}
        else runs.push({start:posts[i],end:d,size,count:1,gate})
      })
      for(const t of runs){
        const w=(t.end-t.start)*k
        if(w>=64)dim(X(t.start),Y(top)-36,X(t.end),Y(top)-36,(t.count>1?t.count+' × ':'')+t.size,Math.min(27,w/3.5))
      }
    }
    foot(section?'полотно '+fmt(p.height)+' м · отступ '+fmt(offset)+' м':'межосевые расстояния в метрах')
  }else{
    const {profile,roofWidth:rw,roofLength:rl,top}=geo
    const w=front||plan?rw:rl,h=plan?rl:top
    const k=Math.min(712/w,(H-2*margin-32)/h),X=x=>500+x*k,Y=y=>H/2+h*k/2-y*k
    const n=p.frames||2,posts=Array.from({length:n},(_,i)=>-p.length/2+p.length*i/(n-1))
    const support=(x,y)=>rect(x-6,y-6,12,12,p.frameColor,'#ffffff')
    const left=X(-w/2),right=X(w/2),base=Y(0)
    if(plan){
      const y0=Y(rl)
      if(p.attached)rect(left-10,y0-13,w*k+20,10,thin)
      rect(left,y0,w*k,h*k,p.roof==='none'?'white':p.color+'32',p.frameColor)
      if(p.roof!=='none')for(let y=y0+k*p.sheetFull;y<base-1;y+=k*p.sheetWork)line(left,y,right,y,p.color,1.8)
      for(const z of posts){
        const y=Y(rl/2+z)
        line(X(-p.width/2),y,X(p.width/2),y,p.frameColor,3)
        for(const x of [-p.width/2,p.width/2])support(X(x),y)
      }
      if(p.shape==='gable')line(500,y0,500,base,p.color,5)
      dim(left-53,base,left-53,y0,fmt(h)+' м')
      dim(X(-p.width/2),y0-34,X(p.width/2),y0-34,fmt(p.width)+' м')
      dim(right+53,Y(rl/2-p.length/2),right+53,Y(rl/2+p.length/2),fmt(p.length)+' м')
    }else{
      const primary=p.frameColor
      line(left-35,base,right+35,base,thin)
      if(front){
        const heightAt=x=>{
          const i=profile.findIndex(([x2])=>x2>=x)
          if(i<=0)return profile[0][1]
          const [a,b]=profile[i-1],[u,v]=profile[i]
          return b+(x-a)*(v-b)/(u-a)
        }
        for(const x of [-p.width/2,p.width/2])line(X(x),base,X(x),Y(heightAt(x)),primary,10)
        line(X(-p.width/2),Y(p.height),X(p.width/2),Y(p.height),primary,6)
        g.lineJoin='round'
        for(const [off,color,t] of [[0,primary,9],...p.roof==='none'?[]:[[-6,p.color,6]]]){
          g.beginPath();profile.forEach(([a,b])=>g.lineTo(X(a),Y(b)+off));g.strokeStyle=color;g.lineWidth=t;g.stroke()
        }
      }else{
        if(p.attached)rect(right+3,Y(top)-15,12,base-Y(top)+15,thin)
        for(const z of posts){
          line(X(z),base,X(z),Y(Math.max(...geo.supportHeights)),primary,9)
          line(X(z),Y(Math.max(...geo.supportHeights)),X(z),Y(top),primary,2,[6,4])
        }
        if(p.roof!=='none')rect(left,Y(top),w*k,Math.max(6,(top-p.height)*k),p.color+'99',p.color)
        line(left,Y(top),right,Y(top),primary,6);line(left,Y(p.height),right,Y(p.height),primary,6)
      }
      dim(left-58,base,left-58,Y(top),fmt(top)+' м')
      dim(right+58,base,right+58,Y(p.height),fmt(p.height)+' м')
      dim(X(-w/2+p.overhang),base+39,X(w/2-p.overhang),base+39,fmt(w-2*p.overhang)+' м')
      dim(left,Y(top)-40,right,Y(top)-40,fmt(w)+' м')
    }
    if(plan)dim(left,base+37,right,base+37,fmt(w)+' м')
    foot(p.frames?'опоры по введённым данным':'две рамы показаны условно')
  }
  return c
}
