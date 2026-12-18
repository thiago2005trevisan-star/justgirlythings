import {stories} from './stories.js'
const actions=new Set(['yes','read','exit','join','post','comment','like','delete'])
const topics=new Set(['Cartas','Moda','Receitas','Diário'])
const str=v=>typeof v==='string'?v.trim():''
const validId=v=>typeof v==='string'&&v.length>0&&v.length<=80
const gate=req=>/(^|; *)jgt=yes(;|$)/.test(req.headers.cookie||'')
async function bodyOf(req){
 if(req.body!==undefined)return typeof req.body==='string'?JSON.parse(req.body):req.body
 let size=0,body=''
 for await(const chunk of req){size+=chunk.length;if(size>32768)throw Error('Request too large');body+=chunk}
 return JSON.parse(body)
}
function secure(req){return process.env.NODE_ENV==='production'||req.headers['x-forwarded-proto']==='https'||req.socket?.encrypted}
export function createHandler(makeStore){
 return async function handler(req,res){
  function send(status,data,cookie){
   res.statusCode=status
   res.setHeader('Content-Type','application/json; charset=utf-8')
   res.setHeader('Cache-Control','private, no-store')
   if(cookie)res.setHeader('Set-Cookie','jgt='+cookie+'; Path=/; HttpOnly; SameSite=Lax'+(secure(req)?'; Secure':''))
   res.end(JSON.stringify(data))
  }
  const fail=(msg,status=400)=>send(status,{error:msg})
  if(req.method!=='POST'||req.headers['x-jgt']!=='blog')return fail('Solicitação inválida.',403)
  try {
   const input=await bodyOf(req)
   if(!input||typeof input!=='object'||Array.isArray(input)||!actions.has(input.action))return fail('Ação inválida.')
   const {action,id}=input
   if(action==='exit')return send(200,{},'no; Max-Age=0')
   if(action!=='yes'&&!gate(req))return send(200,{gate:true})
   const store=makeStore()
   const token=req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1]
   const uid=token?await store.getUid(token):null
   let nick=uid?await store.profile(uid):null
   if(!['yes','read'].includes(action)){
    if(!uid)return fail('Entre novamente para continuar.',401)
    if(action==='join'){
     const n=str(input.nick)
     if(!/^[\p{L}\d_.-]{2,24}$/u.test(n)||/^(keelee(?:[_.-]?auburn)?|jess(?:[_.-]?landons)?|jgt)$/i.test(n))return fail('Use de 2 a 24 letras, números, pontos, traços ou _. Escolha um nome próprio.')
     if(!nick){
      nick=await store.join(uid,n)
      if(!nick)return fail('Esse apelido já tem dona. Tente outro.',409)
     }
    }else{
     if(!nick)return fail('Crie seu perfil primeiro.',403)
     if(action==='delete'){
      if(!validId(id)||!await store.remove(uid,id))return fail('Publicação indisponível ou sem permissão.',403)
     }else{
      if(action!=='post'&&(!validId(id)||!stories.some(p=>p.id===id)&&!await store.hasPost(id)))return fail('Post indisponível.',404)
      if(action==='like'){
       if(typeof input.on!=='boolean')return fail('Ação inválida.')
       await store.like(uid,id,input.on)
      } else {
       const body=str(input.body),title=str(input.title),topic=str(input.topic),post=action==='post'
       if(!body||body.length>(post?6000:800)||post&&(!title||title.length>100||!topics.has(topic)))return fail('Confira o texto e o título.')
       await store.create({uid,parent:post?null:id,title:post?title:null,topic:post?topic:null,body})
      }
     }
    }
   }
   const data=await store.feed(uid)
   return send(200,{signed:!!uid,nick,rows:[...data.rows,...stories].sort((a,b)=>b.created-a.created),likes:data.likes},action==='yes'?'yes':null)
  } catch(e){
   console.error('JGT backend error:',e?.code||e?.name||'unknown')
   return fail('Não foi possível conectar. Confira a configuração do banco de dados ou tente novamente.',503)
  }
 }
}
