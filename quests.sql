create table rpg_personal.quests (
  owner_hash text references rpg_personal.tracker(key_hash) on delete cascade,
  id text check(id ~ '^[A-Za-z0-9_-]{1,120}$'),
  version integer not null,
  data jsonb not null,
  updated timestamptz not null default now(),
  primary key(owner_hash,id)
);
alter table rpg_personal.quests enable row level security;
revoke all on rpg_personal.quests from public, anon, authenticated, service_role;

-- Expected version 0 creates a quest. Further calls merge changes into an active quest.
create function rpg_personal.set_quest(qid text, expected integer, patch jsonb,
  target_hash text default null)
returns integer language plpgsql security invoker set search_path='' as $$
declare k text:=target_hash; old_data jsonb; d jsonb; v integer; field text; fields text[];
begin
  if current_user <> 'postgres' then raise insufficient_privilege; end if;
  if k is null then select key_hash into strict k from rpg_personal.tracker; end if;
  perform 1 from rpg_personal.tracker where key_hash=k for update;
  if not found then raise exception 'unknown tracker'; end if;
  select version,data into v,old_data from rpg_personal.quests where owner_hash=k and id=qid;
  if expected is distinct from coalesce(v,0) then raise exception 'quest version conflict'; end if;
  if old_data->>'status' <> 'aktiv' then raise exception 'quest already closed'; end if;
  if jsonb_typeof(patch) is distinct from 'object' or patch='{}' or octet_length(patch::text)>16000
    then raise exception 'invalid patch'; end if;
  d:=coalesce(old_data,'{"status":"aktiv","punkte":0}'::jsonb)||patch;
  if (v is null and d->>'status' is distinct from 'aktiv')
    or d->>'status' not in ('aktiv','abgeschlossen','gescheitert','abgebrochen')
    or jsonb_typeof(d->'punkte') is distinct from 'number'
    or (d->>'punkte') !~ '^[0-9]{1,5}$|^100000$'
    then raise exception 'invalid status or points'; end if;
  fields:=array['name','beschreibung','rang','gefahr','belohnung','status','art'];
  if d->>'art'='kampf' then
    fields:=fields||array['gegner'];
    if jsonb_typeof(d->'werte') is distinct from 'array' or jsonb_array_length(d->'werte')<>7
      or exists(select from jsonb_array_elements(d->'werte') e where jsonb_typeof(e)<>'number' or e::text !~ '^[0-9]{1,7}$')
      then raise exception 'expected six stats and mana'; end if;
  elsif d->>'art'='sammeln' then
    fields:=fields||array['ziel','bedingung'];
  else raise exception 'invalid quest type'; end if;
  foreach field in array fields loop
    if jsonb_typeof(d->field) is distinct from 'string' or btrim(d->>field)=''
      or length(d->>field)> (case when field='beschreibung' then 4000 when field='name' then 120 else 500 end)
      then raise exception 'invalid field %',field; end if;
  end loop;
  if (d-fields-'punkte'-case when d->>'art'='kampf' then 'werte' else 'punkte' end)<>'{}'::jsonb
    then raise exception 'unknown field'; end if;
  if exists(select from rpg_personal.stat_packages where owner_hash=k and quest=qid)
    then raise exception 'quest already rewarded'; end if;
  insert into rpg_personal.quests(owner_hash,id,version,data) values(k,qid,expected+1,d)
    on conflict(owner_hash,id) do update set version=excluded.version,data=excluded.data,updated=now();
  if d->>'status'='abgeschlossen' and (d->>'punkte')::integer>0 then
    if not rpg_personal.grant_package(qid,d->>'name',(d->>'punkte')::integer,k)
      then raise exception 'duplicate reward'; end if;
  else
    update rpg_personal.tracker set revision=revision+1,updated=now() where key_hash=k;
  end if;
  return expected+1;
end $$;
revoke all on function rpg_personal.set_quest(text,integer,jsonb,text) from public,anon,authenticated,service_role;

create function public.rpg_journal(access_code text, known bigint, replacement jsonb default null,
  quest_id text default null, stat integer default null, amount integer default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  result:=public.rpg_inventory(access_code,known,replacement,quest_id,stat,amount);
  if result->'state'<>'null'::jsonb then
    result:=result||jsonb_build_object('quests',coalesce((
      select jsonb_agg(data||jsonb_build_object('id',id,'version',version) order by updated desc,id)
      from rpg_personal.quests where owner_hash=encode(sha256(convert_to(access_code,'UTF8')),'hex')
    ),'[]'::jsonb));
  end if;
  return result;
end $$;
revoke all on function public.rpg_journal(text,bigint,jsonb,text,integer,integer) from public,anon,authenticated,service_role;
grant execute on function public.rpg_journal(text,bigint,jsonb,text,integer,integer) to anon;

-- Leave standalone rewards untouched. Managed quests pay only on successful completion.
create function rpg_personal.check_quest_reward() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if exists(select from rpg_personal.quests where owner_hash=new.owner_hash and id=new.quest
    and (data->>'status'<>'abgeschlossen' or (data->>'punkte')::integer<>new.points))
  then raise exception 'reward does not match completed quest'; end if;
  return new;
end $$;
revoke all on function rpg_personal.check_quest_reward() from public,anon,authenticated,service_role;
create trigger check_quest_reward before insert on rpg_personal.stat_packages
  for each row execute function rpg_personal.check_quest_reward();
