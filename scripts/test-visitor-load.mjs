import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const db = "elumi-enroll-db";
assert.equal(process.env.MERCHANT_LOCAL_TEST, "isolated");
assert.equal(
  execFileSync(
    "podman",
    ["inspect", "--format", "{{.HostConfig.NetworkMode}}", db],
    { encoding: "utf8" },
  ).trim(),
  "none",
);
const run = (args, input) =>
  execFileSync("podman", ["exec", "-i", db, ...args], {
    input,
    encoding: "utf8",
    timeout: 120000,
  }).trim();
const sql = (input) =>
  run(
    [
      "psql",
      "-XAtq",
      "-U",
      "supabase_admin",
      "-d",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
    ],
    input,
  );
const ns = "bench_" + randomUUID().replaceAll("-", "");
sql(`begin;
create schema ${ns};
create table ${ns}.jobs(client int primary key, request uuid unique);
create table ${ns}.results(ok boolean);
do $seed$
declare r public.campus_students; site uuid; group_id uuid; target_id uuid; original_id uuid; src uuid; aid uuid; sid uuid; kid uuid; boss uuid; applicant_id uuid; label_id text; token uuid; req uuid; moment timestamptz:=date_trunc('day',now())+interval '26 days 15 hours'+make_interval(hours=>(select count(*)::int from pg_namespace where nspname like 'bench_%'));
begin
 select s.* into strict r from campus_students s join credit_reviews x on x.student=s.id where x.decision='accepted' order by x.created_at desc limit 1;
 select profile_id into strict boss from provider_memberships where provider_id=r.org and role='owner';
 select l.location_id,l.session_id into strict site,group_id from session_locations l join sessions cl on cl.id=l.session_id where l.location_id<>r.campus and cl.program_id=(select program_id from sessions where id=r.class_id) limit 1;
 select child into strict kid from campus_people where id=r.person;
 select profile_id into strict applicant_id from family_children where id=kid;
 perform set_config('request.jwt.claim.sub',boss::text,true);
 insert into occurrences(session_id,location_id,starts_at,ends_at,timezone) values(r.class_id,r.campus,moment-interval '5 days',moment-interval '5 days'+interval '1 hour','America/Toronto') returning id into original_id;
 update occurrences set status='cancelled',cancellation_reason='Load' where id=original_id;
 insert into occurrences(session_id,location_id,starts_at,ends_at,timezone) values(r.class_id,r.campus,moment-interval '2 days',moment-interval '2 days'+interval '1 hour','America/Toronto') returning id into src;
 insert into campus_closures(original,replacement,reason,operator) values(original_id,src,'Load',boss);
 insert into occurrences(session_id,location_id,starts_at,ends_at,timezone) values(group_id,site,moment,moment+interval '1 hour','America/Toronto') returning id into target_id;
 insert into occurrence_inventory(occurrence_id,capacity,reserved_count) values(src,50,50),(target_id,1,1);
 insert into campus_options(student,slot,charge_absent) values(r.id,target_id,false);
 for i in 0..49 loop
 label_id:=left('${ns}',18)||i;
 insert into family_children(profile_id,display_name) values(applicant_id,label_id) returning id into kid;
 aid:=gen_random_uuid();
 insert into campus_people(id,org,code,child,recipient) values(aid,r.org,label_id,kid,applicant_id);
 insert into campus_students(org,code,campus,class_id,person,label,credits) values(r.org,label_id,r.campus,r.class_id,aid,label_id,2) returning id into sid;
 insert into campus_entries(student,slot,charge_absent) values(sid,src,false) returning revision into token;
 perform set_config('request.jwt.claim.sub',applicant_id::text,true);
 perform exchange_action('apply',sid,jsonb_build_object('slot',src,'target',target_id,'time',moment,'version',token));
 select id into strict req from makeup_requests where student=sid;
 perform set_config('request.jwt.claim.sub',boss::text,true);
 perform exchange_action('approve',req,'{}');
 insert into ${ns}.jobs values(i,req);
 end loop;
end $seed$;
create function ${ns}.compete(idx int) returns void language plpgsql as $race$
declare q public.makeup_requests;
begin
 select x.* into strict q from ${ns}.jobs j join makeup_requests x on x.id=j.request where j.client=idx;
 perform set_config('request.jwt.claim.sub',q.applicant::text,true);
 begin
 perform exchange_action('book',q.id,'{}');
 insert into ${ns}.results values(true);
 exception when sqlstate 'P0031' then insert into ${ns}.results values(false);end;
end $race$;
commit;`);
const stats = run(
  [
    "pgbench",
    "-U",
    "supabase_admin",
    "-n",
    "-c",
    "50",
    "-j",
    "4",
    "-t",
    "20",
    "-f",
    "-",
    "postgres",
  ],
  "select " + ns + ".compete(:client_id);\n",
);
console.log(
  stats
    .split("\n")
    .filter((line) => /processed|failed|latency|tps =/.test(line))
    .join("\n"),
);
assert.equal(
  sql(`select count(*),count(*) filter(where ok) from ${ns}.results`),
  "1000|1",
);
assert.equal(
  sql(
    `select count(*) filter(where a.student is not null),count(*) filter(where b.student is not null),sum(s.credits) from ${ns}.jobs j join makeup_requests q on q.id=j.request join campus_students s on s.id=q.student left join campus_entries a on a.student=q.student and a.slot=q.target left join campus_entries b on b.student=q.student and b.slot=q.source`,
  ),
  "1|49|100",
);
console.log(
  "PASS 50 clients, 1000 attempts, one booking, 49 preserved, no debit",
);
