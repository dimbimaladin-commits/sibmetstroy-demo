import {cabins} from './cabins.js'

// План в сантиметрах. Все габариты совпадают с моделью разреза и расчётом основания.
export function cabinPlan(h,id='plan',mini=false){
 const m=cabins[h.model],L=m.length*100,D=m.width*100,T=h.depth*100
 const [x,z,w,d]=m.bath.map(n=>n*100)
 const front=m.entry*100, ink='#273337',stroke='#766959',wood='#dfb985',white='#fffefa'
 const wall=7
 const r=(x,y,w,h,fill,c='none',s=1,b=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${b}" fill="${fill}" stroke="${c}" stroke-width="${s}"/>`
 const p=(a,c=stroke,s=1.4)=>`<path d="${a}" fill="none" stroke="${c}" stroke-width="${s}"/>`
 const el=(x,y,w,h,f,c=stroke)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${f}" stroke="${c}" stroke-width="1.5"/>`
 const rotate=(a,x,y,str)=>`<g transform="translate(${x} ${y}) rotate(${a})">${str}</g>`
 const bed=(x,y,w,l)=>r(x,y,w,l,white,stroke,2,6)+r(x+1,y+44,w-2,l-45,'#a6b1a8',stroke,1,6)+r(x+1,y+46,w-2,25,'#d7ded6')+[x+8,x+w/2+4].map(a=>r(a,y+6,w/2-12,31,'#fbf8ef','#bdac97',1,5)).join('')
 const sofa=(x,y,l)=>r(x,y,l,71,'#a3aba2',stroke,2,9)+[x+9,x+l/2].map(a=>r(a,y+3,l/2-10,52,'#d4dacf',stroke,1,6)).join('')
 const kitchen=(a,b)=>r(a,12,b,56,'#f3efe7',stroke,2)+r(a+7,20,45,38,'#b7c8c9',stroke,1,5)+el(a+30,39,2,2,white)+p('M'+(a+30)+' 14v15')+r(a+b-49,19,40,40,ink)+[0,18].map(j=>el(a+b-29,30+j,7,7,ink,white)).join('')
 const table=(a,b,radius)=>[-1,1].map(n=>r(a+n*(radius+10)-14,b-18,28,36,'#ceb793',stroke,1.2,5)).join('')+el(a,b,radius,radius,wood)
 const window=(a,b,width,side=false)=>rotate(side?90:0,a,b,r(0,-5,width,10,'#c7e0e5',ink,2)+p('M0 0h'+width,'#7f9ca3'))
 const door=(a,b,l,angle=0)=>rotate(angle,a,b,r(0,-6,l,12,'#fcf8f2')+p('M0 0V-'+l+' A'+l+' '+l+' 0 0 1 '+l+' 0','#a99074',1.4)+p('M0 0V-'+l,ink,2.4))
 const bed30=!!m.bedroom
 let s=r(0,0,L,D,'url(#'+id+'-planks)')+r(x,z,w,d,'#e1e9e9',ink,wall)
 if(T){
   s+=r(0,D,L,T,'url(#'+id+'-deck)','#826e53',2)
   for(const at of [42,166])s+=rotate(at===42?-21:21,at,D+70,r(-25,-26,50,53,white,stroke,1.5,6)+r(-26,12,52,15,wood,stroke,1,4))
   s+=el(104,D+86,23,23,'#d3a56d')
 }
 s+=r(0,0,L,D,'none',ink,10)
 if(m.steam){
   // Комната отдыха, душевая и парная. Проход в парную через душевую.
   const slats=(a,b,len,depth)=>{
     let result=r(a,b,len,depth,'#e5bd87',stroke,1.6,2)
     for(let i=8;i<depth;i+=8)result+=p('M'+a+' '+(b+i)+'h'+len,'#b48454',1)
     return result
   }
   s+=r(x,0,w,z,'#f4dfc2',ink,wall)+slats(x+7,8,w-15,58)+slats(x+7,66,w-73,31)
   s+=rotate(90,L-8,66,slats(0,0,z-74,58)+slats(31,58,z-105,31))
   // Печь с камнями и ограждением, поддон и решётка душа.
   s+=r(359,115,82,82,'#ceb89c',stroke,1,4)+r(368,123,64,64,ink,stroke,1.6,6)
   for(let j=0;j<3;j++)for(let i=0;i<3;i++)s+=el(381+18*i,137+18*j,7,8,(i+j)%2?'#aba498':'#797571',ink)
   s+=r(494,280,90,93,'#f9fcff','#81999e',1.8,4)+p('M495 281l88 91m0-91l-88 91','#a8b7b7')+el(539,326,5,5,'#758484')
   s+=p('M581 326h-18','#425966',3)+el(561,326,7,7,'#c7e0e5')+slats(359,347,88,31)
   // Петли с противоположной стороны, чтобы траектории не пересекали вход и поддон.
   const passage=(a,b,angle)=>rotate(angle,a,b,'<g transform="scale(1 -1)">'+door(0,0,70)+'</g>')
   s+=passage(x,279,90)+passage(411,z,0)
   s+=sofa(33,13,208)+el(137,148,52,34,wood)+el(151,144,11,11,'#fcf6de')+el(121,160,6,6,white)
   s+=rotate(-90,13,354,slats(0,0,131,43))+slats(x-46,14,39,85)
   s+=r(x-34,124,23,100,'#d7c6a9',stroke,2,2)
   for(const at of [137,161,185,209])s+=el(x-30,at,5,5,ink)
   const pane=h.panorama?165:98
   s+=door(front-40,D,80)+window(110-pane/2,D,pane)+window(L,83,80,true)
 }else{
 s+=r(L-76,10,66,74,'#f7fafa',stroke,1.5,3)+p('M'+(L-76)+' 10l66 74m0-74l-66 74','#bcb7ad')+el(x+39,43,20,28,white)+r(x+17,10,44,15,white,stroke,1,3)+r(L-49,d-67,39,55,white,stroke,1,3)+el(L-29,d-40,13,18,'#e3eaeb')
 if(bed30){
   s+=r(340,180,260,320,'none',ink,wall)+door(340,383,75,90)+door(400,60,70,90)+bed(390,193,160,205)+kitchen(100,266)+table(214,164,45)+rotate(90,90,252,sofa(0,0,203))+el(174,350,38,53,wood)+window(384,D,h.panorama?169:92)
 }else{
   s+=door(x+w/2-48,d,70)
   s+=L===400?rotate(-90,15,366,bed(0,0,151,200))+kitchen(75,160)+table(127,139,32):bed(35,15,160,205)+kitchen(240,184)+table(313,175,40)+sofa(155,311,190)
 }
 if(!bed30)s+=window(L===400?76:170,D,L===400?156:196)
 s+=door(front-40,D,80)+window(0,bed30?200:72,h.panorama?(bed30?246:224):98,true)+window(x-129,0,95)+window(L,36,55,true)
 }
 const tx=(a,b,t,angle=0,size=16)=>rotate(angle,a,b,`<text fill="#374443" font-size="${size}" font-weight="600" text-anchor="middle" dominant-baseline="middle">${t}</text>`)
 const outer=(n)=>String(n/100).replace('.',',')+' м'
 let dims=p('M0 -15v-16m0 8h'+L+'m0-8v16M-15 0h-16m8 0v'+D+'m-8 0h16','#869394',1.4)+tx(L/2,-42,outer(L))+tx(-43,D/2,outer(D),-90)
 if(T)dims+=p('M-23 '+D+'v'+T+'m-8 0h16','#869394')+tx(-43,D+T/2,outer(T),-90)
 const label=(a,b,t)=>tx(h.mirror?L-a:a,b,t,0,14)
 if(!mini){
   if(m.steam)dims+=label(164,246,'Комната отдыха')+label(445,215,'Парная')+label(436,328,'Душевая')
   else dims+=label(x+59,d-40,'С/у')+(bed30?label(472,443,'Спальня')+label(157,236,'Кухня-гостиная'):label(L===400?125:277,L===400?191:265,'Студия'))
   if(T)dims+=label(L/2+36,D+T/2,'Терраса')
 }
 const margin=mini?12:65
 return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="План ${m.steam?'бани':'дома'} «${m.title}», ${outer(L)} × ${outer(D)}" viewBox="${-margin} ${-margin} ${L+margin+(mini?12:28)} ${D+T+margin+(mini?12:28)}" font-family="Inter,Arial,sans-serif"><defs>${[['planks','#f7eddd','#e5d6bd'],['deck','#dcbf99','#bf9a6f']].map(([key,f,c])=>`<pattern id="${id}-${key}" width="12" height="12" patternUnits="userSpaceOnUse">${r(0,0,12,12,f)+p('M0 0H12',c)}</pattern>`).join('')}</defs><g transform="${h.mirror?'translate('+L+' 0) scale(-1 1)':'translate(0 0)'}">${s}</g>${mini?'':dims}</svg>`
}
