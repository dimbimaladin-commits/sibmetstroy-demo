import {checkFile,checkContacts} from './domain.js'

// Состояние ограничено одной вкладкой до перезагрузки. В DOM данные не вставляются.
const receipts=[]

function payload(data) {
 if(data.resort)return {kind:'resort',selection:data.resort}
 if(!data.plan)return {kind:'modules',model:data.model,package:data.package}
 const {object,length,width,extension:e}=data.plan
 const extension=e?{span:e.span,depth:e.depth,position:e.position,side:e.side}:null
 return {kind:'foundation',plan:{object,length,width,extension}}
}
async function inspect(file){
 if(!file)return undefined
 const bytes=await file.arrayBuffer()
 const v=new Uint8Array(bytes)
 const header=String.fromCharCode(...v.slice(0,12))
 const ext=file.name.split('.').pop().toLowerCase().replace(/^jpeg$/,'jpg')
 const ok={
   jpg:v[0]===255&&v[1]===216&&v[2]===255,
   png:header.startsWith('\x89PNG\r\n\x1a\n'),
   webp:header.startsWith('RIFF')&&header.slice(8)==='WEBP',
   pdf:header.startsWith('%PDF-')
 }
 if(!Object.hasOwn(ok,ext)||!ok[ext])return null
 return v
}
async function findReceipt(key,bytes){
 for(const saved of receipts){
  if(saved.key!==key)continue
  if(!saved.attachment&&!bytes)return saved
  if(!bytes||saved.attachment?.size!==bytes.length)continue
  const previous=new Uint8Array(await saved.attachment.arrayBuffer())
  let i=0
  while(i<bytes.length&&bytes[i]===previous[i])i++
  if(i===bytes.length)return saved
 }
}
export async function saveTest(data,file,signal) {
 const errors=checkContacts(data.contacts)
 const issue=checkFile(file)
 if(issue)errors.file=issue
 if(Object.keys(errors).length)return {ok:false,fields:errors}
 const bytes=await inspect(file)
 if(bytes===null)return {ok:false,fields:{file:'Проверьте содержимое файла или выберите другой.'},message:'Формат файла не совпадает с расширением.'}
 const request=payload(data)
 const key=JSON.stringify([request,data.contacts,data.config,data.budget,data.marks,data.autoPitch])
 const saved=await findReceipt(key,bytes)
 if(saved)return {ok:true,duplicate:true,id:saved.id}
 // Финансовые параметры примера остаются в текущей вкладке.
 if(data.resort){
   const id=crypto.randomUUID()
   if(receipts.length>=10)receipts.shift()
   receipts.push({id,key,attachment:file||null})
   return {ok:true,duplicate:false,id}
 }
 const answer={id:crypto.randomUUID()}
 if(receipts.length>=10)receipts.shift()
 receipts.push({...answer,key,source:data.source,config:data.config,budget:data.budget,marks:data.marks,autoPitch:data.autoPitch,attachment:file||null})
 return {ok:true,duplicate:false,id:answer.id}
}
