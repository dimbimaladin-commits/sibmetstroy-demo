import {cabins} from './cabins.js'

// Routing uses centimetres, including half-centimetres for odd widths.
// The plan and the quote use metres.
export const pathWidth=.85
const cm=n=>Math.round(n*100)
const widthCm=n=>Number.isFinite(n)?Math.max(60,Math.min(200,5*Math.round(n*20))):cm(pathWidth)
export function sitePose(item,p){
 const L=item.length,D=item.width+item.depth
 const [w,h]=p.rotation%180?[D,L]:[L,D]
 return {w,h,cx:p.x+w/2,cz:p.y+h/2,rotation:p.rotation,
   x:cm(p.x+([90,180].includes(p.rotation)?w:0))/100,z:cm(p.y+([180,270].includes(p.rotation)?h:0))/100}
}
function ports(item,p,margin,clear){
 const L=cm(item.length),D=cm(item.width+item.depth)
 const entry=cm(cabins[item.model]?.entry??item.length/2)
 const x=item.mirror?L-entry:entry
 const origin=sitePose(item,p)
 const map=(u,v)=>{
   const [dx,dy]=[[u,v],[-v,u],[-u,-v],[v,-u]][p.rotation/90]
   return {x:cm(origin.x)+dx,y:cm(origin.z)+dy}
 }
 const options=[]
 function approach(u,v,dx,dy,offset,penalty){
   const end=map(u,v)
   // The square at the first possible turn reaches exactly to the flat
   // end of the path. Do not reserve space behind the entrance.
   const near=map(u+dx*margin,v+dy*margin)
   if(!clear(near,near))return false
   const far=map(u+dx*offset,v+dy*offset)
   const via=offset>margin&&clear(near,far)?far:near
   options.push({end,via,penalty})
   return true
 }
 // On a plot edge a wide strip may need to shift slightly inwards.
 // Keep the doorway covered even when its centre is near a corner.
 if(!approach(x,D,0,1,85,0)&&L>=2*margin){
   const inset=Math.max(margin,Math.min(L-margin,x))
   if(inset!==x)approach(inset,D,0,1,85,0)
 }
 // A deck remains accessible from its sides if the front faces a boundary.
 if(item.depth){
   const t=D-Math.min(75,cm(item.depth)/2)
   for(const dx of [-1,1]){
     const side=dx<0?0:L
     if(!approach(side,t,dx,0,65,1400)&&t>D-margin&&cm(item.depth)>=margin)
       approach(side,D-margin,dx,0,65,1400)
   }
 }
 return options
}
function queue(){
 const heap=[]
 return {
   add(node,cost){
     let i=heap.length
     while(i>0){
       const parent=(i-1)>>1
       if(heap[parent].cost<=cost)break
       heap[i]=heap[parent];i=parent
     }
     heap[i]={node,cost}
   },
   pop(){
     if(!heap.length)return
     const top=heap[0],last=heap.pop()
     if(heap.length){
       let i=0
       for(;;){
         let j=2*i+1
         if(j>=heap.length)break
         if(j+1<heap.length&&heap[j+1].cost<heap[j].cost)j++
         if(heap[j].cost>=last.cost)break
         heap[i]=heap[j];i=j
       }
       heap[i]=last
     }
     return top
   }
 }
}
export function walkways(items,layout,widthMetres=pathWidth){
 const paths=[],unreachable=[]
 if(items.length<2)return {paths,unreachable}
 const length=cm(layout.length),width=cm(layout.width),margin=widthCm(widthMetres)/2
 const boxes=items.map(item=>{
   const p=layout.positions[item.id],{w,h}=sitePose(item,p)
   return {x0:cm(p.x)-margin,x1:cm(p.x+w)+margin,y0:cm(p.y)-margin,y1:cm(p.y+h)+margin}
 })
 const inside=({x,y})=>x>=margin&&y>=margin&&x<=length-margin&&y<=width-margin
 const intersects=(a,b,r)=>Math.max(a.x,b.x)>r.x0&&Math.min(a.x,b.x)<r.x1&&Math.max(a.y,b.y)>r.y0&&Math.min(a.y,b.y)<r.y1
 const terminals=items.map((item,k)=>{
   const candidates=ports(item,layout.positions[item.id],margin,(near,via)=>
     inside(near)&&inside(via)&&!boxes.some((b,i)=>k!==i&&intersects(near,via,b)))
   if(!candidates.length)unreachable.push(k+1)
   return {k,ports:candidates}
 }).filter(t=>t.ports.length)
 if(terminals.length<2)return {paths,unreachable}
 // A blocked row and column inside each footprint prevent a long edge from
 // jumping between two clear corners when all doors face another direction.
 function axis(k,limit){
   const values=new Set([margin,limit-margin])
   for(const b of boxes){
     const a=b[k+'0'],z=b[k+'1']
     values.add(a);values.add(z);values.add(Math.round((a+z)/2))
   }
   for(const t of terminals)for(const p of t.ports)values.add(p.via[k])
   return [...values].filter(n=>n>=margin&&n<=limit-margin).sort((a,b)=>a-b)
 }
 const X=axis('x',length),Y=axis('y',width),W=X.length,N=W*Y.length
 const coord=i=>({x:X[i%W],y:Y[Math.floor(i/W)]})
 const solid=new Uint8Array(N)
 for(const b of boxes){
   const left=X.findIndex(v=>v>b.x0),right=X.findIndex(v=>v>=b.x1)
   if(left===-1)continue
   for(let j=0;j<Y.length;j++)if(Y[j]>b.y0&&Y[j]<b.y1)
     solid.fill(1,j*W+left,j*W+(right<0?W:right))
 }
 for(const t of terminals)for(const p of t.ports)p.index=Y.indexOf(p.via.y)*W+X.indexOf(p.via.x)
 const network=new Uint8Array(N)
 const addPath=points=>{
   const line=[]
   for(const v of points){
     const a=line.at(-2),b=line.at(-1)
     if(b&&b.x===v.x&&b.y===v.y)continue
     if(a&&((a.x===b.x&&b.x===v.x)||(a.y===b.y&&b.y===v.y)))line.pop()
     line.push(v)
   }
   // A route may double back from a door's preferred turning point.
   // Later branches must attach to the simplified line actually drawn.
   for(let i=1;i<line.length;i++){
     const a=line[i-1],b=line[i],horizontal=a.y===b.y
     const axis=horizontal?X:Y,key=horizontal?'x':'y'
     const lo=Math.min(a[key],b[key]),hi=Math.max(a[key],b[key])
     const base=horizontal?Y.indexOf(a.y)*W:X.indexOf(a.x)
     for(let j=0;j<axis.length&&axis[j]<=hi;j++)if(axis[j]>=lo){
       const node=base+(horizontal?j:j*W)
       if(!solid[node])network[node]=1
     }
   }
   if(line.length>1)paths.push(line.map(({x,y})=>({x:x/100,y:y/100})))
 }
 const first=terminals.shift()
 // Reuse the search buffers during all connections on a dense site.
 const dist=new Float64Array(N),prev=new Int32Array(N)
 for(const t of terminals){
   dist.fill(Infinity);prev.fill(-1)
   const heap=queue()
   for(const p of t.ports){
     dist[p.index]=p.penalty
     heap.add(p.index,p.penalty)
   }
   let dest=-1,best=Infinity,firstPort
   for(let step;(step=heap.pop());){
     const {node:i,cost}=step
     if(cost>=best)break
     if(cost>dist[i])continue
     const port=paths.length?null:first.ports.find(p=>p.index===i)
     if(network[i]||port){
       const full=cost+(port?.penalty??0)
       if(full<best){best=full;dest=i;firstPort=port}
       if(!port?.penalty)break
     }
     const col=i%W,row=Math.floor(i/W)
     const relax=(next,len)=>{
       if(solid[next])return
       const bend=prev[i]>=0&&Math.abs(prev[i]-i)!==Math.abs(next-i)
       const d=cost+len+(bend?95:0)
       if(d>=dist[next])return
       dist[next]=d;prev[next]=i;heap.add(next,d)
     }
     if(col>0)relax(i-1,X[col]-X[col-1])
     if(col<W-1)relax(i+1,X[col+1]-X[col])
     if(i>=W)relax(i-W,Y[row]-Y[row-1])
     if(i+W<N)relax(i+W,Y[row+1]-Y[row])
   }
   if(dest<0){unreachable.push(t.k+1);continue}
   const points=firstPort?[firstPort.end]:[]
   let i=dest
   for(;;){
     points.push(coord(i))
     if(prev[i]===-1)break
     i=prev[i]
   }
   points.push(t.ports.find(p=>p.index===i).end)
   addPath(points)
 }
 return {paths,unreachable}
}

