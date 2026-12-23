-- Single-player tracker. Only postgres may issue rewards.
create table rpg_personal.stat_packages (
  owner_hash text not null references rpg_personal.tracker(key_hash) on delete cascade,
  quest text not null check(length(quest) between 1 and 120),
  name text not null check(length(name) between 1 and 120),
  points integer not null check(points between 1 and 100000),
  spent integer[] not null default array[0,0,0,0,0,0],
  created timestamptz not null default now(),
  primary key(owner_hash,quest),
  check(array_length(spent,1)=6 and 0 <= all(spent)
    and spent[1]+spent[2]+spent[3]+spent[4]+spent[5]+spent[6] <= points)
);
alter table rpg_personal.stat_packages enable row level security;
revoke all on rpg_personal.stat_packages from public,anon,authenticated,service_role;

create function rpg_personal.grant_package(quest_id text, package_name text, amount integer,
  target_hash text default null)
returns boolean language plpgsql security invoker set search_path='' as $$
declare k text := target_hash;
begin
  if current_user <> 'postgres' then raise insufficient_privilege; end if;
  if k is null then
    select key_hash into strict k from rpg_personal.tracker;
  end if;
  perform 1 from rpg_personal.tracker where key_hash=k for update;
  insert into rpg_personal.stat_packages(owner_hash,quest,name,points)
    values(k,btrim(quest_id),btrim(package_name),amount)
    on conflict(owner_hash,quest) do nothing;
  if not found then return false; end if;
  update rpg_personal.tracker set revision=revision+1,updated=now() where key_hash=k;
  return true;
end $$;
revoke all on function rpg_personal.grant_package(text,text,integer,text)
  from public,anon,authenticated,service_role;
grant execute on function rpg_personal.grant_package(text,text,integer,text) to postgres;

-- One transaction and one revision for game state and packages.
create function public.rpg_inventory(access_code text, known bigint, replacement jsonb default null,
  quest_id text default null, stat integer default null, amount integer default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare k text; v bigint; result jsonb;
begin
  if access_code is null or length(access_code)<>43 then raise exception 'invalid access'; end if;
  k:=encode(sha256(convert_to(access_code,'UTF8')),'hex');
  select revision into v from rpg_personal.tracker where key_hash=k for update;
  if not found then raise exception 'invalid access'; end if;
  if quest_id is not null or stat is not null or amount is not null then
    if known is distinct from v then raise exception 'conflict'; end if;
    if replacement is not null or quest_id is null or stat is null or stat not between 1 and 6
      or amount is null or amount not between 1 and 100000 then raise exception 'invalid redemption'; end if;
    update rpg_personal.stat_packages set spent[stat]=spent[stat]+amount
      where owner_hash=k and quest=quest_id
      and amount <= points-spent[1]-spent[2]-spent[3]-spent[4]-spent[5]-spent[6];
    if not found then raise exception 'invalid redemption'; end if;
    update rpg_personal.tracker set revision=revision+1,updated=now() where key_hash=k;
  end if;
  result:=public.rpg_tracker(access_code,known,replacement);
  if result->'state' <> 'null'::jsonb then
    result:=result || jsonb_build_object('packages',coalesce((
      select jsonb_agg(jsonb_build_object('quest',quest,'name',name,'points',points,'spent',spent)
        order by created desc,quest) from rpg_personal.stat_packages where owner_hash=k
    ),'[]'::jsonb));
  end if;
  return result;
end $$;
revoke all on function public.rpg_inventory(text,bigint,jsonb,text,integer,integer)
  from public,anon,authenticated,service_role;
grant execute on function public.rpg_inventory(text,bigint,jsonb,text,integer,integer) to anon;
