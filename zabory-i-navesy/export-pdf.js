// Узкий автономный экспорт только для A4 проекта. Команды страницы общие
// для печати и PDF. Размеры заданы в CSS-пикселях, текст остаётся векторным.
const encoder=new TextEncoder()
const bin=s=>encoder.encode(s)
const n=x=>String(+x.toFixed(4))
const hex=i=>i.toString(16).padStart(4,'0')
const rgb=code=>code.slice(1).match(/../g).map(v=>n(parseInt(v,16)/255)).join(' ')
export const W=794,H=1123

// Сайт использует две подвыборки Inter. Для PDF это уже объединённые
// статические начертания того же шрифта, лицензия /assets/Inter-LICENSE.txt.
async function inter(weight) {
  const response=await fetch(new URL(`./inter-${weight}.ttf`,import.meta.url))
  if(!response.ok)throw Error('Не удалось загрузить шрифт для документа.')
  const bytes=new Uint8Array(await response.arrayBuffer())
  const view=new DataView(bytes.buffer)
  const u=i=>view.getUint16(i), s=i=>view.getInt16(i)
  const tables={}
  for(let i=12;i<12+16*u(4);i+=16){
    tables[String.fromCharCode(...bytes.slice(i,i+4))]=view.getUint32(i+8)
  }
  const {head,hhea,hmtx,cmap}=tables
  const em=x=>Math.round(x*1000/u(head+18))
  const box=[36,38,40,42].map(i=>em(s(head+i))).join(' ')
  // Формат 4 Unicode BMP в поставляемых шрифтах.
  const table=cmap+view.getUint32(cmap+8)
  if(u(table)!==4)throw Error('Проверьте кодировку шрифта Inter.')
  const count=u(table+6)/2
  const index=new Map()
  for(let i=0;i<count;i++){
    const end=table+14+2*i, start=end+2*count+2,delta=start+2*count,range=delta+2*count
    for(let cp=u(start);cp<=u(end)&&cp<65535;cp++){
      let glyph=u(range)?u(range+u(range)+2*(cp-u(start))):cp
      if(!u(range)||glyph)glyph=(glyph+s(delta))&65535
      if(glyph)index.set(cp,glyph)
    }
  }
  const glyph=ch=>index.get(ch.codePointAt(0))||index.get(63)
  const width=gid=>em(u(hmtx+4*Math.min(gid,u(hhea+34)-1)))
  const measure=(text,size)=>Array.from(text).reduce((w,ch)=>w+width(glyph(ch)),0)*size/1000
  return {bytes,box,ascent:em(s(hhea+4)),descent:em(s(hhea+6)),glyph,width,measure,weight}
}

let fonts
export function loadFonts(){
  return fonts??=Promise.all([inter(400),inter(700)]).catch(e=>{fonts=null;throw e})
}

export function asBlob(canvas,type='image/png',quality=.95){
  return new Promise((ok,fail)=>canvas.toBlob(blob=>blob?ok(blob):fail(Error('Не удалось создать файл изображения.')),type,quality))
}

function pdfObjects(){
  const list=[null]
  const reserve=()=>list.push(null)-1
  const set=(id,data)=>{list[id]=data}
  const add=data=>{const id=reserve();set(id,data);return id}
  const stream=(header,data)=>add(new Blob([`<< ${header} /Length ${data.size??data.length} >>\nstream\n`,data,'\nendstream']))
  const build=root=>{
    const chunks=[bin('%PDF-1.7\n%'),new Uint8Array([0xe2,0xe3,0xcf,0xd3,10])]
    let offset=chunks[0].length+5
    let xref=`xref\n0 ${list.length}\n0000000000 65535 f \n`
    for(let i=1;i<list.length;i++){
      const obj=new Blob([`${i} 0 obj\n`,list[i],'\nendobj\n'])
      chunks.push(obj)
      xref+=`${String(offset).padStart(10,'0')} 00000 n \n`
      offset+=obj.size
    }
    chunks.push(xref,`trailer\n<< /Size ${list.length} /Root ${root} 0 R >>\nstartxref\n${offset}\n%%EOF\n`)
    return new Blob(chunks,{type:'application/pdf'})
  }
  return {reserve,set,add,stream,build}
}

