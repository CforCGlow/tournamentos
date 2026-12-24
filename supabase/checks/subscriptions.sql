-- Run in a test database after migration 0002. All fixture writes roll back.
begin;
do $$
declare tid uuid; oid uuid; payload jsonb; cid uuid;
begin
insert into public.tenants(name,slug) values ('Test fixture', 'qa-'||gen_random_uuid()) returning id into tid;
payload:=jsonb_build_object('tenant_id',tid,'name','Test','slug','qa-'||gen_random_uuid(),'status','DRAFT','format','LEAGUE','registration_fee',0,'max_teams',16,'min_squad_size',7,'max_squad_size',23,'points_per_win',3,'points_per_draw',1,'points_per_loss',0,'yellow_cards_for_suspension',2,'tiebreaker_order',jsonb_build_array('GD','GF'));
begin perform public.create_paid_tournament('local',payload);raise exception 'gate failed'; exception when others then if sqlerrm not like 'Subscribe%' then raise;end if;end;
insert into public.plan_orders(scope,tenant_id,plan,price,total) values('local',tid,'single',500,400) returning id into oid;
begin perform public.settle_plan('local',oid,oid::text,399);raise exception 'invalid total accepted';exception when others then if sqlerrm <> 'Payment mismatch' then raise;end if;end;
perform public.settle_plan('local',oid,oid::text,400);
perform public.settle_plan('local',oid,oid::text,400);
cid:=public.create_paid_tournament('local',payload);
begin perform public.create_paid_tournament('local',payload);raise exception 'reuse';exception when others then if sqlerrm not like 'Subscribe%' then raise;end if;end;
insert into public.plan_orders(scope,tenant_id,plan,price,total) values('local',tid,'monthly',500,500) returning id into oid;
perform public.settle_plan('local',oid,oid::text,500);
perform public.create_paid_tournament('local',payload||jsonb_build_object('slug','qa-'||gen_random_uuid()));
update public.plan_orders set valid_until=now()-interval '1 second' where id=oid;
begin perform public.create_paid_tournament('local',payload);raise exception 'expired';exception when others then if sqlerrm not like 'Subscribe%' then raise;end if;end;
insert into public.plan_orders(scope,tenant_id,plan,price,total) values('local',tid,'yearly',9000,8000) returning id into oid;
perform public.settle_plan('local',oid,oid::text,8000);
perform public.create_paid_tournament('local',payload||jsonb_build_object('slug','qa-'||gen_random_uuid()));
if has_function_privilege('authenticated','public.settle_plan(text,uuid,text,integer)','execute') or has_table_privilege('anon','public.plan_orders','select') then raise exception 'unsafe access';end if;
end $$; select 'passed' as tests; rollback;
