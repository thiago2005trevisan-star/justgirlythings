import {defineConfig,loadEnv} from 'vite'
import react from '@vitejs/plugin-react'
import api from './api/blog.js'
export default defineConfig(({mode})=>{
 const env=loadEnv(mode,process.cwd(),'')
 for(const k of ['VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY','SUPABASE_SECRET_KEY']) if(env[k])process.env[k]=env[k]
 return {plugins:[react(),{name:'jgt-local-api',configureServer(server){
 server.middlewares.use('/api/blog',(req,res)=>{void api(req,res)})
 }}]}
})
