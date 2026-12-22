// Генератор браузерной выгрузки. Пакет SpreadsheetML создаётся на устройстве,
// без обращения к конвертеру, макросов и внешних связей.
import {categories} from './engine.js'
import {asBlob} from './export-pdf.js'

const declaration='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const schema='http://schemas.openxmlformats.org'
const sheet=schema+'/spreadsheetml/2006/main'
const rel=schema+'/officeDocument/2006/relationships'
const draw=schema+'/drawingml/2006/'
const mime='application/vnd.openxmlformats-officedocument.'
const esc=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const column=i=>String.fromCharCode(65+i)
const tabs=['Сводный расчёт','Материалы','Работы','Раскрой','Параметры проекта','Эскиз с размерами']
const title=r=>r.mode==='fence'?'Забор':r.mode==='canopy'?'Навес':'Забор и навес'
const relationships=entries=>declaration+`<Relationships xmlns="${schema}/package/2006/relationships">${entries.map(([kind,path],i)=>`<Relationship Id="rId${i+1}" Type="${rel}/${kind}" Target="${esc(path)}"/>`).join('')}</Relationships>`

// ZIP32 с методом Store. Снимки уже сжаты до упаковки. Имена частей ASCII.
const crcTable=Uint32Array.from({length:256},(_,c)=>{
  for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)
  return c
})
function packageZip(files){
  const encoder=new TextEncoder(),parts=[],catalog=[]
  let offset=0,size=0
  for(const [path,value] of files){
    const data=typeof value==='string'?encoder.encode(value):value
    const name=encoder.encode(path)
    let crc=-1
    for(const byte of data)crc=crcTable[(crc^byte)&255]^(crc>>>8)
    const head=new DataView(new ArrayBuffer(30)),entry=new DataView(new ArrayBuffer(46))
    head.setUint32(0,0x04034b50,true)
    head.setUint16(4,20,true)
    head.setUint16(12,33,true)
    head.setUint32(14,crc^-1,true)
    head.setUint32(18,data.length,true);head.setUint32(22,data.length,true)
    head.setUint16(26,name.length,true)
    entry.setUint32(0,0x02014b50,true);entry.setUint16(4,20,true)
    new Uint8Array(entry.buffer,6,26).set(new Uint8Array(head.buffer,4))
    entry.setUint32(42,offset,true)
    parts.push(head,name,data);catalog.push(entry,name)
    offset+=30+name.length+data.length;size+=46+name.length
  }
  const end=new DataView(new ArrayBuffer(22))
  end.setUint32(0,0x06054b50,true)
  end.setUint16(8,files.size,true);end.setUint16(10,files.size,true)
  end.setUint32(12,size,true);end.setUint32(16,offset,true)
  return new Blob([...parts,...catalog,end],{type:mime+'spreadsheetml.sheet'})
}

const font=(size,color,bold=false)=>`<font>${bold?'<b/>':''}<sz val="${size}"/><color rgb="FF${color}"/><name val="Inter"/><family val="2"/></font>`
const fill=color=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${color}"/><bgColor indexed="64"/></patternFill></fill>`
const styles=[
  [0,0],[1,0],[2,2],[3,3],[4,4],[0,0,164],[0,0,165],[3,3,165],
  [4,4,165],[5,0],[6,5,165],[6,5,164],[3,3,164],[0,0,0,'center'],[0,0,166]
]
const formatStyle=([f,b,num=0,align=num?'right':'left'])=>
  `<xf numFmtId="${num}" fontId="${f}" fillId="${b}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1" applyNumberFormat="1"><alignment horizontal="${align}" vertical="center" indent="${align==='center'?0:1}" wrapText="1"/></xf>`
const styleDoc=declaration+`<styleSheet xmlns="${sheet}">
<numFmts count="3"><numFmt numFmtId="164" formatCode="#,##0.000"/><numFmt numFmtId="165" formatCode="#,##0.00"/><numFmt numFmtId="166" formatCode="#,##0"/></numFmts>
<fonts count="7">${font(10,'1D232B')}${font(19,'1D232B',true)}${font(10,'FFFFFF',true)}${font(10,'1D232B',true)}${font(12,'B13D0C',true)}${font(10,'52606E')}${font(10,'14629B')}</fonts>
<fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill('1D232B')}${fill('EEF2F5')}${fill('FFF1E9')}${fill('EEF6FB')}</fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="${styles.length}">${styles.map(formatStyle).join('')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`