// Sweep the union of flat strips and the outside corners of miter joins.
// Each adjacent pair of y coordinates describes one interval of the slice.
function unionArea(rectangles){
 const events=[],edges=new Set()
 for(const [x0,y0,x1,y1] of rectangles){
   events.push([x0,y0,y1,1],[x1,y0,y1,-1])
   edges.add(y0);edges.add(y1)
 }
 const ys=[...edges].sort((a,b)=>a-b)
 const index=new Map(ys.map((y,i)=>[y,i]))
 const cover=new Int32Array(ys.length)
 let area=0,height=0,prevX=0
 for(const [x,y0,y1,delta] of events.sort((a,b)=>a[0]-b[0])){
   area+=(x-prevX)*height
   prevX=x
   for(let i=index.get(y0),end=index.get(y1);i<end;i++){
     cover[i]+=delta
     if(cover[i]===(delta>0?1:0))height+=delta*(ys[i+1]-ys[i])
   }
 }
 return area
}

export function measurePaths(paths,widthMetres=pathWidth){
 const half=widthCm(widthMetres)/200
 const rows=new Map(),columns=new Map(),rectangles=[]
 for(const line of paths){
   let prev,point
   for(const next of line){
     if(!point){point=next;continue}
     const dx=next.x-point.x,dy=next.y-point.y
     if(!dx&&!dy)continue
     if(dx&&dy)throw new RangeError('Отрезки дорожек должны идти вдоль осей участка.')
     const intervals=dx?rows:columns,key=dx?point.y:point.x
     const a=dx?point.x:point.y,b=dx?next.x:next.y
     if(!intervals.has(key))intervals.set(key,[])
     intervals.get(key).push([Math.min(a,b),Math.max(a,b)])
     if(prev&&(dx?prev.x===point.x:prev.y===point.y)){
       // Only the outside quadrant is extra. A full square here would
       // extend past the flat cap of a short first or last segment.
       const x=point.x+half*Math.sign(dx?-dx:point.x-prev.x)
       const y=point.y+half*Math.sign(dy?-dy:point.y-prev.y)
       rectangles.push([Math.min(x,point.x),Math.min(y,point.y),Math.max(x,point.x),Math.max(y,point.y)])
     }
     prev=point;point=next
   }
 }
 let length=0
 // Merge intervals on each axis separately. Crossings only affect area.
 for(const lines of [rows,columns])for(const [k,intervals] of lines){
   intervals.sort((a,b)=>a[0]-b[0])
   let [start,end]=intervals[0]
   for(let i=1;i<=intervals.length;i++){
     const next=intervals[i]
     if(next&&next[0]<=end){end=Math.max(end,next[1]);continue}
     length+=end-start
     rectangles.push(lines===rows?[start,k-half,end,k+half]:[k-half,start,k+half,end])
     if(next)[start,end]=next
   }
 }
 const round=n=>Math.round(n*100+1e-8)/100
 return {length:round(length),area:round(unionArea(rectangles))}
}
