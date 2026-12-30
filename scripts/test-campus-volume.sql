-- Run only against the disposable local merchant fixture.
\set ON_ERROR_STOP on
begin;
select set_config('request.jwt.claim.sub',id::text,true) is not null from auth.users where email='mer-check-claim@example.org';
set local role authenticated;
select jsonb_array_length(campus_list());
reset role;
select l.id loc,s.id grp from locations l join session_locations sl on sl.location_id=l.id join sessions s on s.id=sl.session_id where s.title_en='Weekend Music' and l.name='North Campus' \gset
set local role authenticated;

\timing on
select sum(campus_change(:'loc',:'grp','import',batch)) as imported from (
 select n,jsonb_agg(jsonb_build_object('code','PERF'||k,'label','Sample '||k,'credits',5)) batch
 from generate_series(0,9) n cross join lateral generate_series(n*3000+1,n*3000+3000) k group by n) batches;
reset role;
analyze public.campus_students;
set local role authenticated;
select campus_page(:'loc',:'grp','','',1,25,'',false)->'total' as total;
select jsonb_array_length(campus_page(:'loc',:'grp','','',1200,25,'',false)->'rows') as deep_page;
select campus_page(:'loc',:'grp','','PERF27001',1,25,'',false)->'total' as matched;
select jsonb_array_length(campus_page(:'loc',:'grp','','',1,500,'',false)->'rows') as export_chunk;
rollback;
