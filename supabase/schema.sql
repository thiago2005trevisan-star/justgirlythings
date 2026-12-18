-- Execute uma única vez no SQL Editor de um projeto novo do Supabase.
-- As tabelas são privadas; todas as ações passam pela função Vercel.
begin;
create table if not exists public.members (
  uid uuid primary key references auth.users(id) on delete cascade,
  nick text not null check (char_length(nick) between 2 and 24)
);
create unique index if not exists members_nick_lower on public.members (lower(nick));
create table if not exists public.entries (
  id text primary key default gen_random_uuid()::text,
  uid uuid not null references public.members(uid) on delete cascade,
  parent text,
  title text,
  topic text,
  body text not null check (char_length(body) between 1 and 6000),
  created bigint not null default (extract(epoch from clock_timestamp())*1000)::bigint,
  check ( (parent is null and title is not null and char_length(title) between 1 and 100 and topic is not null and topic in ('Cartas','Moda','Receitas','Diário')) or (parent is not null and title is null and topic is null and char_length(body)<=800) )
);
create index if not exists entries_parent on public.entries(parent);
create index if not exists entries_uid on public.entries(uid);
create table if not exists public.likes (
  uid uuid not null references public.members(uid) on delete cascade,
  post text not null,
  primary key (uid,post)
);
create index if not exists likes_post on public.likes(post);
alter table public.members enable row level security;
alter table public.entries enable row level security;
alter table public.likes enable row level security;
revoke all on public.members, public.entries, public.likes from anon, authenticated;
grant select,insert,update,delete on public.members, public.entries, public.likes to service_role;

-- A exclusão do post e das suas interações ocorre atomicamente.
create or replace function public.jgt_delete_entry(p_uid uuid,p_id text)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  if not exists(select 1 from public.entries where uid=p_uid and id=p_id) then return false; end if;
  delete from public.likes where post=p_id;
  delete from public.entries where parent=p_id;
  delete from public.entries where uid=p_uid and id=p_id;
  return true;
end;
$$;
revoke execute on function public.jgt_delete_entry(uuid,text) from public,anon,authenticated;
grant execute on function public.jgt_delete_entry(uuid,text) to service_role;
-- A função gera somente os dados públicos do blog e não revela identificadores de contas.
create or replace function public.jgt_feed(p_uid uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
select jsonb_build_object(
  'rows',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'nick',m.nick,'parent',e.parent,'title',e.title,'topic',e.topic,'body',e.body,'created',e.created,'mine',coalesce(e.uid=p_uid,false)) order by e.created desc)
       from public.entries e join public.members m on e.uid=m.uid),'[]'::jsonb),
  'likes',coalesce((select jsonb_agg(jsonb_build_object('post',l.post,'total',l.total,'liked',l.liked))
       from (select post,count(*) as total,coalesce(bool_or(uid=p_uid),false) as liked from public.likes group by post) l),'[]'::jsonb)
);
$$;
revoke execute on function public.jgt_feed(uuid) from public,anon,authenticated;
grant execute on function public.jgt_feed(uuid) to service_role;
commit;
