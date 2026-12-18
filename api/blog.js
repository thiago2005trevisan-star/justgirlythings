import {createHandler} from '../server/blog.js'
import {makeSupabaseStore} from '../server/supabase.js'
export default createHandler(makeSupabaseStore)