function embedFont(pdf,f,used){
  const name=f.weight===700?'Inter-Bold':'Inter-Regular'
  const file=pdf.stream(`/Length1 ${f.bytes.length}`,f.bytes)
  const descriptor=pdf.add(`<< /Type /FontDescriptor /FontName /${name} /Flags 32 /FontBBox [${f.box}] /ItalicAngle 0 /Ascent ${f.ascent} /Descent ${f.descent} /CapHeight 730 /StemV ${f.weight===700?130:85} /FontFile2 ${file} 0 R >>`)
  const maps=[...used].sort((a,b)=>a[0]-b[0])
  const widths=maps.map(([id])=>`${id} [${f.width(id)}]`).join(' ')
  const cid=pdf.add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${descriptor} 0 R /CIDToGIDMap /Identity /W [${widths}] >>`)
  let cmap='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n'
  for(let i=0;i<maps.length;i+=90){
    const part=maps.slice(i,i+90)
    cmap+=part.length+' beginbfchar\n'+part.map(([id,cp])=>`<${hex(id)}> <${hex(cp)}>`).join('\n')+'\nendbfchar\n'
  }
  const toUnicode=pdf.stream('',bin(cmap+'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n'))
  return pdf.add(`<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${toUnicode} 0 R >>`)
}

// Картинки имеют отдельные XObject. Повторяющийся знак компании записывается один раз.
export async function makePDF(pages,faces){
  const pdf=pdfObjects(), root=pdf.reserve(),pagesRef=pdf.reserve(),res=pdf.reserve()
  const used=[new Map(),new Map()],images=new Map(),refs=[]
  for(const page of pages){
    let content=`q\n${n(595.276/W)} 0 0 ${n(841.89/H)} 0 0 cm\n`
    for(const c of page){
      const {x,y,w,h,fill}=c
      if(c.type==='rect'){
        content+=`${rgb(fill)} rg ${n(x)} ${n(H-y-h)} ${n(w)} ${n(h)} re f\n`
      }else if(c.type==='text'){
        const font=c.bold?1:0
        let chars=''
        for(const ch of c.text){
          const id=faces[font].glyph(ch)
          used[font].set(id,ch.codePointAt(0))
          chars+=hex(id)
        }
        content+=`BT /F${font} ${n(c.size)} Tf ${rgb(fill)} rg ${n(x)} ${n(H-y)} Td <${chars}> Tj ET\n`
      }else{
        const img=c.canvas
        if(!images.has(img)){
          const data=await asBlob(img,'image/jpeg',.962)
          const ref=pdf.stream(`/Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Width ${img.width} /Height ${img.height} /Filter /DCTDecode`,data)
          images.set(img,{ref,name:'I'+images.size})
        }
        content+=`q ${n(w)} 0 0 ${n(h)} ${n(x)} ${n(H-y-h)} cm /${images.get(img).name} Do Q\n`
      }
    }
    const body=pdf.stream('',bin(content+'Q'))
    refs.push(pdf.add(`<< /Type /Page /Parent ${pagesRef} 0 R /MediaBox [0 0 595.276 841.89] /Resources ${res} 0 R /Contents ${body} 0 R >>`))
  }
  const fontRefs=faces.map((f,i)=>`/F${i} ${embedFont(pdf,f,used[i])} 0 R`).join(' ')
  const imageRefs=[...images.values()].map(({name,ref})=>`/${name} ${ref} 0 R`).join(' ')
  pdf.set(res,`<< /Font << ${fontRefs} >> /XObject << ${imageRefs} >> >>`)
  pdf.set(pagesRef,`<< /Type /Pages /Count ${refs.length} /Kids [${refs.map(i=>i+' 0 R').join(' ')}] >>`)
  pdf.set(root,`<< /Type /Catalog /Pages ${pagesRef} 0 R /Lang (ru-RU) >>`)
  return pdf.build(root)
}
