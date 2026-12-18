import {createClient} from '@supabase/supabase-js'
const unwrap=({data,error})=>{if(error)throw error;return data}
export function makeSupabaseStore(){
 const url=process.env.VITE_SUPABASE_URL
 const key=process.env.SUPABASE_SECRET_KEY
 const publicKey=process.env.VITE_SUPABASE_PUBLISHABLE_KEY
 if(!url||!key||!publicKey)throw Error('Supabase setup missing')
 const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}
 const db=createClient(url,key,opts)
 const auth=createClient(url,publicKey,opts)
 const store={
  async getUid(jwt){
   const {data,error}=await auth.auth.getUser(jwt)
   if(error)return null
   return data.user?.id||null
  },
  async profile(uid){return unwrap(await db.from('members').select('nick').eq('uid',uid).maybeSingle())?.nick||null},
  async join(uid,nick){
   const {error}=await db.from('members').insert({uid,nick})
   if(error&&error.code!=='23505')throw error
   return store.profile(uid)
  },
  async hasPost(id){return !!unwrap(await db.from('entries').select('id').eq('id',id).is('parent',null).maybeSingle())},
  async create(row){unwrap(await db.from('entries').insert(row))},
  async like(uid,post,on){
   if(on)unwrap(await db.from('likes').upsert({uid,post},{onConflict:'uid,post',ignoreDuplicates:true}))
   else unwrap(await db.from('likes').delete().eq('uid',uid).eq('post',post))
  },
  async remove(uid,id){return unwrap(await db.rpc('jgt_delete_entry',{p_uid:uid,p_id:id}))},
  async feed(uid){return unwrap(await db.rpc('jgt_feed',{p_uid:uid}))}
 }
 return store
}
