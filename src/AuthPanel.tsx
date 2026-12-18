import {useEffect,useState} from 'react'
import {auth} from './auth'
export default function AuthPanel({onSigned}:{onSigned:()=>void}){
 const google=import.meta.env.VITE_AUTH_GOOGLE==='true', emailEnabled=import.meta.env.VITE_AUTH_EMAIL_PASSWORD!=='false'
 const [mode,S]=useState<'login'|'signup'|'reset'>('login'),[busy,B]=useState(false),[msg,M]=useState('')
 useEffect(()=>{M('')},[mode])
 const client=auth; if(!client)return <p role="alert">Configure o Supabase para habilitar o cadastro e o login.</p>
 return <><p>Escolha como deseja entrar. Seu e-mail não aparece no blog.</p>
 {google&&<><button className="pink" disabled={busy} onClick={async()=>{B(true);M('');try{const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/?perfil=1'}});if(error)throw error}catch{M('Não foi possível iniciar o login com Google.');B(false)}}}>Entrar com Google</button>{!emailEnabled&&msg&&<p role="alert">{msg}</p>}</>}
 {!google&&!emailEnabled&&<p role="alert">Nenhum método de entrada configurado.</p>}
 {emailEnabled&&<form onSubmit={async e=>{
 e.preventDefault();B(true);M('')
 const f=new FormData(e.currentTarget),email=String(f.get('email')).trim(),password=String(f.get('password')||'')
 try{
 if(mode==='reset'){
 const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/?recuperar=1'})
 if(error)throw error
 M('Se a conta existir, você receberá um e-mail para redefinir a senha.')
 }else if(mode==='signup'){
 const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:location.origin+'/?perfil=1'}})
 if(error)throw error
 if(data.session)onSigned();else M('Confira sua caixa de entrada e confirme o e-mail para ativar a conta.')
 }else{
 const {error}=await client.auth.signInWithPassword({email,password})
 if(error)throw error
 onSigned()
 }
 }catch(err){const e=err as {code?:string};M(e.code==='invalid_credentials'?'E-mail ou senha incorretos.':e.code==='email_not_confirmed'?'Confirme seu e-mail antes de entrar.':e.code==='over_email_send_rate_limit'?'Aguarde alguns minutos para solicitar outro e-mail.':'Não foi possível concluir. Confira seus dados e tente novamente.')}
 finally{B(false)}
 }}>
 <p>Seu e-mail é usado somente para entrar na conta. Escolha um apelido para aparecer no blog.</p>
 <label>E-mail<input type="email" name="email" required autoComplete="email" /></label>
 {mode!=='reset'&&<label>Senha<input type="password" name="password" required minLength={8} maxLength={72} autoComplete={mode==='signup'?'new-password':'current-password'}/></label>}
 {msg&&<p role="status">{msg}</p>}
 <button type="submit" className="pink" disabled={busy}>{mode==='login'?'Entrar':mode==='signup'?'Criar conta':'Enviar link de recuperação'}</button>
 <div className="auth-links"><button type="button" onClick={()=>S(mode==='login'?'signup':'login')}>{mode==='login'?'Ainda não tem conta? Cadastre-se':'Já tenho conta / voltar'}</button>{mode==='login'&&<button type="button" onClick={()=>S('reset')}>Esqueci a senha</button>}</div>
 </form>}</>
}
export function RecoveryPanel({onDone}:{onDone:()=>void}){
 const [msg,M]=useState(''),[busy,B]=useState(false)
 return <form onSubmit={async e=>{e.preventDefault();B(true);M('');const f=new FormData(e.currentTarget),password=String(f.get('password'));if(password!==f.get('confirm')){M('As senhas precisam coincidir.');B(false);return}try{if(!auth)throw Error();const {error}=await auth.auth.updateUser({password});if(error)throw error;history.replaceState(null,'','/');onDone()}catch{M('Link expirado ou inválido. Solicite uma nova recuperação.')}finally{B(false)}}}>
 <h2>Redefinir senha</h2><label>Nova senha<input name="password" type="password" minLength={8} maxLength={72} required autoComplete="new-password"/></label><label>Repita a senha<input name="confirm" type="password" minLength={8} maxLength={72} required autoComplete="new-password"/></label>{msg&&<p role="alert">{msg}</p>}<button className="pink" disabled={busy}>Salvar senha</button></form>
}
