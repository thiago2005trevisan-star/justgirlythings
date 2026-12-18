import test from 'node:test'
import assert from 'node:assert/strict'
import {createHandler} from '../server/blog.js'
function fixture(){
 const profiles=new Map(),entries=[],likes=[]
 let count=0
 const store={
 getUid:async(token)=>['alice','bob'].includes(token)?token:null,
 profile:async(uid)=>profiles.get(uid)||null,
 join:async(uid,nick)=>{if([...profiles.values()].some(n=>n.toLowerCase()===nick.toLowerCase()))return null;profiles.set(uid,nick);return nick},
 hasPost:async(id)=>entries.some(e=>e.id===id&&!e.parent),
 create:async(row)=>entries.push({...row,id:'post'+(++count),created:Date.now()}),
 like:async(uid,post,on)=>{let i=likes.findIndex(l=>l.uid===uid&&l.post===post);if(on&&i<0)likes.push({uid,post});if(!on&&i>=0)likes.splice(i,1)},
 remove:async(uid,id)=>{if(!entries.some(e=>e.id===id&&e.uid===uid))return false;for(let i=entries.length-1;i>=0;i--)if(entries[i].id===id||entries[i].parent===id)entries.splice(i,1);for(let i=likes.length-1;i>=0;i--)if(likes[i].post===id)likes.splice(i,1);return true},
 feed:async(uid)=>({rows:entries.map(({uid:owner,...r})=>({...r,nick:profiles.get(owner),mine:uid===owner})),likes:[...new Set(likes.map(l=>l.post))].map(post=>({post,total:likes.filter(l=>l.post===post).length,liked:likes.some(l=>l.post===post&&l.uid===uid)}))})
 }
 const handler=createHandler(()=>store)
 async function call(action,params={},uid=null,gate=true,header=true){
  const headers={...(gate?{cookie:'jgt=yes'}:{}),...(uid?{authorization:'Bearer '+uid}:{}),...(header?{'x-jgt':'blog'}:{})}
  const out={headers:{},setHeader(k,v){this.headers[k]=v},end(raw){this.body=JSON.parse(raw)}}
  await handler({method:'POST',headers,body:{action,...params}},out)
  return out
 }
 return {call}
}
test('autodeclaração precede o feed e a saída limpa o cookie',async()=>{
 const {call}=fixture()
 assert.deepEqual((await call('read',{},null,false)).body,{gate:true})
 const r=await call('yes',{},null,false)
 assert.equal(r.statusCode,200);assert.equal(r.body.rows.length,4)
 assert.match(r.headers['Set-Cookie'],/jgt=yes; Path=\/; HttpOnly/)
 assert.match((await call('exit')).headers['Set-Cookie'],/Max-Age=0/)
 assert.equal((await call('read',{},null,true,false)).statusCode,403)
})
test('não permite mutações anônimas ou com token inválido',async()=>{
 const {call}=fixture()
 assert.equal((await call('post',{title:'x',topic:'Diário',body:'x'})).statusCode,401)
 assert.equal((await call('join',{nick:'Xx'},'fake')).statusCode,401)
 assert.equal((await call('post',{title:'x',topic:'Diário',body:'x'},'alice')).statusCode,403)
})
test('perfil, post, comentário, curtidas e autorização de exclusão',async()=>{
 const {call}=fixture()
 assert.equal((await call('join',{nick:'KeeLee'},'alice')).statusCode,400)
 assert.equal((await call('join',{nick:'Alice'},'alice')).body.nick,'Alice')
 assert.equal((await call('join',{nick:'alice'},'bob')).statusCode,409)
 await call('join',{nick:'Bob'},'bob')
 const r=await call('post',{title:'Meu diário',topic:'Diário',body:'Olá'},'alice')
 const p=r.body.rows.find(e=>e.title==='Meu diário')
 assert.equal(p.mine,true);assert.equal(p.nick,'Alice');assert.equal(p.uid,undefined)
 assert.equal((await call('comment',{id:p.id,body:'Oi!'},'bob')).body.rows.find(e=>e.parent===p.id).nick,'Bob')
 await call('like',{id:p.id,on:true},'bob')
 await call('like',{id:p.id,on:true},'bob')
 assert.equal((await call('read')).body.likes.find(l=>l.post===p.id).total,1)
 assert.equal((await call('delete',{id:p.id},'bob')).statusCode,403)
 assert.equal((await call('delete',{id:'recado'},'alice')).statusCode,403)
 const d=await call('delete',{id:p.id},'alice')
 assert.equal(d.body.rows.length,4);assert.equal(d.body.likes.length,0)
})
test('valida conteúdo, categorias, e destino de comentários e curtidas',async()=>{
 const {call}=fixture()
 await call('join',{nick:'Alice'},'alice')
 assert.equal((await call('post',{title:'',body:'x',topic:'Diário'},'alice')).statusCode,400)
 assert.equal((await call('post',{title:'x',body:'x',topic:'outro'},'alice')).statusCode,400)
 assert.equal((await call('comment',{id:'nada',body:'x'},'alice')).statusCode,404)
 assert.equal((await call('comment',{id:'recado',body:'x'.repeat(801)},'alice')).statusCode,400)
 assert.equal((await call('like',{id:'recado',on:'yes'},'alice')).statusCode,400)
 assert.equal((await call('like',{id:'recado',on:true},'alice')).body.likes[0].total,1)
 assert.equal((await call('like',{id:'recado',on:false},'alice')).body.likes.length,0)
})