function cell(v,style=0,span=1,formula=null){return {v,style,span,formula}}
const formula=(f,v,style=6)=>cell(v??'Уточняется',style,1,f)
function xmlCell(ref,{v,style,formula}){
  const numeric=typeof v==='number'&&Number.isFinite(v)
  const head=`<c r="${ref}" s="${style}"`
  if(formula)return head+` t="${numeric?'n':'str'}"><f>${esc(formula)}</f><v>${esc(v)}</v></c>`
  if(numeric)return head+` t="n"><v>${v}</v></c>`
  if(v==null)return head+'/>'
  return head+` t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`
}

function worksheet(widths,freeze=3){
  const rows=[],merges=[],images=[]
  function row(values=[],height=23){
    let i=0,xml=''
    const pos=rows.length+1
    for(const item of values){
      const a=typeof item==='object'&&item!==null?item:cell(item)
      const ref=column(i)+pos
      if(a.span>1)merges.push(`<mergeCell ref="${ref}:${column(i+a.span-1)}${pos}"/>`)
      const space=widths.slice(i,i+a.span).reduce((a,b)=>a+b,0)-4
      const length=String(a.v??'').split('\n').reduce((n,s)=>n+Math.max(1,Math.ceil(s.length/(space*.74))),0)
      height=Math.max(height,Math.min(409,15*length+7))
      xml+=xmlCell(ref,a)
      i+=a.span
    }
    rows.push(`<row r="${pos}" ht="${height}" customHeight="1">${xml}</row>`)
    return pos
  }
  const band=(value,style=3,height=25)=>row([cell(value,style,widths.length)],height)
  const head=values=>row(values.map(t=>cell(t,2)),32)
  function xml(){
    const columns=widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')
    const active=freeze?`<pane ySplit="${freeze}" topLeftCell="A${freeze+1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${freeze+1}" sqref="A${freeze+1}"/>`:''
    return declaration+`<worksheet xmlns="${sheet}" xmlns:r="${rel}">
<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
<dimension ref="A1:${column(widths.length-1)+rows.length}"/>
<sheetViews><sheetView workbookViewId="0" showGridLines="0">${active}</sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="19"/><cols>${columns}</cols><sheetData>${rows.join('')}</sheetData>
${merges.length?`<mergeCells count="${merges.length}">${merges.join('')}</mergeCells>`:''}
<pageMargins left="0.35" right="0.35" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>
${images.length?'<drawing r:id="rId1"/>':''}</worksheet>`
  }
  return {row,band,head,xml,images,next:()=>rows.length+1}
}

function illustration(i,row,w,h,name){
  return `<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="${w*9525}" cy="${h*9525}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${i}" name="${esc(name)}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId${i}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`
}

