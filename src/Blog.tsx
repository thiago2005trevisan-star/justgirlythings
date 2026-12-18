'use client'
import {useState,useEffect} from 'react'
import {auth} from './auth'
import AuthPanel,{RecoveryPanel} from './AuthPanel'
import {Heart,MessageCircle,PenLine,UserRound,X,Minus,Square,LockKeyhole,Search,Trash2} from 'lucide-react'
const topics=['Tudo','Diário','Moda','Receitas','Cartas']
type Entry={id:string,nick:string,parent?:string,title:string,topic:string,body:string,created:number,mine?:number}
type Data={rows:Entry[],signed:boolean,nick:string,likes:{post:string,total:number,liked:number}[]}
export default function Blog(){
 const [recovery,Recover]=useState(location.search.includes('recuperar=1'))
 const [d,set]=useState<Data>(),[mode,M]=useState(''),[msg,E]=useState(''),[busy,B]=useState(false),[filter,F]=useState('Tudo'),[query,Q]=useState(''),[small,S]=useState(false),[big,G]=useState(false)
 async function call(action:string,params={},next=''){
 B(true);E('')
 try{
 const session=(await auth?.auth.getSession())?.data.session
 const r=await fetch('/api/blog',{method:'POST',headers:{'Content-Type':'application/json','x-jgt':'blog',...(session?{Authorization:'Bearer '+session.access_token}:{})},body:JSON.stringify({action,...params})})
 const v=await r.json() as Data & {gate?:boolean,error?:string}
 if(v.error)return E(v.error)
 if(v.gate||action==='exit'){set(undefined);M('');return}
 set(v);M(next);return true
 }catch{E('Não foi possível conectar. Tente novamente.')}finally{B(false)}
 }
 useEffect(()=>{const profile=location.search.includes('perfil=1');call('read',{},profile?'perfil':'');if(profile)history.replaceState(null,'','/');const subscription=auth?.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY')Recover(true)}).data.subscription;return ()=>subscription?.unsubscribe()},[])
 const go=(m:string)=>{E('');M(m);window.scrollTo(0,0)}
 const exit=()=>{S(false);G(false);Q('');F('Tudo');if(d)call('exit');else go(mode==='no'?'':'no')}
 const logo=<h1>Just Girly<br/><span>Things</span></h1>
 const error=msg&&<p role="alert">{msg}</p>
 const del=(p:Entry)=>p.mine?<button aria-label="Apagar" disabled={busy} onClick={()=>confirm('Apagar definitivamente?')&&call('delete',{id:p.id},p.parent||'')}><Trash2 size={16}/></button>:null
 if(recovery)return <main><section className="window"><header>♡ JGT.exe</header><div className="invite"><RecoveryPanel onDone={()=>{Recover(false);call('read',{},'perfil')}}/></div></section></main>
 return <main className={d?'inside':''}><section className={'window '+(big?'big':'')+(small?' small':'')}>
 <header><button onClick={()=>small?S(false):go('')}><img src="/favicon.svg" width="21" alt=""/> JGT.exe</button><div><button aria-label="Minimizar" onClick={()=>S(!small)}><Minus/></button><button aria-label="Alternar tamanho" onClick={()=>{G(!big);S(false)}}><Square size={14}/></button><button aria-label="Fechar" onClick={exit}><X/></button></div></header>
 {!small&&(!d?<div className="gate"><div className="art" role="img" aria-label="Garota de cabelo rosa ao telefone, ao lado de um computador retrô"/><div className="invite">
 <div className="spark">✦　♡　✦</div>{logo}
 <div className="tag">De garotas para garotas</div>
 <div className="divider">♥</div>
 {mode==='no'?<><h2>Acesso reservado</h2><p>Este espaço é exclusivo para mulheres.</p><button className="pink" onClick={()=>go('')}>Voltar à entrada</button></>:<>
 <h2>Você é mulher?</h2><p>Este blog é exclusivo para mulheres.</p>
 <button className="pink" disabled={busy} onClick={()=>call('yes')}><Heart fill="white" size={19}/> Sim, quero entrar</button>
 <button className="no" onClick={()=>go('no')}>Não sou</button></>}{error}
 </div></div>:<>
 <nav><button className="brand" onClick={()=>{go('');Q('');F('Tudo')}}>JGT ♡</button><button onClick={()=>go('')}>Blog</button><button onClick={()=>go('perfil')}><UserRound/>{d.nick||'Criar conta'}</button><button className="pink" onClick={()=>go(d.nick?'novo':'perfil')}><PenLine/> Escrever</button></nav>
 <div className="feed"><aside><div className="art"/><h2>Just Girly Things</h2><p>“Eu sabia que você ia voltar.”</p><i>Com amor, KeeLee ♡</i><hr/><button onClick={exit}><LockKeyhole/> Fechar o blog</button></aside>
 <div className="content">{error}
 {mode==='perfil'||mode==='novo'?<article><button onClick={()=>go('')}>‹ Voltar ao blog</button>
 {mode==='novo'?<form onSubmit={e=>{e.preventDefault();call('post',Object.fromEntries(new FormData(e.currentTarget)));Q('');F('Tudo')}}><h2>Novo post</h2><label>Título<input name="title" required maxLength={100}/></label><label>Categoria<select name="topic">{topics.slice(1).map(t=><option key={t}>{t}</option>)}</select></label><label>Texto<textarea rows={10} required name="body" maxLength={6000}/></label><p>Seu texto ficará visível para as leitoras do blog.</p><button className="pink" disabled={busy}>Publicar</button></form>:<>
 <h2>{d.nick?'@'+d.nick:'Crie sua conta no JGT'}</h2>
 {!d.signed?<AuthPanel onSigned={()=>{call('read',{},'perfil')}}/>:<>
 {!d.nick?<form onSubmit={e=>{e.preventDefault();call('join',Object.fromEntries(new FormData(e.currentTarget)))}}><label>Apelido público<input name="nick" required maxLength={24} minLength={2}/></label><p>Use o nome da sua personagem. Evite dados pessoais.</p><button disabled={busy} className="pink">Criar perfil</button></form>:<><h3>Meus posts</h3>{d.rows.filter(p=>p.mine&&!p.parent).map(p=><p key={p.id}><button onClick={()=>go(p.id)}>{p.title}</button></p>)}<p>{d.likes.filter(l=>l.liked).length} curtidas dadas</p></>}
 <p><button disabled={busy} onClick={async()=>{const r=await auth?.auth.signOut();if(r?.error)E("Não foi possível sair. Tente novamente.");else call("read",{},"perfil")}}>Sair da conta</button></p></>}</>}
 </article>:<>
 {!mode?<><div className="search"><Search/><input placeholder="Buscar no blog" aria-label="Buscar no blog" value={query} onChange={e=>Q(e.target.value)}/></div><div className="tabs">{topics.map(t=><button key={t} aria-pressed={filter===t} onClick={()=>F(t)}>{t}</button>)}</div></>:<button onClick={()=>go('')}>‹ Voltar ao blog</button>}
 {d.rows.filter(p=>!p.parent&&(mode?p.id===mode:(filter==='Tudo'||filter===p.topic)&&[p.nick,p.title,p.body].join(' ').toLowerCase().includes(query.trim().toLowerCase()))).map(p=>{
 const l=d.likes.find(a=>a.post===p.id),comments=d.rows.filter(c=>c.parent===p.id)
 return <article key={p.id}><small>{p.topic}　♡　{new Date(p.created).toLocaleDateString('pt-BR')}</small><h2><button onClick={()=>go(p.id)}>{p.title}</button></h2><b>por {p.nick}</b><p className="text">{mode?p.body:p.body.split('\n')[0]}</p>
 <div className="actions"><button aria-label="Curtir" disabled={busy} onClick={()=>d.nick?call('like',{id:p.id,on:!l?.liked},mode):go('perfil')}><Heart fill={l?.liked?'currentColor':'none'}/>{l?.total||0}</button><button aria-label="Comentários" onClick={()=>go(p.id)}><MessageCircle/>{comments.length}</button>{del(p)}{!mode&&<button onClick={()=>go(p.id)}>Ler post</button>}</div>
 {mode&&<><hr/><h3>Comentários</h3>{comments.reverse().map(c=><div key={c.id}><b>{c.nick}</b> {del(c)}<p className="text">{c.body}</p></div>)}{d.nick?<form onSubmit={e=>{e.preventDefault();const f=e.currentTarget;call('comment',{id:p.id,body:new FormData(f).get('body')},p.id).then(ok=>{if(ok)f.reset()})}}><textarea required name="body" maxLength={800} placeholder="Escreva um comentário…"/><button className="pink" disabled={busy}>Comentar</button></form>:<button onClick={()=>go('perfil')}>Entre para comentar</button>}</>}</article>})}
 <p className="empty">Nenhum post encontrado.</p></>}</div></div></>)}</section>
 {!small&&<footer>JGT ♡ Site Oreagon · Ficção de RP · <a href="https://scp-wiki.wikidot.com/scp-4319">SCP-4319</a> · <a href="https://scp-wiki.wikidot.com/just-girly-things-hub">JGT Hub</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a></footer>}</main>
}
