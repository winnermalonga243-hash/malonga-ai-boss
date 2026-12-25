\set ON_ERROR_STOP on
insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', '{"full_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', '{"full_name":"Bob"}');

create function public.doit_echouer(q text, label text) returns void language plpgsql as $$
begin
  begin
    execute q;
  exception when others then
    raise notice 'OK  % (%)', label, sqlerrm;
    return;
  end;
  raise exception 'ECHEC : %', label;
end $$;

create function public.verifier(c boolean, label text) returns void language plpgsql as $$
begin
  if c is not true then raise exception 'ECHEC : %', label; end if;
  raise notice 'OK  %', label;
end $$;

select id as org_a from public.organizations where name = 'Alice' \gset
select id as org_b from public.organizations where name = 'Bob' \gset

set role authenticated;
set test.uid = '00000000-0000-0000-0000-00000000000a';
insert into public.contacts (organization_id, name, source)
  select :'org_a', 'Contact ' || i, 'test' from generate_series(1, 10) i;
select public.verifier((select count(*) = 10 from public.contacts), 'Alice voit ses 10 contacts');
select public.doit_echouer(format('insert into public.contacts (organization_id,name,source) values (%L,''x'',''t'')', :'org_a'), '11e contact refusé en FREE');
delete from public.contacts where name = 'Contact 1';
select public.doit_echouer(format('insert into public.contacts (organization_id,name,source) values (%L,''x'',''t'')', :'org_a'), 'supprimer ne rend pas de quota');
select public.doit_echouer('update public.profiles set role = ''admin''', 'auto-promotion admin refusée');
select public.doit_echouer('update public.subscriptions set plan_code = ''business''', 'auto-passage en BUSINESS refusé');
select public.doit_echouer('update public.usage_counters set contacts_created = 0', 'compteur non modifiable');

set test.uid = '00000000-0000-0000-0000-00000000000b';
select public.verifier((select count(*) = 0 from public.contacts), 'Bob ne voit pas les contacts d''Alice');
select public.verifier((select count(*) = 1 from public.profiles), 'Bob ne voit que son profil');
select public.doit_echouer(format('insert into public.contacts (organization_id,name,source) values (%L,''intrus'',''t'')', :'org_a'), 'Bob ne peut pas écrire chez Alice');

reset role;
update public.profiles set role = 'admin' where full_name = 'Bob';
set role authenticated;
select public.verifier((select count(*) = 2 from public.profiles), 'admin voit les utilisateurs');
select public.verifier((select count(*) = 0 from public.contacts), 'admin ne voit pas les contacts privés');

set role anon;
set test.uid = '';
select public.doit_echouer('select * from public.contacts', 'visiteur anonyme bloqué');
