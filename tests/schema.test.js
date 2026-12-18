import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
test('schema PostgreSQL, privilégios e operações reais',async()=>{
 const pg=new PGlite()
 const uid='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002'
 try{
 await pg.exec("create schema auth; create table auth.users(id uuid primary key); create role anon; create role authenticated; create role service_role bypassrls; grant usage on schema public to anon,authenticated,service_role;")
 await pg.exec(await readFile(new URL('../supabase/schema.sql',import.meta.url),'utf8'))
 await pg.query('insert into auth.users values ($1),($2)',[uid,other])
 await pg.query('insert into public.members values ($1,$2),($3,$4)',[uid,'Alice',other,'Bob'])
 await assert.rejects(pg.query('insert into public.members values ($1,$2)',[other,'alice']))
 await pg.exec('set role anon')
 await assert.rejects(pg.query('select * from public.entries'))
 await assert.rejects(pg.query('select public.jgt_feed(null)'))
 await pg.exec('reset role; set role service_role')
 const post=(await pg.query("insert into public.entries (uid,title,topic,body) values ($1,'Diário','Diário','Olá') returning id",[uid])).rows[0].id
 await pg.query('insert into public.entries (uid,parent,body) values ($1,$2,$3)',[other,post,'Oi'])
 await pg.query('insert into public.likes values ($1,$2)',[other,post])
 let feed=(await pg.query('select public.jgt_feed($1) as data',[other])).rows[0].data
 assert.equal(feed.rows.length,2);assert.equal(feed.rows.find(r=>r.id===post).mine,false)
 assert.equal(feed.rows.find(r=>r.parent===post).mine,true)
 assert.equal(feed.likes[0].total,1);assert.equal(feed.likes[0].liked,true)
 assert.equal((await pg.query('select public.jgt_delete_entry($1,$2) as ok',[other,post])).rows[0].ok,false)
 assert.equal((await pg.query('select public.jgt_delete_entry($1,$2) as ok',[uid,post])).rows[0].ok,true)
 feed=(await pg.query('select public.jgt_feed($1) as data',[other])).rows[0].data
 assert.deepEqual(feed,{rows:[],likes:[]})
 }finally{await pg.close()}
})