export async function book(ctx,pictures){
  const {projects,r}=ctx
  const files=new Map()
  files.set('_rels/.rels',relationships([['officeDocument','xl/workbook.xml']]))
  files.set('xl/workbook.xml',declaration+`<workbook xmlns="${sheet}" xmlns:r="${rel}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${tabs.map((name,i)=>`<sheet name="${name}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><calcPr calcId="191029" calcMode="auto" fullCalcOnLoad="1"/></workbook>`)
  files.set('xl/_rels/workbook.xml.rels',relationships([...tabs.map((_,i)=>['worksheet','worksheets/sheet'+(i+1)+'.xml']),['styles','styles.xml']]))
  files.set('xl/styles.xml',styleDoc)
  const overrides=[['workbook.xml','spreadsheetml.sheet.main'],['styles.xml','spreadsheetml.styles'],['drawings/drawing1.xml','drawing']]
  const costs=[10,48,20,20,14,22,23]
  const widths=[[57,35,32],costs,costs,[31,57,38,27],[52,76],[39,39,39,39]]
  const status='Предварительный расчёт'
  const sheets=tabs.map((name,i)=>{
    const sheet=worksheet(widths[i],i===5?0:3)
    sheet.band(name+'   /   '+title(r),1,38)
    sheet.band(`СибМеталлСтрой    ·    № ${ctx.number}    ·    ${ctx.date}    ·    ${status}`,r.test?4:9,28)
    return sheet
  })
  const [summary,materials,works,cut,parameters,sketch]=sheets
  const groups=[]
  const missing=r.test?'По запросу':'Уточняется'
  // Проверяем полноту на каждом уровне. Если удалить объём или цену,
  // текст «По запросу» должен дойти от строки до сводного расчёта.
  // Отдельная цена не нужна только для строк, входящих в комплект.
  const aggregate=(range,count,value,style)=>count?
    formula(`IF(COUNT(${range})=${count},ROUND(SUM(${range}),2),"${missing}")`,value??missing,style):
    cell('Включено',style)
  const limited=r.total==null||r.exclusions.length>0
  for(const [i,t] of [[1,materials],[2,works]]){
    t.head(['№','Наименование','Чистый расход','К закупке','Ед. изм.','Цена, руб.','Сумма, руб.'])
    const subtotalRefs=[]
    for(let cat=i===1?0:4;cat<(i===1?4:8);cat++){
      const rows=r.rows.map((v,j)=>({...v,id:j+1})).filter(v=>v.cat===cat)
      if(!rows.length)continue
      t.band(categories[cat])
      const first=t.next()
      for(const row of rows){
        const n=t.next()
        const amount=`IF(AND(ISNUMBER(D${n}),D${n}>0,ISNUMBER(F${n}),F${n}>0),ROUND(D${n}*F${n},2),"${missing}")`
        const included=r.test&&row.included
        const prices=included?[cell('Включено',9),cell('Включено',9)]:[cell(row.price,10),formula(amount,row.sum??missing)]
        t.row([cell(row.id,13),row.name,cell(row.net,row.net%1?5:14),cell(row.buy,row.buy==null&&!included?11:row.buy%1?5:14),cell(row.unit,13),...prices])
      }
      const count=rows.filter(row=>!(r.test&&row.included)).length
      const sub=t.row([cell('Итого  /  '+categories[cat],3,6),aggregate('G'+first+':G'+(t.next()-1),count,r.totals[cat],7)],28)
      subtotalRefs.push('G'+sub)
      groups.push({cat,ref:`'${tabs[i]}'!G${sub}`,sheet:i,covered:count===0})
    }
    if(!subtotalRefs.length)t.band('В этой комплектации нет выбранных позиций.',9)
    else{
      const totals=groups.filter(g=>g.sheet===i&&!g.covered).map(g=>r.totals[g.cat])
      const subtotal=totals.every(Number.isFinite)?totals.reduce((s,n)=>s+Math.round(n*100),0)/100:null
      t.row([cell(limited?'По известным позициям листа, руб.':'Всего по листу, руб.',4,6),aggregate(subtotalRefs.join(','),totals.length,subtotal,8)],32)
      t.band(r.test?'В голубых ячейках можно уточнить ставки и объёмы. Сумма пересчитается автоматически.':'Голубые ячейки можно заполнить вручную. Итог появится, когда известны все объёмы закупки и цены.',9)
    }
  }
  summary.head(['Категория','Раздел','Сумма, руб.'])
  const start=summary.next()
  for(const g of groups){
    summary.row([categories[g.cat],tabs[g.sheet],formula(g.ref,g.covered?'Включено':r.totals[g.cat]??missing)])
  }
  const caption=r.review.length?'Стоимость требует уточнения':
    r.exclusions.length?'По известным позициям, руб. · '+r.exclusions.join(' · '):'Ориентировочная стоимость, руб.'
  const count=groups.filter(g=>!g.covered).length
  // Уточнение конструкции нельзя заменить ручным вводом ставок в файле.
  const amount=r.review.length?cell(missing,8):aggregate('C'+start+':C'+(summary.next()-1),count,r.total,8)
  const total=summary.row([cell(caption,4,2),amount],33)
  if(r.mode!=='both'){
    const fence=r.mode==='fence',extent=fence?r.geo.perimeter:r.geo.area
    const basis=summary.row([cell(fence?'Протяжённость ограждения, м':'Площадь в плане, м²',3,2),cell(extent,12)])
    summary.row([cell(fence?'Стоимость погонного метра, руб.':'Стоимость квадратного метра, руб.',3,2),formula(`IF(AND(ISNUMBER(C${total}),C${basis}>0),ROUND(C${total}/C${basis},2),"${missing}")`,r.unitPrice??missing,7)])
  }else if(r.rows.some(row=>row.key==='delivery'))summary.band('Доставка учтена один раз для обоих объектов.',9)
  if(r.review.length)summary.band([...r.review,...r.exclusions].join(' · '),9)
  if(r.test){
    if(!r.review.length)summary.band('Допущения приведены на листе «Параметры проекта».',9)
    if(r.rows.some(row=>row.included))summary.band('Строки с пометкой «Включено» входят в состав комплекта навеса.',9)
  }
  summary.band('Основные характеристики',2)
  for(const project of projects){
    if(projects.length>1)summary.band(title(project))
    for(const [k,v] of project.stats)summary.row([k,cell(v,0,2)])
  }
  summary.band('Расчёт предварительный. Перед изготовлением нужны замеры и проверка специалиста.',9)
  summary.band('Барнаул    ·    +7 995 908-05-59    ·    sibmetall122@mail.ru',3)
  cut.head(['Материал','Детали','Заготовки','Остаток'])
  for(const row of r.cuts)cut.row([row.name,row.parts,row.stock,row.waste])
  if(!r.cuts.length)cut.band('Для раскроя требуются исходные размеры заготовок и деталей.',9)
  parameters.head(['Параметр','Значение'])
  for(const [k,v] of r.params)parameters.row([k,v])
  if(r.warnings.length)parameters.band('Уточнить перед заказом',2)
  for(const warning of r.warnings)parameters.band(warning,9)
  const media=[]
  for(const [i,views] of pictures.entries()){
    const v=projects[i]
    const sectionNames=['Модель 3D','План','Фасад',v.mode==='fence'?'Секция':'Вид сбоку']
    for(const [j,c] of views.entries()){
      const id=media.length+1
      const name=title(v)+'  /  '+sectionNames[j]
      const path=`media/image${id}.${j===0?'jpeg':'png'}`
      const file=await asBlob(c,j===0?'image/jpeg':'image/png')
      files.set('xl/'+path,new Uint8Array(await file.arrayBuffer()))
      media.push(['image','../'+path])
      const top=sketch.band(name+'    ·    Предварительный эскиз',2)
      const w=884,h=Math.round(w*c.height/c.width)
      sketch.images.push(illustration(id,top,w,h,name))
      for(let k=0;k<Math.ceil((h+12)/28);k++)sketch.row([],21)
      c.width=1
    }
  }
  files.set('xl/drawings/drawing1.xml',declaration+`<xdr:wsDr xmlns:xdr="${draw}spreadsheetDrawing" xmlns:a="${draw}main" xmlns:r="${rel}">${sketch.images.join('')}</xdr:wsDr>`)
  files.set('xl/drawings/_rels/drawing1.xml.rels',relationships(media))
  files.set('xl/worksheets/_rels/sheet6.xml.rels',relationships([['drawing','../drawings/drawing1.xml']]))
  sheets.forEach((s,i)=>{
    const path=`worksheets/sheet${i+1}.xml`
    files.set('xl/'+path,s.xml())
    overrides.push([path,'spreadsheetml.worksheet'])
  })
  files.set('[Content_Types].xml',declaration+`<Types xmlns="${schema}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/>${overrides.map(([path,type])=>`<Override PartName="/xl/${path}" ContentType="${mime+type}+xml"/>`).join('')}</Types>`)
  return packageZip(files)
}
